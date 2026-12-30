import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { MealType } from '@catering-erp/contracts';
import { GripVertical, Plus, X, CheckCircle2, ImagePlus, Sparkles, BookOpen, Trash2 } from 'lucide-react';
import { useErp } from '@/data/erp-context';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';

const MEAL_SLOTS: MealType[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS'];

export function MenusPage() {
  const { companies, foodItems, menus, assignFoodToMenu, removeFoodFromMenu, publishCompanyMenus, addFoodItem, toggleFoodAvailability, deleteFoodItem } = useErp();
  const [selectedCompanyId, setSelectedCompanyId] = useState(companies[0]?.id ?? 'cmp-abc');
  const [tab, setTab] = useState<'PLANNER' | 'CATALOG'>('PLANNER');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');
  const [draggedFoodId, setDraggedFoodId] = useState<string | null>(null);
  const [showAddDish, setShowAddDish] = useState(false);
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('75');
  const [newDishDiet, setNewDishDiet] = useState<'VEG' | 'NON_VEG'>('VEG');
  const [newDishSource, setNewDishSource] = useState<'UPLOADED' | 'AI_GENERATED'>('UPLOADED');

  const companyMenus = menus.filter((m) => m.companyId === selectedCompanyId);
  const filteredItems = foodItems.filter((f) => dietFilter === 'ALL' || f.dietaryType === dietFilter);

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDishName.trim()) return;
    addFoodItem({
      code: newDishName.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12),
      name: newDishName,
      category: 'TIFFIN',
      dietaryType: newDishDiet,
      basePrice: Number(newDishPrice) || 75,
      servingUnit: 'plate',
      hasRecipe: false,
      isAvailable: true,
      primaryImageUrl: '',
      imageAltText: `${newDishName} catering dish`,
      calories: 320,
      sourceType: newDishSource,
      reviewStatus: newDishSource === 'AI_GENERATED' ? 'PENDING_REVIEW' : 'APPROVED',
    });
    setNewDishName('');
    setShowAddDish(false);
  };

  return (
    <div>
      <PageHeader
        title="Visual Menu Planner & Food Catalog"
        description="Drag-and-drop food photography cards into company-wise Breakfast, Lunch, Dinner & Snacks slots. Binary images are stored via S3-compatible MediaService."
        actions={
          <div className="flex items-center gap-2">
            <Button variant={tab === 'PLANNER' ? 'default' : 'outline'} size="sm" onClick={() => setTab('PLANNER')}>
              Company Menu Planner
            </Button>
            <Button variant={tab === 'CATALOG' ? 'default' : 'outline'} size="sm" onClick={() => setTab('CATALOG')}>
              Food Item Gallery ({foodItems.length})
            </Button>
            <Button size="sm" variant="success" onClick={() => setShowAddDish((s) => !s)}>
              <Plus className="h-4 w-4" /> Add Dish
            </Button>
          </div>
        }
      />

      {showAddDish && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <form onSubmit={handleAddDish} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
              <Input value={newDishName} onChange={(e) => setNewDishName(e.target.value)} placeholder="Dish name (e.g. Medu Vada)" className="sm:col-span-2" required />
              <Input type="number" value={newDishPrice} onChange={(e) => setNewDishPrice(e.target.value)} placeholder="Price" />
              <Select value={newDishDiet} onChange={(e) => setNewDishDiet(e.target.value as 'VEG' | 'NON_VEG')}>
                <option value="VEG">Veg</option>
                <option value="NON_VEG">Non-Veg</option>
              </Select>
              <Select value={newDishSource} onChange={(e) => setNewDishSource(e.target.value as 'UPLOADED' | 'AI_GENERATED')}>
                <option value="UPLOADED">Uploaded Image</option>
                <option value="AI_GENERATED">AI Image (Review Req.)</option>
              </Select>
              <div className="flex gap-2 sm:col-span-5">
                <Button type="submit" size="sm" variant="success"><ImagePlus className="h-3.5 w-3.5" /> Save to Catalog</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAddDish(false)}>Cancel</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'PLANNER' ? (
        <div className="space-y-5">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase text-slate-500">Client Company:</span>
                {companies.map((c) => (
                  <Button
                    key={c.id}
                    size="sm"
                    variant={selectedCompanyId === c.id ? 'default' : 'outline'}
                    onClick={() => setSelectedCompanyId(c.id)}
                  >
                    {c.code}
                  </Button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link to="/messes">
                  <Button size="sm" variant="outline">Mess Contracts & Rate Card</Button>
                </Link>
                <Button size="sm" variant="success" onClick={() => publishCompanyMenus(selectedCompanyId)}>
                  <CheckCircle2 className="h-4 w-4" /> Publish Visual Menu
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Draggable Dish Palette */}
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
              <CardContent className="max-h-[540px] space-y-2 overflow-y-auto custom-scrollbar">
                {filteredItems.map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={() => setDraggedFoodId(item.id)}
                    onDragEnd={() => setDraggedFoodId(null)}
                    className="flex cursor-grab items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 transition hover:border-navy-600 hover:shadow-sm active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800"
                  >
                    <GripVertical className="h-4 w-4 shrink-0 text-slate-400" />
                    <SmartMediaImage
                      src={item.primaryImageUrl}
                      alt={item.imageAltText}
                      category={item.category}
                      className="h-11 w-14 shrink-0 rounded-lg"
                    />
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

            {/* Meal Type Drop Zones */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-9">
              {MEAL_SLOTS.map((mealType) => {
                const slot = companyMenus.find((m) => m.mealType === mealType);
                const assigned = (slot?.foodItemIds ?? []).map((id) => foodItems.find((f) => f.id === id)).filter(Boolean);
                return (
                  <Card
                    key={mealType}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedFoodId) assignFoodToMenu(selectedCompanyId, mealType, draggedFoodId);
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
                      <Badge variant={slot?.status === 'PUBLISHED' ? 'success' : 'warning'}>
                        {slot?.status ?? 'EMPTY'}
                      </Badge>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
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
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {foodItems.map((item) => (
            <Card key={item.id} className="overflow-hidden transition hover:shadow-elevated">
              <div className="relative">
                <SmartMediaImage src={item.primaryImageUrl} alt={item.imageAltText} category={item.category} className="h-44 w-full" />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge variant={item.dietaryType === 'VEG' ? 'success' : 'danger'}>
                    {item.dietaryType === 'VEG' ? 'VEG' : 'NON-VEG'}
                  </Badge>
                  {item.reviewStatus === 'PENDING_REVIEW' && (
                    <Badge variant="purple"><Sparkles className="h-3 w-3" /> AI Review</Badge>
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
                  <Link
                    to={`/recipes?foodId=${item.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-navy hover:underline dark:text-sky-300"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {item.hasRecipe ? 'View Recipe' : '+ Add Recipe'}
                  </Link>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleFoodAvailability(item.id)}
                      className={`font-medium ${item.isAvailable ? 'text-emerald-600' : 'text-slate-400'}`}
                    >
                      {item.isAvailable ? 'Available' : 'Paused'}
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
      )}
    </div>
  );
}
