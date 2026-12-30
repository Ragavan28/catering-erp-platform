import { z } from 'zod';
import { isoDateSchema } from './common.js';

// ============================================================================
// INDIVIDUAL MESS PROFILES, CONTRACTS & RATE CARDS
// ============================================================================

export const messServiceTypeSchema = z.enum([
  'INDUSTRIAL_MESS',
  'CORPORATE_CAFE',
  'HOSPITAL_DIETARY',
  'HOSTEL_MESS',
  'SCHOOL_CANTEEN',
]);
export type MessServiceType = z.infer<typeof messServiceTypeSchema>;

export const messDietaryPolicySchema = z.enum([
  'VEG_ONLY',
  'VEG_AND_NON_VEG',
  'DIETARY_STRICT',
  'HALAL_CERTIFIED',
]);
export type MessDietaryPolicy = z.infer<typeof messDietaryPolicySchema>;

export const messContractStatusSchema = z.enum([
  'DRAFT',
  'ACTIVE',
  'EXPIRING_SOON',
  'EXPIRED',
  'RENEWED',
]);
export type MessContractStatus = z.infer<typeof messContractStatusSchema>;

export const depositStatusSchema = z.enum(['PENDING', 'PAID', 'ADJUSTED', 'REFUNDED']);
export type DepositStatus = z.infer<typeof depositStatusSchema>;

export const mealScheduleSlotSchema = z.object({
  enabled: z.boolean().default(true),
  startTime: z.string().default('12:00'),
  endTime: z.string().default('14:30'),
  rate: z.coerce.number().nonnegative().default(100),
});

export const createMessSchema = z.object({
  companyId: z.string().min(1),
  messCode: z.string().min(2).max(24),
  messName: z.string().min(2).max(160),
  address: z.string().max(260).default('Main Campus'),
  city: z.string().min(2).max(80).default('Chennai'),
  state: z.string().default('Tamil Nadu'),
  serviceType: messServiceTypeSchema.default('CORPORATE_CAFE'),
  dietaryPolicy: messDietaryPolicySchema.default('VEG_AND_NON_VEG'),
  seatingCapacity: z.coerce.number().int().positive().default(300),
  supervisorName: z.string().min(2).max(120).default('Site Supervisor'),
  supervisorPhone: z.string().max(30).default('+91 98400 00000'),
  contactName: z.string().max(120).default('Admin'),
  contactPhone: z.string().max(30).default('+91 98400 00000'),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contractNumber: z.string().min(3).max(60),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  billingCycle: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']).default('MONTHLY'),
  paymentTermsDays: z.coerce.number().int().min(0).max(180).default(30),
  taxPercent: z.coerce.number().min(0).max(28).default(5),
  securityDeposit: z.coerce.number().nonnegative().default(0),
  depositStatus: depositStatusSchema.default('PENDING'),
  minDailyMeals: z.coerce.number().int().nonnegative().default(100),
  maxDailyMeals: z.coerce.number().int().positive().default(500),
  overageApprovalThresholdPct: z.coerce.number().min(0).max(100).default(10),
  overageRateMultiplier: z.coerce.number().min(1).max(2.5).default(1.1),
  breakfastRate: z.coerce.number().nonnegative().default(60),
  lunchRate: z.coerce.number().nonnegative().default(120),
  dinnerRate: z.coerce.number().nonnegative().default(110),
  snacksRate: z.coerce.number().nonnegative().default(35),
  specialTerms: z.string().max(1200).default(''),
});

export const renewMessContractSchema = z.object({
  newEndDate: isoDateSchema,
  breakfastRate: z.coerce.number().nonnegative().optional(),
  lunchRate: z.coerce.number().nonnegative().optional(),
  dinnerRate: z.coerce.number().nonnegative().optional(),
  snacksRate: z.coerce.number().nonnegative().optional(),
  notes: z.string().max(400).default('Contract renewed'),
});

export const generateMessBillSchema = z.object({
  billingMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Expected YYYY-MM'),
  dueDate: isoDateSchema.optional(),
  discountAmount: z.coerce.number().nonnegative().default(0),
  notes: z.string().max(500).optional(),
});

// ============================================================================
// ENHANCED PAYMENTS & VENDOR PAYOUTS
// ============================================================================

export const paymentMethodExtendedSchema = z.enum([
  'BANK_TRANSFER',
  'NEFT_RTGS',
  'UPI',
  'CHEQUE',
  'CASH',
  'CARD',
]);
export type PaymentMethodExtended = z.infer<typeof paymentMethodExtendedSchema>;

export const paymentClearanceStatusSchema = z.enum([
  'CLEARED',
  'PENDING_CLEARANCE',
  'BOUNCED',
]);
export type PaymentClearanceStatus = z.infer<typeof paymentClearanceStatusSchema>;

export const recordClientPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  companyId: z.string().min(1),
  messId: z.string().optional(),
  eventBookingId: z.string().optional(),
  amount: z.coerce.number().positive(),
  paymentMethod: paymentMethodExtendedSchema.default('BANK_TRANSFER'),
  referenceNumber: z.string().max(80).default(''),
  paymentDate: isoDateSchema,
  status: paymentClearanceStatusSchema.default('CLEARED'),
  notes: z.string().max(400).default(''),
});

export const recordVendorPaymentSchema = z.object({
  vendorType: z.enum(['SUPPLIER', 'AGENCY', 'OTHER']),
  vendorName: z.string().min(2).max(160),
  referenceDoc: z.string().max(80).default(''),
  eventBookingId: z.string().optional(),
  messId: z.string().optional(),
  amount: z.coerce.number().positive(),
  paymentMethod: paymentMethodExtendedSchema.default('BANK_TRANSFER'),
  referenceNumber: z.string().max(80).default(''),
  paymentDate: isoDateSchema,
  notes: z.string().max(400).default(''),
});

export const businessProfileSchema = z.object({
  businessName: z.string().min(2).max(160).default('Rekha Caters'),
  tagline: z.string().max(200).default('Corporate Mess, Industrial & Wedding Catering ERP'),
  address: z.string().max(300).default('No. 42, OMR Main Road, Sholinganallur, Chennai - 600119'),
  phone: z.string().max(40).default('+91 98400 77880'),
  email: z.string().email().default('billing@rekhacaters.com'),
  gstin: z.string().max(30).default('33AAACR4567F1Z8'),
  fssaiNumber: z.string().max(30).default('12426002001984'),
  panNumber: z.string().max(20).default('AAACR4567F'),
  bankName: z.string().max(120).default('HDFC Bank'),
  accountName: z.string().max(160).default('Rekha Caters'),
  accountNumber: z.string().max(40).default('50200078451290'),
  ifscCode: z.string().max(20).default('HDFC0001245'),
  upiId: z.string().max(80).default('rekhacaters@okhdfcbank'),
  defaultTaxPercent: z.coerce.number().min(0).max(28).default(5),
  invoiceFooterNote: z.string().max(400).default('Thank you for your business! Please quote invoice number on NEFT/UPI transfer.'),
});
export type BusinessProfileDTO = z.infer<typeof businessProfileSchema>;
