import crypto from 'node:crypto';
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
import type { EmployeeRecord, ErpStateService } from './erp-state.service.js';

export interface CrmActivityRecord {
  id: string;
  leadId: string;
  type: CrmActivityType;
  summary: string;
  dueDate?: string;
  createdBy: string;
  createdAt: string;
}

export interface CrmProposalRecord {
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

export interface CrmLeadRecord {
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

export interface OnboardingTaskRecord {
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

export interface EmployeeOnboardingRecord {
  id: string;
  onboardingCode: string;
  fullName: string;
  email: string;
  phone: string;
  designation: string;
  department: Department;
  locationId?: string;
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
  tasks: OnboardingTaskRecord[];
  createdAt: string;
}

export interface AttendanceEntry {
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

export interface LeaveRequestRecord {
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

export interface ShiftRosterRecord {
  id: string;
  employeeId: string;
  rosterDate: string;
  shift: ShiftType;
  locationId?: string;
  notes?: string;
}

export interface SalaryAdvanceRecord {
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

export interface PayrollLineRecord {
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

export interface PayrollRunRecord {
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
  items: PayrollLineRecord[];
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Tamil Nadu monthly Professional Tax slab approximation (half-yearly slab divided by 6). */
function computeTamilNaduPT(monthlyGross: number): number {
  if (monthlyGross <= 3500) return 0;
  if (monthlyGross <= 5000) return 20;
  if (monthlyGross <= 7500) return 45;
  if (monthlyGross <= 10000) return 105;
  if (monthlyGross <= 12500) return 170;
  return 208;
}

function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  for (let d = new Date(start); d <= end && dates.length <= 62; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function createStandardOnboardingTasks(department: Department, dueDate: string): OnboardingTaskRecord[] {
  const isFoodRole = department === 'KITCHEN' || department === 'CULINARY' || department === 'OPERATIONS';
  const tasks: OnboardingTaskRecord[] = [
    { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'KYC', title: 'Aadhaar & PAN Card Verification', required: true, status: 'PENDING', dueDate },
    { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'KYC', title: 'Address Proof & Passport Photo', required: true, status: 'PENDING', dueDate },
    { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'BANK', title: 'Bank Passbook / Cancelled Cheque (NEFT)', required: true, status: 'PENDING', dueDate },
    { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'BANK', title: 'PF UAN & ESI Nomination Form', required: false, status: 'PENDING', dueDate },
    { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'ORIENTATION', title: 'HR Policy & Safety Induction', required: true, status: 'PENDING', dueDate },
  ];
  if (isFoodRole) {
    tasks.push(
      { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'FSSAI_HYGIENE', title: 'FSSAI Food Handler Hygiene Training', required: true, status: 'PENDING', dueDate },
      { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'MEDICAL', title: 'Medical Fitness & Blood Test Certificate', required: true, status: 'PENDING', dueDate },
      { id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'UNIFORM', title: 'Chef Coat, Apron, Hairnet & Safety Shoes', required: true, status: 'PENDING', dueDate },
    );
  } else {
    tasks.push({ id: `ot_${crypto.randomUUID().slice(0, 6)}`, category: 'IT_ACCESS', title: 'ERP Login, Email & Role Permissions', required: true, status: 'PENDING', dueDate });
  }
  return tasks;
}

function buildMonthAttendanceSeed(employees: EmployeeRecord[]): AttendanceEntry[] {
  const entries: AttendanceEntry[] = [];
  // Seed Dec 2026 days 01..28
  for (let day = 1; day <= 28; day++) {
    const dateStr = `2026-12-${String(day).padStart(2, '0')}`;
    const dow = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
    for (const emp of employees) {
      if (dow === 0) {
        entries.push({
          id: `att_${emp.id}_${dateStr}`,
          employeeId: emp.id,
          attendanceDate: dateStr,
          status: 'WEEKLY_OFF',
          shift: emp.shift ?? 'MORNING',
          overtimeHours: 0,
          lateMinutes: 0,
          markedBy: 'system',
        });
        continue;
      }
      let status: AttendanceStatus = 'PRESENT';
      let ot = 0;
      let late = 0;
      if (emp.id === 'emp-5' && (day === 11 || day === 12)) status = 'ABSENT';
      if (emp.id === 'emp-3' && day === 18) status = 'HALF_DAY';
      if (emp.id === 'emp-6' && day === 9) {
        status = 'LATE';
        late = 25;
      }
      if (emp.id === 'emp-1' && (day === 5 || day === 19 || day === 24)) ot = 2.5;
      if (emp.id === 'emp-5' && (day === 15 || day === 22)) ot = 3;
      if (emp.id === 'emp-6' && (day === 16 || day === 23)) ot = 2;
      entries.push({
        id: `att_${emp.id}_${dateStr}`,
        employeeId: emp.id,
        attendanceDate: dateStr,
        status,
        shift: emp.shift ?? 'MORNING',
        checkInTime: status === 'ABSENT' ? undefined : status === 'LATE' ? '06:55' : '06:30',
        checkOutTime: status === 'ABSENT' ? undefined : status === 'HALF_DAY' ? '11:00' : ot > 0 ? '17:30' : '15:00',
        overtimeHours: ot,
        lateMinutes: late,
        markedBy: 'system',
      });
    }
  }
  return entries;
}

export class CrmHrService {
  readonly leads: CrmLeadRecord[] = [
    {
      id: 'lead-1',
      leadNumber: 'LD-2026-0101',
      companyName: 'Zentrix FinTech Park',
      industry: 'IT & FinTech',
      contactName: 'Ramesh Balakrishnan',
      contactEmail: 'ramesh.b@zentrix.io',
      contactPhone: '+91 98402 11002',
      city: 'Chennai',
      stage: 'TASTING_SCHEDULED',
      source: 'REFERRAL',
      expectedDailyMeals: 450,
      estimatedMonthlyValue: 1462500,
      assignedTo: 'Meenakshi Devi',
      tastingDate: '2026-12-30',
      nextFollowUpDate: '2026-12-30',
      notes: 'Requires South Indian veg + millet options for 350 day-shift staff and snacks for evening sprint.',
      createdAt: '2026-12-10T09:30:00.000Z',
      updatedAt: '2026-12-27T11:20:00.000Z',
    },
    {
      id: 'lead-2',
      leadNumber: 'LD-2026-0102',
      companyName: 'Kovai Precision Gears Ltd',
      industry: 'Manufacturing',
      contactName: 'Arunachalam M',
      contactEmail: 'hr@kovaigears.in',
      contactPhone: '+91 94430 55441',
      city: 'Coimbatore',
      stage: 'PROPOSAL_SENT',
      source: 'COLD_OUTREACH',
      expectedDailyMeals: 800,
      estimatedMonthlyValue: 2392000,
      assignedTo: 'Meenakshi Devi',
      nextFollowUpDate: '2026-12-31',
      notes: '3-shift industrial canteen tender. Needs live breakfast counter and packed dinner boxes.',
      createdAt: '2026-12-14T10:00:00.000Z',
      updatedAt: '2026-12-26T16:10:00.000Z',
    },
    {
      id: 'lead-3',
      leadNumber: 'LD-2026-0103',
      companyName: 'MedSpring Biotech Campus',
      industry: 'Pharma & Biotech',
      contactName: 'Dr. Kavitha Subbu',
      contactEmail: 'admin@medspring.in',
      contactPhone: '+91 98409 77812',
      city: 'Chennai',
      stage: 'NEGOTIATION',
      source: 'WEBSITE',
      expectedDailyMeals: 300,
      estimatedMonthlyValue: 1092000,
      assignedTo: 'Meenakshi Devi',
      nextFollowUpDate: '2027-01-02',
      notes: 'Reviewing SLA clause for weekend shifts and FSSAI audit compliance report.',
      createdAt: '2026-12-05T08:45:00.000Z',
      updatedAt: '2026-12-28T10:15:00.000Z',
    },
    {
      id: 'lead-4',
      leadNumber: 'LD-2026-0104',
      companyName: 'Skyline Global Logistics',
      industry: 'Logistics',
      contactName: 'Prakash Venkat',
      contactEmail: 'prakash@skylinelog.com',
      contactPhone: '+91 97890 33221',
      city: 'Oragadam',
      stage: 'QUALIFIED',
      source: 'TRADE_EVENT',
      expectedDailyMeals: 280,
      estimatedMonthlyValue: 780000,
      assignedTo: 'Meenakshi Devi',
      nextFollowUpDate: '2027-01-04',
      notes: 'Met at Tamil Nadu Industrial Hospitality Expo. Needs lunch + evening tea.',
      createdAt: '2026-12-20T14:00:00.000Z',
      updatedAt: '2026-12-25T09:00:00.000Z',
    },
    {
      id: 'lead-5',
      leadNumber: 'LD-2026-0105',
      companyName: 'CrestView Design Studio',
      industry: 'Media & Design',
      contactName: 'Divya Natarajan',
      contactEmail: 'divya@crestview.co',
      contactPhone: '+91 99401 66442',
      city: 'Chennai',
      stage: 'WON',
      source: 'INBOUND_CALL',
      expectedDailyMeals: 160,
      estimatedMonthlyValue: 540800,
      assignedTo: 'Meenakshi Devi',
      notes: 'Agreed to 12-month catering contract starting Jan 2027. Ready to convert to Company!',
      createdAt: '2026-12-01T11:00:00.000Z',
      updatedAt: '2026-12-28T09:00:00.000Z',
    },
  ];

  readonly activities: CrmActivityRecord[] = [
    { id: 'act-1', leadId: 'lead-1', type: 'TASTING', summary: 'Scheduled executive food tasting at OMR central kitchen (Idli, Pongal, Veg Thali, Millet Kichadi).', dueDate: '2026-12-30', createdBy: 'Meenakshi Devi', createdAt: '2026-12-27T11:20:00.000Z' },
    { id: 'act-2', leadId: 'lead-2', type: 'PROPOSAL', summary: 'Sent commercial rate card PRP-2026-0201 (₹115 Lunch / ₹58 Breakfast / ₹105 Dinner).', createdBy: 'Meenakshi Devi', createdAt: '2026-12-26T16:10:00.000Z' },
    { id: 'act-3', leadId: 'lead-3', type: 'MEETING', summary: 'Legal review completed; negotiating 5% overage buffer and Net-30 billing terms.', dueDate: '2027-01-02', createdBy: 'Meenakshi Devi', createdAt: '2026-12-28T10:15:00.000Z' },
    { id: 'act-4', leadId: 'lead-5', type: 'STAGE_CHANGE', summary: 'Commercial terms approved verbally & email PO received. Stage moved to WON.', createdBy: 'Meenakshi Devi', createdAt: '2026-12-28T09:00:00.000Z' },
  ];

  readonly proposals: CrmProposalRecord[] = [
    {
      id: 'prp-1',
      proposalNumber: 'PRP-2026-0201',
      leadId: 'lead-2',
      breakfastRate: 58,
      lunchRate: 115,
      dinnerRate: 105,
      snacksRate: 35,
      expectedDailyMeals: 800,
      serviceDaysPerMonth: 26,
      taxPercent: 5,
      monthlyEstimatedValue: 2392000,
      validUntil: '2027-01-15',
      status: 'SENT',
      sentAt: '2026-12-26T16:00:00.000Z',
      notes: 'Includes stainless steel buffet setup & 2 dedicated site stewards per shift.',
      createdAt: '2026-12-26T15:30:00.000Z',
    },
    {
      id: 'prp-2',
      proposalNumber: 'PRP-2026-0202',
      leadId: 'lead-3',
      breakfastRate: 65,
      lunchRate: 140,
      dinnerRate: 120,
      snacksRate: 45,
      expectedDailyMeals: 300,
      serviceDaysPerMonth: 26,
      taxPercent: 5,
      monthlyEstimatedValue: 1092000,
      validUntil: '2027-01-20',
      status: 'ACCEPTED',
      sentAt: '2026-12-18T11:00:00.000Z',
      acceptedAt: '2026-12-24T17:00:00.000Z',
      notes: 'Low-oil diabetic-friendly lunch option included on Tuesdays & Thursdays.',
      createdAt: '2026-12-18T10:30:00.000Z',
    },
  ];

  readonly onboardings: EmployeeOnboardingRecord[] = [
    {
      id: 'onb-1',
      onboardingCode: 'ONB-2026-001',
      fullName: 'Saravanan Perumal',
      email: 'saravanan.p@annapoorna-erp.com',
      phone: '+91 98412 55001',
      designation: 'Tiffin Master Chef',
      department: 'KITCHEN',
      locationId: 'loc-abc-1',
      employmentType: 'FULL_TIME',
      shift: 'MORNING',
      expectedJoinDate: '2027-01-02',
      offeredMonthlySalary: 32000,
      stage: 'READY_TO_ACTIVATE',
      assignedBuddy: 'Murugan Selvam',
      bankName: 'Indian Bank',
      bankAccountNumber: '6601283940',
      bankIfsc: 'IDIB000T014',
      panNumber: 'KLMNO1234P',
      emergencyContact: 'Lakshmi (+91 98412 55002)',
      notes: '8 years experience in bulk corporate idli/dosa breakfast service.',
      tasks: [
        { id: 'ot-101', category: 'KYC', title: 'Aadhaar & PAN Card Verification', required: true, status: 'VERIFIED', documentRef: 'AADHAAR-XXXX-9102', verifiedBy: 'HR Manager', verifiedAt: '2026-12-26T10:00:00.000Z' },
        { id: 'ot-102', category: 'BANK', title: 'Bank Passbook / Cancelled Cheque (NEFT)', required: true, status: 'VERIFIED', documentRef: 'CHQ-IB-00291', verifiedBy: 'HR Manager', verifiedAt: '2026-12-26T11:00:00.000Z' },
        { id: 'ot-103', category: 'FSSAI_HYGIENE', title: 'FSSAI Food Handler Hygiene Training', required: true, status: 'VERIFIED', documentRef: 'FSSAI-TN-2026-881', verifiedBy: 'Kitchen Manager', verifiedAt: '2026-12-27T14:00:00.000Z' },
        { id: 'ot-104', category: 'MEDICAL', title: 'Medical Fitness & Blood Test Certificate', required: true, status: 'VERIFIED', documentRef: 'MED-APOLLO-772', verifiedBy: 'HR Manager', verifiedAt: '2026-12-27T16:00:00.000Z' },
        { id: 'ot-105', category: 'UNIFORM', title: 'Chef Coat, Apron, Hairnet & Safety Shoes', required: true, status: 'VERIFIED', verifiedBy: 'Store Officer', verifiedAt: '2026-12-28T08:00:00.000Z' },
        { id: 'ot-106', category: 'ORIENTATION', title: 'HR Policy & Safety Induction', required: true, status: 'VERIFIED', verifiedBy: 'HR Manager', verifiedAt: '2026-12-28T09:30:00.000Z' },
      ],
      createdAt: '2026-12-22T09:00:00.000Z',
    },
    {
      id: 'onb-2',
      onboardingCode: 'ONB-2026-002',
      fullName: 'Revathi Shanmugam',
      email: 'revathi.s@annapoorna-erp.com',
      phone: '+91 98412 66012',
      designation: 'Quality & Hygiene Auditor',
      department: 'OPERATIONS',
      locationId: 'loc-xyz-1',
      employmentType: 'FULL_TIME',
      shift: 'GENERAL',
      expectedJoinDate: '2027-01-06',
      offeredMonthlySalary: 36000,
      stage: 'DOCUMENTS_PENDING',
      assignedBuddy: 'Anitha Krishnan',
      notes: 'FSSAI FoSTaC certified auditor for industrial plant mess.',
      tasks: createStandardOnboardingTasks('OPERATIONS', '2027-01-05'),
      createdAt: '2026-12-26T12:00:00.000Z',
    },
  ];

  readonly attendance: AttendanceEntry[];
  readonly leaveRequests: LeaveRequestRecord[] = [
    {
      id: 'lv-1',
      requestNumber: 'LV-2026-0041',
      employeeId: 'emp-3',
      leaveType: 'CASUAL',
      startDate: '2026-12-30',
      endDate: '2026-12-31',
      totalDays: 2,
      isPaid: true,
      reason: 'Family function in Madurai',
      status: 'PENDING',
      createdAt: '2026-12-27T09:00:00.000Z',
    },
    {
      id: 'lv-2',
      requestNumber: 'LV-2026-0042',
      employeeId: 'emp-5',
      leaveType: 'UNPAID',
      startDate: '2026-12-11',
      endDate: '2026-12-12',
      totalDays: 2,
      isPaid: false,
      reason: 'Personal emergency travel',
      status: 'APPROVED',
      approvedBy: 'owner@annapoorna-erp.com',
      approvedAt: '2026-12-10T18:00:00.000Z',
      createdAt: '2026-12-10T12:00:00.000Z',
    },
  ];

  readonly shiftRosters: ShiftRosterRecord[] = [];
  readonly salaryAdvances: SalaryAdvanceRecord[] = [
    {
      id: 'adv-1',
      advanceNumber: 'ADV-2026-0011',
      employeeId: 'emp-5',
      amount: 10000,
      balanceAmount: 6000,
      monthlyRecoveryAmount: 2000,
      reason: 'Medical expense advance',
      requestedDate: '2026-10-15',
      status: 'RECOVERING',
      approvedBy: 'owner@annapoorna-erp.com',
      approvedAt: '2026-10-16T10:00:00.000Z',
    },
    {
      id: 'adv-2',
      advanceNumber: 'ADV-2026-0012',
      employeeId: 'emp-6',
      amount: 6000,
      balanceAmount: 6000,
      monthlyRecoveryAmount: 1500,
      reason: 'House shifting deposit',
      requestedDate: '2026-12-22',
      status: 'PENDING',
    },
  ];

  readonly payrollRuns: PayrollRunRecord[] = [];

  constructor(private readonly erp: ErpStateService) {
    this.attendance = buildMonthAttendanceSeed(this.erp.employees);
    // Pre-generate Nov 2026 as a PAID historical run for immediate payslips & analytics
    const novRun = this.generatePayrollRun('2026-11', 26, 1.5, 'Completed November 2026 salary cycle');
    novRun.status = 'PAID';
    novRun.approvedBy = 'owner@annapoorna-erp.com';
    novRun.approvedAt = '2026-12-01T10:00:00.000Z';
    novRun.paidAt = '2026-12-02T14:30:00.000Z';
    novRun.paymentMethod = 'NEFT_RTGS';
    novRun.bankBatchRef = 'NEFT-202611-ANNAP001';
    for (const item of novRun.items) {
      item.status = 'PAID';
      item.paidAt = novRun.paidAt;
      item.paymentRef = `${novRun.bankBatchRef}-${item.employeeCode}`;
    }
  }

  // ---- CRM ----
  addLead(input: {
    companyName: string;
    industry: string;
    contactName: string;
    contactEmail?: string;
    contactPhone: string;
    city: string;
    source: CrmLeadSource;
    expectedDailyMeals: number;
    estimatedMonthlyValue: number;
    assignedTo: string;
    tastingDate?: string;
    nextFollowUpDate?: string;
    notes: string;
  }): CrmLeadRecord {
    const now = new Date().toISOString();
    const estValue = input.estimatedMonthlyValue > 0 ? input.estimatedMonthlyValue : input.expectedDailyMeals * 125 * 26;
    const lead: CrmLeadRecord = {
      id: `lead_${crypto.randomUUID().slice(0, 8)}`,
      leadNumber: `LD-2026-${106 + this.leads.length}`,
      companyName: input.companyName,
      industry: input.industry,
      contactName: input.contactName,
      contactEmail: input.contactEmail ?? '',
      contactPhone: input.contactPhone,
      city: input.city,
      stage: 'NEW',
      source: input.source,
      expectedDailyMeals: input.expectedDailyMeals,
      estimatedMonthlyValue: estValue,
      assignedTo: input.assignedTo,
      tastingDate: input.tastingDate || undefined,
      nextFollowUpDate: input.nextFollowUpDate || undefined,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    };
    this.leads.unshift(lead);
    this.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      type: 'NOTE',
      summary: `New lead created from ${lead.source} (${lead.expectedDailyMeals} est. meals/day).`,
      createdBy: lead.assignedTo,
      createdAt: now,
    });
    return lead;
  }

  updateLeadStage(leadId: string, stage: CrmLeadStage, actorName: string, lostReason?: string) {
    const lead = this.leads.find((l) => l.id === leadId);
    if (!lead) return null;
    const prev = lead.stage;
    lead.stage = stage;
    if (lostReason) lead.lostReason = lostReason;
    lead.updatedAt = new Date().toISOString();
    this.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      leadId,
      type: 'STAGE_CHANGE',
      summary: `Stage moved ${prev} → ${stage}${lostReason ? ` (${lostReason})` : ''}`,
      createdBy: actorName,
      createdAt: lead.updatedAt,
    });
    return lead;
  }

  addProposal(
    leadId: string,
    input: {
      breakfastRate: number;
      lunchRate: number;
      dinnerRate: number;
      snacksRate: number;
      expectedDailyMeals: number;
      serviceDaysPerMonth: number;
      taxPercent: number;
      validUntil: string;
      notes: string;
    },
  ): CrmProposalRecord | null {
    const lead = this.leads.find((l) => l.id === leadId);
    if (!lead) return null;
    const perDay = input.breakfastRate * 0.4 + input.lunchRate + input.dinnerRate * 0.3 + input.snacksRate * 0.5;
    const baseMonthly = input.expectedDailyMeals * perDay * input.serviceDaysPerMonth;
    const monthlyEstimatedValue = round2(baseMonthly * (1 + input.taxPercent / 100));
    const proposal: CrmProposalRecord = {
      id: `prp_${crypto.randomUUID().slice(0, 8)}`,
      proposalNumber: `PRP-2026-${203 + this.proposals.length}`,
      leadId,
      ...input,
      monthlyEstimatedValue,
      status: 'DRAFT',
      createdAt: new Date().toISOString(),
    };
    this.proposals.unshift(proposal);
    lead.estimatedMonthlyValue = monthlyEstimatedValue;
    lead.updatedAt = proposal.createdAt;
    this.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      leadId,
      type: 'PROPOSAL',
      summary: `Drafted proposal ${proposal.proposalNumber} (est. ₹${monthlyEstimatedValue.toLocaleString('en-IN')}/mo).`,
      createdBy: 'CRM Team',
      createdAt: proposal.createdAt,
    });
    return proposal;
  }

  convertLeadToCompany(
    leadId: string,
    tenantId: string,
    input: {
      companyCode: string;
      locationName?: string;
      capacity?: number;
      paymentTermsDays: number;
      contractStartDate?: string;
      contractEndDate?: string;
      breakfastRate: number;
      lunchRate: number;
      dinnerRate: number;
      snacksRate: number;
    },
  ) {
    const lead = this.leads.find((l) => l.id === leadId);
    if (!lead) return null;
    if (lead.convertedCompanyId) {
      const existing = this.erp.companies.find((c) => c.id === lead.convertedCompanyId);
      return { lead, company: existing, alreadyConverted: true };
    }

    const companyId = `cmp_${crypto.randomUUID().slice(0, 8)}`;
    const company = {
      id: companyId,
      tenantId,
      code: input.companyCode.toUpperCase(),
      name: lead.companyName,
      industry: lead.industry,
      contactName: lead.contactName,
      contactEmail: lead.contactEmail,
      contactPhone: lead.contactPhone,
      logoUrl: '',
      coverImageUrl: '/images/veg-meals.jpg',
      billingCurrency: 'INR',
      paymentTermsDays: input.paymentTermsDays,
      monthlyRevenue: Math.round(lead.estimatedMonthlyValue),
      monthlyFoodCost: Math.round(lead.estimatedMonthlyValue * 0.48),
      dailyMealAvg: lead.expectedDailyMeals,
      status: 'ACTIVE' as const,
      customAttributes: { cateringTier: 'CORPORATE', convertedFromLead: lead.leadNumber },
    };
    this.erp.companies.unshift(company);

    const location = {
      id: `loc_${crypto.randomUUID().slice(0, 8)}`,
      companyId,
      code: `${company.code}-01`,
      name: input.locationName || `${lead.city} Campus Mess`,
      city: lead.city,
      state: 'Tamil Nadu',
      capacity: input.capacity ?? Math.round(lead.expectedDailyMeals * 1.25),
    };
    this.erp.locations.push(location);

    const startDate = input.contractStartDate || new Date().toISOString().slice(0, 10);
    const endDate = input.contractEndDate || '2027-12-31';
    const contract = {
      id: `ctr_${crypto.randomUUID().slice(0, 8)}`,
      companyId,
      contractNumber: `CTR-${company.code}-2027-01`,
      startDate,
      endDate,
      breakfastRate: input.breakfastRate,
      lunchRate: input.lunchRate,
      dinnerRate: input.dinnerRate,
      snacksRate: input.snacksRate,
      minDailyMeals: Math.round(lead.expectedDailyMeals * 0.7),
      maxDailyMeals: Math.round(lead.expectedDailyMeals * 1.3),
      overageApprovalThresholdPct: 10,
      taxPercent: 5,
      status: 'ACTIVE' as const,
    };
    this.erp.contracts.unshift(contract);

    lead.stage = 'WON';
    lead.convertedCompanyId = companyId;
    lead.updatedAt = new Date().toISOString();
    this.activities.unshift({
      id: `act_${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      type: 'STAGE_CHANGE',
      summary: `Converted to Client Company ${company.code} + Location ${location.code} + Contract ${contract.contractNumber}.`,
      createdBy: 'CRM Team',
      createdAt: lead.updatedAt,
    });
    return { lead, company, location, contract, alreadyConverted: false };
  }

  // ---- Onboarding ----
  createOnboarding(input: {
    fullName: string;
    email?: string;
    phone: string;
    designation: string;
    department: Department;
    locationId?: string;
    employmentType: EmploymentType;
    shift: Exclude<ShiftType, 'WEEKLY_OFF'>;
    expectedJoinDate: string;
    offeredMonthlySalary: number;
    assignedBuddy?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    panNumber?: string;
    emergencyContact?: string;
    notes: string;
  }): EmployeeOnboardingRecord {
    const rec: EmployeeOnboardingRecord = {
      id: `onb_${crypto.randomUUID().slice(0, 8)}`,
      onboardingCode: `ONB-2026-${String(this.onboardings.length + 1).padStart(3, '0')}`,
      fullName: input.fullName,
      email: input.email ?? '',
      phone: input.phone,
      designation: input.designation,
      department: input.department,
      locationId: input.locationId,
      employmentType: input.employmentType,
      shift: input.shift,
      expectedJoinDate: input.expectedJoinDate,
      offeredMonthlySalary: input.offeredMonthlySalary,
      stage: 'OFFER_ACCEPTED',
      assignedBuddy: input.assignedBuddy ?? 'Murugan Selvam',
      bankName: input.bankName,
      bankAccountNumber: input.bankAccountNumber,
      bankIfsc: input.bankIfsc,
      panNumber: input.panNumber,
      emergencyContact: input.emergencyContact,
      notes: input.notes,
      tasks: createStandardOnboardingTasks(input.department, input.expectedJoinDate),
      createdAt: new Date().toISOString(),
    };
    this.onboardings.unshift(rec);
    return rec;
  }

  updateOnboardingTask(
    onboardingId: string,
    taskId: string,
    patch: { status: OnboardingTaskStatus; documentRef?: string; notes?: string },
    verifier: string,
  ) {
    const rec = this.onboardings.find((o) => o.id === onboardingId);
    if (!rec) return null;
    const task = rec.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    task.status = patch.status;
    if (patch.documentRef !== undefined) task.documentRef = patch.documentRef;
    if (patch.notes !== undefined) task.notes = patch.notes;
    if (patch.status === 'VERIFIED') {
      task.verifiedBy = verifier;
      task.verifiedAt = new Date().toISOString();
    }

    const reqTasks = rec.tasks.filter((t) => t.required);
    const verifiedReq = reqTasks.filter((t) => t.status === 'VERIFIED').length;
    if (rec.stage !== 'COMPLETED') {
      if (verifiedReq === reqTasks.length && reqTasks.length > 0) {
        rec.stage = 'READY_TO_ACTIVATE';
      } else if (rec.tasks.some((t) => t.status === 'SUBMITTED' || t.status === 'VERIFIED')) {
        rec.stage = 'VERIFICATION';
      } else {
        rec.stage = 'DOCUMENTS_PENDING';
      }
    }
    return { onboarding: rec, task };
  }

  activateOnboarding(onboardingId: string, force = false) {
    const rec = this.onboardings.find((o) => o.id === onboardingId);
    if (!rec) return { ok: false as const, reason: 'NOT_FOUND' };
    if (rec.employeeId) {
      const existing = this.erp.employees.find((e) => e.id === rec.employeeId);
      return { ok: true as const, onboarding: rec, employee: existing, alreadyActivated: true };
    }
    const pendingMandatory = rec.tasks.filter((t) => t.required && t.status !== 'VERIFIED');
    if (pendingMandatory.length > 0 && !force) {
      return {
        ok: false as const,
        reason: 'TASKS_INCOMPLETE',
        pendingTasks: pendingMandatory.map((t) => t.title),
      };
    }

    const nextNum = this.erp.employees.length + 1;
    const employee: EmployeeRecord = {
      id: `emp_${crypto.randomUUID().slice(0, 8)}`,
      employeeCode: `EMP-${String(nextNum).padStart(3, '0')}`,
      fullName: rec.fullName,
      designation: rec.designation,
      department: rec.department,
      locationId: rec.locationId,
      phone: rec.phone,
      email: rec.email,
      employmentType: rec.employmentType,
      shift: rec.shift,
      monthlySalary: rec.offeredMonthlySalary,
      basicPct: 50,
      hraPct: 20,
      conveyanceFixed: rec.offeredMonthlySalary > 21000 ? 1600 : 1000,
      pfApplicable: true,
      esiApplicable: rec.offeredMonthlySalary <= 21000,
      bankName: rec.bankName,
      bankAccountNumber: rec.bankAccountNumber,
      bankIfsc: rec.bankIfsc,
      panNumber: rec.panNumber,
      emergencyContact: rec.emergencyContact,
      onboardingId: rec.id,
      joinedAt: rec.expectedJoinDate,
      attendanceRatePct: 100,
      status: 'ACTIVE',
    };
    this.erp.employees.unshift(employee);
    rec.employeeId = employee.id;
    rec.stage = 'COMPLETED';
    rec.completedAt = new Date().toISOString();
    return { ok: true as const, onboarding: rec, employee, alreadyActivated: false };
  }

  // ---- Attendance & Leave ----
  markAttendance(input: {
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
  }): AttendanceEntry {
    const idx = this.attendance.findIndex(
      (a) => a.employeeId === input.employeeId && a.attendanceDate === input.attendanceDate,
    );
    const entry: AttendanceEntry = {
      id: idx >= 0 ? this.attendance[idx].id : `att_${crypto.randomUUID().slice(0, 8)}`,
      ...input,
    };
    if (idx >= 0) this.attendance[idx] = entry;
    else this.attendance.unshift(entry);
    this.refreshEmployeeAttendanceRate(input.employeeId, input.attendanceDate.slice(0, 7));
    return entry;
  }

  refreshEmployeeAttendanceRate(employeeId: string, month: string) {
    const emp = this.erp.employees.find((e) => e.id === employeeId);
    if (!emp) return;
    const rows = this.attendance.filter(
      (a) => a.employeeId === employeeId && a.attendanceDate.startsWith(month) && a.status !== 'WEEKLY_OFF' && a.status !== 'HOLIDAY',
    );
    if (rows.length === 0) return;
    const score = rows.reduce((s, r) => {
      if (r.status === 'PRESENT' || r.status === 'LATE') return s + 1;
      if (r.status === 'HALF_DAY') return s + 0.5;
      return s;
    }, 0);
    emp.attendanceRatePct = Math.round((score / rows.length) * 100);
  }

  getMonthlyAttendanceSummary(month: string) {
    return this.erp.employees
      .filter((e) => e.status !== 'EXITED')
      .map((emp) => {
        const rows = this.attendance.filter((a) => a.employeeId === emp.id && a.attendanceDate.startsWith(month));
        const presentDays = rows.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
        const lateCount = rows.filter((r) => r.status === 'LATE').length;
        const halfDays = rows.filter((r) => r.status === 'HALF_DAY').length;
        const absentDays = rows.filter((r) => r.status === 'ABSENT').length;
        const weeklyOffDays = rows.filter((r) => r.status === 'WEEKLY_OFF' || r.status === 'HOLIDAY').length;
        const onLeaveDays = rows.filter((r) => r.status === 'ON_LEAVE').length;
        const overtimeHours = round2(rows.reduce((s, r) => s + r.overtimeHours, 0));

        const approvedLeaves = this.leaveRequests.filter(
          (l) => l.employeeId === emp.id && l.status === 'APPROVED' && (l.startDate.startsWith(month) || l.endDate.startsWith(month)),
        );
        const paidLeaveDays = approvedLeaves.filter((l) => l.isPaid).reduce((s, l) => s + l.totalDays, 0);
        const unpaidLeaveDays = approvedLeaves.filter((l) => !l.isPaid).reduce((s, l) => s + l.totalDays, 0);

        const trackedWorkDays = presentDays + halfDays + absentDays + onLeaveDays;
        const attendancePct =
          trackedWorkDays > 0 ? Math.round(((presentDays + halfDays * 0.5 + paidLeaveDays) / trackedWorkDays) * 100) : emp.attendanceRatePct;

        return {
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          fullName: emp.fullName,
          department: emp.department,
          month,
          presentDays,
          halfDays,
          absentDays,
          lateCount,
          weeklyOffDays,
          paidLeaveDays,
          unpaidLeaveDays,
          overtimeHours,
          attendancePct: Math.min(100, attendancePct),
        };
      });
  }

  createLeaveRequest(input: { employeeId: string; leaveType: LeaveType; startDate: string; endDate: string; reason: string }) {
    const dates = enumerateDates(input.startDate, input.endDate);
    const totalDays = Math.max(1, dates.length);
    const rec: LeaveRequestRecord = {
      id: `lv_${crypto.randomUUID().slice(0, 8)}`,
      requestNumber: `LV-2026-${43 + this.leaveRequests.length}`,
      employeeId: input.employeeId,
      leaveType: input.leaveType,
      startDate: input.startDate,
      endDate: input.endDate,
      totalDays,
      isPaid: input.leaveType !== 'UNPAID',
      reason: input.reason,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    this.leaveRequests.unshift(rec);
    return rec;
  }

  applyApprovedLeaveToAttendance(leave: LeaveRequestRecord, markedBy: string) {
    const emp = this.erp.employees.find((e) => e.id === leave.employeeId);
    for (const dateStr of enumerateDates(leave.startDate, leave.endDate)) {
      this.markAttendance({
        employeeId: leave.employeeId,
        attendanceDate: dateStr,
        status: leave.isPaid ? 'ON_LEAVE' : 'ABSENT',
        shift: emp?.shift ?? 'MORNING',
        overtimeHours: 0,
        lateMinutes: 0,
        notes: `${leave.leaveType} Leave (${leave.requestNumber})`,
        markedBy,
      });
    }
  }

  // ---- Payroll ----
  generatePayrollRun(payrollMonth: string, workingDays = 26, overtimeMultiplier = 1.5, notes?: string): PayrollRunRecord {
    const existingIdx = this.payrollRuns.findIndex((r) => r.payrollMonth === payrollMonth);
    if (existingIdx >= 0 && this.payrollRuns[existingIdx].status === 'PAID') {
      return this.payrollRuns[existingIdx];
    }

    const runId = existingIdx >= 0 ? this.payrollRuns[existingIdx].id : `prn_${crypto.randomUUID().slice(0, 8)}`;
    const runNumber = existingIdx >= 0 ? this.payrollRuns[existingIdx].runNumber : `PAYRUN-${payrollMonth}`;
    const summaryMap = new Map(this.getMonthlyAttendanceSummary(payrollMonth).map((s) => [s.employeeId, s]));

    const items: PayrollLineRecord[] = this.erp.employees
      .filter((e) => e.status !== 'EXITED')
      .map((emp) => {
        const att = summaryMap.get(emp.id);
        const hasTrackedRows = Boolean(
          att && att.presentDays + att.halfDays + att.absentDays + att.paidLeaveDays + att.unpaidLeaveDays > 0,
        );
        const presentDays = hasTrackedRows ? att!.presentDays : workingDays;
        const halfDays = att?.halfDays ?? 0;
        const absentDays = att?.absentDays ?? 0;
        const paidLeaveDays = att?.paidLeaveDays ?? 0;
        const unpaidLeaveDays = att?.unpaidLeaveDays ?? 0;
        const lateCount = att?.lateCount ?? 0;
        const overtimeHours = att?.overtimeHours ?? 0;

        // Loss of Pay days: Absent (excluding already counted unpaid leave to prevent double deduction) + 0.5 * half-days
        const effectiveAbsent = Math.max(absentDays, unpaidLeaveDays);
        const lopDays = Math.min(workingDays, effectiveAbsent + halfDays * 0.5);
        const perDaySalary = emp.monthlySalary / Math.max(1, workingDays);
        const lopDeduction = round2(perDaySalary * lopDays);

        const basicPct = (emp.basicPct ?? 50) / 100;
        const hraPct = (emp.hraPct ?? 20) / 100;
        const conveyanceAllowance = emp.conveyanceFixed ?? (emp.monthlySalary > 21000 ? 1600 : 1000);
        const basicPay = round2(emp.monthlySalary * basicPct);
        const hraPay = round2(emp.monthlySalary * hraPct);
        const specialAllowance = round2(Math.max(0, emp.monthlySalary - basicPay - hraPay - conveyanceAllowance));

        const hourlyRate = emp.monthlySalary / Math.max(1, workingDays * 8);
        const overtimePay = round2(hourlyRate * overtimeMultiplier * overtimeHours);
        const bonus = 0;

        const grossEarnings = round2(basicPay + hraPay + conveyanceAllowance + specialAllowance + overtimePay + bonus);
        const earnedGross = round2(Math.max(0, grossEarnings - lopDeduction));

        const pfWage = Math.min(15000, Math.max(0, basicPay - lopDeduction * basicPct));
        const pfDeduction = emp.pfApplicable !== false ? round2(pfWage * 0.12) : 0;
        const employerPf = emp.pfApplicable !== false ? round2(pfWage * 0.12) : 0;

        const esiApplicable = emp.esiApplicable ?? emp.monthlySalary <= 21000;
        const esiDeduction = esiApplicable && earnedGross <= 21000 ? round2(earnedGross * 0.0075) : 0;
        const employerEsi = esiApplicable && earnedGross <= 21000 ? round2(earnedGross * 0.0325) : 0;

        const ptDeduction = computeTamilNaduPT(earnedGross);
        const tdsDeduction = earnedGross > 50000 ? round2((earnedGross - 50000) * 0.1) : 0;

        const activeAdvance = this.salaryAdvances.find(
          (a) => a.employeeId === emp.id && (a.status === 'APPROVED' || a.status === 'RECOVERING') && a.balanceAmount > 0,
        );
        const advanceRecovery = activeAdvance ? round2(Math.min(activeAdvance.monthlyRecoveryAmount, activeAdvance.balanceAmount)) : 0;
        const otherDeductions = 0;

        const deductions = round2(pfDeduction + esiDeduction + ptDeduction + tdsDeduction + lopDeduction + advanceRecovery + otherDeductions);
        const netPayable = round2(Math.max(0, grossEarnings - deductions));

        return {
          id: `payitem_${crypto.randomUUID().slice(0, 8)}`,
          payrollRunId: runId,
          employeeId: emp.id,
          employeeCode: emp.employeeCode,
          fullName: emp.fullName,
          designation: emp.designation,
          department: emp.department,
          payrollMonth,
          workingDays,
          presentDays,
          halfDays,
          absentDays,
          paidLeaveDays,
          unpaidLeaveDays,
          lateCount,
          overtimeHours,
          baseSalary: emp.monthlySalary,
          basicPay,
          hraPay,
          conveyanceAllowance,
          specialAllowance,
          overtimePay,
          bonus,
          grossEarnings,
          pfDeduction,
          esiDeduction,
          ptDeduction,
          tdsDeduction,
          lopDeduction,
          advanceRecovery,
          otherDeductions,
          deductions,
          employerPf,
          employerEsi,
          netPayable,
          bankName: emp.bankName,
          bankAccountNumber: emp.bankAccountNumber,
          bankIfsc: emp.bankIfsc,
          uanNumber: emp.uanNumber,
          esiNumber: emp.esiNumber,
          panNumber: emp.panNumber,
          status: 'CALCULATED' as PayrollRunStatus,
        };
      });

    const run: PayrollRunRecord = {
      id: runId,
      runNumber,
      payrollMonth,
      workingDays,
      overtimeMultiplier,
      status: 'CALCULATED',
      totalEmployees: items.length,
      totalGrossEarnings: 0,
      totalOvertimePay: 0,
      totalLopDeduction: 0,
      totalPfContribution: 0,
      totalEsiContribution: 0,
      totalPtDeduction: 0,
      totalTdsDeduction: 0,
      totalAdvanceRecovery: 0,
      totalDeductions: 0,
      totalNetPayable: 0,
      employerPfTotal: 0,
      employerEsiTotal: 0,
      notes,
      createdAt: new Date().toISOString(),
      items,
    };
    this.recomputeRunTotals(run);

    if (existingIdx >= 0) this.payrollRuns[existingIdx] = run;
    else this.payrollRuns.unshift(run);
    return run;
  }

  recomputeRunTotals(run: PayrollRunRecord) {
    run.totalEmployees = run.items.length;
    run.totalGrossEarnings = round2(run.items.reduce((s, i) => s + i.grossEarnings, 0));
    run.totalOvertimePay = round2(run.items.reduce((s, i) => s + i.overtimePay, 0));
    run.totalLopDeduction = round2(run.items.reduce((s, i) => s + i.lopDeduction, 0));
    run.totalPfContribution = round2(run.items.reduce((s, i) => s + i.pfDeduction, 0));
    run.totalEsiContribution = round2(run.items.reduce((s, i) => s + i.esiDeduction, 0));
    run.totalPtDeduction = round2(run.items.reduce((s, i) => s + i.ptDeduction, 0));
    run.totalTdsDeduction = round2(run.items.reduce((s, i) => s + i.tdsDeduction, 0));
    run.totalAdvanceRecovery = round2(run.items.reduce((s, i) => s + i.advanceRecovery, 0));
    run.totalDeductions = round2(run.items.reduce((s, i) => s + i.deductions, 0));
    run.totalNetPayable = round2(run.items.reduce((s, i) => s + i.netPayable, 0));
    run.employerPfTotal = round2(run.items.reduce((s, i) => s + i.employerPf, 0));
    run.employerEsiTotal = round2(run.items.reduce((s, i) => s + i.employerEsi, 0));
  }

  adjustPayrollItem(
    runId: string,
    itemId: string,
    patch: { bonus?: number; otherDeductions?: number; tdsDeduction?: number; overtimeHours?: number; remarks?: string },
  ) {
    const run = this.payrollRuns.find((r) => r.id === runId);
    if (!run || (run.status !== 'DRAFT' && run.status !== 'CALCULATED')) return null;
    const item = run.items.find((i) => i.id === itemId);
    if (!item) return null;

    if (patch.bonus !== undefined) item.bonus = round2(patch.bonus);
    if (patch.otherDeductions !== undefined) item.otherDeductions = round2(patch.otherDeductions);
    if (patch.tdsDeduction !== undefined) item.tdsDeduction = round2(patch.tdsDeduction);
    if (patch.overtimeHours !== undefined) {
      item.overtimeHours = patch.overtimeHours;
      const hourlyRate = item.baseSalary / Math.max(1, item.workingDays * 8);
      item.overtimePay = round2(hourlyRate * run.overtimeMultiplier * item.overtimeHours);
    }
    if (patch.remarks !== undefined) item.remarks = patch.remarks;

    item.grossEarnings = round2(item.basicPay + item.hraPay + item.conveyanceAllowance + item.specialAllowance + item.overtimePay + item.bonus);
    item.deductions = round2(
      item.pfDeduction + item.esiDeduction + item.ptDeduction + item.tdsDeduction + item.lopDeduction + item.advanceRecovery + item.otherDeductions,
    );
    item.netPayable = round2(Math.max(0, item.grossEarnings - item.deductions));
    this.recomputeRunTotals(run);
    return { run, item };
  }

  markPayrollPaid(runId: string, paymentMethod: string, bankBatchRef?: string, paidDate?: string) {
    const run = this.payrollRuns.find((r) => r.id === runId);
    if (!run || run.status !== 'APPROVED') return null;

    const batchRef = bankBatchRef || `NEFT-${run.payrollMonth.replace('-', '')}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`;
    const paidAt = paidDate ? `${paidDate}T12:00:00.000Z` : new Date().toISOString();

    run.status = 'PAID';
    run.paymentMethod = paymentMethod;
    run.bankBatchRef = batchRef;
    run.paidAt = paidAt;

    for (const item of run.items) {
      item.status = 'PAID';
      item.paidAt = paidAt;
      item.paymentRef = `${batchRef}-${item.employeeCode}`;
      if (item.advanceRecovery > 0) {
        const adv = this.salaryAdvances.find(
          (a) => a.employeeId === item.employeeId && (a.status === 'APPROVED' || a.status === 'RECOVERING') && a.balanceAmount > 0,
        );
        if (adv) {
          adv.balanceAmount = round2(Math.max(0, adv.balanceAmount - item.advanceRecovery));
          adv.status = adv.balanceAmount <= 0 ? 'RECOVERED' : 'RECOVERING';
        }
      }
    }

    // Double-entry ledger impact: Debit 5100 Labor & Salaries, Credit 1000 Cash & Bank
    const laborAcc = this.erp.ledgerAccounts.find((a) => a.code === '5100');
    const cashAcc = this.erp.ledgerAccounts.find((a) => a.code === '1000');
    if (laborAcc) laborAcc.balance = round2(laborAcc.balance + run.totalNetPayable + run.employerPfTotal + run.employerEsiTotal);
    if (cashAcc) cashAcc.balance = round2(cashAcc.balance - run.totalNetPayable);

    return run;
  }

  buildBankExportCsv(run: PayrollRunRecord): string {
    const header = 'EmployeeCode,BeneficiaryName,BankName,AccountNumber,IFSC,NetPayable,PaymentMode,Reference,PayrollMonth';
    const rows = run.items.map((i) =>
      [
        i.employeeCode,
        `"${i.fullName}"`,
        `"${i.bankName ?? 'N/A'}"`,
        i.bankAccountNumber ?? '',
        i.bankIfsc ?? '',
        i.netPayable.toFixed(2),
        run.paymentMethod ?? 'NEFT',
        i.paymentRef ?? `${run.runNumber}-${i.employeeCode}`,
        run.payrollMonth,
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }
}
