import crypto from 'node:crypto';
import type {
  BusinessProfileDTO,
  DepositStatus,
  MessContractStatus,
  MessDietaryPolicy,
  MessServiceType,
  PaymentClearanceStatus,
  PaymentMethodExtended,
} from '@catering-erp/contracts';
import type { ErpStateService } from './erp-state.service.js';

export interface MessSiteRecord {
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
  contactEmail?: string;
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

export interface VendorPaymentRecord {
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

export interface PaymentHistoryRecord {
  id: string;
  paymentNumber: string;
  companyId: string;
  invoiceId: string;
  messId?: string;
  eventBookingId?: string;
  amount: number;
  paymentMethod: PaymentMethodExtended;
  referenceNumber: string;
  paymentDate: string;
  status: PaymentClearanceStatus;
  notes: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export class MessFinanceService {
  businessProfile: BusinessProfileDTO = {
    businessName: 'Rekha Caters',
    tagline: 'Corporate Mess, Industrial & Wedding Catering ERP',
    address: 'No. 42, OMR Main Road, Sholinganallur, Chennai - 600119',
    phone: '+91 98400 77880',
    email: 'billing@rekhacaters.com',
    gstin: '33AAACR4567F1Z8',
    fssaiNumber: '12426002001984',
    panNumber: 'AAACR4567F',
    bankName: 'HDFC Bank',
    accountName: 'Rekha Caters',
    accountNumber: '50200078451290',
    ifscCode: 'HDFC0001245',
    upiId: 'rekhacaters@okhdfcbank',
    defaultTaxPercent: 5,
    invoiceFooterNote: 'Thank you for your business! Please quote invoice number on NEFT/UPI transfer.',
  };

  readonly messes: MessSiteRecord[] = [
    {
      id: 'mess-abc-1',
      companyId: 'cmp-abc',
      messCode: 'MESS-ABC-01',
      messName: 'ABC OMR Tech Park Mess',
      address: 'Tower B, IT Expressway, Sholinganallur',
      city: 'Chennai',
      state: 'Tamil Nadu',
      serviceType: 'CORPORATE_CAFE',
      dietaryPolicy: 'VEG_AND_NON_VEG',
      seatingCapacity: 650,
      supervisorName: 'Senthil Nathan',
      supervisorPhone: '+91 98401 33445',
      contactName: 'Priya Menon',
      contactPhone: '+91 98400 11223',
      contactEmail: 'priya@abctech.com',
      contractNumber: 'CTR-ABC-2026-01',
      startDate: '2026-01-01',
      endDate: '2027-06-30',
      status: 'ACTIVE',
      billingCycle: 'MONTHLY',
      paymentTermsDays: 30,
      taxPercent: 5,
      securityDeposit: 250000,
      depositStatus: 'PAID',
      minDailyMeals: 300,
      maxDailyMeals: 650,
      overageApprovalThresholdPct: 10,
      overageRateMultiplier: 1.12,
      breakfastRate: 68,
      lunchRate: 135,
      dinnerRate: 120,
      snacksRate: 42,
      specialTerms: 'Includes live dosa counter twice a week, monthly FSSAI hygiene audit report, and separate veg/non-veg Bain-Marie stations.',
      mealSchedule: {
        BREAKFAST: { enabled: true, startTime: '07:30', endTime: '09:30' },
        LUNCH: { enabled: true, startTime: '12:00', endTime: '14:30' },
        DINNER: { enabled: true, startTime: '19:30', endTime: '21:30' },
        SNACKS: { enabled: true, startTime: '16:00', endTime: '17:15' },
      },
      documents: [
        { label: 'Signed SLA Agreement', ref: 'AGR-ABC-2026.pdf', uploadedAt: '2026-01-02' },
        { label: 'FSSAI Site Compliance', ref: 'FSSAI-ABC-01.pdf', uploadedAt: '2026-02-10' },
      ],
      renewalHistory: [],
    },
    {
      id: 'mess-xyz-1',
      companyId: 'cmp-xyz',
      messCode: 'MESS-XYZ-01',
      messName: 'XYZ Sriperumbudur Plant Mess',
      address: 'SIPCOT Industrial Park Phase II',
      city: 'Sriperumbudur',
      state: 'Tamil Nadu',
      serviceType: 'INDUSTRIAL_MESS',
      dietaryPolicy: 'VEG_AND_NON_VEG',
      seatingCapacity: 1200,
      supervisorName: 'Deepa Sundaram',
      supervisorPhone: '+91 98401 44556',
      contactName: 'Suresh Nair',
      contactPhone: '+91 98400 44556',
      contactEmail: 'suresh@xyzmfg.in',
      contractNumber: 'CTR-XYZ-2026-01',
      startDate: '2026-01-01',
      endDate: '2027-01-15',
      status: 'EXPIRING_SOON',
      billingCycle: 'MONTHLY',
      paymentTermsDays: 15,
      taxPercent: 5,
      securityDeposit: 400000,
      depositStatus: 'PAID',
      minDailyMeals: 600,
      maxDailyMeals: 1200,
      overageApprovalThresholdPct: 8,
      overageRateMultiplier: 1.1,
      breakfastRate: 58,
      lunchRate: 115,
      dinnerRate: 108,
      snacksRate: 35,
      specialTerms: '3-shift industrial canteen operation. Water & steam boiler provided by client; LPG & raw materials by Rekha Caters.',
      mealSchedule: {
        BREAKFAST: { enabled: true, startTime: '06:30', endTime: '08:30' },
        LUNCH: { enabled: true, startTime: '12:00', endTime: '14:00' },
        DINNER: { enabled: true, startTime: '20:00', endTime: '22:00' },
        SNACKS: { enabled: true, startTime: '16:30', endTime: '17:30' },
      },
      documents: [{ label: 'Industrial Tender Contract', ref: 'TND-XYZ-2026.pdf', uploadedAt: '2025-12-20' }],
      renewalHistory: [],
    },
    {
      id: 'mess-nova-1',
      companyId: 'cmp-nova',
      messCode: 'MESS-NOVA-01',
      messName: 'NovaCare Adyar Dietary Kitchen',
      address: 'Gandhi Nagar Main Road, Adyar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      serviceType: 'HOSPITAL_DIETARY',
      dietaryPolicy: 'DIETARY_STRICT',
      seatingCapacity: 400,
      supervisorName: 'Anitha Krishnan',
      supervisorPhone: '+91 98401 22334',
      contactName: 'Dr. Kavitha Rao',
      contactPhone: '+91 98400 77889',
      contactEmail: 'admin@novacare.org',
      contractNumber: 'CTR-NOVA-2026-01',
      startDate: '2026-04-01',
      endDate: '2027-06-30',
      status: 'ACTIVE',
      billingCycle: 'MONTHLY',
      paymentTermsDays: 30,
      taxPercent: 5,
      securityDeposit: 150000,
      depositStatus: 'PAID',
      minDailyMeals: 200,
      maxDailyMeals: 450,
      overageApprovalThresholdPct: 10,
      overageRateMultiplier: 1.08,
      breakfastRate: 72,
      lunchRate: 145,
      dinnerRate: 130,
      snacksRate: 48,
      specialTerms: 'Dedicated low-sodium, diabetic-friendly & liquid patient meal trays certified daily by resident dietitian.',
      mealSchedule: {
        BREAKFAST: { enabled: true, startTime: '07:00', endTime: '09:00' },
        LUNCH: { enabled: true, startTime: '12:00', endTime: '13:45' },
        DINNER: { enabled: true, startTime: '19:00', endTime: '20:45' },
        SNACKS: { enabled: true, startTime: '15:30', endTime: '16:30' },
      },
      documents: [{ label: 'Dietary Compliance SLA', ref: 'SLA-NOVA-2026.pdf', uploadedAt: '2026-03-28' }],
      renewalHistory: [],
    },
  ];

  readonly paymentHistory: PaymentHistoryRecord[] = [
    { id: 'pay-1', paymentNumber: 'PAY-2026-0891', companyId: 'cmp-xyz', invoiceId: 'invce-2', messId: 'mess-xyz-1', amount: 1920000, paymentMethod: 'NEFT_RTGS', referenceNumber: 'UTR20261224XYZ88', paymentDate: '2026-12-24', status: 'CLEARED', notes: 'Full Dec 2026 mess invoice settlement' },
    { id: 'pay-2', paymentNumber: 'PAY-2026-0892', companyId: 'cmp-abc', invoiceId: 'invce-1', messId: 'mess-abc-1', amount: 980000, paymentMethod: 'BANK_TRANSFER', referenceNumber: 'UTR20261220ABC44', paymentDate: '2026-12-20', status: 'CLEARED', notes: 'First installment — balance due Net 30' },
  ];

  readonly vendorPayments: VendorPaymentRecord[] = [
    { id: 'vpay-1', payoutNumber: 'VP-2026-0101', vendorType: 'SUPPLIER', vendorName: 'Kaveri Agro & Fresh Supplies', referenceDoc: 'PR-2026-1001', amount: 22000, paymentMethod: 'UPI', referenceNumber: 'UPI6361220091', paymentDate: '2026-12-26', notes: 'Advance against rice & onion delivery' },
  ];

  constructor(private readonly erp: ErpStateService) {}

  addMess(input: Omit<MessSiteRecord, 'id' | 'status' | 'mealSchedule' | 'documents' | 'renewalHistory'>) {
    const rec: MessSiteRecord = {
      id: `mess_${crypto.randomUUID().slice(0, 8)}`,
      ...input,
      status: 'ACTIVE',
      mealSchedule: {
        BREAKFAST: { enabled: input.breakfastRate > 0, startTime: '07:30', endTime: '09:30' },
        LUNCH: { enabled: input.lunchRate > 0, startTime: '12:00', endTime: '14:30' },
        DINNER: { enabled: input.dinnerRate > 0, startTime: '19:30', endTime: '21:30' },
        SNACKS: { enabled: input.snacksRate > 0, startTime: '16:00', endTime: '17:30' },
      },
      documents: [],
      renewalHistory: [],
    };
    this.messes.unshift(rec);
    return rec;
  }

  renewMessContract(messId: string, input: { newEndDate: string; breakfastRate?: number; lunchRate?: number; dinnerRate?: number; snacksRate?: number; notes: string }) {
    const mess = this.messes.find((m) => m.id === messId);
    if (!mess) return null;
    const prevEnd = mess.endDate;
    mess.endDate = input.newEndDate;
    if (input.breakfastRate !== undefined) mess.breakfastRate = input.breakfastRate;
    if (input.lunchRate !== undefined) mess.lunchRate = input.lunchRate;
    if (input.dinnerRate !== undefined) mess.dinnerRate = input.dinnerRate;
    if (input.snacksRate !== undefined) mess.snacksRate = input.snacksRate;
    mess.status = 'ACTIVE';
    mess.renewalHistory.unshift({
      version: mess.renewalHistory.length + 1,
      renewedAt: new Date().toISOString().slice(0, 10),
      previousEndDate: prevEnd,
      newEndDate: input.newEndDate,
      notes: input.notes,
    });
    return mess;
  }

  previewMessBill(messId: string, billingMonth: string, discountAmount = 0) {
    const mess = this.messes.find((m) => m.id === messId);
    if (!mess) return null;
    const counts = this.erp.mealCounts.filter(
      (mc) => mc.companyId === mess.companyId && mc.serviceDate.startsWith(billingMonth) && mc.status === 'APPROVED',
    );
    const rateFor = (mealType: string) => {
      if (mealType === 'BREAKFAST') return mess.breakfastRate;
      if (mealType === 'DINNER') return mess.dinnerRate;
      if (mealType === 'SNACKS') return mess.snacksRate;
      return mess.lunchRate;
    };
    let subtotal = 0;
    const lines = counts.map((mc) => {
      const rate = rateFor(mc.mealType);
      const count = mc.approvedCount ?? mc.actualCount;
      const regular = Math.min(count, mc.contractCount);
      const overage = Math.max(0, count - mc.contractCount);
      const regularTotal = round2(regular * rate);
      const overageTotal = round2(overage * rate * mess.overageRateMultiplier);
      subtotal += regularTotal + overageTotal;
      return { mealType: mc.mealType, date: mc.serviceDate, regular, regularRate: rate, overage, overageRate: round2(rate * mess.overageRateMultiplier), lineTotal: round2(regularTotal + overageTotal) };
    });
    const discounted = Math.max(0, round2(subtotal - discountAmount));
    const taxAmount = round2(discounted * (mess.taxPercent / 100));
    const totalAmount = round2(discounted + taxAmount);
    return { messId: mess.id, messName: mess.messName, billingMonth, countEntries: counts.length, lines, subtotal: round2(subtotal), discountAmount, taxPercent: mess.taxPercent, taxAmount, totalAmount };
  }

  recordClientPayment(input: {
    invoiceId: string;
    companyId: string;
    messId?: string;
    eventBookingId?: string;
    amount: number;
    paymentMethod: PaymentMethodExtended;
    referenceNumber: string;
    paymentDate: string;
    status: PaymentClearanceStatus;
    notes: string;
  }) {
    const inv = this.erp.invoices.find((i) => i.id === input.invoiceId);
    if (!inv) return null;
    const rec: PaymentHistoryRecord = {
      id: `pay_${crypto.randomUUID().slice(0, 8)}`,
      paymentNumber: `PAY-2026-${893 + this.paymentHistory.length}`,
      ...input,
    };
    this.paymentHistory.unshift(rec);
    if (input.status === 'CLEARED') {
      inv.paidAmount = Math.min(inv.totalAmount, round2(inv.paidAmount + input.amount));
      inv.status = inv.paidAmount >= inv.totalAmount ? 'PAID' : 'PARTIAL';
    }
    return { payment: rec, invoice: inv };
  }

  updatePaymentStatus(paymentId: string, nextStatus: PaymentClearanceStatus) {
    const pay = this.paymentHistory.find((p) => p.id === paymentId);
    if (!pay) return null;
    const inv = this.erp.invoices.find((i) => i.id === pay.invoiceId);
    if (inv && pay.status === 'CLEARED' && nextStatus === 'BOUNCED') {
      inv.paidAmount = Math.max(0, round2(inv.paidAmount - pay.amount));
      inv.status = inv.paidAmount <= 0 ? 'ISSUED' : 'PARTIAL';
    } else if (inv && pay.status !== 'CLEARED' && nextStatus === 'CLEARED') {
      inv.paidAmount = Math.min(inv.totalAmount, round2(inv.paidAmount + pay.amount));
      inv.status = inv.paidAmount >= inv.totalAmount ? 'PAID' : 'PARTIAL';
    }
    pay.status = nextStatus;
    return { payment: pay, invoice: inv };
  }

  recordVendorPayment(input: Omit<VendorPaymentRecord, 'id' | 'payoutNumber'>) {
    const rec: VendorPaymentRecord = {
      id: `vpay_${crypto.randomUUID().slice(0, 8)}`,
      payoutNumber: `VP-2026-${102 + this.vendorPayments.length}`,
      ...input,
    };
    this.vendorPayments.unshift(rec);
    return rec;
  }
}
