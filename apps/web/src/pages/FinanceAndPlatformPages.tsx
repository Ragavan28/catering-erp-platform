import { useState } from 'react';
import { ShieldCheck, Wallet, CheckCircle2, Cloud, Sparkles, Plus, RotateCcw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

export function BillingPage() {
  const { invoices, companies, addInvoice, approveInvoice } = useErp();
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
          <Button variant="success" onClick={() => setShowAdd((s) => !s)}>
            <Plus className="h-4 w-4" /> Generate Invoice
          </Button>
        }
      />

      {showAdd && (
        <Card className="mb-5">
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
              <tr><th className="py-2.5">Invoice #</th><th>Company</th><th>Period</th><th>Total</th><th>Paid</th><th>Rule Ver</th><th>Status</th><th className="text-right">Action</th></tr>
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
                  <td className="text-right">
                    {inv.status === 'PENDING_APPROVAL' && (
                      <Button size="sm" variant="success" onClick={() => approveInvoice(inv.id)}>Approve</Button>
                    )}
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
  const { companies } = useErp();
  const chartData = companies.map((c) => ({
    company: c.code,
    Revenue: c.monthlyRevenue,
    FoodCost: c.monthlyFoodCost,
    GrossProfit: c.monthlyRevenue - c.monthlyFoodCost,
  }));
  return (
    <div>
      <PageHeader title="Profit & Loss & Executive Reports" description="Company-wise profitability, gross margin trends, and cost driver breakdowns." />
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
      <PageHeader title="Immutable Audit Trail" description="Traceability across business transactions, recipes, module toggles, config publishes, rollbacks, workflows, and AI proposals." />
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
  const { resetDemoData } = useErp();
  return (
    <div>
      <PageHeader
        title="Platform & Provider Settings"
        description="Configure swappable S3-compatible object storage, provider-independent AI adapters, persistence, and security guardrails."
      />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
              All recipes, dishes, menus, inventory changes, PRs, meal counts, invoices & configs auto-save in your browser so edits survive refresh.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (confirm('Reset all local edits back to default Annapoorna Catering seed data?')) {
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
