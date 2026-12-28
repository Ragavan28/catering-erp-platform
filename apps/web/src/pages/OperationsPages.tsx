import { useState } from 'react';
import { CheckCircle2, LayoutGrid, List, AlertTriangle, ShoppingCart, ChefHat, Users, Receipt, BookOpen } from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR } from '@/lib/utils';

export function MealPlanningPage() {
  const { companies, mealCounts, approveMealCount } = useErp();
  return (
    <div>
      <PageHeader
        title="Meal Count & Daily Planning"
        description="Approving meal counts publishes MealCountApproved.v1 → calculates recipe demand → checks stock → auto-drafts shortage PRs."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {mealCounts.map((mc) => {
          const cmp = companies.find((c) => c.id === mc.companyId);
          const overage = mc.actualCount > mc.contractCount;
          return (
            <Card key={mc.id} className={overage && mc.status !== 'APPROVED' ? 'border-l-4 border-l-brand-orange' : 'border-l-4 border-l-brand-green'}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{cmp?.name ?? mc.companyId}</p>
                    <p className="text-xs text-slate-500">{mc.serviceDate} · {mc.mealType}</p>
                  </div>
                  <Badge variant={mc.status === 'APPROVED' ? 'success' : 'warning'}>{mc.status}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-800/50">
                  <div><p className="text-slate-500">Contract</p><p className="font-bold">{mc.contractCount}</p></div>
                  <div><p className="text-slate-500">Planned</p><p className="font-bold">{mc.plannedCount}</p></div>
                  <div><p className="text-slate-500">Actual</p><p className={`font-bold ${overage ? 'text-brand-orange' : 'text-brand-green'}`}>{mc.actualCount}</p></div>
                </div>
                {overage && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-brand-orange">
                    <AlertTriangle className="h-3.5 w-3.5" /> Exceeds contract baseline — rule requires approval
                  </p>
                )}
                {mc.status !== 'APPROVED' && (
                  <Button size="sm" variant="success" className="w-full" onClick={() => approveMealCount(mc.id)}>
                    <CheckCircle2 className="h-4 w-4" /> Approve & Trigger Event Chain
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function RecipesPage() {
  const [servings, setServings] = useState(500);
  const scale = servings / 100;
  const ingredients = [
    { name: 'Sona Masoori Rice', qty100: 14, unit: 'kg', buffer: 5 },
    { name: 'Fresh Chicken (Curry Cut)', qty100: 18, unit: 'kg', buffer: 8 },
    { name: 'Red Onion', qty100: 9, unit: 'kg', buffer: 5 },
    { name: 'Farm Fresh Tomato', qty100: 7, unit: 'kg', buffer: 5 },
    { name: 'Refined Sunflower Oil', qty100: 4, unit: 'L', buffer: 3 },
  ];

  return (
    <div>
      <PageHeader
        title="Recipes & Ingredient Scaling"
        description="Dynamic BOM calculations with wastage buffers feeding Inventory availability and Kitchen batch sheets."
      />
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-navy" /> Chicken Dum Biryani (Yield Scaled)</CardTitle>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium text-slate-500">Servings:</span>
            <Input type="number" value={servings} onChange={(e) => setServings(Math.max(50, Number(e.target.value) || 100))} className="w-28" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr><th className="py-2.5">Ingredient</th><th>Base (100 serv)</th><th>Buffer %</th><th className="text-right">Scaled Requirement</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {ingredients.map((i) => {
                  const req = (i.qty100 * scale * (1 + i.buffer / 100)).toFixed(2);
                  return (
                    <tr key={i.name}>
                      <td className="py-3 font-medium">{i.name}</td>
                      <td>{i.qty100} {i.unit}</td>
                      <td><Badge variant="neutral">+{i.buffer}%</Badge></td>
                      <td className="text-right font-bold text-navy dark:text-sky-300">{req} {i.unit}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function KitchenPage() {
  const { mealCounts, companies } = useErp();
  const approved = mealCounts.filter((m) => m.status === 'APPROVED');
  return (
    <div>
      <PageHeader
        title="Kitchen Production & Wastage"
        description="Approved meal batches automatically populate kitchen production plans with wastage threshold monitoring (4% alert rule)."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ChefHat className="h-4 w-4 text-brand-green" /> Active Batch Plans</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {approved.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
                <div>
                  <p className="text-sm font-bold">{companies.find((c) => c.id === m.companyId)?.name} — {m.mealType}</p>
                  <p className="text-xs text-slate-500">{m.serviceDate} · {m.actualCount} servings</p>
                </div>
                <Badge variant="success">Ready for Prep</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-brand-orange" /> Recent Food Wastage Logs</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-orange-50/70 p-3.5 dark:bg-orange-950/30">
              <div><p className="text-sm font-semibold">Chicken Dum Biryani</p><p className="text-xs text-slate-500">7.4 kg wasted of 180 kg prepared · ₹5,920</p></div>
              <Badge variant="warning">4.11% (Alert)</Badge>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/30">
              <div><p className="text-sm font-semibold">South Indian Veg Meals</p><p className="text-xs text-slate-500">3.1 kg wasted of 140 kg prepared · ₹1,420</p></div>
              <Badge variant="success">2.21% (Normal)</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function InventoryPage() {
  const { inventory } = useErp();
  const [view, setView] = useState<'CARDS' | 'TABLE'>('CARDS');
  return (
    <div>
      <PageHeader
        title="Inventory & Stock Monitoring"
        description="Visual stock cards with category placeholders, minimum reorder alerts, expiry tracking, and idempotent stock movements."
        actions={
          <div className="flex gap-1.5">
            <Button size="sm" variant={view === 'CARDS' ? 'default' : 'outline'} onClick={() => setView('CARDS')}><LayoutGrid className="h-3.5 w-3.5" /> Cards</Button>
            <Button size="sm" variant={view === 'TABLE' ? 'default' : 'outline'} onClick={() => setView('TABLE')}><List className="h-3.5 w-3.5" /> Table</Button>
          </div>
        }
      />

      {view === 'CARDS' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {inventory.map((item) => {
            const low = item.currentQuantity < item.minimumQuantity;
            return (
              <Card key={item.id} className="overflow-hidden">
                <SmartMediaImage src={item.imageUrl} alt={item.name} category={item.category} className="h-36 w-full" />
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-slate-500">{item.sku} · {item.category}</p>
                    </div>
                    <Badge variant={low ? 'warning' : 'success'}>{low ? 'Low Stock' : 'Healthy'}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs dark:bg-slate-800/50">
                    <div><p className="text-[10px] text-slate-500">Stock</p><p className="font-bold">{item.currentQuantity} {item.unit}</p></div>
                    <div><p className="text-[10px] text-slate-500">Min</p><p className="font-bold">{item.minimumQuantity} {item.unit}</p></div>
                    <div><p className="text-[10px] text-slate-500">Cost</p><p className="font-bold">₹{item.unitCost}</p></div>
                  </div>
                  {item.expiryDate && <p className="mt-2 text-[11px] text-slate-500">Expiry: {item.expiryDate}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="py-2.5">Item</th><th>Category</th><th>Stock</th><th>Min</th><th>Unit Cost</th><th>Expiry</th><th>Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {inventory.map((i) => {
                  const low = i.currentQuantity < i.minimumQuantity;
                  return (
                    <tr key={i.id}>
                      <td className="py-3 font-medium">{i.name}</td>
                      <td>{i.category}</td>
                      <td className="font-bold">{i.currentQuantity} {i.unit}</td>
                      <td>{i.minimumQuantity} {i.unit}</td>
                      <td>₹{i.unitCost}</td>
                      <td>{i.expiryDate ?? '—'}</td>
                      <td><Badge variant={low ? 'warning' : 'success'}>{low ? 'Low' : 'OK'}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function PurchasePage() {
  const { purchaseRequests, approvePR } = useErp();
  return (
    <div>
      <PageHeader
        title="Purchase Management & Suppliers"
        description="Event-driven shortage drafts and AI-prepared purchase requests. Finalizing POs requires authorized approval."
      />
      <div className="space-y-3">
        {purchaseRequests.map((pr) => (
          <Card key={pr.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-navy-50 p-2.5 text-navy dark:bg-navy-800 dark:text-sky-200"><ShoppingCart className="h-5 w-5" /></div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{pr.requestNumber} <Badge variant="neutral" className="ml-1">{pr.source}</Badge></p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{pr.itemSummary}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Needed by: {pr.neededByDate}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs text-slate-500">Estimated</p>
                  <p className="text-base font-bold">{formatINR(pr.totalEstimatedAmount)}</p>
                </div>
                <Badge variant={pr.status === 'APPROVED' ? 'success' : 'warning'}>{pr.status}</Badge>
                {pr.status !== 'APPROVED' && (
                  <Button size="sm" variant="success" onClick={() => approvePR(pr.id)}>Approve PR</Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function EmployeesPage() {
  const staff = [
    { name: 'Murugan Selvam', role: 'Executive Head Chef', dept: 'KITCHEN', salary: 58000, attendance: '98%' },
    { name: 'Anitha Krishnan', role: 'Nutrition & Menu Lead', dept: 'CULINARY', salary: 46000, attendance: '96%' },
    { name: 'Senthil Nathan', role: 'Site Supervisor (ABC)', dept: 'OPERATIONS', salary: 34000, attendance: '94%' },
    { name: 'Deepa Sundaram', role: 'Store & Inventory Officer', dept: 'SUPPLY_CHAIN', salary: 32000, attendance: '100%' },
  ];
  return (
    <div>
      <PageHeader title="Employees, Attendance & Payroll" description="Staff profiles, shift attendance percentages, and monthly payroll summaries." />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {staff.map((s) => (
          <Card key={s.name}>
            <CardContent className="p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-white"><Users className="h-5 w-5" /></div>
                <div><p className="text-sm font-bold">{s.name}</p><p className="text-xs text-slate-500">{s.role}</p></div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-100 pt-3 dark:border-slate-800">
                <Badge>{s.dept}</Badge>
                <span className="font-semibold text-brand-green">Att: {s.attendance}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">Monthly Salary: <strong className="text-slate-900 dark:text-white">{formatINR(s.salary)}</strong></p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ExpensesPage() {
  const expenses = [
    { cat: 'FUEL_LPG', desc: 'Refill of 12 commercial 19kg LPG cylinders', amount: 21480, date: '2026-12-27', status: 'APPROVED' },
    { cat: 'LOGISTICS', desc: 'Insulated hot-case van diesel & maintenance', amount: 18500, date: '2026-12-26', status: 'APPROVED' },
    { cat: 'PACKAGING', desc: 'Biodegradable meal trays (5,000 units)', amount: 24000, date: '2026-12-25', status: 'SUBMITTED' },
  ];
  return (
    <div>
      <PageHeader title="Operational Expenses" description="Kitchen overheads, fuel, logistics, and packaging expenses feeding Profit & Loss." />
      <div className="space-y-3">
        {expenses.map((e) => (
          <Card key={e.desc}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-50 p-2.5 text-brand-orange"><Receipt className="h-5 w-5" /></div>
                <div><p className="text-sm font-bold">{e.desc}</p><p className="text-xs text-slate-500">{e.cat} · {e.date}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-base font-bold">{formatINR(e.amount)}</p>
                <Badge variant={e.status === 'APPROVED' ? 'success' : 'warning'}>{e.status}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
