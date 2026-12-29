import { useMemo, useState } from 'react';
import type { AttendanceStatus, LeaveType, ShiftType } from '@catering-erp/contracts';
import {
  CheckCircle2,
  Clock,
  CalendarDays,
  Download,
  Users,
  AlertTriangle,
  Plus,
  XCircle,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { computeMonthlyAttendanceSummary, downloadCsv } from '@/data/payroll-calc';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';

const STATUS_OPTS: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'ON_LEAVE', 'HOLIDAY', 'WEEKLY_OFF'];
const STATUS_CODE: Record<AttendanceStatus, string> = {
  PRESENT: 'P',
  ABSENT: 'A',
  HALF_DAY: 'H',
  LATE: 'L',
  ON_LEAVE: 'LV',
  HOLIDAY: 'HD',
  WEEKLY_OFF: 'WO',
};
const STATUS_COLOR: Record<AttendanceStatus, string> = {
  PRESENT: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  ABSENT: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300',
  HALF_DAY: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  LATE: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  ON_LEAVE: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
  HOLIDAY: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
  WEEKLY_OFF: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};

const SHIFTS: ShiftType[] = ['MORNING', 'AFTERNOON', 'NIGHT', 'GENERAL', 'WEEKLY_OFF'];

export function AttendancePage() {
  const {
    employees,
    attendanceRecords,
    leaveRequests,
    shiftRosters,
    markAttendance,
    bulkMarkAllPresent,
    addLeaveRequest,
    decideLeaveRequest,
    assignShiftRoster,
  } = useErp();

  const [tab, setTab] = useState<'DAILY' | 'MUSTER' | 'LEAVES' | 'ROSTER'>('DAILY');
  const [selectedDate, setSelectedDate] = useState('2026-12-28');
  const [selectedMonth, setSelectedMonth] = useState('2026-12');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Leave form
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [lvEmpId, setLvEmpId] = useState(employees[0]?.id ?? 'emp-1');
  const [lvType, setLvType] = useState<LeaveType>('CASUAL');
  const [lvStart, setLvStart] = useState('2026-12-30');
  const [lvEnd, setLvEnd] = useState('2026-12-30');
  const [lvReason, setLvReason] = useState('');

  // Roster form
  const [rEmpId, setREmpId] = useState(employees[0]?.id ?? 'emp-1');
  const [rDate, setRDate] = useState('2026-12-29');
  const [rShift, setRShift] = useState<ShiftType>('MORNING');
  const [rLoc, setRLoc] = useState('Chennai OMR Campus');

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status !== 'EXITED' && (deptFilter === 'ALL' || e.department === deptFilter)),
    [employees, deptFilter],
  );

  const dayMap = useMemo(() => {
    const map = new Map<string, (typeof attendanceRecords)[number]>();
    for (const r of attendanceRecords) {
      if (r.attendanceDate === selectedDate) map.set(r.employeeId, r);
    }
    return map;
  }, [attendanceRecords, selectedDate]);

  const dailyStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let leave = 0;
    let otHours = 0;
    for (const emp of activeEmployees) {
      const rec = dayMap.get(emp.id);
      if (rec?.status === 'PRESENT' || rec?.status === 'LATE' || rec?.status === 'HALF_DAY') present += 1;
      else if (rec?.status === 'ABSENT') absent += 1;
      else if (rec?.status === 'ON_LEAVE') leave += 1;
      otHours += rec?.overtimeHours ?? 0;
    }
    return { present, absent, leave, otHours };
  }, [activeEmployees, dayMap]);

  const musterSummary = useMemo(
    () => computeMonthlyAttendanceSummary(employees, attendanceRecords, leaveRequests, selectedMonth),
    [employees, attendanceRecords, leaveRequests, selectedMonth],
  );

  const [monthYear, monthNum] = selectedMonth.split('-').map(Number);
  const totalDaysInMonth = Number.isFinite(monthYear) && Number.isFinite(monthNum) ? new Date(monthYear, monthNum, 0).getDate() : 30;
  const daysInView = Array.from({ length: totalDaysInMonth }, (_, i) => i + 1);

  const handleBulkPresent = () => {
    bulkMarkAllPresent(selectedDate, 'MORNING');
    setFeedback(`Marked all ${activeEmployees.length} active staff PRESENT for ${selectedDate}.`);
  };

  const handleApplyLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lvReason.trim()) return;
    addLeaveRequest({ employeeId: lvEmpId, leaveType: lvType, startDate: lvStart, endDate: lvEnd, reason: lvReason.trim() });
    setLvReason('');
    setShowLeaveForm(false);
    setFeedback('Leave request submitted. Approving will auto-sync to Attendance.');
  };

  const handleAssignRoster = (e: React.FormEvent) => {
    e.preventDefault();
    assignShiftRoster({ employeeId: rEmpId, rosterDate: rDate, shift: rShift, locationLabel: rLoc });
    setFeedback(`Assigned ${rShift} shift on ${rDate}.`);
  };

  const handleExportMuster = () => {
    const header = 'EmpCode,Name,Department,Present,HalfDay,Absent,Late,PaidLeave,UnpaidLeave,OT_Hours,AttendancePct';
    const rows = musterSummary.map((s) =>
      [s.employeeCode, `"${s.fullName}"`, s.department, s.presentDays, s.halfDays, s.absentDays, s.lateCount, s.paidLeaveDays, s.unpaidLeaveDays, s.overtimeHours, s.attendancePct].join(','),
    );
    downloadCsv(`Attendance_Muster_${selectedMonth}.csv`, [header, ...rows].join('\n'));
  };

  return (
    <div>
      <PageHeader
        title="Attendance, Shift Roster & Leave Management"
        description="Mark daily shift attendance, log overtime feeding payroll, manage leave approvals (auto-syncing ON_LEAVE), and export monthly muster rolls."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={tab === 'DAILY' ? 'default' : 'outline'} onClick={() => setTab('DAILY')}>Daily Attendance</Button>
            <Button size="sm" variant={tab === 'MUSTER' ? 'default' : 'outline'} onClick={() => setTab('MUSTER')}>Monthly Muster</Button>
            <Button size="sm" variant={tab === 'LEAVES' ? 'default' : 'outline'} onClick={() => setTab('LEAVES')}>
              Leave Requests ({leaveRequests.filter((l) => l.status === 'PENDING').length})
            </Button>
            <Button size="sm" variant={tab === 'ROSTER' ? 'default' : 'outline'} onClick={() => setTab('ROSTER')}>Shift Roster</Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {/* Daily Attendance */}
      {tab === 'DAILY' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Present / Half / Late</p><p className="mt-1 text-2xl font-bold">{dailyStats.present}</p></CardContent></Card>
            <Card className="border-l-4 border-l-red-500"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Absent (LOP Risk)</p><p className="mt-1 text-2xl font-bold">{dailyStats.absent}</p></CardContent></Card>
            <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">On Leave</p><p className="mt-1 text-2xl font-bold">{dailyStats.leave}</p></CardContent></Card>
            <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Overtime Hours</p><p className="mt-1 text-2xl font-bold">{dailyStats.otHours} hrs</p></CardContent></Card>
          </div>

          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-44" />
                <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-44">
                  <option value="ALL">All Departments</option>
                  {['KITCHEN', 'CULINARY', 'OPERATIONS', 'SUPPLY_CHAIN', 'FINANCE', 'SALES_CRM'].map((d) => <option key={d}>{d}</option>)}
                </Select>
              </div>
              <Button size="sm" variant="success" onClick={handleBulkPresent}>
                <CheckCircle2 className="h-4 w-4" /> Mark All Present ({activeEmployees.length})
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="overflow-x-auto p-4">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Employee</th>
                    <th>Shift</th>
                    <th>Status</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>OT Hrs</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activeEmployees.map((emp) => {
                    const rec = dayMap.get(emp.id);
                    const status = rec?.status ?? 'PRESENT';
                    return (
                      <tr key={emp.id}>
                        <td className="py-3">
                          <p className="font-semibold text-slate-900 dark:text-white">{emp.fullName}</p>
                          <p className="text-[11px] text-slate-500">{emp.employeeCode} · {emp.department}</p>
                        </td>
                        <td>
                          <Select
                            value={rec?.shift ?? emp.shift ?? 'MORNING'}
                            onChange={(e) =>
                              markAttendance({
                                employeeId: emp.id,
                                attendanceDate: selectedDate,
                                status,
                                shift: e.target.value as ShiftType,
                                checkInTime: rec?.checkInTime ?? '06:30',
                                checkOutTime: rec?.checkOutTime ?? '15:00',
                                overtimeHours: rec?.overtimeHours ?? 0,
                                lateMinutes: rec?.lateMinutes ?? 0,
                                notes: rec?.notes,
                              })
                            }
                            className="h-8 w-32 text-xs"
                          >
                            {SHIFTS.map((s) => <option key={s}>{s}</option>)}
                          </Select>
                        </td>
                        <td>
                          <Select
                            value={status}
                            onChange={(e) =>
                              markAttendance({
                                employeeId: emp.id,
                                attendanceDate: selectedDate,
                                status: e.target.value as AttendanceStatus,
                                shift: rec?.shift ?? emp.shift ?? 'MORNING',
                                checkInTime: rec?.checkInTime ?? '06:30',
                                checkOutTime: rec?.checkOutTime ?? '15:00',
                                overtimeHours: rec?.overtimeHours ?? 0,
                                lateMinutes: rec?.lateMinutes ?? 0,
                                notes: rec?.notes,
                              })
                            }
                            className={`h-8 w-32 text-xs font-semibold ${STATUS_COLOR[status]}`}
                          >
                            {STATUS_OPTS.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                          </Select>
                        </td>
                        <td>
                          <Input
                            type="time"
                            value={rec?.checkInTime ?? '06:30'}
                            onChange={(e) =>
                              markAttendance({
                                employeeId: emp.id,
                                attendanceDate: selectedDate,
                                status,
                                shift: rec?.shift ?? emp.shift ?? 'MORNING',
                                checkInTime: e.target.value,
                                checkOutTime: rec?.checkOutTime ?? '15:00',
                                overtimeHours: rec?.overtimeHours ?? 0,
                                lateMinutes: rec?.lateMinutes ?? 0,
                                notes: rec?.notes,
                              })
                            }
                            className="h-8 w-28 text-xs"
                          />
                        </td>
                        <td>
                          <Input
                            type="time"
                            value={rec?.checkOutTime ?? '15:00'}
                            onChange={(e) =>
                              markAttendance({
                                employeeId: emp.id,
                                attendanceDate: selectedDate,
                                status,
                                shift: rec?.shift ?? emp.shift ?? 'MORNING',
                                checkInTime: rec?.checkInTime ?? '06:30',
                                checkOutTime: e.target.value,
                                overtimeHours: rec?.overtimeHours ?? 0,
                                lateMinutes: rec?.lateMinutes ?? 0,
                                notes: rec?.notes,
                              })
                            }
                            className="h-8 w-28 text-xs"
                          />
                        </td>
                        <td>
                          <Input
                            type="number"
                            step="0.5"
                            min="0"
                            max="12"
                            value={rec?.overtimeHours ?? 0}
                            onChange={(e) =>
                              markAttendance({
                                employeeId: emp.id,
                                attendanceDate: selectedDate,
                                status,
                                shift: rec?.shift ?? emp.shift ?? 'MORNING',
                                checkInTime: rec?.checkInTime ?? '06:30',
                                checkOutTime: rec?.checkOutTime ?? '15:00',
                                overtimeHours: Number(e.target.value) || 0,
                                lateMinutes: rec?.lateMinutes ?? 0,
                                notes: rec?.notes,
                              })
                            }
                            className="h-8 w-20 text-xs"
                          />
                        </td>
                        <td className="text-xs text-slate-500">{rec?.notes ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Monthly Muster Roll */}
      {tab === 'MUSTER' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <Input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="w-44" />
                <div className="hidden flex-wrap gap-1.5 text-[10px] sm:flex">
                  {(['PRESENT', 'ABSENT', 'HALF_DAY', 'LATE', 'ON_LEAVE', 'WEEKLY_OFF'] as AttendanceStatus[]).map((s) => (
                    <span key={s} className={`rounded px-1.5 py-0.5 font-bold ${STATUS_COLOR[s]}`}>
                      {STATUS_CODE[s]} = {s.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={handleExportMuster}>
                <Download className="h-3.5 w-3.5" /> Export Muster CSV
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="sticky left-0 bg-white py-2 pr-3 dark:bg-slate-900">Employee</th>
                    {daysInView.map((d) => <th key={d} className="px-1 text-center">{d}</th>)}
                    <th className="pl-3 text-center">P</th>
                    <th className="px-1 text-center">A</th>
                    <th className="px-1 text-center">OT</th>
                    <th className="pl-2 text-right">Att %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {musterSummary.map((row) => (
                    <tr key={row.employeeId}>
                      <td className="sticky left-0 whitespace-nowrap bg-white py-2 pr-3 font-semibold dark:bg-slate-900">
                        {row.fullName}
                      </td>
                      {daysInView.map((d) => {
                        const dt = `${selectedMonth}-${String(d).padStart(2, '0')}`;
                        const rec = attendanceRecords.find((a) => a.employeeId === row.employeeId && a.attendanceDate === dt);
                        const st = rec?.status ?? 'WEEKLY_OFF';
                        return (
                          <td key={d} className="px-0.5 text-center">
                            <span className={`inline-block w-6 rounded py-0.5 text-[10px] font-bold ${rec ? STATUS_COLOR[st] : 'text-slate-300'}`}>
                              {rec ? STATUS_CODE[st] : '·'}
                            </span>
                          </td>
                        );
                      })}
                      <td className="pl-3 text-center font-bold text-emerald-700">{row.presentDays}</td>
                      <td className="px-1 text-center font-bold text-red-600">{row.absentDays}</td>
                      <td className="px-1 text-center font-bold text-brand-orange">{row.overtimeHours}h</td>
                      <td className="pl-2 text-right font-bold">{row.attendancePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Leave Requests */}
      {tab === 'LEAVES' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button size="sm" variant="success" onClick={() => setShowLeaveForm((s) => !s)}>
              <Plus className="h-4 w-4" /> Apply Leave
            </Button>
          </div>
          {showLeaveForm && (
            <Card>
              <CardContent className="p-4">
                <form onSubmit={handleApplyLeave} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <Select value={lvEmpId} onChange={(e) => setLvEmpId(e.target.value)}>
                    {employees.filter((e) => e.status !== 'EXITED').map((e) => (
                      <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
                    ))}
                  </Select>
                  <Select value={lvType} onChange={(e) => setLvType(e.target.value as LeaveType)}>
                    {(['CASUAL', 'SICK', 'EARNED', 'UNPAID', 'COMP_OFF'] as LeaveType[]).map((t) => <option key={t} value={t}>{t} {t === 'UNPAID' ? '(LOP)' : '(Paid)'}</option>)}
                  </Select>
                  <Input type="date" value={lvStart} onChange={(e) => setLvStart(e.target.value)} required />
                  <Input type="date" value={lvEnd} onChange={(e) => setLvEnd(e.target.value)} required />
                  <Input value={lvReason} onChange={(e) => setLvReason(e.target.value)} placeholder="Reason *" required />
                  <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
                    <Button type="submit" size="sm" variant="success">Submit Request</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setShowLeaveForm(false)}>Cancel</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
          <div className="space-y-3">
            {leaveRequests.map((lv) => {
              const emp = employees.find((e) => e.id === lv.employeeId);
              return (
                <Card key={lv.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">{emp?.fullName ?? lv.employeeId}</span>
                        <Badge variant="neutral">{lv.requestNumber}</Badge>
                        <Badge variant={lv.isPaid ? 'default' : 'warning'}>{lv.leaveType} ({lv.totalDays}d)</Badge>
                        {lv.totalDays > 3 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-orange">
                            <AlertTriangle className="h-3 w-3" /> Manager Review Rule
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {lv.startDate} → {lv.endDate} · {lv.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={lv.status === 'APPROVED' ? 'success' : lv.status === 'REJECTED' ? 'danger' : 'warning'}>
                        {lv.status}
                      </Badge>
                      {lv.status === 'PENDING' && (
                        <>
                          <Button size="sm" variant="success" onClick={() => decideLeaveRequest(lv.id, 'APPROVED')}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => decideLeaveRequest(lv.id, 'REJECTED', 'Shift coverage required')}>
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </Button>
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

      {/* Shift Roster */}
      {tab === 'ROSTER' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><CalendarDays className="h-4 w-4 text-navy" /> Assign Shift</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleAssignRoster} className="space-y-3">
                <Select value={rEmpId} onChange={(e) => setREmpId(e.target.value)}>
                  {employees.filter((e) => e.status !== 'EXITED').map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.department})</option>
                  ))}
                </Select>
                <Input type="date" value={rDate} onChange={(e) => setRDate(e.target.value)} required />
                <Select value={rShift} onChange={(e) => setRShift(e.target.value as ShiftType)}>
                  {SHIFTS.map((s) => <option key={s}>{s}</option>)}
                </Select>
                <Input value={rLoc} onChange={(e) => setRLoc(e.target.value)} placeholder="Site Location" />
                <Button type="submit" size="sm" variant="success" className="w-full">Save Shift Assignment</Button>
              </form>
            </CardContent>
          </Card>
          <Card className="lg:col-span-8">
            <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Users className="h-4 w-4 text-brand-green" /> Scheduled Shift Roster ({shiftRosters.length})</CardTitle></CardHeader>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800">
              {shiftRosters.map((r) => {
                const emp = employees.find((e) => e.id === r.employeeId);
                return (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-semibold">{emp?.fullName ?? r.employeeId}</p>
                      <p className="text-xs text-slate-500">{r.locationLabel ?? 'Main Kitchen'} · {r.rosterDate}</p>
                    </div>
                    <Badge variant={r.shift === 'WEEKLY_OFF' ? 'neutral' : 'default'}>
                      <Clock className="h-3 w-3" /> {r.shift}
                    </Badge>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
