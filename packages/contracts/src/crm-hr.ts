import { z } from 'zod';
import { isoDateSchema } from './common.js';

// ============================================================================
// CRM: LEADS, ACTIVITIES & PROPOSALS
// ============================================================================

export const crmLeadStageSchema = z.enum([
  'NEW',
  'CONTACTED',
  'QUALIFIED',
  'PROPOSAL_SENT',
  'TASTING_SCHEDULED',
  'NEGOTIATION',
  'WON',
  'LOST',
]);
export type CrmLeadStage = z.infer<typeof crmLeadStageSchema>;

export const crmLeadSourceSchema = z.enum([
  'WEBSITE',
  'REFERRAL',
  'COLD_OUTREACH',
  'TRADE_EVENT',
  'PARTNER',
  'INBOUND_CALL',
]);
export type CrmLeadSource = z.infer<typeof crmLeadSourceSchema>;

export const crmActivityTypeSchema = z.enum([
  'CALL',
  'EMAIL',
  'MEETING',
  'TASTING',
  'PROPOSAL',
  'NOTE',
  'STAGE_CHANGE',
]);
export type CrmActivityType = z.infer<typeof crmActivityTypeSchema>;

export const createCrmLeadSchema = z.object({
  companyName: z.string().min(2).max(160),
  industry: z.string().min(2).max(100).default('IT & Software'),
  contactName: z.string().min(2).max(120),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().min(6).max(30),
  city: z.string().min(2).max(80).default('Chennai'),
  source: crmLeadSourceSchema.default('WEBSITE'),
  expectedDailyMeals: z.coerce.number().int().positive().default(250),
  estimatedMonthlyValue: z.coerce.number().nonnegative().default(0),
  assignedTo: z.string().default('Priya Sharma'),
  tastingDate: isoDateSchema.optional().or(z.literal('')),
  nextFollowUpDate: isoDateSchema.optional().or(z.literal('')),
  notes: z.string().max(1000).default(''),
});

export const updateCrmLeadSchema = createCrmLeadSchema.partial().extend({
  stage: crmLeadStageSchema.optional(),
  lostReason: z.string().max(400).optional(),
});

export const createCrmActivitySchema = z.object({
  type: crmActivityTypeSchema,
  summary: z.string().min(2).max(600),
  dueDate: isoDateSchema.optional().or(z.literal('')),
});

export const createCrmProposalSchema = z.object({
  breakfastRate: z.coerce.number().nonnegative().default(65),
  lunchRate: z.coerce.number().nonnegative().default(125),
  dinnerRate: z.coerce.number().nonnegative().default(110),
  snacksRate: z.coerce.number().nonnegative().default(40),
  expectedDailyMeals: z.coerce.number().int().positive().default(300),
  serviceDaysPerMonth: z.coerce.number().int().min(1).max(31).default(26),
  taxPercent: z.coerce.number().min(0).max(28).default(5),
  validUntil: isoDateSchema,
  notes: z.string().max(600).default(''),
});

export const updateCrmProposalStatusSchema = z.object({
  status: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'REJECTED']),
});

export const convertLeadSchema = z.object({
  companyCode: z.string().regex(/^[A-Z0-9_-]{2,20}$/),
  locationName: z.string().min(2).max(160).optional(),
  capacity: z.coerce.number().int().positive().optional(),
  paymentTermsDays: z.coerce.number().int().min(0).max(180).default(30),
  contractStartDate: isoDateSchema.optional(),
  contractEndDate: isoDateSchema.optional(),
  lunchRate: z.coerce.number().nonnegative().default(125),
  breakfastRate: z.coerce.number().nonnegative().default(65),
  dinnerRate: z.coerce.number().nonnegative().default(110),
  snacksRate: z.coerce.number().nonnegative().default(40),
});

// ============================================================================
// EMPLOYEES & ONBOARDING
// ============================================================================

export const departmentSchema = z.enum([
  'KITCHEN',
  'CULINARY',
  'OPERATIONS',
  'SUPPLY_CHAIN',
  'FINANCE',
  'HR_ADMIN',
  'SALES_CRM',
]);
export type Department = z.infer<typeof departmentSchema>;

export const employmentTypeSchema = z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'DAILY_WAGE']);
export type EmploymentType = z.infer<typeof employmentTypeSchema>;

export const shiftTypeSchema = z.enum(['MORNING', 'AFTERNOON', 'NIGHT', 'GENERAL', 'WEEKLY_OFF']);
export type ShiftType = z.infer<typeof shiftTypeSchema>;

export const createEmployeeSchema = z.object({
  employeeCode: z.string().min(2).max(30).optional(),
  fullName: z.string().min(2).max(120),
  designation: z.string().min(2).max(100),
  department: departmentSchema,
  locationId: z.string().optional(),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional().or(z.literal('')),
  employmentType: employmentTypeSchema.default('FULL_TIME'),
  shift: shiftTypeSchema.exclude(['WEEKLY_OFF']).default('MORNING'),
  monthlySalary: z.coerce.number().positive(),
  joinedAt: isoDateSchema.optional(),
  bankName: z.string().max(100).optional(),
  bankAccountNumber: z.string().max(40).optional(),
  bankIfsc: z.string().max(20).optional(),
  panNumber: z.string().max(20).optional(),
  uanNumber: z.string().max(25).optional(),
  esiNumber: z.string().max(25).optional(),
  emergencyContact: z.string().max(120).optional(),
  pfApplicable: z.boolean().default(true),
  esiApplicable: z.boolean().default(false),
  basicPct: z.coerce.number().min(20).max(80).default(50),
  hraPct: z.coerce.number().min(0).max(40).default(20),
  conveyanceFixed: z.coerce.number().nonnegative().default(1600),
});

export const updateEmployeeSchema = createEmployeeSchema.partial().extend({
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'NOTICE_PERIOD', 'EXITED']).optional(),
  exitReason: z.string().max(400).optional(),
  relievedAt: isoDateSchema.optional(),
});

export const onboardingStageSchema = z.enum([
  'OFFER_ACCEPTED',
  'DOCUMENTS_PENDING',
  'VERIFICATION',
  'TRAINING',
  'READY_TO_ACTIVATE',
  'COMPLETED',
  'WITHDRAWN',
]);
export type OnboardingStage = z.infer<typeof onboardingStageSchema>;

export const onboardingTaskCategorySchema = z.enum([
  'KYC',
  'FSSAI_HYGIENE',
  'MEDICAL',
  'BANK',
  'UNIFORM',
  'ORIENTATION',
  'IT_ACCESS',
]);
export type OnboardingTaskCategory = z.infer<typeof onboardingTaskCategorySchema>;

export const onboardingTaskStatusSchema = z.enum(['PENDING', 'SUBMITTED', 'VERIFIED', 'REJECTED']);
export type OnboardingTaskStatus = z.infer<typeof onboardingTaskStatusSchema>;

export const createOnboardingSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().min(6).max(30),
  designation: z.string().min(2).max(100),
  department: departmentSchema,
  locationId: z.string().optional(),
  employmentType: employmentTypeSchema.default('FULL_TIME'),
  shift: shiftTypeSchema.exclude(['WEEKLY_OFF']).default('MORNING'),
  expectedJoinDate: isoDateSchema,
  offeredMonthlySalary: z.coerce.number().positive(),
  assignedBuddy: z.string().max(120).optional(),
  bankName: z.string().max(100).optional(),
  bankAccountNumber: z.string().max(40).optional(),
  bankIfsc: z.string().max(20).optional(),
  panNumber: z.string().max(20).optional(),
  emergencyContact: z.string().max(120).optional(),
  notes: z.string().max(600).default(''),
});

export const updateOnboardingTaskSchema = z.object({
  status: onboardingTaskStatusSchema,
  documentRef: z.string().max(200).optional(),
  notes: z.string().max(400).optional(),
});

// ============================================================================
// ATTENDANCE, SHIFT ROSTER & LEAVE MANAGEMENT
// ============================================================================

export const attendanceStatusSchema = z.enum([
  'PRESENT',
  'ABSENT',
  'HALF_DAY',
  'LATE',
  'ON_LEAVE',
  'HOLIDAY',
  'WEEKLY_OFF',
]);
export type AttendanceStatus = z.infer<typeof attendanceStatusSchema>;

export const markAttendanceSchema = z.object({
  employeeId: z.string().min(1),
  attendanceDate: isoDateSchema,
  status: attendanceStatusSchema,
  shift: shiftTypeSchema.default('MORNING'),
  checkInTime: z.string().max(10).optional(),
  checkOutTime: z.string().max(10).optional(),
  overtimeHours: z.coerce.number().min(0).max(16).default(0),
  lateMinutes: z.coerce.number().int().min(0).max(480).default(0),
  notes: z.string().max(300).optional(),
});

export const bulkAttendanceSchema = z.object({
  attendanceDate: isoDateSchema,
  shift: shiftTypeSchema.default('MORNING'),
  records: z.array(
    z.object({
      employeeId: z.string().min(1),
      status: attendanceStatusSchema,
      checkInTime: z.string().max(10).optional(),
      checkOutTime: z.string().max(10).optional(),
      overtimeHours: z.coerce.number().min(0).max(16).default(0),
      lateMinutes: z.coerce.number().int().min(0).max(480).default(0),
      notes: z.string().max(300).optional(),
    }),
  ).min(1),
});

export const leaveTypeSchema = z.enum(['CASUAL', 'SICK', 'EARNED', 'UNPAID', 'COMP_OFF']);
export type LeaveType = z.infer<typeof leaveTypeSchema>;

export const createLeaveRequestSchema = z.object({
  employeeId: z.string().min(1),
  leaveType: leaveTypeSchema,
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  reason: z.string().min(3).max(500),
});

export const decideLeaveRequestSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().max(400).optional(),
});

export const assignShiftRosterSchema = z.object({
  employeeId: z.string().min(1),
  rosterDate: isoDateSchema,
  shift: shiftTypeSchema,
  locationId: z.string().optional(),
  notes: z.string().max(200).optional(),
});

// ============================================================================
// PAYROLL & SALARY ADVANCES
// ============================================================================

export const payrollRunStatusSchema = z.enum([
  'DRAFT',
  'CALCULATED',
  'PENDING_APPROVAL',
  'APPROVED',
  'PAID',
]);
export type PayrollRunStatus = z.infer<typeof payrollRunStatusSchema>;

export const createSalaryAdvanceSchema = z.object({
  employeeId: z.string().min(1),
  amount: z.coerce.number().positive(),
  monthlyRecoveryAmount: z.coerce.number().positive(),
  reason: z.string().min(3).max(400),
  requestedDate: isoDateSchema.optional(),
});

export const decideSalaryAdvanceSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  note: z.string().max(300).optional(),
});

export const generatePayrollRunSchema = z.object({
  payrollMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Expected YYYY-MM format'),
  workingDays: z.coerce.number().int().min(1).max(31).default(26),
  overtimeMultiplier: z.coerce.number().min(1).max(3).default(1.5),
  notes: z.string().max(500).optional(),
});

export const adjustPayrollItemSchema = z.object({
  bonus: z.coerce.number().nonnegative().optional(),
  otherDeductions: z.coerce.number().nonnegative().optional(),
  tdsDeduction: z.coerce.number().nonnegative().optional(),
  overtimeHours: z.coerce.number().min(0).max(120).optional(),
  remarks: z.string().max(300).optional(),
});

export const payPayrollRunSchema = z.object({
  paymentMethod: z.enum(['BANK_TRANSFER', 'NEFT_RTGS', 'UPI', 'CHEQUE', 'CASH']).default('BANK_TRANSFER'),
  bankBatchRef: z.string().max(80).optional(),
  paidDate: isoDateSchema.optional(),
});
