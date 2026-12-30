import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type {
  DepositStatus,
  MealType,
  MessDietaryPolicy,
  MessServiceType,
  PaymentMethodExtended,
} from '@catering-erp/contracts';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  FileText,
  MapPin,
  PartyPopper,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Share2,
  TrendingUp,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

const SERVICE_TYPES: MessServiceType[] = ['CORPORATE_CAFE', 'INDUSTRIAL_MESS', 'HOSPITAL_DIETARY', 'HOSTEL_MESS', 'SCHOOL_CANTEEN'];
const DIETARY_POLICIES: MessDietaryPolicy[] = ['VEG_AND_NON_VEG', 'VEG_ONLY', 'DIETARY_STRICT', 'HALAL_CERTIFIED'];

export function MessContractsPage() {
  const { messId } = useParams();
  const navigate = useNavigate();
  const {
    messes,
    companies,
    mealCounts,
    invoices,
    payments,
    expenses,
    businessProfile,
    addMess,
    updateMess,
    renewMessContract,
    addMessDocument,
    addMealCount,
    approveMealCount,
    rejectMealCount,
    generateMessBill,
    recordPayment,
  } = useErp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [tab, setTab] = useState<'CONTRACT' | 'COUNTS' | 'BILLING' | 'PAYMENTS' | 'PNL'>('CONTRACT');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add Mess Form
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? 'cmp-abc');
  const [messCode, setMessCode] = useState('');
  const [messName, setMessName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Chennai');
  const [serviceType, setServiceType] = useState<MessServiceType>('CORPORATE_CAFE');
  const [dietaryPolicy, setDietaryPolicy] = useState<MessDietaryPolicy>('VEG_AND_NON_VEG');
  const [capacity, setCapacity] = useState('400');
  const [supName, setSupName] = useState('Senthil Nathan');
  const [supPhone, setSupPhone] = useState('+91 98401 00000');
  const [contractNo, setContractNo] = useState('');
  const [startDate, setStartDate] = useState('2027-01-01');
  const [endDate, setEndDate] = useState('2027-12-31');
  const [billingCycle, setBillingCycle] = useState<'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'>('MONTHLY');
  const [termsDays, setTermsDays] = useState('30');
  const [deposit, setDeposit] = useState('200000');
  const [minMeals, setMinMeals] = useState('200');
  const [maxMeals, setMaxMeals] = useState('500');
  const [bfRate, setBfRate] = useState('65');
  const [lnRate, setLnRate] = useState('125');
  const [dnRate, setDnRate] = useState('110');
  const [snRate, setSnRate] = useState('38');
  const [specialTerms, setSpecialTerms] = useState('');

  // Renew modal
  const [showRenew, setShowRenew] = useState(false);
  const [renEnd, setRenEnd] = useState('2028-01-15');
  const [renLunch, setRenLunch] = useState('');
  const [renNotes, setRenNotes] = useState('Annual escalation +6%');

  // Doc ref
  const [docLabel, setDocLabel] = useState('');
  const [docRef, setDocRef] = useState('');

  // Mess Meal Count Form
  const [mcDate, setMcDate] = useState('2026-12-29');
  const [mcType, setMcType] = useState<MealType>('LUNCH');
  const [mcPlanned, setMcPlanned] = useState('400');
  const [mcActual, setMcActual] = useState('420');

  // Auto-bill form
  const [billMonth, setBillMonth] = useState('2026-12');
  const [billDiscount, setBillDiscount] = useState('0');

  // Quick payment form
  const [payInvId, setPayInvId] = useState('');
  const [payAmt, setPayAmt] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethodExtended>('NEFT_RTGS');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState('2026-12-30');

  const activeMess = messId ? messes.find((m) => m.id === messId) ?? null : null;

  const filteredMesses = useMemo(
    () =>
      messes.filter((m) => {
        if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            m.messName.toLowerCase().includes(q) ||
            m.messCode.toLowerCase().includes(q) ||
            m.city.toLowerCase().includes(q) ||
            m.contractNumber.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [messes, search, statusFilter],
  );

  const summary = useMemo(() => {
    const activeCount = messes.filter((m) => m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON').length;
    const expiring = messes.filter((m) => m.status === 'EXPIRING_SOON').length;
    const dailyCap = messes.reduce((s, m) => s + m.maxDailyMeals, 0);
    const deposits = messes.reduce((s, m) => s + m.securityDeposit, 0);
    const pendingDue = invoices
      .filter((i) => i.status !== 'VOID' && i.messId)
      .reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
    return { activeCount, expiring, dailyCap, deposits, pendingDue };
  }, [messes, invoices]);

  const handleCreateMess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messName.trim() || !messCode.trim()) return;
    const cmp = companies.find((c) => c.id === companyId);
    const created = addMess({
      companyId,
      messCode: messCode.toUpperCase(),
      messName: messName.trim(),
      address: address || `${city} Campus`,
      city,
      state: 'Tamil Nadu',
      serviceType,
      dietaryPolicy,
      seatingCapacity: Number(capacity) || 300,
      supervisorName: supName,
      supervisorPhone: supPhone,
      contactName: cmp?.contactName ?? 'Admin',
      contactPhone: cmp?.contactPhone ?? '+91 98400 00000',
      contactEmail: cmp?.contactEmail ?? '',
      contractNumber: contractNo || `CTR-${messCode.toUpperCase()}-2027`,
      startDate,
      endDate,
      billingCycle,
      paymentTermsDays: Number(termsDays) || 30,
      taxPercent: businessProfile.defaultTaxPercent,
      securityDeposit: Number(deposit) || 0,
      depositStatus: 'PENDING',
      minDailyMeals: Number(minMeals) || 100,
      maxDailyMeals: Number(maxMeals) || 500,
      overageApprovalThresholdPct: 10,
      overageRateMultiplier: 1.1,
      breakfastRate: Number(bfRate) || 0,
      lunchRate: Number(lnRate) || 0,
      dinnerRate: Number(dnRate) || 0,
      snacksRate: Number(snRate) || 0,
      monthlyEstFoodCostPct: 48,
      specialTerms,
    });
    setShowAdd(false);
    setMessCode('');
    setMessName('');
    setContractNo('');
    setFeedback(`Created mess contract ${created.messCode} — ${created.messName}.`);
    navigate(`/messes/${created.id}`);
  };

  // ---- DETAIL VIEW FOR SINGLE MESS ----
  if (activeMess) {
    const cmp = companies.find((c) => c.id === activeMess.companyId);
    const messCounts = mealCounts.filter((mc) => mc.messId === activeMess.id || (!mc.messId && mc.companyId === activeMess.companyId));
    const messInvoices = invoices.filter((i) => i.status !== 'VOID' && (i.messId === activeMess.id || (!i.messId && i.companyId === activeMess.companyId)));
    const messPayments = payments.filter((p) => p.messId === activeMess.id || (!p.messId && p.companyId === activeMess.companyId));
    const messExpenses = expenses.filter((e) => e.messId === activeMess.id);
    const totalBilled = messInvoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = messInvoices.reduce((s, i) => s + i.paidAmount, 0);
    const balanceDue = Math.max(0, totalBilled - totalCollected);
    const openInvoices = messInvoices.filter((i) => i.totalAmount > i.paidAmount);
    const estFoodCost = Math.round(totalBilled * (activeMess.monthlyEstFoodCostPct / 100));
    const directExp = messExpenses.reduce((s, e) => s + e.amount, 0);
    const netProfit = Math.round(totalBilled - estFoodCost - directExp);
    const marginPct = totalBilled > 0 ? Math.round((netProfit / totalBilled) * 1000) / 10 : 0;

    const pnlChart = [
      { name: 'Revenue', Amount: totalBilled, fill: '#0F2547' },
      { name: 'Est. Food', Amount: estFoodCost, fill: '#EA580C' },
      { name: 'Site Exp', Amount: directExp, fill: '#7C3AED' },
      { name: 'Net Profit', Amount: Math.max(0, netProfit), fill: '#16A34A' },
    ];

    const waReminder = `https://wa.me/${activeMess.contactPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
      `*${businessProfile.businessName} — Mess Account Summary*\nMess: ${activeMess.messName} (${activeMess.contractNumber})\nTotal Billed: ${formatINR(totalBilled)}\nPaid: ${formatINR(totalCollected)}\n*Balance Due: ${formatINR(balanceDue)}*\nUPI: ${businessProfile.upiId}`,
    )}`;

    return (
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <Link to="/messes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:underline dark:text-sky-300">
            <ArrowLeft className="h-4 w-4" /> All Messes & Contracts
          </Link>
          <div className="flex flex-wrap gap-2">
            <a href={waReminder} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline"><Share2 className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp Summary</Button>
            </a>
            <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print Statement</Button>
            <Link to="/event-bookings">
              <Button size="sm" variant="outline"><PartyPopper className="h-3.5 w-3.5 text-violet-600" /> Book Special Function</Button>
            </Link>
            <Button size="sm" variant="success" onClick={() => { setRenLunch(String(activeMess.lunchRate)); setShowRenew((s) => !s); }}>
              <RefreshCw className="h-3.5 w-3.5" /> Renew Contract
            </Button>
          </div>
        </div>

        <PageHeader
          title={activeMess.messName}
          description={`${activeMess.messCode} · ${cmp?.name ?? activeMess.companyId} · ${activeMess.address}, ${activeMess.city}`}
          actions={
            <div className="flex flex-wrap gap-1.5">
              <Badge variant={activeMess.status === 'ACTIVE' ? 'success' : activeMess.status === 'EXPIRING_SOON' ? 'warning' : 'neutral'}>{activeMess.status}</Badge>
              <Badge variant="default">{activeMess.serviceType.replace('_', ' ')}</Badge>
              <Badge variant="purple">{activeMess.dietaryPolicy.replace(/_/g, ' ')}</Badge>
            </div>
          }
        />

        {feedback && (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 print:hidden">
            <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
            <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
          </div>
        )}

        {showRenew && (
          <Card className="mb-5 border-emerald-200 print:hidden">
            <CardHeader><CardTitle className="text-sm">Renew Contract — {activeMess.contractNumber}</CardTitle></CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  renewMessContract(activeMess.id, {
                    newEndDate: renEnd,
                    lunchRate: Number(renLunch) || activeMess.lunchRate,
                    notes: renNotes,
                  });
                  setShowRenew(false);
                  setFeedback(`Contract renewed until ${renEnd}!`);
                }}
                className="grid grid-cols-1 gap-3 sm:grid-cols-4"
              >
                <Input type="date" value={renEnd} onChange={(e) => setRenEnd(e.target.value)} required />
                <Input type="number" value={renLunch} onChange={(e) => setRenLunch(e.target.value)} placeholder="New Lunch Rate ₹" />
                <Input value={renNotes} onChange={(e) => setRenNotes(e.target.value)} placeholder="Renewal note / escalation %" className="sm:col-span-2" />
                <div className="flex gap-2 sm:col-span-4">
                  <Button type="submit" size="sm" variant="success">Confirm Renewal</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setShowRenew(false)}>Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Single Mess Financial KPIs */}
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Total Billed</p><p className="mt-1 text-xl font-bold">{formatINR(totalBilled)}</p></CardContent></Card>
          <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Collected</p><p className="mt-1 text-xl font-bold text-brand-green">{formatINR(totalCollected)}</p></CardContent></Card>
          <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Balance Due</p><p className="mt-1 text-xl font-bold text-brand-orange">{formatINR(balanceDue)}</p></CardContent></Card>
          <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Security Deposit</p><p className="mt-1 text-xl font-bold">{formatINR(activeMess.securityDeposit)}</p><p className="text-[10px] text-slate-500">{activeMess.depositStatus}</p></CardContent></Card>
          <Card className="border-l-4 border-l-violet-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Est. Margin</p><p className="mt-1 text-xl font-bold">{marginPct}%</p><p className="text-[10px] text-slate-500">Net {formatINR(netProfit)}</p></CardContent></Card>
        </div>

        {/* Tabs */}
        <div className="mb-5 flex flex-wrap gap-1.5 print:hidden">
          {([
            ['CONTRACT', 'Contract & Rate Card'],
            ['COUNTS', `Daily Meal Counts (${messCounts.length})`],
            ['BILLING', `Invoices & Auto-Bill (${messInvoices.length})`],
            ['PAYMENTS', `Payment Ledger (${messPayments.length})`],
            ['PNL', 'Mess Profitability'],
          ] as const).map(([id, label]) => (
            <Button key={id} size="sm" variant={tab === id ? 'default' : 'outline'} onClick={() => setTab(id)}>{label}</Button>
          ))}
        </div>

        {tab === 'CONTRACT' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader><CardTitle className="text-sm">Rate Card & SLA Terms ({activeMess.contractNumber})</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {([
                    ['BREAKFAST', activeMess.breakfastRate],
                    ['LUNCH', activeMess.lunchRate],
                    ['DINNER', activeMess.dinnerRate],
                    ['SNACKS', activeMess.snacksRate],
                  ] as const).map(([slot, rate]) => {
                    const sched = activeMess.mealSchedule[slot];
                    return (
                      <div key={slot} className={`rounded-xl border p-3 text-center text-xs ${sched.enabled ? 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50' : 'opacity-50'}`}>
                        <p className="font-bold text-navy dark:text-sky-300">{slot}</p>
                        <p className="mt-1 text-lg font-bold">₹{rate}</p>
                        <p className="mt-0.5 text-[10px] text-slate-500">{sched.enabled ? `${sched.startTime}–${sched.endTime}` : 'Disabled'}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/40 sm:grid-cols-3">
                  <div><p className="text-slate-500">Contract Period</p><p className="font-bold">{activeMess.startDate} → {activeMess.endDate}</p></div>
                  <div><p className="text-slate-500">Min / Max Daily</p><p className="font-bold">{activeMess.minDailyMeals} – {activeMess.maxDailyMeals} pax</p></div>
                  <div><p className="text-slate-500">Billing Cycle</p><p className="font-bold">{activeMess.billingCycle} (Net {activeMess.paymentTermsDays}d)</p></div>
                  <div><p className="text-slate-500">Overage Rule</p><p className="font-bold">&gt;{activeMess.overageApprovalThresholdPct}% @ {activeMess.overageRateMultiplier}x</p></div>
                  <div><p className="text-slate-500">GST Tax</p><p className="font-bold">{activeMess.taxPercent}%</p></div>
                  <div>
                    <p className="text-slate-500">Deposit Status</p>
                    <Select
                      value={activeMess.depositStatus}
                      onChange={(e) => updateMess(activeMess.id, { depositStatus: e.target.value as DepositStatus })}
                      className="mt-0.5 h-7 text-xs"
                    >
                      {(['PENDING', 'PAID', 'ADJUSTED', 'REFUNDED'] as DepositStatus[]).map((ds) => <option key={ds}>{ds}</option>)}
                    </Select>
                  </div>
                </div>
                <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-200">
                  <strong className="text-navy dark:text-sky-300">Special SLA / Clauses:</strong> {activeMess.specialTerms || 'Standard catering agreement terms apply.'}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4 lg:col-span-5">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><UserCheck className="h-4 w-4 text-brand-green" /> Site Leadership & Contacts</CardTitle></CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <p><strong>Site Supervisor:</strong> {activeMess.supervisorName} ({activeMess.supervisorPhone})</p>
                  <p><strong>Client SPOC:</strong> {activeMess.contactName} ({activeMess.contactPhone})</p>
                  <p><strong>Email:</strong> {activeMess.contactEmail || '—'}</p>
                  <p><strong>Seating Capacity:</strong> {activeMess.seatingCapacity} seats</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><FileText className="h-4 w-4 text-navy" /> Contract Documents ({activeMess.documents.length})</CardTitle></CardHeader>
                <CardContent className="space-y-2.5">
                  {activeMess.documents.map((d, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                      <span className="font-semibold">{d.label}</span>
                      <span className="font-mono text-[10px] text-slate-500">{d.ref}</span>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!docLabel.trim() || !docRef.trim()) return;
                      addMessDocument(activeMess.id, docLabel.trim(), docRef.trim());
                      setDocLabel('');
                      setDocRef('');
                    }}
                    className="flex gap-1.5 pt-1"
                  >
                    <Input value={docLabel} onChange={(e) => setDocLabel(e.target.value)} placeholder="Doc Label" className="h-8 text-xs" />
                    <Input value={docRef} onChange={(e) => setDocRef(e.target.value)} placeholder="File Ref" className="h-8 text-xs" />
                    <Button type="submit" size="sm">Add</Button>
                  </form>
                </CardContent>
              </Card>

              {activeMess.renewalHistory.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">Renewal History</CardTitle></CardHeader>
                  <CardContent className="space-y-1.5 text-xs">
                    {activeMess.renewalHistory.map((rh) => (
                      <div key={rh.version} className="rounded bg-slate-50 p-2 dark:bg-slate-800">
                        <p className="font-bold">v{rh.version}: {rh.previousEndDate} → {rh.newEndDate}</p>
                        <p className="text-slate-500">{rh.notes} ({rh.renewedAt})</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}

        {tab === 'COUNTS' && (
          <div className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addMealCount({
                      companyId: activeMess.companyId,
                      messId: activeMess.id,
                      serviceDate: mcDate,
                      mealType: mcType,
                      plannedCount: Number(mcPlanned) || 0,
                      actualCount: Number(mcActual) || 0,
                      contractCount: activeMess.maxDailyMeals,
                    });
                    setFeedback('Meal count logged specifically for this mess.');
                  }}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-5"
                >
                  <Input type="date" value={mcDate} onChange={(e) => setMcDate(e.target.value)} required />
                  <Select value={mcType} onChange={(e) => setMcType(e.target.value as MealType)}>
                    {(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS'] as MealType[]).map((t) => <option key={t}>{t}</option>)}
                  </Select>
                  <Input type="number" value={mcPlanned} onChange={(e) => setMcPlanned(e.target.value)} placeholder="Planned" />
                  <Input type="number" value={mcActual} onChange={(e) => setMcActual(e.target.value)} placeholder="Actual" />
                  <Button type="submit" size="sm" variant="success"><Plus className="h-3.5 w-3.5" /> Log Count</Button>
                </form>
              </CardContent>
            </Card>
            <div className="space-y-2.5">
              {messCounts.map((mc) => (
                <Card key={mc.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
                    <div>
                      <p className="text-sm font-bold">{mc.serviceDate} · {mc.mealType}</p>
                      <p className="text-slate-500">Contract Base: {mc.contractCount} · Planned: {mc.plannedCount} · Actual: <strong>{mc.actualCount}</strong></p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={mc.status === 'APPROVED' ? 'success' : mc.status === 'REJECTED' ? 'danger' : 'warning'}>{mc.status}</Badge>
                      {mc.status === 'PENDING_APPROVAL' && (
                        <>
                          <Button size="sm" variant="success" onClick={() => approveMealCount(mc.id)}>Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => rejectMealCount(mc.id)}>Reject</Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === 'BILLING' && (
          <div className="space-y-4">
            <Card className="border-emerald-200 bg-emerald-50/40 dark:bg-emerald-950/20">
              <CardContent className="flex flex-wrap items-end justify-between gap-3 p-4">
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Billing Month</label>
                    <Input type="month" value={billMonth} onChange={(e) => setBillMonth(e.target.value)} className="w-40" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">Discount ₹</label>
                    <Input type="number" value={billDiscount} onChange={(e) => setBillDiscount(e.target.value)} className="w-28" />
                  </div>
                </div>
                <Button
                  variant="success"
                  onClick={() => {
                    const res = generateMessBill(activeMess.id, billMonth, Number(billDiscount) || 0);
                    if (res.ok) setFeedback(`Generated GST Invoice ${res.invoiceNumber} (${formatINR(res.totalAmount ?? 0)}) from approved counts & contract rate card!`);
                  }}
                >
                  <FileText className="h-4 w-4" /> Auto-Generate Monthly Bill
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="overflow-x-auto p-4">
                <table className="w-full text-left text-xs">
                  <thead className="border-b uppercase text-slate-500"><tr><th className="py-2">Invoice #</th><th>Period</th><th>Due</th><th>Total</th><th>Paid</th><th>Due Bal</th><th>Status</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {messInvoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-2.5 font-mono font-semibold">{inv.invoiceNumber}</td>
                        <td>{inv.period}</td>
                        <td>{inv.dueDate}</td>
                        <td className="font-bold">{formatINR(inv.totalAmount)}</td>
                        <td className="text-brand-green font-semibold">{formatINR(inv.paidAmount)}</td>
                        <td className="text-brand-orange font-semibold">{formatINR(Math.max(0, inv.totalAmount - inv.paidAmount))}</td>
                        <td><Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'ISSUED' ? 'default' : 'warning'}>{inv.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-3 text-right">
                  <Link to="/billing" className="text-xs font-semibold text-navy hover:underline dark:text-sky-300">Open Full GST Invoice Print & Approval Center →</Link>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {tab === 'PAYMENTS' && (
          <div className="space-y-4">
            {openInvoices.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Wallet className="h-4 w-4 text-brand-green" /> Collect Payment for {activeMess.messName}</CardTitle></CardHeader>
                <CardContent>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const invId = payInvId || openInvoices[0].id;
                      const amt = Number(payAmt) || 0;
                      if (amt <= 0) return;
                      const p = recordPayment(invId, amt, { paymentMethod: payMethod, referenceNumber: payRef, paymentDate: payDate });
                      if (p) {
                        setPayAmt('');
                        setPayRef('');
                        setFeedback(`Payment ${p.paymentNumber} recorded (${formatINR(amt)} via ${payMethod})!`);
                      }
                    }}
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-5"
                  >
                    <Select value={payInvId || openInvoices[0]?.id} onChange={(e) => setPayInvId(e.target.value)}>
                      {openInvoices.map((i) => <option key={i.id} value={i.id}>{i.invoiceNumber} (Due {formatINR(i.totalAmount - i.paidAmount)})</option>)}
                    </Select>
                    <Input type="number" value={payAmt} onChange={(e) => setPayAmt(e.target.value)} placeholder="Amount ₹ (partial/full)" required />
                    <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethodExtended)}>
                      {(['NEFT_RTGS', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'CASH', 'CARD'] as PaymentMethodExtended[]).map((m) => <option key={m}>{m}</option>)}
                    </Select>
                    <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="UTR / Cheque / Ref #" />
                    <Button type="submit" size="sm" variant="success">Save Payment</Button>
                  </form>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardContent className="divide-y divide-slate-100 p-4 dark:divide-slate-800">
                {messPayments.length === 0 ? (
                  <p className="text-xs text-slate-500">No payments recorded for this mess yet.</p>
                ) : (
                  messPayments.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                      <div>
                        <p className="text-sm font-bold">{p.paymentNumber} — {p.invoiceNumber}</p>
                        <p className="text-slate-500">{p.paymentDate} · {p.paymentMethod} · Ref: {p.referenceNumber || '—'} · {p.notes}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={p.status === 'CLEARED' ? 'success' : p.status === 'BOUNCED' ? 'danger' : 'warning'}>{p.status}</Badge>
                        <span className="text-sm font-bold text-brand-green">{formatINR(p.amount)}</span>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {tab === 'PNL' && (
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-brand-green" /> Profitability Breakdown — {activeMess.messName}</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pnlChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="Amount" radius={[6, 6, 0, 0]}>
                    {pnlChart.map((d) => <Cell key={d.name} fill={d.fill} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  // ---- DIRECTORY OF ALL MESSES ----
  return (
    <div>
      <PageHeader
        title="Mess Sites & Contract Management"
        description="Separate detailed profile, rate card, meal schedule timings, security deposit, supervisor, auto-billing, renewal & payment ledger for every individual mess."
        actions={
          <Button variant="success" onClick={() => setShowAdd((s) => !s)}>
            <Plus className="h-4 w-4" /> New Mess Contract
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Active Messes</p><p className="mt-1 text-2xl font-bold">{summary.activeCount}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Expiring Soon</p><p className="mt-1 text-2xl font-bold text-brand-orange">{summary.expiring}</p></CardContent></Card>
        <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Daily Capacity</p><p className="mt-1 text-2xl font-bold">{summary.dailyCap.toLocaleString('en-IN')}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Deposits Held</p><p className="mt-1 text-2xl font-bold">{formatINR(summary.deposits)}</p></CardContent></Card>
        <Card className="border-l-4 border-l-red-500"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Mess Dues</p><p className="mt-1 text-2xl font-bold text-red-600">{formatINR(summary.pendingDue)}</p></CardContent></Card>
      </div>

      {showAdd && (
        <Card className="mb-6 border-navy-100">
          <CardHeader><CardTitle className="text-sm">Onboard New Mess Site & Contract</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreateMess} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Input value={messCode} onChange={(e) => setMessCode(e.target.value)} placeholder="Mess Code (MESS-ABC-02) *" required />
              <Input value={messName} onChange={(e) => setMessName(e.target.value)} placeholder="Mess Name *" required />
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Full Site Address" className="lg:col-span-2" />
              <Select value={serviceType} onChange={(e) => setServiceType(e.target.value as MessServiceType)}>
                {SERVICE_TYPES.map((st) => <option key={st}>{st}</option>)}
              </Select>
              <Select value={dietaryPolicy} onChange={(e) => setDietaryPolicy(e.target.value as MessDietaryPolicy)}>
                {DIETARY_POLICIES.map((dp) => <option key={dp}>{dp}</option>)}
              </Select>
              <Input value={contractNo} onChange={(e) => setContractNo(e.target.value)} placeholder="Contract # (e.g. CTR-02)" />
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
              <Select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY')}>
                <option value="MONTHLY">MONTHLY</option>
                <option value="BIWEEKLY">BIWEEKLY</option>
                <option value="WEEKLY">WEEKLY</option>
              </Select>
              <Input type="number" value={bfRate} onChange={(e) => setBfRate(e.target.value)} placeholder="BF Rate ₹" />
              <Input type="number" value={lnRate} onChange={(e) => setLnRate(e.target.value)} placeholder="Lunch Rate ₹" />
              <Input type="number" value={dnRate} onChange={(e) => setDnRate(e.target.value)} placeholder="Dinner Rate ₹" />
              <Input type="number" value={snRate} onChange={(e) => setSnRate(e.target.value)} placeholder="Snacks Rate ₹" />
              <Input type="number" value={minMeals} onChange={(e) => setMinMeals(e.target.value)} placeholder="Min Daily Meals" />
              <Input type="number" value={maxMeals} onChange={(e) => setMaxMeals(e.target.value)} placeholder="Max Daily Meals" />
              <Input type="number" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="Security Deposit ₹" />
              <Input type="number" value={termsDays} onChange={(e) => setTermsDays(e.target.value)} placeholder="Net Days (e.g. 30)" />
              <Input value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Site Supervisor Name" />
              <Input value={supPhone} onChange={(e) => setSupPhone(e.target.value)} placeholder="Supervisor Phone" />
              <Input value={specialTerms} onChange={(e) => setSpecialTerms(e.target.value)} placeholder="SLA / gas / water / dietary notes..." className="lg:col-span-2" />
              <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
                <Button type="submit" size="sm" variant="success">Create Mess Contract</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search mess name, code, city, contract #..." className="max-w-sm" />
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="EXPIRING_SOON">EXPIRING SOON</option>
          <option value="EXPIRED">EXPIRED</option>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {filteredMesses.map((m) => {
          const cmp = companies.find((c) => c.id === m.companyId);
          const messInvs = invoices.filter((i) => i.status !== 'VOID' && (i.messId === m.id || (!i.messId && i.companyId === m.companyId)));
          const due = messInvs.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
          return (
            <Card key={m.id} className="transition hover:shadow-elevated">
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-navy p-2.5 text-white"><ClipboardList className="h-5 w-5" /></div>
                    <div>
                      <p className="text-base font-bold text-slate-900 dark:text-white">{m.messName}</p>
                      <p className="text-xs text-slate-500">
                        <Building2 className="mr-1 inline h-3 w-3" /> {cmp?.name} · {m.messCode} · {m.contractNumber}
                      </p>
                    </div>
                  </div>
                  <Badge variant={m.status === 'ACTIVE' ? 'success' : 'warning'}>{m.status}</Badge>
                </div>

                <div className="grid grid-cols-4 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-800/50">
                  <div><p className="text-[10px] text-slate-500">BF</p><p className="font-bold">₹{m.breakfastRate}</p></div>
                  <div><p className="text-[10px] text-slate-500">Lunch</p><p className="font-bold">₹{m.lunchRate}</p></div>
                  <div><p className="text-[10px] text-slate-500">Dinner</p><p className="font-bold">₹{m.dinnerRate}</p></div>
                  <div><p className="text-[10px] text-slate-500">Snacks</p><p className="font-bold">₹{m.snacksRate}</p></div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <p className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {m.city} ({m.seatingCapacity} seats)</p>
                  <p className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-slate-400" /> Ends {m.endDate}</p>
                  <p className="flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5 text-slate-400" /> Sup: {m.supervisorName}</p>
                  <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-slate-400" /> {m.billingCycle} · Net {m.paymentTermsDays}d</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="text-xs">
                    <span className="text-slate-500">Deposit: <strong>{formatINR(m.securityDeposit)}</strong> ({m.depositStatus})</span>
                    {due > 0 && <span className="ml-3 font-semibold text-brand-orange">Due: {formatINR(due)}</span>}
                  </div>
                  <Link to={`/messes/${m.id}`}>
                    <Button size="sm">Open Mess Details →</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
