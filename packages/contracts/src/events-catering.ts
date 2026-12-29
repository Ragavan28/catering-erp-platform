import { z } from 'zod';
import { isoDateSchema } from './common.js';

// ============================================================================
// EVENT & WEDDING CATERING BOOKINGS (MULTI-FUNCTION SUB-EVENTS)
// ============================================================================

export const eventTypeSchema = z.enum([
  'WEDDING',
  'RECEPTION',
  'ENGAGEMENT',
  'HOUSEWARMING',
  'CORPORATE_EVENT',
  'BIRTHDAY_PARTY',
  'RELIGIOUS_FUNCTION',
  'OTHER',
]);
export type EventType = z.infer<typeof eventTypeSchema>;

export const eventBookingStatusSchema = z.enum([
  'ENQUIRY',
  'QUOTED',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]);
export type EventBookingStatus = z.infer<typeof eventBookingStatusSchema>;

export const subEventShiftSchema = z.enum(['MORNING', 'AFTERNOON', 'EVENING', 'NIGHT', 'FULL_DAY']);
export type SubEventShift = z.infer<typeof subEventShiftSchema>;

export const createSubEventSchema = z.object({
  title: z.string().min(2).max(160),
  eventDate: isoDateSchema,
  shift: subEventShiftSchema.default('AFTERNOON'),
  startTime: z.string().max(10).default('12:00'),
  venueHall: z.string().max(160).default('Main Hall'),
  vegGuests: z.coerce.number().int().nonnegative().default(200),
  nonVegGuests: z.coerce.number().int().nonnegative().default(0),
  ratePerPlate: z.coerce.number().nonnegative().default(350),
  servingStyle: z.enum(['BANANA_LEAF', 'BUFFET', 'PLATED', 'BOX_PACKED', 'LIVE_COUNTER']).default('BANANA_LEAF'),
  foodItemIds: z.array(z.string()).default([]),
  specialNotes: z.string().max(500).default(''),
});

export const createEventBookingSchema = z.object({
  title: z.string().min(2).max(180),
  eventType: eventTypeSchema.default('WEDDING'),
  clientName: z.string().min(2).max(160),
  clientPhone: z.string().min(6).max(30),
  clientEmail: z.string().email().optional().or(z.literal('')),
  venueName: z.string().min(2).max(180),
  city: z.string().min(2).max(80).default('Chennai'),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  advanceReceived: z.coerce.number().nonnegative().default(0),
  taxPercent: z.coerce.number().min(0).max(28).default(5),
  miscCharges: z.coerce.number().nonnegative().default(0),
  leadId: z.string().optional(),
  notes: z.string().max(800).default(''),
  subEvents: z.array(createSubEventSchema).default([]),
});

export const updateEventBookingStatusSchema = z.object({
  status: eventBookingStatusSchema,
  advanceReceived: z.coerce.number().nonnegative().optional(),
});

// ============================================================================
// CROCKERY, VESSELS & EQUIPMENT GATE PASS
// ============================================================================

export const equipmentCategorySchema = z.enum([
  'SERVING_VESSELS',
  'CHAFING_DISHES',
  'PLATES_CUTLERY',
  'COOKING_BULK',
  'FURNITURE',
  'DISPLAY_DECOR',
  'TRANSPORT_HOTBOX',
]);
export type EquipmentCategory = z.infer<typeof equipmentCategorySchema>;

export const createEquipmentItemSchema = z.object({
  code: z.string().min(2).max(30),
  name: z.string().min(2).max(140),
  tamilName: z.string().max(140).optional(),
  category: equipmentCategorySchema.default('SERVING_VESSELS'),
  ownership: z.enum(['OWN', 'RENTED']).default('OWN'),
  totalQuantity: z.coerce.number().int().nonnegative(),
  rentalRatePerEvent: z.coerce.number().nonnegative().default(0),
  replacementCost: z.coerce.number().nonnegative().default(500),
  unit: z.string().default('pcs'),
  storageLocation: z.string().max(100).optional(),
});

export const createEquipmentDispatchSchema = z.object({
  eventBookingId: z.string().min(1),
  vehicleNumber: z.string().max(30).optional(),
  supervisorName: z.string().min(2).max(100),
  dispatchDate: isoDateSchema,
  expectedReturnDate: isoDateSchema,
  notes: z.string().max(400).default(''),
  lines: z.array(
    z.object({
      equipmentItemId: z.string().min(1),
      dispatchedQty: z.coerce.number().int().positive(),
    }),
  ).min(1),
});

export const returnEquipmentDispatchSchema = z.object({
  returnDate: isoDateSchema,
  notes: z.string().max(400).optional(),
  lines: z.array(
    z.object({
      equipmentItemId: z.string().min(1),
      returnedQty: z.coerce.number().int().nonnegative(),
      damagedQty: z.coerce.number().int().nonnegative().default(0),
      missingQty: z.coerce.number().int().nonnegative().default(0),
    }),
  ).min(1),
});

// ============================================================================
// EXTERNAL CATERING AGENCIES & TEMPORARY LABOUR
// ============================================================================

export const agencyCategorySchema = z.enum([
  'SERVING_CREW',
  'HIRED_CHEFS',
  'LIVE_COUNTER',
  'CLEANING_UTILITY',
  'DECOR_SETUP',
  'VALET_TRANSPORT',
]);
export type AgencyCategory = z.infer<typeof agencyCategorySchema>;

export const createCateringAgencySchema = z.object({
  name: z.string().min(2).max(160),
  category: agencyCategorySchema,
  contactPerson: z.string().min(2).max(120),
  phone: z.string().min(6).max(30),
  billingModel: z.enum(['PER_STAFF', 'PER_PLATE', 'FIXED_EVENT']).default('PER_STAFF'),
  defaultRate: z.coerce.number().nonnegative(),
  rating: z.coerce.number().min(1).max(5).default(4.5),
  city: z.string().default('Chennai'),
});

export const assignAgencySchema = z.object({
  eventBookingId: z.string().min(1),
  subEventId: z.string().optional(),
  agencyId: z.string().min(1),
  headcountOrPlates: z.coerce.number().int().positive().default(10),
  agreedRate: z.coerce.number().nonnegative(),
  roleDescription: z.string().max(240).default('Event service crew'),
});
