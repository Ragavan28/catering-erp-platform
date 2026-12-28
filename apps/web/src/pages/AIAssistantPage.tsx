import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, ShieldCheck, FileSearch, GitBranch, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader } from '@/components/ui/primitives';

const FORECAST_DATA = [
  { date: 'Dec 29', forecast: 1920, low: 1810, high: 2040 },
  { date: 'Dec 30', forecast: 2050, low: 1920, high: 2180 },
  { date: 'Dec 31', forecast: 1740, low: 1600, high: 1890 },
  { date: 'Jan 01', forecast: 1410, low: 1290, high: 1550 },
  { date: 'Jan 02', forecast: 1980, low: 1870, high: 2110 },
];

type AIMode = 'BUSINESS_ASSISTANT' | 'WORKFLOW_GENERATOR' | 'DOCUMENT_EXTRACTION' | 'MEAL_FORECAST';

export function AIAssistantPage() {
  const { inventory, companies, addAudit } = useErp();
  const [mode, setMode] = useState<AIMode>('BUSINESS_ASSISTANT');
  const [prompt, setPrompt] = useState('Which ingredients are running low and which company gave the highest margin?');
  const [responses, setResponses] = useState<Array<{ mode: AIMode; prompt: string; answer: string; toolUsed: string; reviewRequired: boolean }>>([
    {
      mode: 'BUSINESS_ASSISTANT',
      prompt: 'Summarize today’s operational alerts',
      answer: `4 inventory items are below minimum threshold (${inventory.filter((i) => i.currentQuantity < i.minimumQuantity).map((i) => i.name).join(', ')}). ABC Technologies leads gross margin at 53.4%. XYZ Manufacturing has a lunch overage awaiting manager approval (+12.9%).`,
      toolUsed: 'get_low_stock_inventory + get_company_profitability',
      reviewRequired: false,
    },
  ]);

  const runPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    let answer = '';
    let toolUsed = 'ai_gateway.mock';
    let reviewRequired = false;

    if (mode === 'WORKFLOW_GENERATOR') {
      answer = 'Draft workflow created: [Start: MealCountApproved] → [Check Stock] → [Branch: Shortage?] → [Approval: Purchase Manager] → [Create Kitchen Plan] → [End]. Open Workflow Designer to edit, validate, test & publish — AI cannot publish directly.';
      toolUsed = 'generate_workflow_draft (schema-validated)';
      reviewRequired = true;
    } else if (mode === 'DOCUMENT_EXTRACTION') {
      answer = 'Extracted Draft Supplier Invoice #KAG-2026-884 — Kaveri Agro & Fresh Supplies | Rice 200kg @ ₹58 + Red Onion 100kg @ ₹32 | Tax: ₹580 | Total: ₹15,380 | Confidence: 93%. Queued for human review before posting to Accounts.';
      toolUsed = 'extract_invoice_document';
      reviewRequired = true;
    } else if (mode === 'MEAL_FORECAST') {
      answer = 'Next 5-day aggregate demand forecast peaks Dec 30 at 2,050 meals (95% CI: 1,920–2,180). Wastage risk is MEDIUM on Dec 31 due to holiday shift reductions.';
      toolUsed = 'forecast_meal_demand';
      reviewRequired: false;
    } else {
      const top = [...companies].sort((a, b) => (b.monthlyRevenue - b.monthlyFoodCost) - (a.monthlyRevenue - a.monthlyFoodCost))[0];
      answer = `Top profit contributor: ${top?.name}. Pending receivables across tenants total ₹13,60,000. All tool calls passed RBAC tenant permission checks.`;
      toolUsed = 'get_company_profitability + get_pending_receivables';
    }

    addAudit('ai-assistant', 'AI_PROPOSE', `Executed governed AI query (${mode}): ${prompt.slice(0, 60)}`);
    setResponses((prev) => [{ mode, prompt, answer, toolUsed, reviewRequired }, ...prev]);
    setPrompt('');
  };

  return (
    <div>
      <PageHeader
        title="AI Intelligence Gateway"
        description="Provider-independent AI layer (Mock / OpenAI / Gemini / Anthropic). Strictly RBAC-governed, draft-only proposals, full execution logging."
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
                      : 'Ask about profitability, stock shortages, wastage, or pending invoices...'
                  }
                />
                <Button type="submit" variant="success">
                  <Send className="h-4 w-4" /> Run
                </Button>
              </form>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {responses.map((r, i) => (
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
              <AreaChart data={FORECAST_DATA}>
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
