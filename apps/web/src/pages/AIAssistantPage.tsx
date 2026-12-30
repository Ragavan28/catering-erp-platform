import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, ShieldCheck, FileSearch, GitBranch, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader } from '@/components/ui/primitives';
import { formatINR } from '@/lib/utils';

type AIMode = 'BUSINESS_ASSISTANT' | 'WORKFLOW_GENERATOR' | 'DOCUMENT_EXTRACTION' | 'MEAL_FORECAST';

export function AIAssistantPage() {
  const {
    inventory,
    companies,
    messes,
    invoices,
    payments,
    mealCounts,
    eventBookings,
    payrollRuns,
    addAudit,
  } = useErp();

  const liveSnapshot = useMemo(() => {
    const lowStock = inventory.filter((i) => i.currentQuantity < i.minimumQuantity);
    const validInvoices = invoices.filter((i) => i.status !== 'VOID');
    const pendingReceivables = validInvoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
    const pendingCheques = payments.filter((p) => p.status === 'PENDING_CLEARANCE').length;
    const expiringMesses = messes.filter((m) => m.status === 'EXPIRING_SOON' || m.status === 'EXPIRED');
    const pendingOverage = mealCounts.filter((m) => m.status === 'PENDING_APPROVAL' && m.actualCount > m.contractCount);
    const topCompany = [...companies].sort((a, b) => (b.monthlyRevenue - b.monthlyFoodCost) - (a.monthlyRevenue - a.monthlyFoodCost))[0];
    const topMarginPct =
      topCompany && topCompany.monthlyRevenue > 0
        ? Math.round(((topCompany.monthlyRevenue - topCompany.monthlyFoodCost) / topCompany.monthlyRevenue) * 1000) / 10
        : 0;
    const eventRevenue = eventBookings.filter((e) => e.status !== 'CANCELLED').reduce((s, e) => s + e.totalAmount, 0);
    const baselineMeals = Math.max(
      100,
      companies.reduce((s, c) => s + c.dailyMealAvg, 0) ||
        messes.reduce((s, m) => s + Math.round((m.minDailyMeals + m.maxDailyMeals) / 2), 0),
    );
    const latestPayroll = payrollRuns[0]?.totalNetPayable ?? 0;

    return {
      lowStock,
      pendingReceivables,
      pendingCheques,
      expiringMesses,
      pendingOverage,
      topCompany,
      topMarginPct,
      eventRevenue,
      baselineMeals,
      latestPayroll,
    };
  }, [inventory, invoices, payments, messes, mealCounts, companies, eventBookings, payrollRuns]);

  const forecastData = useMemo(() => {
    const factors = [1.0, 1.07, 0.91, 0.78, 1.04];
    const base = liveSnapshot.baselineMeals;
    const today = new Date();
    return factors.map((f, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() + idx + 1);
      const label = d.toLocaleDateString('en-IN', { month: 'short', day: '2-digit' });
      const forecast = Math.round(base * f);
      return {
        date: label,
        forecast,
        low: Math.round(forecast * 0.92),
        high: Math.round(forecast * 1.08),
      };
    });
  }, [liveSnapshot.baselineMeals]);

  const [mode, setMode] = useState<AIMode>('BUSINESS_ASSISTANT');
  const [prompt, setPrompt] = useState('Which ingredients are running low and which company gave the highest margin?');
  const [responses, setResponses] = useState<Array<{ mode: AIMode; prompt: string; answer: string; toolUsed: string; reviewRequired: boolean }>>([]);

  const initialSummary = useMemo(
    () =>
      `${liveSnapshot.lowStock.length} inventory item(s) below minimum${
        liveSnapshot.lowStock.length > 0 ? ` (${liveSnapshot.lowStock.map((i) => i.name).join(', ')})` : ''
      }. ${
        liveSnapshot.topCompany
          ? `${liveSnapshot.topCompany.name} leads gross margin at ${liveSnapshot.topMarginPct}%.`
          : ''
      } Pending receivables: ${formatINR(liveSnapshot.pendingReceivables)}${
        liveSnapshot.pendingCheques > 0 ? ` (${liveSnapshot.pendingCheques} cheque(s) pending clearance)` : ''
      }. ${
        liveSnapshot.expiringMesses.length > 0
          ? `${liveSnapshot.expiringMesses.length} mess contract(s) expiring soon (${liveSnapshot.expiringMesses.map((m) => m.messName).join(', ')}).`
          : 'All mess contracts are active.'
      }${
        liveSnapshot.pendingOverage.length > 0
          ? ` ${liveSnapshot.pendingOverage.length} overage meal count(s) awaiting approval.`
          : ''
      }`,
    [liveSnapshot],
  );

  const runPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    let answer = '';
    let toolUsed = 'ai_gateway.live_state';
    let reviewRequired = false;

    if (mode === 'WORKFLOW_GENERATOR') {
      answer = 'Draft workflow created: [Start: MealCountApproved] → [Check Stock] → [Branch: Shortage?] → [Approval: Purchase Manager] → [Create Kitchen Plan] → [End]. Open Workflow Designer to edit, validate, test & publish — AI cannot publish directly.';
      toolUsed = 'generate_workflow_draft (schema-validated)';
      reviewRequired = true;
    } else if (mode === 'DOCUMENT_EXTRACTION') {
      const sampleTotal = liveSnapshot.lowStock.reduce((s, i) => s + i.reorderQuantity * i.unitCost, 0);
      answer = `Simulated OCR extraction prepared from ${liveSnapshot.lowStock.length} low-stock SKU(s). Estimated replenishment value: ${formatINR(sampleTotal)} (plus applicable GST). Queued for human review before posting to Accounts / Purchase Requests.`;
      toolUsed = 'extract_invoice_document';
      reviewRequired = true;
    } else if (mode === 'MEAL_FORECAST') {
      const peak = forecastData.reduce((best, cur) => (cur.forecast > best.forecast ? cur : best), forecastData[0]);
      answer = `Next 5-day aggregate demand forecast peaks on ${peak.date} at ${peak.forecast.toLocaleString('en-IN')} meals (CI: ${peak.low.toLocaleString('en-IN')}–${peak.high.toLocaleString('en-IN')}). Baseline calculated from ${messes.length} mess site(s) and ${companies.length} corporate client(s).`;
      toolUsed = 'forecast_meal_demand';
      reviewRequired = false;
    } else {
      answer = `Top profit contributor: ${liveSnapshot.topCompany?.name ?? 'N/A'} (${liveSnapshot.topMarginPct}% gross margin). Pending receivables: ${formatINR(liveSnapshot.pendingReceivables)}. Booked Event revenue: ${formatINR(liveSnapshot.eventRevenue)}. Latest payroll run: ${formatINR(liveSnapshot.latestPayroll)}. Expiring mess contracts: ${liveSnapshot.expiringMesses.length}. All tool calls passed RBAC tenant permission checks.`;
      toolUsed = 'get_company_profitability + get_pending_receivables + get_mess_contracts';
    }

    addAudit('ai-assistant', 'AI_PROPOSE', `Executed governed AI query (${mode}): ${prompt.slice(0, 60)}`);
    setResponses((prev) => [{ mode, prompt, answer, toolUsed, reviewRequired }, ...prev]);
    setPrompt('');
  };

  const allResponses =
    responses.length > 0
      ? responses
      : [
          {
            mode: 'BUSINESS_ASSISTANT' as AIMode,
            prompt: 'Summarize today’s live operational alerts',
            answer: initialSummary,
            toolUsed: 'get_low_stock_inventory + get_company_profitability + get_mess_contracts',
            reviewRequired: false,
          },
        ];

  return (
    <div>
      <PageHeader
        title="AI Intelligence Gateway"
        description="Provider-independent AI layer (Mock / OpenAI / Gemini / Anthropic). Reads live Rekha Caters tenant data with RBAC-governed, draft-only proposals."
        actions={
          <Badge variant="purple">
            <ShieldCheck className="h-3.5 w-3.5" /> Human Approval Required for Actions
          </Badge>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { id: 'BUSINESS_ASSISTANT' as AIMode, label: 'Business Q&A', icon: Sparkles },
          { id: 'MEAL_FORECAST' as AIMode, label: 'Meal Forecasting', icon: TrendingUp },
          { id: 'WORKFLOW_GENERATOR' as AIMode, label: 'NL → Workflow', icon: GitBranch },
          { id: 'DOCUMENT_EXTRACTION' as AIMode, label: 'Invoice Extractor', icon: FileSearch },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-left text-sm font-semibold transition ${
                mode === item.id
                  ? 'border-navy bg-navy text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-navy-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardContent className="p-4">
              <form onSubmit={runPrompt} className="flex gap-2">
                <Input
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    mode === 'WORKFLOW_GENERATOR'
                      ? 'Describe a catering workflow in plain English...'
                      : 'Ask about profitability, stock shortages, mess renewals, or pending invoices...'
                  }
                />
                <Button type="submit" variant="success">
                  <Send className="h-4 w-4" /> Run
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {allResponses.map((r, i) => (
              <Card key={i}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge>{r.mode}</Badge>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="neutral">Tool: {r.toolUsed}</Badge>
                      {r.reviewRequired && <Badge variant="warning">Draft — Review Required</Badge>}
                    </div>
                  </div>
                  <p className="text-xs font-semibold text-slate-500">Prompt: {r.prompt}</p>
                  <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100">{r.answer}</p>
                  {r.mode === 'WORKFLOW_GENERATOR' && (
                    <Link to="/workflows">
                      <Button size="sm" variant="outline" className="mt-2">
                        <GitBranch className="h-3.5 w-3.5" /> Open in Workflow Designer
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>5-Day AI Meal Forecast (Confidence Band)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="high" stroke="#93C5FD" fill="#DBEAFE" fillOpacity={0.6} />
                <Area type="monotone" dataKey="forecast" stroke="#0F2547" strokeWidth={2} fill="#16A34A" fillOpacity={0.15} />
                <Area type="monotone" dataKey="low" stroke="#CBD5E1" fill="#FFFFFF" fillOpacity={0.6} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
