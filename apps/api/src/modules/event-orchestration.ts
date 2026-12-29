import crypto from 'node:crypto';
import type { EventBusService } from '../core/event-bus/event-bus.service.js';
import type { RulesEngineService } from '../core/rules-engine/rules-engine.service.js';
import type { ErpStateService } from './erp-state.service.js';
import type { CrmHrService } from './crm-hr.service.js';

/**
 * Registers idempotent cross-module domain event integrations.
 * Chains:
 * - MealCountApproved -> Recipe demand -> Inventory check -> Shortage PR draft -> Production Plan
 * - LeadConverted -> Notification & client readiness
 * - OnboardingCompleted -> Notification & attendance readiness
 * - LeaveApproved -> Auto-mark attendance entries as ON_LEAVE / ABSENT
 * - PayrollApproved -> Auto-create approved Salaries expense
 * - PayrollPaid -> Post disbursement notification
 */
export function registerEventOrchestration(
  eventBus: EventBusService,
  erp: ErpStateService,
  rules: RulesEngineService,
  crmHr?: CrmHrService,
) {
  eventBus.subscribe('MealCountApproved.v1', 'kitchen-production', 'create-plan-and-check-stock', async (event) => {
    const p = event.payload as {
      mealCountId: string;
      companyId: string;
      serviceDate: string;
      mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACKS';
      approvedCount: number;
      menuId?: string;
    };

    const demand = erp.calculateDemandForMenu(p.menuId, p.approvedCount);
    const planId = `pp_${p.mealCountId}`;
    if (!erp.productionPlans.some((x) => x.id === planId)) {
      erp.productionPlans.unshift({
        id: planId,
        companyId: p.companyId,
        mealCountId: p.mealCountId,
        serviceDate: p.serviceDate,
        mealType: p.mealType,
        totalServings: p.approvedCount,
        status: 'PLANNED',
        ingredients: demand,
        createdAt: new Date().toISOString(),
      });
    }

    const shortages = demand.filter((d) => d.shortageQty > 0);
    if (shortages.length > 0) {
      const prKey = `auto-pr-${p.mealCountId}`;
      if (!erp.purchaseRequests.some((r) => r.idempotencyKey === prKey)) {
        const prItems = shortages.map((s) => ({
          inventoryItemId: s.inventoryItemId,
          itemName: s.itemName,
          requestedQty: s.shortageQty,
          unit: s.unit,
          estimatedUnitPrice: s.unitCost,
        }));
        const totalEst = Math.round(prItems.reduce((sum, i) => sum + i.requestedQty * i.estimatedUnitPrice, 0));
        erp.purchaseRequests.unshift({
          id: `pr_${crypto.randomUUID().slice(0, 8)}`,
          requestNumber: `PR-AUTO-${erp.purchaseRequests.length + 1001}`,
          source: 'EVENT_SHORTAGE',
          status: 'DRAFT',
          neededByDate: p.serviceDate,
          totalEstimatedAmount: totalEst,
          idempotencyKey: prKey,
          items: prItems,
          createdAt: new Date().toISOString(),
        });
        erp.addNotification(
          'WARNING',
          `Auto Shortage PR Created (${shortages.length} items)`,
          `Triggered by MealCountApproved for ${p.approvedCount} servings. Review draft PR before ordering.`,
        );
      }
    }
  });

  eventBus.subscribe('FoodWastageRecorded.v1', 'notifications', 'evaluate-wastage-alert', (event) => {
    const evals = rules.evaluate({
      tenantId: event.tenantId,
      triggerEvent: 'FoodWastageRecorded.v1',
      context: event.payload,
    });
    if (evals.some((e) => e.matched)) {
      erp.addNotification(
        'WARNING',
        'Food Wastage Threshold Exceeded',
        `Wastage recorded at ${String(event.payload.wastagePercent)}% (cost ₹${String(event.payload.estimatedCost)}).`,
      );
    }
  });

  eventBus.subscribe('ContractExpired.v1', 'notifications', 'notify-contract-expiry', (event) => {
    erp.addNotification(
      'CRITICAL',
      'Client Contract Expired',
      `Contract ${String(event.payload.contractId)} requires immediate renewal review.`,
    );
  });

  eventBus.subscribe('LeadConverted.v1', 'notifications', 'notify-lead-converted', (event) => {
    erp.addNotification(
      'SUCCESS',
      `Lead Won & Converted: ${String(event.payload.companyName)}`,
      `Client company & draft contract created from lead ${String(event.payload.leadNumber)}. Ready for visual menu planning.`,
    );
  });

  eventBus.subscribe('OnboardingCompleted.v1', 'notifications', 'notify-onboarding-done', (event) => {
    erp.addNotification(
      'SUCCESS',
      `Employee Activated: ${String(event.payload.fullName)}`,
      `Code ${String(event.payload.employeeCode)} (${String(event.payload.department)}) is now live in Attendance & Payroll.`,
    );
  });

  eventBus.subscribe('LeaveApproved.v1', 'attendance-management', 'sync-approved-leave', (event) => {
    if (!crmHr) return;
    const leaveId = String(event.payload.leaveRequestId);
    const leave = crmHr.leaveRequests.find((l) => l.id === leaveId);
    if (leave) {
      crmHr.applyApprovedLeaveToAttendance(leave, 'leave-event-bus');
      erp.addNotification(
        'INFO',
        `Leave Synced to Attendance (${leave.requestNumber})`,
        `${leave.totalDays} day(s) ${leave.leaveType} marked across attendance muster roll.`,
      );
    }
  });

  eventBus.subscribe('PayrollApproved.v1', 'expense-management', 'create-payroll-expense', (event) => {
    const runId = String(event.payload.payrollRunId);
    const runNumber = String(event.payload.runNumber);
    const month = String(event.payload.payrollMonth);
    const total = Number(event.payload.totalNetPayable ?? 0);
    const existing = erp.expenses.some((e) => e.description.includes(runNumber));
    if (!existing) {
      erp.expenses.unshift({
        id: `exp_pay_${runId}`,
        category: 'SALARIES',
        description: `Monthly Payroll ${runNumber} (${month}) — ${String(event.payload.totalEmployees)} staff`,
        amount: total,
        expenseDate: new Date().toISOString().slice(0, 10),
        status: 'APPROVED',
      });
    }
    erp.addNotification(
      'SUCCESS',
      `Payroll Approved: ${runNumber}`,
      `Total net payable ₹${total.toLocaleString('en-IN')} approved and posted to Expenses.`,
    );
  });

  eventBus.subscribe('PayrollPaid.v1', 'notifications', 'notify-payroll-paid', (event) => {
    erp.addNotification(
      'SUCCESS',
      `Payroll Disbursed: ${String(event.payload.runNumber)}`,
      `NEFT Batch ${String(event.payload.bankBatchRef)} completed for ₹${Number(event.payload.totalNetPayable ?? 0).toLocaleString('en-IN')}. Ledger 5100 & 1000 updated.`,
    );
  });

  eventBus.subscribe('EventBookingConfirmed.v1', 'notifications', 'notify-event-confirmed', (event) => {
    erp.addNotification(
      'SUCCESS',
      `Event Confirmed: ${String(event.payload.title)}`,
      `Booking ${String(event.payload.bookingNumber)} (${String(event.payload.totalGuests)} guests, ₹${Number(event.payload.totalAmount ?? 0).toLocaleString('en-IN')}). Generate Raw Material Sheet & Gate Pass.`,
    );
  });

  eventBus.subscribe('EquipmentReturned.v1', 'notifications', 'notify-equipment-return', (event) => {
    const breakage = Number(event.payload.breakageCharge ?? 0);
    erp.addNotification(
      breakage > 0 ? 'WARNING' : 'INFO',
      `Gate Pass Returned: ${String(event.payload.challanNumber)}`,
      breakage > 0
        ? `Returned with ₹${breakage.toLocaleString('en-IN')} breakage/missing charge added to Event P&L.`
        : 'All crockery & vessels returned intact to warehouse stock.',
    );
  });
}
