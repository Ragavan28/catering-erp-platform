import type { AttendanceStatus, Department } from '@catering-erp/contracts';
import type { ClientEmployee } from './erp-context';
import type {
  ClientAttendanceEntry,
  ClientCrmActivity,
  ClientCrmLead,
  ClientCrmProposal,
  ClientLeaveRequest,
  ClientOnboarding,
  ClientOnboardingTask,
  ClientPayrollRun,
  ClientSalaryAdvance,
  ClientShiftRoster,
} from './crm-hr-types';
import { buildPayrollRun } from './payroll-calc';

export const SEED_RICH_EMPLOYEES: ClientEmployee[] = [
  { id: 'emp-1', employeeCode: 'EMP-001', fullName: 'Murugan Selvam', designation: 'Executive Head Chef', department: 'KITCHEN', locationLabel: 'Chennai OMR Campus', phone: '+91 98401 11220', email: 'murugan@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'MORNING', monthlySalary: 58000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'HDFC Bank', bankAccountNumber: '50100482910011', bankIfsc: 'HDFC0001245', panNumber: 'ABCDE1234F', uanNumber: '100912345601', emergencyContact: 'Selvi (+91 98401 11229)', joinedAt: '2024-03-10', attendanceRatePct: 98, status: 'ACTIVE' },
  { id: 'emp-2', employeeCode: 'EMP-002', fullName: 'Anitha Krishnan', designation: 'Nutrition & Menu Lead', department: 'CULINARY', locationLabel: 'Chennai OMR Campus', phone: '+91 98401 22334', email: 'anitha@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 46000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'ICICI Bank', bankAccountNumber: '000901552310', bankIfsc: 'ICIC0000009', panNumber: 'BCDEF2345G', uanNumber: '100912345602', joinedAt: '2024-06-01', attendanceRatePct: 96, status: 'ACTIVE' },
  { id: 'emp-3', employeeCode: 'EMP-003', fullName: 'Senthil Nathan', designation: 'Site Supervisor (ABC)', department: 'OPERATIONS', locationLabel: 'Chennai OMR Campus', phone: '+91 98401 33445', email: 'senthil@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'MORNING', monthlySalary: 34000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'State Bank of India', bankAccountNumber: '30912837465', bankIfsc: 'SBIN0004122', panNumber: 'CDEFG3456H', uanNumber: '100912345603', joinedAt: '2024-08-15', attendanceRatePct: 94, status: 'ACTIVE' },
  { id: 'emp-4', employeeCode: 'EMP-004', fullName: 'Deepa Sundaram', designation: 'Store & Inventory Officer', department: 'SUPPLY_CHAIN', locationLabel: 'Sriperumbudur Plant Mess', phone: '+91 98401 44556', email: 'deepa@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 32000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'Axis Bank', bankAccountNumber: '918010023912831', bankIfsc: 'UTIB0000421', panNumber: 'DEFGH4567J', uanNumber: '100912345604', joinedAt: '2025-01-05', attendanceRatePct: 100, status: 'ACTIVE' },
  { id: 'emp-5', employeeCode: 'EMP-005', fullName: 'Karthik Raja', designation: 'Sous Chef (Biryani & Bulk)', department: 'KITCHEN', locationLabel: 'Sriperumbudur Plant Mess', phone: '+91 98401 55667', email: 'karthik.r@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'MORNING', monthlySalary: 20500, basicPct: 55, hraPct: 15, conveyanceFixed: 1200, pfApplicable: true, esiApplicable: true, bankName: 'Indian Bank', bankAccountNumber: '6201928374', bankIfsc: 'IDIB000S012', uanNumber: '100912345605', esiNumber: '51001234560000501', joinedAt: '2025-02-12', attendanceRatePct: 92, status: 'ACTIVE' },
  { id: 'emp-6', employeeCode: 'EMP-006', fullName: 'Lakshmi Narayanan', designation: 'Catering Assistant (Shift B)', department: 'KITCHEN', locationLabel: 'Sriperumbudur Plant Mess', phone: '+91 98401 66778', employmentType: 'FULL_TIME', shift: 'AFTERNOON', monthlySalary: 16500, basicPct: 60, hraPct: 15, conveyanceFixed: 1000, pfApplicable: true, esiApplicable: true, bankName: 'Canara Bank', bankAccountNumber: '2840101005123', bankIfsc: 'CNRB0002840', uanNumber: '100912345606', esiNumber: '51001234560000601', joinedAt: '2025-04-01', attendanceRatePct: 95, status: 'ACTIVE' },
  { id: 'emp-7', employeeCode: 'EMP-007', fullName: 'Vignesh Kumar', designation: 'Payroll & Accounts Executive', department: 'FINANCE', locationLabel: 'Chennai OMR Campus', phone: '+91 98401 77889', email: 'vignesh@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 38000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'HDFC Bank', bankAccountNumber: '50100482910077', bankIfsc: 'HDFC0001245', panNumber: 'EFGHI5678K', uanNumber: '100912345607', joinedAt: '2024-11-01', attendanceRatePct: 99, status: 'ACTIVE' },
  { id: 'emp-8', employeeCode: 'EMP-008', fullName: 'Meenakshi Devi', designation: 'Corporate Sales & CRM Lead', department: 'SALES_CRM', locationLabel: 'Chennai OMR Campus', phone: '+91 98401 88990', email: 'meenakshi@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 44000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'ICICI Bank', bankAccountNumber: '000901552388', bankIfsc: 'ICIC0000009', panNumber: 'FGHIJ6789L', uanNumber: '100912345608', joinedAt: '2024-09-20', attendanceRatePct: 97, status: 'ACTIVE' },
];

export const SEED_CRM_LEADS: ClientCrmLead[] = [
  { id: 'lead-1', leadNumber: 'LD-2026-0101', companyName: 'Zentrix FinTech Park', industry: 'IT & FinTech', contactName: 'Ramesh Balakrishnan', contactEmail: 'ramesh.b@zentrix.io', contactPhone: '+91 98402 11002', city: 'Chennai', stage: 'TASTING_SCHEDULED', source: 'REFERRAL', expectedDailyMeals: 450, estimatedMonthlyValue: 1462500, assignedTo: 'Meenakshi Devi', tastingDate: '2026-12-30', nextFollowUpDate: '2026-12-30', notes: 'South Indian veg + millet options for 350 day-shift staff and evening sprint snacks.', createdAt: '2026-12-10', updatedAt: '2026-12-27' },
  { id: 'lead-2', leadNumber: 'LD-2026-0102', companyName: 'Kovai Precision Gears Ltd', industry: 'Manufacturing', contactName: 'Arunachalam M', contactEmail: 'hr@kovaigears.in', contactPhone: '+91 94430 55441', city: 'Coimbatore', stage: 'PROPOSAL_SENT', source: 'COLD_OUTREACH', expectedDailyMeals: 800, estimatedMonthlyValue: 2392000, assignedTo: 'Meenakshi Devi', nextFollowUpDate: '2026-12-31', notes: '3-shift industrial canteen tender. Needs live breakfast counter and packed dinner boxes.', createdAt: '2026-12-14', updatedAt: '2026-12-26' },
  { id: 'lead-3', leadNumber: 'LD-2026-0103', companyName: 'MedSpring Biotech Campus', industry: 'Pharma & Biotech', contactName: 'Dr. Kavitha Subbu', contactEmail: 'admin@medspring.in', contactPhone: '+91 98409 77812', city: 'Chennai', stage: 'NEGOTIATION', source: 'WEBSITE', expectedDailyMeals: 300, estimatedMonthlyValue: 1092000, assignedTo: 'Meenakshi Devi', nextFollowUpDate: '2027-01-02', notes: 'Reviewing SLA clause for weekend shifts and FSSAI audit compliance report.', createdAt: '2026-12-05', updatedAt: '2026-12-28' },
  { id: 'lead-4', leadNumber: 'LD-2026-0104', companyName: 'Skyline Global Logistics', industry: 'Logistics', contactName: 'Prakash Venkat', contactEmail: 'prakash@skylinelog.com', contactPhone: '+91 97890 33221', city: 'Oragadam', stage: 'QUALIFIED', source: 'TRADE_EVENT', expectedDailyMeals: 280, estimatedMonthlyValue: 780000, assignedTo: 'Meenakshi Devi', nextFollowUpDate: '2027-01-04', notes: 'Met at TN Industrial Hospitality Expo. Needs lunch + evening tea.', createdAt: '2026-12-20', updatedAt: '2026-12-25' },
  { id: 'lead-5', leadNumber: 'LD-2026-0105', companyName: 'CrestView Design Studio', industry: 'Media & Design', contactName: 'Divya Natarajan', contactEmail: 'divya@crestview.co', contactPhone: '+91 99401 66442', city: 'Chennai', stage: 'WON', source: 'INBOUND_CALL', expectedDailyMeals: 160, estimatedMonthlyValue: 540800, assignedTo: 'Meenakshi Devi', notes: 'Agreed to 12-month catering contract starting Jan 2027. Ready to convert to Company!', createdAt: '2026-12-01', updatedAt: '2026-12-28' },
  { id: 'lead-6', leadNumber: 'LD-2026-0106', companyName: 'Solace Cloud Towers', industry: 'IT & Cloud', contactName: 'Siddharth Rao', contactEmail: 'facilities@solacecloud.in', contactPhone: '+91 98405 22998', city: 'Bengaluru', stage: 'NEW', source: 'WEBSITE', expectedDailyMeals: 600, estimatedMonthlyValue: 1950000, assignedTo: 'Meenakshi Devi', nextFollowUpDate: '2026-12-30', notes: 'Inbound web form requesting corporate lunch trial for Whitefield office.', createdAt: '2026-12-28', updatedAt: '2026-12-28' },
];

export const SEED_CRM_ACTIVITIES: ClientCrmActivity[] = [
  { id: 'act-1', leadId: 'lead-1', type: 'TASTING', summary: 'Scheduled executive food tasting at OMR central kitchen (Idli, Pongal, Veg Thali, Millet Kichadi).', dueDate: '2026-12-30', createdBy: 'Meenakshi Devi', createdAt: '2026-12-27 11:20' },
  { id: 'act-2', leadId: 'lead-2', type: 'PROPOSAL', summary: 'Sent commercial rate card PRP-2026-0201 (₹115 Lunch / ₹58 Breakfast / ₹105 Dinner).', createdBy: 'Meenakshi Devi', createdAt: '2026-12-26 16:10' },
  { id: 'act-3', leadId: 'lead-3', type: 'MEETING', summary: 'Legal review completed; negotiating 5% overage buffer and Net-30 billing terms.', dueDate: '2027-01-02', createdBy: 'Meenakshi Devi', createdAt: '2026-12-28 10:15' },
  { id: 'act-4', leadId: 'lead-5', type: 'STAGE_CHANGE', summary: 'Commercial terms approved & email PO received. Stage moved to WON.', createdBy: 'Meenakshi Devi', createdAt: '2026-12-28 09:00' },
];

export const SEED_CRM_PROPOSALS: ClientCrmProposal[] = [
  { id: 'prp-1', proposalNumber: 'PRP-2026-0201', leadId: 'lead-2', breakfastRate: 58, lunchRate: 115, dinnerRate: 105, snacksRate: 35, expectedDailyMeals: 800, serviceDaysPerMonth: 26, taxPercent: 5, monthlyEstimatedValue: 2392000, validUntil: '2027-01-15', status: 'SENT', sentAt: '2026-12-26', notes: 'Includes SS buffet setup & 2 dedicated site stewards per shift.', createdAt: '2026-12-26' },
  { id: 'prp-2', proposalNumber: 'PRP-2026-0202', leadId: 'lead-3', breakfastRate: 65, lunchRate: 140, dinnerRate: 120, snacksRate: 45, expectedDailyMeals: 300, serviceDaysPerMonth: 26, taxPercent: 5, monthlyEstimatedValue: 1092000, validUntil: '2027-01-20', status: 'ACCEPTED', sentAt: '2026-12-18', acceptedAt: '2026-12-24', notes: 'Low-oil diabetic-friendly lunch option on Tue/Thu.', createdAt: '2026-12-18' },
];

export function createStandardOnboardingTasks(department: Department, dueDate: string): ClientOnboardingTask[] {
  const isFoodRole = department === 'KITCHEN' || department === 'CULINARY' || department === 'OPERATIONS';
  const base: ClientOnboardingTask[] = [
    { id: `ot-${Date.now()}-1`, category: 'KYC', title: 'Aadhaar & PAN Card Verification', required: true, status: 'PENDING', dueDate },
    { id: `ot-${Date.now()}-2`, category: 'KYC', title: 'Address Proof & Passport Photo', required: true, status: 'PENDING', dueDate },
    { id: `ot-${Date.now()}-3`, category: 'BANK', title: 'Bank Passbook / Cancelled Cheque (NEFT)', required: true, status: 'PENDING', dueDate },
    { id: `ot-${Date.now()}-4`, category: 'BANK', title: 'PF UAN & ESI Nomination Form', required: false, status: 'PENDING', dueDate },
    { id: `ot-${Date.now()}-5`, category: 'ORIENTATION', title: 'HR Policy & Workplace Safety Induction', required: true, status: 'PENDING', dueDate },
  ];
  if (isFoodRole) {
    base.push(
      { id: `ot-${Date.now()}-6`, category: 'FSSAI_HYGIENE', title: 'FSSAI Food Handler Hygiene Training', required: true, status: 'PENDING', dueDate },
      { id: `ot-${Date.now()}-7`, category: 'MEDICAL', title: 'Medical Fitness & Blood Test Certificate', required: true, status: 'PENDING', dueDate },
      { id: `ot-${Date.now()}-8`, category: 'UNIFORM', title: 'Chef Coat, Apron, Hairnet & Safety Shoes', required: true, status: 'PENDING', dueDate },
    );
  } else {
    base.push({ id: `ot-${Date.now()}-9`, category: 'IT_ACCESS', title: 'ERP Login, Email & Role Permissions', required: true, status: 'PENDING', dueDate });
  }
  return base;
}

export const SEED_ONBOARDINGS: ClientOnboarding[] = [
  {
    id: 'onb-1',
    onboardingCode: 'ONB-2026-001',
    fullName: 'Saravanan Perumal',
    email: 'saravanan.p@annapoorna-erp.com',
    phone: '+91 98412 55001',
    designation: 'Tiffin Master Chef',
    department: 'KITCHEN',
    locationLabel: 'Chennai OMR Campus',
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
      { id: 'ot-101', category: 'KYC', title: 'Aadhaar & PAN Card Verification', required: true, status: 'VERIFIED', documentRef: 'AADHAAR-XXXX-9102', verifiedBy: 'HR Manager', verifiedAt: '2026-12-26' },
      { id: 'ot-102', category: 'BANK', title: 'Bank Passbook / Cancelled Cheque (NEFT)', required: true, status: 'VERIFIED', documentRef: 'CHQ-IB-00291', verifiedBy: 'HR Manager', verifiedAt: '2026-12-26' },
      { id: 'ot-103', category: 'FSSAI_HYGIENE', title: 'FSSAI Food Handler Hygiene Training', required: true, status: 'VERIFIED', documentRef: 'FSSAI-TN-2026-881', verifiedBy: 'Kitchen Manager', verifiedAt: '2026-12-27' },
      { id: 'ot-104', category: 'MEDICAL', title: 'Medical Fitness & Blood Test Certificate', required: true, status: 'VERIFIED', documentRef: 'MED-APOLLO-772', verifiedBy: 'HR Manager', verifiedAt: '2026-12-27' },
      { id: 'ot-105', category: 'UNIFORM', title: 'Chef Coat, Apron, Hairnet & Safety Shoes', required: true, status: 'VERIFIED', documentRef: 'KIT-ISS-409', verifiedBy: 'Store Officer', verifiedAt: '2026-12-28' },
      { id: 'ot-106', category: 'ORIENTATION', title: 'HR Policy & Workplace Safety Induction', required: true, status: 'VERIFIED', documentRef: 'IND-SIGNED-01', verifiedBy: 'HR Manager', verifiedAt: '2026-12-28' },
    ],
    createdAt: '2026-12-22',
  },
  {
    id: 'onb-2',
    onboardingCode: 'ONB-2026-002',
    fullName: 'Revathi Shanmugam',
    email: 'revathi.s@annapoorna-erp.com',
    phone: '+91 98412 66012',
    designation: 'Quality & Hygiene Auditor',
    department: 'OPERATIONS',
    locationLabel: 'Sriperumbudur Plant Mess',
    employmentType: 'FULL_TIME',
    shift: 'GENERAL',
    expectedJoinDate: '2027-01-06',
    offeredMonthlySalary: 36000,
    stage: 'VERIFICATION',
    assignedBuddy: 'Anitha Krishnan',
    bankName: 'HDFC Bank',
    bankAccountNumber: '50100991122334',
    bankIfsc: 'HDFC0000412',
    notes: 'FSSAI FoSTaC certified auditor for industrial plant mess.',
    tasks: [
      { id: 'ot-201', category: 'KYC', title: 'Aadhaar & PAN Card Verification', required: true, status: 'VERIFIED', documentRef: 'AADHAAR-XXXX-4419', verifiedBy: 'HR Manager', verifiedAt: '2026-12-27' },
      { id: 'ot-202', category: 'BANK', title: 'Bank Passbook / Cancelled Cheque (NEFT)', required: true, status: 'SUBMITTED', documentRef: 'CHQ-HDFC-109' },
      { id: 'ot-203', category: 'FSSAI_HYGIENE', title: 'FSSAI Food Handler Hygiene Training', required: true, status: 'VERIFIED', documentRef: 'FOSTAC-2026-304', verifiedBy: 'Head Chef', verifiedAt: '2026-12-28' },
      { id: 'ot-204', category: 'MEDICAL', title: 'Medical Fitness & Blood Test Certificate', required: true, status: 'PENDING', dueDate: '2027-01-04' },
      { id: 'ot-205', category: 'UNIFORM', title: 'Chef Coat, Apron, Hairnet & Safety Shoes', required: true, status: 'PENDING', dueDate: '2027-01-05' },
      { id: 'ot-206', category: 'ORIENTATION', title: 'HR Policy & Workplace Safety Induction', required: true, status: 'PENDING', dueDate: '2027-01-06' },
    ],
    createdAt: '2026-12-26',
  },
];

export function buildSeedAttendance(): ClientAttendanceEntry[] {
  const entries: ClientAttendanceEntry[] = [];
  for (let day = 1; day <= 28; day++) {
    const dateStr = `2026-12-${String(day).padStart(2, '0')}`;
    const dow = new Date(`${dateStr}T00:00:00Z`).getUTCDay();
    for (const emp of SEED_RICH_EMPLOYEES) {
      if (dow === 0) {
        entries.push({ id: `att-${emp.id}-${dateStr}`, employeeId: emp.id, attendanceDate: dateStr, status: 'WEEKLY_OFF', shift: emp.shift ?? 'MORNING', overtimeHours: 0, lateMinutes: 0, markedBy: 'system' });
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
        id: `att-${emp.id}-${dateStr}`,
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

export const SEED_ATTENDANCE_RECORDS: ClientAttendanceEntry[] = buildSeedAttendance();

export const SEED_LEAVE_REQUESTS: ClientLeaveRequest[] = [
  { id: 'lv-1', requestNumber: 'LV-2026-0041', employeeId: 'emp-3', leaveType: 'CASUAL', startDate: '2026-12-30', endDate: '2026-12-31', totalDays: 2, isPaid: true, reason: 'Family function in Madurai', status: 'PENDING', createdAt: '2026-12-27' },
  { id: 'lv-2', requestNumber: 'LV-2026-0042', employeeId: 'emp-5', leaveType: 'UNPAID', startDate: '2026-12-11', endDate: '2026-12-12', totalDays: 2, isPaid: false, reason: 'Personal emergency travel', status: 'APPROVED', approvedBy: 'owner@annapoorna-erp.com', approvedAt: '2026-12-10', createdAt: '2026-12-10' },
];

export const SEED_SHIFT_ROSTERS: ClientShiftRoster[] = [
  { id: 'shf-1', employeeId: 'emp-1', rosterDate: '2026-12-29', shift: 'MORNING', locationLabel: 'Chennai OMR Campus' },
  { id: 'shf-2', employeeId: 'emp-3', rosterDate: '2026-12-29', shift: 'MORNING', locationLabel: 'Chennai OMR Campus' },
  { id: 'shf-3', employeeId: 'emp-5', rosterDate: '2026-12-29', shift: 'MORNING', locationLabel: 'Sriperumbudur Plant Mess' },
  { id: 'shf-4', employeeId: 'emp-6', rosterDate: '2026-12-29', shift: 'AFTERNOON', locationLabel: 'Sriperumbudur Plant Mess' },
];

export const SEED_SALARY_ADVANCES: ClientSalaryAdvance[] = [
  { id: 'adv-1', advanceNumber: 'ADV-2026-0011', employeeId: 'emp-5', amount: 10000, balanceAmount: 6000, monthlyRecoveryAmount: 2000, reason: 'Medical expense advance', requestedDate: '2026-10-15', status: 'RECOVERING', approvedBy: 'owner@annapoorna-erp.com', approvedAt: '2026-10-16' },
  { id: 'adv-2', advanceNumber: 'ADV-2026-0012', employeeId: 'emp-6', amount: 6000, balanceAmount: 6000, monthlyRecoveryAmount: 1500, reason: 'House shifting deposit', requestedDate: '2026-12-22', status: 'PENDING' },
];

export function buildSeedPayrollRuns(): ClientPayrollRun[] {
  const nov = buildPayrollRun({
    employees: SEED_RICH_EMPLOYEES,
    attendance: [],
    leaves: [],
    advances: [],
    payrollMonth: '2026-11',
    workingDays: 26,
    overtimeMultiplier: 1.5,
    notes: 'Completed November 2026 monthly payroll cycle',
  });
  nov.status = 'PAID';
  nov.approvedBy = 'owner@annapoorna-erp.com';
  nov.approvedAt = '2026-12-01';
  nov.paidAt = '2026-12-02';
  nov.paymentMethod = 'NEFT_RTGS';
  nov.bankBatchRef = 'NEFT-202611-ANNAP001';
  nov.items = nov.items.map((item) => ({
    ...item,
    presentDays: 26,
    status: 'PAID',
    paidAt: nov.paidAt,
    paymentRef: `${nov.bankBatchRef}-${item.employeeCode}`,
  }));
  return [nov];
}

export const SEED_PAYROLL_RUNS: ClientPayrollRun[] = buildSeedPayrollRuns();
