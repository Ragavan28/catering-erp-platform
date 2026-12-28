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
} from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, PageHeader } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR, formatNumber } from '@/lib/utils';

const MEAL_TREND_DATA = [
  { day: 'Mon', ABC: 520, XYZ: 960, Nova: 320 },
  { day: 'Tue', ABC: 540, XYZ: 980, Nova: 335 },
  { day: 'Wed', ABC: 555, XYZ: 1020, Nova: 340 },
  { day: 'Thu', ABC: 545, XYZ: 990, Nova: 330 },
  { day: 'Fri', ABC: 575, XYZ: 1185, Nova: 345 },
  { day: 'Sat', ABC: 410, XYZ: 840, Nova: 325 },
  { day: 'Sun', ABC: 290, XYZ: 720, Nova: 310 },
];

export function DashboardPage() {
  const { companies, foodItems, inventory, invoices, mealCounts, workflows, uiLayout, settings } = useErp();

  const totalRevenue = invoices.reduce((s, i) => s + i.totalAmount, 0);
  const totalFoodCost = companies.reduce((s, c) => s + c.monthlyFoodCost, 0);
  const estNetProfit = totalRevenue - totalFoodCost - 685000 - 245000;
  const marginPct = Math.round((estNetProfit / Math.max(1, totalRevenue)) * 1000) / 10;
  const pendingReceivables = invoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);
  const todayMeals = mealCounts.reduce((s, m) => s + m.actualCount, 0);
  const lowStock = inventory.filter((i) => i.currentQuantity < i.minimumQuantity);
  const companyProfitChart = companies.map((c) => ({
    name: c.code,
    Revenue: Math.round(c.monthlyRevenue / 1000),
    FoodCost: Math.round(c.monthlyFoodCost / 1000),
  }));

  const visibleWidgets = [...uiLayout.dashboardWidgets]
    .filter((w) => w.visible)
    .sort((a, b) => a.order - b.order);

  const pendingApprovals = mealCounts.filter((m) => m.status === 'PENDING_APPROVAL').length;

  const renderWidget = (type: string) => {
    switch (type) {
      case 'KPI_REVENUE':
        return (
          <Link key={type} to="/billing" className="block">
            <Card className="h-full border-l-4 border-l-navy transition hover:-translate-y-0.5 hover:shadow-elevated">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Monthly Revenue</p>
                    <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{formatINR(totalRevenue)}</p>
                  </div>
                  <div className="rounded-xl bg-navy-50 p-2.5 text-navy dark:bg-navy-800 dark:text-sky-200">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-xs font-medium text-emerald-600">+11.4% vs last month · {companies.length} active clients</p>
              </CardContent>
            </Card>
          </Link>
        );
      case 'KPI_PROFIT':
        return (
          <Link key={type} to="/reports" className="block">
            <Card className="h-full border-l-4 border-l-brand-green transition hover:-translate-y-0.5 hover:shadow-elevated">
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
                <p className="mt-3 text-xs font-medium text-emerald-600">{marginPct}% net margin after labor &amp; LPG</p>
              </CardContent>
            </Card>
          </Link>
        );
      case 'KPI_MEAL_COUNT':
        return (
          <Link key={type} to="/meal-planning" className="block">
            <Card className="h-full border-l-4 border-l-sky-600 transition hover:-translate-y-0.5 hover:shadow-elevated">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Tracked Meals Today</p>
                    <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{formatNumber(todayMeals)}</p>
                  </div>
                  <div className="rounded-xl bg-sky-50 p-2.5 text-sky-700 dark:bg-sky-950/60">
                    <Utensils className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-3 text-xs text-slate-500">{pendingApprovals} overage count awaiting approval</p>
              </CardContent>
            </Card>
          </Link>
        );
      case 'KPI_PENDING_INVOICES':
        return (
          <Link key={type} to="/payments" className="block">
            <Card className="h-full border-l-4 border-l-brand-orange transition hover:-translate-y-0.5 hover:shadow-elevated">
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
                  {invoices.filter((i) => i.status !== 'PAID').length} open invoices across clients
                </p>
              </CardContent>
            </Card>
          </Link>
        );
      case 'CHART_MEAL_TREND':
        return (
          <Card key={type} className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Company-Wise Meal Count Trend</CardTitle>
              <Badge variant="success">Live Forecast Ready</Badge>
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={MEAL_TREND_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="XYZ" stackId="1" stroke="#0F2547" fill="#0F2547" fillOpacity={0.22} />
                  <Area type="monotone" dataKey="ABC" stackId="1" stroke="#16A34A" fill="#16A34A" fillOpacity={0.25} />
                  <Area type="monotone" dataKey="Nova" stackId="1" stroke="#EA580C" fill="#EA580C" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        );
      case 'CHART_COMPANY_PROFIT':
        return (
          <Card key={type} className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Revenue vs Food Cost (₹ in Thousands)</CardTitle>
              <Badge>Dec 2026</Badge>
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
              {lowStock.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-lg bg-orange-50/70 px-3 py-2 dark:bg-orange-950/30">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-500">Min: {item.minimumQuantity} {item.unit}</p>
                  </div>
                  <Badge variant="warning">{item.currentQuantity} {item.unit}</Badge>
                </div>
              ))}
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
                  {lowStock.length} ingredients are low in stock &amp; {pendingApprovals} meal count overages need approval.
                </p>
                <p className="mt-1.5 text-xs text-sky-100/80">
                  Auto-drafted shortage PR awaits manager review. AI cannot approve orders without authorization.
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
        title={`${settings.brandName} — Executive Dashboard`}
        description="Real-time overview of weekly timetables, meal counts, grocery shortages, client profitability, and governed workflows."
        actions={
          <>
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
    </div>
  );
}
