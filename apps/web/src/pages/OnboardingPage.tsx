import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Department, EmploymentType, ShiftType } from '@catering-erp/contracts';
import {
  Plus,
  UserPlus,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  LogOut,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

const DEPARTMENTS: Department[] = ['KITCHEN', 'CULINARY', 'OPERATIONS', 'SUPPLY_CHAIN', 'FINANCE', 'HR_ADMIN', 'SALES_CRM'];
const EMP_TYPES: EmploymentType[] = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'DAILY_WAGE'];
const SHIFTS: Array<Exclude<ShiftType, 'WEEKLY_OFF'>> = ['MORNING', 'AFTERNOON', 'NIGHT', 'GENERAL'];

export function OnboardingPage() {
  const {
    onboardings,
    employees,
    addOnboarding,
    updateOnboardingTask,
    activateOnboarding,
    exitEmployee,
  } = useErp();

  const [tab, setTab] = useState<'ONBOARDING' | 'OFFBOARDING'>('ONBOARDING');
  const [selectedId, setSelectedId] = useState<string>(onboardings[0]?.id ?? '');
  const [showAdd, setShowAdd] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [docRefs, setDocRefs] = useState<Record<string, string>>({});

  // New hire form
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('Commis Chef');
  const [department, setDepartment] = useState<Department>('KITCHEN');
  const [locationLabel, setLocationLabel] = useState('Chennai OMR Campus');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('FULL_TIME');
  const [shift, setShift] = useState<Exclude<ShiftType, 'WEEKLY_OFF'>>('MORNING');
  const [joinDate, setJoinDate] = useState('2027-01-05');
  const [salary, setSalary] = useState('26000');
  const [buddy, setBuddy] = useState('Murugan Selvam');
  const [bankName, setBankName] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [pan, setPan] = useState('');
  const [notes, setNotes] = useState('');

  // Exit form
  const [exitEmpId, setExitEmpId] = useState('');
  const [exitDate, setExitDate] = useState('2027-01-31');
  const [exitReason, setExitReason] = useState('Resignation — Personal');

  const selected = onboardings.find((o) => o.id === selectedId) ?? onboardings[0] ?? null;
  const activeEmployees = employees.filter((e) => e.status !== 'EXITED');
  const exitedEmployees = employees.filter((e) => e.status === 'EXITED');

  const kpis = useMemo(() => {
    const ready = onboardings.filter((o) => o.stage === 'READY_TO_ACTIVATE').length;
    const completed = onboardings.filter((o) => o.stage === 'COMPLETED').length;
    const inProgress = onboardings.filter((o) => o.stage !== 'COMPLETED' && o.stage !== 'WITHDRAWN').length;
    return { total: onboardings.length, inProgress, ready, completed };
  }, [onboardings]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    const created = addOnboarding({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      designation,
      department,
      locationLabel,
      employmentType,
      shift,
      expectedJoinDate: joinDate,
      offeredMonthlySalary: Number(salary) || 24000,
      assignedBuddy: buddy,
      bankName: bankName || undefined,
      bankAccountNumber: bankAcc || undefined,
      bankIfsc: bankIfsc || undefined,
      panNumber: pan || undefined,
      notes,
    });
    setSelectedId(created.id);
    setFullName('');
    setPhone('');
    setEmail('');
    setShowAdd(false);
    setFeedback({ ok: true, text: `Started onboarding ${created.onboardingCode} with mandatory KYC, Bank & FSSAI hygiene checklist.` });
  };

  const handleActivate = (id: string, force = false) => {
    const res = activateOnboarding(id, force);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleExit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exitEmpId) return;
    exitEmployee(exitEmpId, exitReason, exitDate);
    setExitEmpId('');
    setFeedback({ ok: true, text: 'Employee offboarded and excluded from future payroll runs.' });
  };

  return (
    <div>
      <PageHeader
        title="Employee Onboarding & Exit Hub"
        description="Onboard new kitchen, culinary, and operations staff with KYC, FSSAI food-hygiene training, medical fitness, bank/NEFT verification, and one-click activation into Payroll & Attendance."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={tab === 'ONBOARDING' ? 'default' : 'outline'} onClick={() => setTab('ONBOARDING')}>
              Onboarding ({onboardings.length})
            </Button>
            <Button size="sm" variant={tab === 'OFFBOARDING' ? 'default' : 'outline'} onClick={() => setTab('OFFBOARDING')}>
              Offboarding & Exit ({exitedEmployees.length})
            </Button>
            <Button size="sm" variant="success" onClick={() => setShowAdd((s) => !s)}>
              <Plus className="h-4 w-4" /> Start Onboarding
            </Button>
          </div>
        }
      />

      {feedback && (
        <div
          className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-orange-200 bg-orange-50 text-orange-900 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            {feedback.text}
          </span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {/* KPIs */}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Total Candidates</p><p className="mt-1 text-2xl font-bold">{kpis.total}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">In Progress</p><p className="mt-1 text-2xl font-bold">{kpis.inProgress}</p></CardContent></Card>
        <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Ready to Activate</p><p className="mt-1 text-2xl font-bold">{kpis.ready}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Activated Staff</p><p className="mt-1 text-2xl font-bold">{kpis.completed}</p></CardContent></Card>
      </div>

      {showAdd && (
        <Card className="mb-6">
          <CardHeader><CardTitle className="text-sm">New Hire Offer & Onboarding Intake</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" required />
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number *" required />
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
              <Input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation *" required />
              <Select value={department} onChange={(e) => setDepartment(e.target.value as Department)}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </Select>
              <Input value={locationLabel} onChange={(e) => setLocationLabel(e.target.value)} placeholder="Site Location" />
              <Select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}>
                {EMP_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </Select>
              <Select value={shift} onChange={(e) => setShift(e.target.value as Exclude<ShiftType, 'WEEKLY_OFF'>)}>
                {SHIFTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Input type="date" value={joinDate} onChange={(e) => setJoinDate(e.target.value)} title="Expected Joining Date" />
              <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="Offered Monthly Salary ₹" />
              <Input value={buddy} onChange={(e) => setBuddy(e.target.value)} placeholder="Assigned Mentor / Buddy" />
              <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank Name" />
              <Input value={bankAcc} onChange={(e) => setBankAcc(e.target.value)} placeholder="Bank A/C Number" />
              <Input value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} placeholder="IFSC Code" />
              <Input value={pan} onChange={(e) => setPan(e.target.value)} placeholder="PAN Number" />
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Onboarding notes..." />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" size="sm" variant="success">Create Onboarding Checklist</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'ONBOARDING' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Candidate List */}
          <div className="space-y-3 lg:col-span-4">
            {onboardings.map((o) => {
              const req = o.tasks.filter((t) => t.required);
              const done = req.filter((t) => t.status === 'VERIFIED').length;
              const pct = req.length > 0 ? Math.round((done / req.length) * 100) : 0;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSelectedId(o.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selected?.id === o.id
                      ? 'border-navy bg-navy-50/40 shadow-sm dark:border-sky-500 dark:bg-slate-800/80'
                      : 'border-slate-200 bg-white hover:border-navy-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{o.fullName}</p>
                      <p className="text-xs text-slate-500">{o.designation} · {o.department}</p>
                    </div>
                    <Badge variant={o.stage === 'COMPLETED' || o.stage === 'READY_TO_ACTIVATE' ? 'success' : 'warning'}>
                      {o.stage.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[11px] text-slate-500">
                      <span>Mandatory Verification</span>
                      <span className="font-semibold">{done}/{req.length} ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div className="h-full bg-brand-green transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">Join: {o.expectedJoinDate} · {formatINR(o.offeredMonthlySalary)}/mo</p>
                </button>
              );
            })}
          </div>

          {/* Checklist Detail */}
          <div className="lg:col-span-8">
            {selected ? (
              <Card>
                <CardHeader className="border-b border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <UserPlus className="h-5 w-5 text-navy" /> {selected.fullName}
                        <Badge variant="neutral">{selected.onboardingCode}</Badge>
                      </CardTitle>
                      <p className="mt-1 text-xs text-slate-500">
                        {selected.designation} ({selected.department}) · {selected.locationLabel ?? 'HQ'} · {selected.shift} Shift · Mentor: {selected.assignedBuddy}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selected.employeeId ? (
                        <Link to="/employees">
                          <Button size="sm" variant="success">
                            <CheckCircle2 className="h-4 w-4" /> Activated — View Directory <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      ) : (
                        <>
                          <Button size="sm" variant="success" onClick={() => handleActivate(selected.id, false)}>
                            <ShieldCheck className="h-4 w-4" /> Activate as Employee
                          </Button>
                          {selected.stage !== 'READY_TO_ACTIVATE' && (
                            <Button size="sm" variant="outline" onClick={() => handleActivate(selected.id, true)}>
                              Force Activate
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 p-5">
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/50 sm:grid-cols-4">
                    <div><p className="text-slate-500">Offered Salary</p><p className="font-bold">{formatINR(selected.offeredMonthlySalary)}</p></div>
                    <div><p className="text-slate-500">Joining Date</p><p className="font-bold">{selected.expectedJoinDate}</p></div>
                    <div><p className="text-slate-500">Bank / IFSC</p><p className="truncate font-bold">{selected.bankName || 'Pending'}</p></div>
                    <div><p className="text-slate-500">PAN</p><p className="font-bold">{selected.panNumber || 'Pending'}</p></div>
                  </div>

                  <p className="pt-2 text-xs font-bold uppercase text-slate-500">Document & Hygiene Verification Checklist</p>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                    {selected.tasks.map((task) => {
                      const refVal = docRefs[task.id] ?? task.documentRef ?? '';
                      return (
                        <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <FileCheck2 className={`h-4 w-4 ${task.status === 'VERIFIED' ? 'text-brand-green' : 'text-slate-400'}`} />
                              <span className="text-sm font-semibold text-slate-900 dark:text-white">{task.title}</span>
                              <Badge variant="neutral">{task.category}</Badge>
                              {task.required && <Badge variant="warning">Mandatory</Badge>}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {task.documentRef ? `Ref: ${task.documentRef}` : 'No document reference yet'}
                              {task.verifiedBy ? ` · Verified by ${task.verifiedBy} (${task.verifiedAt})` : ''}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {task.status !== 'VERIFIED' && (
                              <Input
                                value={refVal}
                                onChange={(e) => setDocRefs((p) => ({ ...p, [task.id]: e.target.value }))}
                                placeholder="Doc Ref #"
                                className="h-8 w-32 text-xs"
                              />
                            )}
                            <Badge variant={task.status === 'VERIFIED' ? 'success' : task.status === 'REJECTED' ? 'danger' : task.status === 'SUBMITTED' ? 'default' : 'neutral'}>
                              {task.status}
                            </Badge>
                            {task.status !== 'VERIFIED' && (
                              <Button
                                size="sm"
                                variant="success"
                                onClick={() => updateOnboardingTask(selected.id, task.id, 'VERIFIED', refVal || `VER-${task.category}`)}
                              >
                                Verify
                              </Button>
                            )}
                            {task.status === 'PENDING' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateOnboardingTask(selected.id, task.id, 'SUBMITTED', refVal || `SUB-${task.category}`)}
                              >
                                Submit
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><LogOut className="h-4 w-4 text-brand-orange" /> Initiate Employee Exit / Offboarding</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={handleExit} className="space-y-3">
                <Select value={exitEmpId} onChange={(e) => setExitEmpId(e.target.value)} required>
                  <option value="">Select active employee...</option>
                  {activeEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.employeeCode} — {e.fullName} ({e.department})</option>
                  ))}
                </Select>
                <Input type="date" value={exitDate} onChange={(e) => setExitDate(e.target.value)} required />
                <Input value={exitReason} onChange={(e) => setExitReason(e.target.value)} placeholder="Reason for exit / resignation" required />
                <Button type="submit" variant="warning" size="sm">Process Exit & Relieve</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4 text-slate-500" /> Relieved / Exited Staff ({exitedEmployees.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {exitedEmployees.length === 0 ? (
                <p className="text-xs text-slate-500">No exited employees recorded.</p>
              ) : (
                exitedEmployees.map((e) => (
                  <div key={e.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div className="flex justify-between">
                      <span className="font-bold">{e.fullName} ({e.employeeCode})</span>
                      <Badge variant="neutral">EXITED</Badge>
                    </div>
                    <p className="mt-1 text-slate-500">Relieved: {e.relievedAt} · Reason: {e.exitReason}</p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
