import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Banknote,
  Calculator,
  CheckCircle2,
  Download,
  Printer,
  Send,
  Plus,
  ShieldCheck,
  Wallet,
  FileSpreadsheet,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import {
  calculateSalaryBreakdown,
  exportBankNeftCsv,
  exportPayrollRegisterCsv,
  numberToInrWords,
} from '@/data/payroll-calc';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

export function PayrollPage() {
  const {
    employees,
    payrollRuns,
    salaryAdvances,
    businessProfile,
    generatePayrollRun,
    adjustPayrollItem,
    submitPayrollRun,
    approvePayrollRun,
    markPayrollRunPaid,
    addSalaryAdvance,
    decideSalaryAdvance,
    updateEmployee,
  } = useErp();

  const [tab, setTab] = useState<'RUNS' | 'PAYSLIPS' | 'STRUCTURES' | 'ADVANCES' | 'STATUTORY'>('RUNS');
  const [genMonth, setGenMonth] = useState('2026-12');
  const [workingDays, setWorkingDays] = useState('26');
  const [otMultiplier, setOtMultiplier] = useState('1.5');
  const [activeRunId, setActiveRunId] = useState<string>(payrollRuns[0]?.id ?? '');
  const [slipEmpId, setSlipEmpId] = useState<string>(employees[0]?.id ?? '');
  const [payMethod, setPayMethod] = useState('NEFT_RTGS');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Advance form
  const [showAdv, setShowAdv] = useState(false);
  const [advEmpId, setAdvEmpId] = useState(employees[0]?.id ?? '');
  const [advAmt, setAdvAmt] = useState('5000');
  const [advRec, setAdvRec] = useState('1500');
  const [advReason, setAdvReason] = useState('');

  const selectedRun = payrollRuns.find((r) => r.id === activeRunId) ?? payrollRuns[0] ?? null;
  const slipLine = selectedRun?.items.find((i) => i.employeeId === slipEmpId) ?? selectedRun?.items[0] ?? null;
  const activeEmployees = employees.filter((e) => e.status !== 'EXITED');

  const deptChart = useMemo(() => {
    const source = selectedRun?.items ?? [];
    const grouped = new Map<string, { dept: string; Gross: number; Net: number; Deductions: number }>();
    for (const item of source) {
      const prev = grouped.get(item.department) ?? { dept: item.department, Gross: 0, Net: 0, Deductions: 0 };
      prev.Gross += item.grossEarnings;
      prev.Net += item.netPayable;
      prev.Deductions += item.deductions;
      grouped.set(item.department, prev);
    }
    return Array.from(grouped.values());
  }, [selectedRun]);

  const handleGenerate = () => {
    const run = generatePayrollRun(genMonth, Number(workingDays) || 26, Number(otMultiplier) || 1.5);
    setActiveRunId(run.id);
    setFeedback(`Calculated ${run.runNumber} across ${run.totalEmployees} active employees using live Attendance, Leave LOP, Overtime & Advances.`);
  };

  const handleAddAdvance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!advReason.trim()) return;
    addSalaryAdvance({
      employeeId: advEmpId,
      amount: Number(advAmt) || 0,
      monthlyRecoveryAmount: Number(advRec) || 1000,
      reason: advReason.trim(),
    });
    setAdvReason('');
    setShowAdv(false);
    setFeedback('Salary advance requested. Approve it to enable auto-recovery in payroll runs.');
  };

  return (
    <div>
      <PageHeader
        title="Payroll Processing, Advances & Statutory Compliance"
        description="Run end-to-end Indian catering payroll: Attendance LOP, Overtime, Basic/HRA/Special split, PF/ESI/PT/TDS, Salary Advance recovery, Expense & Ledger posting, NEFT CSV export, and printable Payslips."
        actions={
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <Button size="sm" variant={tab === 'RUNS' ? 'default' : 'outline'} onClick={() => setTab('RUNS')}>Payroll Runs</Button>
            <Button size="sm" variant={tab === 'PAYSLIPS' ? 'default' : 'outline'} onClick={() => setTab('PAYSLIPS')}>Payslips</Button>
            <Button size="sm" variant={tab === 'STRUCTURES' ? 'default' : 'outline'} onClick={() => setTab('STRUCTURES')}>Salary Structures</Button>
            <Button size="sm" variant={tab === 'ADVANCES' ? 'default' : 'outline'} onClick={() => setTab('ADVANCES')}>
              Advances ({salaryAdvances.filter((a) => a.status === 'PENDING').length})
            </Button>
            <Button size="sm" variant={tab === 'STATUTORY' ? 'default' : 'outline'} onClick={() => setTab('STATUTORY')}>PF / ESI / PT</Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 print:hidden dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {/* TAB 1: PAYROLL RUNS */}
      {tab === 'RUNS' && (
        <div className="space-y-5">
          {/* Generator Bar */}
          <Card className="border-navy-100">
            <CardContent className="flex flex-wrap items-end justify-between gap-4 p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">Payroll Month</label>
                  <Input type="month" value={genMonth} onChange={(e) => setGenMonth(e.target.value)} className="w-40" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">Working Days</label>
                  <Input type="number" value={workingDays} onChange={(e) => setWorkingDays(e.target.value)} className="w-24" />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">OT Multiplier</label>
                  <Input type="number" step="0.1" value={otMultiplier} onChange={(e) => setOtMultiplier(e.target.value)} className="w-24" />
                </div>
                <Button variant="success" onClick={handleGenerate}>
                  <Calculator className="h-4 w-4" /> Generate / Recalculate Payroll
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {payrollRuns.map((r) => (
                  <Button
                    key={r.id}
                    size="sm"
                    variant={selectedRun?.id === r.id ? 'default' : 'outline'}
                    onClick={() => setActiveRunId(r.id)}
                  >
                    {r.payrollMonth} · {r.status}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedRun && (
            <>
              {/* KPI Summary */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Gross Earnings</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalGrossEarnings)}</p></CardContent></Card>
                <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Overtime Pay</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalOvertimePay)}</p></CardContent></Card>
                <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">LOP + Statutory Ded.</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalDeductions)}</p></CardContent></Card>
                <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Net Payable</p><p className="mt-1 text-xl font-bold text-brand-green">{formatINR(selectedRun.totalNetPayable)}</p></CardContent></Card>
                <Card className="border-l-4 border-l-violet-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Employer PF+ESI</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.employerPfTotal + selectedRun.employerEsiTotal)}</p></CardContent></Card>
              </div>

              {/* Lifecycle Controls */}
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">{selectedRun.runNumber}</span>
                    <Badge variant={selectedRun.status === 'PAID' ? 'success' : selectedRun.status === 'APPROVED' ? 'default' : 'warning'}>
                      {selectedRun.status}
                    </Badge>
                    {selectedRun.bankBatchRef && (
                      <Badge variant="neutral">Batch: {selectedRun.bankBatchRef}</Badge>
                    )}
                    <span className="text-xs text-slate-500">({selectedRun.totalEmployees} staff · {selectedRun.workingDays} working days)</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedRun.status === 'CALCULATED' && (
                      <Button size="sm" onClick={() => submitPayrollRun(selectedRun.id)}>
                        <Send className="h-3.5 w-3.5" /> Submit for Approval
                      </Button>
                    )}
                    {(selectedRun.status === 'PENDING_APPROVAL' || selectedRun.status === 'CALCULATED') && (
                      <Button size="sm" variant="success" onClick={() => { approvePayrollRun(selectedRun.id); setFeedback(`Approved ${selectedRun.runNumber} & auto-posted SALARIES expense entry!`); }}>
                        <ShieldCheck className="h-3.5 w-3.5" /> Approve & Post Expense
                      </Button>
                    )}
                    {selectedRun.status === 'APPROVED' && (
                      <>
                        <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="h-8 w-36 text-xs">
                          <option value="NEFT_RTGS">NEFT / RTGS</option>
                          <option value="BANK_TRANSFER">Bank Transfer</option>
                          <option value="UPI">UPI</option>
                          <option value="CASH">Cash</option>
                        </Select>
                        <Button size="sm" variant="success" onClick={() => { markPayrollRunPaid(selectedRun.id, payMethod); setFeedback(`Disbursed ${selectedRun.runNumber}! Advances recovered & payslips unlocked.`); }}>
                          <Banknote className="h-3.5 w-3.5" /> Disburse / Mark Paid
                        </Button>
                      </>
                    )}
                    <Button size="sm" variant="outline" onClick={() => exportBankNeftCsv(selectedRun)}>
                      <Download className="h-3.5 w-3.5" /> NEFT Bank CSV
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => exportPayrollRegisterCsv(selectedRun)}>
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Register CSV
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Register Table */}
              <Card>
                <CardContent className="overflow-x-auto p-4">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5">Employee</th>
                        <th>Att / Abs / OT</th>
                        <th>Basic+HRA+Allow</th>
                        <th>OT Pay</th>
                        <th>Bonus</th>
                        <th>Gross</th>
                        <th>PF / ESI / PT / TDS</th>
                        <th>LOP</th>
                        <th>Advance</th>
                        <th>Other Ded.</th>
                        <th className="text-right">Net Payable</th>
                        <th className="text-right">Slip</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {selectedRun.items.map((item) => {
                        const editable = selectedRun.status === 'DRAFT' || selectedRun.status === 'CALCULATED';
                        return (
                          <tr key={item.id}>
                            <td className="py-3">
                              <p className="font-semibold text-slate-900 dark:text-white">{item.fullName}</p>
                              <p className="text-[10px] text-slate-500">{item.employeeCode} · {item.department}</p>
                            </td>
                            <td className="whitespace-nowrap">
                              {item.presentDays}P · {item.absentDays}A · {item.overtimeHours}h
                            </td>
                            <td>{formatINR(item.basicPay + item.hraPay + item.conveyanceAllowance + item.specialAllowance)}</td>
                            <td className="text-sky-700 font-medium">{formatINR(item.overtimePay)}</td>
                            <td>
                              {editable ? (
                                <Input
                                  type="number"
                                  value={item.bonus}
                                  onChange={(e) => adjustPayrollItem(selectedRun.id, item.id, { bonus: Number(e.target.value) || 0 })}
                                  className="h-7 w-20 text-xs"
                                />
                              ) : (
                                formatINR(item.bonus)
                              )}
                            </td>
                            <td className="font-bold">{formatINR(item.grossEarnings)}</td>
                            <td className="whitespace-nowrap text-[11px] text-slate-600">
                              ₹{Math.round(item.pfDeduction)} / ₹{Math.round(item.esiDeduction)} / ₹{Math.round(item.ptDeduction)} / ₹{Math.round(item.tdsDeduction)}
                            </td>
                            <td className={item.lopDeduction > 0 ? 'font-semibold text-red-600' : 'text-slate-400'}>
                              {formatINR(item.lopDeduction)}
                            </td>
                            <td className={item.advanceRecovery > 0 ? 'font-semibold text-brand-orange' : 'text-slate-400'}>
                              {formatINR(item.advanceRecovery)}
                            </td>
                            <td>
                              {editable ? (
                                <Input
                                  type="number"
                                  value={item.otherDeductions}
                                  onChange={(e) => adjustPayrollItem(selectedRun.id, item.id, { otherDeductions: Number(e.target.value) || 0 })}
                                  className="h-7 w-20 text-xs"
                                />
                              ) : (
                                formatINR(item.otherDeductions)
                              )}
                            </td>
                            <td className="text-right text-sm font-bold text-brand-green">{formatINR(item.netPayable)}</td>
                            <td className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSlipEmpId(item.employeeId);
                                  setTab('PAYSLIPS');
                                }}
                              >
                                View
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {/* TAB 2: PRINTABLE PAYSLIPS */}
      {tab === 'PAYSLIPS' && selectedRun && slipLine && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex flex-wrap gap-2">
              <Select value={selectedRun.id} onChange={(e) => setActiveRunId(e.target.value)} className="w-48">
                {payrollRuns.map((r) => <option key={r.id} value={r.id}>{r.runNumber} ({r.status})</option>)}
              </Select>
              <Select value={slipLine.employeeId} onChange={(e) => setSlipEmpId(e.target.value)} className="w-60">
                {selectedRun.items.map((i) => <option key={i.employeeId} value={i.employeeId}>{i.employeeCode} — {i.fullName}</option>)}
              </Select>
            </div>
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / Save PDF Payslip
            </Button>
          </div>

          <Card className="mx-auto max-w-3xl border-2 border-slate-200 bg-white print:border-slate-400 print:shadow-none">
            <CardContent className="space-y-5 p-8">
              <div className="flex items-start justify-between border-b-2 border-navy pb-4">
                <div>
                  <h2 className="text-xl font-bold text-navy">{businessProfile.businessName}</h2>
                  <p className="text-xs text-slate-500">{businessProfile.address}</p>
                  <p className="text-[11px] text-slate-500">GSTIN: {businessProfile.gstin} · FSSAI: {businessProfile.fssaiNumber} · {businessProfile.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold uppercase text-navy">Salary Payslip</p>
                  <p className="text-xs text-slate-500">Period: {selectedRun.payrollMonth}</p>
                  <Badge variant={selectedRun.status === 'PAID' ? 'success' : 'warning'}>{selectedRun.status}</Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
                <div><p className="text-slate-500">Employee Name</p><p className="font-bold">{slipLine.fullName}</p></div>
                <div><p className="text-slate-500">Employee Code</p><p className="font-bold">{slipLine.employeeCode}</p></div>
                <div><p className="text-slate-500">Department</p><p className="font-bold">{slipLine.department}</p></div>
                <div><p className="text-slate-500">Designation</p><p className="font-bold">{slipLine.designation}</p></div>
                <div><p className="text-slate-500">UAN / ESI</p><p className="font-bold">{slipLine.uanNumber ?? '—'} {slipLine.esiNumber ? `/ ${slipLine.esiNumber}` : ''}</p></div>
                <div><p className="text-slate-500">Bank A/C</p><p className="font-bold">{slipLine.bankAccountNumber ?? 'Pending'}</p></div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="rounded-lg border p-2"><p className="text-slate-500">Working Days</p><p className="font-bold">{slipLine.workingDays}</p></div>
                <div className="rounded-lg border p-2"><p className="text-slate-500">Present</p><p className="font-bold text-emerald-700">{slipLine.presentDays}</p></div>
                <div className="rounded-lg border p-2"><p className="text-slate-500">Absent / Half</p><p className="font-bold text-red-600">{slipLine.absentDays} / {slipLine.halfDays}</p></div>
                <div className="rounded-lg border p-2"><p className="text-slate-500">Overtime</p><p className="font-bold text-sky-700">{slipLine.overtimeHours} hrs</p></div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="mb-2 border-b pb-1.5 text-xs font-bold uppercase text-emerald-700">Earnings</p>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between"><span>Basic Salary</span><span className="font-semibold">{formatINR(slipLine.basicPay)}</span></div>
                    <div className="flex justify-between"><span>House Rent Allowance (HRA)</span><span className="font-semibold">{formatINR(slipLine.hraPay)}</span></div>
                    <div className="flex justify-between"><span>Conveyance Allowance</span><span className="font-semibold">{formatINR(slipLine.conveyanceAllowance)}</span></div>
                    <div className="flex justify-between"><span>Special Allowance</span><span className="font-semibold">{formatINR(slipLine.specialAllowance)}</span></div>
                    <div className="flex justify-between"><span>Overtime Pay</span><span className="font-semibold">{formatINR(slipLine.overtimePay)}</span></div>
                    <div className="flex justify-between"><span>Bonus / Incentives</span><span className="font-semibold">{formatINR(slipLine.bonus)}</span></div>
                    <div className="flex justify-between border-t pt-2 text-sm font-bold"><span>Gross Earnings</span><span>{formatINR(slipLine.grossEarnings)}</span></div>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="mb-2 border-b pb-1.5 text-xs font-bold uppercase text-red-700">Deductions</p>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between"><span>Provident Fund (PF 12%)</span><span className="font-semibold">{formatINR(slipLine.pfDeduction)}</span></div>
                    <div className="flex justify-between"><span>ESI (0.75%)</span><span className="font-semibold">{formatINR(slipLine.esiDeduction)}</span></div>
                    <div className="flex justify-between"><span>Professional Tax (TN)</span><span className="font-semibold">{formatINR(slipLine.ptDeduction)}</span></div>
                    <div className="flex justify-between"><span>TDS (Income Tax)</span><span className="font-semibold">{formatINR(slipLine.tdsDeduction)}</span></div>
                    <div className="flex justify-between"><span>Loss of Pay (LOP)</span><span className="font-semibold">{formatINR(slipLine.lopDeduction)}</span></div>
                    <div className="flex justify-between"><span>Advance Recovery</span><span className="font-semibold">{formatINR(slipLine.advanceRecovery)}</span></div>
                    <div className="flex justify-between"><span>Other Deductions</span><span className="font-semibold">{formatINR(slipLine.otherDeductions)}</span></div>
                    <div className="flex justify-between border-t pt-2 text-sm font-bold"><span>Total Deductions</span><span>{formatINR(slipLine.deductions)}</span></div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-navy p-4 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs uppercase text-sky-200">Net Payable Salary</p>
                    <p className="text-xs text-sky-100">{numberToInrWords(slipLine.netPayable)}</p>
                  </div>
                  <p className="text-2xl font-bold">{formatINR(slipLine.netPayable)}</p>
                </div>
              </div>

              <div className="flex flex-wrap justify-between text-[11px] text-slate-500">
                <span>Employer PF: {formatINR(slipLine.employerPf)} · Employer ESI: {formatINR(slipLine.employerEsi)}</span>
                <span>{slipLine.paymentRef ? `Ref: ${slipLine.paymentRef}` : 'System-generated payslip'}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: SALARY STRUCTURES */}
      {tab === 'STRUCTURES' && (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 uppercase text-slate-500">
                <tr>
                  <th className="py-2.5">Employee</th>
                  <th>Monthly Gross</th>
                  <th>Basic</th>
                  <th>HRA</th>
                  <th>Conveyance</th>
                  <th>Special</th>
                  <th>PF?</th>
                  <th>ESI?</th>
                  <th>Est. Net</th>
                  <th>CTC/Mo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeEmployees.map((emp) => {
                  const brk = calculateSalaryBreakdown(emp);
                  return (
                    <tr key={emp.id}>
                      <td className="py-3">
                        <p className="font-semibold">{emp.fullName}</p>
                        <p className="text-[10px] text-slate-500">{emp.employeeCode} · {emp.designation}</p>
                      </td>
                      <td>
                        <Input
                          type="number"
                          value={emp.monthlySalary}
                          onChange={(e) => updateEmployee(emp.id, { monthlySalary: Number(e.target.value) || 0 })}
                          className="h-7 w-24 text-xs"
                        />
                      </td>
                      <td>{formatINR(brk.basic)}</td>
                      <td>{formatINR(brk.hra)}</td>
                      <td>{formatINR(brk.conveyance)}</td>
                      <td>{formatINR(brk.special)}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={emp.pfApplicable !== false}
                          onChange={(e) => updateEmployee(emp.id, { pfApplicable: e.target.checked })}
                        />
                      </td>
                      <td>
                        <input
                          type="checkbox"
                          checked={emp.esiApplicable ?? emp.monthlySalary <= 21000}
                          onChange={(e) => updateEmployee(emp.id, { esiApplicable: e.target.checked })}
                        />
                      </td>
                      <td className="font-bold text-brand-green">{formatINR(brk.estNet)}</td>
                      <td className="font-bold">{formatINR(brk.ctcMonthly)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: SALARY ADVANCES */}
      {tab === 'ADVANCES' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="success" onClick={() => setShowAdv((s) => !s)}>
              <Plus className="h-4 w-4" /> Request Salary Advance
            </Button>
          </div>
          {showAdv && (
            <Card>
              <CardContent className="p-4">
                <form onSubmit={handleAddAdvance} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <Select value={advEmpId} onChange={(e) => setAdvEmpId(e.target.value)}>
                    {activeEmployees.map((e) => <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>)}
                  </Select>
                  <Input type="number" value={advAmt} onChange={(e) => setAdvAmt(e.target.value)} placeholder="Advance Amount ₹" required />
                  <Input type="number" value={advRec} onChange={(e) => setAdvRec(e.target.value)} placeholder="Monthly Recovery ₹" required />
                  <Input value={advReason} onChange={(e) => setAdvReason(e.target.value)} placeholder="Reason *" required />
                  <div className="flex gap-2 sm:col-span-4">
                    <Button type="submit" size="sm" variant="success">Submit Advance</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setShowAdv(false)}>Cancel</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
          <div className="space-y-3">
            {salaryAdvances.map((adv) => {
              const emp = employees.find((e) => e.id === adv.employeeId);
              return (
                <Card key={adv.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-orange-50 p-2.5 text-brand-orange"><Wallet className="h-5 w-5" /></div>
                      <div>
                        <p className="text-sm font-bold">{emp?.fullName ?? adv.employeeId} — {adv.advanceNumber}</p>
                        <p className="text-xs text-slate-500">{adv.reason} · Requested {adv.requestedDate} · EMI ₹{adv.monthlyRecoveryAmount}/mo</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right text-xs">
                        <p className="text-slate-500">Balance / Total</p>
                        <p className="font-bold">{formatINR(adv.balanceAmount)} / {formatINR(adv.amount)}</p>
                      </div>
                      <Badge variant={adv.status === 'RECOVERED' ? 'success' : adv.status === 'REJECTED' ? 'danger' : adv.status === 'PENDING' ? 'warning' : 'default'}>
                        {adv.status}
                      </Badge>
                      {adv.status === 'PENDING' && (
                        <>
                          <Button size="sm" variant="success" onClick={() => decideSalaryAdvance(adv.id, 'APPROVED')}>Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => decideSalaryAdvance(adv.id, 'REJECTED')}>Reject</Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: STATUTORY SUMMARY */}
      {tab === 'STATUTORY' && selectedRun && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">EPF Payable (Emp + Er)</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalPfContribution + selectedRun.employerPfTotal)}</p><p className="text-[11px] text-slate-500">Emp {formatINR(selectedRun.totalPfContribution)} + Er {formatINR(selectedRun.employerPfTotal)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">ESI Payable (Emp + Er)</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalEsiContribution + selectedRun.employerEsiTotal)}</p><p className="text-[11px] text-slate-500">Emp {formatINR(selectedRun.totalEsiContribution)} + Er {formatINR(selectedRun.employerEsiTotal)}</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Tamil Nadu PT</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalPtDeduction)}</p><p className="text-[11px] text-slate-500">Monthly slab estimate</p></CardContent></Card>
            <Card><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">TDS Deducted</p><p className="mt-1 text-xl font-bold">{formatINR(selectedRun.totalTdsDeduction)}</p><p className="text-[11px] text-slate-500">Income tax withholding</p></CardContent></Card>
          </div>
          <Card>
            <CardHeader><CardTitle>Department Payroll Distribution ({selectedRun.payrollMonth})</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dept" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Gross" fill="#0F2547" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Net" fill="#16A34A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Deductions" fill="#EA580C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
