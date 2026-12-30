import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  TrendingUp,
  Utensils,
  Wallet,
  AlertTriangle,
  Sparkles,
  GitBranch,
  ArrowRight,
  Sliders,
  ClipboardList,
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, PageHeader } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR, formatNumber } from '@/lib/utils';

export function DashboardPage() {
  const {
    companies,
    messes,
    foodItems,
    inventory,
    invoices,
    payments,
    expenses,
    wastageLogs,
    mealCounts,
    workflows,
    uiLayout,
    crmLeads,
    onboardings,
    leaveRequests,
    payrollRuns,
    eventBookings,
    equipmentDispatches,
  } = useErp();

  const todayStr = new Date().toISOString().slice(0, 10);
  const crmPipelineValue = crmLeads.filter((l) => l.stage !== 'LOST').reduce((s, l) => s + l.estimatedMonthlyValue, 0);
  const pendingOnboardings = onboardings.filter((o) => o.stage !== 'COMPLETED' && o.stage !== 'WITHDRAWN').length;
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'PENDING').length;
  const latestRun = payrollRuns[0];
  const eventRevenueBooked = eventBookings.filter((e) => e.status !== 'CANCELLED').reduce((s, e) => s + e.totalAmount, 0);
  const openChallans = equipmentDispatches.filter((d) => d.status !== 'RETURNED').length;
  const expiringMesses = messes.filter((m) => m.status === 'EXPIRING_SOON' || m.status === 'EXPIRED').length;
  const activeMesses = messes.filter((m) => m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON').length;
  const pendingCheques = payments.filter((p) => p.status === 'PENDING_CLEARANCE').length;

  const validInvoices = invoices.filter((i) => i.status !== 'VOID');
  const totalRevenue = validInvoices.reduce((s, i) => s + i.totalAmount, 0);
  const totalFoodCost = companies.reduce((s, c) => s + c.monthlyFoodCost, 0);
  const payrollCost = latestRun?.totalNetPayable ?? 0;
  const approvedExpenses = expenses.filter((e) => e.status === 'APPROVED').reduce((s, e) => s + e.amount, 0);
  const wastageCost = wastageLogs.reduce((s, w) => s + w.estimatedCost, 0);
  const estNetProfit = totalRevenue - totalFoodCost - payrollCost - approvedExpenses - wastageCost;
  const marginPct = totalRevenue > 0 ? Math.round((estNetProfit / totalRevenue) * 1000) / 10 : 0;
  const pendingReceivables = validInvoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
  const overdueInvoices = validInvoices.filter((i) => i.status !== 'PAID' && i.dueDate < todayStr).length;
  const todayMeals = mealCounts.reduce((s, m) => s + m.actualCount, 0);
  const pendingOverage = mealCounts.find((m) => m.status === 'PENDING_APPROVAL' && m.actualCount > m.contractCount);
  const overageCompany = pendingOverage ? companies.find((c) => c.id === pendingOverage.companyId) : undefined;
  const overagePct =
    pendingOverage && pendingOverage.contractCount > 0
      ? Math.round(((pendingOverage.actualCount - pendingOverage.contractCount) / pendingOverage.contractCount) * 1000) / 10
      : 0;

  const lowStock = inventory.filter((i) => i.currentQuantity < i.minimumQuantity);

  const mealTrendData = useMemo(() => {
    const byDate = new Map<string, { date: string; Contract: number; Planned: number; Actual: number }>();
    for (const mc of mealCounts) {
      const prev = byDate.get(mc.serviceDate) ?? { date: mc.serviceDate.slice(5), Contract: 0, Planned: 0, Actual: 0 };
      prev.Contract += mc.contractCount;
      prev.Planned += mc.plannedCount;
      prev.Actual += mc.actualCount;
      byDate.set(mc.serviceDate, prev);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [mealCounts]);

  const companyProfitChart = companies.map((c) => ({
    name: c.code,
    Revenue: Math.round(c.monthlyRevenue / 1000),
    FoodCost: Math.round(c.monthlyFoodCost / 1000),
  }));

  const visibleWidgets = [...uiLayout.dashboardWidgets]
    .filter((w) => w.visible)
    .sort((a, b) => a.order - b.order);

  const renderWidget = (type: string) => {
    switch (type) {
      case 'KPI_REVENUE':
        return (
          <Card key={type} className="border-l-4 border-l-navy">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Billed Revenue</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{formatINR(totalRevenue)}</p>
                </div>
                <div className="rounded-xl bg-navy-50 p-2.5 text-navy dark:bg-navy-800 dark:text-sky-200">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs font-medium text-emerald-600">
                {validInvoices.length} active invoices · {companies.length} companies · {activeMesses} messes
              </p>
            </CardContent>
          </Card>
        );
      case 'KPI_PROFIT':
        return (
          <Card key={type} className="border-l-4 border-l-brand-green">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Estimated Net Profit</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{formatINR(estNetProfit)}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-2.5 text-brand-green dark:bg-emerald-950/60">
                  <TrendingUp className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs font-medium text-emerald-600">
                {marginPct}% net margin (after food, payroll, expenses & wastage)
              </p>
            </CardContent>
          </Card>
        );
      case 'KPI_MEAL_COUNT':
        return (
          <Card key={type} className="border-l-4 border-l-sky-600">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Tracked Meals</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{formatNumber(todayMeals)}</p>
                </div>
                <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700 dark:bg-sky-950/60">
                  <Utensils className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {mealCounts.filter((m) => m.status === 'PENDING_APPROVAL').length} count(s) awaiting manager approval
              </p>
            </CardContent>
          </Card>
        );
      case 'KPI_PENDING_INVOICES':
        return (
          <Card key={type} className="border-l-4 border-l-brand-orange">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Pending Collections</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{formatINR(pendingReceivables)}</p>
                </div>
                <div className="rounded-xl bg-orange-50 p-2.5 text-brand-orange dark:bg-orange-950/60">
                  <Wallet className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs font-medium text-brand-orange">
                {validInvoices.filter((i) => i.status !== 'PAID').length} open · {overdueInvoices} overdue{pendingCheques > 0 ? ` · ${pendingCheques} cheque(s) clearing` : ''}
              </p>
            </CardContent>
          </Card>
        );
      case 'CHART_MEAL_TREND':
        return (
          <Card key={type} className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Live Meal Count Variance (Contract vs Actual)</CardTitle>
              <Badge variant="success">{mealCounts.length} entries</Badge>
            </CardHeader>
            <CardContent className="h-64">
              {mealTrendData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  Add daily meal counts to visualize demand trends.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mealTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="Contract" stroke="#0F2547" fill="#0F2547" fillOpacity={0.14} />
                    <Area type="monotone" dataKey="Planned" stroke="#16A34A" fill="#16A34A" fillOpacity={0.16} />
                    <Area type="monotone" dataKey="Actual" stroke="#EA580C" fill="#EA580C" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        );
      case 'CHART_COMPANY_PROFIT':
        return (
          <Card key={type} className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Revenue vs Food Cost (₹ in Thousands)</CardTitle>
              <Badge>Live Portfolio</Badge>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={companyProfitChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="Revenue" fill="#0F2547" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="FoodCost" fill="#16A34A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        );
      case 'MENU_PREVIEW_CARDS':
        return (
          <Card key={type} className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Today&apos;s Signature Catering Dishes</CardTitle>
              <Link to="/menus" className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:underline dark:text-sky-300">
                Open Visual Planner <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {foodItems.slice(0, 4).map((item) => (
                  <div key={item.id} className="group overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50/50 transition hover:shadow-md dark:border-slate-800 dark:bg-slate-800/40">
                    <SmartMediaImage
                      src={item.primaryImageUrl}
                      alt={item.imageAltText}
                      category={item.category}
                      className="h-28 w-full"
                    />
                    <div className="p-2.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className={`h-2 w-2 rounded-full ${item.dietaryType === 'VEG' ? 'bg-brand-green' : 'bg-red-500'}`} />
                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">₹{item.basePrice}</span>
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-slate-900 dark:text-white">{item.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      case 'INVENTORY_ALERTS':
        return (
          <Card key={type}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-brand-orange" /> Low Stock Alerts
              </CardTitle>
              <Badge variant="warning">{lowStock.length}</Badge>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {lowStock.length === 0 ? (
                <p className="rounded-lg bg-emerald-50/70 px-3 py-4 text-center text-xs font-medium text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                  All inventory SKUs are above minimum threshold.
                </p>
              ) : (
                lowStock.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg bg-orange-50/70 px-3 py-2 dark:bg-orange-950/30">
                    <div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-slate-500">Min: {item.minimumQuantity} {item.unit}</p>
                    </div>
                    <Badge variant="warning">{item.currentQuantity} {item.unit}</Badge>
                  </div>
                ))
              )}
              <Link to="/purchase" className="block pt-1 text-center text-xs font-semibold text-navy hover:underline dark:text-sky-300">
                Review Draft Purchase Requests →
              </Link>
            </CardContent>
          </Card>
        );
      case 'AI_ASSISTANT_CARD':
        return (
          <Card key={type} className="bg-gradient-to-br from-navy to-navy-700 text-white border-0">
            <CardContent className="flex h-full flex-col justify-between p-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-300" /> AI Copilot
                </div>
                <p className="mt-3 text-sm font-semibold leading-snug">
                  {pendingOverage
                    ? `${overageCompany?.name ?? pendingOverage.companyId} ${pendingOverage.mealType} count is +${overagePct}% above contract baseline.`
                    : expiringMesses > 0
                      ? `${expiringMesses} mess contract(s) expiring soon — review renewal pricing & terms.`
                      : `${lowStock.length} low-stock SKU(s) and ${overdueInvoices} overdue invoice(s) need attention today.`}
                </p>
                <p className="mt-1.5 text-xs text-sky-100/80">
                  All AI insights run strictly on live tenant data with RBAC human approval gates.
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/ai-assistant">
                  <Button size="sm" variant="success">Ask AI Assistant</Button>
                </Link>
                <Link to="/workflows">
                  <Button size="sm" variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                    <GitBranch className="h-3.5 w-3.5" /> v{workflows[0]?.activeVersion ?? 1}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        );
      default:
        return null;
    }
  };

  return (
    <div>
      <PageHeader
        title="Executive Catering Dashboard"
        description="Real-time overview of messes, menus, meal counts, events, payments, kitchen shortages, and governed workflows."
        actions={
          <>
            <Link to="/messes">
              <Button variant="outline" size="sm">
                <ClipboardList className="h-3.5 w-3.5" /> Mess & Contracts
              </Button>
            </Link>
            <Link to="/config-studio">
              <Button variant="outline" size="sm">
                <Sliders className="h-3.5 w-3.5" /> Customize Widgets (v{uiLayout.version})
              </Button>
            </Link>
            <Link to="/ai-assistant">
              <Button size="sm">
                <Sparkles className="h-3.5 w-3.5" /> Open AI Studio
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {visibleWidgets.map((w) => renderWidget(w.type))}
      </div>

      {/* Mess, Event, CRM, Onboarding, Attendance & Payroll Command Strip */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/messes" className="block sm:col-span-2">
          <Card className="border-l-4 border-l-navy transition hover:shadow-md">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">Active Mess Sites & Contracts</p>
                <p className="mt-1 text-xl font-bold text-navy dark:text-sky-300">{activeMesses} Active Messes ({messes.length} total)</p>
              </div>
              <p className="text-xs text-slate-500">
                {expiringMesses > 0 ? <span className="font-semibold text-brand-orange">{expiringMesses} expiring soon · </span> : ''}
                Rate Cards, Auto-Bill & P&L →
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/payments" className="block sm:col-span-2">
          <Card className="border-l-4 border-l-emerald-600 transition hover:shadow-md">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">Receivables & Cheque Clearance</p>
                <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">{formatINR(pendingReceivables)} Pending</p>
              </div>
              <p className="text-xs text-slate-500">
                {overdueInvoices} overdue · {pendingCheques} cheque(s) clearing · Collect & Receipts →
              </p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/crm" className="block">
          <Card className="transition hover:border-navy-400 hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">CRM Pipeline Value</p>
              <p className="mt-1 text-xl font-bold text-navy dark:text-sky-300">{formatINR(crmPipelineValue)}</p>
              <p className="mt-1 text-xs text-slate-500">{crmLeads.length} leads · Convert won deals →</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/onboarding" className="block">
          <Card className="transition hover:border-navy-400 hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Employee Onboarding</p>
              <p className="mt-1 text-xl font-bold text-brand-orange">{pendingOnboardings} Active</p>
              <p className="mt-1 text-xs text-slate-500">KYC, FSSAI & medical checks →</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/attendance" className="block">
          <Card className="transition hover:border-navy-400 hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Leave Approvals Pending</p>
              <p className="mt-1 text-xl font-bold text-sky-700 dark:text-sky-300">{pendingLeaves}</p>
              <p className="mt-1 text-xs text-slate-500">Auto-syncs to attendance muster →</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/payroll" className="block">
          <Card className="transition hover:border-navy-400 hover:shadow-md">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Latest Payroll Run</p>
              <p className="mt-1 text-xl font-bold text-brand-green">{latestRun ? formatINR(latestRun.totalNetPayable) : '—'}</p>
              <p className="mt-1 text-xs text-slate-500">{latestRun ? `${latestRun.payrollMonth} · ${latestRun.status} →` : 'Generate monthly run →'}</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/event-bookings" className="block sm:col-span-2">
          <Card className="border-l-4 border-l-violet-600 transition hover:shadow-md">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">Wedding & Event Bookings (Hybrid Mode)</p>
                <p className="mt-1 text-xl font-bold text-violet-700 dark:text-violet-300">{formatINR(eventRevenueBooked)}</p>
              </div>
              <p className="text-xs text-slate-500">{eventBookings.length} events · Tamil/EN Sheets, WhatsApp & Event P&L →</p>
            </CardContent>
          </Card>
        </Link>
        <Link to="/equipment" className="block sm:col-span-2">
          <Card className="border-l-4 border-l-sky-600 transition hover:shadow-md">
            <CardContent className="flex flex-wrap items-center justify-between gap-2 p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">Crockery & Vessels Gate Pass</p>
                <p className="mt-1 text-xl font-bold text-sky-700 dark:text-sky-300">{openChallans} Open Challan(s)</p>
              </div>
              <p className="text-xs text-slate-500">Dispatch, Return Inspection & Breakage Tracking →</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
