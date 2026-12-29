import type { ClientEmployee } from './erp-context';
import type {
  ClientAttendanceEntry,
  ClientLeaveRequest,
  ClientPayrollItem,
  ClientPayrollRun,
  ClientSalaryAdvance,
  EmployeeAttendanceSummary,
} from './crm-hr-types';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Tamil Nadu monthly Professional Tax slab approximation (half-yearly / 6). */
export function computeTamilNaduPT(monthlyGross: number): number {
  if (monthlyGross <= 3500) return 0;
  if (monthlyGross <= 5000) return 20;
  if (monthlyGross <= 7500) return 45;
  if (monthlyGross <= 10000) return 105;
  if (monthlyGross <= 12500) return 170;
  return 208;
}

export function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  for (let d = new Date(start); d <= end && dates.length <= 62; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export function computeMonthlyAttendanceSummary(
  employees: ClientEmployee[],
  attendance: ClientAttendanceEntry[],
  leaves: ClientLeaveRequest[],
  month: string,
): EmployeeAttendanceSummary[] {
  return employees
    .filter((e) => e.status !== 'EXITED')
    .map((emp) => {
      const rows = attendance.filter((a) => a.employeeId === emp.id && a.attendanceDate.startsWith(month));
      const presentDays = rows.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      const lateCount = rows.filter((r) => r.status === 'LATE').length;
      const halfDays = rows.filter((r) => r.status === 'HALF_DAY').length;
      const absentDays = rows.filter((r) => r.status === 'ABSENT').length;
      const weeklyOffDays = rows.filter((r) => r.status === 'WEEKLY_OFF' || r.status === 'HOLIDAY').length;
      const onLeaveDays = rows.filter((r) => r.status === 'ON_LEAVE').length;
      const overtimeHours = round2(rows.reduce((s, r) => s + r.overtimeHours, 0));

      const approvedLeaves = leaves.filter(
        (l) => l.employeeId === emp.id && l.status === 'APPROVED' && (l.startDate.startsWith(month) || l.endDate.startsWith(month)),
      );
      const paidLeaveDays = approvedLeaves.filter((l) => l.isPaid).reduce((s, l) => s + l.totalDays, 0);
      const unpaidLeaveDays = approvedLeaves.filter((l) => !l.isPaid).reduce((s, l) => s + l.totalDays, 0);

      const trackedWorkDays = presentDays + halfDays + absentDays + onLeaveDays;
      const attendancePct =
        trackedWorkDays > 0
          ? Math.min(100, Math.round(((presentDays + halfDays * 0.5 + paidLeaveDays) / trackedWorkDays) * 100))
          : emp.attendanceRatePct;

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
        attendancePct,
      };
    });
}

export function recomputePayrollRunTotals(run: ClientPayrollRun): ClientPayrollRun {
  return {
    ...run,
    totalEmployees: run.items.length,
    totalGrossEarnings: round2(run.items.reduce((s, i) => s + i.grossEarnings, 0)),
    totalOvertimePay: round2(run.items.reduce((s, i) => s + i.overtimePay, 0)),
    totalLopDeduction: round2(run.items.reduce((s, i) => s + i.lopDeduction, 0)),
    totalPfContribution: round2(run.items.reduce((s, i) => s + i.pfDeduction, 0)),
    totalEsiContribution: round2(run.items.reduce((s, i) => s + i.esiDeduction, 0)),
    totalPtDeduction: round2(run.items.reduce((s, i) => s + i.ptDeduction, 0)),
    totalTdsDeduction: round2(run.items.reduce((s, i) => s + i.tdsDeduction, 0)),
    totalAdvanceRecovery: round2(run.items.reduce((s, i) => s + i.advanceRecovery, 0)),
    totalDeductions: round2(run.items.reduce((s, i) => s + i.deductions, 0)),
    totalNetPayable: round2(run.items.reduce((s, i) => s + i.netPayable, 0)),
    employerPfTotal: round2(run.items.reduce((s, i) => s + i.employerPf, 0)),
    employerEsiTotal: round2(run.items.reduce((s, i) => s + i.employerEsi, 0)),
  };
}

export function calculateSalaryBreakdown(emp: ClientEmployee) {
  const basicPct = (emp.basicPct ?? 50) / 100;
  const hraPct = (emp.hraPct ?? 20) / 100;
  const conveyance = emp.conveyanceFixed ?? (emp.monthlySalary > 21000 ? 1600 : 1000);
  const basic = round2(emp.monthlySalary * basicPct);
  const hra = round2(emp.monthlySalary * hraPct);
  const special = round2(Math.max(0, emp.monthlySalary - basic - hra - conveyance));
  const pfWage = Math.min(15000, basic);
  const pfEmployee = emp.pfApplicable !== false ? round2(pfWage * 0.12) : 0;
  const pfEmployer = emp.pfApplicable !== false ? round2(pfWage * 0.12) : 0;
  const esiApplicable = emp.esiApplicable ?? emp.monthlySalary <= 21000;
  const esiEmployee = esiApplicable && emp.monthlySalary <= 21000 ? round2(emp.monthlySalary * 0.0075) : 0;
  const esiEmployer = esiApplicable && emp.monthlySalary <= 21000 ? round2(emp.monthlySalary * 0.0325) : 0;
  const pt = computeTamilNaduPT(emp.monthlySalary);
  const estTds = emp.monthlySalary > 50000 ? round2((emp.monthlySalary - 50000) * 0.1) : 0;
  const estNet = round2(emp.monthlySalary - pfEmployee - esiEmployee - pt - estTds);
  return { basic, hra, conveyance, special, pfEmployee, pfEmployer, esiEmployee, esiEmployer, pt, estTds, estNet, ctcMonthly: round2(emp.monthlySalary + pfEmployer + esiEmployer) };
}

export function buildPayrollRun(params: {
  employees: ClientEmployee[];
  attendance: ClientAttendanceEntry[];
  leaves: ClientLeaveRequest[];
  advances: ClientSalaryAdvance[];
  payrollMonth: string;
  workingDays: number;
  overtimeMultiplier: number;
  notes?: string;
}): ClientPayrollRun {
  const { employees, attendance, leaves, advances, payrollMonth, workingDays, overtimeMultiplier, notes } = params;
  const runId = `prn-${payrollMonth}-${Date.now()}`;
  const runNumber = `PAYRUN-${payrollMonth}`;
  const summaries = computeMonthlyAttendanceSummary(employees, attendance, leaves, payrollMonth);
  const summaryMap = new Map(summaries.map((s) => [s.employeeId, s]));

  const items: ClientPayrollItem[] = employees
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

      const activeAdvance = advances.find(
        (a) => a.employeeId === emp.id && (a.status === 'APPROVED' || a.status === 'RECOVERING') && a.balanceAmount > 0,
      );
      const advanceRecovery = activeAdvance ? round2(Math.min(activeAdvance.monthlyRecoveryAmount, activeAdvance.balanceAmount)) : 0;
      const otherDeductions = 0;

      const deductions = round2(pfDeduction + esiDeduction + ptDeduction + tdsDeduction + lopDeduction + advanceRecovery + otherDeductions);
      const netPayable = round2(Math.max(0, grossEarnings - deductions));

      return {
        id: `pi-${payrollMonth}-${emp.id}`,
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
        status: 'CALCULATED',
      };
    });

  return recomputePayrollRunTotals({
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
    createdAt: new Date().toISOString().slice(0, 10),
    items,
  });
}

export function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportBankNeftCsv(run: ClientPayrollRun) {
  const header = 'EmployeeCode,BeneficiaryName,BankName,AccountNumber,IFSC,NetPayable,PaymentMode,Reference,PayrollMonth';
  const rows = run.items.map((i) =>
    [
      i.employeeCode,
      `"${i.fullName}"`,
      `"${i.bankName ?? 'Pending'}"`,
      i.bankAccountNumber ?? '',
      i.bankIfsc ?? '',
      i.netPayable.toFixed(2),
      run.paymentMethod ?? 'NEFT',
      i.paymentRef ?? `${run.runNumber}-${i.employeeCode}`,
      run.payrollMonth,
    ].join(','),
  );
  downloadCsv(`NEFT_Payroll_${run.payrollMonth}.csv`, [header, ...rows].join('\n'));
}

export function exportPayrollRegisterCsv(run: ClientPayrollRun) {
  const header = 'EmpCode,Name,Dept,WorkingDays,Present,Absent,HalfDay,OT_Hrs,Basic,HRA,Conveyance,Special,OT_Pay,Bonus,Gross,PF,ESI,PT,TDS,LOP,Advance,OtherDed,TotalDed,NetPayable,Status';
  const rows = run.items.map((i) =>
    [
      i.employeeCode, `"${i.fullName}"`, i.department, i.workingDays, i.presentDays, i.absentDays, i.halfDays, i.overtimeHours,
      i.basicPay, i.hraPay, i.conveyanceAllowance, i.specialAllowance, i.overtimePay, i.bonus, i.grossEarnings,
      i.pfDeduction, i.esiDeduction, i.ptDeduction, i.tdsDeduction, i.lopDeduction, i.advanceRecovery, i.otherDeductions,
      i.deductions, i.netPayable, i.status,
    ].join(','),
  );
  downloadCsv(`Payroll_Register_${run.payrollMonth}.csv`, [header, ...rows].join('\n'));
}

export function numberToInrWords(amount: number): string {
  const num = Math.round(amount);
  if (num === 0) return 'Rupees Zero Only';
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const twoDigits = (n: number) => (n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? ` ${ones[n % 10]}` : ''}`);
  const threeDigits = (n: number) => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return `${h ? `${ones[h]} Hundred${rem ? ' ' : ''}` : ''}${rem ? twoDigits(rem) : ''}`;
  };
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));
  return `Rupees ${parts.join(' ')} Only`;
}
