import type {
  AttendanceStatus,
  CrmActivityType,
  CrmLeadSource,
  CrmLeadStage,
  Department,
  EmploymentType,
  LeaveType,
  OnboardingStage,
  OnboardingTaskCategory,
  OnboardingTaskStatus,
  PayrollRunStatus,
  ShiftType,
} from '@catering-erp/contracts';

export interface ClientCrmLead {
  id: string;
  leadNumber: string;
  companyName: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  stage: CrmLeadStage;
  source: CrmLeadSource;
  expectedDailyMeals: number;
  estimatedMonthlyValue: number;
  assignedTo: string;
  tastingDate?: string;
  nextFollowUpDate?: string;
  lostReason?: string;
  convertedCompanyId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientCrmActivity {
  id: string;
  leadId: string;
  type: CrmActivityType;
  summary: string;
  dueDate?: string;
  createdBy: string;
  createdAt: string;
}

export interface ClientCrmProposal {
  id: string;
  proposalNumber: string;
  leadId: string;
  breakfastRate: number;
  lunchRate: number;
  dinnerRate: number;
  snacksRate: number;
  expectedDailyMeals: number;
  serviceDaysPerMonth: number;
  taxPercent: number;
  monthlyEstimatedValue: number;
  validUntil: string;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED';
  sentAt?: string;
  acceptedAt?: string;
  notes: string;
  createdAt: string;
}

export interface ClientOnboardingTask {
  id: string;
  category: OnboardingTaskCategory;
  title: string;
  required: boolean;
  status: OnboardingTaskStatus;
  documentRef?: string;
  dueDate?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
}

export interface ClientOnboarding {
  id: string;
  onboardingCode: string;
  fullName: string;
  email: string;
  phone: string;
  designation: string;
  department: Department;
  locationLabel?: string;
  employmentType: EmploymentType;
  shift: Exclude<ShiftType, 'WEEKLY_OFF'>;
  expectedJoinDate: string;
  offeredMonthlySalary: number;
  stage: OnboardingStage;
  assignedBuddy: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  panNumber?: string;
  emergencyContact?: string;
  notes: string;
  employeeId?: string;
  completedAt?: string;
  tasks: ClientOnboardingTask[];
  createdAt: string;
}

export interface ClientAttendanceEntry {
  id: string;
  employeeId: string;
  attendanceDate: string;
  status: AttendanceStatus;
  shift: ShiftType;
  checkInTime?: string;
  checkOutTime?: string;
  overtimeHours: number;
  lateMinutes: number;
  notes?: string;
  markedBy: string;
}

export interface ClientLeaveRequest {
  id: string;
  requestNumber: string;
  employeeId: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  totalDays: number;
  isPaid: boolean;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approvedBy?: string;
  approvedAt?: string;
  rejectionNote?: string;
  createdAt: string;
}

export interface ClientShiftRoster {
  id: string;
  employeeId: string;
  rosterDate: string;
  shift: ShiftType;
  locationLabel?: string;
  notes?: string;
}

export interface ClientSalaryAdvance {
  id: string;
  advanceNumber: string;
  employeeId: string;
  amount: number;
  balanceAmount: number;
  monthlyRecoveryAmount: number;
  reason: string;
  requestedDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'RECOVERING' | 'RECOVERED';
  approvedBy?: string;
  approvedAt?: string;
}

export interface ClientPayrollItem {
  id: string;
  payrollRunId: string;
  employeeId: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  department: string;
  payrollMonth: string;
  workingDays: number;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  lateCount: number;
  overtimeHours: number;
  baseSalary: number;
  basicPay: number;
  hraPay: number;
  conveyanceAllowance: number;
  specialAllowance: number;
  overtimePay: number;
  bonus: number;
  grossEarnings: number;
  pfDeduction: number;
  esiDeduction: number;
  ptDeduction: number;
  tdsDeduction: number;
  lopDeduction: number;
  advanceRecovery: number;
  otherDeductions: number;
  deductions: number;
  employerPf: number;
  employerEsi: number;
  netPayable: number;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  uanNumber?: string;
  esiNumber?: string;
  panNumber?: string;
  remarks?: string;
  paymentRef?: string;
  status: PayrollRunStatus;
  paidAt?: string;
}

export interface ClientPayrollRun {
  id: string;
  runNumber: string;
  payrollMonth: string;
  workingDays: number;
  overtimeMultiplier: number;
  status: PayrollRunStatus;
  totalEmployees: number;
  totalGrossEarnings: number;
  totalOvertimePay: number;
  totalLopDeduction: number;
  totalPfContribution: number;
  totalEsiContribution: number;
  totalPtDeduction: number;
  totalTdsDeduction: number;
  totalAdvanceRecovery: number;
  totalDeductions: number;
  totalNetPayable: number;
  employerPfTotal: number;
  employerEsiTotal: number;
  paymentMethod?: string;
  bankBatchRef?: string;
  expenseId?: string;
  notes?: string;
  approvedBy?: string;
  approvedAt?: string;
  paidAt?: string;
  createdAt: string;
  items: ClientPayrollItem[];
}

export interface EmployeeAttendanceSummary {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  department: string;
  month: string;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  lateCount: number;
  weeklyOffDays: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  overtimeHours: number;
  attendancePct: number;
}
