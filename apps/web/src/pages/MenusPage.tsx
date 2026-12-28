import { useState, type ComponentType } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { MealType } from '@catering-erp/contracts';
import {
  CalendarDays,
  GripVertical,
  Plus,
  X,
  CheckCircle2,
  ImagePlus,
  Sparkles,
  BookOpen,
  Trash2,
  Copy,
  Printer,
  Sunrise,
  Sun,
  Coffee,
  Moon,
  Edit3,
  Search,
} from 'lucide-react';
import {
  DAY_LABELS,
  DAYS_OF_WEEK,
  useErp,
  type ClientFoodItem,
  type DayOfWeek,
} from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';

const MEAL_ROWS: Array<{
  type: MealType;
  label: string;
  timing: string;
  accent: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { type: 'BREAKFAST', label: 'Morning (Breakfast)', timing: '07:30 – 09:30', accent: 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200', icon: Sunrise },
  { type: 'LUNCH', label: 'Afternoon (Lunch)', timing: '12:30 – 14:30', accent: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200', icon: Sun },
  { type: 'SNACKS', label: 'Evening Snacks', timing: '16:30 – 17:30', accent: 'bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200', icon: Coffee },
  { type: 'DINNER', label: 'Night (Dinner)', timing: '19:30 – 21:30', accent: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200', icon: Moon },
];

const MEAL_SLOTS: MealType[] = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'];
const CATEGORIES = ['TIFFIN', 'COMBO_MEAL', 'BIRYANI', 'BREAD', 'CURRY', 'RICE', 'SNACK', 'DESSERT', 'BEVERAGE'];

export function MenusPage() {
  const [searchParams] = useSearchParams();
  const initialCmp = searchParams.get('companyId');

  const {
    companies,
    foodItems,
    menus,
    weeklyTimetable,
    assignFoodToMenu,
    removeFoodFromMenu,
    publishCompanyMenus,
    assignFoodToTimetable,
    removeFoodFromTimetable,
    copyDayToWeek,
    clearTimetableSlot,
    publishCompanyWeek,
    addFoodItem,
    updateFoodItem,
    toggleFoodAvailability,
    deleteFoodItem,
  } = useErp();

  const [selectedCompanyId, setSelectedCompanyId] = useState(
    companies.some((c) => c.id === initialCmp) ? (initialCmp as string) : companies[0]?.id ?? 'cmp-abc',
  );
  const [tab, setTab] = useState<'WEEKLY' | 'PLANNER' | 'CATALOG'>('WEEKLY');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [draggedFoodId, setDraggedFoodId] = useState<string | null>(null);
  const [pickerCell, setPickerCell] = useState<{ day: DayOfWeek; mealType: MealType } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Add / Edit Dish Modal
  const [dishModal, setDishModal] = useState(false);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState('TIFFIN');
  const [dishPrice, setDishPrice] = useState('75');
  const [dishCalories, setDishCalories] = useState('320');
  const [dishDiet, setDishDiet] = useState<'VEG' | 'NON_VEG'>('VEG');
  const [dishSource, setDishSource] = useState<'UPLOADED' | 'AI_GENERATED'>('UPLOADED');
  const [dishImg, setDishImg] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const selectedCompany = companies.find((c) => c.id === selectedCompanyId) ?? companies[0];
  const companyMenus = menus.filter((m) => m.companyId === selectedCompanyId);
  const filteredItems = foodItems.filter((f) => {
    if (dietFilter !== 'ALL' && f.dietaryType !== dietFilter) return false;
    if (catalogSearch.trim() && !f.name.toLowerCase().includes(catalogSearch.toLowerCase())) return false;
    return true;
  });

  const openAddDish = () => {
    setEditingDishId(null);
    setDishName('');
    setDishCategory('TIFFIN');
    setDishPrice('75');
    setDishCalories('320');
    setDishDiet('VEG');
    setDishSource('UPLOADED');
    setDishImg('');
    setDishModal(true);
  };

  const openEditDish = (item: ClientFoodItem) => {
    setEditingDishId(item.id);
    setDishName(item.name);
    setDishCategory(item.category);
    setDishPrice(String(item.basePrice));
    setDishCalories(String(item.calories));
    setDishDiet(item.dietaryType);
    setDishSource(item.sourceType === 'AI_GENERATED' ? 'AI_GENERATED' : 'UPLOADED');
    setDishImg(item.primaryImageUrl);
    setDishModal(true);
  };

  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    if (editingDishId) {
      updateFoodItem(editingDishId, {
        name: dishName.trim(),
        category: dishCategory,
        basePrice: Number(dishPrice) || 75,
        calories: Number(dishCalories) || 320,
        dietaryType: dishDiet,
        primaryImageUrl: dishImg.trim(),
        imageAltText: `${dishName.trim()} catering dish`,
      });
      showToast(`Updated "${dishName.trim()}"`);
    } else {
      addFoodItem({
        code: dishName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || `DISH${Date.now().toString().slice(-3)}`,
        name: dishName.trim(),
        category: dishCategory,
        dietaryType: dishDiet,
        basePrice: Number(dishPrice) || 75,
        servingUnit: 'plate',
        hasRecipe: false,
        isAvailable: true,
        primaryImageUrl: dishImg.trim(),
        imageAltText: `${dishName.trim()} catering dish`,
        calories: Number(dishCalories) || 320,
        sourceType: dishSource,
        reviewStatus: dishSource === 'AI_GENERATED' ? 'PENDING_REVIEW' : 'APPROVED',
      });
      showToast(`Added "${dishName.trim()}" to catalog`);
    }
    setDishModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <PageHeader
          title="Company Menu Timetable & Catalog"
          description="Separate Mon–Sun weekly menu timetable (Morning, Afternoon, Evening Snacks & Night) for every client company with visual food cards."
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant={tab === 'WEEKLY' ? 'default' : 'outline'} size="sm" onClick={() => setTab('WEEKLY')}>
                <CalendarDays className="h-3.5 w-3.5" /> Weekly Timetable
              </Button>
              <Button variant={tab === 'PLANNER' ? 'default' : 'outline'} size="sm" onClick={() => setTab('PLANNER')}>
                Today Drag & Drop
              </Button>
              <Button variant={tab === 'CATALOG' ? 'default' : 'outline'} size="sm" onClick={() => setTab('CATALOG')}>
                Food Gallery ({foodItems.length})
              </Button>
              <Button size="sm" variant="success" onClick={openAddDish}>
                <Plus className="h-4 w-4" /> Add Dish
              </Button>
            </div>
          }
        />
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 print:hidden">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" /> {toast}</span>
          <button onClick={() => setToast(null)}><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      {/* Company Selector with AI Logos (shared by Weekly & Planner) */}
      {(tab === 'WEEKLY' || tab === 'PLANNER') && (
        <Card className="print:hidden">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              {companies.map((c) => {
                const active = c.id === selectedCompanyId;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCompanyId(c.id)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                      active
                        ? 'border-navy bg-navy text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-navy-600/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <SmartMediaImage
                      src={c.logoUrl}
                      alt={`${c.name} logo`}
                      category="COMPANY"
                      fit="contain"
                      className="h-8 w-8 rounded-lg bg-white p-0.5"
                    />
                    <div>
                      <p className="text-xs font-bold leading-tight">{c.code}</p>
                      <p className={`text-[10px] ${active ? 'text-sky-200' : 'text-slate-500'}`}>{c.dailyMealAvg} meals/day</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {tab === 'WEEKLY' && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      copyDayToWeek(selectedCompanyId, 'MON');
                      showToast(`Copied Monday timetable across all days for ${selectedCompany?.name}`);
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Mon → Week
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" /> Print Timetable
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => {
                      publishCompanyWeek(selectedCompanyId);
                      showToast(`Published full Mon–Sun timetable for ${selectedCompany?.name}`);
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" /> Publish Week
                  </Button>
                </>
              )}
              {tab === 'PLANNER' && (
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => {
                    publishCompanyMenus(selectedCompanyId);
                    showToast(`Published today's menus for ${selectedCompany?.name}`);
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> Publish Today&apos;s Menu
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 1: FULL COMPANY WEEKLY TIMETABLE (MON–SUN × 4 MEAL SLOTS) */}
      {tab === 'WEEKLY' && selectedCompany && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <SmartMediaImage src={selectedCompany.logoUrl} alt={selectedCompany.name} category="COMPANY" fit="contain" className="h-11 w-11 rounded-xl border border-slate-100 bg-white p-1" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{selectedCompany.name} — Weekly Meal Timetable</h2>
                <p className="text-xs text-slate-500">Rekha Caters Schedule · {selectedCompany.locations[0]?.name ?? 'Primary Campus'} · Click any cell &ldquo;+ Add&rdquo; or drag dishes</p>
              </div>
            </div>
            <Badge variant="success">28 Weekly Slots</Badge>
          </div>

          <Card className="overflow-hidden">
            <div className="custom-scrollbar overflow-x-auto">
              <table className="w-full min-w-[1160px] border-collapse text-left">
                <thead>
                  <tr className="bg-navy text-white">
                    <th className="sticky left-0 z-10 w-44 bg-navy px-4 py-3 text-xs font-bold uppercase tracking-wider">Meal Session</th>
                    {DAYS_OF_WEEK.map((day) => (
                      <th key={day} className="border-l border-white/10 px-3 py-3 text-center text-xs font-bold uppercase tracking-wider">
                        {DAY_LABELS[day]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {MEAL_ROWS.map((row) => {
                    const Icon = row.icon;
                    return (
                      <tr key={row.type} className="align-top">
                        <td className={`sticky left-0 z-10 border-r border-slate-200 px-3.5 py-4 dark:border-slate-800 ${row.accent}`}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="text-xs font-bold">{row.label}</span>
                          </div>
                          <p className="mt-1 text-[10px] opacity-80">{row.timing}</p>
                        </td>
                        {DAYS_OF_WEEK.map((day) => {
                          const slot = weeklyTimetable.find(
                            (s) => s.companyId === selectedCompanyId && s.day === day && s.mealType === row.type,
                          );
                          const items = (slot?.foodItemIds ?? [])
                            .map((id) => foodItems.find((f) => f.id === id))
                            .filter((f): f is ClientFoodItem => Boolean(f));
                          return (
                            <td
                              key={day}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={() => {
                                if (draggedFoodId) {
                                  assignFoodToTimetable(selectedCompanyId, day, row.type, draggedFoodId);
                                  showToast(`Added dish to ${DAY_LABELS[day]} ${row.type}`);
                                }
                              }}
                              className="w-40 border-l border-slate-200/80 bg-white p-2 transition hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/40"
                            >
                              <div className="flex min-h-[116px] flex-col justify-between gap-2">
                                <div className="space-y-1.5">
                                  {items.map((dish) => (
                                    <div key={dish.id} className="group flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
                                      <SmartMediaImage
                                        src={dish.primaryImageUrl}
                                        alt={dish.imageAltText}
                                        category={dish.category}
                                        className="h-8 w-8 shrink-0 rounded-md"
                                      />
                                      <div className="min-w-0 flex-1">
                                        <p className="truncate text-[10px] font-bold text-slate-900 dark:text-white">{dish.name}</p>
                                        <div className="flex items-center gap-1">
                                          <span className={`h-1.5 w-1.5 rounded-full ${dish.dietaryType === 'VEG' ? 'bg-brand-green' : 'bg-red-500'}`} />
                                          <span className="text-[9px] text-slate-500">₹{dish.basePrice}</span>
                                        </div>
                                      </div>
                                      <button
                                        onClick={() => removeFoodFromTimetable(selectedCompanyId, day, row.type, dish.id)}
                                        className="rounded p-0.5 text-slate-400 opacity-0 transition hover:text-red-500 group-hover:opacity-100 print:hidden"
                                        aria-label={`Remove ${dish.name}`}
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </div>
                                  ))}
                                </div>

                                <div className="flex items-center justify-between gap-1 pt-1 print:hidden">
                                  <button
                                    onClick={() => setPickerCell({ day, mealType: row.type })}
                                    className="inline-flex items-center gap-0.5 rounded-md bg-navy-50 px-1.5 py-0.5 text-[10px] font-semibold text-navy hover:bg-navy hover:text-white dark:bg-navy-800 dark:text-sky-200"
                                  >
                                    <Plus className="h-2.5 w-2.5" /> Add
                                  </button>
                                  <div className="flex items-center gap-1">
                                    {items.length > 0 && (
                                      <button
                                        onClick={() => clearTimetableSlot(selectedCompanyId, day, row.type)}
                                        className="text-slate-300 hover:text-red-500"
                                        title="Clear slot"
                                      >
                                        <Trash2 className="h-2.5 w-2.5" />
                                      </button>
                                    )}
                                    <span className={`h-2 w-2 rounded-full ${slot?.status === 'PUBLISHED' ? 'bg-brand-green' : 'bg-brand-orange'}`} title={slot?.status ?? 'DRAFT'} />
                                  </div>
                                </div>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <p className="text-[11px] text-slate-500 print:hidden">
            Legend: <span className="inline-block h-2 w-2 rounded-full bg-brand-green" /> Published · <span className="inline-block h-2 w-2 rounded-full bg-brand-orange" /> Draft — Tip: switch to &ldquo;Today Drag &amp; Drop&rdquo; for focused daily visual card planning.
          </p>
        </div>
      )}

      {/* TAB 2: TODAY DRAG & DROP VISUAL PLANNER */}
      {tab === 'PLANNER' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-sm">Drag Dishes into Slots</CardTitle>
              <div className="mt-2 flex gap-1">
                {(['ALL', 'VEG', 'NON_VEG'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setDietFilter(f)}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium ${dietFilter === f ? 'bg-navy text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
                  >
                    {f.replace('_', '-')}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="custom-scrollbar max-h-[540px] space-y-2 overflow-y-auto">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDraggedFoodId(item.id)}
                  onDragEnd={() => setDraggedFoodId(null)}
                  className="flex cursor-grab items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 transition hover:border-navy-600 hover:shadow-sm active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800"
                >
                  <GripVertical className="h-4 w-4 shrink-0 text-slate-400" />
                  <SmartMediaImage src={item.primaryImageUrl} alt={item.imageAltText} category={item.category} className="h-11 w-14 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{item.name}</p>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span className={`h-2 w-2 rounded-full ${item.dietaryType === 'VEG' ? 'bg-brand-green' : 'bg-red-500'}`} />
                      <span>₹{item.basePrice}</span>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-9">
            {MEAL_SLOTS.map((mealType) => {
              const slot = companyMenus.find((m) => m.mealType === mealType);
              const assigned = (slot?.foodItemIds ?? []).map((id) => foodItems.find((f) => f.id === id)).filter(Boolean);
              return (
                <Card
                  key={mealType}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedFoodId) {
                      assignFoodToMenu(selectedCompanyId, mealType, draggedFoodId);
                      showToast(`Assigned dish to ${mealType}`);
                    }
                  }}
                  className={`transition ${draggedFoodId ? 'border-dashed border-navy-600 bg-navy-50/20' : ''}`}
                >
                  <CardHeader className="flex-row items-center justify-between pb-2">
                    <div>
                      <CardTitle className="text-sm">{mealType}</CardTitle>
                      <p className="text-[11px] text-slate-500">
                        {slot ? `${slot.expectedQty} servings · ₹${slot.pricePerMeal}/meal` : 'Drop dishes to schedule'}
                      </p>
                    </div>
                    <Badge variant={slot?.status === 'PUBLISHED' ? 'success' : 'warning'}>{slot?.status ?? 'EMPTY'}</Badge>
                  </CardHeader>
                  <CardContent>
                    {assigned.length === 0 ? (
                      <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700">
                        Drop a dish card here
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {assigned.map((dish) =>
                          dish ? (
                            <div key={dish.id} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                              <button
                                onClick={() => removeFoodFromMenu(selectedCompanyId, mealType, dish.id)}
                                className="absolute right-1.5 top-1.5 z-10 rounded-full bg-slate-900/70 p-1 text-white opacity-0 transition group-hover:opacity-100"
                                aria-label={`Remove ${dish.name}`}
                              >
                                <X className="h-3 w-3" />
                              </button>
                              <SmartMediaImage src={dish.primaryImageUrl} alt={dish.imageAltText} category={dish.category} className="h-24 w-full" />
                              <div className="p-2">
                                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{dish.name}</p>
                                <div className="mt-1 flex items-center justify-between text-[10px]">
                                  <Badge variant={dish.dietaryType === 'VEG' ? 'success' : 'danger'}>{dish.dietaryType === 'VEG' ? 'VEG' : 'NON-VEG'}</Badge>
                                  <span className="font-semibold text-slate-600 dark:text-slate-300">₹{dish.basePrice}</span>
                                </div>
                              </div>
                            </div>
                          ) : null,
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: FOOD GALLERY CATALOG */}
      {tab === 'CATALOG' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input value={catalogSearch} onChange={(e) => setCatalogSearch(e.target.value)} placeholder="Search dishes..." className="pl-9" />
            </div>
            <div className="flex gap-1.5">
              {(['ALL', 'VEG', 'NON_VEG'] as const).map((f) => (
                <Button key={f} size="sm" variant={dietFilter === f ? 'default' : 'outline'} onClick={() => setDietFilter(f)}>
                  {f.replace('_', '-')}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredItems.map((item) => (
              <Card key={item.id} className="overflow-hidden transition hover:shadow-elevated">
                <div className="relative">
                  <SmartMediaImage src={item.primaryImageUrl} alt={item.imageAltText} category={item.category} className="h-44 w-full" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <Badge variant={item.dietaryType === 'VEG' ? 'success' : 'danger'}>{item.dietaryType === 'VEG' ? 'VEG' : 'NON-VEG'}</Badge>
                    {item.sourceType === 'AI_GENERATED' && (
                      <Badge variant="purple"><Sparkles className="h-3 w-3" /> AI Asset</Badge>
                    )}
                  </div>
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.name}</p>
                      <p className="text-[11px] text-slate-500">{item.category} · {item.calories} kcal</p>
                    </div>
                    <p className="text-sm font-bold text-navy dark:text-sky-300">₹{item.basePrice}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] dark:border-slate-800">
                    <Link to={`/recipes?foodId=${item.id}`} className="inline-flex items-center gap-1 font-semibold text-navy hover:underline dark:text-sky-300">
                      <BookOpen className="h-3.5 w-3.5" />
                      {item.hasRecipe ? 'View Recipe' : '+ Add Recipe'}
                    </Link>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleFoodAvailability(item.id)} className={`font-medium ${item.isAvailable ? 'text-emerald-600' : 'text-slate-400'}`}>
                        {item.isAvailable ? 'Active' : 'Paused'}
                      </button>
                      <button onClick={() => openEditDish(item)} className="text-slate-400 hover:text-navy" aria-label={`Edit ${item.name}`}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete dish "${item.name}"?`)) deleteFoodItem(item.id);
                        }}
                        className="text-slate-400 hover:text-red-500"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TIMETABLE DISH PICKER MODAL */}
      {pickerCell && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between bg-navy px-5 py-3.5 text-white">
              <div>
                <h3 className="text-sm font-bold">Add Dish — {DAY_LABELS[pickerCell.day]} · {pickerCell.mealType}</h3>
                <p className="text-[11px] text-sky-200">{selectedCompany?.name}</p>
              </div>
              <button onClick={() => setPickerCell(null)} className="rounded p-1 hover:bg-white/10"><X className="h-4 w-4" /></button>
            </div>
            <div className="custom-scrollbar grid max-h-[420px] grid-cols-1 gap-2.5 overflow-y-auto p-4 sm:grid-cols-2">
              {foodItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    assignFoodToTimetable(selectedCompanyId, pickerCell.day, pickerCell.mealType, item.id);
                    showToast(`Added ${item.name} to ${DAY_LABELS[pickerCell.day]} ${pickerCell.mealType}`);
                    setPickerCell(null);
                  }}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 text-left transition hover:border-navy hover:bg-navy-50/40 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <SmartMediaImage src={item.primaryImageUrl} alt={item.imageAltText} category={item.category} className="h-12 w-14 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-[11px] text-slate-500">{item.dietaryType} · ₹{item.basePrice}</p>
                  </div>
                  <Plus className="h-4 w-4 shrink-0 text-navy dark:text-sky-300" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT DISH MODAL */}
      {dishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between bg-navy px-5 py-3.5 text-white">
              <h3 className="text-sm font-bold">{editingDishId ? 'Edit Food Item' : 'Add New Dish to Catalog'}</h3>
              <button onClick={() => setDishModal(false)}><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSaveDish} className="space-y-3 p-5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Dish Name *</label>
                <Input value={dishName} onChange={(e) => setDishName(e.target.value)} placeholder="e.g. Rava Upma & Chutney" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Category</label>
                  <Select value={dishCategory} onChange={(e) => setDishCategory(e.target.value)}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Dietary Type</label>
                  <Select value={dishDiet} onChange={(e) => setDishDiet(e.target.value as 'VEG' | 'NON_VEG')}>
                    <option value="VEG">VEG</option>
                    <option value="NON_VEG">NON-VEG</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Base Price (₹)</label>
                  <Input type="number" value={dishPrice} onChange={(e) => setDishPrice(e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Calories (kcal)</label>
                  <Input type="number" value={dishCalories} onChange={(e) => setDishCalories(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Image Source / URL (Optional)</label>
                <Input value={dishImg} onChange={(e) => setDishImg(e.target.value)} placeholder="/images/dosa.jpg or leave blank for fallback" />
              </div>
              {!editingDishId && (
                <Select value={dishSource} onChange={(e) => setDishSource(e.target.value as 'UPLOADED' | 'AI_GENERATED')}>
                  <option value="UPLOADED">Uploaded Image</option>
                  <option value="AI_GENERATED">AI Generated Image (Review Queue)</option>
                </Select>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setDishModal(false)}>Cancel</Button>
                <Button type="submit" variant="success"><ImagePlus className="h-3.5 w-3.5" /> Save Dish</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
