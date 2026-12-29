import crypto from 'node:crypto';
import type { MealType, DietaryType } from '@catering-erp/contracts';

export interface CompanyRecord {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  logoUrl: string;
  coverImageUrl: string;
  billingCurrency: string;
  paymentTermsDays: number;
  monthlyRevenue: number;
  monthlyFoodCost: number;
  dailyMealAvg: number;
  status: 'ACTIVE' | 'INACTIVE';
  customAttributes: Record<string, unknown>;
}

export interface LocationRecord {
  id: string;
  companyId: string;
  code: string;
  name: string;
  city: string;
  state: string;
  capacity: number;
}

export interface ContractRecord {
  id: string;
  companyId: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  breakfastRate: number;
  lunchRate: number;
  dinnerRate: number;
  snacksRate: number;
  minDailyMeals: number;
  maxDailyMeals: number;
  overageApprovalThresholdPct: number;
  taxPercent: number;
  status: 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED';
}

export interface FoodItemRecord {
  id: string;
  code: string;
  name: string;
  category: string;
  dietaryType: DietaryType;
  basePrice: number;
  servingUnit: string;
  hasRecipe: boolean;
  isAvailable: boolean;
  primaryImageUrl: string;
  galleryImageUrls: string[];
  imageAltText: string;
  calories: number;
}

export interface MenuRecord {
  id: string;
  companyId: string;
  name: string;
  serviceDate: string;
  mealType: MealType;
  expectedQty: number;
  pricePerMeal: number;
  status: 'DRAFT' | 'PUBLISHED';
  foodItemIds: string[];
}

export interface RecipeRecord {
  id: string;
  foodItemId: string;
  name: string;
  version: number;
  status: 'DRAFT' | 'PUBLISHED';
  yieldServings: number;
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  kitchenStation: string;
  targetFoodCostPct: number;
  allergens: string[];
  chefNotes: string;
  instructions: string[];
  items: Array<{ inventoryItemId: string; itemName: string; quantityPerYield: number; unit: string; wastageBufferPercent: number }>;
  updatedAt: string;
}

export interface InventoryRecord {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  currentQuantity: number;
  minimumQuantity: number;
  reorderQuantity: number;
  unitCost: number;
  expiryDate?: string;
  imageUrl?: string;
}

export interface StockMovementRecord {
  id: string;
  inventoryItemId: string;
  movementType: 'IN_GRN' | 'OUT_PRODUCTION' | 'OUT_WASTAGE' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT' | 'RETURN';
  quantity: number;
  balanceAfter: number;
  idempotencyKey?: string;
  referenceType?: string;
  referenceId?: string;
  createdAt: string;
}

export interface SupplierRecord {
  id: string;
  code: string;
  name: string;
  category: string;
  contactName: string;
  contactEmail: string;
  rating: number;
  paymentTermsDays: number;
}

export interface PurchaseRequestRecord {
  id: string;
  requestNumber: string;
  source: 'MANUAL' | 'RULE_AUTO' | 'EVENT_SHORTAGE' | 'AI_DRAFT';
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'ORDERED';
  neededByDate: string;
  totalEstimatedAmount: number;
  idempotencyKey?: string;
  items: Array<{ inventoryItemId: string; itemName: string; requestedQty: number; unit: string; estimatedUnitPrice: number }>;
  createdAt: string;
}

export interface MealCountRecord {
  id: string;
  companyId: string;
  menuId?: string;
  serviceDate: string;
  mealType: MealType;
  plannedCount: number;
  actualCount: number;
  approvedCount?: number;
  contractCount: number;
  status: 'SUBMITTED' | 'PENDING_APPROVAL' | 'APPROVED';
  requiresApproval: boolean;
  ruleSnapshot?: unknown;
}

export interface ProductionPlanRecord {
  id: string;
  companyId: string;
  mealCountId?: string;
  serviceDate: string;
  mealType: MealType;
  totalServings: number;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';
  ingredients: Array<{ inventoryItemId: string; itemName: string; requiredQty: number; unit: string; availableQty: number; shortageQty: number }>;
  createdAt: string;
}

export interface WastageRecord {
  id: string;
  serviceDate: string;
  foodItemName: string;
  preparedQty: number;
  wastedQty: number;
  wastagePercent: number;
  estimatedCost: number;
  reason: string;
}

export interface EmployeeRecord {
  id: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  department: string;
  locationId?: string;
  phone?: string;
  email?: string;
  employmentType?: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'DAILY_WAGE';
  shift?: 'MORNING' | 'AFTERNOON' | 'NIGHT' | 'GENERAL';
  monthlySalary: number;
  basicPct?: number;
  hraPct?: number;
  conveyanceFixed?: number;
  pfApplicable?: boolean;
  esiApplicable?: boolean;
  bankName?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  panNumber?: string;
  uanNumber?: string;
  esiNumber?: string;
  emergencyContact?: string;
  joinedAt?: string;
  relievedAt?: string;
  exitReason?: string;
  onboardingId?: string;
  attendanceRatePct: number;
  status: 'ACTIVE' | 'ON_LEAVE' | 'NOTICE_PERIOD' | 'EXITED';
}

export interface ExpenseRecord {
  id: string;
  companyId?: string;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  status: 'SUBMITTED' | 'APPROVED';
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  companyId: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  dueDate: string;
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'ISSUED' | 'PARTIAL' | 'PAID';
  requiresApproval: boolean;
  ruleVersion?: number;
  configSnapshot?: unknown;
}

export interface PaymentRecord {
  id: string;
  paymentNumber: string;
  companyId: string;
  invoiceId: string;
  amount: number;
  paymentMethod: string;
  paymentDate: string;
}

export interface LedgerAccountRecord {
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'REVENUE' | 'EXPENSE';
  balance: number;
}

export interface NotificationRecord {
  id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

/**
 * In-memory domain state service pre-loaded with realistic Catering ERP data.
 * Provides clean domain calculations (recipe demand, shortage detection, billing, P&L)
 * and keeps module boundaries cleanly separated via service methods.
 */
export class ErpStateService {
  readonly companies: CompanyRecord[] = [
    {
      id: 'cmp-abc',
      tenantId: 'tenant-acme',
      code: 'ABC-TECH',
      name: 'ABC Technologies Pvt Ltd',
      industry: 'IT & Software',
      contactName: 'Priya Menon',
      contactEmail: 'priya@abctech.com',
      contactPhone: '+91 98400 11223',
      logoUrl: '',
      coverImageUrl: '/images/veg-meals.jpg',
      billingCurrency: 'INR',
      paymentTermsDays: 30,
      monthlyRevenue: 1480000,
      monthlyFoodCost: 690000,
      dailyMealAvg: 540,
      status: 'ACTIVE',
      customAttributes: { cateringTier: 'PREMIUM', spicePreference: 'MODERATE' },
    },
    {
      id: 'cmp-xyz',
      tenantId: 'tenant-acme',
      code: 'XYZ-MFG',
      name: 'XYZ Industrial Manufacturing',
      industry: 'Automotive',
      contactName: 'Suresh Nair',
      contactEmail: 'suresh@xyzmfg.in',
      contactPhone: '+91 98400 44556',
      logoUrl: '',
      coverImageUrl: '/images/chicken-biryani.jpg',
      billingCurrency: 'INR',
      paymentTermsDays: 15,
      monthlyRevenue: 1920000,
      monthlyFoodCost: 980000,
      dailyMealAvg: 980,
      status: 'ACTIVE',
      customAttributes: { cateringTier: 'INDUSTRIAL', shiftCount: 3 },
    },
    {
      id: 'cmp-nova',
      tenantId: 'tenant-acme',
      code: 'NOVA-HOSP',
      name: 'NovaCare Specialty Hospitals',
      industry: 'Healthcare',
      contactName: 'Dr. Kavitha Rao',
      contactEmail: 'admin@novacare.org',
      contactPhone: '+91 98400 77889',
      logoUrl: '',
      coverImageUrl: '/images/idli.jpg',
      billingCurrency: 'INR',
      paymentTermsDays: 30,
      monthlyRevenue: 860000,
      monthlyFoodCost: 390000,
      dailyMealAvg: 340,
      status: 'ACTIVE',
      customAttributes: { cateringTier: 'DIETARY_STRICT', lowSodium: true },
    },
  ];

  readonly locations: LocationRecord[] = [
    { id: 'loc-abc-1', companyId: 'cmp-abc', code: 'ABC-OMR', name: 'Chennai OMR Campus', city: 'Chennai', state: 'Tamil Nadu', capacity: 650 },
    { id: 'loc-xyz-1', companyId: 'cmp-xyz', code: 'XYZ-SRI', name: 'Sriperumbudur Plant Mess', city: 'Sriperumbudur', state: 'Tamil Nadu', capacity: 1200 },
    { id: 'loc-nova-1', companyId: 'cmp-nova', code: 'NOVA-ADY', name: 'Adyar Main Wing', city: 'Chennai', state: 'Tamil Nadu', capacity: 400 },
  ];

  readonly contracts: ContractRecord[] = [
    {
      id: 'ctr-abc',
      companyId: 'cmp-abc',
      contractNumber: 'CTR-ABC-2026-01',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      breakfastRate: 68,
      lunchRate: 135,
      dinnerRate: 120,
      snacksRate: 42,
      minDailyMeals: 300,
      maxDailyMeals: 650,
      overageApprovalThresholdPct: 10,
      taxPercent: 5,
      status: 'ACTIVE',
    },
    {
      id: 'ctr-xyz',
      companyId: 'cmp-xyz',
      contractNumber: 'CTR-XYZ-2026-01',
      startDate: '2026-01-01',
      endDate: '2027-01-15',
      breakfastRate: 58,
      lunchRate: 115,
      dinnerRate: 108,
      snacksRate: 35,
      minDailyMeals: 600,
      maxDailyMeals: 1200,
      overageApprovalThresholdPct: 8,
      taxPercent: 5,
      status: 'EXPIRING_SOON',
    },
  ];

  readonly foodItems: FoodItemRecord[] = [
    { id: 'fd-idli', code: 'IDLI', name: 'Soft Idli & Sambar', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 45, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/idli.jpg', galleryImageUrls: ['/images/idli.jpg'], imageAltText: 'Steamed South Indian idli with sambar and coconut chutney', calories: 280 },
    { id: 'fd-dosa', code: 'DOSA', name: 'Masala Dosa', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 65, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/dosa.jpg', galleryImageUrls: ['/images/dosa.jpg'], imageAltText: 'Crispy golden masala dosa with chutneys and sambar', calories: 360 },
    { id: 'fd-pongal', code: 'PONGAL', name: 'Ven Pongal & Chutney', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 55, servingUnit: 'bowl', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/pongal.jpg', galleryImageUrls: ['/images/pongal.jpg'], imageAltText: 'Ghee-tempered ven pongal with pepper, cashews, and coconut chutney', calories: 340 },
    { id: 'fd-poori', code: 'POORI', name: 'Poori Masala', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 60, servingUnit: 'plate', hasRecipe: false, isAvailable: true, primaryImageUrl: '/images/poori.jpg', galleryImageUrls: ['/images/poori.jpg'], imageAltText: 'Puffed golden poori served with spiced potato masala', calories: 420 },
    { id: 'fd-vegmeal', code: 'VEG-MEAL', name: 'South Indian Veg Meals', category: 'COMBO_MEAL', dietaryType: 'VEG', basePrice: 125, servingUnit: 'thali', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/veg-meals.jpg', galleryImageUrls: ['/images/veg-meals.jpg'], imageAltText: 'Complete banana-leaf style corporate vegetarian meals thali', calories: 640 },
    { id: 'fd-biryani', code: 'CHK-BIRYANI', name: 'Chicken Dum Biryani', category: 'BIRYANI', dietaryType: 'NON_VEG', basePrice: 185, servingUnit: 'box', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chicken-biryani.jpg', galleryImageUrls: ['/images/chicken-biryani.jpg'], imageAltText: 'Aromatic basmati chicken dum biryani with raita and salna', calories: 720 },
    { id: 'fd-chapati', code: 'CHAPATI', name: 'Chapati & Veg Kurma', category: 'BREAD', dietaryType: 'VEG', basePrice: 95, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chapati-kurma.jpg', galleryImageUrls: ['/images/chapati-kurma.jpg'], imageAltText: 'Soft whole-wheat chapatis with rich mixed vegetable kurma', calories: 410 },
    { id: 'fd-chkcurry', code: 'CHK-CURRY', name: 'Spicy Chicken Curry', category: 'CURRY', dietaryType: 'NON_VEG', basePrice: 145, servingUnit: 'bowl', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chicken-curry.jpg', galleryImageUrls: ['/images/chicken-curry.jpg'], imageAltText: 'Rich South Indian spiced chicken curry garnished with coriander', calories: 480 },
  ];

  readonly menus: MenuRecord[] = [
    { id: 'mn-abc-bf', companyId: 'cmp-abc', name: 'ABC Breakfast Classic', serviceDate: '2026-12-28', mealType: 'BREAKFAST', expectedQty: 480, pricePerMeal: 68, status: 'PUBLISHED', foodItemIds: ['fd-idli', 'fd-pongal'] },
    { id: 'mn-abc-ln', companyId: 'cmp-abc', name: 'ABC Executive Veg Lunch', serviceDate: '2026-12-28', mealType: 'LUNCH', expectedQty: 560, pricePerMeal: 135, status: 'PUBLISHED', foodItemIds: ['fd-vegmeal'] },
    { id: 'mn-abc-dn', companyId: 'cmp-abc', name: 'ABC Light Dinner', serviceDate: '2026-12-28', mealType: 'DINNER', expectedQty: 320, pricePerMeal: 120, status: 'DRAFT', foodItemIds: ['fd-chapati'] },
    { id: 'mn-xyz-bf', companyId: 'cmp-xyz', name: 'XYZ Shift-A Breakfast', serviceDate: '2026-12-28', mealType: 'BREAKFAST', expectedQty: 920, pricePerMeal: 58, status: 'PUBLISHED', foodItemIds: ['fd-poori', 'fd-dosa'] },
    { id: 'mn-xyz-ln', companyId: 'cmp-xyz', name: 'XYZ Feast Lunch', serviceDate: '2026-12-28', mealType: 'LUNCH', expectedQty: 1050, pricePerMeal: 115, status: 'PUBLISHED', foodItemIds: ['fd-biryani'] },
    { id: 'mn-xyz-dn', companyId: 'cmp-xyz', name: 'XYZ Night Shift Dinner', serviceDate: '2026-12-28', mealType: 'DINNER', expectedQty: 680, pricePerMeal: 108, status: 'PUBLISHED', foodItemIds: ['fd-dosa', 'fd-chkcurry'] },
  ];

  readonly inventory: InventoryRecord[] = [
    { id: 'inv-rice', sku: 'INV-RICE-01', name: 'Sona Masoori Rice', category: 'GRAINS', unit: 'kg', currentQuantity: 420, minimumQuantity: 150, reorderQuantity: 500, unitCost: 58, expiryDate: '2027-06-30', imageUrl: '/images/veg-meals.jpg' },
    { id: 'inv-onion', sku: 'INV-ONION-01', name: 'Red Onion', category: 'VEGETABLES', unit: 'kg', currentQuantity: 48, minimumQuantity: 80, reorderQuantity: 200, unitCost: 32, expiryDate: '2027-01-10', imageUrl: '/images/veg-meals.jpg' },
    { id: 'inv-tomato', sku: 'INV-TOMATO-01', name: 'Farm Fresh Tomato', category: 'VEGETABLES', unit: 'kg', currentQuantity: 35, minimumQuantity: 60, reorderQuantity: 180, unitCost: 28, expiryDate: '2027-01-03', imageUrl: '/images/veg-meals.jpg' },
    { id: 'inv-chicken', sku: 'INV-CHK-01', name: 'Fresh Chicken (Curry Cut)', category: 'MEAT_POULTRY', unit: 'kg', currentQuantity: 92, minimumQuantity: 120, reorderQuantity: 250, unitCost: 225, expiryDate: '2026-12-30', imageUrl: '/images/chicken-curry.jpg' },
    { id: 'inv-oil', sku: 'INV-OIL-01', name: 'Refined Sunflower Oil', category: 'OILS', unit: 'L', currentQuantity: 110, minimumQuantity: 40, reorderQuantity: 120, unitCost: 142, expiryDate: '2027-08-15' },
    { id: 'inv-lpg', sku: 'INV-LPG-01', name: 'Commercial LPG Cylinder (19kg)', category: 'FUEL_LPG', unit: 'cyl', currentQuantity: 6, minimumQuantity: 10, reorderQuantity: 15, unitCost: 1790 },
  ];

  readonly recipes: RecipeRecord[] = [
    {
      id: 'rcp-biryani',
      foodItemId: 'fd-biryani',
      name: 'Chicken Dum Biryani (Corporate Bulk)',
      version: 2,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 45,
      cookTimeMinutes: 75,
      kitchenStation: 'BIRYANI_DUM',
      targetFoodCostPct: 38,
      allergens: ['Dairy'],
      chefNotes: 'Use aged basmati/sona masoori rice soaked 30 mins. Seal handi with dough rim for authentic dum aroma.',
      instructions: [
        'Marinate curry-cut chicken with curd, ginger-garlic paste, chili powder, turmeric, and garam masala for 40 minutes.',
        'Slice red onions evenly and fry in sunflower oil until crisp golden brown; drain half for layering garnish.',
        'Par-boil soaked rice with whole spices to 70% doneness and drain thoroughly.',
        'Layer spiced chicken masala base, par-boiled rice, fried onions, mint, and coriander in heavy-bottom handi.',
        'Seal lid and cook on low dum flame for 35 minutes; rest 15 minutes before portioning into insulated hot-boxes.',
      ],
      items: [
        { inventoryItemId: 'inv-rice', itemName: 'Sona Masoori Rice', quantityPerYield: 14, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-chicken', itemName: 'Fresh Chicken (Curry Cut)', quantityPerYield: 18, unit: 'kg', wastageBufferPercent: 8 },
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', quantityPerYield: 9, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-tomato', itemName: 'Farm Fresh Tomato', quantityPerYield: 7, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 4, unit: 'L', wastageBufferPercent: 3 },
      ],
      updatedAt: '2026-12-26T10:30:00.000Z',
    },
    {
      id: 'rcp-vegmeal',
      foodItemId: 'fd-vegmeal',
      name: 'South Indian Veg Meals Thali',
      version: 1,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 40,
      cookTimeMinutes: 60,
      kitchenStation: 'HOT_KITCHEN',
      targetFoodCostPct: 32,
      allergens: [],
      chefNotes: 'Hold sambar at 75°C in insulated cambros. Dispatch poriyal separately to avoid sogginess.',
      instructions: [
        'Wash and steam rice in industrial boiler in 2 batches for fluffy separate grains.',
        'Prepare sambar base with sautéed onion, tomato, seasonal vegetables, and freshly ground sambar masala.',
        'Temper oil with mustard, fenugreek, dry red chili, and curry leaves; fold into sambar before sealing.',
        'Portion rice, sambar, rasam, poriyal, curd, and crisp accompaniments per thali standard.',
      ],
      items: [
        { inventoryItemId: 'inv-rice', itemName: 'Sona Masoori Rice', quantityPerYield: 15, unit: 'kg', wastageBufferPercent: 4 },
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-tomato', itemName: 'Farm Fresh Tomato', quantityPerYield: 8, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 3, unit: 'L', wastageBufferPercent: 3 },
      ],
      updatedAt: '2026-12-24T08:15:00.000Z',
    },
    {
      id: 'rcp-idli',
      foodItemId: 'fd-idli',
      name: 'Soft Idli & Hotel Sambar',
      version: 1,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 25,
      cookTimeMinutes: 20,
      kitchenStation: 'TIFFIN',
      targetFoodCostPct: 28,
      allergens: [],
      chefNotes: 'Ferment batter 10–12 hours at 28–30°C. Steam 11 minutes per rack for pillowy texture.',
      instructions: [
        'Grease commercial idli racks lightly with sunflower oil.',
        'Pour fermented batter three-quarter full into moulds and steam 11 minutes under steady pressure.',
        'Prepare tiffin sambar with diced tomato, shallots, and roasted spice blend.',
        'Serve 3 idlis per plate with hot sambar and fresh chutney.',
      ],
      items: [
        { inventoryItemId: 'inv-rice', itemName: 'Sona Masoori Rice', quantityPerYield: 9, unit: 'kg', wastageBufferPercent: 3 },
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', quantityPerYield: 4, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-tomato', itemName: 'Farm Fresh Tomato', quantityPerYield: 5, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 1.5, unit: 'L', wastageBufferPercent: 2 },
      ],
      updatedAt: '2026-12-20T06:00:00.000Z',
    },
    {
      id: 'rcp-dosa',
      foodItemId: 'fd-dosa',
      name: 'Crispy Masala Dosa',
      version: 1,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 30,
      cookTimeMinutes: 35,
      kitchenStation: 'TIFFIN',
      targetFoodCostPct: 30,
      allergens: [],
      chefNotes: 'Season cast-iron tawa at 195°C. Keep potato masala moist for smooth spreading.',
      instructions: [
        'Sauté sliced red onion and spices in sunflower oil for potato masala filling.',
        'Spread thin dosa batter evenly on hot tawa and drizzle oil around edges.',
        'Add portioned filling, fold crisply, and dispatch live or hot-packed.',
      ],
      items: [
        { inventoryItemId: 'inv-rice', itemName: 'Sona Masoori Rice', quantityPerYield: 10, unit: 'kg', wastageBufferPercent: 4 },
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 3.5, unit: 'L', wastageBufferPercent: 4 },
      ],
      updatedAt: '2026-12-21T07:00:00.000Z',
    },
    {
      id: 'rcp-chkcurry',
      foodItemId: 'fd-chkcurry',
      name: 'Spicy South Indian Chicken Curry',
      version: 1,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 30,
      cookTimeMinutes: 50,
      kitchenStation: 'GRAVY',
      targetFoodCostPct: 40,
      allergens: [],
      chefNotes: 'Brown onions deeply for rich amber color without artificial coloring.',
      instructions: [
        'Heat oil in tilt-pan, sauté sliced onions till deep golden.',
        'Add ground tomatoes and spices; cook till oil separates cleanly.',
        'Fold in curry-cut chicken, sear 10 mins, add warm stock, and simmer until tender.',
      ],
      items: [
        { inventoryItemId: 'inv-chicken', itemName: 'Fresh Chicken (Curry Cut)', quantityPerYield: 20, unit: 'kg', wastageBufferPercent: 6 },
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', quantityPerYield: 8, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-tomato', itemName: 'Farm Fresh Tomato', quantityPerYield: 7, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 4, unit: 'L', wastageBufferPercent: 3 },
      ],
      updatedAt: '2026-12-22T09:00:00.000Z',
    },
    {
      id: 'rcp-pongal',
      foodItemId: 'fd-pongal',
      name: 'Ghee Ven Pongal & Chutney',
      version: 1,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 20,
      cookTimeMinutes: 35,
      kitchenStation: 'TIFFIN',
      targetFoodCostPct: 29,
      allergens: ['Dairy', 'Tree Nuts'],
      chefNotes: 'Slow-roast moong dal slightly for nutty aroma; temper pepper, cumin & cashews right before service.',
      instructions: [
        'Cook washed rice and moong dal in pressure boiler with water and turmeric until soft mash consistency.',
        'Heat ghee/oil tempering with crushed black pepper, cumin seeds, ginger, cashews, and curry leaves.',
        'Fold tempering into hot pongal and adjust consistency with warm water.',
      ],
      items: [
        { inventoryItemId: 'inv-rice', itemName: 'Sona Masoori Rice', quantityPerYield: 11, unit: 'kg', wastageBufferPercent: 3 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 2.5, unit: 'L', wastageBufferPercent: 2 },
      ],
      updatedAt: '2026-12-21T06:30:00.000Z',
    },
    {
      id: 'rcp-chapati',
      foodItemId: 'fd-chapati',
      name: 'Whole-Wheat Chapati & Veg Kurma',
      version: 1,
      status: 'PUBLISHED',
      yieldServings: 100,
      prepTimeMinutes: 35,
      cookTimeMinutes: 40,
      kitchenStation: 'BREAD_GRILL',
      targetFoodCostPct: 33,
      allergens: ['Gluten'],
      chefNotes: 'Rest kneaded dough 20 mins covered with damp cloth for soft layered chapatis.',
      instructions: [
        'Roll dough balls evenly on commercial sheeting machine and roast on dry tawa.',
        'Prepare mixed vegetable kurma base with sautéed onion, tomato, coconut paste, and whole spices.',
        'Stack chapatis in cloth-lined hot boxes; pack kurma separately.',
      ],
      items: [
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-tomato', itemName: 'Farm Fresh Tomato', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
        { inventoryItemId: 'inv-oil', itemName: 'Refined Sunflower Oil', quantityPerYield: 2.8, unit: 'L', wastageBufferPercent: 3 },
      ],
      updatedAt: '2026-12-23T08:00:00.000Z',
    },
  ];

  readonly stockMovements: StockMovementRecord[] = [];
  readonly suppliers: SupplierRecord[] = [
    { id: 'sup-1', code: 'SUP-KAVERI', name: 'Kaveri Agro & Fresh Supplies', category: 'GRAINS_VEG', contactName: 'Karthik Subramanian', contactEmail: 'orders@kaveriagro.in', rating: 4.7, paymentTermsDays: 15 },
    { id: 'sup-2', code: 'SUP-FARM', name: 'Deccan Poultry Farms', category: 'MEAT_POULTRY', contactName: 'Vikram Reddy', contactEmail: 'dispatch@deccanfarms.in', rating: 4.5, paymentTermsDays: 7 },
    { id: 'sup-3', code: 'SUP-GAS', name: 'Bharath Industrial Fuels', category: 'FUEL_LPG', contactName: 'Manoj Pillai', contactEmail: 'gas@bharathfuels.in', rating: 4.8, paymentTermsDays: 10 },
  ];

  readonly purchaseRequests: PurchaseRequestRecord[] = [
    {
      id: 'pr-1001',
      requestNumber: 'PR-2026-1001',
      source: 'EVENT_SHORTAGE',
      status: 'PENDING_APPROVAL',
      neededByDate: '2026-12-29',
      totalEstimatedAmount: 38240,
      items: [
        { inventoryItemId: 'inv-onion', itemName: 'Red Onion', requestedQty: 140, unit: 'kg', estimatedUnitPrice: 32 },
        { inventoryItemId: 'inv-chicken', itemName: 'Fresh Chicken (Curry Cut)', requestedQty: 150, unit: 'kg', estimatedUnitPrice: 225 },
      ],
      createdAt: '2026-12-28T06:30:00.000Z',
    },
  ];

  readonly mealCounts: MealCountRecord[] = [
    { id: 'mc-1', companyId: 'cmp-abc', menuId: 'mn-abc-ln', serviceDate: '2026-12-28', mealType: 'LUNCH', plannedCount: 560, actualCount: 575, approvedCount: 575, contractCount: 520, status: 'APPROVED', requiresApproval: false },
    { id: 'mc-2', companyId: 'cmp-xyz', menuId: 'mn-xyz-ln', serviceDate: '2026-12-28', mealType: 'LUNCH', plannedCount: 1050, actualCount: 1185, contractCount: 1050, status: 'PENDING_APPROVAL', requiresApproval: true },
  ];

  readonly productionPlans: ProductionPlanRecord[] = [];
  readonly wastageLogs: WastageRecord[] = [
    { id: 'wst-1', serviceDate: '2026-12-27', foodItemName: 'Chicken Dum Biryani', preparedQty: 180, wastedQty: 7.4, wastagePercent: 4.11, estimatedCost: 5920, reason: 'Over-estimated Shift B turnout' },
    { id: 'wst-2', serviceDate: '2026-12-26', foodItemName: 'South Indian Veg Meals', preparedQty: 140, wastedQty: 3.1, wastagePercent: 2.21, estimatedCost: 1420, reason: 'Minor surplus buffer' },
  ];

  readonly employees: EmployeeRecord[] = [
    { id: 'emp-1', employeeCode: 'EMP-001', fullName: 'Murugan Selvam', designation: 'Executive Head Chef', department: 'KITCHEN', locationId: 'loc-abc-1', phone: '+91 98401 11220', email: 'murugan@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'MORNING', monthlySalary: 58000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'HDFC Bank', bankAccountNumber: '50100482910011', bankIfsc: 'HDFC0001245', panNumber: 'ABCDE1234F', uanNumber: '100912345601', joinedAt: '2024-03-10', attendanceRatePct: 98, status: 'ACTIVE' },
    { id: 'emp-2', employeeCode: 'EMP-002', fullName: 'Anitha Krishnan', designation: 'Nutrition & Menu Lead', department: 'CULINARY', locationId: 'loc-abc-1', phone: '+91 98401 22334', email: 'anitha@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 46000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'ICICI Bank', bankAccountNumber: '000901552310', bankIfsc: 'ICIC0000009', panNumber: 'BCDEF2345G', uanNumber: '100912345602', joinedAt: '2024-06-01', attendanceRatePct: 96, status: 'ACTIVE' },
    { id: 'emp-3', employeeCode: 'EMP-003', fullName: 'Senthil Nathan', designation: 'Site Supervisor (ABC)', department: 'OPERATIONS', locationId: 'loc-abc-1', phone: '+91 98401 33445', email: 'senthil@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'MORNING', monthlySalary: 34000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'State Bank of India', bankAccountNumber: '30912837465', bankIfsc: 'SBIN0004122', panNumber: 'CDEFG3456H', uanNumber: '100912345603', joinedAt: '2024-08-15', attendanceRatePct: 94, status: 'ACTIVE' },
    { id: 'emp-4', employeeCode: 'EMP-004', fullName: 'Deepa Sundaram', designation: 'Store & Inventory Officer', department: 'SUPPLY_CHAIN', locationId: 'loc-xyz-1', phone: '+91 98401 44556', email: 'deepa@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 32000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'Axis Bank', bankAccountNumber: '918010023912831', bankIfsc: 'UTIB0000421', panNumber: 'DEFGH4567J', uanNumber: '100912345604', joinedAt: '2025-01-05', attendanceRatePct: 100, status: 'ACTIVE' },
    { id: 'emp-5', employeeCode: 'EMP-005', fullName: 'Karthik Raja', designation: 'Sous Chef (Biryani & Bulk)', department: 'KITCHEN', locationId: 'loc-xyz-1', phone: '+91 98401 55667', email: 'karthik.r@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'MORNING', monthlySalary: 20500, basicPct: 55, hraPct: 15, conveyanceFixed: 1200, pfApplicable: true, esiApplicable: true, bankName: 'Indian Bank', bankAccountNumber: '6201928374', bankIfsc: 'IDIB000S012', uanNumber: '100912345605', esiNumber: '51001234560000501', joinedAt: '2025-02-12', attendanceRatePct: 92, status: 'ACTIVE' },
    { id: 'emp-6', employeeCode: 'EMP-006', fullName: 'Lakshmi Narayanan', designation: 'Catering Assistant (Shift B)', department: 'KITCHEN', locationId: 'loc-xyz-1', phone: '+91 98401 66778', employmentType: 'FULL_TIME', shift: 'AFTERNOON', monthlySalary: 16500, basicPct: 60, hraPct: 15, conveyanceFixed: 1000, pfApplicable: true, esiApplicable: true, bankName: 'Canara Bank', bankAccountNumber: '2840101005123', bankIfsc: 'CNRB0002840', uanNumber: '100912345606', esiNumber: '51001234560000601', joinedAt: '2025-04-01', attendanceRatePct: 95, status: 'ACTIVE' },
    { id: 'emp-7', employeeCode: 'EMP-007', fullName: 'Vignesh Kumar', designation: 'Payroll & Accounts Executive', department: 'FINANCE', locationId: 'loc-abc-1', phone: '+91 98401 77889', email: 'vignesh@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 38000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'HDFC Bank', bankAccountNumber: '50100482910077', bankIfsc: 'HDFC0001245', panNumber: 'EFGHI5678K', uanNumber: '100912345607', joinedAt: '2024-11-01', attendanceRatePct: 99, status: 'ACTIVE' },
    { id: 'emp-8', employeeCode: 'EMP-008', fullName: 'Meenakshi Devi', designation: 'Corporate Sales & CRM Lead', department: 'SALES_CRM', locationId: 'loc-abc-1', phone: '+91 98401 88990', email: 'meenakshi@annapoorna-erp.com', employmentType: 'FULL_TIME', shift: 'GENERAL', monthlySalary: 44000, basicPct: 50, hraPct: 20, conveyanceFixed: 1600, pfApplicable: true, esiApplicable: false, bankName: 'ICICI Bank', bankAccountNumber: '000901552388', bankIfsc: 'ICIC0000009', panNumber: 'FGHIJ6789L', uanNumber: '100912345608', joinedAt: '2024-09-20', attendanceRatePct: 97, status: 'ACTIVE' },
  ];

  readonly expenses: ExpenseRecord[] = [
    { id: 'exp-1', companyId: 'cmp-xyz', category: 'FUEL_LPG', description: 'Refill of 12 commercial 19kg cylinders', amount: 21480, expenseDate: '2026-12-27', status: 'APPROVED' },
    { id: 'exp-2', category: 'LOGISTICS', description: 'Insulated hot-case van diesel & maintenance', amount: 18500, expenseDate: '2026-12-26', status: 'APPROVED' },
    { id: 'exp-3', companyId: 'cmp-abc', category: 'PACKAGING', description: 'Biodegradable meal trays (5,000 units)', amount: 24000, expenseDate: '2026-12-25', status: 'SUBMITTED' },
  ];

  readonly invoices: InvoiceRecord[] = [
    { id: 'invce-1', invoiceNumber: 'INV-2026-0412', companyId: 'cmp-abc', billingPeriodStart: '2026-12-01', billingPeriodEnd: '2026-12-31', dueDate: '2027-01-30', subtotal: 1409523.81, taxPercent: 5, taxAmount: 70476.19, totalAmount: 1480000, paidAmount: 980000, status: 'PARTIAL', requiresApproval: true, ruleVersion: 1 },
    { id: 'invce-2', invoiceNumber: 'INV-2026-0413', companyId: 'cmp-xyz', billingPeriodStart: '2026-12-01', billingPeriodEnd: '2026-12-31', dueDate: '2027-01-15', subtotal: 1828571.43, taxPercent: 5, taxAmount: 91428.57, totalAmount: 1920000, paidAmount: 1920000, status: 'PAID', requiresApproval: true, ruleVersion: 1 },
    { id: 'invce-3', invoiceNumber: 'INV-2026-0414', companyId: 'cmp-nova', billingPeriodStart: '2026-12-01', billingPeriodEnd: '2026-12-31', dueDate: '2027-01-30', subtotal: 819047.62, taxPercent: 5, taxAmount: 40952.38, totalAmount: 860000, paidAmount: 0, status: 'PENDING_APPROVAL', requiresApproval: true, ruleVersion: 1 },
  ];

  readonly payments: PaymentRecord[] = [
    { id: 'pay-1', paymentNumber: 'PAY-2026-0891', companyId: 'cmp-xyz', invoiceId: 'invce-2', amount: 1920000, paymentMethod: 'BANK_TRANSFER', paymentDate: '2026-12-24' },
    { id: 'pay-2', paymentNumber: 'PAY-2026-0892', companyId: 'cmp-abc', invoiceId: 'invce-1', amount: 980000, paymentMethod: 'BANK_TRANSFER', paymentDate: '2026-12-20' },
  ];

  readonly ledgerAccounts: LedgerAccountRecord[] = [
    { code: '1000', name: 'Cash & Bank', type: 'ASSET', balance: 2900000 },
    { code: '1200', name: 'Accounts Receivable', type: 'ASSET', balance: 1360000 },
    { code: '4000', name: 'Catering Revenue', type: 'REVENUE', balance: 4260000 },
    { code: '5000', name: 'Food & Ingredient Cost', type: 'EXPENSE', balance: 2060000 },
    { code: '5100', name: 'Labor & Salaries', type: 'EXPENSE', balance: 685000 },
    { code: '5200', name: 'Utilities, LPG & Overhead', type: 'EXPENSE', balance: 245000 },
  ];

  readonly notifications: NotificationRecord[] = [
    { id: 'ntf-1', severity: 'WARNING', title: 'Low Stock Alert: Red Onion & Tomato', message: 'Red Onion (48 kg) and Tomato (35 kg) are below minimum thresholds.', read: false, createdAt: '2026-12-28T07:10:00.000Z' },
    { id: 'ntf-2', severity: 'CRITICAL', title: 'XYZ Meal Count Overage Approval Required', message: 'Lunch count 1,185 exceeds contract baseline 1,050 by 12.9%.', read: false, createdAt: '2026-12-28T08:05:00.000Z' },
    { id: 'ntf-3', severity: 'INFO', title: 'Contract Expiring Soon: XYZ Manufacturing', message: 'CTR-XYZ-2026-01 expires in 18 days. Schedule renewal review.', read: false, createdAt: '2026-12-28T06:00:00.000Z' },
  ];

  addRecipe(input: Omit<RecipeRecord, 'id' | 'version' | 'updatedAt'>): RecipeRecord {
    const record: RecipeRecord = {
      ...input,
      id: `rcp_${crypto.randomUUID().slice(0, 8)}`,
      version: 1,
      updatedAt: new Date().toISOString(),
    };
    this.recipes.unshift(record);
    const food = this.foodItems.find((f) => f.id === input.foodItemId);
    if (food) food.hasRecipe = true;
    return record;
  }

  updateRecipe(id: string, input: Partial<Omit<RecipeRecord, 'id' | 'version' | 'updatedAt'>>): RecipeRecord | null {
    const idx = this.recipes.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    const prev = this.recipes[idx];
    const updated: RecipeRecord = {
      ...prev,
      ...input,
      version: prev.version + 1,
      updatedAt: new Date().toISOString(),
    };
    this.recipes[idx] = updated;
    const food = this.foodItems.find((f) => f.id === updated.foodItemId);
    if (food) food.hasRecipe = true;
    return updated;
  }

  deleteRecipe(id: string): RecipeRecord | null {
    const idx = this.recipes.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    const [removed] = this.recipes.splice(idx, 1);
    const stillLinked = this.recipes.some((r) => r.foodItemId === removed.foodItemId);
    const food = this.foodItems.find((f) => f.id === removed.foodItemId);
    if (food && !stillLinked) food.hasRecipe = false;
    return removed;
  }

  scaleRecipe(id: string, servings: number) {
    const recipe = this.recipes.find((r) => r.id === id);
    if (!recipe) return null;
    const factor = servings / Math.max(1, recipe.yieldServings);
    const lines = recipe.items.map((item) => {
      const inv = this.inventory.find((i) => i.id === item.inventoryItemId);
      const baseQty = Math.round(item.quantityPerYield * factor * 100) / 100;
      const requiredQty = Math.round(baseQty * (1 + item.wastageBufferPercent / 100) * 100) / 100;
      const availableQty = inv?.currentQuantity ?? 0;
      const unitCost = inv?.unitCost ?? 0;
      return {
        ...item,
        baseQty,
        requiredQty,
        availableQty,
        shortageQty: Math.max(0, Math.round((requiredQty - availableQty) * 100) / 100),
        unitCost,
        lineCost: Math.round(requiredQty * unitCost * 100) / 100,
      };
    });
    const totalBatchCost = Math.round(lines.reduce((s, l) => s + l.lineCost, 0) * 100) / 100;
    const costPerServing = Math.round((totalBatchCost / Math.max(1, servings)) * 100) / 100;
    return { recipe, servings, totalBatchCost, costPerServing, lines };
  }

  calculateDemandForMenu(menuId: string | undefined, servings: number) {
    const menu = this.menus.find((m) => m.id === menuId);
    const targetFoodIds = menu?.foodItemIds ?? ['fd-vegmeal'];
    const demand = new Map<string, { inventoryItemId: string; itemName: string; requiredQty: number; unit: string; availableQty: number; shortageQty: number; unitCost: number }>();

    for (const foodId of targetFoodIds) {
      const recipe = this.recipes.find((r) => r.foodItemId === foodId);
      if (!recipe) continue;
      const factor = servings / recipe.yieldServings;
      for (const item of recipe.items) {
        const inv = this.inventory.find((i) => i.id === item.inventoryItemId);
        const rawQty = item.quantityPerYield * factor * (1 + item.wastageBufferPercent / 100);
        const rounded = Math.round(rawQty * 100) / 100;
        const existing = demand.get(item.inventoryItemId);
        const totalReq = (existing?.requiredQty ?? 0) + rounded;
        const availableQty = inv?.currentQuantity ?? 0;
        demand.set(item.inventoryItemId, {
          inventoryItemId: item.inventoryItemId,
          itemName: item.itemName,
          requiredQty: Math.round(totalReq * 100) / 100,
          unit: item.unit,
          availableQty,
          shortageQty: Math.max(0, Math.round((totalReq - availableQty) * 100) / 100),
          unitCost: inv?.unitCost ?? 0,
        });
      }
    }
    return Array.from(demand.values());
  }

  recordStockMovement(input: {
    inventoryItemId: string;
    movementType: StockMovementRecord['movementType'];
    quantity: number;
    idempotencyKey?: string;
    referenceType?: string;
    referenceId?: string;
  }) {
    if (input.idempotencyKey && this.stockMovements.some((m) => m.idempotencyKey === input.idempotencyKey)) {
      return { deduplicated: true as const, movement: this.stockMovements.find((m) => m.idempotencyKey === input.idempotencyKey)! };
    }
    const item = this.inventory.find((i) => i.id === input.inventoryItemId);
    if (!item) return null;

    const isOut = input.movementType === 'OUT_PRODUCTION' || input.movementType === 'OUT_WASTAGE' || input.movementType === 'ADJUSTMENT_OUT';
    item.currentQuantity = Math.max(0, Math.round((item.currentQuantity + (isOut ? -input.quantity : input.quantity)) * 100) / 100);
    const movement: StockMovementRecord = {
      id: `stk_${crypto.randomUUID().slice(0, 8)}`,
      inventoryItemId: input.inventoryItemId,
      movementType: input.movementType,
      quantity: input.quantity,
      balanceAfter: item.currentQuantity,
      idempotencyKey: input.idempotencyKey,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      createdAt: new Date().toISOString(),
    };
    this.stockMovements.unshift(movement);
    return { deduplicated: false as const, movement };
  }

  computePnL() {
    const revenue = this.invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const foodCost = this.companies.reduce((sum, c) => sum + c.monthlyFoodCost, 0);
    const laborCost = this.employees.reduce((sum, e) => sum + e.monthlySalary, 0) * 4.2;
    const overheadExpenses = this.expenses.reduce((sum, e) => sum + e.amount, 0);
    const wastageCost = this.wastageLogs.reduce((sum, w) => sum + w.estimatedCost, 0);
    const totalCost = foodCost + laborCost + overheadExpenses + wastageCost;
    const netProfit = Math.round((revenue - totalCost) * 100) / 100;
    const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 10000) / 100 : 0;
    return { revenue, foodCost, laborCost: Math.round(laborCost), overheadExpenses, wastageCost, netProfit, marginPct };
  }

  addNotification(severity: NotificationRecord['severity'], title: string, message: string) {
    this.notifications.unshift({
      id: `ntf_${crypto.randomUUID().slice(0, 8)}`,
      severity,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    });
  }
}
