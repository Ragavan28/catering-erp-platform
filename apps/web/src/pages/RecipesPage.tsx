import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  Plus,
  Search,
  Edit3,
  Copy,
  Trash2,
  Printer,
  Clock,
  Flame,
  AlertTriangle,
  CheckCircle2,
  ShoppingCart,
  Utensils,
  TrendingUp,
  BookOpen,
  X,
  Building2,
  ChefHat,
  Sparkles,
} from 'lucide-react';
import { useErp, type ClientRecipe, type ClientRecipeIngredient } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';
import { formatINR } from '@/lib/utils';

const STATIONS = ['HOT_KITCHEN', 'TIFFIN', 'BIRYANI_DUM', 'GRAVY', 'BREAD_GRILL', 'COLD_PANTRY', 'BAKERY'];
const ALLERGEN_OPTIONS = ['Dairy', 'Gluten', 'Tree Nuts', 'Peanuts', 'Soy', 'Shellfish', 'Egg'];
const PRESET_SERVINGS = [50, 100, 250, 500, 1000];
const CHART_COLORS = ['#0F2547', '#16A34A', '#EA580C', '#0284C7', '#7C3AED', '#CA8A04', '#DC2626'];

interface RecipeDraft {
  id?: string;
  foodItemId: string;
  name: string;
  status: 'DRAFT' | 'PUBLISHED';
  yieldServings: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  kitchenStation: string;
  targetFoodCostPct: number;
  allergens: string[];
  chefNotes: string;
  instructions: string[];
  items: ClientRecipeIngredient[];
}

export function RecipesPage() {
  const [searchParams] = useSearchParams();
  const requestedFoodId = searchParams.get('foodId');

  const {
    recipes,
    foodItems,
    inventory,
    menus,
    companies,
    addRecipe,
    updateRecipe,
    deleteRecipe,
    duplicateRecipe,
    createPurchaseRequest,
  } = useErp();

  const initialSelected = useMemo(() => {
    if (requestedFoodId) {
      const match = recipes.find((r) => r.foodItemId === requestedFoodId);
      if (match) return match.id;
    }
    return recipes[0]?.id ?? '';
  }, [requestedFoodId, recipes]);

  const [selectedId, setSelectedId] = useState<string>(initialSelected);
  const [search, setSearch] = useState('');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [tab, setTab] = useState<'BOM' | 'COSTING' | 'SOP' | 'USAGE'>('BOM');
  const [servings, setServings] = useState<number>(500);
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [prFeedback, setPrFeedback] = useState<string | null>(null);

  const computeRecipeMetrics = (recipe: ClientRecipe, targetServings = recipe.yieldServings) => {
    const factor = targetServings / Math.max(1, recipe.yieldServings);
    const lines = recipe.items.map((item) => {
      const inv = inventory.find((i) => i.id === item.inventoryItemId);
      const baseQty = Math.round(item.quantityPerYield * factor * 100) / 100;
      const requiredQty = Math.round(baseQty * (1 + item.wastageBufferPercent / 100) * 100) / 100;
      const availableQty = inv?.currentQuantity ?? 0;
      const shortageQty = Math.max(0, Math.round((requiredQty - availableQty) * 100) / 100);
      const unitCost = inv?.unitCost ?? 0;
      const lineCost = Math.round(requiredQty * unitCost * 100) / 100;
      const wastageCost = Math.round((requiredQty - baseQty) * unitCost * 100) / 100;
      return {
        ...item,
        itemName: inv?.name ?? item.inventoryItemId,
        baseQty,
        requiredQty,
        availableQty,
        shortageQty,
        unitCost,
        lineCost,
        wastageCost,
      };
    });
    const totalBatchCost = Math.round(lines.reduce((s, l) => s + l.lineCost, 0) * 100) / 100;
    const totalWastageCost = Math.round(lines.reduce((s, l) => s + l.wastageCost, 0) * 100) / 100;
    const costPerPlate = Math.round((totalBatchCost / Math.max(1, targetServings)) * 100) / 100;
    const food = foodItems.find((f) => f.id === recipe.foodItemId);
    const sellingPrice = food?.basePrice ?? 0;
    const foodCostPct = sellingPrice > 0 ? Math.round((costPerPlate / sellingPrice) * 1000) / 10 : 0;
    const grossProfit = Math.round((sellingPrice - costPerPlate) * 100) / 100;
    return { lines, totalBatchCost, totalWastageCost, costPerPlate, sellingPrice, foodCostPct, grossProfit, food };
  };

  const filteredRecipes = recipes.filter((r) => {
    const food = foodItems.find((f) => f.id === r.foodItemId);
    if (dietFilter !== 'ALL' && food?.dietaryType !== dietFilter) return false;
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return r.name.toLowerCase().includes(q) || (food?.name.toLowerCase().includes(q) ?? false) || r.kitchenStation.toLowerCase().includes(q);
    }
    return true;
  });

  const activeRecipe = recipes.find((r) => r.id === selectedId) ?? filteredRecipes[0] ?? null;
  const activeMetrics = activeRecipe ? computeRecipeMetrics(activeRecipe, servings) : null;
  const missingRecipeFoods = foodItems.filter((f) => !recipes.some((r) => r.foodItemId === f.id));

  const avgFoodCostPct = useMemo(() => {
    if (recipes.length === 0) return 0;
    const total = recipes.reduce((s, r) => s + computeRecipeMetrics(r, r.yieldServings).foodCostPct, 0);
    return Math.round((total / recipes.length) * 10) / 10;
  }, [recipes, foodItems, inventory]);

  const openCreateModal = (preselectFoodId?: string) => {
    const chosenFoodId = preselectFoodId ?? missingRecipeFoods[0]?.id ?? foodItems[0]?.id ?? '';
    const food = foodItems.find((f) => f.id === chosenFoodId);
    setDraft({
      foodItemId: chosenFoodId,
      name: food ? `${food.name} (Standard Bulk)` : '',
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 25,
      cookTimeMinutes: 35,
      kitchenStation: 'TIFFIN',
      targetFoodCostPct: 32,
      allergens: [],
      chefNotes: '',
      instructions: ['Prep and weigh all raw ingredients per batch sheet.', 'Cook following temperature & hygiene SOP.', 'Portion and transfer to insulated hot boxes.'],
      items: inventory[0] ? [{ inventoryItemId: inventory[0].id, quantityPerYield: 8, unit: inventory[0].unit, wastageBufferPercent: 5 }] : [],
    });
    setEditorOpen(true);
  };

  const openEditModal = (recipe: ClientRecipe) => {
    setDraft({
      id: recipe.id,
      foodItemId: recipe.foodItemId,
      name: recipe.name,
      status: recipe.status,
      yieldServings: recipe.yieldServings,
      prepTimeMinutes: recipe.prepTimeMinutes,
      cookTimeMinutes: recipe.cookTimeMinutes,
      kitchenStation: recipe.kitchenStation,
      targetFoodCostPct: recipe.targetFoodCostPct,
      allergens: [...recipe.allergens],
      chefNotes: recipe.chefNotes,
      instructions: recipe.instructions.length ? [...recipe.instructions] : [''],
      items: recipe.items.map((i) => ({ ...i })),
    });
    setEditorOpen(true);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !draft.name.trim() || draft.items.length === 0) return;
    const cleanInstructions = draft.instructions.map((s) => s.trim()).filter(Boolean);
    const payload = {
      foodItemId: draft.foodItemId,
      name: draft.name.trim(),
      status: draft.status,
      yieldServings: Math.max(1, Number(draft.yieldServings) || 100),
      prepTimeMinutes: Math.max(0, Number(draft.prepTimeMinutes) || 0),
      cookTimeMinutes: Math.max(0, Number(draft.cookTimeMinutes) || 0),
      kitchenStation: draft.kitchenStation,
      targetFoodCostPct: Math.max(5, Math.min(90, Number(draft.targetFoodCostPct) || 35)),
      allergens: draft.allergens,
      chefNotes: draft.chefNotes.trim(),
      instructions: cleanInstructions,
      items: draft.items.map((it) => ({ ...it, quantityPerYield: Math.max(0.01, Number(it.quantityPerYield) || 0.1), wastageBufferPercent: Math.max(0, Math.min(50, Number(it.wastageBufferPercent) || 0)) })),
    };

    if (draft.id) {
      updateRecipe(draft.id, payload);
      setSelectedId(draft.id);
    } else {
      const created = addRecipe(payload);
      setSelectedId(created.id);
    }
    setEditorOpen(false);
    setDraft(null);
  };

  const handleCreateShortagePR = () => {
    if (!activeMetrics || !activeRecipe) return;
    const shortages = activeMetrics.lines.filter((l) => l.shortageQty > 0);
    if (shortages.length === 0) return;
    const pr = createPurchaseRequest({
      source: 'EVENT_SHORTAGE',
      neededByDate: new Date().toISOString().slice(0, 10),
      items: shortages.map((s) => ({
        inventoryItemId: s.inventoryItemId,
        itemName: s.itemName,
        requestedQty: s.shortageQty,
        unit: s.unit,
        estimatedUnitPrice: s.unitCost,
      })),
    });
    setPrFeedback(`Created ${pr.requestNumber} with ${shortages.length} shortage items (${formatINR(pr.totalEstimatedAmount)}). Review in Purchase.`);
    setTimeout(() => setPrFeedback(null), 6000);
  };

  const draftCostPreview = useMemo(() => {
    if (!draft) return null;
    const total = draft.items.reduce((sum, it) => {
      const inv = inventory.find((x) => x.id === it.inventoryItemId);
      const effQty = (Number(it.quantityPerYield) || 0) * (1 + (Number(it.wastageBufferPercent) || 0) / 100);
      return sum + effQty * (inv?.unitCost ?? 0);
    }, 0);
    const perPlate = total / Math.max(1, Number(draft.yieldServings) || 1);
    const sell = foodItems.find((f) => f.id === draft.foodItemId)?.basePrice ?? 0;
    const pct = sell > 0 ? Math.round((perPlate / sell) * 1000) / 10 : 0;
    return { total: Math.round(total), perPlate: Math.round(perPlate * 100) / 100, sell, pct };
  }, [draft, inventory, foodItems]);

  const whereUsed = activeRecipe
    ? menus
        .filter((m) => m.foodItemIds.includes(activeRecipe.foodItemId))
        .map((m) => ({ ...m, companyName: companies.find((c) => c.id === m.companyId)?.name ?? m.companyId }))
    : [];

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader
          title="Recipe & Costing Studio"
          description="Manage culinary BOMs, plate costing, wastage buffers, live inventory shortages, kitchen SOPs, and printable batch sheets."
          actions={
            <>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print Batch Sheet
              </Button>
              <Button variant="success" onClick={() => openCreateModal()}>
                <Plus className="h-4 w-4" /> New Recipe
              </Button>
            </>
          }
        />

        {/* KPI Ribbon */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="border-l-4 border-l-navy">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Total Recipes</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{recipes.length}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{recipes.filter((r) => r.status === 'PUBLISHED').length} published · {recipes.filter((r) => r.status === 'DRAFT').length} draft</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-brand-green">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Menu Dish Coverage</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
                {foodItems.length - missingRecipeFoods.length} / {foodItems.length}
              </p>
              <p className="mt-0.5 text-[11px] text-brand-green font-medium">
                {Math.round(((foodItems.length - missingRecipeFoods.length) / Math.max(1, foodItems.length)) * 100)}% costed dishes
              </p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-sky-600">
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Avg Food Cost %</p>
              <p className={`mt-1 text-2xl font-bold ${avgFoodCostPct <= 35 ? 'text-brand-green' : avgFoodCostPct <= 45 ? 'text-brand-orange' : 'text-red-600'}`}>
                {avgFoodCostPct}%
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">Target industry benchmark: 28–35%</p>
            </CardContent>
          </Card>
          <Card className={`border-l-4 ${missingRecipeFoods.length > 0 ? 'border-l-brand-orange bg-orange-50/40 dark:bg-orange-950/20' : 'border-l-brand-green'}`}>
            <CardContent className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Missing Recipes</p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{missingRecipeFoods.length}</p>
                {missingRecipeFoods[0] && (
                  <Button size="sm" variant="warning" onClick={() => openCreateModal(missingRecipeFoods[0].id)}>
                    + Add {missingRecipeFoods[0].code}
                  </Button>
                )}
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">
                {missingRecipeFoods.length > 0 ? missingRecipeFoods.map((f) => f.name).join(', ') : 'All dishes have BOMs!'}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {prFeedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 print:hidden">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {prFeedback}</span>
          <button onClick={() => setPrFeedback(null)}><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Split Master-Detail Culinary Workbench */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Catalog Rail */}
        <div className="space-y-3 lg:col-span-4 print:hidden">
          <Card>
            <CardContent className="space-y-3 p-3.5">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search recipes, dishes, stations..." className="pl-9" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'VEG', 'NON_VEG'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setDietFilter(f)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${dietFilter === f ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}
                  >
                    {f.replace('_', '-')}
                  </button>
                ))}
                {(['ALL', 'PUBLISHED', 'DRAFT'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setStatusFilter(s)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${statusFilter === s ? 'bg-brand-green text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1 custom-scrollbar">
            {filteredRecipes.map((r) => {
              const m = computeRecipeMetrics(r, r.yieldServings);
              const isSelected = activeRecipe?.id === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                    isSelected
                      ? 'border-navy bg-navy-50/70 shadow-sm ring-1 ring-navy/20 dark:border-sky-500 dark:bg-navy-800/50'
                      : 'border-slate-200/80 bg-white hover:border-navy-600/40 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <SmartMediaImage
                    src={m.food?.primaryImageUrl}
                    alt={m.food?.imageAltText ?? r.name}
                    category={m.food?.category ?? 'TIFFIN'}
                    className="h-16 w-20 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{r.name}</p>
                      <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${m.food?.dietaryType === 'NON_VEG' ? 'bg-red-500' : 'bg-brand-green'}`} />
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {r.items.length} items · Yield {r.yieldServings} · v{r.version}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-navy dark:text-sky-300">₹{m.costPerPlate.toFixed(2)}/plate</span>
                      <Badge variant={m.foodCostPct <= r.targetFoodCostPct ? 'success' : m.foodCostPct <= r.targetFoodCostPct + 8 ? 'warning' : 'danger'}>
                        FC {m.foodCostPct}%
                      </Badge>
                    </div>
                  </div>
                </button>
              );
            })}

            {missingRecipeFoods.length > 0 && (
              <Card className="border-dashed border-orange-300 bg-orange-50/50 dark:border-orange-800 dark:bg-orange-950/20">
                <CardContent className="p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-brand-orange">
                    <AlertTriangle className="h-3.5 w-3.5" /> Dishes Without Recipe ({missingRecipeFoods.length})
                  </p>
                  <div className="mt-2 space-y-2">
                    {missingRecipeFoods.map((f) => (
                      <div key={f.id} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-2 shadow-sm dark:bg-slate-900">
                        <span className="text-xs font-semibold text-slate-800 dark:text-white">{f.name}</span>
                        <Button size="sm" variant="warning" onClick={() => openCreateModal(f.id)}>+ Create</Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Right Active Recipe Workbench */}
        <div className="space-y-4 lg:col-span-8">
          {!activeRecipe || !activeMetrics ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                <ChefHat className="h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">No recipe selected</p>
                <Button className="mt-4" variant="success" onClick={() => openCreateModal()}>
                  <Plus className="h-4 w-4" /> Create Your First Recipe
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Hero Card */}
              <Card className="overflow-hidden">
                <div className="relative h-44 sm:h-52">
                  <SmartMediaImage
                    src={activeMetrics.food?.primaryImageUrl}
                    alt={activeMetrics.food?.imageAltText ?? activeRecipe.name}
                    category={activeMetrics.food?.category ?? 'TIFFIN'}
                    className="h-full w-full"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/45 to-transparent" />
                  <div className="absolute right-4 top-4 flex flex-wrap gap-1.5 print:hidden">
                    <Button size="sm" variant="outline" className="bg-white/95 text-slate-900" onClick={() => openEditModal(activeRecipe)}>
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="bg-white/95 text-slate-900"
                      onClick={() => {
                        const copy = duplicateRecipe(activeRecipe.id);
                        if (copy) setSelectedId(copy.id);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" /> Clone
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        if (confirm(`Delete recipe "${activeRecipe.name}"?`)) {
                          deleteRecipe(activeRecipe.id);
                          setSelectedId(recipes.find((x) => x.id !== activeRecipe.id)?.id ?? '');
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <div className="absolute bottom-4 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge variant={activeMetrics.food?.dietaryType === 'NON_VEG' ? 'danger' : 'success'}>
                          {activeMetrics.food?.dietaryType ?? 'VEG'}
                        </Badge>
                        <Badge variant="default" className="bg-white/20 text-white backdrop-blur-sm">
                          v{activeRecipe.version} · {activeRecipe.status}
                        </Badge>
                        <Badge variant="default" className="bg-white/20 text-white backdrop-blur-sm">
                          <Flame className="h-3 w-3" /> {activeRecipe.kitchenStation}
                        </Badge>
                      </div>
                      <h2 className="text-xl font-bold text-white sm:text-2xl">{activeRecipe.name}</h2>
                      <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-sky-100">
                        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> Prep {activeRecipe.prepTimeMinutes}m · Cook {activeRecipe.cookTimeMinutes}m</span>
                        <span className="flex items-center gap-1"><Utensils className="h-3.5 w-3.5" /> Base Yield: {activeRecipe.yieldServings} servings</span>
                        <span>Linked Dish: <strong>{activeMetrics.food?.name ?? '—'}</strong></span>
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/15 px-3.5 py-2 text-right text-white backdrop-blur-md">
                      <p className="text-[10px] uppercase tracking-wide text-sky-100">Food Cost / Plate</p>
                      <p className="text-lg font-bold">₹{activeMetrics.costPerPlate.toFixed(2)}</p>
                    </div>
                  </div>
                </div>

                {/* Workbench Tabs */}
                <div className="flex flex-wrap gap-1 border-t border-slate-100 bg-slate-50/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-800/40 print:hidden">
                  {[
                    { id: 'BOM' as const, label: 'Ingredients & Scaling (BOM)', icon: BookOpen },
                    { id: 'COSTING' as const, label: 'Costing & Margin', icon: TrendingUp },
                    { id: 'SOP' as const, label: 'Method & Kitchen SOP', icon: ChefHat },
                    { id: 'USAGE' as const, label: `Where Used (${whereUsed.length})`, icon: Building2 },
                  ].map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setTab(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          tab === t.id
                            ? 'bg-white text-navy shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:text-sky-300 dark:ring-slate-700'
                            : 'text-slate-600 hover:bg-white/60 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" /> {t.label}
                      </button>
                    );
                  })}
                </div>
              </Card>

              {/* TAB 1: BOM & SCALING */}
              {tab === 'BOM' && (
                <Card>
                  <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">Scaled Ingredient Sheet (Live Stock Check)</CardTitle>
                      <p className="text-xs text-slate-500">Adjust serving count to auto-scale ingredients, wastage buffers, batch cost & inventory shortages.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                      {PRESET_SERVINGS.map((p) => (
                        <button
                          key={p}
                          onClick={() => setServings(p)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${servings === p ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
                        >
                          {p}
                        </button>
                      ))}
                      <Input
                        type="number"
                        min={1}
                        value={servings}
                        onChange={(e) => setServings(Math.max(1, Number(e.target.value) || 100))}
                        className="w-24"
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500 dark:border-slate-800">
                          <tr>
                            <th className="py-2.5">Ingredient</th>
                            <th>Base ({activeRecipe.yieldServings})</th>
                            <th>Buffer</th>
                            <th>Required ({servings})</th>
                            <th>In Stock</th>
                            <th>Status</th>
                            <th className="text-right">Line Cost</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {activeMetrics.lines.map((line) => (
                            <tr key={line.inventoryItemId}>
                              <td className="py-3 font-semibold text-slate-900 dark:text-white">{line.itemName}</td>
                              <td className="text-slate-600 dark:text-slate-300">{line.quantityPerYield} {line.unit}</td>
                              <td><Badge variant="neutral">+{line.wastageBufferPercent}%</Badge></td>
                              <td className="font-bold text-navy dark:text-sky-300">{line.requiredQty} {line.unit}</td>
                              <td className="text-slate-600 dark:text-slate-300">{line.availableQty} {line.unit}</td>
                              <td>
                                {line.shortageQty > 0 ? (
                                  <Badge variant="warning">Short {line.shortageQty} {line.unit}</Badge>
                                ) : (
                                  <Badge variant="success">Ready</Badge>
                                )}
                              </td>
                              <td className="text-right font-semibold">{formatINR(line.lineCost)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="border-t-2 border-slate-200 dark:border-slate-700">
                          <tr>
                            <td colSpan={6} className="py-3 text-right text-xs font-semibold uppercase text-slate-500">
                              Total Batch Ingredient Cost ({servings} servings · Incl. ₹{activeMetrics.totalWastageCost.toFixed(0)} buffer)
                            </td>
                            <td className="py-3 text-right text-base font-bold text-navy dark:text-sky-300">
                              {formatINR(activeMetrics.totalBatchCost)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {activeMetrics.lines.some((l) => l.shortageQty > 0) && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50/70 p-3.5 dark:border-orange-900 dark:bg-orange-950/30 print:hidden">
                        <div className="flex items-center gap-2 text-xs font-medium text-orange-900 dark:text-orange-200">
                          <AlertTriangle className="h-4 w-4 text-brand-orange" />
                          <span>
                            {activeMetrics.lines.filter((l) => l.shortageQty > 0).length} ingredients are short for a {servings}-serving batch.
                          </span>
                        </div>
                        <Button size="sm" variant="warning" onClick={handleCreateShortagePR}>
                          <ShoppingCart className="h-3.5 w-3.5" /> Create Draft PR for Shortages
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* TAB 2: COSTING & MARGIN */}
              {tab === 'COSTING' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Cost / Plate</p><p className="mt-1 text-xl font-bold text-navy dark:text-sky-300">₹{activeMetrics.costPerPlate.toFixed(2)}</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Selling Price</p><p className="mt-1 text-xl font-bold">₹{activeMetrics.sellingPrice.toFixed(2)}</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Gross Profit / Plate</p><p className={`mt-1 text-xl font-bold ${activeMetrics.grossProfit >= 0 ? 'text-brand-green' : 'text-red-600'}`}>₹{activeMetrics.grossProfit.toFixed(2)}</p></CardContent></Card>
                    <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Food Cost % (Target {activeRecipe.targetFoodCostPct}%)</p><p className={`mt-1 text-xl font-bold ${activeMetrics.foodCostPct <= activeRecipe.targetFoodCostPct ? 'text-brand-green' : 'text-brand-orange'}`}>{activeMetrics.foodCostPct}%</p></CardContent></Card>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                    <Card className="md:col-span-7">
                      <CardHeader><CardTitle className="text-sm">Ingredient Cost Breakdown ({servings} serv)</CardTitle></CardHeader>
                      <CardContent className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={activeMetrics.lines.map((l) => ({ name: l.itemName.split(' ')[0], cost: Math.round(l.lineCost) }))}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                            <YAxis tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Bar dataKey="cost" radius={[6, 6, 0, 0]}>
                              {activeMetrics.lines.map((_entry, idx) => (
                                <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                    <Card className="md:col-span-5">
                      <CardHeader><CardTitle className="flex items-center gap-1.5 text-sm"><Sparkles className="h-4 w-4 text-violet-600" /> Suggested Pricing Matrix</CardTitle></CardHeader>
                      <CardContent className="space-y-2.5">
                        {[30, 35, 40].map((targetPct) => {
                          const suggested = Math.ceil(activeMetrics.costPerPlate / (targetPct / 100));
                          return (
                            <div key={targetPct} className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 dark:border-slate-700">
                              <div>
                                <p className="text-xs font-semibold">At {targetPct}% Food Cost</p>
                                <p className="text-[11px] text-slate-500">Gross Margin: {100 - targetPct}%</p>
                              </div>
                              <p className="text-base font-bold text-navy dark:text-sky-300">₹{suggested}</p>
                            </div>
                          );
                        })}
                        <p className="pt-1 text-[11px] text-slate-500">
                          Current price ₹{activeMetrics.sellingPrice} yields a{' '}
                          <strong>{Math.max(0, 100 - activeMetrics.foodCostPct).toFixed(1)}%</strong> gross margin before kitchen labor & LPG.
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {/* TAB 3: METHOD & KITCHEN SOP */}
              {tab === 'SOP' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Standard Operating Procedure (Kitchen Execution)</CardTitle>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="default">Station: {activeRecipe.kitchenStation}</Badge>
                      <Badge variant="neutral">Prep: {activeRecipe.prepTimeMinutes} mins</Badge>
                      <Badge variant="neutral">Cook: {activeRecipe.cookTimeMinutes} mins</Badge>
                      {activeRecipe.allergens.length > 0 ? (
                        activeRecipe.allergens.map((a) => <Badge key={a} variant="warning">Allergen: {a}</Badge>)
                      ) : (
                        <Badge variant="success">No Major Allergens</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {activeRecipe.chefNotes && (
                      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
                        <strong className="uppercase tracking-wide">Chef&apos;s Note:</strong> {activeRecipe.chefNotes}
                      </div>
                    )}
                    <div className="space-y-2.5">
                      {activeRecipe.instructions.map((step, idx) => (
                        <div key={idx} className="flex items-start gap-3 rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-bold text-white">
                            {idx + 1}
                          </span>
                          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">{step}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* TAB 4: WHERE USED */}
              {tab === 'USAGE' && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Company Menus Using This Recipe</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {whereUsed.length === 0 ? (
                      <p className="text-sm text-slate-500">This dish is not yet scheduled in any company menu.</p>
                    ) : (
                      whereUsed.map((m) => (
                        <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{m.companyName}</p>
                            <p className="text-xs text-slate-500">{m.mealType} · {m.serviceDate} · {m.expectedQty} expected servings</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-navy dark:text-sky-300">₹{m.pricePerMeal}/meal</span>
                            <Badge variant={m.status === 'PUBLISHED' ? 'success' : 'warning'}>{m.status}</Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {/* ADD / EDIT RECIPE MODAL */}
      {editorOpen && draft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 bg-navy px-6 py-4 text-white dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold">{draft.id ? 'Edit Recipe & BOM' : 'Create New Culinary Recipe'}</h2>
                <p className="text-xs text-sky-200">Link to a menu dish, attach Inventory SKUs, set wastage buffer & kitchen SOP.</p>
              </div>
              <button onClick={() => setEditorOpen(false)} className="rounded-lg p-1.5 hover:bg-white/10"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleSaveDraft} className="flex flex-1 flex-col overflow-hidden">
              <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto p-6">
                {/* Basic Metadata */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Recipe Name *</label>
                    <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Poori & Potato Masala" required />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Linked Menu Dish *</label>
                    <Select
                      value={draft.foodItemId}
                      onChange={(e) => {
                        const fid = e.target.value;
                        const food = foodItems.find((f) => f.id === fid);
                        setDraft({ ...draft, foodItemId: fid, name: draft.id ? draft.name : food ? `${food.name} (Standard Bulk)` : draft.name });
                      }}
                    >
                      {foodItems.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.dietaryType} · ₹{f.basePrice}){!f.hasRecipe ? ' — Needs Recipe' : ''}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Yield Servings *</label>
                    <Input type="number" min={1} value={draft.yieldServings} onChange={(e) => setDraft({ ...draft, yieldServings: Number(e.target.value) })} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Prep / Cook (mins)</label>
                    <div className="flex gap-1.5">
                      <Input type="number" min={0} value={draft.prepTimeMinutes} onChange={(e) => setDraft({ ...draft, prepTimeMinutes: Number(e.target.value) })} placeholder="Prep" />
                      <Input type="number" min={0} value={draft.cookTimeMinutes} onChange={(e) => setDraft({ ...draft, cookTimeMinutes: Number(e.target.value) })} placeholder="Cook" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Kitchen Station</label>
                    <Select value={draft.kitchenStation} onChange={(e) => setDraft({ ...draft, kitchenStation: e.target.value })}>
                      {STATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Target FC% / Status</label>
                    <div className="flex gap-1.5">
                      <Input type="number" min={5} max={90} value={draft.targetFoodCostPct} onChange={(e) => setDraft({ ...draft, targetFoodCostPct: Number(e.target.value) })} className="w-20" />
                      <Select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as 'DRAFT' | 'PUBLISHED' })}>
                        <option value="PUBLISHED">PUBLISHED</option>
                        <option value="DRAFT">DRAFT</option>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Ingredients BOM Rows */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Ingredients (Linked to Inventory SKUs)</h3>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          items: [...draft.items, { inventoryItemId: inventory[0]?.id ?? '', quantityPerYield: 2, unit: inventory[0]?.unit ?? 'kg', wastageBufferPercent: 5 }],
                        })
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Ingredient Row
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {draft.items.map((row, idx) => {
                      const inv = inventory.find((x) => x.id === row.inventoryItemId);
                      const effQty = (Number(row.quantityPerYield) || 0) * (1 + (Number(row.wastageBufferPercent) || 0) / 100);
                      const lineCost = Math.round(effQty * (inv?.unitCost ?? 0));
                      return (
                        <div key={idx} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-700 dark:bg-slate-800/40">
                          <div className="col-span-5">
                            <Select
                              value={row.inventoryItemId}
                              onChange={(e) => {
                                const nextInv = inventory.find((x) => x.id === e.target.value);
                                setDraft({
                                  ...draft,
                                  items: draft.items.map((it, i) => (i === idx ? { ...it, inventoryItemId: e.target.value, unit: nextInv?.unit ?? it.unit } : it)),
                                });
                              }}
                            >
                              {inventory.map((i) => <option key={i.id} value={i.id}>{i.name} (₹{i.unitCost}/{i.unit})</option>)}
                            </Select>
                          </div>
                          <div className="col-span-2">
                            <Input
                              type="number"
                              step="0.1"
                              min="0.01"
                              value={row.quantityPerYield}
                              onChange={(e) => setDraft({ ...draft, items: draft.items.map((it, i) => (i === idx ? { ...it, quantityPerYield: Number(e.target.value) } : it)) })}
                              placeholder="Qty"
                            />
                          </div>
                          <div className="col-span-2 flex items-center gap-1">
                            <Input
                              type="number"
                              min={0}
                              max={50}
                              value={row.wastageBufferPercent}
                              onChange={(e) => setDraft({ ...draft, items: draft.items.map((it, i) => (i === idx ? { ...it, wastageBufferPercent: Number(e.target.value) } : it)) })}
                            />
                            <span className="text-[11px] text-slate-500">%</span>
                          </div>
                          <div className="col-span-2 text-right text-xs font-bold text-navy dark:text-sky-300">
                            {formatINR(lineCost)}
                          </div>
                          <div className="col-span-1 text-right">
                            <button
                              type="button"
                              onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== idx) })}
                              className="rounded p-1 text-slate-400 hover:text-red-500"
                              disabled={draft.items.length === 1}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Allergens & Chef Notes */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">Allergens</label>
                    <div className="flex flex-wrap gap-1.5">
                      {ALLERGEN_OPTIONS.map((alg) => {
                        const active = draft.allergens.includes(alg);
                        return (
                          <button
                            key={alg}
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                allergens: active ? draft.allergens.filter((a) => a !== alg) : [...draft.allergens, alg],
                              })
                            }
                            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${active ? 'bg-brand-orange text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
                          >
                            {alg}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Chef Notes & Holding SOP</label>
                    <Input value={draft.chefNotes} onChange={(e) => setDraft({ ...draft, chefNotes: e.target.value })} placeholder="Holding temp, garnish tips, dispatch notes..." />
                  </div>
                </div>

                {/* Cooking Steps */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Cooking Instructions (SOP Steps)</h3>
                    <Button type="button" size="sm" variant="outline" onClick={() => setDraft({ ...draft, instructions: [...draft.instructions, ''] })}>
                      <Plus className="h-3.5 w-3.5" /> Add Step
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {draft.instructions.map((step, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-white">{idx + 1}</span>
                        <Input
                          value={step}
                          onChange={(e) => setDraft({ ...draft, instructions: draft.instructions.map((s, i) => (i === idx ? e.target.value : s)) })}
                          placeholder={`Describe step ${idx + 1}...`}
                        />
                        <button type="button" onClick={() => setDraft({ ...draft, instructions: draft.instructions.filter((_, i) => i !== idx) })} className="text-slate-400 hover:text-red-500">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Costing Footer */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-slate-800 dark:bg-slate-950">
                {draftCostPreview && (
                  <div className="flex flex-wrap items-center gap-5 text-xs">
                    <div><p className="text-slate-500">Batch Cost</p><p className="font-bold">{formatINR(draftCostPreview.total)}</p></div>
                    <div><p className="text-slate-500">Cost / Plate</p><p className="font-bold text-navy dark:text-sky-300">₹{draftCostPreview.perPlate.toFixed(2)}</p></div>
                    <div><p className="text-slate-500">Food Cost %</p><p className={`font-bold ${draftCostPreview.pct <= draft.targetFoodCostPct ? 'text-brand-green' : 'text-brand-orange'}`}>{draftCostPreview.pct}%</p></div>
                  </div>
                )}
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
                  <Button type="submit" variant="success">{draft.id ? 'Save New Version' : 'Publish Recipe'}</Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
