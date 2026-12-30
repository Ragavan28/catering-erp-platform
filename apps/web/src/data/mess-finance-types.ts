import type {
  BusinessProfileDTO,
  DepositStatus,
  MessContractStatus,
  MessDietaryPolicy,
  MessServiceType,
  PaymentClearanceStatus,
  PaymentMethodExtended,
} from '@catering-erp/contracts';

export interface ClientMessSite {
  id: string;
  companyId: string;
  messCode: string;
  messName: string;
  address: string;
  city: string;
  state: string;
  serviceType: MessServiceType;
  dietaryPolicy: MessDietaryPolicy;
  seatingCapacity: number;
  supervisorName: string;
  supervisorPhone: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  status: MessContractStatus;
  billingCycle: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
  paymentTermsDays: number;
  taxPercent: number;
  securityDeposit: number;
  depositStatus: DepositStatus;
  minDailyMeals: number;
  maxDailyMeals: number;
  overageApprovalThresholdPct: number;
  overageRateMultiplier: number;
  breakfastRate: number;
  lunchRate: number;
  dinnerRate: number;
  snacksRate: number;
  monthlyEstFoodCostPct: number;
  specialTerms: string;
  mealSchedule: {
    BREAKFAST: { enabled: boolean; startTime: string; endTime: string };
    LUNCH: { enabled: boolean; startTime: string; endTime: string };
    DINNER: { enabled: boolean; startTime: string; endTime: string };
    SNACKS: { enabled: boolean; startTime: string; endTime: string };
  };
  documents: Array<{ label: string; ref: string; uploadedAt: string }>;
  renewalHistory: Array<{ version: number; renewedAt: string; previousEndDate: string; newEndDate: string; notes: string }>;
}

export interface ClientInvoiceLine {
  description: string;
  mealType?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface ClientPayment {
  id: string;
  paymentNumber: string;
  companyId: string;
  invoiceId: string;
  invoiceNumber: string;
  messId?: string;
  eventBookingId?: string;
  amount: number;
  paymentMethod: PaymentMethodExtended;
  referenceNumber: string;
  paymentDate: string;
  status: PaymentClearanceStatus;
  notes: string;
  receivedBy: string;
}

export interface ClientVendorPayment {
  id: string;
  payoutNumber: string;
  vendorType: 'SUPPLIER' | 'AGENCY' | 'OTHER';
  vendorName: string;
  referenceDoc: string;
  eventBookingId?: string;
  messId?: string;
  amount: number;
  paymentMethod: PaymentMethodExtended;
  referenceNumber: string;
  paymentDate: string;
  notes: string;
}

export interface ClientSupplier {
  id: string;
  code: string;
  name: string;
  category: string;
  contactName: string;
  phone: string;
  email: string;
  gstin?: string;
  rating: number;
  paymentTermsDays: number;
}

export interface ClientStockMovement {
  id: string;
  inventoryItemId: string;
  itemName: string;
  movementType: 'IN_GRN' | 'OUT_PRODUCTION' | 'OUT_WASTAGE' | 'ADJUSTMENT_IN' | 'ADJUSTMENT_OUT';
  quantity: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
}

export type ClientBusinessProfile = BusinessProfileDTO;
