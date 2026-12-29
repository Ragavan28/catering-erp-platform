import crypto from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  adjustPayrollItemSchema,
  assignShiftRosterSchema,
  bulkAttendanceSchema,
  convertLeadSchema,
  createCrmActivitySchema,
  createCrmLeadSchema,
  createCrmProposalSchema,
  createEmployeeSchema,
  createLeaveRequestSchema,
  createOnboardingSchema,
  createSalaryAdvanceSchema,
  decideLeaveRequestSchema,
  decideSalaryAdvanceSchema,
  generatePayrollRunSchema,
  markAttendanceSchema,
  payPayrollRunSchema,
  updateCrmLeadSchema,
  updateCrmProposalStatusSchema,
  updateEmployeeSchema,
  updateOnboardingTaskSchema,
} from '@catering-erp/contracts';
import type { AppContainer } from '../container.js';
import { requirePermission } from '../core/auth/auth.js';
import { AppError } from '../core/errors/app-error.js';

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createCrmHrRouter(c: AppContainer): Router {
  const router = Router();
  const guard = (moduleId: string) => c.moduleRegistry.guardMiddleware(moduleId);
  const ok = (res: Response, data: unknown, meta?: Record<string, unknown>, status = 200) => {
    res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
  };

  // ==========================================================================
  // CRM: LEADS, ACTIVITIES, PROPOSALS & CONVERSION
  // ==========================================================================

  router.get('/crm/leads', guard('crm-management'), requirePermission('crm-management:read'), (_req, res) => {
    ok(res, {
      leads: c.crmHr.leads,
      activities: c.crmHr.activities,
      proposals: c.crmHr.proposals,
    });
  });

  router.post(
    '/crm/leads',
    guard('crm-management'),
    requirePermission('crm-management:write'),
    asyncHandler(async (req, res) => {
      const body = createCrmLeadSchema.parse(req.body);
      const lead = c.crmHr.addLead(body);
      c.audit.record({ actor: req.actor, moduleId: 'crm-management', entityType: 'CrmLead', entityId: lead.id, action: 'CREATE', afterState: lead });
      await c.eventBus.publish({
        eventType: 'LeadCreated.v1',
        sourceModule: 'crm-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `lead-create-${lead.id}`,
        payload: { leadId: lead.id, leadNumber: lead.leadNumber, companyName: lead.companyName },
      });
      ok(res, lead, undefined, 201);
    }),
  );

  router.patch('/crm/leads/:id', guard('crm-management'), requirePermission('crm-management:write'), (req, res) => {
    const body = updateCrmLeadSchema.parse(req.body);
    const lead = c.crmHr.leads.find((l) => l.id === req.params.id);
    if (!lead) throw AppError.notFound('CrmLead', req.params.id);
    const { stage, lostReason, ...rest } = body;
    Object.assign(lead, rest, { updatedAt: new Date().toISOString() });
    if (stage && stage !== lead.stage) {
      c.crmHr.updateLeadStage(lead.id, stage, req.actor?.name ?? 'CRM Team', lostReason);
    }
    c.audit.record({ actor: req.actor, moduleId: 'crm-management', entityType: 'CrmLead', entityId: lead.id, action: 'UPDATE', afterState: lead });
    ok(res, lead);
  });

  router.patch(
    '/crm/leads/:id/stage',
    guard('crm-management'),
    requirePermission('crm-management:write'),
    asyncHandler(async (req, res) => {
      const body = updateCrmLeadSchema.pick({ stage: true, lostReason: true }).parse(req.body);
      if (!body.stage) throw AppError.badRequest('Stage is required');
      const updated = c.crmHr.updateLeadStage(req.params.id, body.stage, req.actor?.name ?? 'CRM Team', body.lostReason);
      if (!updated) throw AppError.notFound('CrmLead', req.params.id);
      c.audit.record({ actor: req.actor, moduleId: 'crm-management', entityType: 'CrmLead', entityId: updated.id, action: 'UPDATE', afterState: { stage: updated.stage } });
      await c.eventBus.publish({
        eventType: 'LeadStageChanged.v1',
        sourceModule: 'crm-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `lead-stage-${updated.id}-${updated.stage}-${Date.now()}`,
        payload: { leadId: updated.id, stage: updated.stage },
      });
      ok(res, updated);
    }),
  );

  router.delete('/crm/leads/:id', guard('crm-management'), requirePermission('crm-management:write'), (req, res) => {
    const idx = c.crmHr.leads.findIndex((l) => l.id === req.params.id);
    if (idx < 0) throw AppError.notFound('CrmLead', req.params.id);
    const [removed] = c.crmHr.leads.splice(idx, 1);
    c.audit.record({ actor: req.actor, moduleId: 'crm-management', entityType: 'CrmLead', entityId: removed.id, action: 'DELETE', beforeState: removed });
    ok(res, removed);
  });

  router.post('/crm/leads/:id/activities', guard('crm-management'), requirePermission('crm-management:write'), (req, res) => {
    const body = createCrmActivitySchema.parse(req.body);
    const lead = c.crmHr.leads.find((l) => l.id === req.params.id);
    if (!lead) throw AppError.notFound('CrmLead', req.params.id);
    const activity = {
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      type: body.type,
      summary: body.summary,
      dueDate: body.dueDate || undefined,
      createdBy: req.actor?.name ?? 'CRM Team',
      createdAt: new Date().toISOString(),
    };
    c.crmHr.activities.unshift(activity);
    ok(res, activity, undefined, 201);
  });

  router.get('/crm/proposals', guard('crm-management'), requirePermission('crm-management:read'), (_req, res) => {
    ok(res, c.crmHr.proposals);
  });

  router.post('/crm/leads/:id/proposals', guard('crm-management'), requirePermission('crm-management:write'), (req, res) => {
    const body = createCrmProposalSchema.parse(req.body);
    const proposal = c.crmHr.addProposal(req.params.id, body);
    if (!proposal) throw AppError.notFound('CrmLead', req.params.id);
    c.audit.record({ actor: req.actor, moduleId: 'crm-management', entityType: 'CrmProposal', entityId: proposal.id, action: 'CREATE', afterState: proposal });
    ok(res, proposal, undefined, 201);
  });

  router.patch(
    '/crm/proposals/:id/status',
    guard('crm-management'),
    requirePermission('crm-management:write'),
    asyncHandler(async (req, res) => {
      const body = updateCrmProposalStatusSchema.parse(req.body);
      const prp = c.crmHr.proposals.find((p) => p.id === req.params.id);
      if (!prp) throw AppError.notFound('CrmProposal', req.params.id);
      prp.status = body.status;
      if (body.status === 'SENT') {
        prp.sentAt = new Date().toISOString();
        await c.eventBus.publish({
          eventType: 'ProposalSent.v1',
          sourceModule: 'crm-management',
          tenantId: req.actor!.tenantId,
          idempotencyKey: `prp-sent-${prp.id}`,
          payload: { proposalId: prp.id, leadId: prp.leadId, monthlyEstimatedValue: prp.monthlyEstimatedValue },
        });
      }
      if (body.status === 'ACCEPTED') prp.acceptedAt = new Date().toISOString();
      ok(res, prp);
    }),
  );

  router.post(
    '/crm/leads/:id/convert',
    guard('crm-management'),
    requirePermission('crm-management:write'),
    asyncHandler(async (req, res) => {
      const body = convertLeadSchema.parse(req.body);
      const result = c.crmHr.convertLeadToCompany(req.params.id, req.actor!.tenantId, body);
      if (!result) throw AppError.notFound('CrmLead', req.params.id);
      if (!result.alreadyConverted && result.company) {
        c.audit.record({ actor: req.actor, moduleId: 'crm-management', entityType: 'CrmLead', entityId: result.lead.id, action: 'APPROVE', afterState: { companyId: result.company.id, contractId: result.contract?.id } });
        await c.eventBus.publish({
          eventType: 'LeadConverted.v1',
          sourceModule: 'crm-management',
          tenantId: req.actor!.tenantId,
          idempotencyKey: `lead-conv-${result.lead.id}`,
          payload: {
            leadId: result.lead.id,
            leadNumber: result.lead.leadNumber,
            companyId: result.company.id,
            companyName: result.company.name,
            contractId: result.contract?.id,
          },
        });
      }
      ok(res, result, undefined, 201);
    }),
  );

  // ==========================================================================
  // EMPLOYEES (CREATE / UPDATE / EXIT)
  // ==========================================================================

  router.post(
    '/employees',
    guard('employee-management'),
    requirePermission('employee-management:write'),
    asyncHandler(async (req, res) => {
      const body = createEmployeeSchema.parse(req.body);
      const code = body.employeeCode ?? `EMP-${String(c.erp.employees.length + 1).padStart(3, '0')}`;
      const employee = {
        id: `emp_${crypto.randomUUID().slice(0, 8)}`,
        employeeCode: code,
        fullName: body.fullName,
        designation: body.designation,
        department: body.department,
        locationId: body.locationId,
        phone: body.phone,
        email: body.email || undefined,
        employmentType: body.employmentType,
        shift: body.shift,
        monthlySalary: body.monthlySalary,
        basicPct: body.basicPct,
        hraPct: body.hraPct,
        conveyanceFixed: body.conveyanceFixed,
        pfApplicable: body.pfApplicable,
        esiApplicable: body.esiApplicable,
        bankName: body.bankName,
        bankAccountNumber: body.bankAccountNumber,
        bankIfsc: body.bankIfsc,
        panNumber: body.panNumber,
        uanNumber: body.uanNumber,
        esiNumber: body.esiNumber,
        emergencyContact: body.emergencyContact,
        joinedAt: body.joinedAt ?? new Date().toISOString().slice(0, 10),
        attendanceRatePct: 100,
        status: 'ACTIVE' as const,
      };
      c.erp.employees.unshift(employee);
      c.audit.record({ actor: req.actor, moduleId: 'employee-management', entityType: 'Employee', entityId: employee.id, action: 'CREATE', afterState: employee });
      await c.eventBus.publish({
        eventType: 'EmployeeOnboarded.v1',
        sourceModule: 'employee-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `emp-onb-${employee.id}`,
        payload: { employeeId: employee.id, employeeCode: employee.employeeCode, fullName: employee.fullName },
      });
      ok(res, employee, undefined, 201);
    }),
  );

  router.patch('/employees/:id', guard('employee-management'), requirePermission('employee-management:write'), (req, res) => {
    const body = updateEmployeeSchema.parse(req.body);
    const emp = c.erp.employees.find((e) => e.id === req.params.id);
    if (!emp) throw AppError.notFound('Employee', req.params.id);
    Object.assign(emp, body);
    c.audit.record({ actor: req.actor, moduleId: 'employee-management', entityType: 'Employee', entityId: emp.id, action: 'UPDATE', afterState: emp });
    ok(res, emp);
  });

  router.post(
    '/employees/:id/exit',
    guard('employee-management'),
    requirePermission('employee-management:write'),
    asyncHandler(async (req, res) => {
      const emp = c.erp.employees.find((e) => e.id === req.params.id);
      if (!emp) throw AppError.notFound('Employee', req.params.id);
      emp.status = 'EXITED';
      emp.relievedAt = String(req.body?.relievedAt ?? new Date().toISOString().slice(0, 10));
      emp.exitReason = String(req.body?.exitReason ?? 'Resignation');
      c.audit.record({ actor: req.actor, moduleId: 'employee-management', entityType: 'Employee', entityId: emp.id, action: 'UPDATE', afterState: { status: emp.status, relievedAt: emp.relievedAt } });
      await c.eventBus.publish({
        eventType: 'EmployeeExited.v1',
        sourceModule: 'employee-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `emp-exit-${emp.id}`,
        payload: { employeeId: emp.id, fullName: emp.fullName, relievedAt: emp.relievedAt },
      });
      ok(res, emp);
    }),
  );

  // ==========================================================================
  // EMPLOYEE ONBOARDING
  // ==========================================================================

  router.get('/onboarding', guard('employee-onboarding'), requirePermission('employee-onboarding:read'), (_req, res) => {
    ok(res, c.crmHr.onboardings);
  });

  router.post(
    '/onboarding',
    guard('employee-onboarding'),
    requirePermission('employee-onboarding:write'),
    asyncHandler(async (req, res) => {
      const body = createOnboardingSchema.parse(req.body);
      const rec = c.crmHr.createOnboarding(body);
      c.audit.record({ actor: req.actor, moduleId: 'employee-onboarding', entityType: 'EmployeeOnboarding', entityId: rec.id, action: 'CREATE', afterState: rec });
      await c.eventBus.publish({
        eventType: 'OnboardingStarted.v1',
        sourceModule: 'employee-onboarding',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `onb-start-${rec.id}`,
        payload: { onboardingId: rec.id, fullName: rec.fullName, department: rec.department },
      });
      ok(res, rec, undefined, 201);
    }),
  );

  router.patch('/onboarding/:id/tasks/:taskId', guard('employee-onboarding'), requirePermission('employee-onboarding:write'), (req, res) => {
    const body = updateOnboardingTaskSchema.parse(req.body);
    const updated = c.crmHr.updateOnboardingTask(req.params.id, req.params.taskId, body, req.actor?.name ?? 'HR Manager');
    if (!updated) throw AppError.notFound('OnboardingTask', req.params.taskId);
    c.audit.record({ actor: req.actor, moduleId: 'employee-onboarding', entityType: 'OnboardingTask', entityId: updated.task.id, action: 'UPDATE', afterState: updated.task });
    ok(res, updated);
  });

  router.post(
    '/onboarding/:id/activate',
    guard('employee-onboarding'),
    requirePermission('employee-onboarding:write'),
    asyncHandler(async (req, res) => {
      const force = Boolean(req.body?.force);
      const result = c.crmHr.activateOnboarding(req.params.id, force);
      if (!result.ok) {
        if (result.reason === 'NOT_FOUND') throw AppError.notFound('EmployeeOnboarding', req.params.id);
        throw AppError.validationFailed('Complete mandatory onboarding verifications before activating employee', result.pendingTasks);
      }
      if (!result.alreadyActivated && result.employee) {
        c.audit.record({ actor: req.actor, moduleId: 'employee-onboarding', entityType: 'EmployeeOnboarding', entityId: result.onboarding.id, action: 'APPROVE', afterState: { employeeId: result.employee.id } });
        await c.eventBus.publish({
          eventType: 'OnboardingCompleted.v1',
          sourceModule: 'employee-onboarding',
          tenantId: req.actor!.tenantId,
          idempotencyKey: `onb-done-${result.onboarding.id}`,
          payload: {
            onboardingId: result.onboarding.id,
            employeeId: result.employee.id,
            employeeCode: result.employee.employeeCode,
            fullName: result.employee.fullName,
            department: result.employee.department,
          },
        });
      }
      ok(res, result, undefined, 201);
    }),
  );

  // ==========================================================================
  // ATTENDANCE, SHIFT ROSTERS & LEAVE MANAGEMENT
  // ==========================================================================

  router.get('/attendance', guard('attendance-management'), requirePermission('attendance-management:read'), (req, res) => {
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const month = typeof req.query.month === 'string' ? req.query.month : undefined;
    const items = c.crmHr.attendance.filter((a) => {
      if (date && a.attendanceDate !== date) return false;
      if (month && !a.attendanceDate.startsWith(month)) return false;
      return true;
    });
    ok(res, items, { total: items.length });
  });

  router.get('/attendance/summary', guard('attendance-management'), requirePermission('attendance-management:read'), (req, res) => {
    const month = typeof req.query.month === 'string' ? req.query.month : '2026-12';
    ok(res, c.crmHr.getMonthlyAttendanceSummary(month));
  });

  router.post(
    '/attendance',
    guard('attendance-management'),
    requirePermission('attendance-management:write'),
    asyncHandler(async (req, res) => {
      const body = markAttendanceSchema.parse(req.body);
      const entry = c.crmHr.markAttendance({ ...body, markedBy: req.actor?.email ?? 'supervisor' });
      await c.eventBus.publish({
        eventType: 'AttendanceMarked.v1',
        sourceModule: 'attendance-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `att-${entry.employeeId}-${entry.attendanceDate}-${Date.now()}`,
        payload: { employeeId: entry.employeeId, attendanceDate: entry.attendanceDate, status: entry.status },
      });
      ok(res, entry, undefined, 201);
    }),
  );

  router.post('/attendance/bulk', guard('attendance-management'), requirePermission('attendance-management:write'), (req, res) => {
    const body = bulkAttendanceSchema.parse(req.body);
    const saved = body.records.map((r) =>
      c.crmHr.markAttendance({
        ...r,
        attendanceDate: body.attendanceDate,
        shift: body.shift,
        markedBy: req.actor?.email ?? 'supervisor',
      }),
    );
    c.audit.record({ actor: req.actor, moduleId: 'attendance-management', entityType: 'AttendanceBatch', action: 'CREATE', afterState: { date: body.attendanceDate, count: saved.length } });
    ok(res, saved, { total: saved.length }, 201);
  });

  router.get('/shifts', guard('attendance-management'), requirePermission('attendance-management:read'), (_req, res) => {
    ok(res, c.crmHr.shiftRosters);
  });

  router.post('/shifts', guard('attendance-management'), requirePermission('attendance-management:write'), (req, res) => {
    const body = assignShiftRosterSchema.parse(req.body);
    const idx = c.crmHr.shiftRosters.findIndex((s) => s.employeeId === body.employeeId && s.rosterDate === body.rosterDate);
    const record = { id: idx >= 0 ? c.crmHr.shiftRosters[idx].id : `shf_${crypto.randomUUID().slice(0, 8)}`, ...body };
    if (idx >= 0) c.crmHr.shiftRosters[idx] = record;
    else c.crmHr.shiftRosters.unshift(record);
    ok(res, record, undefined, 201);
  });

  router.get('/leaves', guard('leave-management'), requirePermission('leave-management:read'), (_req, res) => {
    ok(res, c.crmHr.leaveRequests);
  });

  router.post(
    '/leaves',
    guard('leave-management'),
    requirePermission('leave-management:write'),
    asyncHandler(async (req, res) => {
      const body = createLeaveRequestSchema.parse(req.body);
      const leave = c.crmHr.createLeaveRequest(body);
      c.audit.record({ actor: req.actor, moduleId: 'leave-management', entityType: 'LeaveRequest', entityId: leave.id, action: 'CREATE', afterState: leave });
      await c.eventBus.publish({
        eventType: 'LeaveRequested.v1',
        sourceModule: 'leave-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `lv-req-${leave.id}`,
        payload: { leaveRequestId: leave.id, employeeId: leave.employeeId, totalDays: leave.totalDays },
      });
      ok(res, leave, undefined, 201);
    }),
  );

  router.post(
    '/leaves/:id/decide',
    guard('leave-management'),
    requirePermission('leave-management:approve'),
    asyncHandler(async (req, res) => {
      const body = decideLeaveRequestSchema.parse(req.body);
      const leave = c.crmHr.leaveRequests.find((l) => l.id === req.params.id);
      if (!leave) throw AppError.notFound('LeaveRequest', req.params.id);
      leave.status = body.decision;
      leave.approvedBy = req.actor?.email ?? 'manager';
      leave.approvedAt = new Date().toISOString();
      if (body.decision === 'REJECTED') leave.rejectionNote = body.note;

      c.audit.record({ actor: req.actor, moduleId: 'leave-management', entityType: 'LeaveRequest', entityId: leave.id, action: body.decision === 'APPROVED' ? 'APPROVE' : 'REJECT', afterState: leave });
      await c.eventBus.publish({
        eventType: body.decision === 'APPROVED' ? 'LeaveApproved.v1' : 'LeaveRejected.v1',
        sourceModule: 'leave-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `lv-dec-${leave.id}-${body.decision}`,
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
      ok(res, leave);
    }),
  );

  // ==========================================================================
  // SALARY ADVANCES & PAYROLL RUNS
  // ==========================================================================

  router.get('/advances', guard('salary-management'), requirePermission('salary-management:read'), (_req, res) => {
    ok(res, c.crmHr.salaryAdvances);
  });

  router.post(
    '/advances',
    guard('salary-management'),
    requirePermission('salary-management:write'),
    asyncHandler(async (req, res) => {
      const body = createSalaryAdvanceSchema.parse(req.body);
      const adv = {
        id: `adv_${crypto.randomUUID().slice(0, 8)}`,
        advanceNumber: `ADV-2026-${13 + c.crmHr.salaryAdvances.length}`,
        employeeId: body.employeeId,
        amount: body.amount,
        balanceAmount: body.amount,
        monthlyRecoveryAmount: body.monthlyRecoveryAmount,
        reason: body.reason,
        requestedDate: body.requestedDate ?? new Date().toISOString().slice(0, 10),
        status: 'PENDING' as const,
      };
      c.crmHr.salaryAdvances.unshift(adv);
      c.audit.record({ actor: req.actor, moduleId: 'salary-management', entityType: 'SalaryAdvance', entityId: adv.id, action: 'CREATE', afterState: adv });
      await c.eventBus.publish({
        eventType: 'SalaryAdvanceRequested.v1',
        sourceModule: 'salary-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `adv-req-${adv.id}`,
        payload: { advanceId: adv.id, employeeId: adv.employeeId, amount: adv.amount },
      });
      ok(res, adv, undefined, 201);
    }),
  );

  router.post(
    '/advances/:id/decide',
    guard('salary-management'),
    requirePermission('salary-management:approve'),
    asyncHandler(async (req, res) => {
      const body = decideSalaryAdvanceSchema.parse(req.body);
      const adv = c.crmHr.salaryAdvances.find((a) => a.id === req.params.id);
      if (!adv) throw AppError.notFound('SalaryAdvance', req.params.id);
      adv.status = body.decision;
      adv.approvedBy = req.actor?.email ?? 'owner';
      adv.approvedAt = new Date().toISOString();
      await c.eventBus.publish({
        eventType: 'SalaryAdvanceApproved.v1',
        sourceModule: 'salary-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `adv-dec-${adv.id}-${body.decision}`,
        payload: { advanceId: adv.id, employeeId: adv.employeeId, decision: body.decision },
      });
      ok(res, adv);
    }),
  );

  router.get('/salaries', guard('salary-management'), requirePermission('salary-management:read'), (_req, res) => {
    ok(res, c.crmHr.payrollRuns.flatMap((r) => r.items));
  });

  router.get('/payroll/runs', guard('salary-management'), requirePermission('salary-management:read'), (_req, res) => {
    ok(res, c.crmHr.payrollRuns);
  });

  router.get('/payroll/runs/:id', guard('salary-management'), requirePermission('salary-management:read'), (req, res) => {
    const run = c.crmHr.payrollRuns.find((r) => r.id === req.params.id);
    if (!run) throw AppError.notFound('PayrollRun', req.params.id);
    ok(res, run);
  });

  router.post(
    '/payroll/runs/generate',
    guard('salary-management'),
    requirePermission('salary-management:write'),
    asyncHandler(async (req, res) => {
      const body = generatePayrollRunSchema.parse(req.body);
      const run = c.crmHr.generatePayrollRun(body.payrollMonth, body.workingDays, body.overtimeMultiplier, body.notes);
      c.audit.record({ actor: req.actor, moduleId: 'salary-management', entityType: 'PayrollRun', entityId: run.id, action: 'CREATE', afterState: { month: run.payrollMonth, totalNetPayable: run.totalNetPayable, totalEmployees: run.totalEmployees } });
      await c.eventBus.publish({
        eventType: 'PayrollProcessed.v1',
        sourceModule: 'salary-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `payrun-gen-${run.payrollMonth}-${Date.now()}`,
        payload: { payrollRunId: run.id, payrollMonth: run.payrollMonth, totalNetPayable: run.totalNetPayable },
      });
      ok(res, run, undefined, 201);
    }),
  );

  router.patch('/payroll/runs/:id/items/:itemId', guard('salary-management'), requirePermission('salary-management:write'), (req, res) => {
    const body = adjustPayrollItemSchema.parse(req.body);
    const updated = c.crmHr.adjustPayrollItem(req.params.id, req.params.itemId, body);
    if (!updated) throw AppError.conflict('Payroll run is locked or line item not found');
    ok(res, updated);
  });

  router.post('/payroll/runs/:id/submit', guard('salary-management'), requirePermission('salary-management:write'), (req, res) => {
    const run = c.crmHr.payrollRuns.find((r) => r.id === req.params.id);
    if (!run) throw AppError.notFound('PayrollRun', req.params.id);
    run.status = 'PENDING_APPROVAL';
    for (const item of run.items) item.status = 'PENDING_APPROVAL';
    ok(res, run);
  });

  router.post(
    '/payroll/runs/:id/approve',
    guard('salary-management'),
    requirePermission('salary-management:approve'),
    asyncHandler(async (req, res) => {
      const run = c.crmHr.payrollRuns.find((r) => r.id === req.params.id);
      if (!run) throw AppError.notFound('PayrollRun', req.params.id);
      run.status = 'APPROVED';
      run.approvedBy = req.actor?.email ?? 'owner';
      run.approvedAt = new Date().toISOString();
      for (const item of run.items) item.status = 'APPROVED';

      c.audit.record({ actor: req.actor, moduleId: 'salary-management', entityType: 'PayrollRun', entityId: run.id, action: 'APPROVE', afterState: { runNumber: run.runNumber, totalNetPayable: run.totalNetPayable } });
      await c.eventBus.publish({
        eventType: 'PayrollApproved.v1',
        sourceModule: 'salary-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `payrun-appr-${run.id}`,
        payload: {
          payrollRunId: run.id,
          runNumber: run.runNumber,
          payrollMonth: run.payrollMonth,
          totalNetPayable: run.totalNetPayable,
          totalEmployees: run.totalEmployees,
        },
      });
      ok(res, run);
    }),
  );

  router.post(
    '/payroll/runs/:id/pay',
    guard('salary-management'),
    requirePermission('salary-management:approve'),
    asyncHandler(async (req, res) => {
      const body = payPayrollRunSchema.parse(req.body);
      const run = c.crmHr.markPayrollPaid(req.params.id, body.paymentMethod, body.bankBatchRef, body.paidDate);
      if (!run) throw AppError.conflict('Payroll run must be APPROVED before disbursement');

      c.audit.record({ actor: req.actor, moduleId: 'salary-management', entityType: 'PayrollRun', entityId: run.id, action: 'EXECUTE', afterState: { bankBatchRef: run.bankBatchRef, totalNetPayable: run.totalNetPayable } });
      await c.eventBus.publish({
        eventType: 'PayrollPaid.v1',
        sourceModule: 'salary-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `payrun-paid-${run.id}`,
        payload: {
          payrollRunId: run.id,
          runNumber: run.runNumber,
          payrollMonth: run.payrollMonth,
          totalNetPayable: run.totalNetPayable,
          bankBatchRef: run.bankBatchRef ?? '',
        },
      });
      ok(res, run);
    }),
  );

  router.get('/payroll/runs/:id/payslips/:employeeId', guard('salary-management'), requirePermission('salary-management:read'), (req, res) => {
    const run = c.crmHr.payrollRuns.find((r) => r.id === req.params.id);
    if (!run) throw AppError.notFound('PayrollRun', req.params.id);
    const item = run.items.find((i) => i.employeeId === req.params.employeeId);
    if (!item) throw AppError.notFound('Payslip', req.params.employeeId);
    ok(res, { run: { runNumber: run.runNumber, payrollMonth: run.payrollMonth, status: run.status, paidAt: run.paidAt, bankBatchRef: run.bankBatchRef }, payslip: item });
  });

  router.get('/payroll/runs/:id/bank-export', guard('salary-management'), requirePermission('salary-management:read'), (req, res) => {
    const run = c.crmHr.payrollRuns.find((r) => r.id === req.params.id);
    if (!run) throw AppError.notFound('PayrollRun', req.params.id);
    const csv = c.crmHr.buildBankExportCsv(run);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="NEFT_${run.payrollMonth}.csv"`);
    res.send(csv);
  });

  return router;
}
