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
});
