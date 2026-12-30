import { describe, it, expect } from 'vitest';
import { EventBusService } from '../src/core/event-bus/event-bus.service.js';
import { createContainer } from '../src/container.js';
import { buildOpenApiSpec } from '../src/core/openapi/spec.js';

describe('Event Bus, End-to-End ERP Integration & Contracts', () => {
  it('suppresses duplicate event delivery via idempotencyKey and routes failures to DLQ', async () => {
    const bus = new EventBusService();
    let count = 0;
    bus.subscribe('CompanyCreated.v1', 'analytics', 'count-companies', () => {
      count += 1;
    });

    const first = await bus.publish({
      eventType: 'CompanyCreated.v1',
      sourceModule: 'company-management',
      tenantId: 't1',
      idempotencyKey: 'cmp-123',
      payload: { companyId: 'cmp-123' },
    });
    const duplicate = await bus.publish({
      eventType: 'CompanyCreated.v1',
      sourceModule: 'company-management',
      tenantId: 't1',
      idempotencyKey: 'cmp-123',
      payload: { companyId: 'cmp-123' },
    });

    expect(first.deduplicated).toBe(false);
    expect(duplicate.deduplicated).toBe(true);
    expect(count).toBe(1);

    bus.subscribe('ContractExpired.v1', 'broken-sub', 'always-fail', () => {
      throw new Error('Downstream timeout');
    }, 2);
    const failed = await bus.publish({
      eventType: 'ContractExpired.v1',
      sourceModule: 'client-contract-management',
      tenantId: 't1',
      idempotencyKey: 'ctr-fail-1',
      payload: { contractId: 'ctr-1' },
    });
    expect(failed.failedCount).toBe(1);
    expect(bus.getDeadLetters('t1')).toHaveLength(1);
  });

  it('orchestrates MealCountApproved -> Recipe demand -> Production plan -> Auto Shortage PR idempotently', async () => {
    const c = createContainer();
    const initialPRs = c.erp.purchaseRequests.length;

    await c.eventBus.publish({
      eventType: 'MealCountApproved.v1',
      sourceModule: 'meal-count-management',
      tenantId: 'tenant-acme',
      idempotencyKey: 'mc-appr-test-1',
      payload: {
        mealCountId: 'mc-test-1',
        companyId: 'cmp-xyz',
        serviceDate: '2026-12-29',
        mealType: 'LUNCH',
        approvedCount: 1200,
        menuId: 'mn-xyz-ln',
      },
    });

    // Replay same event — must NOT duplicate production plan or PR
    await c.eventBus.publish({
      eventType: 'MealCountApproved.v1',
      sourceModule: 'meal-count-management',
      tenantId: 'tenant-acme',
      idempotencyKey: 'mc-appr-test-1',
      payload: {
        mealCountId: 'mc-test-1',
        companyId: 'cmp-xyz',
        serviceDate: '2026-12-29',
        mealType: 'LUNCH',
        approvedCount: 1200,
        menuId: 'mn-xyz-ln',
      },
    });

    expect(c.erp.productionPlans.filter((p) => p.mealCountId === 'mc-test-1')).toHaveLength(1);
    expect(c.erp.purchaseRequests.length).toBe(initialPRs + 1);
  });

  it('enforces AI tool RBAC permission boundaries', async () => {
    const c = createContainer();
    const restricted = await c.aiGateway.invokeTool(
      {
        userId: 'u-view',
        tenantId: 'tenant-acme',
        email: 'viewer@test.com',
        name: 'Viewer',
        roles: ['VIEWER'],
        permissions: ['company-management:read'],
        correlationId: 'corr-1',
      },
      'get_company_profitability',
      {},
    );
    expect(restricted.authorized).toBe(false);
    expect(restricted.permissionChecked).toBe('profit-and-loss:read');
  });

  it('generates valid OpenAPI 3.1 contract from all 34 module manifests', () => {
    const c = createContainer();
    const spec = buildOpenApiSpec(c.moduleRegistry.list().map((m) => m.manifest));
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.tags).toHaveLength(34);
    expect(Object.keys(spec.paths).length).toBeGreaterThan(25);
  });

  it('supports full recipe CRUD, versioning, dish linkage, and yield scaling', () => {
    const c = createContainer();
    const poori = c.erp.foodItems.find((f) => f.id === 'fd-poori')!;
    expect(poori.hasRecipe).toBe(false);

    const created = c.erp.addRecipe({
      foodItemId: 'fd-poori',
      name: 'Poori Masala Bulk',
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 25,
      cookTimeMinutes: 30,
      kitchenStation: 'TIFFIN',
      targetFoodCostPct: 30,
      allergens: ['Gluten'],
      chefNotes: 'Serve crisp and hot.',
      instructions: ['Knead dough', 'Roll and deep fry', 'Serve with potato masala'],
      items: [{ inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 5, unit: 'L', wastageBufferPercent: 4 }],
    });
    expect(created.version).toBe(1);
    expect(c.erp.foodItems.find((f) => f.id === 'fd-poori')?.hasRecipe).toBe(true);

    const scaled = c.erp.scaleRecipe(created.id, 250);
    expect(scaled?.servings).toBe(250);
    expect(scaled?.lines[0].requiredQty).toBe(13); // 5 * 2.5 * 1.04

    const updated = c.erp.updateRecipe(created.id, { yieldServings: 120 });
    expect(updated?.version).toBe(2);

    const deleted = c.erp.deleteRecipe(created.id);
    expect(deleted?.id).toBe(created.id);
    expect(c.erp.foodItems.find((f) => f.id === 'fd-poori')?.hasRecipe).toBe(false);
  });

  it('connects CRM, onboarding, leave->attendance, payroll, event raw materials and crockery breakage end-to-end', async () => {
    const c = createContainer();

    // CRM lead -> convert to company + contract
    const lead = c.crmHr.addLead({
      companyName: 'Test Corp Catering',
      industry: 'IT',
      contactName: 'Arun',
      contactPhone: '+91 98400 12345',
      city: 'Chennai',
      source: 'WEBSITE',
      expectedDailyMeals: 200,
      estimatedMonthlyValue: 0,
      assignedTo: 'Sales',
      notes: 'Test lead',
    });
    const converted = c.crmHr.convertLeadToCompany(lead.id, 'tenant-acme', {
      companyCode: 'TESTCORP',
      paymentTermsDays: 30,
      breakfastRate: 60,
      lunchRate: 120,
      dinnerRate: 100,
      snacksRate: 35,
    });
    expect(converted?.company?.code).toBe('TESTCORP');

    // Onboarding -> force activate -> employee appears in payroll
    const onb = c.crmHr.createOnboarding({
      fullName: 'Test Chef',
      phone: '+91 98400 55555',
      designation: 'Sous Chef',
      department: 'KITCHEN',
      employmentType: 'FULL_TIME',
      shift: 'MORNING',
      expectedJoinDate: '2026-12-01',
      offeredMonthlySalary: 25000,
      notes: '',
    });
    const activated = c.crmHr.activateOnboarding(onb.id, true);
    expect(activated.ok).toBe(true);

    // Leave approved -> event bus syncs attendance
    const leave = c.crmHr.createLeaveRequest({
      employeeId: 'emp-1',
      leaveType: 'CASUAL',
      startDate: '2026-12-29',
      endDate: '2026-12-29',
      reason: 'Personal',
    });
    leave.status = 'APPROVED';
    await c.eventBus.publish({
      eventType: 'LeaveApproved.v1',
      sourceModule: 'leave-management',
      tenantId: 'tenant-acme',
      idempotencyKey: `test-lv-${leave.id}`,
      payload: {
        leaveRequestId: leave.id,
        employeeId: leave.employeeId,
        leaveType: leave.leaveType,
        startDate: leave.startDate,
        endDate: leave.endDate,
        totalDays: leave.totalDays,
        isPaid: leave.isPaid,
      },
    });
    expect(
      c.crmHr.attendance.some((a) => a.employeeId === 'emp-1' && a.attendanceDate === '2026-12-29' && a.status === 'ON_LEAVE'),
    ).toBe(true);

    // Payroll run calculation for Dec 2026 includes active employees and OT/LOP/PF/PT
    const run = c.crmHr.generatePayrollRun('2026-12', 26, 1.5);
    expect(run.totalEmployees).toBeGreaterThanOrEqual(9);
    expect(run.totalNetPayable).toBeGreaterThan(0);

    // Event booking combined raw materials & P&L
    const raw = c.eventsCatering.calculateCombinedRawMaterials('evt-1');
    expect(raw && raw.lines.length).toBeGreaterThan(0);
    const pnl = c.eventsCatering.computeEventPnL('evt-1');
    expect(pnl && pnl.revenue).toBeGreaterThan(0);

    // Equipment dispatch & return with breakage charge
    const dsp = c.eventsCatering.dispatchEquipment({
      eventBookingId: 'evt-1',
      supervisorName: 'Supervisor',
      dispatchDate: '2027-01-13',
      expectedReturnDate: '2027-01-16',
      notes: '',
      lines: [{ equipmentItemId: 'eq-1', dispatchedQty: 5 }],
    });
    const ret = c.eventsCatering.processEquipmentReturn(dsp.id, {
      returnDate: '2027-01-16',
      lines: [{ equipmentItemId: 'eq-1', returnedQty: 4, damagedQty: 1, missingQty: 0 }],
    });
    expect(ret?.status).toBe('RETURNED');
    expect(ret?.breakageCharge).toBe(3500);
  });

  it('supports individual mess contracts, renewal, auto-billing with overage, partial->full payments, cheque bounce reversal, and vendor payouts', () => {
    const c = createContainer();

    // Add a new mess site under an existing company
    const newMess = c.messFinance.addMess({
      companyId: 'cmp-xyz',
      messCode: 'MESS-XYZ-02',
      messName: 'XYZ Hosur Unit Mess',
      address: 'Hosur SIPCOT Phase I',
      city: 'Hosur',
      state: 'Tamil Nadu',
      serviceType: 'INDUSTRIAL_MESS',
      dietaryPolicy: 'VEG_ONLY',
      seatingCapacity: 450,
      supervisorName: 'Karthik',
      supervisorPhone: '+91 98401 66778',
      contactName: 'Ramesh',
      contactPhone: '+91 98400 99887',
      contractNumber: 'CTR-XYZ-HOSUR-2027',
      startDate: '2027-01-01',
      endDate: '2027-12-31',
      billingCycle: 'MONTHLY',
      paymentTermsDays: 15,
      taxPercent: 5,
      securityDeposit: 150000,
      depositStatus: 'PAID',
      minDailyMeals: 200,
      maxDailyMeals: 450,
      overageApprovalThresholdPct: 10,
      overageRateMultiplier: 1.15,
      breakfastRate: 60,
      lunchRate: 120,
      dinnerRate: 105,
      snacksRate: 35,
      specialTerms: 'Veg only industrial canteen.',
    });
    expect(newMess.status).toBe('ACTIVE');

    // Renew expiring mess contract
    const renewed = c.messFinance.renewMessContract('mess-xyz-1', {
      newEndDate: '2028-01-15',
      lunchRate: 125,
      notes: 'Annual renewal + escalation',
    });
    expect(renewed?.status).toBe('ACTIVE');
    expect(renewed?.endDate).toBe('2028-01-15');
    expect(renewed?.lunchRate).toBe(125);
    expect(renewed?.renewalHistory).toHaveLength(1);

    // Seed an approved overage meal count for cmp-xyz in 2027-02 and preview auto-bill
    c.erp.mealCounts.push({
      id: 'mc-bill-test-1',
      companyId: 'cmp-xyz',
      serviceDate: '2027-02-01',
      mealType: 'LUNCH',
      plannedCount: 100,
      actualCount: 120,
      contractCount: 100,
      approvedCount: 120,
      status: 'APPROVED',
      requiresApproval: true,
    });
    const preview = c.messFinance.previewMessBill('mess-xyz-1', '2027-02', 500);
    expect(preview).not.toBeNull();
    expect(preview!.lines).toHaveLength(1);
    expect(preview!.lines[0].regular).toBe(100);
    expect(preview!.lines[0].overage).toBe(20);
    // Regular: 100 * 125 = 12500; Overage: 20 * 125 * 1.1 = 2750; Subtotal = 15250; Discount = 500 -> 14750; GST 5% = 737.5 -> Total 15487.5
    expect(preview!.subtotal).toBe(15250);
    expect(preview!.taxAmount).toBe(737.5);
    expect(preview!.totalAmount).toBe(15487.5);

    // Push generated invoice and test partial -> full payment -> cheque bounce reversal
    const testInv = {
      id: 'inv-mess-test-1',
      invoiceNumber: 'INV-MESS-TEST-01',
      companyId: 'cmp-xyz',
      billingPeriodStart: '2027-02-01',
      billingPeriodEnd: '2027-02-28',
      dueDate: '2027-03-15',
      subtotal: preview!.subtotal,
      taxPercent: preview!.taxPercent,
      taxAmount: preview!.taxAmount,
      totalAmount: preview!.totalAmount,
      paidAmount: 0,
      status: 'ISSUED' as const,
      requiresApproval: false,
    };
    c.erp.invoices.unshift(testInv);

    const p1 = c.messFinance.recordClientPayment({
      invoiceId: testInv.id,
      companyId: testInv.companyId,
      messId: 'mess-xyz-1',
      amount: 10000,
      paymentMethod: 'UPI',
      referenceNumber: 'UPI123456',
      paymentDate: '2027-03-01',
      status: 'CLEARED',
      notes: 'Part payment',
    });
    expect(p1?.invoice.status).toBe('PARTIAL');
    expect(p1?.invoice.paidAmount).toBe(10000);

    const p2 = c.messFinance.recordClientPayment({
      invoiceId: testInv.id,
      companyId: testInv.companyId,
      messId: 'mess-xyz-1',
      amount: 5487.5,
      paymentMethod: 'CHEQUE',
      referenceNumber: 'CHQ-009911',
      paymentDate: '2027-03-05',
      status: 'CLEARED',
      notes: 'Final cheque',
    });
    expect(p2?.invoice.status).toBe('PAID');
    expect(p2?.invoice.paidAmount).toBe(15487.5);

    // Bounce the cheque -> balance must reverse back to PARTIAL / 10000 paid!
    const bounced = c.messFinance.updatePaymentStatus(p2!.payment.id, 'BOUNCED');
    expect(bounced?.payment.status).toBe('BOUNCED');
    expect(bounced?.invoice?.paidAmount).toBe(10000);
    expect(bounced?.invoice?.status).toBe('PARTIAL');

    // Vendor payout tracking
    const payout = c.messFinance.recordVendorPayment({
      vendorType: 'SUPPLIER',
      vendorName: 'Kaveri Agro',
      referenceDoc: 'PO-2027-001',
      messId: 'mess-xyz-1',
      amount: 18500,
      paymentMethod: 'NEFT_RTGS',
      referenceNumber: 'UTR-VP-001',
      paymentDate: '2027-03-06',
      notes: 'Monthly grains settlement',
    });
    expect(payout.payoutNumber).toContain('VP-2026-');
  });
});
