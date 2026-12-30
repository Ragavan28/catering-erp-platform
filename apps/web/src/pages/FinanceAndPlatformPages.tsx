import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { PaymentMethodExtended } from '@catering-erp/contracts';
import {
  ShieldCheck,
  Wallet,
  CheckCircle2,
  Cloud,
  Sparkles,
  Plus,
  RotateCcw,
  Printer,
  Share2,
  Download,
  Building2,
  Receipt,
  X,
  AlertTriangle,
  Ban,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useErp, type ClientInvoice } from '@/data/erp-context';
import type { ClientPayment } from '@/data/mess-finance-types';
import { downloadCsv, numberToInrWords } from '@/data/payroll-calc';
import { computeEventPnL } from '@/data/events-catering-calc';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

const PAY_METHODS: PaymentMethodExtended[] = ['NEFT_RTGS', 'BANK_TRANSFER', 'UPI', 'CHEQUE', 'CASH', 'CARD'];

export function BillingPage() {
  const {
    invoices,
    companies,
    messes,
    businessProfile,
    addInvoice,
    approveInvoice,
    voidInvoice,
    generateMessBill,
  } = useErp();

  const [tab, setTab] = useState<'ALL' | 'AUTO_BILL' | 'CREATE'>('ALL');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [printInv, setPrintInv] = useState<ClientInvoice | null>(null);
  const [billMonth, setBillMonth] = useState('2026-12');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Custom invoice form
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? 'cmp-abc');
  const [messId, setMessId] = useState('');
  const [period, setPeriod] = useState('Jan 2027');
  const [dueDate, setDueDate] = useState('2027-02-15');
  const [lineDesc, setLineDesc] = useState('Monthly Catering Service');
  const [lineQty, setLineQty] = useState('1000');
  const [lineRate, setLineRate] = useState('125');
  const [discount, setDiscount] = useState('0');
  const [taxPct, setTaxPct] = useState(String(businessProfile.defaultTaxPercent));

  const visibleInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        if (filter !== 'ALL') {
          if (filter === 'MESS' && inv.billingSource !== 'MESS_AUTO') return false;
          else if (filter === 'EVENT' && inv.billingSource !== 'EVENT_BOOKING') return false;
          else if (['PENDING_APPROVAL', 'ISSUED', 'PARTIAL', 'PAID', 'VOID'].includes(filter) && inv.status !== filter) return false;
        }
        if (search.trim()) {
          const cmp = companies.find((c) => c.id === inv.companyId);
          const q = search.toLowerCase();
          return (
            inv.invoiceNumber.toLowerCase().includes(q) ||
            (cmp?.name ?? '').toLowerCase().includes(q) ||
            inv.period.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [invoices, companies, filter, search],
  );

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(lineQty) || 0;
    const rate = Number(lineRate) || 0;
    const disc = Number(discount) || 0;
    const tax = Number(taxPct) || 0;
    const subtotal = Math.round(qty * rate * 100) / 100;
    const taxable = Math.max(0, subtotal - disc);
    const taxAmount = Math.round(taxable * (tax / 100) * 100) / 100;
    const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;
    const created = addInvoice({
      companyId,
      messId: messId || undefined,
      billingSource: 'MANUAL',
      period,
      dueDate,
      subtotal,
      discountAmount: disc,
      taxPercent: tax,
      taxAmount,
      totalAmount,
      lines: [{ description: lineDesc, quantity: qty, unitPrice: rate, lineTotal: subtotal }],
    });
    setTab('ALL');
    setFeedback(`Invoice ${created.invoiceNumber} created (${formatINR(created.totalAmount)} incl. ${tax}% GST).`);
  };

  const buildWaReminder = (inv: ClientInvoice) => {
    const cmp = companies.find((c) => c.id === inv.companyId);
    const bal = Math.max(0, inv.totalAmount - inv.paidAmount);
    const text = `*${businessProfile.businessName} — Tax Invoice*\nInvoice: ${inv.invoiceNumber}\nClient: ${cmp?.name ?? inv.companyId}\nPeriod: ${inv.period}\nTotal: ${formatINR(inv.totalAmount)}\nPaid: ${formatINR(inv.paidAmount)}\n*Balance Due: ${formatINR(bal)}*\nDue Date: ${inv.dueDate}\nUPI: ${businessProfile.upiId}`;
    return `https://wa.me/${(cmp?.contactPhone ?? '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div>
      <PageHeader
        title="Billing & GST Tax Invoices"
        description="Auto-bill individual messes from approved meal counts, issue Event/Wedding invoices, print Rekha Caters GST Tax Invoices, and send WhatsApp reminders."
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button size="sm" variant={tab === 'ALL' ? 'default' : 'outline'} onClick={() => setTab('ALL')}>All Invoices ({invoices.length})</Button>
            <Button size="sm" variant={tab === 'AUTO_BILL' ? 'default' : 'outline'} onClick={() => setTab('AUTO_BILL')}>Auto-Bill Messes</Button>
            <Button size="sm" variant="success" onClick={() => setTab('CREATE')}><Plus className="h-4 w-4" /> Custom Invoice</Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 print:hidden">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      {tab === 'CREATE' && (
        <Card className="mb-6 print:hidden">
          <CardHeader><CardTitle className="text-sm">Create Custom Itemized GST Invoice</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreateCustom} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Select value={messId} onChange={(e) => setMessId(e.target.value)}>
                <option value="">General / Not Mess-Specific</option>
                {messes.filter((m) => m.companyId === companyId).map((m) => <option key={m.id} value={m.id}>{m.messCode} — {m.messName}</option>)}
              </Select>
              <Input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="Period (e.g. Jan 2027)" required />
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
              <Input value={lineDesc} onChange={(e) => setLineDesc(e.target.value)} placeholder="Line Item Description" className="lg:col-span-2" required />
              <Input type="number" value={lineQty} onChange={(e) => setLineQty(e.target.value)} placeholder="Qty" required />
              <Input type="number" value={lineRate} onChange={(e) => setLineRate(e.target.value)} placeholder="Unit Rate ₹" required />
              <Input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Discount ₹" />
              <Input type="number" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} placeholder="GST %" />
              <div className="flex items-center gap-2 lg:col-span-2">
                <Button type="submit" size="sm" variant="success">Create GST Invoice</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setTab('ALL')}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'AUTO_BILL' && (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold uppercase text-slate-500">Billing Month:</span>
                <Input type="month" value={billMonth} onChange={(e) => setBillMonth(e.target.value)} className="w-44" />
              </div>
              <p className="text-xs text-slate-500">Auto-computes Regular + Overage meals × Contract Rate Card + GST for each mess.</p>
            </CardContent>
          </Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {messes.map((m) => (
              <Card key={m.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div>
                    <p className="text-sm font-bold">{m.messName}</p>
                    <p className="text-xs text-slate-500">{m.messCode} · BF ₹{m.breakfastRate} / L ₹{m.lunchRate} / D ₹{m.dinnerRate} · GST {m.taxPercent}%</p>
                  </div>
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => {
                      const res = generateMessBill(m.id, billMonth, 0);
                      if (res.ok) {
                        setFeedback(`Generated ${res.invoiceNumber} (${formatINR(res.totalAmount ?? 0)}) for ${m.messName}!`);
                        setTab('ALL');
                      }
                    }}
                  >
                    Generate {billMonth} Bill
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'ALL' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 print:hidden">
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search invoice #, company, period..." className="max-w-xs" />
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'MESS', 'EVENT', 'PENDING_APPROVAL', 'ISSUED', 'PARTIAL', 'PAID', 'VOID'].map((f) => (
                <Button key={f} size="sm" variant={filter === f ? 'default' : 'outline'} onClick={() => setFilter(f)}>{f.replace('_', ' ')}</Button>
              ))}
            </div>
          </div>

          <Card>
            <CardContent className="overflow-x-auto p-4">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 uppercase text-slate-500">
                  <tr>
                    <th className="py-2.5">Invoice #</th>
                    <th>Client / Mess</th>
                    <th>Source</th>
                    <th>Period</th>
                    <th>Total</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleInvoices.map((inv) => {
                    const cmp = companies.find((c) => c.id === inv.companyId);
                    const mess = messes.find((m) => m.id === inv.messId);
                    const bal = Math.max(0, inv.totalAmount - inv.paidAmount);
                    return (
                      <tr key={inv.id} className={inv.status === 'VOID' ? 'opacity-50 line-through' : ''}>
                        <td className="py-3 font-mono font-semibold">{inv.invoiceNumber}</td>
                        <td>
                          <p className="font-semibold text-slate-900 dark:text-white">{cmp?.name ?? inv.companyId}</p>
                          {mess && <p className="text-[10px] text-slate-500">{mess.messCode} — {mess.messName}</p>}
                        </td>
                        <td><Badge variant="neutral">{inv.billingSource ?? 'MANUAL'}</Badge></td>
                        <td>{inv.period}</td>
                        <td className="font-bold">{formatINR(inv.totalAmount)}</td>
                        <td className="font-semibold text-brand-green">{formatINR(inv.paidAmount)}</td>
                        <td className={bal > 0 && inv.status !== 'VOID' ? 'font-semibold text-brand-orange' : 'text-slate-400'}>{formatINR(bal)}</td>
                        <td><Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'ISSUED' ? 'default' : inv.status === 'VOID' ? 'danger' : 'warning'}>{inv.status}</Badge></td>
                        <td className="text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1">
                            {inv.status === 'PENDING_APPROVAL' && (
                              <Button size="sm" variant="success" onClick={() => approveInvoice(inv.id)}>Approve</Button>
                            )}
                            <Button size="sm" variant="outline" onClick={() => setPrintInv(inv)} title="Print GST Tax Invoice">
                              <Printer className="h-3.5 w-3.5" />
                            </Button>
                            {inv.status !== 'VOID' && bal > 0 && (
                              <a href={buildWaReminder(inv)} target="_blank" rel="noreferrer" title="Send WhatsApp Reminder">
                                <Button size="sm" variant="outline"><Share2 className="h-3.5 w-3.5 text-emerald-600" /></Button>
                              </a>
                            )}
                            {inv.status !== 'PAID' && inv.status !== 'VOID' && (
                              <Button size="sm" variant="ghost" onClick={() => voidInvoice(inv.id)} title="Void Invoice">
                                <Ban className="h-3.5 w-3.5 text-red-500" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {/* PRINTABLE GST TAX INVOICE MODAL */}
      {printInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-8 text-slate-900 shadow-2xl print:max-h-none print:shadow-none">
            <div className="mb-4 flex justify-end gap-2 print:hidden">
              <Button size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / Save PDF</Button>
              <Button size="sm" variant="outline" onClick={() => setPrintInv(null)}><X className="h-4 w-4" /> Close</Button>
            </div>
            <div className="flex items-start justify-between border-b-2 border-navy pb-4">
              <div>
                <h2 className="text-2xl font-bold text-navy">{businessProfile.businessName}</h2>
                <p className="text-xs text-slate-500">{businessProfile.address}</p>
                <p className="text-[11px] text-slate-600">GSTIN: <strong>{businessProfile.gstin}</strong> · FSSAI: {businessProfile.fssaiNumber} · Ph: {businessProfile.phone}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold uppercase text-navy">Tax Invoice</p>
                <p className="font-mono text-sm font-bold">{printInv.invoiceNumber}</p>
                <p className="text-xs text-slate-500">Due: {printInv.dueDate}</p>
              </div>
            </div>
            <div className="my-4 grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-500">Bill To</p>
                <p className="text-sm font-bold">{companies.find((c) => c.id === printInv.companyId)?.name}</p>
                <p>{messes.find((m) => m.id === printInv.messId)?.messName ?? printInv.period}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase text-slate-500">Bank / UPI Payment Details</p>
                <p className="font-semibold">{businessProfile.bankName} · A/C {businessProfile.accountNumber}</p>
                <p>IFSC: {businessProfile.ifscCode} · UPI: {businessProfile.upiId}</p>
              </div>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="border-y bg-slate-100 uppercase">
                <tr><th className="py-2 pl-2">Description</th><th>Qty</th><th>Rate</th><th className="pr-2 text-right">Amount</th></tr>
              </thead>
              <tbody className="divide-y">
                {(printInv.lines && printInv.lines.length > 0
                  ? printInv.lines
                  : [{ description: `${printInv.period} Catering Service`, quantity: 1, unitPrice: printInv.subtotal ?? printInv.totalAmount, lineTotal: printInv.subtotal ?? printInv.totalAmount }]
                ).map((l, i) => (
                  <tr key={i}>
                    <td className="py-2.5 pl-2 font-medium">{l.description}</td>
                    <td>{l.quantity}</td>
                    <td>₹{l.unitPrice}</td>
                    <td className="pr-2 text-right font-bold">{formatINR(l.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 ml-auto max-w-xs space-y-1 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(printInv.subtotal ?? printInv.totalAmount)}</span></div>
              {(printInv.discountAmount ?? 0) > 0 && (
                <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatINR(printInv.discountAmount ?? 0)}</span></div>
              )}
              <div className="flex justify-between"><span>CGST ({(printInv.taxPercent ?? 5) / 2}%)</span><span>{formatINR((printInv.taxAmount ?? 0) / 2)}</span></div>
              <div className="flex justify-between"><span>SGST ({(printInv.taxPercent ?? 5) / 2}%)</span><span>{formatINR((printInv.taxAmount ?? 0) / 2)}</span></div>
              <div className="flex justify-between border-t pt-1.5 text-sm font-bold text-navy"><span>Grand Total</span><span>{formatINR(printInv.totalAmount)}</span></div>
              <div className="flex justify-between text-emerald-700"><span>Paid</span><span>{formatINR(printInv.paidAmount)}</span></div>
              <div className="flex justify-between font-bold text-brand-orange"><span>Balance Due</span><span>{formatINR(Math.max(0, printInv.totalAmount - printInv.paidAmount))}</span></div>
            </div>
            <p className="mt-4 text-[11px] font-medium text-slate-600">{numberToInrWords(printInv.totalAmount)}</p>
            <p className="mt-4 border-t pt-3 text-center text-[11px] text-slate-500">{businessProfile.invoiceFooterNote}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function PaymentsPage() {
  const {
    invoices,
    companies,
    messes,
    payments,
    vendorPayments,
    suppliers,
    agencies,
    businessProfile,
    recordPayment,
    updatePaymentClearance,
    recordVendorPayment,
  } = useErp();

  const [tab, setTab] = useState<'COLLECT' | 'HISTORY' | 'AGING' | 'VENDORS'>('COLLECT');
  const [modalInv, setModalInv] = useState<ClientInvoice | null>(null);
  const [receiptPay, setReceiptPay] = useState<ClientPayment | null>(null);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethodExtended>('NEFT_RTGS');
  const [refNo, setRefNo] = useState('');
  const [payDate, setPayDate] = useState('2026-12-30');
  const [clearance, setClearance] = useState<'CLEARED' | 'PENDING_CLEARANCE'>('CLEARED');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Vendor payout form
  const [vType, setVType] = useState<'SUPPLIER' | 'AGENCY' | 'OTHER'>('SUPPLIER');
  const [vName, setVName] = useState(suppliers[0]?.name ?? '');
  const [vAmt, setVAmt] = useState('');
  const [vRefDoc, setVRefDoc] = useState('');
  const [vMethod, setVMethod] = useState<PaymentMethodExtended>('UPI');
  const [vUtr, setVUtr] = useState('');

  const openInvoices = invoices.filter((i) => i.status !== 'VOID' && i.totalAmount > i.paidAmount);
  const totalCollected = payments.filter((p) => p.status === 'CLEARED').reduce((s, p) => s + p.amount, 0);
  const totalPending = openInvoices.reduce((s, i) => s + (i.totalAmount - i.paidAmount), 0);
  const totalVendorPaid = vendorPayments.reduce((s, v) => s + v.amount, 0);

  const aging = useMemo(() => {
    const today = new Date('2026-12-30T00:00:00Z').getTime();
    const buckets = { current: 0, d30: 0, d60: 0, d60plus: 0 };
    for (const inv of openInvoices) {
      const bal = inv.totalAmount - inv.paidAmount;
      const diffDays = Math.floor((today - new Date(`${inv.dueDate}T00:00:00Z`).getTime()) / 86400000);
      if (diffDays <= 0) buckets.current += bal;
      else if (diffDays <= 30) buckets.d30 += bal;
      else if (diffDays <= 60) buckets.d60 += bal;
      else buckets.d60plus += bal;
    }
    return [
      { bucket: 'Current / Not Due', Amount: buckets.current },
      { bucket: '1–30 Days Overdue', Amount: buckets.d30 },
      { bucket: '31–60 Days Overdue', Amount: buckets.d60 },
      { bucket: '60+ Days Overdue', Amount: buckets.d60plus },
    ];
  }, [openInvoices]);

  const handleCollectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalInv) return;
    const payAmt = Number(amount) || 0;
    if (payAmt <= 0) return;
    const rec = recordPayment(modalInv.id, payAmt, {
      paymentMethod: method,
      referenceNumber: refNo,
      paymentDate: payDate,
      status: clearance,
      notes,
    });
    if (rec) {
      setReceiptPay(rec);
      setModalInv(null);
      setRefNo('');
      setNotes('');
      setFeedback(`Payment ${rec.paymentNumber} (${formatINR(rec.amount)}) saved!`);
    }
  };

  return (
    <div>
      <PageHeader
        title="Payments, Receipts, Aging & Vendor Payouts"
        description="Complete cashflow cycle: partial/full client collections, UPI/NEFT/Cheque clearance tracking, printable payment receipts, AR aging, and Supplier/Agency payouts."
        actions={
          <div className="flex flex-wrap gap-1.5 print:hidden">
            <Button size="sm" variant={tab === 'COLLECT' ? 'default' : 'outline'} onClick={() => setTab('COLLECT')}>Collect ({openInvoices.length})</Button>
            <Button size="sm" variant={tab === 'HISTORY' ? 'default' : 'outline'} onClick={() => setTab('HISTORY')}>Receipts ({payments.length})</Button>
            <Button size="sm" variant={tab === 'AGING' ? 'default' : 'outline'} onClick={() => setTab('AGING')}>AR Aging</Button>
            <Button size="sm" variant={tab === 'VENDORS' ? 'default' : 'outline'} onClick={() => setTab('VENDORS')}>Vendor Payouts ({vendorPayments.length})</Button>
          </div>
        }
      />

      {feedback && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 print:hidden">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-semibold hover:underline">Dismiss</button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 print:hidden sm:grid-cols-3">
        <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Cleared Collections</p><p className="mt-1 text-2xl font-bold text-brand-green">{formatINR(totalCollected)}</p></CardContent></Card>
        <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Pending Receivables</p><p className="mt-1 text-2xl font-bold text-brand-orange">{formatINR(totalPending)}</p></CardContent></Card>
        <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-xs uppercase text-slate-500">Vendor & Agency Paid</p><p className="mt-1 text-2xl font-bold">{formatINR(totalVendorPaid)}</p></CardContent></Card>
      </div>

      {tab === 'COLLECT' && (
        <div className="space-y-3">
          {openInvoices.length === 0 ? (
            <Card><CardContent className="flex items-center gap-2 p-6 text-emerald-700"><CheckCircle2 className="h-5 w-5" /> All invoices are fully settled!</CardContent></Card>
          ) : (
            openInvoices.map((inv) => {
              const balance = inv.totalAmount - inv.paidAmount;
              const cmp = companies.find((c) => c.id === inv.companyId);
              const mess = messes.find((m) => m.id === inv.messId);
              return (
                <Card key={inv.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-emerald-50 p-2.5 text-brand-green"><Wallet className="h-5 w-5" /></div>
                      <div>
                        <p className="text-sm font-bold">{inv.invoiceNumber} — {cmp?.name}</p>
                        <p className="text-xs text-slate-500">{mess ? `${mess.messName} · ` : ''}Due {inv.dueDate} · Paid {formatINR(inv.paidAmount)} of {formatINR(inv.totalAmount)}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-base font-bold text-brand-orange">Due: {formatINR(balance)}</p>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => {
                          setModalInv(inv);
                          setAmount(String(balance));
                        }}
                      >
                        Record Payment (Partial / Full)
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === 'HISTORY' && (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b uppercase text-slate-500">
                <tr><th className="py-2.5">Receipt #</th><th>Invoice</th><th>Client</th><th>Method & UTR</th><th>Date</th><th>Amount</th><th>Status</th><th className="text-right">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 font-mono font-bold">{p.paymentNumber}</td>
                    <td className="font-mono">{p.invoiceNumber}</td>
                    <td>{companies.find((c) => c.id === p.companyId)?.name}</td>
                    <td>{p.paymentMethod} {p.referenceNumber ? `· ${p.referenceNumber}` : ''}</td>
                    <td>{p.paymentDate}</td>
                    <td className="font-bold text-brand-green">{formatINR(p.amount)}</td>
                    <td><Badge variant={p.status === 'CLEARED' ? 'success' : p.status === 'BOUNCED' ? 'danger' : 'warning'}>{p.status}</Badge></td>
                    <td className="text-right">
                      <div className="inline-flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => setReceiptPay(p)}><Printer className="h-3.5 w-3.5" /></Button>
                        {p.status === 'PENDING_CLEARANCE' && (
                          <Button size="sm" variant="success" onClick={() => updatePaymentClearance(p.id, 'CLEARED')}>Clear</Button>
                        )}
                        {p.status === 'CLEARED' && (
                          <Button size="sm" variant="ghost" onClick={() => updatePaymentClearance(p.id, 'BOUNCED')} title="Mark Cheque/Txn Bounced">
                            <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'AGING' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {aging.map((b) => (
              <Card key={b.bucket}><CardContent className="p-4"><p className="text-xs text-slate-500">{b.bucket}</p><p className="mt-1 text-xl font-bold">{formatINR(b.Amount)}</p></CardContent></Card>
            ))}
          </div>
          <Card>
            <CardHeader><CardTitle>Receivables Aging Breakdown</CardTitle></CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={aging}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="Amount" fill="#EA580C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'VENDORS' && (
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Record Supplier / External Agency Payout</CardTitle></CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!vName.trim() || !vAmt) return;
                  recordVendorPayment({
                    vendorType: vType,
                    vendorName: vName,
                    referenceDoc: vRefDoc || 'DIRECT',
                    amount: Number(vAmt) || 0,
                    paymentMethod: vMethod,
                    referenceNumber: vUtr,
                    paymentDate: payDate,
                    notes: `${vType} payout`,
                  });
                  setVAmt('');
                  setVUtr('');
                  setFeedback('Vendor payout recorded!');
                }}
                className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
              >
                <Select value={vType} onChange={(e) => setVType(e.target.value as typeof vType)}>
                  <option value="SUPPLIER">SUPPLIER</option>
                  <option value="AGENCY">AGENCY</option>
                  <option value="OTHER">OTHER</option>
                </Select>
                <Select value={vName} onChange={(e) => setVName(e.target.value)}>
                  {suppliers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  {agencies.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}
                </Select>
                <Input value={vRefDoc} onChange={(e) => setVRefDoc(e.target.value)} placeholder="PR / Event #" />
                <Input type="number" value={vAmt} onChange={(e) => setVAmt(e.target.value)} placeholder="Amount ₹ *" required />
                <Input value={vUtr} onChange={(e) => setVUtr(e.target.value)} placeholder="UTR / Ref #" />
                <Button type="submit" size="sm" variant="success">Pay Vendor</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="divide-y divide-slate-100 p-4 dark:divide-slate-800">
              {vendorPayments.map((vp) => (
                <div key={vp.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                  <div>
                    <p className="text-sm font-bold">{vp.payoutNumber} — {vp.vendorName} <Badge variant="neutral">{vp.vendorType}</Badge></p>
                    <p className="text-slate-500">{vp.paymentDate} · {vp.paymentMethod} · Ref: {vp.referenceNumber || '—'} · Doc: {vp.referenceDoc}</p>
                  </div>
                  <p className="text-sm font-bold text-brand-orange">-{formatINR(vp.amount)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* COLLECT PAYMENT MODAL */}
      {modalInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md shadow-2xl">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">Collect Payment — {modalInv.invoiceNumber}</CardTitle>
              <button onClick={() => setModalInv(null)}><X className="h-4 w-4" /></button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCollectSubmit} className="space-y-3 text-xs">
                <p className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800">
                  Balance Due: <strong className="text-brand-orange">{formatINR(modalInv.totalAmount - modalInv.paidAmount)}</strong>
                </p>
                <div><label className="mb-1 block font-semibold">Amount Received (₹) *</label><Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required /></div>
                <div><label className="mb-1 block font-semibold">Payment Mode</label><Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethodExtended)}>{PAY_METHODS.map((m) => <option key={m}>{m}</option>)}</Select></div>
                <div><label className="mb-1 block font-semibold">UTR / Cheque / UPI Ref #</label><Input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="e.g. UTR20261230ABC99" /></div>
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="mb-1 block font-semibold">Date</label><Input type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} required /></div>
                  <div><label className="mb-1 block font-semibold">Clearance</label><Select value={clearance} onChange={(e) => setClearance(e.target.value as 'CLEARED' | 'PENDING_CLEARANCE')}><option value="CLEARED">CLEARED</option><option value="PENDING_CLEARANCE">PENDING (Cheque)</option></Select></div>
                </div>
                <div><label className="mb-1 block font-semibold">Notes</label><Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional installment note" /></div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" variant="success" className="flex-1">Confirm & Print Receipt</Button>
                  <Button type="button" variant="outline" onClick={() => setModalInv(null)}>Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* PRINTABLE PAYMENT RECEIPT */}
      {receiptPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-7 text-slate-900 shadow-2xl">
            <div className="mb-3 flex justify-end gap-2 print:hidden">
              <Button size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
              <Button size="sm" variant="outline" onClick={() => setReceiptPay(null)}><X className="h-4 w-4" /></Button>
            </div>
            <div className="border-b-2 border-navy pb-3 text-center">
              <h2 className="text-xl font-bold text-navy">{businessProfile.businessName}</h2>
              <p className="text-xs uppercase tracking-wider text-emerald-700 font-bold">Payment Receipt Voucher</p>
              <p className="font-mono text-xs text-slate-500">{receiptPay.paymentNumber} · {receiptPay.paymentDate}</p>
            </div>
            <div className="my-4 space-y-2 text-xs">
              <div className="flex justify-between"><span>Received From</span><strong>{companies.find((c) => c.id === receiptPay.companyId)?.name}</strong></div>
              <div className="flex justify-between"><span>Against Invoice</span><strong className="font-mono">{receiptPay.invoiceNumber}</strong></div>
              <div className="flex justify-between"><span>Payment Mode</span><strong>{receiptPay.paymentMethod}</strong></div>
              <div className="flex justify-between"><span>Reference / UTR</span><strong className="font-mono">{receiptPay.referenceNumber || '—'}</strong></div>
              <div className="flex justify-between"><span>Status</span><Badge variant={receiptPay.status === 'CLEARED' ? 'success' : 'warning'}>{receiptPay.status}</Badge></div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-4 text-center">
              <p className="text-xs uppercase text-emerald-700">Amount Received</p>
              <p className="text-2xl font-bold text-emerald-900">{formatINR(receiptPay.amount)}</p>
              <p className="mt-1 text-[11px] text-emerald-800">{numberToInrWords(receiptPay.amount)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const {
    companies,
    messes,
    invoices,
    expenses,
    wastageLogs,
    payrollRuns,
    payments,
    vendorPayments,
    eventBookings,
    recipes,
    inventory,
    agencyAllocations,
    equipmentDispatches,
  } = useErp();

  const [tab, setTab] = useState<'PNL' | 'MESSES' | 'EVENTS' | 'LEDGER'>('PNL');

  const livePnL = useMemo(() => {
    const validInvoices = invoices.filter((i) => i.status !== 'VOID');
    const revenue = validInvoices.reduce((s, i) => s + i.totalAmount, 0);
    const foodCost = companies.reduce((s, c) => s + c.monthlyFoodCost, 0);
    const payrollCost = payrollRuns[0]?.totalNetPayable ?? 0;
    const overheadExp = expenses.filter((e) => e.category !== 'SALARIES').reduce((s, e) => s + e.amount, 0);
    const wastageCost = wastageLogs.reduce((s, w) => s + w.estimatedCost, 0);
    const totalCost = foodCost + payrollCost + overheadExp + wastageCost;
    const netProfit = revenue - totalCost;
    const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 1000) / 10 : 0;
    return { revenue, foodCost, payrollCost, overheadExp, wastageCost, totalCost, netProfit, marginPct };
  }, [invoices, companies, payrollRuns, expenses, wastageLogs]);

  const ledgerAccounts = useMemo(() => {
    const cashIn = payments.filter((p) => p.status === 'CLEARED').reduce((s, p) => s + p.amount, 0);
    const cashOut = vendorPayments.reduce((s, v) => s + v.amount, 0) + expenses.filter((e) => e.status === 'APPROVED').reduce((s, e) => s + e.amount, 0);
    const ar = invoices.filter((i) => i.status !== 'VOID').reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
    return [
      { code: '1000', name: 'Cash & Bank (Net)', type: 'ASSET', balance: cashIn - cashOut },
      { code: '1200', name: 'Accounts Receivable (Open Invoices)', type: 'ASSET', balance: ar },
      { code: '2100', name: 'Mess Security Deposits Held', type: 'LIABILITY', balance: messes.reduce((s, m) => s + m.securityDeposit, 0) },
      { code: '4000', name: 'Catering Revenue (Mess + Events)', type: 'REVENUE', balance: livePnL.revenue },
      { code: '5000', name: 'Food & Ingredient Cost', type: 'EXPENSE', balance: livePnL.foodCost },
      { code: '5100', name: 'Payroll & Kitchen Labor', type: 'EXPENSE', balance: livePnL.payrollCost },
      { code: '5200', name: 'Overhead, LPG, Agencies & Breakage', type: 'EXPENSE', balance: livePnL.overheadExp },
    ];
  }, [payments, vendorPayments, expenses, invoices, messes, livePnL]);

  const chartData = companies.map((c) => ({
    company: c.code,
    Revenue: c.monthlyRevenue,
    FoodCost: c.monthlyFoodCost,
    GrossProfit: c.monthlyRevenue - c.monthlyFoodCost,
  }));

  const exportPnL = () => {
    const rows = [
      'Metric,AmountINR',
      `Revenue,${livePnL.revenue}`,
      `FoodCost,${livePnL.foodCost}`,
      `PayrollLabor,${livePnL.payrollCost}`,
      `OverheadExpenses,${livePnL.overheadExp}`,
      `WastageCost,${livePnL.wastageCost}`,
      `NetProfit,${livePnL.netProfit}`,
      `MarginPct,${livePnL.marginPct}`,
    ];
    downloadCsv('Rekha_Caters_PnL_Summary.csv', rows.join('\n'));
  };

  return (
    <div>
      <PageHeader
        title="Live P&L, Ledger & Profitability Reports"
        description="Real-time consolidated financial reports combining all Mess Contracts, Wedding/Event Bookings, Payroll, Inventory Wastage, and Payments."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(['PNL', 'MESSES', 'EVENTS', 'LEDGER'] as const).map((t) => (
              <Button key={t} size="sm" variant={tab === t ? 'default' : 'outline'} onClick={() => setTab(t)}>
                {t === 'LEDGER' ? 'Chart of Accounts' : t === 'PNL' ? 'Consolidated P&L' : t === 'MESSES' ? 'Mess-Wise P&L' : 'Event-Wise P&L'}
              </Button>
            ))}
            <Button size="sm" variant="outline" onClick={exportPnL}><Download className="h-3.5 w-3.5" /> CSV</Button>
          </div>
        }
      />

      {tab === 'PNL' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <Card className="border-l-4 border-l-navy"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Total Revenue</p><p className="mt-1 text-xl font-bold">{formatINR(livePnL.revenue)}</p></CardContent></Card>
            <Card className="border-l-4 border-l-brand-orange"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Food Cost</p><p className="mt-1 text-xl font-bold">{formatINR(livePnL.foodCost)}</p></CardContent></Card>
            <Card className="border-l-4 border-l-violet-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Payroll Labor</p><p className="mt-1 text-xl font-bold">{formatINR(livePnL.payrollCost)}</p></CardContent></Card>
            <Card className="border-l-4 border-l-sky-600"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Overhead + Waste</p><p className="mt-1 text-xl font-bold">{formatINR(livePnL.overheadExp + livePnL.wastageCost)}</p></CardContent></Card>
            <Card className="border-l-4 border-l-brand-green"><CardContent className="p-4"><p className="text-[11px] uppercase text-slate-500">Net Profit ({livePnL.marginPct}%)</p><p className={`mt-1 text-xl font-bold ${livePnL.netProfit >= 0 ? 'text-brand-green' : 'text-red-600'}`}>{formatINR(livePnL.netProfit)}</p></CardContent></Card>
          </div>
          <Card>
            <CardHeader><CardTitle>Company-Wise Profitability (INR)</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="company" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="Revenue" fill="#0F2547" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="FoodCost" fill="#EA580C" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="GrossProfit" fill="#16A34A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'MESSES' && (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b uppercase text-slate-500"><tr><th className="py-2.5">Mess</th><th>Contract</th><th>Billed</th><th>Collected</th><th>Balance Due</th><th>Est. Margin</th><th className="text-right">Details</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {messes.map((m) => {
                  const invs = invoices.filter((i) => i.status !== 'VOID' && i.messId === m.id);
                  const billed = invs.reduce((s, i) => s + i.totalAmount, 0);
                  const paid = invs.reduce((s, i) => s + i.paidAmount, 0);
                  return (
                    <tr key={m.id}>
                      <td className="py-3 font-bold">{m.messName}</td>
                      <td className="font-mono">{m.contractNumber}</td>
                      <td>{formatINR(billed)}</td>
                      <td className="text-brand-green font-semibold">{formatINR(paid)}</td>
                      <td className="text-brand-orange font-semibold">{formatINR(Math.max(0, billed - paid))}</td>
                      <td><Badge variant="success">{100 - m.monthlyEstFoodCostPct}% est.</Badge></td>
                      <td className="text-right"><Link to={`/messes/${m.id}`} className="font-semibold text-navy hover:underline">Open →</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'EVENTS' && (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b uppercase text-slate-500"><tr><th className="py-2.5">Event</th><th>Guests</th><th>Revenue</th><th>Food</th><th>Agencies</th><th>Vessels</th><th>Net Profit</th><th>Margin %</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {eventBookings.map((eb) => {
                  const p = computeEventPnL(eb, recipes, inventory, agencyAllocations, equipmentDispatches);
                  return (
                    <tr key={eb.id}>
                      <td className="py-3 font-bold">{eb.title}</td>
                      <td>{p.totalGuests}</td>
                      <td>{formatINR(p.revenue)}</td>
                      <td>{formatINR(p.foodCost)}</td>
                      <td>{formatINR(p.agencyCost)}</td>
                      <td>{formatINR(p.equipmentCost)}</td>
                      <td className="font-bold text-brand-green">{formatINR(p.netProfit)}</td>
                      <td><Badge variant={p.marginPct >= 20 ? 'success' : 'warning'}>{p.marginPct}%</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'LEDGER' && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Receipt className="h-4 w-4 text-navy" /> Double-Entry Chart of Accounts (Live Balances)</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead className="border-b uppercase text-xs text-slate-500"><tr><th className="py-2.5">Code</th><th>Account Name</th><th>Type</th><th className="text-right">Live Balance</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ledgerAccounts.map((a) => (
                  <tr key={a.code}>
                    <td className="py-3 font-mono font-semibold">{a.code}</td>
                    <td className="font-medium">{a.name}</td>
                    <td><Badge variant={a.type === 'REVENUE' ? 'success' : a.type === 'EXPENSE' ? 'warning' : 'default'}>{a.type}</Badge></td>
                    <td className="text-right font-bold">{formatINR(a.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function AuditLogsPage() {
  const { auditLogs } = useErp();
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');

  const modulesList = Array.from(new Set(auditLogs.map((a) => a.moduleId))).sort();
  const actionsList = Array.from(new Set(auditLogs.map((a) => a.action))).sort();

  const visible = auditLogs.filter((a) => {
    if (moduleFilter !== 'ALL' && a.moduleId !== moduleFilter) return false;
    if (actionFilter !== 'ALL' && a.action !== actionFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return a.summary.toLowerCase().includes(q) || a.actor.toLowerCase().includes(q) || a.moduleId.toLowerCase().includes(q);
    }
    return true;
  });

  const exportCsv = () => {
    const rows = [
      'Timestamp,Actor,Module,Action,Summary',
      ...visible.map((v) => `"${v.timestamp}","${v.actor}","${v.moduleId}","${v.action}","${v.summary.replace(/"/g, '""')}"`),
    ];
    downloadCsv('Rekha_Caters_Audit_Log.csv', rows.join('\n'));
  };

  return (
    <div>
      <PageHeader
        title="Immutable Audit Trail"
        description="Traceability across Mess contracts, payments, invoices, recipes, module toggles, config rollbacks, workflows, and AI proposals."
        actions={<Button size="sm" variant="outline" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> Export CSV</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search summary, actor, module..." className="max-w-xs" />
        <Select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="w-48">
          <option value="ALL">All Modules</option>
          {modulesList.map((m) => <option key={m}>{m}</option>)}
        </Select>
        <Select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="w-36">
          <option value="ALL">All Actions</option>
          {actionsList.map((a) => <option key={a}>{a}</option>)}
        </Select>
      </div>
      <Card>
        <CardContent className="divide-y divide-slate-100 p-4 dark:divide-slate-800">
          {visible.map((entry) => (
            <div key={entry.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-green" />
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{entry.summary}</p>
                  <p className="text-xs text-slate-500">{entry.actor} · {entry.moduleId}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{entry.action}</Badge>
                <span className="font-mono text-xs text-slate-400">{entry.timestamp}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const { businessProfile, updateBusinessProfile, resetDemoData } = useErp();
  const [form, setForm] = useState(businessProfile);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessProfile(form);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div>
      <PageHeader
        title="Business Profile & Platform Settings"
        description="Configure Rekha Caters legal, GST, FSSAI & Bank/UPI details printed across all Invoices, Receipts, Quotations, Gate Passes & Payslips."
      />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><Building2 className="h-4 w-4 text-navy" /> Rekha Caters Business, GST & Bank Profile</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">Business Name</label><Input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} required /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">Phone</label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">Billing Email</label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">Default GST %</label><Input type="number" value={form.defaultTaxPercent} onChange={(e) => setForm({ ...form, defaultTaxPercent: Number(e.target.value) || 0 })} /></div>
              <div className="lg:col-span-2"><label className="mb-1 block text-[11px] font-semibold text-slate-500">Address</label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">GSTIN</label><Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">FSSAI License #</label><Input value={form.fssaiNumber} onChange={(e) => setForm({ ...form, fssaiNumber: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">Bank Name</label><Input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">Account Number</label><Input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">IFSC Code</label><Input value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value })} /></div>
              <div><label className="mb-1 block text-[11px] font-semibold text-slate-500">UPI ID</label><Input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} /></div>
              <div className="lg:col-span-4"><label className="mb-1 block text-[11px] font-semibold text-slate-500">Invoice Footer Note</label><Input value={form.invoiceFooterNote} onChange={(e) => setForm({ ...form, invoiceFooterNote: e.target.value })} /></div>
              <div className="flex items-center gap-3 lg:col-span-4">
                <Button type="submit" variant="success">Save Business Profile</Button>
                {savedMsg && <span className="text-xs font-semibold text-emerald-600">Saved! Reflected on all print documents.</span>}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Cloud className="h-4 w-4 text-navy" /> Object Storage Provider (MediaService)</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-slate-600 dark:text-slate-300">Active adapter: <Badge variant="success">MINIO / S3-Compatible Ready</Badge></p>
            <p className="text-xs text-slate-500">Supports AWS S3, Cloudflare R2, MinIO, and Supabase Storage. Binary images are never persisted in PostgreSQL.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-600" /> AI Intelligence Provider Adapter</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-slate-600 dark:text-slate-300">Active adapter: <Badge variant="purple">MOCK (Swappable: OpenAI / Gemini / Anthropic)</Badge></p>
            <p className="text-xs text-slate-500">Human approval strictly enforced before publishing AI-generated workflows, configs, purchase orders, or images.</p>
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-brand-orange" /> Local Interactive Storage</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              All messes, contracts, invoices, payments, events, equipment, recipes, HR & payroll auto-save in your browser so edits survive refresh.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (confirm('Reset all local edits back to default Rekha Caters seed data?')) {
                  resetDemoData();
                }
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
