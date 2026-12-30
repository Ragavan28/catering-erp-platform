import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { MealType } from '@catering-erp/contracts';
import {
  CheckCircle2,
  LayoutGrid,
  List,
  AlertTriangle,
  ShoppingCart,
  ChefHat,
  Users,
  Receipt,
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  PackageCheck,
  Trash2,
  Edit2,
  History,
  Truck,
  Printer,
  X,
  Wallet,
} from 'lucide-react';
import { useErp, type ClientInventoryItem } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR } from '@/lib/utils';

export function MealPlanningPage() {
  const {
    companies,
    messes,
    mealCounts,
    addMealCount,
    approveMealCount,
    rejectMealCount,
    deleteMealCount,
  } = useErp();

  const [showAdd, setShowAdd] = useState(false);
  const [messFilter, setMessFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [messId, setMessId] = useState(messes[0]?.id ?? '');
  const [companyId, setCompanyId] = useState(messes[0]?.companyId ?? companies[0]?.id ?? 'cmp-abc');
  const [mealType, setMealType] = useState<MealType>('LUNCH');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [contract, setContract] = useState(String(messes[0]?.maxDailyMeals ?? 520));
  const [planned, setPlanned] = useState(String(messes[0]?.minDailyMeals ?? 400));
  const [actual, setActual] = useState(String(messes[0]?.minDailyMeals ?? 420));

  const handleMessChange = (nextMessId: string) => {
    setMessId(nextMessId);
    const m = messes.find((x) => x.id === nextMessId);
    if (m) {
      setCompanyId(m.companyId);
      setContract(String(m.maxDailyMeals));
      setPlanned(String(Math.round((m.minDailyMeals + m.maxDailyMeals) / 2)));
      setActual(String(Math.round((m.minDailyMeals + m.maxDailyMeals) / 2)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addMealCount({
      companyId,
      messId: messId || undefined,
      mealType,
      serviceDate,
      plannedCount: Number(planned) || 0,
      actualCount: Number(actual) || 0,
      contractCount: Number(contract) || 0,
    });
    setShowAdd(false);
  };

  const visible = mealCounts.filter((mc) => {
    if (messFilter !== 'ALL' && mc.messId !== messFilter) return false;
    if (statusFilter !== 'ALL' && mc.status !== statusFilter) return false;
    return true;
  });

  return (
    <div>
      <PageHeader
        title="Meal Count & Daily Planning"
        description="Log daily headcounts per individual mess site. Overage counts trigger manager approval; approving spawns Kitchen Production Plans and checks linked recipe shortages."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/messes"><Button variant="outline" size="sm">Mess Contracts</Button></Link>
            <Button variant="success" onClick={() => setShowAdd((s) => !s)}>
              <Plus className="h-4 w-4" /> Submit Meal Count
            </Button>
          </div>
        }
      />

      {showAdd && (
        <Card className="mb-5">
          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Select value={messId} onChange={(e) => handleMessChange(e.target.value)} className="sm:col-span-2">
                {messes.map((m) => (
                  <option key={m.id} value={m.id}>{m.messCode} — {m.messName} (Max {m.maxDailyMeals})</option>
                ))}
                <option value="">General (Company-level)</option>
              </Select>
              {!messId && (
                <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
                </Select>
              )}
              <Select value={mealType} onChange={(e) => setMealType(e.target.value as MealType)}>
                {(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS'] as MealType[]).map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Input type="date" value={serviceDate} onChange={(e) => setServiceDate(e.target.value)} />
              <Input type="number" value={contract} onChange={(e) => setContract(e.target.value)} placeholder="Contract" title="Contract max baseline" />
              <Input type="number" value={planned} onChange={(e) => setPlanned(e.target.value)} placeholder="Planned" />
              <Input type="number" value={actual} onChange={(e) => setActual(e.target.value)} placeholder="Actual" />
              <div className="flex gap-2 sm:col-span-3 lg:col-span-6">
                <Button type="submit" size="sm" variant="success">Save Meal Count</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <Select value={messFilter} onChange={(e) => setMessFilter(e.target.value)} className="w-64">
          <option value="ALL">All Mess Sites</option>
          {messes.map((m) => <option key={m.id} value={m.id}>{m.messCode} — {m.messName}</option>)}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
          <option value="ALL">All Statuses</option>
          <option value="PENDING_APPROVAL">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {visible.map((mc) => {
          const cmp = companies.find((c) => c.id === mc.companyId);
          const mess = messes.find((m) => m.id === mc.messId);
          const overage = mc.actualCount > mc.contractCount;
          return (
            <Card key={mc.id} className={mc.status === 'REJECTED' ? 'border-l-4 border-l-slate-300 opacity-70' : overage && mc.status !== 'APPROVED' ? 'border-l-4 border-l-brand-orange' : 'border-l-4 border-l-brand-green'}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{mess?.messName ?? cmp?.name ?? mc.companyId}</p>
                    <p className="text-xs text-slate-500">{cmp?.code ?? ''} · {mc.serviceDate} · {mc.mealType}</p>
                  </div>
                  <Badge variant={mc.status === 'APPROVED' ? 'success' : mc.status === 'REJECTED' ? 'danger' : 'warning'}>{mc.status}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs dark:bg-slate-800/50">
                  <div><p className="text-slate-500">Contract</p><p className="font-bold">{mc.contractCount}</p></div>
                  <div><p className="text-slate-500">Planned</p><p className="font-bold">{mc.plannedCount}</p></div>
                  <div><p className="text-slate-500">Actual</p><p className={`font-bold ${overage ? 'text-brand-orange' : 'text-brand-green'}`}>{mc.actualCount}</p></div>
                </div>
                {overage && mc.status === 'PENDING_APPROVAL' && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-brand-orange">
                    <AlertTriangle className="h-3.5 w-3.5" /> Exceeds contract baseline — approval required
                  </p>
                )}
                <div className="flex items-center gap-2">
                  {mc.status === 'PENDING_APPROVAL' && (
                    <>
                      <Button size="sm" variant="success" className="flex-1" onClick={() => approveMealCount(mc.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => rejectMealCount(mc.id)}>
                        Reject
                      </Button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('Delete this meal count entry?')) deleteMealCount(mc.id);
                    }}
                    className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete meal count"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function KitchenPage() {
  const {
    productionPlans,
    wastageLogs,
    companies,
    foodItems,
    advanceProductionStatus,
    addProductionPlan,
    logWastage,
    deleteWastageLog,
  } = useErp();
  const [showWaste, setShowWaste] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [dishName, setDishName] = useState(foodItems[0]?.name ?? 'Chicken Dum Biryani');
  const [preparedQty, setPreparedQty] = useState('150');
  const [wastedQty, setWastedQty] = useState('7.5');
  const [unitCost, setUnitCost] = useState('220');
  const [reason, setReason] = useState('Shift variance');

  const [planCompanyId, setPlanCompanyId] = useState(companies[0]?.id ?? 'cmp-abc');
  const [planMealType, setPlanMealType] = useState<MealType>('LUNCH');
  const [planDate, setPlanDate] = useState(new Date().toISOString().slice(0, 10));
  const [planServings, setPlanServings] = useState('350');
  const [planDishes, setPlanDishes] = useState('South Indian Veg Meals, Chicken Dum Biryani');

  const handleLogWastage = (e: React.FormEvent) => {
    e.preventDefault();
    logWastage({
      serviceDate: new Date().toISOString().slice(0, 10),
      foodItemName: dishName,
      preparedQty: Number(preparedQty) || 100,
      wastedQty: Number(wastedQty) || 0,
      unitCostPerKg: Number(unitCost) || 150,
      reason,
    });
    setShowWaste(false);
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    addProductionPlan({
      companyId: planCompanyId,
      serviceDate: planDate,
      mealType: planMealType,
      totalServings: Number(planServings) || 100,
      dishNames: planDishes.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setShowPlan(false);
  };

  return (
    <div>
      <PageHeader
        title="Kitchen Production & Wastage"
        description="Track live batch execution from PLANNED → IN_PROGRESS → COMPLETED, create manual production batches, and monitor food wastage against the 4% alert threshold."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="success" size="sm" onClick={() => { setShowPlan((s) => !s); setShowWaste(false); }}>
              <Plus className="h-4 w-4" /> Manual Batch Plan
            </Button>
            <Button variant="warning" size="sm" onClick={() => { setShowWaste((s) => !s); setShowPlan(false); }}>
              <Plus className="h-4 w-4" /> Log Food Wastage
            </Button>
          </div>
        }
      />

      {showPlan && (
        <Card className="mb-5">
          <CardContent className="p-4">
            <form onSubmit={handleCreatePlan} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <Select value={planCompanyId} onChange={(e) => setPlanCompanyId(e.target.value)}>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
              </Select>
              <Select value={planMealType} onChange={(e) => setPlanMealType(e.target.value as MealType)}>
                {(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS'] as MealType[]).map((t) => <option key={t}>{t}</option>)}
              </Select>
              <Input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
              <Input type="number" value={planServings} onChange={(e) => setPlanServings(e.target.value)} placeholder="Servings" />
              <Input value={planDishes} onChange={(e) => setPlanDishes(e.target.value)} placeholder="Dishes (comma separated)" />
              <div className="flex gap-2 sm:col-span-5">
                <Button type="submit" size="sm" variant="success">Create Batch Plan</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowPlan(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showWaste && (
        <Card className="mb-5">
          <CardContent className="p-4">
            <form onSubmit={handleLogWastage} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <Select value={dishName} onChange={(e) => setDishName(e.target.value)}>
                {foodItems.map((f) => <option key={f.id} value={f.name}>{f.name}</option>)}
              </Select>
              <Input type="number" step="0.1" value={preparedQty} onChange={(e) => setPreparedQty(e.target.value)} placeholder="Prepared (kg)" />
              <Input type="number" step="0.1" value={wastedQty} onChange={(e) => setWastedQty(e.target.value)} placeholder="Wasted (kg)" />
              <Input type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} placeholder="Cost/kg (₹)" />
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" />
              <div className="flex gap-2 sm:col-span-5">
                <Button type="submit" size="sm" variant="warning">Save Wastage Log</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowWaste(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ChefHat className="h-4 w-4 text-brand-green" /> Live Kitchen Batch Plans ({productionPlans.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {productionPlans.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
                <div>
                  <p className="text-sm font-bold">{companies.find((c) => c.id === p.companyId)?.name ?? p.companyId} — {p.mealType}</p>
                  <p className="text-xs text-slate-500">{p.serviceDate} · {p.totalServings} servings · {p.dishNames.join(', ')}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={p.status === 'COMPLETED' ? 'success' : p.status === 'IN_PROGRESS' ? 'default' : 'warning'}>
                    {p.status}
                  </Badge>
                  {p.status !== 'COMPLETED' && (
                    <Button size="sm" variant="outline" onClick={() => advanceProductionStatus(p.id)}>
                      {p.status === 'PLANNED' ? 'Start Prep' : 'Complete'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-brand-orange" /> Food Wastage Logs ({wastageLogs.length})</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {wastageLogs.map((w) => {
              const high = w.wastagePercent > 4;
              return (
                <div key={w.id} className={`flex items-center justify-between gap-2 rounded-xl p-3.5 ${high ? 'bg-orange-50/70 dark:bg-orange-950/30' : 'bg-emerald-50/70 dark:bg-emerald-950/30'}`}>
                  <div>
                    <p className="text-sm font-semibold">{w.foodItemName}</p>
                    <p className="text-xs text-slate-500">{w.wastedQty} kg of {w.preparedQty} kg · {formatINR(w.estimatedCost)} · {w.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={high ? 'warning' : 'success'}>{w.wastagePercent}% {high ? '(Alert)' : '(OK)'}</Badge>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete wastage log for ${w.foodItemName}?`)) deleteWastageLog(w.id);
                      }}
                      className="rounded p-1 text-slate-400 hover:text-red-600"
                      title="Delete wastage log"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function InventoryPage() {
  const {
    inventory,
    stockMovements,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    adjustInventoryStock,
  } = useErp();
  const [view, setView] = useState<'CARDS' | 'TABLE' | 'MOVEMENTS'>('CARDS');
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<ClientInventoryItem | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('VEGETABLES');
  const [unit, setUnit] = useState('kg');
  const [qty, setQty] = useState('50');
  const [minQty, setMinQty] = useState('20');
  const [cost, setCost] = useState('80');
  const [expiry, setExpiry] = useState('');

  const isExpiringSoon = (expiryDate?: string) => {
    if (!expiryDate) return false;
    const diffDays = (new Date(expiryDate).getTime() - Date.now()) / 86400000;
    return diffDays <= 15;
  };

  const visible = useMemo(
    () => (expiringOnly ? inventory.filter((i) => isExpiringSoon(i.expiryDate)) : inventory),
    [inventory, expiringOnly],
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) return;
    addInventoryItem({
      sku: sku.toUpperCase(),
      name,
      category,
      unit,
      currentQuantity: Number(qty) || 0,
      minimumQuantity: Number(minQty) || 10,
      reorderQuantity: (Number(minQty) || 10) * 2,
      unitCost: Number(cost) || 0,
      expiryDate: expiry || undefined,
    });
    setName('');
    setSku('');
    setExpiry('');
    setShowAdd(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    updateInventoryItem(editing.id, {
      name: editing.name,
      category: editing.category,
      unit: editing.unit,
      minimumQuantity: editing.minimumQuantity,
      reorderQuantity: editing.reorderQuantity,
      unitCost: editing.unitCost,
      expiryDate: editing.expiryDate,
    });
    setEditing(null);
  };

  return (
    <div>
      <PageHeader
        title="Inventory & Stock Monitoring"
        description="Add/edit/delete SKUs, adjust Stock In / Stock Out live, monitor minimum reorder & expiry alerts, and review the full Stock Movement audit ledger."
        actions={
          <div className="flex flex-wrap gap-1.5">
            <Button size="sm" variant={view === 'CARDS' ? 'default' : 'outline'} onClick={() => setView('CARDS')}><LayoutGrid className="h-3.5 w-3.5" /> Cards</Button>
            <Button size="sm" variant={view === 'TABLE' ? 'default' : 'outline'} onClick={() => setView('TABLE')}><List className="h-3.5 w-3.5" /> Table</Button>
            <Button size="sm" variant={view === 'MOVEMENTS' ? 'default' : 'outline'} onClick={() => setView('MOVEMENTS')}><History className="h-3.5 w-3.5" /> Movements ({stockMovements.length})</Button>
            <Button size="sm" variant={expiringOnly ? 'warning' : 'outline'} onClick={() => setExpiringOnly((v) => !v)}>
              <AlertTriangle className="h-3.5 w-3.5" /> Expiring (&lt;15d)
            </Button>
            <Button size="sm" variant="success" onClick={() => setShowAdd((s) => !s)}><Plus className="h-4 w-4" /> Add Stock Item</Button>
          </div>
        }
      />

      {showAdd && (
        <Card className="mb-5">
          <CardContent className="p-4">
            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              <Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SKU (e.g. INV-POT-01)" required />
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Item Name" className="lg:col-span-2" required />
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {['GRAINS', 'VEGETABLES', 'MEAT_POULTRY', 'DAIRY', 'OILS', 'SPICES', 'FUEL_LPG', 'PACKAGING'].map((c) => <option key={c}>{c}</option>)}
              </Select>
              <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit (kg/L)" />
              <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" />
              <Input type="number" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Cost/Unit ₹" />
              <div className="flex flex-wrap items-center gap-2 sm:col-span-4 lg:col-span-7">
                <Input type="number" value={minQty} onChange={(e) => setMinQty(e.target.value)} placeholder="Min alert qty" className="w-36" />
                <Input type="date" value={expiry} onChange={(e) => setExpiry(e.target.value)} title="Expiry Date" className="w-44" />
                <Button type="submit" size="sm" variant="success">Save SKU</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {view === 'MOVEMENTS' ? (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-sm"><History className="h-4 w-4 text-navy" /> Stock Movement Audit Trail</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 uppercase text-slate-500">
                <tr><th className="py-2">Time</th><th>Item</th><th>Type</th><th>Delta</th><th>Balance After</th><th>Reason / Ref</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stockMovements.map((mv) => {
                  const isIn = mv.movementType === 'IN_GRN' || mv.movementType === 'ADJUSTMENT_IN';
                  return (
                    <tr key={mv.id}>
                      <td className="py-2.5 font-mono text-[11px] text-slate-500">{mv.createdAt}</td>
                      <td className="font-semibold">{mv.itemName}</td>
                      <td><Badge variant={isIn ? 'success' : 'warning'}>{mv.movementType}</Badge></td>
                      <td className={`font-bold ${isIn ? 'text-emerald-600' : 'text-red-600'}`}>{isIn ? `+${Math.abs(mv.quantity)}` : `-${Math.abs(mv.quantity)}`}</td>
                      <td className="font-semibold">{mv.balanceAfter}</td>
                      <td className="text-slate-500">{mv.reason}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      ) : view === 'CARDS' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((item) => {
            const low = item.currentQuantity < item.minimumQuantity;
            const expSoon = isExpiringSoon(item.expiryDate);
            return (
              <Card key={item.id} className="overflow-hidden">
                <div className="relative">
                  <SmartMediaImage src={item.imageUrl} alt={item.name} category={item.category} className="h-32 w-full" />
                  <div className="absolute right-2 top-2 flex gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(item)}
                      className="rounded-md bg-white/90 p-1 text-slate-700 hover:bg-white"
                      title="Edit SKU"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete SKU "${item.name}"?`)) deleteInventoryItem(item.id);
                      }}
                      className="rounded-md bg-white/90 p-1 text-red-600 hover:bg-white"
                      title="Delete SKU"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-slate-500">{item.sku} · {item.category}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge variant={low ? 'warning' : 'success'}>{low ? 'Low Stock' : 'Healthy'}</Badge>
                      {expSoon && <Badge variant="danger">Expiring</Badge>}
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs dark:bg-slate-800/50">
                    <div><p className="text-[10px] text-slate-500">Stock</p><p className="font-bold">{item.currentQuantity} {item.unit}</p></div>
                    <div><p className="text-[10px] text-slate-500">Min</p><p className="font-bold">{item.minimumQuantity} {item.unit}</p></div>
                    <div><p className="text-[10px] text-slate-500">Cost</p><p className="font-bold">₹{item.unitCost}</p></div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => adjustInventoryStock(item.id, 10, 'Manual Stock In')}>
                      <ArrowUpCircle className="h-3.5 w-3.5 text-brand-green" /> +10 {item.unit}
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => adjustInventoryStock(item.id, -10, 'Kitchen Issue')}>
                      <ArrowDownCircle className="h-3.5 w-3.5 text-brand-orange" /> -10 {item.unit}
                    </Button>
                  </div>
                  {item.expiryDate && <p className={`mt-2 text-[11px] ${expSoon ? 'font-semibold text-red-600' : 'text-slate-500'}`}>Expiry: {item.expiryDate}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto p-4">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="py-2.5">Item</th><th>Category</th><th>Stock</th><th>Min</th><th>Unit Cost</th><th>Expiry</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visible.map((i) => {
                  const low = i.currentQuantity < i.minimumQuantity;
                  return (
                    <tr key={i.id}>
                      <td className="py-3 font-medium">{i.name}</td>
                      <td>{i.category}</td>
                      <td className="font-bold">{i.currentQuantity} {i.unit}</td>
                      <td>{i.minimumQuantity} {i.unit}</td>
                      <td>₹{i.unitCost}</td>
                      <td className={isExpiringSoon(i.expiryDate) ? 'font-semibold text-red-600' : ''}>{i.expiryDate ?? '—'}</td>
                      <td><Badge variant={low ? 'warning' : 'success'}>{low ? 'Low' : 'OK'}</Badge></td>
                      <td className="text-right">
                        <div className="inline-flex gap-1">
                          <Button size="sm" variant="outline" onClick={() => adjustInventoryStock(i.id, 10, 'Manual Stock In')}>+10</Button>
                          <Button size="sm" variant="outline" onClick={() => adjustInventoryStock(i.id, -10, 'Kitchen Issue')}>-10</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditing(i)}><Edit2 className="h-3 w-3" /></Button>
                          <Button size="sm" variant="outline" onClick={() => { if (confirm(`Delete ${i.name}?`)) deleteInventoryItem(i.id); }}><Trash2 className="h-3 w-3 text-red-600" /></Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md">
            <CardContent className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold">Edit SKU: {editing.sku}</h3>
                <button onClick={() => setEditing(null)}><X className="h-4 w-4" /></button>
              </div>
              <form onSubmit={handleSaveEdit} className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><label className="text-[11px] font-semibold text-slate-500">Item Name</label><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required /></div>
                <div><label className="text-[11px] font-semibold text-slate-500">Unit</label><Input value={editing.unit} onChange={(e) => setEditing({ ...editing, unit: e.target.value })} /></div>
                <div><label className="text-[11px] font-semibold text-slate-500">Unit Cost ₹</label><Input type="number" value={editing.unitCost} onChange={(e) => setEditing({ ...editing, unitCost: Number(e.target.value) || 0 })} /></div>
                <div><label className="text-[11px] font-semibold text-slate-500">Min Alert Qty</label><Input type="number" value={editing.minimumQuantity} onChange={(e) => setEditing({ ...editing, minimumQuantity: Number(e.target.value) || 0 })} /></div>
                <div><label className="text-[11px] font-semibold text-slate-500">Expiry Date</label><Input type="date" value={editing.expiryDate ?? ''} onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value || undefined })} /></div>
                <div className="col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
                  <Button type="submit" variant="success" size="sm">Save SKU</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function PurchasePage() {
  const {
    purchaseRequests,
    inventory,
    suppliers,
    businessProfile,
    createPurchaseRequest,
    approvePR,
    rejectPR,
    receivePurchaseOrder,
    addSupplier,
    deleteSupplier,
  } = useErp();

  const [tab, setTab] = useState<'PRS' | 'SUPPLIERS'>('PRS');
  const [showAdd, setShowAdd] = useState(false);
  const [showSupAdd, setShowSupAdd] = useState(false);
  const [printPrId, setPrintPrId] = useState<string | null>(null);
  const [itemId, setItemId] = useState(inventory[0]?.id ?? '');
  const [qty, setQty] = useState('50');
  const [neededBy, setNeededBy] = useState('2026-12-30');

  const [supName, setSupName] = useState('');
  const [supCat, setSupCat] = useState('GRAINS & GROCERY');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supGst, setSupGst] = useState('');
  const [supTerms, setSupTerms] = useState('15');

  const printPr = purchaseRequests.find((p) => p.id === printPrId) ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const inv = inventory.find((i) => i.id === itemId);
    if (!inv) return;
    createPurchaseRequest({
      source: 'MANUAL',
      neededByDate: neededBy,
      items: [{ inventoryItemId: inv.id, itemName: inv.name, requestedQty: Number(qty) || 10, unit: inv.unit, estimatedUnitPrice: inv.unitCost }],
    });
    setShowAdd(false);
  };

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    addSupplier({
      code: `SUP-${supName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)}-${suppliers.length + 1}`,
      name: supName.trim(),
      category: supCat,
      contactName: supContact || 'Sales Desk',
      phone: supPhone || '+91 98400 00000',
      email: `sales@${supName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'vendor'}.in`,
      gstin: supGst || undefined,
      rating: 4.5,
      paymentTermsDays: Number(supTerms) || 15,
    });
    setSupName('');
    setSupContact('');
    setSupPhone('');
    setSupGst('');
    setShowSupAdd(false);
  };

  return (
    <div>
      <PageHeader
        title="Purchase Management, Suppliers & GRN"
        description="Raise manual or recipe-shortage PRs, approve/reject POs, print Purchase Orders, receive Goods (GRN) into Inventory, and manage Supplier Directory."
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button size="sm" variant={tab === 'PRS' ? 'default' : 'outline'} onClick={() => setTab('PRS')}>Purchase Requests ({purchaseRequests.length})</Button>
            <Button size="sm" variant={tab === 'SUPPLIERS' ? 'default' : 'outline'} onClick={() => setTab('SUPPLIERS')}><Truck className="h-3.5 w-3.5" /> Suppliers ({suppliers.length})</Button>
            <Link to="/payments"><Button size="sm" variant="outline"><Wallet className="h-3.5 w-3.5" /> Vendor Payouts</Button></Link>
            {tab === 'PRS' ? (
              <Button size="sm" variant="success" onClick={() => setShowAdd((s) => !s)}><Plus className="h-4 w-4" /> New PR</Button>
            ) : (
              <Button size="sm" variant="success" onClick={() => setShowSupAdd((s) => !s)}><Plus className="h-4 w-4" /> Add Supplier</Button>
            )}
          </div>
        }
      />

      {tab === 'PRS' ? (
        <>
          {showAdd && (
            <Card className="mb-5 print:hidden">
              <CardContent className="p-4">
                <form onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <Select value={itemId} onChange={(e) => setItemId(e.target.value)} className="sm:col-span-2">
                    {inventory.map((i) => <option key={i.id} value={i.id}>{i.name} (Stock: {i.currentQuantity} {i.unit} · ₹{i.unitCost})</option>)}
                  </Select>
                  <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" />
                  <Input type="date" value={neededBy} onChange={(e) => setNeededBy(e.target.value)} />
                  <div className="flex gap-2 sm:col-span-4">
                    <Button type="submit" size="sm" variant="success">Create Draft PR</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {printPr && (
            <Card className="mb-5 border-2 border-navy bg-white text-slate-900">
              <CardContent className="space-y-4 p-6">
                <div className="flex items-start justify-between border-b-2 border-navy pb-3">
                  <div>
                    <h2 className="text-lg font-bold text-navy">{businessProfile.businessName} — Purchase Order</h2>
                    <p className="text-xs text-slate-500">{businessProfile.address} · GSTIN: {businessProfile.gstin}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold">{printPr.requestNumber}</span>
                    <Button size="sm" className="print:hidden" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print PO</Button>
                    <Button size="sm" variant="outline" className="print:hidden" onClick={() => setPrintPrId(null)}><X className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
                <p className="text-xs"><strong>Items:</strong> {printPr.itemSummary} · <strong>Needed By:</strong> {printPr.neededByDate}</p>
                <p className="text-sm font-bold">Total Estimated Value: {formatINR(printPr.totalEstimatedAmount)}</p>
              </CardContent>
            </Card>
          )}

          <div className="space-y-3 print:hidden">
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
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Estimated</p>
                      <p className="text-base font-bold">{formatINR(pr.totalEstimatedAmount)}</p>
                    </div>
                    <Badge variant={pr.status === 'RECEIVED' ? 'success' : pr.status === 'APPROVED' ? 'default' : pr.status === 'REJECTED' ? 'danger' : 'warning'}>{pr.status}</Badge>
                    <Button size="sm" variant="outline" onClick={() => setPrintPrId(pr.id)}><Printer className="h-3.5 w-3.5" /> PO</Button>
                    {(pr.status === 'DRAFT' || pr.status === 'PENDING_APPROVAL') && (
                      <>
                        <Button size="sm" variant="success" onClick={() => approvePR(pr.id)}>Approve PR</Button>
                        <Button size="sm" variant="outline" onClick={() => rejectPR(pr.id)}>Reject</Button>
                      </>
                    )}
                    {pr.status === 'APPROVED' && (
                      <Button size="sm" onClick={() => receivePurchaseOrder(pr.id)}>
                        <PackageCheck className="h-3.5 w-3.5" /> Receive Goods (GRN)
                      </Button>
                    )}
                    {pr.status === 'RECEIVED' && (
                      <Link to="/payments">
                        <Button size="sm" variant="outline"><Wallet className="h-3.5 w-3.5 text-emerald-600" /> Pay Vendor</Button>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          {showSupAdd && (
            <Card>
              <CardContent className="p-4">
                <form onSubmit={handleAddSupplier} className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Input value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Supplier Name *" required />
                  <Input value={supCat} onChange={(e) => setSupCat(e.target.value)} placeholder="Category" />
                  <Input value={supContact} onChange={(e) => setSupContact(e.target.value)} placeholder="Contact Person" />
                  <Input value={supPhone} onChange={(e) => setSupPhone(e.target.value)} placeholder="Phone" />
                  <Input value={supGst} onChange={(e) => setSupGst(e.target.value)} placeholder="GSTIN" />
                  <Input type="number" value={supTerms} onChange={(e) => setSupTerms(e.target.value)} placeholder="Terms (Days)" />
                  <div className="flex gap-2 sm:col-span-3 lg:col-span-6">
                    <Button type="submit" size="sm" variant="success">Save Supplier</Button>
                    <Button type="button" size="sm" variant="outline" onClick={() => setShowSupAdd(false)}>Cancel</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suppliers.map((sup) => (
              <Card key={sup.id}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-bold">{sup.name}</p>
                      <p className="text-[11px] text-slate-500">{sup.code} · {sup.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { if (confirm(`Delete supplier ${sup.name}?`)) deleteSupplier(sup.id); }}
                      className="rounded p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{sup.contactName} · {sup.phone}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>GSTIN: {sup.gstin ?? '—'}</span>
                    <Badge variant="neutral">Net {sup.paymentTermsDays}d</Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function EmployeesPage() {
  const { employees, addEmployee } = useErp();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [fullName, setFullName] = useState('');
  const [designation, setDesignation] = useState('Commis Chef');
  const [department, setDepartment] = useState('KITCHEN');
  const [salary, setSalary] = useState('28000');
  const [phone, setPhone] = useState('');
  const [shift, setShift] = useState<'MORNING' | 'AFTERNOON' | 'NIGHT' | 'GENERAL'>('MORNING');
  const [bankName, setBankName] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    addEmployee({
      employeeCode: `EMP-${String(employees.length + 1).padStart(3, '0')}`,
      fullName,
      designation,
      department,
      phone: phone || undefined,
      shift,
      employmentType: 'FULL_TIME',
      monthlySalary: Number(salary) || 25000,
      basicPct: 50,
      hraPct: 20,
      conveyanceFixed: Number(salary) > 21000 ? 1600 : 1000,
      pfApplicable: true,
      esiApplicable: Number(salary) <= 21000,
      bankName: bankName || undefined,
      bankAccountNumber: bankAcc || undefined,
      bankIfsc: bankIfsc || undefined,
      joinedAt: new Date().toISOString().slice(0, 10),
      attendanceRatePct: 100,
      status: 'ACTIVE',
    });
    setFullName('');
    setPhone('');
    setBankName('');
    setBankAcc('');
    setBankIfsc('');
    setShowAdd(false);
  };

  const visible = employees.filter((e) => {
    if (deptFilter !== 'ALL' && e.department !== deptFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return e.fullName.toLowerCase().includes(q) || e.employeeCode.toLowerCase().includes(q) || e.designation.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div>
      <PageHeader
        title="Employee Directory & Workforce Hub"
        description="Manage kitchen, culinary, operations, and corporate staff synced with Onboarding, Attendance & Leave, and Payroll."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/onboarding"><Button size="sm" variant="outline">Onboarding Hub</Button></Link>
            <Link to="/attendance"><Button size="sm" variant="outline">Attendance & Leave</Button></Link>
            <Link to="/payroll"><Button size="sm" variant="outline">Run Payroll</Button></Link>
            <Button size="sm" variant="success" onClick={() => setShowAdd((s) => !s)}><Plus className="h-4 w-4" /> Direct Add</Button>
          </div>
        }
      />

      {showAdd && (
        <Card className="mb-5">
          <CardContent className="p-4">
            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name *" required />
              <Input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation *" required />
              <Select value={department} onChange={(e) => setDepartment(e.target.value)}>
                {['KITCHEN', 'CULINARY', 'OPERATIONS', 'SUPPLY_CHAIN', 'FINANCE', 'HR_ADMIN', 'SALES_CRM'].map((d) => <option key={d}>{d}</option>)}
              </Select>
              <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} placeholder="Monthly Salary ₹" required />
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile Number" />
              <Select value={shift} onChange={(e) => setShift(e.target.value as 'MORNING' | 'AFTERNOON' | 'NIGHT' | 'GENERAL')}>
                {['MORNING', 'AFTERNOON', 'NIGHT', 'GENERAL'].map((s) => <option key={s}>{s}</option>)}
              </Select>
              <Input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank Name" />
              <Input value={bankAcc} onChange={(e) => setBankAcc(e.target.value)} placeholder="Account Number" />
              <Input value={bankIfsc} onChange={(e) => setBankIfsc(e.target.value)} placeholder="IFSC Code" />
              <div className="flex gap-2 lg:col-span-3">
                <Button type="submit" size="sm" variant="success">Save Staff Member</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, code, designation..." className="max-w-xs" />
        <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-48">
          <option value="ALL">All Departments</option>
          {['KITCHEN', 'CULINARY', 'OPERATIONS', 'SUPPLY_CHAIN', 'FINANCE', 'HR_ADMIN', 'SALES_CRM'].map((d) => <option key={d}>{d}</option>)}
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((s) => (
          <Card key={s.id} className={s.status === 'EXITED' ? 'opacity-65' : ''}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-white"><Users className="h-5 w-5" /></div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{s.fullName}</p>
                    <p className="truncate text-xs text-slate-500">{s.designation}</p>
                  </div>
                </div>
                <Badge variant={s.status === 'ACTIVE' ? 'success' : s.status === 'EXITED' ? 'neutral' : 'warning'}>{s.status}</Badge>
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-slate-500">
                <p>{s.employeeCode} · {s.shift ?? 'MORNING'} Shift · {s.locationLabel ?? 'Main Kitchen'}</p>
                <p>{s.phone ?? '—'} · Bank: {s.bankName ?? 'Pending'}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <Badge>{s.department}</Badge>
                <span className="font-semibold text-brand-green">Att: {s.attendanceRatePct}%</span>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-slate-500">Salary: <strong className="text-slate-900 dark:text-white">{formatINR(s.monthlySalary)}</strong></span>
                <span className="text-[10px] text-slate-400">{s.pfApplicable !== false ? 'PF' : ''}{s.esiApplicable ? ' · ESI' : ''}</span>
              </div>
              <div className="mt-3 flex gap-2 border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                <Link to="/attendance" className="font-semibold text-navy hover:underline dark:text-sky-300">Attendance →</Link>
                <Link to="/payroll" className="ml-auto font-semibold text-brand-green hover:underline">Payslip / Payroll →</Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ExpensesPage() {
  const { expenses, messes, eventBookings, addExpense, approveExpense, deleteExpense } = useErp();
  const [showAdd, setShowAdd] = useState(false);
  const [catFilter, setCatFilter] = useState('ALL');
  const [category, setCategory] = useState('FUEL_LPG');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('5000');

  const visible = expenses.filter((e) => {
    if (catFilter !== 'ALL' && e.category !== catFilter) return false;
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    addExpense({ category, description, amount: Number(amount) || 0, expenseDate: new Date().toISOString().slice(0, 10) });
    setDescription('');
    setShowAdd(false);
  };

  return (
    <div>
      <PageHeader
        title="Operational Expenses"
        description="Log kitchen overheads, fuel, logistics, salaries, agency payouts, and breakage penalties feeding Profit & Loss."
        actions={<Button variant="success" onClick={() => setShowAdd((s) => !s)}><Plus className="h-4 w-4" /> Log Expense</Button>}
      />
      {showAdd && (
        <Card className="mb-5">
          <CardContent className="p-4">
            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {['FUEL_LPG', 'LOGISTICS', 'PACKAGING', 'MAINTENANCE', 'UTILITIES', 'EVENT_AGENCY', 'EQUIPMENT_BREAKAGE', 'SALARIES', 'OTHER'].map((c) => <option key={c}>{c}</option>)}
              </Select>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Expense description" className="sm:col-span-2" required />
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount ₹" />
              <div className="flex gap-2 sm:col-span-4">
                <Button type="submit" size="sm" variant="success">Submit Expense</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-56">
          <option value="ALL">All Categories</option>
          {['FUEL_LPG', 'LOGISTICS', 'PACKAGING', 'MAINTENANCE', 'UTILITIES', 'EVENT_AGENCY', 'EQUIPMENT_BREAKAGE', 'SALARIES', 'OTHER'].map((c) => <option key={c}>{c}</option>)}
        </Select>
        <p className="text-xs text-slate-500">
          Filtered Total: <strong className="text-slate-900 dark:text-white">{formatINR(visible.reduce((s, e) => s + e.amount, 0))}</strong>
          {messes.length > 0 ? ` · ${messes.length} mess site(s)` : ''}
          {eventBookings.length > 0 ? ` · ${eventBookings.length} event(s)` : ''}
        </p>
      </div>
      <div className="space-y-3">
        {visible.map((e) => (
          <Card key={e.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-orange-50 p-2.5 text-brand-orange"><Receipt className="h-5 w-5" /></div>
                <div><p className="text-sm font-bold">{e.description}</p><p className="text-xs text-slate-500">{e.category} · {e.expenseDate}</p></div>
              </div>
              <div className="flex items-center gap-2.5">
                <p className="text-base font-bold">{formatINR(e.amount)}</p>
                <Badge variant={e.status === 'APPROVED' ? 'success' : 'warning'}>{e.status}</Badge>
                {e.status !== 'APPROVED' && (
                  <Button size="sm" variant="success" onClick={() => approveExpense(e.id)}>Approve</Button>
                )}
                <button
                  type="button"
                  onClick={() => { if (confirm(`Delete expense "${e.description}"?`)) deleteExpense(e.id); }}
                  className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Delete expense"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
