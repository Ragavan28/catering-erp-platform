import { z } from 'zod';
import { decimalStringSchema, isoDateSchema } from './common.js';

export const mealTypeSchema = z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS']);
export type MealType = z.infer<typeof mealTypeSchema>;

export const dietaryTypeSchema = z.enum(['VEG', 'NON_VEG', 'EGG', 'VEGAN']);
export type DietaryType = z.infer<typeof dietaryTypeSchema>;

export const createCompanySchema = z.object({
  code: z.string().regex(/^[A-Z0-9_-]{2,20}$/),
  name: z.string().min(2).max(160),
  industry: z.string().max(100).optional(),
  contactName: z.string().max(120).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().max(30).optional(),
  taxId: z.string().max(50).optional(),
  logoUrl: z.string().optional(),
  coverImageUrl: z.string().optional(),
  billingCurrency: z.string().default('INR'),
  paymentTermsDays: z.number().int().min(0).max(180).default(30),
  customAttributes: z.record(z.unknown()).default({}),
});

export const createLocationSchema = z.object({
  companyId: z.string(),
  code: z.string().regex(/^[A-Z0-9_-]{2,24}$/),
  name: z.string().min(2).max(160),
  address: z.string().min(4),
  city: z.string().min(2),
  state: z.string().min(2),
  country: z.string().default('India'),
  capacity: z.number().int().positive().default(250),
  imageUrl: z.string().optional(),
  kitchenImageUrl: z.string().optional(),
  customAttributes: z.record(z.unknown()).default({}),
});

export const createContractSchema = z.object({
  companyId: z.string(),
  locationId: z.string().optional(),
  contractNumber: z.string().min(3),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  breakfastRate: decimalStringSchema.default(65),
  lunchRate: decimalStringSchema.default(120),
  dinnerRate: decimalStringSchema.default(110),
  snacksRate: decimalStringSchema.default(40),
  minDailyMeals: z.number().int().nonnegative().default(100),
  maxDailyMeals: z.number().int().positive().default(1000),
  overageApprovalThresholdPct: z.number().min(0).max(100).default(10),
  billingCycle: z.enum(['DAILY', 'WEEKLY', 'BIWEEKLY', 'MONTHLY']).default('MONTHLY'),
  taxPercent: z.number().min(0).max(50).default(5),
  customAttributes: z.record(z.unknown()).default({}),
});

export const createFoodItemSchema = z.object({
  code: z.string().regex(/^[A-Z0-9_-]{2,30}$/),
  name: z.string().min(2).max(120),
  category: z.enum([
    'TIFFIN',
    'RICE',
    'CURRY',
    'BREAD',
    'COMBO_MEAL',
    'BIRYANI',
    'SNACK',
    'DESSERT',
    'BEVERAGE',
  ]),
  dietaryType: dietaryTypeSchema,
  basePrice: decimalStringSchema,
  servingUnit: z.string().default('plate'),
  calories: z.number().int().nonnegative().optional(),
  prepTimeMinutes: z.number().int().nonnegative().default(25),
  description: z.string().max(600).optional(),
  isAvailable: z.boolean().default(true),
  primaryImageUrl: z.string().optional(),
  galleryImageUrls: z.array(z.string()).default([]),
  imageAltText: z.string().optional(),
  customAttributes: z.record(z.unknown()).default({}),
});

export const createMenuSchema = z.object({
  companyId: z.string(),
  locationId: z.string().optional(),
  name: z.string().min(2).max(160),
  serviceDate: isoDateSchema,
  mealType: mealTypeSchema,
  expectedQty: z.number().int().nonnegative().default(100),
  pricePerMeal: decimalStringSchema,
  status: z.enum(['DRAFT', 'APPROVED', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  items: z
    .array(
      z.object({
        foodItemId: z.string(),
        portionLabel: z.string().optional(),
        sortOrder: z.number().int().nonnegative().default(0),
      }),
    )
    .default([]),
  customAttributes: z.record(z.unknown()).default({}),
});

export const createRecipeSchema = z.object({
  foodItemId: z.string(),
  name: z.string().min(2),
  yieldServings: z.number().int().positive().default(100),
  instructions: z.string().optional(),
  items: z
    .array(
      z.object({
        inventoryItemId: z.string(),
        quantityPerYield: z.number().positive(),
        unit: z.string().default('kg'),
        wastageBufferPercent: z.number().min(0).max(50).default(5),
      }),
    )
    .min(1),
});

export const submitMealCountSchema = z.object({
  companyId: z.string(),
  locationId: z.string().optional(),
  menuId: z.string().optional(),
  contractId: z.string().optional(),
  serviceDate: isoDateSchema,
  mealType: mealTypeSchema,
  plannedCount: z.number().int().nonnegative(),
  actualCount: z.number().int().nonnegative(),
  remarks: z.string().max(400).optional(),
  customAttributes: z.record(z.unknown()).default({}),
});

export const createInventoryItemSchema = z.object({
  sku: z.string().min(2).max(40),
  name: z.string().min(2).max(120),
  category: z.enum(['GRAINS', 'VEGETABLES', 'MEAT_POULTRY', 'DAIRY', 'OILS', 'SPICES', 'FUEL_LPG', 'PACKAGING', 'OTHER']),
  unit: z.string().default('kg'),
  currentQuantity: z.number().nonnegative().default(0),
  minimumQuantity: z.number().nonnegative().default(10),
  reorderQuantity: z.number().nonnegative().default(50),
  unitCost: decimalStringSchema,
  expiryDate: isoDateSchema.optional(),
  imageUrl: z.string().optional(),
  warehouseLocation: z.string().optional(),
});

export const createStockMovementSchema = z.object({
  inventoryItemId: z.string(),
  movementType: z.enum(['IN_GRN', 'OUT_PRODUCTION', 'OUT_WASTAGE', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'RETURN']),
  quantity: z.number().positive(),
  unitCost: decimalStringSchema.optional(),
  referenceType: z.string().optional(),
  referenceId: z.string().optional(),
  notes: z.string().max(400).optional(),
});

export const createSupplierSchema = z.object({
  code: z.string().regex(/^[A-Z0-9_-]{2,20}$/),
  name: z.string().min(2).max(160),
  category: z.string().default('GENERAL'),
  contactName: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  taxId: z.string().optional(),
  logoUrl: z.string().optional(),
  rating: z.number().min(0).max(5).default(4.2),
  paymentTermsDays: z.number().int().min(0).max(180).default(15),
});

export const createPurchaseRequestSchema = z.object({
  companyId: z.string().optional(),
  source: z.enum(['MANUAL', 'RULE_AUTO', 'EVENT_SHORTAGE', 'AI_DRAFT']).default('MANUAL'),
  neededByDate: isoDateSchema,
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        inventoryItemId: z.string(),
        requestedQty: z.number().positive(),
        unit: z.string().default('kg'),
        estimatedUnitPrice: z.number().nonnegative(),
      }),
    )
    .min(1),
});

export const createInvoiceSchema = z.object({
  companyId: z.string(),
  contractId: z.string().optional(),
  billingPeriodStart: isoDateSchema,
  billingPeriodEnd: isoDateSchema,
  dueDate: isoDateSchema,
  taxPercent: z.number().min(0).max(50).default(5),
  notes: z.string().max(500).optional(),
  lines: z
    .array(
      z.object({
        description: z.string(),
        mealType: mealTypeSchema.optional(),
        quantity: z.number().positive(),
        unitPrice: z.number().nonnegative(),
      }),
    )
    .min(1),
});

export const recordPaymentSchema = z.object({
  companyId: z.string(),
  invoiceId: z.string(),
  amount: z.number().positive(),
  paymentMethod: z.enum(['BANK_TRANSFER', 'UPI', 'CHEQUE', 'CASH', 'CARD']),
  referenceNumber: z.string().optional(),
  paymentDate: isoDateSchema,
  notes: z.string().max(400).optional(),
});
