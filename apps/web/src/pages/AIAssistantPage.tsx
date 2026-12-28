import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, ShieldCheck, FileSearch, GitBranch, TrendingUp, Trash2, ShoppingCart } from 'lucide-react';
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

const QUICK_PROMPTS: Record<AIMode, string[]> = {
  BUSINESS_ASSISTANT: ['Which ingredients are running low?', 'Which company gives the highest margin?'],
  MEAL_FORECAST: ['Forecast next 5 days demand across all companies'],
  WORKFLOW_GENERATOR: ['When meal count is approved, check stock, request manager approval if short, then plan kitchen'],
  DOCUMENT_EXTRACTION: ['Extract supplier invoice #KAG-2026-884 from Kaveri Agro'],
};

export function AIAssistantPage() {
  const { inventory, companies, invoices, addAudit, createPurchaseRequest, createWorkflow } = useErp();
  const [mode, setMode] = useState<AIMode>('BUSINESS_ASSISTANT');
  const [prompt, setPrompt] = useState(QUICK_PROMPTS.BUSINESS_ASSISTANT[0]);
  const [responses, setResponses] = useState<Array<{ mode: AIMode; prompt: string; answer: string; toolUsed: string; reviewRequired: boolean }>>([
    {
      mode: 'BUSINESS_ASSISTANT',
      prompt: 'Summarize today’s operational alerts',
      answer: `${inventory.filter((i) => i.currentQuantity < i.minimumQuantity).length} inventory items are below minimum threshold (${inventory.filter((i) => i.currentQuantity < i.minimumQuantity).map((i) => i.name).join(', ')}). ABC Technologies leads margin efficiency. Click any quick prompt or ask your own question!`,
      toolUsed: 'get_low_stock_inventory + get_company_profitability',
      reviewRequired: false,
    },
  ]);

  const executeQuery = (text: string) => {
    if (!text.trim()) return;
    let answer = '';
    let toolUsed = 'ai_gateway.mock';
    let reviewRequired = false;

    if (mode === 'WORKFLOW_GENERATOR') {
      answer = 'Draft workflow created: [Start: MealCountApproved] → [Check Stock] → [Approval: Manager] → [Create Kitchen Plan] → [End]. Click below to save draft or open Designer — AI never publishes directly!';
      toolUsed = 'generate_workflow_draft (schema-validated)';
      reviewRequired = true;
    } else if (mode === 'DOCUMENT_EXTRACTION') {
      answer = 'Extracted Draft Supplier Invoice #KAG-2026-884 — Kaveri Agro & Fresh Supplies | Sona Masoori Rice 200kg @ ₹58 + Red Onion 100kg @ ₹32 | Tax: ₹580 | Total: ₹15,380 | Confidence: 93%. Queued for human review before posting.';
      toolUsed = 'extract_invoice_document';
      reviewRequired = true;
    } else if (mode === 'MEAL_FORECAST') {
      answer = 'Next 5-day aggregate demand forecast peaks Dec 30 at 2,050 meals (95% CI: 1,920–2,180). Wastage risk is MEDIUM on Dec 31 due to holiday shift changes.';
      toolUsed = 'forecast_meal_demand';
      reviewRequired = false;
    } else {
      const top = [...companies].sort((a, b) => (b.monthlyRevenue - b.monthlyFoodCost) - (a.monthlyRevenue - a.monthlyFoodCost))[0];
      const pending = invoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
      const lows = inventory.filter((i) => i.currentQuantity < i.minimumQuantity);
      answer = `Top profit contributor: ${top?.name}. Low stock items (${lows.length}): ${lows.map((i) => i.name).join(', ')}. Total pending receivables: ₹${pending.toLocaleString('en-IN')}.`;
      toolUsed = 'get_company_profitability + get_pending_receivables';
    }

    addAudit('ai-assistant', 'AI_PROPOSE', `Executed governed AI query (${mode}): ${text.slice(0, 60)}`);
    setResponses((prev) => [{ mode, prompt: text, answer, toolUsed, reviewRequired }, ...prev]);
    setPrompt('');
  };

  const handleSaveExtractedPR = () => {
    const rice = inventory.find((i) => i.id === 'inv-rice');
    const onion = inventory.find((i) => i.id === 'inv-onion');
    createPurchaseRequest({
      source: 'AI_DRAFT',
      neededByDate: new Date().toISOString().slice(0, 10),
      items: [
        { inventoryItemId: rice?.id ?? 'inv-rice', itemName: rice?.name ?? 'Sona Masoori Rice', requestedQty: 200, unit: 'kg', estimatedUnitPrice: 58 },
        { inventoryItemId: onion?.id ?? 'inv-onion', itemName: onion?.name ?? 'Red Onion', requestedQty: 100, unit: 'kg', estimatedUnitPrice: 32 },
      ],
    });
  };

  return (
    <div>
      <PageHeader
        title="AI Intelligence Gateway"
        description="Provider-independent AI layer (Mock / OpenAI / Gemini / Anthropic). Strictly RBAC-governed, draft-only proposals, full execution logging."
        actions={
          <>
            <Badge variant="purple"><ShieldCheck className="h-3.5 w-3.5" /> Human Approval Enforced</Badge>
            <Button size="sm" variant="outline" onClick={() => setResponses([])}><Trash2 className="h-3.5 w-3.5" /> Clear Log</Button>
          </>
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
              onClick={() => { setMode(item.id); setPrompt(QUICK_PROMPTS[item.id][0]); }}
              className={`flex items-center gap-2 rounded-xl border p-3.5 text-left text-sm font-semibold transition ${mode === item.id ? 'border-navy bg-navy text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-navy-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'}`}
            >
              <Icon className="h-4 w-4 shrink-0" /> {item.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card>
            <CardContent className="space-y-3 p-4">
              <form onSubmit={(e) => { e.preventDefault(); executeQuery(prompt); }} className="flex gap-2">
                <Input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Ask Rekha Caters AI Assistant..." />
                <Button type="submit" variant="success"><Send className="h-4 w-4" /> Run</Button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS[mode].map((qp) => (
                  <button key={qp} onClick={() => executeQuery(qp)} className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-navy hover:text-white dark:bg-slate-800 dark:text-slate-300">
                    {qp}
                  </button>
                ))}
              </div>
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
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" variant="success" onClick={() => createWorkflow(`AI Draft: ${r.prompt.slice(0, 26)}`, 'MealCountApproved.v1')}>
                        Save as Draft Workflow
                      </Button>
                      <Link to="/workflows"><Button size="sm" variant="outline"><GitBranch className="h-3.5 w-3.5" /> Open Designer</Button></Link>
                    </div>
                  )}
                  {r.mode === 'DOCUMENT_EXTRACTION' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" variant="success" onClick={handleSaveExtractedPR}>
                        <ShoppingCart className="h-3.5 w-3.5" /> Queue as Draft PR (Purchase)
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <Card className="lg:col-span-5">
          <CardHeader><CardTitle>5-Day AI Meal Forecast (Confidence Band)</CardTitle></CardHeader>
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
