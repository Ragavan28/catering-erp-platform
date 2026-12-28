import { useState } from 'react';
import { ShieldCheck, Wallet, CheckCircle2, Cloud, Sparkles, Plus, RotateCcw, Printer, Trash2, Save } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useErp, type PlatformSettings } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

export function BillingPage() {
  const { invoices, companies, addInvoice, approveInvoice, deleteInvoice } = useErp();
  const [showAdd, setShowAdd] = useState(false);
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? 'cmp-abc');
  const [period, setPeriod] = useState('Jan 2027');
  const [dueDate, setDueDate] = useState('2027-02-15');
  const [amount, setAmount] = useState('320000');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    addInvoice({ companyId, period, dueDate, totalAmount: Number(amount) || 0 });
    setShowAdd(false);
  };

  return (
    <div>
      <PageHeader
        title="Billing & Client Invoices"
        description="Tax-compliant invoices retaining the exact pricing & approval rule version active when generated (invoices > ₹2.5L require Owner approval)."
        actions={
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
            <Button variant="success" onClick={() => setShowAdd((s) => !s)}><Plus className="h-4 w-4" /> Generate Invoice</Button>
          </div>
        }
      />

      {showAdd && (
        <Card className="mb-5 print:hidden">
          <CardContent className="p-4">
            <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
              <Input value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="Period (e.g. Jan 2027)" required />
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Total Amount ₹" required />
              <div className="flex gap-2 sm:col-span-4">
                <Button type="submit" size="sm" variant="success">Create Invoice</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-4">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr><th className="py-2.5">Invoice #</th><th>Company</th><th>Period</th><th>Total</th><th>Paid</th><th>Rule Ver</th><th>Status</th><th className="text-right print:hidden">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 font-mono font-semibold">{inv.invoiceNumber}</td>
                  <td>{companies.find((c) => c.id === inv.companyId)?.name}</td>
                  <td>{inv.period}</td>
                  <td className="font-bold">{formatINR(inv.totalAmount)}</td>
                  <td className="font-semibold text-brand-green">{formatINR(inv.paidAmount)}</td>
                  <td><Badge variant="neutral">v{inv.ruleVersion}</Badge></td>
                  <td><Badge variant={inv.status === 'PAID' ? 'success' : inv.status === 'ISSUED' ? 'default' : 'warning'}>{inv.status}</Badge></td>
                  <td className="text-right print:hidden">
                    <div className="inline-flex items-center gap-1.5">
                      {inv.status === 'PENDING_APPROVAL' && (
                        <Button size="sm" variant="success" onClick={() => approveInvoice(inv.id)}>Approve</Button>
                      )}
                      {inv.status !== 'PAID' && (
                        <Button size="icon" variant="ghost" onClick={() => deleteInvoice(inv.id)} aria-label="Delete invoice">
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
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
    </div>
  );
}

export function PaymentsPage() {
  const { invoices, companies, recordPayment } = useErp();
  const open = invoices.filter((i) => i.totalAmount > i.paidAmount);
  return (
    <div>
      <PageHeader title="Payment Collections" description="Allocate client receipts against open invoices and keep Accounts Receivable synchronized." />
      <div className="space-y-3">
        {open.length === 0 ? (
          <Card><CardContent className="flex items-center gap-2 p-6 text-emerald-700"><CheckCircle2 className="h-5 w-5" /> All invoices are fully settled!</CardContent></Card>
        ) : (
          open.map((inv) => {
            const balance = inv.totalAmount - inv.paidAmount;
            return (
              <Card key={inv.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-50 p-2.5 text-brand-green"><Wallet className="h-5 w-5" /></div>
                    <div>
                      <p className="text-sm font-bold">{inv.invoiceNumber} — {companies.find((c) => c.id === inv.companyId)?.name}</p>
                      <p className="text-xs text-slate-500">Due {inv.dueDate} · Paid {formatINR(inv.paidAmount)} of {formatINR(inv.totalAmount)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-base font-bold text-brand-orange">Due: {formatINR(balance)}</p>
                    <Button size="sm" variant="success" onClick={() => recordPayment(inv.id, balance)}>Mark Collected</Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

export function ReportsPage() {
  const { companies, settings } = useErp();
  const chartData = companies.map((c) => ({
    company: c.code,
    Revenue: c.monthlyRevenue,
    FoodCost: c.monthlyFoodCost,
    GrossProfit: c.monthlyRevenue - c.monthlyFoodCost,
  }));
  return (
    <div>
      <PageHeader title={`${settings.brandName} — Profit & Loss Reports`} description="Company-wise profitability, gross margin trends, and cost driver breakdowns." />
      <Card>
        <CardHeader><CardTitle>Company-Wise Profitability (INR)</CardTitle></CardHeader>
        <CardContent className="h-80">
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
  );
}

export function AuditLogsPage() {
  const { auditLogs } = useErp();
  return (
    <div>
      <PageHeader title="Immutable Audit Trail" description="Traceability across business transactions, recipes, menus, module toggles, config publishes, rollbacks, workflows, and AI proposals." />
      <Card>
        <CardContent className="divide-y divide-slate-100 p-4 dark:divide-slate-800">
          {auditLogs.map((entry) => (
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
  const { settings, updateSettings, resetDemoData } = useErp();
  const [form, setForm] = useState<PlatformSettings>(settings);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform & Brand Settings"
        description="Configure brand identity, swappable S3-compatible object storage, provider-independent AI adapters, and operational thresholds."
      />

      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Settings saved &amp; applied across the ERP!
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="md:col-span-2">
          <CardHeader><CardTitle>Brand Identity</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Application / Brand Name</label>
              <Input value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Tagline</label>
              <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Default GST %</label>
              <Input type="number" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: Number(e.target.value) })} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Wastage Alert Threshold %</label>
              <Input type="number" value={form.wastageAlertPct} onChange={(e) => setForm({ ...form, wastageAlertPct: Number(e.target.value) })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Cloud className="h-4 w-4 text-navy" /> Object Storage Provider (MediaService)</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Select value={form.storageProvider} onChange={(e) => setForm({ ...form, storageProvider: e.target.value as PlatformSettings['storageProvider'] })}>
              {(['MINIO', 'S3', 'CLOUDFLARE_R2', 'SUPABASE_STORAGE', 'LOCAL'] as const).map((p) => <option key={p}>{p}</option>)}
            </Select>
            <p className="text-xs text-slate-500">Binary images are never stored in PostgreSQL — only object storage metadata references.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-violet-600" /> AI Intelligence Provider Adapter</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Select value={form.aiProvider} onChange={(e) => setForm({ ...form, aiProvider: e.target.value as PlatformSettings['aiProvider'] })}>
              {(['MOCK', 'OPENAI', 'GEMINI', 'ANTHROPIC'] as const).map((p) => <option key={p}>{p}</option>)}
            </Select>
            <p className="text-xs text-slate-500">Human approval strictly enforced before publishing AI-generated workflows, configs, POs, or images.</p>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (confirm('Reset all local edits back to default Rekha Caters seed data?')) {
                resetDemoData();
              }
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </Button>
          <Button type="submit" variant="success">
            <Save className="h-4 w-4" /> Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
