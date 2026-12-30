import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  AttendanceStatus,
  BusinessRuleDTO,
  CrmActivityType,
  CrmLeadSource,
  CrmLeadStage,
  DashboardWidgetDTO,
  Department,
  DynamicFieldDefinition,
  EmploymentType,
  LeaveType,
  MealType,
  OnboardingTaskStatus,
  ShiftType,
  UILayoutConfigDTO,
  WorkflowGraphDTO,
} from '@catering-erp/contracts';
import type {
  ClientAttendanceEntry,
  ClientCrmActivity,
  ClientCrmLead,
  ClientCrmProposal,
  ClientLeaveRequest,
  ClientOnboarding,
  ClientPayrollRun,
  ClientSalaryAdvance,
  ClientShiftRoster,
} from './crm-hr-types';
import {
  SEED_ATTENDANCE_RECORDS,
  SEED_CRM_ACTIVITIES,
  SEED_CRM_LEADS,
  SEED_CRM_PROPOSALS,
  SEED_LEAVE_REQUESTS,
  SEED_ONBOARDINGS,
  SEED_PAYROLL_RUNS,
  SEED_RICH_EMPLOYEES,
  SEED_SALARY_ADVANCES,
  SEED_SHIFT_ROSTERS,
  createStandardOnboardingTasks,
} from './crm-hr-seed';
import {
  buildPayrollRun,
  enumerateDates,
  recomputePayrollRunTotals,
  round2,
} from './payroll-calc';
import type {
  AgencyCategory,
  EquipmentCategory,
  EventBookingStatus,
  EventType,
} from '@catering-erp/contracts';
import type {
  ClientCateringAgency,
  ClientEquipmentDispatch,
  ClientEquipmentItem,
  ClientEventAgencyAllocation,
  ClientEventBooking,
  ClientSubEvent,
} from './events-catering-types';
import {
  SEED_AGENCIES,
  SEED_AGENCY_ALLOCATIONS,
  SEED_EQUIPMENT,
  SEED_EQUIPMENT_DISPATCHES,
  SEED_EVENT_BOOKINGS,
} from './events-catering-seed';
import { computeEventRawMaterials, recalcEventTotals } from './events-catering-calc';
import type {
  PaymentClearanceStatus,
  PaymentMethodExtended,
} from '@catering-erp/contracts';
import type {
  ClientBusinessProfile,
  ClientInvoiceLine,
  ClientMessSite,
  ClientPayment,
  ClientStockMovement,
  ClientSupplier,
  ClientVendorPayment,
} from './mess-finance-types';
import {
  DEFAULT_BUSINESS_PROFILE,
  SEED_MESSES,
  SEED_PAYMENTS,
  SEED_STOCK_MOVEMENTS,
  SEED_SUPPLIERS,
  SEED_VENDOR_PAYMENTS,
} from './mess-finance-seed';

const STORAGE_KEY = 'rekha_caters_erp_state_v1';

export interface ClientCompany {
  id: string;
  code: string;
  name: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  coverImageUrl: string;
  locations: Array<{ name: string; city: string; capacity: number }>;
  contractNumber: string;
  contractEnd: string;
  contractStatus: 'ACTIVE' | 'EXPIRING_SOON';
  monthlyRevenue: number;
  monthlyFoodCost: number;
  dailyMealAvg: number;
  paymentTermsDays: number;
  customAttributes: Record<string, unknown>;
}

export interface ClientFoodItem {
  id: string;
  code: string;
  name: string;
  category: string;
  dietaryType: 'VEG' | 'NON_VEG';
  basePrice: number;
  servingUnit: string;
  hasRecipe: boolean;
  isAvailable: boolean;
  primaryImageUrl: string;
  imageAltText: string;
  calories: number;
  sourceType: 'UPLOADED' | 'STOCK' | 'AI_GENERATED';
  reviewStatus: 'APPROVED' | 'PENDING_REVIEW';
}

export interface ClientRecipeIngredient {
  inventoryItemId: string;
  quantityPerYield: number;
  unit: string;
  wastageBufferPercent: number;
}

export interface ClientRecipe {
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
  items: ClientRecipeIngredient[];
  updatedAt: string;
}

export interface ClientMenuSlot {
  id: string;
  companyId: string;
  serviceDate: string;
  mealType: MealType;
  expectedQty: number;
  pricePerMeal: number;
  status: 'DRAFT' | 'PUBLISHED';
  foodItemIds: string[];
}

export interface ClientInventoryItem {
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

export interface ClientModule {
  moduleId: string;
  name: string;
  version: string;
  tier: string;
  description: string;
  dependencies: string[];
  status: 'ACTIVE' | 'DISABLED';
  isCore: boolean;
  emittedEvents: string[];
}

export interface ClientAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  moduleId: string;
  action: string;
  summary: string;
}

export interface ClientNotification {
  id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface ClientPurchaseRequestItem {
  inventoryItemId: string;
  itemName: string;
  requestedQty: number;
  unit: string;
  estimatedUnitPrice: number;
}

export interface ClientPurchaseRequest {
  id: string;
  requestNumber: string;
  source: 'MANUAL' | 'RULE_AUTO' | 'EVENT_SHORTAGE' | 'AI_DRAFT';
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'RECEIVED' | 'REJECTED';
  neededByDate: string;
  totalEstimatedAmount: number;
  itemSummary: string;
  items?: ClientPurchaseRequestItem[];
}

export interface ClientMealCount {
  id: string;
  companyId: string;
  messId?: string;
  serviceDate: string;
  mealType: MealType;
  plannedCount: number;
  actualCount: number;
  contractCount: number;
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
}

export interface ClientProductionPlan {
  id: string;
  companyId: string;
  mealCountId?: string;
  serviceDate: string;
  mealType: MealType;
  totalServings: number;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED';
  dishNames: string[];
}

export interface ClientWastageLog {
  id: string;
  serviceDate: string;
  foodItemName: string;
  preparedQty: number;
  wastedQty: number;
  wastagePercent: number;
  estimatedCost: number;
  reason: string;
}

export interface ClientEmployee {
  id: string;
  employeeCode: string;
  fullName: string;
  designation: string;
  department: string;
  locationLabel?: string;
  phone?: string;
  email?: string;
  employmentType?: EmploymentType;
  shift?: Exclude<ShiftType, 'WEEKLY_OFF'>;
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

export interface ClientExpense {
  id: string;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  status: 'SUBMITTED' | 'APPROVED';
  messId?: string;
  eventBookingId?: string;
  paymentRef?: string;
}

export interface ClientInvoice {
  id: string;
  invoiceNumber: string;
  companyId: string;
  messId?: string;
  eventBookingId?: string;
  billingSource?: 'MESS_AUTO' | 'EVENT_BOOKING' | 'MANUAL';
  period: string;
  dueDate: string;
  subtotal?: number;
  discountAmount?: number;
  taxPercent?: number;
  taxAmount?: number;
  totalAmount: number;
  paidAmount: number;
  status: 'PENDING_APPROVAL' | 'ISSUED' | 'PARTIAL' | 'PAID' | 'VOID';
  ruleVersion: number;
  lines?: ClientInvoiceLine[];
  notes?: string;
}

export interface ClientConfigVersion {
  configKey: string;
  configType: string;
  version: number;
  status: 'PUBLISHED' | 'SUPERSEDED' | 'DRAFT';
  summary: string;
  payload: Record<string, unknown>;
  publishedAt: string;
}

export interface StoredWorkflowSummary {
  code: string;
  name: string;
  triggerEvent: string;
  activeVersion: number;
  versions: Array<{ version: number; status: 'PUBLISHED' | 'SUPERSEDED' | 'DRAFT'; createdAt: string; graph: WorkflowGraphDTO }>;
}

const DEFAULT_WIDGETS: DashboardWidgetDTO[] = [
  { id: 'w-rev', type: 'KPI_REVENUE', title: 'Monthly Revenue', visible: true, order: 0, colSpan: '1', settings: {} },
  { id: 'w-prof', type: 'KPI_PROFIT', title: 'Net Profit & Margin', visible: true, order: 1, colSpan: '1', settings: {} },
  { id: 'w-meals', type: 'KPI_MEAL_COUNT', title: 'Meals Served Today', visible: true, order: 2, colSpan: '1', settings: {} },
  { id: 'w-inv', type: 'KPI_PENDING_INVOICES', title: 'Pending Collections', visible: true, order: 3, colSpan: '1', settings: {} },
  { id: 'w-chart-meals', type: 'CHART_MEAL_TREND', title: 'Weekly Meal Count Trend', visible: true, order: 4, colSpan: '2', settings: {} },
  { id: 'w-chart-profit', type: 'CHART_COMPANY_PROFIT', title: 'Company-Wise Revenue vs Cost', visible: true, order: 5, colSpan: '2', settings: {} },
  { id: 'w-menu', type: 'MENU_PREVIEW_CARDS', title: "Today's Visual Menus", visible: true, order: 6, colSpan: '2', settings: {} },
  { id: 'w-alerts', type: 'INVENTORY_ALERTS', title: 'Low Stock & Expiry Alerts', visible: true, order: 7, colSpan: '1', settings: {} },
  { id: 'w-ai', type: 'AI_ASSISTANT_CARD', title: 'AI Intelligence Insights', visible: true, order: 8, colSpan: '1', settings: {} },
];

const INITIAL_MODULES: ClientModule[] = [
  { moduleId: 'audit-management', name: 'Audit Management', version: '1.0.0', tier: 'FOUNDATION', description: 'Immutable trail across mutations, configs & AI.', dependencies: [], status: 'ACTIVE', isCore: true, emittedEvents: ['AuditRecorded.v1'] },
  { moduleId: 'system-configuration', name: 'System Configuration', version: '1.0.0', tier: 'FOUNDATION', description: 'Versioned config engine, forms, rules & UI studio.', dependencies: ['audit-management'], status: 'ACTIVE', isCore: true, emittedEvents: ['ConfigurationPublished.v1'] },
  { moduleId: 'notifications', name: 'Notifications', version: '1.0.0', tier: 'FOUNDATION', description: 'Approval, shortage, wastage & expiry alerts.', dependencies: ['system-configuration'], status: 'ACTIVE', isCore: false, emittedEvents: ['NotificationDispatched.v1'] },
  { moduleId: 'workflow-management', name: 'Workflow Management', version: '1.0.0', tier: 'PLATFORM', description: 'Visual React Flow DAG builder & immutable runtime.', dependencies: ['system-configuration', 'audit-management', 'notifications'], status: 'ACTIVE', isCore: false, emittedEvents: ['WorkflowPublished.v1'] },
  { moduleId: 'company-management', name: 'Company Management', version: '1.0.0', tier: 'PLATFORM', description: 'Client company profiles, branding & custom fields.', dependencies: ['audit-management', 'system-configuration'], status: 'ACTIVE', isCore: true, emittedEvents: ['CompanyCreated.v1'] },
  { moduleId: 'crm-management', name: 'CRM & Lead Pipeline', version: '1.0.0', tier: 'PLATFORM', description: 'Corporate leads, tasting schedules, quotations & one-click conversion.', dependencies: ['company-management', 'audit-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['LeadCreated.v1', 'LeadConverted.v1', 'ProposalSent.v1'] },
  { moduleId: 'company-location-management', name: 'Company Locations', version: '1.0.0', tier: 'PLATFORM', description: 'Campuses, plant mess halls & kitchen sites.', dependencies: ['company-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['LocationCreated.v1'] },
  { moduleId: 'client-contract-management', name: 'Client Contracts', version: '1.0.0', tier: 'PLATFORM', description: 'Rate cards, volume limits & expiry alerts.', dependencies: ['company-management', 'company-location-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ContractExpired.v1'] },
  { moduleId: 'food-item-management', name: 'Food Item Management', version: '1.0.0', tier: 'CULINARY', description: 'Visual catalog & centralized S3 media metadata.', dependencies: ['system-configuration'], status: 'ACTIVE', isCore: false, emittedEvents: ['FoodItemCreated.v1'] },
  { moduleId: 'recipe-management', name: 'Recipe Management', version: '1.0.0', tier: 'CULINARY', description: 'Yield-scaled BOMs, costing, SOPs & wastage buffers.', dependencies: ['food-item-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['RecipePublished.v1'] },
  { moduleId: 'menu-management', name: 'Menu Management', version: '1.0.0', tier: 'CULINARY', description: 'Company-wise visual menu planning.', dependencies: ['company-management', 'food-item-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['MenuPublished.v1'] },
  { moduleId: 'menu-scheduling', name: 'Menu Scheduling', version: '1.0.0', tier: 'CULINARY', description: 'Daily/weekly/monthly meal calendar.', dependencies: ['menu-management', 'company-location-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['MenuScheduled.v1'] },
  { moduleId: 'supplier-management', name: 'Supplier Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Vendor directory, ratings & payment terms.', dependencies: ['audit-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['SupplierCreated.v1'] },
  { moduleId: 'inventory-management', name: 'Inventory Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Ingredient stock, thresholds & expiry alerts.', dependencies: ['system-configuration'], status: 'ACTIVE', isCore: false, emittedEvents: ['InventoryStockLow.v1'] },
  { moduleId: 'stock-movement', name: 'Stock Movement', version: '1.0.0', tier: 'OPERATIONS', description: 'Idempotent IN/OUT ledger for GRN & kitchen.', dependencies: ['inventory-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['StockAdjusted.v1'] },
  { moduleId: 'purchase-management', name: 'Purchase Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Shortage PR drafts, POs & GRNs.', dependencies: ['supplier-management', 'inventory-management', 'workflow-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['PurchaseRequestCreated.v1', 'GoodsReceived.v1'] },
  { moduleId: 'meal-count-management', name: 'Meal Count Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Shift headcount & contract overage rules.', dependencies: ['client-contract-management', 'menu-scheduling'], status: 'ACTIVE', isCore: false, emittedEvents: ['MealCountApproved.v1'] },
  { moduleId: 'meal-forecasting', name: 'Meal Forecasting', version: '1.0.0', tier: 'OPERATIONS', description: 'Demand & wastage risk predictions.', dependencies: ['meal-count-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['MealForecastGenerated.v1'] },
  { moduleId: 'kitchen-production', name: 'Kitchen Production', version: '1.0.0', tier: 'OPERATIONS', description: 'Batch plans & food wastage tracking.', dependencies: ['meal-count-management', 'recipe-management', 'inventory-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ProductionPlanCreated.v1', 'FoodWastageRecorded.v1'] },
  { moduleId: 'employee-management', name: 'Employee Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Staff directory, bank/PF/ESI & site assignments.', dependencies: ['company-location-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['EmployeeOnboarded.v1', 'EmployeeExited.v1'] },
  { moduleId: 'employee-onboarding', name: 'Employee Onboarding', version: '1.0.0', tier: 'OPERATIONS', description: 'Candidate pipeline, KYC, FSSAI hygiene, medical & uniform checklists.', dependencies: ['employee-management', 'notifications'], status: 'ACTIVE', isCore: false, emittedEvents: ['OnboardingStarted.v1', 'OnboardingCompleted.v1'] },
  { moduleId: 'attendance-management', name: 'Attendance Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Shift attendance, muster roll, rosters & overtime.', dependencies: ['employee-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['AttendanceMarked.v1'] },
  { moduleId: 'leave-management', name: 'Leave Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Leave requests, balances, approvals & attendance sync.', dependencies: ['employee-management', 'workflow-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['LeaveRequested.v1', 'LeaveApproved.v1'] },
  { moduleId: 'salary-management', name: 'Salary & Payroll Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Payroll runs, LOP/OT/PF/ESI/PT/TDS, advances, payslips & NEFT export.', dependencies: ['employee-management', 'attendance-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['PayrollProcessed.v1', 'PayrollApproved.v1', 'PayrollPaid.v1'] },
  { moduleId: 'expense-management', name: 'Expense Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Operational expenses & approvals.', dependencies: ['company-management', 'workflow-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ExpenseApproved.v1'] },
  { moduleId: 'event-booking-management', name: 'Event & Wedding Bookings', version: '1.0.0', tier: 'OPERATIONS', description: 'Multi-function event calendar, sub-events, bilingual sheets & Event P&L.', dependencies: ['crm-management', 'menu-management', 'recipe-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['EventBookingConfirmed.v1', 'EventInvoiceGenerated.v1'] },
  { moduleId: 'equipment-management', name: 'Crockery & Equipment Gate Pass', version: '1.0.0', tier: 'OPERATIONS', description: 'Own/rented vessels, dispatch challans, returns & breakage tracking.', dependencies: ['event-booking-management', 'inventory-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['EquipmentDispatched.v1', 'EquipmentReturned.v1'] },
  { moduleId: 'billing-management', name: 'Billing Management', version: '1.0.0', tier: 'FINANCE', description: 'Contract-based meal billing runs.', dependencies: ['client-contract-management', 'meal-count-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['BillingRunCreated.v1'] },
  { moduleId: 'invoice-management', name: 'Invoice Management', version: '1.0.0', tier: 'FINANCE', description: 'Tax invoices with pinned rule snapshots.', dependencies: ['billing-management', 'workflow-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['InvoiceGenerated.v1'] },
  { moduleId: 'payment-management', name: 'Payment Management', version: '1.0.0', tier: 'FINANCE', description: 'Collections, allocations & AR balance.', dependencies: ['invoice-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['PaymentReceived.v1'] },
  { moduleId: 'accounts-management', name: 'Accounts Management', version: '1.0.0', tier: 'FINANCE', description: 'Double-entry chart of accounts & ledger.', dependencies: ['invoice-management', 'payment-management', 'expense-management', 'salary-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['LedgerEntryPosted.v1'] },
  { moduleId: 'profit-and-loss', name: 'Profit & Loss', version: '1.0.0', tier: 'FINANCE', description: 'Company margins, food cost & wastage impact.', dependencies: ['accounts-management', 'purchase-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['PnLSnapshotGenerated.v1'] },
  { moduleId: 'reports-and-analytics', name: 'Reports & Analytics', version: '1.0.0', tier: 'FINANCE', description: 'Executive KPIs & profitability visuals.', dependencies: ['profit-and-loss', 'kitchen-production', 'inventory-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ReportGenerated.v1'] },
  { moduleId: 'ai-assistant', name: 'AI Assistant', version: '1.0.0', tier: 'INTELLIGENCE', description: 'Governed AI Q&A, forecasting, doc extract & NL workflows.', dependencies: ['system-configuration', 'audit-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['AIProposalCreated.v1'] },
];

const INITIAL_WORKFLOW: WorkflowGraphDTO = {
  code: 'MEAL_TO_PRODUCTION',
  name: 'Meal Count Approval → Stock Check → Kitchen Plan',
  description: 'Triggered on MealCountApproved.v1. Validates stock, routes shortages for manager approval, then creates kitchen production plan.',
  moduleId: 'workflow-management',
  triggerType: 'DOMAIN_EVENT',
  triggerEvent: 'MealCountApproved.v1',
  version: 1,
  status: 'PUBLISHED',
  inputSchema: {},
  outputSchema: {},
  permissions: ['workflow-management:execute'],
  timeoutMs: 86400000,
  retryPolicy: { maxAttempts: 3, backoffMs: 2000, strategy: 'EXPONENTIAL' },
  nodes: [
    { id: 'n-start', type: 'START', label: 'Meal Count Approved', position: { x: 40, y: 160 }, config: { timeoutMs: 60000, onError: 'FAIL' } },
    { id: 'n-stock', type: 'ACTION', label: 'Check Inventory Stock', position: { x: 260, y: 160 }, config: { actionHandler: 'CHECK_INVENTORY_STOCK', timeoutMs: 60000, onError: 'FAIL' } },
    { id: 'n-cond', type: 'CONDITION', label: 'Stock Sufficient?', position: { x: 500, y: 160 }, config: { condition: { type: 'CONDITION', field: 'shortageCount', operator: 'EQ', value: 0 }, timeoutMs: 60000, onError: 'FAIL' } },
    { id: 'n-pr', type: 'ACTION', label: 'Create Draft PR', position: { x: 740, y: 290 }, config: { actionHandler: 'CREATE_PURCHASE_REQUEST_DRAFT', timeoutMs: 60000, onError: 'FAIL' } },
    { id: 'n-appr', type: 'APPROVAL', label: 'Manager PR Approval', position: { x: 970, y: 290 }, config: { assignedRoles: ['PURCHASE_MANAGER', 'OWNER'], timeoutMs: 86400000, onError: 'FAIL' } },
    { id: 'n-plan', type: 'ACTION', label: 'Create Production Plan', position: { x: 970, y: 70 }, config: { actionHandler: 'CREATE_PRODUCTION_PLAN', timeoutMs: 60000, onError: 'FAIL' } },
    { id: 'n-end', type: 'END', label: 'Ready for Kitchen', position: { x: 1220, y: 160 }, config: { timeoutMs: 60000, onError: 'FAIL' } },
  ],
  edges: [
    { id: 'e1', source: 'n-start', target: 'n-stock', conditionHandle: 'default' },
    { id: 'e2', source: 'n-stock', target: 'n-cond', conditionHandle: 'default' },
    { id: 'e3', source: 'n-cond', target: 'n-plan', label: 'Yes', conditionHandle: 'true' },
    { id: 'e4', source: 'n-cond', target: 'n-pr', label: 'Shortage', conditionHandle: 'false' },
    { id: 'e5', source: 'n-pr', target: 'n-appr', conditionHandle: 'default' },
    { id: 'e6', source: 'n-appr', target: 'n-plan', label: 'Approved', conditionHandle: 'approved' },
    { id: 'e7', source: 'n-plan', target: 'n-end', conditionHandle: 'default' },
  ],
};

const SEED_COMPANIES: ClientCompany[] = [
  {
    id: 'cmp-abc', code: 'ABC-TECH', name: 'ABC Technologies Pvt Ltd', industry: 'IT & Software',
    contactName: 'Priya Menon', contactEmail: 'priya@abctech.com', contactPhone: '+91 98400 11223',
    coverImageUrl: '/images/veg-meals.jpg',
    locations: [{ name: 'Chennai OMR Campus', city: 'Chennai', capacity: 650 }],
    contractNumber: 'CTR-ABC-2026-01', contractEnd: '2026-12-31', contractStatus: 'ACTIVE',
    monthlyRevenue: 1480000, monthlyFoodCost: 690000, dailyMealAvg: 540, paymentTermsDays: 30,
    customAttributes: { cateringTier: 'PREMIUM', spicePreference: 'Moderate' },
  },
  {
    id: 'cmp-xyz', code: 'XYZ-MFG', name: 'XYZ Industrial Manufacturing', industry: 'Automotive',
    contactName: 'Suresh Nair', contactEmail: 'suresh@xyzmfg.in', contactPhone: '+91 98400 44556',
    coverImageUrl: '/images/chicken-biryani.jpg',
    locations: [{ name: 'Sriperumbudur Plant Mess', city: 'Sriperumbudur', capacity: 1200 }],
    contractNumber: 'CTR-XYZ-2026-01', contractEnd: '2027-01-15', contractStatus: 'EXPIRING_SOON',
    monthlyRevenue: 1920000, monthlyFoodCost: 980000, dailyMealAvg: 980, paymentTermsDays: 15,
    customAttributes: { cateringTier: 'INDUSTRIAL', shiftCount: 3 },
  },
  {
    id: 'cmp-nova', code: 'NOVA-HOSP', name: 'NovaCare Specialty Hospitals', industry: 'Healthcare',
    contactName: 'Dr. Kavitha Rao', contactEmail: 'admin@novacare.org', contactPhone: '+91 98400 77889',
    coverImageUrl: '/images/idli.jpg',
    locations: [{ name: 'Adyar Main Wing', city: 'Chennai', capacity: 400 }],
    contractNumber: 'CTR-NOVA-2026-01', contractEnd: '2027-06-30', contractStatus: 'ACTIVE',
    monthlyRevenue: 860000, monthlyFoodCost: 390000, dailyMealAvg: 340, paymentTermsDays: 30,
    customAttributes: { cateringTier: 'DIETARY_STRICT', lowSodium: true },
  },
];

const SEED_FOOD_ITEMS: ClientFoodItem[] = [
  { id: 'fd-idli', code: 'IDLI', name: 'Soft Idli & Sambar', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 45, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/idli.jpg', imageAltText: 'Steamed South Indian idli with sambar and coconut chutney', calories: 280, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-dosa', code: 'DOSA', name: 'Masala Dosa', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 65, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/dosa.jpg', imageAltText: 'Crispy golden masala dosa with chutneys and sambar', calories: 360, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-pongal', code: 'PONGAL', name: 'Ven Pongal & Chutney', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 55, servingUnit: 'bowl', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/pongal.jpg', imageAltText: 'Ghee-tempered ven pongal with roasted cashews', calories: 340, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-poori', code: 'POORI', name: 'Poori Masala', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 60, servingUnit: 'plate', hasRecipe: false, isAvailable: true, primaryImageUrl: '/images/poori.jpg', imageAltText: 'Puffed golden poori with potato masala', calories: 420, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-vegmeal', code: 'VEG-MEAL', name: 'South Indian Veg Meals', category: 'COMBO_MEAL', dietaryType: 'VEG', basePrice: 125, servingUnit: 'thali', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/veg-meals.jpg', imageAltText: 'Complete banana-leaf South Indian vegetarian meals thali', calories: 640, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-biryani', code: 'CHK-BIRYANI', name: 'Chicken Dum Biryani', category: 'BIRYANI', dietaryType: 'NON_VEG', basePrice: 185, servingUnit: 'box', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chicken-biryani.jpg', imageAltText: 'Aromatic basmati chicken dum biryani with raita', calories: 720, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-chapati', code: 'CHAPATI', name: 'Chapati & Veg Kurma', category: 'BREAD', dietaryType: 'VEG', basePrice: 95, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chapati-kurma.jpg', imageAltText: 'Soft whole-wheat chapatis with mixed vegetable kurma', calories: 410, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  { id: 'fd-chkcurry', code: 'CHK-CURRY', name: 'Spicy Chicken Curry', category: 'CURRY', dietaryType: 'NON_VEG', basePrice: 145, servingUnit: 'bowl', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chicken-curry.jpg', imageAltText: 'Rich South Indian spicy chicken curry', calories: 480, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
];

const SEED_INVENTORY: ClientInventoryItem[] = [
  { id: 'inv-rice', sku: 'INV-RICE-01', name: 'Sona Masoori Rice', category: 'GRAINS', unit: 'kg', currentQuantity: 420, minimumQuantity: 150, reorderQuantity: 500, unitCost: 58, expiryDate: '2027-06-30', imageUrl: '/images/veg-meals.jpg' },
  { id: 'inv-onion', sku: 'INV-ONION-01', name: 'Red Onion', category: 'VEGETABLES', unit: 'kg', currentQuantity: 48, minimumQuantity: 80, reorderQuantity: 200, unitCost: 32, expiryDate: '2027-01-10' },
  { id: 'inv-tomato', sku: 'INV-TOMATO-01', name: 'Farm Fresh Tomato', category: 'VEGETABLES', unit: 'kg', currentQuantity: 35, minimumQuantity: 60, reorderQuantity: 180, unitCost: 28, expiryDate: '2027-01-03' },
  { id: 'inv-chicken', sku: 'INV-CHK-01', name: 'Fresh Chicken (Curry Cut)', category: 'MEAT_POULTRY', unit: 'kg', currentQuantity: 92, minimumQuantity: 120, reorderQuantity: 250, unitCost: 225, expiryDate: '2026-12-30', imageUrl: '/images/chicken-curry.jpg' },
  { id: 'inv-oil', sku: 'INV-OIL-01', name: 'Refined Sunflower Oil', category: 'OILS', unit: 'L', currentQuantity: 110, minimumQuantity: 40, reorderQuantity: 120, unitCost: 142, expiryDate: '2027-08-15' },
  { id: 'inv-lpg', sku: 'INV-LPG-01', name: 'Commercial LPG Cylinder (19kg)', category: 'FUEL_LPG', unit: 'cyl', currentQuantity: 6, minimumQuantity: 10, reorderQuantity: 15, unitCost: 1790 },
  { id: 'inv-dal', sku: 'INV-DAL-01', name: 'Toor & Moong Dal Mix', category: 'GRAINS', unit: 'kg', currentQuantity: 95, minimumQuantity: 40, reorderQuantity: 120, unitCost: 128, expiryDate: '2027-05-15' },
  { id: 'inv-ghee', sku: 'INV-GHEE-01', name: 'Pure Cow Ghee', category: 'DAIRY', unit: 'L', currentQuantity: 18, minimumQuantity: 12, reorderQuantity: 30, unitCost: 620, expiryDate: '2027-04-20' },
  { id: 'inv-spices', sku: 'INV-SPC-01', name: 'Whole Garam Masala Blend', category: 'SPICES', unit: 'kg', currentQuantity: 14, minimumQuantity: 8, reorderQuantity: 20, unitCost: 480, expiryDate: '2027-09-01' },
  { id: 'inv-wheat', sku: 'INV-WHT-01', name: 'Whole-Wheat Chakki Atta', category: 'GRAINS', unit: 'kg', currentQuantity: 140, minimumQuantity: 60, reorderQuantity: 200, unitCost: 46, expiryDate: '2027-03-31' },
];

const SEED_RECIPES: ClientRecipe[] = [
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
    chefNotes: 'Use aged rice soaked 30 mins. Seal handi rim cleanly for authentic dum aroma. Rest 15 mins before dispatch.',
    instructions: [
      'Marinate curry-cut chicken with curd, ginger-garlic paste, chili powder, turmeric, and garam masala for 40 minutes.',
      'Slice red onions evenly and fry in sunflower oil until crisp golden brown; reserve half for layering garnish.',
      'Par-boil soaked rice with whole garam masala to 70% doneness and drain completely.',
      'Layer spiced chicken masala base, par-boiled rice, fried onions, mint, and coriander in heavy-bottom handi.',
      'Seal lid and cook on low dum flame for 35 minutes; rest 15 minutes before portioning into insulated hot-boxes.',
    ],
    items: [
      { inventoryItemId: 'inv-rice', quantityPerYield: 14, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-chicken', quantityPerYield: 18, unit: 'kg', wastageBufferPercent: 8 },
      { inventoryItemId: 'inv-onion', quantityPerYield: 9, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-tomato', quantityPerYield: 7, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-oil', quantityPerYield: 4, unit: 'L', wastageBufferPercent: 3 },
      { inventoryItemId: 'inv-spices', quantityPerYield: 1.2, unit: 'kg', wastageBufferPercent: 2 },
    ],
    updatedAt: '2026-12-26',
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
      'Cook toor dal until smooth and prepare sambar base with sautéed onion, tomato, and seasonal vegetables.',
      'Temper oil with mustard, fenugreek, dry red chili, and curry leaves; fold into sambar before sealing.',
      'Portion rice, sambar, rasam, poriyal, curd, and crisp papad per thali standard.',
    ],
    items: [
      { inventoryItemId: 'inv-rice', quantityPerYield: 15, unit: 'kg', wastageBufferPercent: 4 },
      { inventoryItemId: 'inv-dal', quantityPerYield: 4.5, unit: 'kg', wastageBufferPercent: 4 },
      { inventoryItemId: 'inv-onion', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-tomato', quantityPerYield: 8, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-oil', quantityPerYield: 3, unit: 'L', wastageBufferPercent: 3 },
    ],
    updatedAt: '2026-12-24',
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
      'Prepare tiffin sambar with cooked dal, diced tomato, shallots, and roasted spice blend.',
      'Serve 3 idlis per plate with hot sambar and fresh coconut chutney.',
    ],
    items: [
      { inventoryItemId: 'inv-rice', quantityPerYield: 9, unit: 'kg', wastageBufferPercent: 3 },
      { inventoryItemId: 'inv-dal', quantityPerYield: 2.5, unit: 'kg', wastageBufferPercent: 3 },
      { inventoryItemId: 'inv-onion', quantityPerYield: 4, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-tomato', quantityPerYield: 5, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-oil', quantityPerYield: 1.5, unit: 'L', wastageBufferPercent: 2 },
    ],
    updatedAt: '2026-12-20',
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
      { inventoryItemId: 'inv-rice', quantityPerYield: 10, unit: 'kg', wastageBufferPercent: 4 },
      { inventoryItemId: 'inv-onion', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-oil', quantityPerYield: 3.5, unit: 'L', wastageBufferPercent: 4 },
    ],
    updatedAt: '2026-12-21',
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
      'Heat pure cow ghee tempering with crushed black pepper, cumin seeds, ginger, cashews, and curry leaves.',
      'Fold tempering into hot pongal and adjust consistency with warm water.',
    ],
    items: [
      { inventoryItemId: 'inv-rice', quantityPerYield: 11, unit: 'kg', wastageBufferPercent: 3 },
      { inventoryItemId: 'inv-dal', quantityPerYield: 3.5, unit: 'kg', wastageBufferPercent: 3 },
      { inventoryItemId: 'inv-ghee', quantityPerYield: 1.4, unit: 'L', wastageBufferPercent: 2 },
    ],
    updatedAt: '2026-12-21',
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
      'Knead chakki atta with warm water and oil; roll evenly on commercial sheeting machine.',
      'Roast chapatis on dry tawa and stack in cloth-lined insulated hot boxes.',
      'Simmer mixed vegetable kurma with sautéed onion, tomato, coconut paste, and whole spices.',
    ],
    items: [
      { inventoryItemId: 'inv-wheat', quantityPerYield: 10, unit: 'kg', wastageBufferPercent: 4 },
      { inventoryItemId: 'inv-onion', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-tomato', quantityPerYield: 6, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-oil', quantityPerYield: 2.8, unit: 'L', wastageBufferPercent: 3 },
    ],
    updatedAt: '2026-12-23',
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
      'Add ground tomatoes and garam masala spices; cook till oil separates cleanly.',
      'Fold in curry-cut chicken, sear 10 mins, add warm stock, and simmer until tender.',
    ],
    items: [
      { inventoryItemId: 'inv-chicken', quantityPerYield: 20, unit: 'kg', wastageBufferPercent: 6 },
      { inventoryItemId: 'inv-onion', quantityPerYield: 8, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-tomato', quantityPerYield: 7, unit: 'kg', wastageBufferPercent: 5 },
      { inventoryItemId: 'inv-oil', quantityPerYield: 4, unit: 'L', wastageBufferPercent: 3 },
      { inventoryItemId: 'inv-spices', quantityPerYield: 1.0, unit: 'kg', wastageBufferPercent: 2 },
    ],
    updatedAt: '2026-12-22',
  },
];

const SEED_MENUS: ClientMenuSlot[] = [
  { id: 'm-abc-bf', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'BREAKFAST', expectedQty: 480, pricePerMeal: 68, status: 'PUBLISHED', foodItemIds: ['fd-idli', 'fd-pongal'] },
  { id: 'm-abc-ln', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'LUNCH', expectedQty: 560, pricePerMeal: 135, status: 'PUBLISHED', foodItemIds: ['fd-vegmeal'] },
  { id: 'm-abc-dn', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'DINNER', expectedQty: 320, pricePerMeal: 120, status: 'DRAFT', foodItemIds: ['fd-chapati'] },
  { id: 'm-abc-sn', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'SNACKS', expectedQty: 260, pricePerMeal: 42, status: 'DRAFT', foodItemIds: [] },
  { id: 'm-xyz-bf', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'BREAKFAST', expectedQty: 920, pricePerMeal: 58, status: 'PUBLISHED', foodItemIds: ['fd-poori', 'fd-dosa'] },
  { id: 'm-xyz-ln', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'LUNCH', expectedQty: 1050, pricePerMeal: 115, status: 'PUBLISHED', foodItemIds: ['fd-biryani'] },
  { id: 'm-xyz-dn', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'DINNER', expectedQty: 680, pricePerMeal: 108, status: 'PUBLISHED', foodItemIds: ['fd-dosa', 'fd-chkcurry'] },
  { id: 'm-xyz-sn', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'SNACKS', expectedQty: 450, pricePerMeal: 35, status: 'DRAFT', foodItemIds: [] },
];

const SEED_PRs: ClientPurchaseRequest[] = [
  { id: 'pr-1', requestNumber: 'PR-2026-1001', source: 'EVENT_SHORTAGE', status: 'PENDING_APPROVAL', neededByDate: '2026-12-29', totalEstimatedAmount: 38240, itemSummary: 'Red Onion (140 kg), Chicken (150 kg)', items: [{ inventoryItemId: 'inv-onion', itemName: 'Red Onion', requestedQty: 140, unit: 'kg', estimatedUnitPrice: 32 }, { inventoryItemId: 'inv-chicken', itemName: 'Fresh Chicken (Curry Cut)', requestedQty: 150, unit: 'kg', estimatedUnitPrice: 225 }] },
  { id: 'pr-2', requestNumber: 'PR-2026-1002', source: 'AI_DRAFT', status: 'DRAFT', neededByDate: '2026-12-30', totalEstimatedAmount: 17900, itemSummary: 'Commercial LPG 19kg (10 cyl)', items: [{ inventoryItemId: 'inv-lpg', itemName: 'Commercial LPG Cylinder (19kg)', requestedQty: 10, unit: 'cyl', estimatedUnitPrice: 1790 }] },
];

const SEED_MEAL_COUNTS: ClientMealCount[] = [
  { id: 'mc-1', companyId: 'cmp-abc', messId: 'mess-abc-1', serviceDate: '2026-12-28', mealType: 'LUNCH', plannedCount: 560, actualCount: 575, contractCount: 520, status: 'APPROVED' },
  { id: 'mc-2', companyId: 'cmp-xyz', messId: 'mess-xyz-1', serviceDate: '2026-12-28', mealType: 'LUNCH', plannedCount: 1050, actualCount: 1185, contractCount: 1050, status: 'PENDING_APPROVAL' },
  { id: 'mc-3', companyId: 'cmp-nova', messId: 'mess-nova-1', serviceDate: '2026-12-28', mealType: 'BREAKFAST', plannedCount: 340, actualCount: 332, contractCount: 340, status: 'APPROVED' },
  { id: 'mc-4', companyId: 'cmp-abc', messId: 'mess-abc-1', serviceDate: '2026-12-27', mealType: 'BREAKFAST', plannedCount: 450, actualCount: 465, contractCount: 480, status: 'APPROVED' },
  { id: 'mc-5', companyId: 'cmp-xyz', messId: 'mess-xyz-2', serviceDate: '2026-12-27', mealType: 'DINNER', plannedCount: 280, actualCount: 295, contractCount: 300, status: 'APPROVED' },
];

const SEED_PRODUCTION_PLANS: ClientProductionPlan[] = [
  { id: 'pp-1', companyId: 'cmp-abc', mealCountId: 'mc-1', serviceDate: '2026-12-28', mealType: 'LUNCH', totalServings: 575, status: 'IN_PROGRESS', dishNames: ['South Indian Veg Meals'] },
  { id: 'pp-2', companyId: 'cmp-nova', mealCountId: 'mc-3', serviceDate: '2026-12-28', mealType: 'BREAKFAST', totalServings: 332, status: 'COMPLETED', dishNames: ['Soft Idli & Sambar'] },
];

const SEED_WASTAGE: ClientWastageLog[] = [
  { id: 'wst-1', serviceDate: '2026-12-27', foodItemName: 'Chicken Dum Biryani', preparedQty: 180, wastedQty: 7.4, wastagePercent: 4.11, estimatedCost: 5920, reason: 'Over-estimated Shift B turnout' },
  { id: 'wst-2', serviceDate: '2026-12-26', foodItemName: 'South Indian Veg Meals', preparedQty: 140, wastedQty: 3.1, wastagePercent: 2.21, estimatedCost: 1420, reason: 'Minor surplus buffer' },
];

const SEED_EMPLOYEES: ClientEmployee[] = SEED_RICH_EMPLOYEES;

const SEED_EXPENSES: ClientExpense[] = [
  { id: 'exp-1', category: 'FUEL_LPG', description: 'Refill of 12 commercial 19kg cylinders', amount: 21480, expenseDate: '2026-12-27', status: 'APPROVED' },
  { id: 'exp-2', category: 'LOGISTICS', description: 'Insulated hot-case van diesel & maintenance', amount: 18500, expenseDate: '2026-12-26', status: 'APPROVED' },
  { id: 'exp-3', category: 'PACKAGING', description: 'Biodegradable meal trays (5,000 units)', amount: 24000, expenseDate: '2026-12-25', status: 'SUBMITTED' },
];

const SEED_INVOICES: ClientInvoice[] = [
  {
    id: 'invce-1', invoiceNumber: 'INV-2026-0412', companyId: 'cmp-abc', messId: 'mess-abc-1', billingSource: 'MESS_AUTO', period: 'Dec 2026', dueDate: '2027-01-30',
    subtotal: 1409524, discountAmount: 0, taxPercent: 5, taxAmount: 70476, totalAmount: 1480000, paidAmount: 980000, status: 'PARTIAL', ruleVersion: 2,
    lines: [
      { description: 'Breakfast Service (ABC OMR Mess)', mealType: 'BREAKFAST', quantity: 6150, unitPrice: 68, lineTotal: 418200 },
      { description: 'Lunch Service (ABC OMR Mess)', mealType: 'LUNCH', quantity: 7343, unitPrice: 135, lineTotal: 991324 },
    ],
  },
  {
    id: 'invce-2', invoiceNumber: 'INV-2026-0413', companyId: 'cmp-xyz', messId: 'mess-xyz-1', billingSource: 'MESS_AUTO', period: 'Dec 2026', dueDate: '2027-01-15',
    subtotal: 1828571, discountAmount: 0, taxPercent: 5, taxAmount: 91429, totalAmount: 1920000, paidAmount: 1920000, status: 'PAID', ruleVersion: 2,
    lines: [
      { description: 'Shift-A Breakfast (Sriperumbudur)', mealType: 'BREAKFAST', quantity: 9600, unitPrice: 58, lineTotal: 556800 },
      { description: 'Plant Lunch Meals (Sriperumbudur)', mealType: 'LUNCH', quantity: 11059, unitPrice: 115, lineTotal: 1271771 },
    ],
  },
  {
    id: 'invce-3', invoiceNumber: 'INV-2026-0414', companyId: 'cmp-nova', messId: 'mess-nova-1', billingSource: 'MESS_AUTO', period: 'Dec 2026', dueDate: '2026-12-20',
    subtotal: 819048, discountAmount: 0, taxPercent: 5, taxAmount: 40952, totalAmount: 860000, paidAmount: 0, status: 'PENDING_APPROVAL', ruleVersion: 2,
    lines: [
      { description: 'Hospital Dietary Full-Day Meals (Adyar)', mealType: 'LUNCH', quantity: 5649, unitPrice: 145, lineTotal: 819048 },
    ],
  },
];

const SEED_NOTIFICATIONS: ClientNotification[] = [
  { id: 'ntf-1', severity: 'WARNING', title: 'Low Stock Alert: Red Onion & Tomato', message: 'Red Onion (48 kg) and Tomato (35 kg) are below minimum thresholds.', read: false, createdAt: '2026-12-28 07:10' },
  { id: 'ntf-2', severity: 'CRITICAL', title: 'XYZ Lunch Overage Approval Required', message: 'Actual count 1,185 exceeds contract baseline 1,050 by 12.9%.', read: false, createdAt: '2026-12-28 08:05' },
  { id: 'ntf-3', severity: 'INFO', title: 'Missing Recipe: Poori Masala', message: 'Link a recipe & BOM to Poori Masala so food cost % calculates accurately.', read: false, createdAt: '2026-12-28 06:30' },
];

const SEED_RULES: BusinessRuleDTO[] = [
  { code: 'MEAL_OVERAGE_APPROVAL', name: 'Meal Count Overage Requires Manager Approval', moduleId: 'meal-count-management', triggerEvent: 'MealCountSubmitted.v1', roles: [], priority: 10, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'actualCount', operator: 'GT', valueRef: 'contractCount' }, actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OPERATIONS_MANAGER' } }] },
  { code: 'HIGH_VALUE_INVOICE_OWNER', name: 'High-Value Invoice Requires Owner Approval', moduleId: 'invoice-management', triggerEvent: 'InvoiceGenerated.v1', roles: [], priority: 20, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'totalAmount', operator: 'GT', value: 250000 }, actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }] },
  { code: 'LOW_STOCK_AUTO_PR', name: 'Inventory Below Minimum Creates Draft PR', moduleId: 'inventory-management', triggerEvent: 'InventoryStockLow.v1', roles: [], priority: 30, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'currentQuantity', operator: 'LT', valueRef: 'minimumQuantity' }, actions: [{ type: 'CREATE_PURCHASE_REQUEST_DRAFT', params: {} }] },
  { code: 'WASTAGE_THRESHOLD_ALERT', name: 'Wastage Above 4% Notifies Kitchen Manager', moduleId: 'kitchen-production', triggerEvent: 'FoodWastageRecorded.v1', roles: [], priority: 40, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'wastagePercent', operator: 'GT', value: 4 }, actions: [{ type: 'SEND_NOTIFICATION', params: { role: 'KITCHEN_MANAGER' } }] },
];

const SEED_FORM_FIELDS: DynamicFieldDefinition[] = [
  { id: 'cf-1', key: 'cateringTier', label: 'Catering Tier', type: 'DROPDOWN', sectionId: 'default', order: 0, options: [{ label: 'Premium Corporate', value: 'PREMIUM' }, { label: 'Industrial Standard', value: 'INDUSTRIAL' }, { label: 'Dietary / Hospital', value: 'DIETARY_STRICT' }], validation: { required: true }, editableRoles: ['OWNER', 'ADMIN'], visibleRoles: [], reportable: true, width: 'HALF' },
  { id: 'cf-2', key: 'halalCertified', label: 'Halal Certification Required', type: 'BOOLEAN', sectionId: 'default', order: 1, validation: { required: false }, editableRoles: ['OWNER', 'ADMIN'], visibleRoles: [], reportable: true, width: 'HALF' },
  { id: 'cf-3', key: 'monthlyBudget', label: 'Estimated Monthly Budget', type: 'CURRENCY', sectionId: 'default', order: 2, validation: { required: false, min: 0 }, editableRoles: ['OWNER', 'ACCOUNTANT'], visibleRoles: [], reportable: true, width: 'HALF' },
  { id: 'cf-4', key: 'servingMode', label: 'Service Style', type: 'RADIO', sectionId: 'default', order: 3, options: [{ label: 'Buffet', value: 'BUFFET' }, { label: 'Packed Meal Box', value: 'PACKED' }, { label: 'Plated', value: 'PLATED' }], validation: { required: true }, editableRoles: ['OWNER', 'ADMIN'], visibleRoles: [], reportable: true, width: 'HALF' },
];

const SEED_CONFIG_VERSIONS: ClientConfigVersion[] = [
  { configKey: 'pricing.default_markup', configType: 'PRICING_RULES', version: 1, status: 'SUPERSEDED', summary: 'Initial launch pricing rules', payload: { taxPct: 5, overageMultiplier: 1.1 }, publishedAt: '2026-10-01' },
  { configKey: 'pricing.default_markup', configType: 'PRICING_RULES', version: 2, status: 'PUBLISHED', summary: 'Updated overage multiplier to 1.12x', payload: { taxPct: 5, overageMultiplier: 1.12 }, publishedAt: '2026-12-10' },
];

const SEED_AUDIT: ClientAuditEntry[] = [
  { id: 'aud-1', timestamp: '2026-12-28 09:15', actor: 'owner@rekhacaters.com', moduleId: 'workflow-management', action: 'PUBLISH', summary: 'Published MEAL_TO_PRODUCTION v1 (immutable snapshot)' },
  { id: 'aud-2', timestamp: '2026-12-28 08:40', actor: 'system-event-bus', moduleId: 'purchase-management', action: 'CREATE', summary: 'Auto-created shortage draft PR-2026-1001 from MealCountApproved.v1' },
  { id: 'aud-3', timestamp: '2026-12-28 08:05', actor: 'owner@rekhacaters.com', moduleId: 'system-configuration', action: 'PUBLISH', summary: 'Published pricing.default_markup v2 (overage multiplier 1.12x)' },
];

const DEFAULT_UI_LAYOUT: UILayoutConfigDTO = {
  scopeType: 'TENANT',
  theme: { mode: 'LIGHT', primaryColor: '#0F2547', accentColor: '#16A34A', warningColor: '#EA580C', surfaceStyle: 'SOFT_SHADOW', cardRadius: 'LG' },
  menuCardDesign: 'PHOTO_TOP',
  imageDisplayMode: 'COVER',
  sidebarCollapsedByDefault: false,
  visibleSidebarPaths: [],
  hiddenSidebarPaths: [],
  tableColumns: {},
  dashboardWidgets: DEFAULT_WIDGETS,
  version: 1,
};

function loadPersisted(): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

interface ErpContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
  apiMode: 'LIVE' | 'PREVIEW';
  companies: ClientCompany[];
  foodItems: ClientFoodItem[];
  recipes: ClientRecipe[];
  menus: ClientMenuSlot[];
  inventory: ClientInventoryItem[];
  modules: ClientModule[];
  purchaseRequests: ClientPurchaseRequest[];
  mealCounts: ClientMealCount[];
  productionPlans: ClientProductionPlan[];
  wastageLogs: ClientWastageLog[];
  employees: ClientEmployee[];
  crmLeads: ClientCrmLead[];
  crmActivities: ClientCrmActivity[];
  crmProposals: ClientCrmProposal[];
  onboardings: ClientOnboarding[];
  attendanceRecords: ClientAttendanceEntry[];
  leaveRequests: ClientLeaveRequest[];
  shiftRosters: ClientShiftRoster[];
  salaryAdvances: ClientSalaryAdvance[];
  payrollRuns: ClientPayrollRun[];
  eventBookings: ClientEventBooking[];
  equipmentItems: ClientEquipmentItem[];
  equipmentDispatches: ClientEquipmentDispatch[];
  agencies: ClientCateringAgency[];
  agencyAllocations: ClientEventAgencyAllocation[];
  messes: ClientMessSite[];
  payments: ClientPayment[];
  vendorPayments: ClientVendorPayment[];
  suppliers: ClientSupplier[];
  stockMovements: ClientStockMovement[];
  businessProfile: ClientBusinessProfile;
  expenses: ClientExpense[];
  invoices: ClientInvoice[];
  notifications: ClientNotification[];
  rules: BusinessRuleDTO[];
  formFields: DynamicFieldDefinition[];
  configVersions: ClientConfigVersion[];
  workflows: StoredWorkflowSummary[];
  uiLayout: UILayoutConfigDTO;
  auditLogs: ClientAuditEntry[];
  addAudit: (moduleId: string, action: string, summary: string) => void;
  addNotification: (severity: ClientNotification['severity'], title: string, message: string) => void;
  markAllNotificationsRead: () => void;
  addCompany: (c: Omit<ClientCompany, 'id' | 'monthlyRevenue' | 'monthlyFoodCost' | 'dailyMealAvg'>) => void;
  addFoodItem: (item: Omit<ClientFoodItem, 'id'>) => void;
  toggleFoodAvailability: (id: string) => void;
  deleteFoodItem: (id: string) => void;
  addRecipe: (recipe: Omit<ClientRecipe, 'id' | 'version' | 'updatedAt'>) => ClientRecipe;
  updateRecipe: (id: string, patch: Partial<Omit<ClientRecipe, 'id' | 'version' | 'updatedAt'>>) => void;
  deleteRecipe: (id: string) => void;
  duplicateRecipe: (id: string) => ClientRecipe | null;
  assignFoodToMenu: (companyId: string, mealType: MealType, foodItemId: string) => void;
  removeFoodFromMenu: (companyId: string, mealType: MealType, foodItemId: string) => void;
  publishCompanyMenus: (companyId: string) => void;
  addInventoryItem: (item: Omit<ClientInventoryItem, 'id'>) => void;
  adjustInventoryStock: (id: string, delta: number, reason: string) => void;
  createPurchaseRequest: (input: { source: ClientPurchaseRequest['source']; neededByDate: string; items: ClientPurchaseRequestItem[] }) => ClientPurchaseRequest;
  approvePR: (prId: string) => void;
  receivePurchaseOrder: (prId: string) => void;
  addMealCount: (input: { companyId: string; messId?: string; serviceDate: string; mealType: MealType; plannedCount: number; actualCount: number; contractCount: number }) => void;
  approveMealCount: (id: string) => void;
  advanceProductionStatus: (id: string) => void;
  logWastage: (input: { serviceDate: string; foodItemName: string; preparedQty: number; wastedQty: number; unitCostPerKg: number; reason: string }) => void;
  addEmployee: (emp: Omit<ClientEmployee, 'id'>) => void;
  updateEmployee: (id: string, patch: Partial<ClientEmployee>) => void;
  exitEmployee: (id: string, exitReason: string, relievedAt: string) => void;
  addCrmLead: (input: {
    companyName: string;
    industry: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    city: string;
    source: CrmLeadSource;
    expectedDailyMeals: number;
    estimatedMonthlyValue: number;
    assignedTo: string;
    tastingDate?: string;
    nextFollowUpDate?: string;
    notes: string;
  }) => ClientCrmLead;
  updateCrmLeadStage: (leadId: string, stage: CrmLeadStage, lostReason?: string) => void;
  addCrmActivity: (leadId: string, type: CrmActivityType, summary: string, dueDate?: string) => void;
  createCrmProposal: (leadId: string, input: {
    breakfastRate: number;
    lunchRate: number;
    dinnerRate: number;
    snacksRate: number;
    expectedDailyMeals: number;
    serviceDaysPerMonth: number;
    taxPercent: number;
    validUntil: string;
    notes: string;
  }) => ClientCrmProposal;
  updateCrmProposalStatus: (proposalId: string, status: ClientCrmProposal['status']) => void;
  convertLeadToCompany: (leadId: string, input: { companyCode: string; paymentTermsDays: number; lunchRate: number; breakfastRate: number; dinnerRate: number; snacksRate: number }) => { ok: boolean; companyName?: string };
  addOnboarding: (input: {
    fullName: string;
    email: string;
    phone: string;
    designation: string;
    department: Department;
    locationLabel?: string;
    employmentType: EmploymentType;
    shift: Exclude<ShiftType, 'WEEKLY_OFF'>;
    expectedJoinDate: string;
    offeredMonthlySalary: number;
    assignedBuddy: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    panNumber?: string;
    emergencyContact?: string;
    notes: string;
  }) => ClientOnboarding;
  updateOnboardingTask: (onboardingId: string, taskId: string, status: OnboardingTaskStatus, documentRef?: string, notes?: string) => void;
  activateOnboarding: (onboardingId: string, force?: boolean) => { ok: boolean; message: string };
  markAttendance: (entry: Omit<ClientAttendanceEntry, 'id' | 'markedBy'>) => void;
  bulkMarkAllPresent: (date: string, shift: ShiftType) => void;
  assignShiftRoster: (input: { employeeId: string; rosterDate: string; shift: ShiftType; locationLabel?: string; notes?: string }) => void;
  addLeaveRequest: (input: { employeeId: string; leaveType: LeaveType; startDate: string; endDate: string; reason: string }) => void;
  decideLeaveRequest: (id: string, decision: 'APPROVED' | 'REJECTED', note?: string) => void;
  addSalaryAdvance: (input: { employeeId: string; amount: number; monthlyRecoveryAmount: number; reason: string }) => void;
  decideSalaryAdvance: (id: string, decision: 'APPROVED' | 'REJECTED') => void;
  generatePayrollRun: (payrollMonth: string, workingDays: number, overtimeMultiplier?: number, notes?: string) => ClientPayrollRun;
  adjustPayrollItem: (runId: string, itemId: string, patch: { bonus?: number; otherDeductions?: number; tdsDeduction?: number; overtimeHours?: number; remarks?: string }) => void;
  submitPayrollRun: (runId: string) => void;
  approvePayrollRun: (runId: string) => void;
  markPayrollRunPaid: (runId: string, paymentMethod: string, bankBatchRef?: string) => void;
  addEventBooking: (input: {
    title: string;
    eventType: EventType;
    clientName: string;
    clientPhone: string;
    clientEmail?: string;
    venueName: string;
    city: string;
    startDate: string;
    endDate: string;
    advanceReceived: number;
    taxPercent: number;
    miscCharges: number;
    leadId?: string;
    notes: string;
    subEvents: Array<Omit<ClientSubEvent, 'id'>>;
  }) => ClientEventBooking;
  addSubEvent: (bookingId: string, sub: Omit<ClientSubEvent, 'id'>) => void;
  toggleSubEventDish: (bookingId: string, subEventId: string, foodItemId: string) => void;
  updateEventStatus: (bookingId: string, status: EventBookingStatus, advanceReceived?: number) => void;
  createEventShortagePR: (bookingId: string) => { ok: boolean; message: string };
  generateEventInvoice: (bookingId: string) => { ok: boolean; invoiceNumber?: string };
  addAgency: (input: { name: string; category: AgencyCategory; contactPerson: string; phone: string; billingModel: 'PER_STAFF' | 'PER_PLATE' | 'FIXED_EVENT'; defaultRate: number; city: string }) => void;
  assignAgencyToEvent: (input: { eventBookingId: string; subEventId?: string; agencyId: string; headcountOrPlates: number; agreedRate: number; roleDescription: string }) => void;
  addEquipmentItem: (input: { code: string; name: string; tamilName?: string; category: EquipmentCategory; ownership: 'OWN' | 'RENTED'; totalQuantity: number; rentalRatePerEvent: number; replacementCost: number; unit: string; storageLocation?: string }) => void;
  updateEquipmentItem: (id: string, patch: Partial<ClientEquipmentItem>) => void;
  deleteEquipmentItem: (id: string) => void;
  deleteEventSubEvent: (bookingId: string, subEventId: string) => void;
  dispatchEquipment: (input: { eventBookingId: string; vehicleNumber?: string; supervisorName: string; dispatchDate: string; expectedReturnDate: string; notes: string; lines: Array<{ equipmentItemId: string; dispatchedQty: number }> }) => ClientEquipmentDispatch;
  returnEquipmentDispatch: (dispatchId: string, returnDate: string, lines: Array<{ equipmentItemId: string; returnedQty: number; damagedQty: number; missingQty: number }>, notes?: string) => void;
  addMess: (input: Omit<ClientMessSite, 'id' | 'status' | 'mealSchedule' | 'documents' | 'renewalHistory'>) => ClientMessSite;
  updateMess: (id: string, patch: Partial<ClientMessSite>) => void;
  renewMessContract: (messId: string, input: { newEndDate: string; breakfastRate?: number; lunchRate?: number; dinnerRate?: number; snacksRate?: number; notes: string }) => void;
  addMessDocument: (messId: string, label: string, ref: string) => void;
  generateMessBill: (messId: string, billingMonth: string, discountAmount?: number, dueDate?: string) => { ok: boolean; invoiceNumber?: string; totalAmount?: number };
  updateInventoryItem: (id: string, patch: Partial<ClientInventoryItem>) => void;
  deleteInventoryItem: (id: string) => void;
  rejectPR: (prId: string) => void;
  rejectMealCount: (id: string) => void;
  deleteMealCount: (id: string) => void;
  addProductionPlan: (input: Omit<ClientProductionPlan, 'id' | 'status'>) => void;
  deleteWastageLog: (id: string) => void;
  deleteExpense: (id: string) => void;
  updateCompany: (id: string, patch: Partial<ClientCompany>) => void;
  addSupplier: (input: Omit<ClientSupplier, 'id'>) => void;
  deleteSupplier: (id: string) => void;
  addExpense: (exp: Omit<ClientExpense, 'id' | 'status'>) => void;
  approveExpense: (id: string) => void;
  addInvoice: (input: { companyId: string; messId?: string; eventBookingId?: string; billingSource?: ClientInvoice['billingSource']; period: string; dueDate: string; totalAmount: number; subtotal?: number; discountAmount?: number; taxPercent?: number; taxAmount?: number; lines?: ClientInvoiceLine[]; notes?: string }) => ClientInvoice;
  approveInvoice: (id: string) => void;
  voidInvoice: (id: string) => void;
  recordPayment: (invoiceId: string, amount: number, details?: { paymentMethod?: PaymentMethodExtended; referenceNumber?: string; paymentDate?: string; status?: PaymentClearanceStatus; notes?: string }) => ClientPayment | null;
  updatePaymentClearance: (paymentId: string, nextStatus: PaymentClearanceStatus) => void;
  recordVendorPayment: (input: Omit<ClientVendorPayment, 'id' | 'payoutNumber'>) => ClientVendorPayment;
  updateBusinessProfile: (profile: ClientBusinessProfile) => void;
  toggleModule: (moduleId: string, enabled: boolean) => { ok: boolean; message: string; dependents?: string[] };
  addRule: (rule: BusinessRuleDTO) => void;
  addFormField: (field: DynamicFieldDefinition) => void;
  removeFormField: (id: string) => void;
  moveFormField: (id: string, dir: 'up' | 'down') => void;
  rollbackConfig: (configKey: string, targetVersion: number) => void;
  saveWorkflowVersion: (code: string, graph: WorkflowGraphDTO, publish?: boolean) => void;
  rollbackWorkflow: (code: string, targetVersion: number) => void;
  updateWidgets: (widgets: DashboardWidgetDTO[]) => void;
  restoreDefaultLayout: () => void;
  resetDemoData: () => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const initial = loadPersisted();

  const [darkMode, setDarkMode] = useState(false);
  const [apiMode] = useState<'LIVE' | 'PREVIEW'>('PREVIEW');
  const [companies, setCompanies] = useState<ClientCompany[]>((initial?.companies as ClientCompany[]) ?? SEED_COMPANIES);
  const [foodItems, setFoodItems] = useState<ClientFoodItem[]>((initial?.foodItems as ClientFoodItem[]) ?? SEED_FOOD_ITEMS);
  const [recipes, setRecipes] = useState<ClientRecipe[]>((initial?.recipes as ClientRecipe[]) ?? SEED_RECIPES);
  const [menus, setMenus] = useState<ClientMenuSlot[]>((initial?.menus as ClientMenuSlot[]) ?? SEED_MENUS);
  const [inventory, setInventory] = useState<ClientInventoryItem[]>((initial?.inventory as ClientInventoryItem[]) ?? SEED_INVENTORY);
  const [modules, setModules] = useState<ClientModule[]>(() => {
    const saved = initial?.modules as ClientModule[] | undefined;
    if (!saved) return INITIAL_MODULES;
    const savedIds = new Set(saved.map((m) => m.moduleId));
    const missing = INITIAL_MODULES.filter((m) => !savedIds.has(m.moduleId));
    return missing.length > 0 ? [...saved, ...missing] : saved;
  });
  const [purchaseRequests, setPurchaseRequests] = useState<ClientPurchaseRequest[]>((initial?.purchaseRequests as ClientPurchaseRequest[]) ?? SEED_PRs);
  const [mealCounts, setMealCounts] = useState<ClientMealCount[]>((initial?.mealCounts as ClientMealCount[]) ?? SEED_MEAL_COUNTS);
  const [productionPlans, setProductionPlans] = useState<ClientProductionPlan[]>((initial?.productionPlans as ClientProductionPlan[]) ?? SEED_PRODUCTION_PLANS);
  const [wastageLogs, setWastageLogs] = useState<ClientWastageLog[]>((initial?.wastageLogs as ClientWastageLog[]) ?? SEED_WASTAGE);
  const [employees, setEmployees] = useState<ClientEmployee[]>((initial?.employees as ClientEmployee[]) ?? SEED_EMPLOYEES);
  const [crmLeads, setCrmLeads] = useState<ClientCrmLead[]>((initial?.crmLeads as ClientCrmLead[]) ?? SEED_CRM_LEADS);
  const [crmActivities, setCrmActivities] = useState<ClientCrmActivity[]>((initial?.crmActivities as ClientCrmActivity[]) ?? SEED_CRM_ACTIVITIES);
  const [crmProposals, setCrmProposals] = useState<ClientCrmProposal[]>((initial?.crmProposals as ClientCrmProposal[]) ?? SEED_CRM_PROPOSALS);
  const [onboardings, setOnboardings] = useState<ClientOnboarding[]>((initial?.onboardings as ClientOnboarding[]) ?? SEED_ONBOARDINGS);
  const [attendanceRecords, setAttendanceRecords] = useState<ClientAttendanceEntry[]>((initial?.attendanceRecords as ClientAttendanceEntry[]) ?? SEED_ATTENDANCE_RECORDS);
  const [leaveRequests, setLeaveRequests] = useState<ClientLeaveRequest[]>((initial?.leaveRequests as ClientLeaveRequest[]) ?? SEED_LEAVE_REQUESTS);
  const [shiftRosters, setShiftRosters] = useState<ClientShiftRoster[]>((initial?.shiftRosters as ClientShiftRoster[]) ?? SEED_SHIFT_ROSTERS);
  const [salaryAdvances, setSalaryAdvances] = useState<ClientSalaryAdvance[]>((initial?.salaryAdvances as ClientSalaryAdvance[]) ?? SEED_SALARY_ADVANCES);
  const [payrollRuns, setPayrollRuns] = useState<ClientPayrollRun[]>((initial?.payrollRuns as ClientPayrollRun[]) ?? SEED_PAYROLL_RUNS);
  const [eventBookings, setEventBookings] = useState<ClientEventBooking[]>((initial?.eventBookings as ClientEventBooking[]) ?? SEED_EVENT_BOOKINGS);
  const [equipmentItems, setEquipmentItems] = useState<ClientEquipmentItem[]>((initial?.equipmentItems as ClientEquipmentItem[]) ?? SEED_EQUIPMENT);
  const [equipmentDispatches, setEquipmentDispatches] = useState<ClientEquipmentDispatch[]>((initial?.equipmentDispatches as ClientEquipmentDispatch[]) ?? SEED_EQUIPMENT_DISPATCHES);
  const [agencies, setAgencies] = useState<ClientCateringAgency[]>((initial?.agencies as ClientCateringAgency[]) ?? SEED_AGENCIES);
  const [agencyAllocations, setAgencyAllocations] = useState<ClientEventAgencyAllocation[]>((initial?.agencyAllocations as ClientEventAgencyAllocation[]) ?? SEED_AGENCY_ALLOCATIONS);
  const [messes, setMesses] = useState<ClientMessSite[]>((initial?.messes as ClientMessSite[]) ?? SEED_MESSES);
  const [payments, setPayments] = useState<ClientPayment[]>((initial?.payments as ClientPayment[]) ?? SEED_PAYMENTS);
  const [vendorPayments, setVendorPayments] = useState<ClientVendorPayment[]>((initial?.vendorPayments as ClientVendorPayment[]) ?? SEED_VENDOR_PAYMENTS);
  const [suppliers, setSuppliers] = useState<ClientSupplier[]>((initial?.suppliers as ClientSupplier[]) ?? SEED_SUPPLIERS);
  const [stockMovements, setStockMovements] = useState<ClientStockMovement[]>((initial?.stockMovements as ClientStockMovement[]) ?? SEED_STOCK_MOVEMENTS);
  const [businessProfile, setBusinessProfile] = useState<ClientBusinessProfile>((initial?.businessProfile as ClientBusinessProfile) ?? DEFAULT_BUSINESS_PROFILE);
  const [expenses, setExpenses] = useState<ClientExpense[]>((initial?.expenses as ClientExpense[]) ?? SEED_EXPENSES);
  const [invoices, setInvoices] = useState<ClientInvoice[]>((initial?.invoices as ClientInvoice[]) ?? SEED_INVOICES);
  const [notifications, setNotifications] = useState<ClientNotification[]>((initial?.notifications as ClientNotification[]) ?? SEED_NOTIFICATIONS);
  const [rules, setRules] = useState<BusinessRuleDTO[]>((initial?.rules as BusinessRuleDTO[]) ?? SEED_RULES);
  const [formFields, setFormFields] = useState<DynamicFieldDefinition[]>((initial?.formFields as DynamicFieldDefinition[]) ?? SEED_FORM_FIELDS);
  const [configVersions, setConfigVersions] = useState<ClientConfigVersion[]>((initial?.configVersions as ClientConfigVersion[]) ?? SEED_CONFIG_VERSIONS);
  const [workflows, setWorkflows] = useState<StoredWorkflowSummary[]>(
    (initial?.workflows as StoredWorkflowSummary[]) ?? [
      { code: 'MEAL_TO_PRODUCTION', name: INITIAL_WORKFLOW.name, triggerEvent: 'MealCountApproved.v1', activeVersion: 1, versions: [{ version: 1, status: 'PUBLISHED', createdAt: '2026-12-15', graph: INITIAL_WORKFLOW }] },
    ],
  );
  const [uiLayout, setUiLayout] = useState<UILayoutConfigDTO>((initial?.uiLayout as UILayoutConfigDTO) ?? DEFAULT_UI_LAYOUT);
  const [auditLogs, setAuditLogs] = useState<ClientAuditEntry[]>((initial?.auditLogs as ClientAuditEntry[]) ?? SEED_AUDIT);

  // Persist every operational change locally so edits survive browser refresh
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          companies, foodItems, recipes, menus, inventory, modules, purchaseRequests,
          mealCounts, productionPlans, wastageLogs, employees, crmLeads, crmActivities,
          crmProposals, onboardings, attendanceRecords, leaveRequests, shiftRosters,
          salaryAdvances, payrollRuns, eventBookings, equipmentItems, equipmentDispatches,
          agencies, agencyAllocations, messes, payments, vendorPayments, suppliers, stockMovements, businessProfile, expenses, invoices,
          notifications, rules, formFields, configVersions, workflows, uiLayout, auditLogs,
        }),
      );
    } catch {
      // ignore quota errors
    }
  }, [
    companies, foodItems, recipes, menus, inventory, modules, purchaseRequests,
    mealCounts, productionPlans, wastageLogs, employees, crmLeads, crmActivities,
    crmProposals, onboardings, attendanceRecords, leaveRequests, shiftRosters,
    salaryAdvances, payrollRuns, eventBookings, equipmentItems, equipmentDispatches,
    agencies, agencyAllocations, messes, payments, vendorPayments, suppliers, stockMovements, businessProfile, expenses, invoices,
    notifications, rules, formFields, configVersions, workflows, uiLayout, auditLogs,
  ]);

  const addAudit = (moduleId: string, action: string, summary: string) => {
    setAuditLogs((prev) => [
      { id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: 'owner@rekhacaters.com', moduleId, action, summary },
      ...prev,
    ]);
  };

  const addNotification = (severity: ClientNotification['severity'], title: string, message: string) => {
    setNotifications((prev) => [
      { id: `ntf-${Date.now()}`, severity, title, message, read: false, createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') },
      ...prev,
    ]);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const toggleDarkMode = () => {
    setDarkMode((d) => {
      const next = !d;
      document.documentElement.classList.toggle('dark', next);
      return next;
    });
  };

  const addCompany = (c: Omit<ClientCompany, 'id' | 'monthlyRevenue' | 'monthlyFoodCost' | 'dailyMealAvg'>) => {
    const id = `cmp-${Date.now()}`;
    setCompanies((prev) => [{ ...c, id, monthlyRevenue: 0, monthlyFoodCost: 0, dailyMealAvg: 0 }, ...prev]);
    addAudit('company-management', 'CREATE', `Onboarded client company ${c.name} (${c.code})`);
  };

  const addFoodItem = (item: Omit<ClientFoodItem, 'id'>) => {
    const id = `fd-${Date.now()}`;
    setFoodItems((prev) => [{ ...item, id }, ...prev]);
    addAudit('food-item-management', 'CREATE', `Added food item "${item.name}" (${item.sourceType})`);
  };

  const toggleFoodAvailability = (id: string) => {
    setFoodItems((prev) => prev.map((f) => (f.id === id ? { ...f, isAvailable: !f.isAvailable } : f)));
    addAudit('food-item-management', 'UPDATE', `Toggled availability for food item ${id}`);
  };

  const deleteFoodItem = (id: string) => {
    const target = foodItems.find((f) => f.id === id);
    setFoodItems((prev) => prev.filter((f) => f.id !== id));
    setMenus((prev) => prev.map((m) => ({ ...m, foodItemIds: m.foodItemIds.filter((fid) => fid !== id) })));
    addAudit('food-item-management', 'DELETE', `Removed food item "${target?.name ?? id}"`);
  };

  // ---- Recipe CRUD (Full Management Studio) ----
  const addRecipe = (input: Omit<ClientRecipe, 'id' | 'version' | 'updatedAt'>): ClientRecipe => {
    const created: ClientRecipe = {
      ...input,
      id: `rcp-${Date.now()}`,
      version: 1,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setRecipes((prev) => [created, ...prev]);
    setFoodItems((prev) => prev.map((f) => (f.id === input.foodItemId ? { ...f, hasRecipe: true } : f)));
    addAudit('recipe-management', 'CREATE', `Created recipe "${created.name}" (${created.items.length} ingredients, yield ${created.yieldServings})`);
    addNotification('SUCCESS', 'Recipe Created', `"${created.name}" is now linked and ready for costing & kitchen scaling.`);
    return created;
  };

  const updateRecipe = (id: string, patch: Partial<Omit<ClientRecipe, 'id' | 'version' | 'updatedAt'>>) => {
    setRecipes((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, ...patch, version: r.version + 1, updatedAt: new Date().toISOString().slice(0, 10) }
          : r,
      ),
    );
    if (patch.foodItemId) {
      setFoodItems((prev) => prev.map((f) => (f.id === patch.foodItemId ? { ...f, hasRecipe: true } : f)));
    }
    addAudit('recipe-management', 'UPDATE', `Updated recipe ${id} (version incremented)`);
  };

  const deleteRecipe = (id: string) => {
    const target = recipes.find((r) => r.id === id);
    if (!target) return;
    const remaining = recipes.filter((r) => r.id !== id);
    setRecipes(remaining);
    const stillLinked = remaining.some((r) => r.foodItemId === target.foodItemId);
    if (!stillLinked) {
      setFoodItems((prev) => prev.map((f) => (f.id === target.foodItemId ? { ...f, hasRecipe: false } : f)));
    }
    addAudit('recipe-management', 'DELETE', `Deleted recipe "${target.name}"`);
  };

  const duplicateRecipe = (id: string): ClientRecipe | null => {
    const target = recipes.find((r) => r.id === id);
    if (!target) return null;
    return addRecipe({
      ...target,
      name: `${target.name} (Copy)`,
      status: 'DRAFT',
      items: target.items.map((i) => ({ ...i })),
      instructions: [...target.instructions],
      allergens: [...target.allergens],
    });
  };

  const assignFoodToMenu = (companyId: string, mealType: MealType, foodItemId: string) => {
    setMenus((prev) =>
      prev.map((m) =>
        m.companyId === companyId && m.mealType === mealType && !m.foodItemIds.includes(foodItemId)
          ? { ...m, foodItemIds: [...m.foodItemIds, foodItemId], status: 'DRAFT' }
          : m,
      ),
    );
    addAudit('menu-management', 'UPDATE', `Assigned dish to ${mealType} menu (${companyId})`);
  };

  const removeFoodFromMenu = (companyId: string, mealType: MealType, foodItemId: string) => {
    setMenus((prev) =>
      prev.map((m) =>
        m.companyId === companyId && m.mealType === mealType
          ? { ...m, foodItemIds: m.foodItemIds.filter((id) => id !== foodItemId), status: 'DRAFT' }
          : m,
      ),
    );
  };

  const publishCompanyMenus = (companyId: string) => {
    setMenus((prev) => prev.map((m) => (m.companyId === companyId ? { ...m, status: 'PUBLISHED' } : m)));
    addAudit('menu-management', 'PUBLISH', `Published visual menus for company ${companyId}`);
  };

  const addInventoryItem = (item: Omit<ClientInventoryItem, 'id'>) => {
    setInventory((prev) => [{ ...item, id: `inv-${Date.now()}` }, ...prev]);
    addAudit('inventory-management', 'CREATE', `Added inventory SKU "${item.name}" (${item.sku})`);
  };

  const adjustInventoryStock = (id: string, delta: number, reason: string) => {
    const item = inventory.find((i) => i.id === id);
    const nextBalance = item ? Math.max(0, Math.round((item.currentQuantity + delta) * 100) / 100) : 0;
    setInventory((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, currentQuantity: nextBalance }
          : i,
      ),
    );
    if (item) {
      setStockMovements((prev) => [
        {
          id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          inventoryItemId: id,
          itemName: item.name,
          movementType: delta >= 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
          quantity: Math.abs(delta),
          balanceAfter: nextBalance,
          reason,
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
        ...prev,
      ]);
    }
    addAudit('stock-movement', delta >= 0 ? 'CREATE' : 'UPDATE', `Adjusted stock for ${item?.name ?? id} by ${delta >= 0 ? '+' : ''}${delta} (${reason})`);
  };

  const createPurchaseRequest = (input: { source: ClientPurchaseRequest['source']; neededByDate: string; items: ClientPurchaseRequestItem[] }): ClientPurchaseRequest => {
    const total = Math.round(input.items.reduce((s, it) => s + it.requestedQty * it.estimatedUnitPrice, 0));
    const pr: ClientPurchaseRequest = {
      id: `pr-${Date.now()}`,
      requestNumber: `PR-2026-${1003 + purchaseRequests.length}`,
      source: input.source,
      status: 'DRAFT',
      neededByDate: input.neededByDate,
      totalEstimatedAmount: total,
      itemSummary: input.items.map((it) => `${it.itemName} (${it.requestedQty} ${it.unit})`).join(', '),
      items: input.items,
    };
    setPurchaseRequests((prev) => [pr, ...prev]);
    addAudit('purchase-management', 'CREATE', `Created ${pr.requestNumber} (${pr.source}) for ₹${total.toLocaleString('en-IN')}`);
    addNotification('INFO', `Draft ${pr.requestNumber} Created`, pr.itemSummary);
    return pr;
  };

  const approvePR = (prId: string) => {
    setPurchaseRequests((prev) => prev.map((p) => (p.id === prId ? { ...p, status: 'APPROVED' } : p)));
    addAudit('purchase-management', 'APPROVE', `Approved purchase request ${prId}`);
  };

  const receivePurchaseOrder = (prId: string) => {
    const target = purchaseRequests.find((p) => p.id === prId);
    if (!target || target.status === 'RECEIVED') return;
    if (target.items?.length) {
      const nextMovements: ClientStockMovement[] = [];
      setInventory((prev) =>
        prev.map((inv) => {
          const match = target.items!.find((it) => it.inventoryItemId === inv.id);
          if (!match) return inv;
          const balanceAfter = Math.round((inv.currentQuantity + match.requestedQty) * 100) / 100;
          nextMovements.push({
            id: `sm-grn-${Date.now()}-${inv.id}`,
            inventoryItemId: inv.id,
            itemName: inv.name,
            movementType: 'IN_GRN',
            quantity: match.requestedQty,
            balanceAfter,
            reason: `GRN for ${target.requestNumber}`,
            createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          });
          return { ...inv, currentQuantity: balanceAfter };
        }),
      );
      if (nextMovements.length > 0) setStockMovements((prev) => [...nextMovements, ...prev]);
    }
    setPurchaseRequests((prev) => prev.map((p) => (p.id === prId ? { ...p, status: 'RECEIVED' } : p)));
    addAudit('purchase-management', 'UPDATE', `GRN received for ${target.requestNumber} — stock updated in Inventory`);
    addNotification('SUCCESS', `GRN Completed: ${target.requestNumber}`, 'Received quantities have been added to Inventory stock.');
  };

  const addMealCount = (input: { companyId: string; messId?: string; serviceDate: string; mealType: MealType; plannedCount: number; actualCount: number; contractCount: number }) => {
    const overage = input.actualCount > input.contractCount;
    const mc: ClientMealCount = {
      id: `mc-${Date.now()}`,
      ...input,
      status: overage ? 'PENDING_APPROVAL' : 'APPROVED',
    };
    setMealCounts((prev) => [mc, ...prev]);
    addAudit('meal-count-management', 'CREATE', `Submitted ${input.mealType} count (${input.actualCount}) — ${overage ? 'overage approval required' : 'auto-approved'}`);
    if (overage) {
      addNotification('WARNING', 'Meal Count Overage Detected', `${input.actualCount} exceeds contract baseline ${input.contractCount}.`);
    }
  };

  const approveMealCount = (id: string) => {
    const target = mealCounts.find((m) => m.id === id);
    setMealCounts((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'APPROVED' } : m)));
    if (target) {
      const slot = menus.find((m) => m.companyId === target.companyId && m.mealType === target.mealType);
      const dishNames = (slot?.foodItemIds ?? []).map((fid) => foodItems.find((f) => f.id === fid)?.name ?? fid);
      setProductionPlans((prev) => [
        { id: `pp-${Date.now()}`, companyId: target.companyId, mealCountId: target.id, serviceDate: target.serviceDate, mealType: target.mealType, totalServings: target.actualCount, status: 'PLANNED', dishNames: dishNames.length ? dishNames : ['Scheduled Menu Batch'] },
        ...prev,
      ]);

      // Calculate actual shortages from linked recipes
      const shortages: ClientPurchaseRequestItem[] = [];
      for (const fid of slot?.foodItemIds ?? []) {
        const rcp = recipes.find((r) => r.foodItemId === fid);
        if (!rcp) continue;
        const factor = target.actualCount / Math.max(1, rcp.yieldServings);
        for (const ing of rcp.items) {
          const inv = inventory.find((i) => i.id === ing.inventoryItemId);
          if (!inv) continue;
          const needed = Math.round(ing.quantityPerYield * factor * (1 + ing.wastageBufferPercent / 100) * 100) / 100;
          if (needed > inv.currentQuantity) {
            shortages.push({
              inventoryItemId: inv.id,
              itemName: inv.name,
              requestedQty: Math.round((needed - inv.currentQuantity) * 100) / 100,
              unit: inv.unit,
              estimatedUnitPrice: inv.unitCost,
            });
          }
        }
      }

      if (shortages.length > 0) {
        createPurchaseRequest({ source: 'EVENT_SHORTAGE', neededByDate: target.serviceDate, items: shortages });
      }
      addAudit('meal-count-management', 'APPROVE', `Approved ${target.actualCount} servings → created Production Plan & checked ${shortages.length} shortages`);
    }
  };

  const advanceProductionStatus = (id: string) => {
    setProductionPlans((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status: p.status === 'PLANNED' ? 'IN_PROGRESS' : 'COMPLETED' }
          : p,
      ),
    );
    addAudit('kitchen-production', 'UPDATE', `Advanced kitchen batch ${id} status`);
  };

  const logWastage = (input: { serviceDate: string; foodItemName: string; preparedQty: number; wastedQty: number; unitCostPerKg: number; reason: string }) => {
    const wastagePercent = Math.round((input.wastedQty / Math.max(0.1, input.preparedQty)) * 10000) / 100;
    const estimatedCost = Math.round(input.wastedQty * input.unitCostPerKg);
    setWastageLogs((prev) => [{ id: `wst-${Date.now()}`, serviceDate: input.serviceDate, foodItemName: input.foodItemName, preparedQty: input.preparedQty, wastedQty: input.wastedQty, wastagePercent, estimatedCost, reason: input.reason }, ...prev]);
    addAudit('kitchen-production', 'CREATE', `Logged food wastage for ${input.foodItemName}: ${wastagePercent}% (₹${estimatedCost})`);
    if (wastagePercent > 4) {
      addNotification('WARNING', 'Wastage Threshold Exceeded (>4%)', `${input.foodItemName}: ${wastagePercent}% wasted (₹${estimatedCost}).`);
    }
  };

  const addEmployee = (emp: Omit<ClientEmployee, 'id'>) => {
    setEmployees((prev) => [{ ...emp, id: `emp-${Date.now()}` }, ...prev]);
    addAudit('employee-management', 'CREATE', `Onboarded staff "${emp.fullName}" (${emp.designation})`);
  };

  const updateEmployee = (id: string, patch: Partial<ClientEmployee>) => {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    addAudit('employee-management', 'UPDATE', `Updated employee profile / salary structure (${id})`);
  };

  const exitEmployee = (id: string, exitReason: string, relievedAt: string) => {
    const emp = employees.find((e) => e.id === id);
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'EXITED', exitReason, relievedAt } : e)));
    addAudit('employee-management', 'UPDATE', `Processed exit for ${emp?.fullName ?? id} (${exitReason}, relieved ${relievedAt})`);
    addNotification('INFO', `Employee Offboarded: ${emp?.fullName ?? id}`, `Marked as EXITED effective ${relievedAt}. Excluded from future payroll runs.`);
  };

  // ---- CRM ----
  const addCrmLead: ErpContextValue['addCrmLead'] = (input) => {
    const now = new Date().toISOString().slice(0, 10);
    const est = input.estimatedMonthlyValue > 0 ? input.estimatedMonthlyValue : input.expectedDailyMeals * 125 * 26;
    const lead: ClientCrmLead = {
      id: `lead-${Date.now()}`,
      leadNumber: `LD-2026-${107 + crmLeads.length}`,
      ...input,
      estimatedMonthlyValue: est,
      stage: 'NEW',
      createdAt: now,
      updatedAt: now,
    };
    setCrmLeads((prev) => [lead, ...prev]);
    setCrmActivities((prev) => [
      { id: `act-${Date.now()}`, leadId: lead.id, type: 'NOTE', summary: `Lead created (${input.source}, ${input.expectedDailyMeals} est. meals/day).`, createdBy: input.assignedTo, createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') },
      ...prev,
    ]);
    addAudit('crm-management', 'CREATE', `Added CRM lead "${lead.companyName}" (${lead.leadNumber})`);
    return lead;
  };

  const updateCrmLeadStage = (leadId: string, stage: CrmLeadStage, lostReason?: string) => {
    const lead = crmLeads.find((l) => l.id === leadId);
    if (!lead) return;
    const prevStage = lead.stage;
    setCrmLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage, lostReason: lostReason ?? l.lostReason, updatedAt: new Date().toISOString().slice(0, 10) } : l)));
    setCrmActivities((prev) => [
      { id: `act-${Date.now()}`, leadId, type: 'STAGE_CHANGE', summary: `Stage moved ${prevStage} → ${stage}${lostReason ? ` (${lostReason})` : ''}`, createdBy: 'CRM Team', createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') },
      ...prev,
    ]);
    addAudit('crm-management', 'UPDATE', `Lead ${lead.companyName}: ${prevStage} → ${stage}`);
  };

  const addCrmActivity = (leadId: string, type: CrmActivityType, summary: string, dueDate?: string) => {
    setCrmActivities((prev) => [
      { id: `act-${Date.now()}`, leadId, type, summary, dueDate, createdBy: 'CRM Team', createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') },
      ...prev,
    ]);
    addAudit('crm-management', 'CREATE', `Logged CRM ${type} activity on ${leadId}`);
  };

  const createCrmProposal: ErpContextValue['createCrmProposal'] = (leadId, input) => {
    const perDay = input.breakfastRate * 0.4 + input.lunchRate + input.dinnerRate * 0.3 + input.snacksRate * 0.5;
    const monthlyEstimatedValue = round2(input.expectedDailyMeals * perDay * input.serviceDaysPerMonth * (1 + input.taxPercent / 100));
    const prp: ClientCrmProposal = {
      id: `prp-${Date.now()}`,
      proposalNumber: `PRP-2026-${203 + crmProposals.length}`,
      leadId,
      ...input,
      monthlyEstimatedValue,
      status: 'DRAFT',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setCrmProposals((prev) => [prp, ...prev]);
    setCrmLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, estimatedMonthlyValue: monthlyEstimatedValue, updatedAt: prp.createdAt } : l)));
    setCrmActivities((prev) => [
      { id: `act-${Date.now()}`, leadId, type: 'PROPOSAL', summary: `Created proposal ${prp.proposalNumber} (₹${monthlyEstimatedValue.toLocaleString('en-IN')}/mo incl. tax).`, createdBy: 'CRM Team', createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') },
      ...prev,
    ]);
    addAudit('crm-management', 'CREATE', `Generated proposal ${prp.proposalNumber} (₹${monthlyEstimatedValue.toLocaleString('en-IN')}/mo)`);
    return prp;
  };

  const updateCrmProposalStatus = (proposalId: string, status: ClientCrmProposal['status']) => {
    const target = crmProposals.find((p) => p.id === proposalId);
    setCrmProposals((prev) =>
      prev.map((p) =>
        p.id === proposalId
          ? { ...p, status, sentAt: status === 'SENT' ? new Date().toISOString().slice(0, 10) : p.sentAt, acceptedAt: status === 'ACCEPTED' ? new Date().toISOString().slice(0, 10) : p.acceptedAt }
          : p,
      ),
    );
    if (target && status === 'SENT') {
      updateCrmLeadStage(target.leadId, 'PROPOSAL_SENT');
    }
    if (target && status === 'ACCEPTED') {
      updateCrmLeadStage(target.leadId, 'WON');
    }
  };

  const convertLeadToCompany: ErpContextValue['convertLeadToCompany'] = (leadId, input) => {
    const lead = crmLeads.find((l) => l.id === leadId);
    if (!lead || lead.convertedCompanyId) return { ok: false };
    const companyId = `cmp-${Date.now()}`;
    const newCompany: ClientCompany = {
      id: companyId,
      code: input.companyCode.toUpperCase(),
      name: lead.companyName,
      industry: lead.industry,
      contactName: lead.contactName,
      contactEmail: lead.contactEmail || `ops@${input.companyCode.toLowerCase()}.com`,
      contactPhone: lead.contactPhone,
      coverImageUrl: '/images/veg-meals.jpg',
      locations: [{ name: `${lead.city} Campus Mess`, city: lead.city, capacity: Math.round(lead.expectedDailyMeals * 1.25) }],
      contractNumber: `CTR-${input.companyCode.toUpperCase()}-2027`,
      contractEnd: '2027-12-31',
      contractStatus: 'ACTIVE',
      monthlyRevenue: Math.round(lead.estimatedMonthlyValue),
      monthlyFoodCost: Math.round(lead.estimatedMonthlyValue * 0.48),
      dailyMealAvg: lead.expectedDailyMeals,
      paymentTermsDays: input.paymentTermsDays,
      customAttributes: { convertedFromLead: lead.leadNumber, lunchRate: input.lunchRate, breakfastRate: input.breakfastRate },
    };
    setCompanies((prev) => [newCompany, ...prev]);
    setCrmLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: 'WON', convertedCompanyId: companyId } : l)));
    setCrmActivities((prev) => [
      { id: `act-${Date.now()}`, leadId, type: 'STAGE_CHANGE', summary: `Converted to Client Company ${newCompany.code} & Contract ${newCompany.contractNumber}.`, createdBy: 'CRM Team', createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') },
      ...prev,
    ]);
    addAudit('crm-management', 'APPROVE', `Converted Won lead "${lead.companyName}" → Company ${newCompany.code}`);
    addNotification('SUCCESS', `New Client Converted: ${lead.companyName}`, `Added to Companies & Contracts as ${newCompany.code}. Ready for menu planning & billing!`);
    return { ok: true, companyName: lead.companyName };
  };

  // ---- Employee Onboarding ----
  const addOnboarding: ErpContextValue['addOnboarding'] = (input) => {
    const rec: ClientOnboarding = {
      id: `onb-${Date.now()}`,
      onboardingCode: `ONB-2026-${String(onboardings.length + 1).padStart(3, '0')}`,
      ...input,
      stage: 'OFFER_ACCEPTED',
      tasks: createStandardOnboardingTasks(input.department, input.expectedJoinDate),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setOnboardings((prev) => [rec, ...prev]);
    addAudit('employee-onboarding', 'CREATE', `Started onboarding for ${rec.fullName} (${rec.designation}, ${rec.onboardingCode})`);
    return rec;
  };

  const updateOnboardingTask: ErpContextValue['updateOnboardingTask'] = (onboardingId, taskId, status, documentRef, notes) => {
    setOnboardings((prev) =>
      prev.map((rec) => {
        if (rec.id !== onboardingId) return rec;
        const nextTasks = rec.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status,
                documentRef: documentRef !== undefined ? documentRef : t.documentRef,
                notes: notes !== undefined ? notes : t.notes,
                verifiedBy: status === 'VERIFIED' ? 'HR Manager' : t.verifiedBy,
                verifiedAt: status === 'VERIFIED' ? new Date().toISOString().slice(0, 10) : t.verifiedAt,
              }
            : t,
        );
        const reqTasks = nextTasks.filter((t) => t.required);
        const verifiedCount = reqTasks.filter((t) => t.status === 'VERIFIED').length;
        const nextStage =
          rec.stage === 'COMPLETED'
            ? 'COMPLETED'
            : verifiedCount === reqTasks.length && reqTasks.length > 0
              ? 'READY_TO_ACTIVATE'
              : nextTasks.some((t) => t.status === 'VERIFIED' || t.status === 'SUBMITTED')
                ? 'VERIFICATION'
                : 'DOCUMENTS_PENDING';
        return { ...rec, tasks: nextTasks, stage: nextStage };
      }),
    );
    addAudit('employee-onboarding', 'UPDATE', `Updated onboarding checklist task ${taskId} → ${status}`);
  };

  const activateOnboarding = (onboardingId: string, force = false) => {
    const rec = onboardings.find((o) => o.id === onboardingId);
    if (!rec) return { ok: false, message: 'Candidate not found' };
    if (rec.employeeId) return { ok: true, message: `${rec.fullName} is already activated.` };
    const missing = rec.tasks.filter((t) => t.required && t.status !== 'VERIFIED');
    if (missing.length > 0 && !force) {
      return { ok: false, message: `Verify remaining mandatory checks first: ${missing.map((m) => m.title).join(', ')}` };
    }
    const empCode = `EMP-${String(employees.length + 1).padStart(3, '0')}`;
    const newEmp: ClientEmployee = {
      id: `emp-${Date.now()}`,
      employeeCode: empCode,
      fullName: rec.fullName,
      designation: rec.designation,
      department: rec.department,
      locationLabel: rec.locationLabel,
      phone: rec.phone,
      email: rec.email,
      employmentType: rec.employmentType,
      shift: rec.shift,
      monthlySalary: rec.offeredMonthlySalary,
      basicPct: 50,
      hraPct: 20,
      conveyanceFixed: rec.offeredMonthlySalary > 21000 ? 1600 : 1000,
      pfApplicable: true,
      esiApplicable: rec.offeredMonthlySalary <= 21000,
      bankName: rec.bankName,
      bankAccountNumber: rec.bankAccountNumber,
      bankIfsc: rec.bankIfsc,
      panNumber: rec.panNumber,
      emergencyContact: rec.emergencyContact,
      onboardingId: rec.id,
      joinedAt: rec.expectedJoinDate,
      attendanceRatePct: 100,
      status: 'ACTIVE',
    };
    setEmployees((prev) => [newEmp, ...prev]);
    setOnboardings((prev) =>
      prev.map((o) => (o.id === onboardingId ? { ...o, stage: 'COMPLETED', employeeId: newEmp.id, completedAt: new Date().toISOString().slice(0, 10) } : o)),
    );
    addAudit('employee-onboarding', 'APPROVE', `Activated ${rec.fullName} as ${empCode} — synced to Employees, Attendance & Payroll`);
    addNotification('SUCCESS', `Employee Activated: ${rec.fullName}`, `${empCode} (${rec.department}) is now active for attendance and payroll.`);
    return { ok: true, message: `${rec.fullName} activated as ${empCode}` };
  };

  // ---- Attendance, Shifts & Leave ----
  const refreshAttendanceRate = (records: ClientAttendanceEntry[], employeeId: string, month: string) => {
    const rows = records.filter((a) => a.employeeId === employeeId && a.attendanceDate.startsWith(month) && a.status !== 'WEEKLY_OFF' && a.status !== 'HOLIDAY');
    if (rows.length === 0) return;
    const score = rows.reduce((s, r) => s + (r.status === 'PRESENT' || r.status === 'LATE' ? 1 : r.status === 'HALF_DAY' ? 0.5 : 0), 0);
    const pct = Math.round((score / rows.length) * 100);
    setEmployees((prev) => prev.map((e) => (e.id === employeeId ? { ...e, attendanceRatePct: pct } : e)));
  };

  const markAttendance = (entry: Omit<ClientAttendanceEntry, 'id' | 'markedBy'>) => {
    setAttendanceRecords((prev) => {
      const idx = prev.findIndex((a) => a.employeeId === entry.employeeId && a.attendanceDate === entry.attendanceDate);
      const nextEntry: ClientAttendanceEntry = {
        id: idx >= 0 ? prev[idx].id : `att-${entry.employeeId}-${entry.attendanceDate}`,
        ...entry,
        markedBy: 'owner@rekhacaters.com',
      };
      const updated = idx >= 0 ? prev.map((x, i) => (i === idx ? nextEntry : x)) : [nextEntry, ...prev];
      refreshAttendanceRate(updated, entry.employeeId, entry.attendanceDate.slice(0, 7));
      return updated;
    });
  };

  const bulkMarkAllPresent = (date: string, shift: ShiftType) => {
    const active = employees.filter((e) => e.status !== 'EXITED');
    setAttendanceRecords((prev) => {
      const filtered = prev.filter((a) => a.attendanceDate !== date);
      const added: ClientAttendanceEntry[] = active.map((e) => ({
        id: `att-${e.id}-${date}`,
        employeeId: e.id,
        attendanceDate: date,
        status: 'PRESENT' as AttendanceStatus,
        shift: shift || e.shift || 'MORNING',
        checkInTime: '06:30',
        checkOutTime: '15:00',
        overtimeHours: 0,
        lateMinutes: 0,
        markedBy: 'bulk-supervisor',
      }));
      return [...added, ...filtered];
    });
    addAudit('attendance-management', 'CREATE', `Bulk marked ${active.length} staff PRESENT for ${date}`);
  };

  const assignShiftRoster: ErpContextValue['assignShiftRoster'] = (input) => {
    setShiftRosters((prev) => {
      const idx = prev.findIndex((r) => r.employeeId === input.employeeId && r.rosterDate === input.rosterDate);
      const rec: ClientShiftRoster = { id: idx >= 0 ? prev[idx].id : `shf-${Date.now()}-${input.employeeId}`, ...input };
      return idx >= 0 ? prev.map((x, i) => (i === idx ? rec : x)) : [rec, ...prev];
    });
    addAudit('attendance-management', 'UPDATE', `Assigned ${input.shift} shift to ${input.employeeId} on ${input.rosterDate}`);
  };

  const addLeaveRequest: ErpContextValue['addLeaveRequest'] = (input) => {
    const days = Math.max(1, enumerateDates(input.startDate, input.endDate).length);
    const rec: ClientLeaveRequest = {
      id: `lv-${Date.now()}`,
      requestNumber: `LV-2026-${43 + leaveRequests.length}`,
      ...input,
      totalDays: days,
      isPaid: input.leaveType !== 'UNPAID',
      status: 'PENDING',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setLeaveRequests((prev) => [rec, ...prev]);
    addAudit('leave-management', 'CREATE', `Leave request ${rec.requestNumber} (${rec.leaveType}, ${days}d) submitted`);
    if (days > 3) {
      addNotification('WARNING', 'Long Leave Approval Needed', `${rec.requestNumber} exceeds 3 days — HR/Operations Manager review required.`);
    }
  };

  const decideLeaveRequest = (id: string, decision: 'APPROVED' | 'REJECTED', note?: string) => {
    const target = leaveRequests.find((l) => l.id === id);
    if (!target) return;
    setLeaveRequests((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, status: decision, approvedBy: 'owner@rekhacaters.com', approvedAt: new Date().toISOString().slice(0, 10), rejectionNote: note }
          : l,
      ),
    );
    if (decision === 'APPROVED') {
      const emp = employees.find((e) => e.id === target.employeeId);
      for (const dateStr of enumerateDates(target.startDate, target.endDate)) {
        markAttendance({
          employeeId: target.employeeId,
          attendanceDate: dateStr,
          status: target.isPaid ? 'ON_LEAVE' : 'ABSENT',
          shift: emp?.shift ?? 'MORNING',
          overtimeHours: 0,
          lateMinutes: 0,
          notes: `${target.leaveType} Leave (${target.requestNumber})`,
        });
      }
      addNotification('INFO', `Leave Approved & Synced: ${target.requestNumber}`, `${target.totalDays} day(s) auto-updated in Attendance muster roll.`);
    }
    addAudit('leave-management', decision === 'APPROVED' ? 'APPROVE' : 'REJECT', `${decision} leave request ${target.requestNumber}`);
  };

  // ---- Advances & Payroll ----
  const addSalaryAdvance: ErpContextValue['addSalaryAdvance'] = (input) => {
    const adv: ClientSalaryAdvance = {
      id: `adv-${Date.now()}`,
      advanceNumber: `ADV-2026-${13 + salaryAdvances.length}`,
      ...input,
      balanceAmount: input.amount,
      requestedDate: new Date().toISOString().slice(0, 10),
      status: 'PENDING',
    };
    setSalaryAdvances((prev) => [adv, ...prev]);
    addAudit('salary-management', 'CREATE', `Salary advance ${adv.advanceNumber} requested (₹${adv.amount.toLocaleString('en-IN')})`);
  };

  const decideSalaryAdvance = (id: string, decision: 'APPROVED' | 'REJECTED') => {
    setSalaryAdvances((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: decision, approvedBy: 'owner@rekhacaters.com', approvedAt: new Date().toISOString().slice(0, 10) } : a)),
    );
    addAudit('salary-management', decision === 'APPROVED' ? 'APPROVE' : 'REJECT', `${decision} salary advance ${id}`);
  };

  const generatePayrollRun = (payrollMonth: string, workingDays: number, overtimeMultiplier = 1.5, notes?: string): ClientPayrollRun => {
    const existingPaid = payrollRuns.find((r) => r.payrollMonth === payrollMonth && r.status === 'PAID');
    if (existingPaid) return existingPaid;
    const run = buildPayrollRun({
      employees,
      attendance: attendanceRecords,
      leaves: leaveRequests,
      advances: salaryAdvances,
      payrollMonth,
      workingDays,
      overtimeMultiplier,
      notes,
    });
    setPayrollRuns((prev) => [run, ...prev.filter((r) => r.payrollMonth !== payrollMonth)]);
    addAudit('salary-management', 'CREATE', `Generated payroll run ${run.runNumber} (${run.totalEmployees} staff, Net ₹${run.totalNetPayable.toLocaleString('en-IN')})`);
    addNotification('INFO', `Payroll Calculated: ${run.runNumber}`, `Ready for review & Owner approval (Net ₹${run.totalNetPayable.toLocaleString('en-IN')}).`);
    return run;
  };

  const adjustPayrollItem: ErpContextValue['adjustPayrollItem'] = (runId, itemId, patch) => {
    setPayrollRuns((prev) =>
      prev.map((run) => {
        if (run.id !== runId || (run.status !== 'DRAFT' && run.status !== 'CALCULATED')) return run;
        const items = run.items.map((item) => {
          if (item.id !== itemId) return item;
          const bonus = patch.bonus !== undefined ? round2(patch.bonus) : item.bonus;
          const otherDeductions = patch.otherDeductions !== undefined ? round2(patch.otherDeductions) : item.otherDeductions;
          const tdsDeduction = patch.tdsDeduction !== undefined ? round2(patch.tdsDeduction) : item.tdsDeduction;
          const overtimeHours = patch.overtimeHours !== undefined ? patch.overtimeHours : item.overtimeHours;
          const hourlyRate = item.baseSalary / Math.max(1, item.workingDays * 8);
          const overtimePay = patch.overtimeHours !== undefined ? round2(hourlyRate * run.overtimeMultiplier * overtimeHours) : item.overtimePay;
          const grossEarnings = round2(item.basicPay + item.hraPay + item.conveyanceAllowance + item.specialAllowance + overtimePay + bonus);
          const deductions = round2(item.pfDeduction + item.esiDeduction + item.ptDeduction + tdsDeduction + item.lopDeduction + item.advanceRecovery + otherDeductions);
          const netPayable = round2(Math.max(0, grossEarnings - deductions));
          return { ...item, bonus, otherDeductions, tdsDeduction, overtimeHours, overtimePay, grossEarnings, deductions, netPayable, remarks: patch.remarks ?? item.remarks };
        });
        return recomputePayrollRunTotals({ ...run, items });
      }),
    );
  };

  const submitPayrollRun = (runId: string) => {
    setPayrollRuns((prev) =>
      prev.map((r) => (r.id === runId ? { ...r, status: 'PENDING_APPROVAL', items: r.items.map((i) => ({ ...i, status: 'PENDING_APPROVAL' })) } : r)),
    );
    addAudit('salary-management', 'UPDATE', `Submitted payroll run ${runId} for Owner approval`);
  };

  const approvePayrollRun = (runId: string) => {
    const target = payrollRuns.find((r) => r.id === runId);
    if (!target) return;
    setPayrollRuns((prev) =>
      prev.map((r) =>
        r.id === runId
          ? { ...r, status: 'APPROVED', approvedBy: 'owner@rekhacaters.com', approvedAt: new Date().toISOString().slice(0, 10), items: r.items.map((i) => ({ ...i, status: 'APPROVED' })) }
          : r,
      ),
    );
    const expExists = expenses.some((e) => e.description.includes(target.runNumber));
    if (!expExists) {
      setExpenses((prev) => [
        {
          id: `exp-pay-${target.id}`,
          category: 'SALARIES',
          description: `Monthly Payroll ${target.runNumber} (${target.payrollMonth}) — ${target.totalEmployees} staff`,
          amount: Math.round(target.totalNetPayable + target.employerPfTotal + target.employerEsiTotal),
          expenseDate: new Date().toISOString().slice(0, 10),
          status: 'APPROVED',
        },
        ...prev,
      ]);
    }
    addAudit('salary-management', 'APPROVE', `Approved payroll ${target.runNumber} & posted Expense entry (₹${target.totalNetPayable.toLocaleString('en-IN')} net)`);
    addNotification('SUCCESS', `Payroll Approved: ${target.runNumber}`, `Approved & posted to Expenses. Ready for NEFT bank disbursement.`);
  };

  const markPayrollRunPaid = (runId: string, paymentMethod: string, bankBatchRef?: string) => {
    const target = payrollRuns.find((r) => r.id === runId);
    if (!target || target.status !== 'APPROVED') return;
    const batchRef = bankBatchRef || `NEFT-${target.payrollMonth.replace('-', '')}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const paidAt = new Date().toISOString().slice(0, 10);

    setPayrollRuns((prev) =>
      prev.map((r) =>
        r.id === runId
          ? {
              ...r,
              status: 'PAID',
              paymentMethod,
              bankBatchRef: batchRef,
              paidAt,
              items: r.items.map((i) => ({ ...i, status: 'PAID', paidAt, paymentRef: `${batchRef}-${i.employeeCode}` })),
            }
          : r,
      ),
    );

    setSalaryAdvances((prev) =>
      prev.map((adv) => {
        const line = target.items.find((i) => i.employeeId === adv.employeeId && i.advanceRecovery > 0);
        if (!line || (adv.status !== 'APPROVED' && adv.status !== 'RECOVERING')) return adv;
        const balanceAmount = round2(Math.max(0, adv.balanceAmount - line.advanceRecovery));
        return { ...adv, balanceAmount, status: balanceAmount <= 0 ? 'RECOVERED' : 'RECOVERING' };
      }),
    );

    addAudit('salary-management', 'EXECUTE', `Disbursed payroll ${target.runNumber} via ${paymentMethod} (Batch ${batchRef}). Advance balances updated.`);
    addNotification('SUCCESS', `Payroll Disbursed: ${target.runNumber}`, `Batch ${batchRef} completed! Payslips & NEFT export ready.`);
  };

  // ---- Hybrid Event / Wedding Catering, Crockery Gate Pass & Agencies ----
  const addEventBooking: ErpContextValue['addEventBooking'] = (input) => {
    const rec = recalcEventTotals({
      id: `evt-${Date.now()}`,
      bookingNumber: `EVT-2027-${String(eventBookings.length + 1).padStart(3, '0')}`,
      ...input,
      status: input.advanceReceived > 0 ? 'CONFIRMED' : 'ENQUIRY',
      subtotal: 0,
      taxAmount: 0,
      totalAmount: 0,
      subEvents: input.subEvents.map((se, idx) => ({ ...se, id: `sub-${Date.now()}-${idx}` })),
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setEventBookings((prev) => [rec, ...prev]);
    addAudit('event-booking-management', 'CREATE', `Booked event "${rec.title}" (${rec.bookingNumber}, ${rec.subEvents.length} functions)`);
    addNotification('SUCCESS', `Event Booking Created: ${rec.bookingNumber}`, `${rec.title} — ${rec.startDate} to ${rec.endDate} (${formatSimpleINR(rec.totalAmount)})`);
    return rec;
  };

  const formatSimpleINR = (v: number) => `₹${Math.round(v).toLocaleString('en-IN')}`;

  const addSubEvent = (bookingId: string, sub: Omit<ClientSubEvent, 'id'>) => {
    setEventBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? recalcEventTotals({ ...b, subEvents: [...b.subEvents, { ...sub, id: `sub-${Date.now()}` }] })
          : b,
      ),
    );
    addAudit('event-booking-management', 'UPDATE', `Added sub-event "${sub.title}" to booking ${bookingId}`);
  };

  const toggleSubEventDish = (bookingId: string, subEventId: string, foodItemId: string) => {
    setEventBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId) return b;
        return {
          ...b,
          subEvents: b.subEvents.map((se) => {
            if (se.id !== subEventId) return se;
            const has = se.foodItemIds.includes(foodItemId);
            return { ...se, foodItemIds: has ? se.foodItemIds.filter((id) => id !== foodItemId) : [...se.foodItemIds, foodItemId] };
          }),
        };
      }),
    );
  };

  const updateEventStatus = (bookingId: string, status: EventBookingStatus, advanceReceived?: number) => {
    setEventBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId ? { ...b, status, advanceReceived: advanceReceived !== undefined ? advanceReceived : b.advanceReceived } : b,
      ),
    );
    addAudit('event-booking-management', 'UPDATE', `Updated event ${bookingId} status → ${status}`);
  };

  const createEventShortagePR = (bookingId: string) => {
    const booking = eventBookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, message: 'Event booking not found' };
    const sheet = computeEventRawMaterials(booking, recipes, inventory);
    const shortages = sheet.lines.filter((l) => l.shortageQty > 0);
    if (shortages.length === 0) return { ok: true, message: 'All ingredients for this event are currently in stock!' };
    const pr = createPurchaseRequest({
      source: 'EVENT_SHORTAGE',
      neededByDate: booking.startDate,
      items: shortages.map((s) => ({
        inventoryItemId: s.inventoryItemId,
        itemName: s.itemName,
        requestedQty: s.shortageQty,
        unit: s.unit,
        estimatedUnitPrice: s.unitCost,
      })),
    });
    return { ok: true, message: `Created shortage ${pr.requestNumber} for ${shortages.length} items (${formatSimpleINR(pr.totalEstimatedAmount)}). View in Purchase!` };
  };

  const generateEventInvoice = (bookingId: string) => {
    const booking = eventBookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false };
    const existingCmp = companies.find((c) => c.name.toLowerCase() === booking.clientName.toLowerCase()) ?? companies[0];
    const invNum = `INV-EVT-${416 + invoices.length}`;
    const inv: ClientInvoice = {
      id: `invce-evt-${Date.now()}`,
      invoiceNumber: invNum,
      companyId: existingCmp?.id ?? 'cmp-abc',
      period: `${booking.bookingNumber} (${booking.title.slice(0, 22)})`,
      dueDate: booking.endDate,
      totalAmount: booking.totalAmount,
      paidAmount: Math.min(booking.totalAmount, booking.advanceReceived),
      status: booking.advanceReceived >= booking.totalAmount ? 'PAID' : booking.advanceReceived > 0 ? 'PARTIAL' : 'ISSUED',
      ruleVersion: 1,
    };
    setInvoices((prev) => [inv, ...prev]);
    setEventBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, invoiceId: inv.id } : b)));
    addAudit('event-booking-management', 'CREATE', `Generated event invoice ${invNum} for ${booking.title} (${formatSimpleINR(booking.totalAmount)})`);
    addNotification('SUCCESS', `Event Invoice Generated: ${invNum}`, `Linked advance ${formatSimpleINR(booking.advanceReceived)}. Visible in Billing & Payments.`);
    return { ok: true, invoiceNumber: invNum };
  };

  const addAgency: ErpContextValue['addAgency'] = (input) => {
    const ag: ClientCateringAgency = {
      id: `ag-${Date.now()}`,
      code: `AG-${String(agencies.length + 1).padStart(2, '0')}`,
      ...input,
      rating: 4.5,
    };
    setAgencies((prev) => [ag, ...prev]);
    addAudit('event-booking-management', 'CREATE', `Registered external agency "${ag.name}" (${ag.category})`);
  };

  const assignAgencyToEvent: ErpContextValue['assignAgencyToEvent'] = (input) => {
    const ag = agencies.find((a) => a.id === input.agencyId);
    if (!ag) return;
    const totalCost = round2(input.headcountOrPlates * input.agreedRate);
    const alloc: ClientEventAgencyAllocation = {
      id: `al-${Date.now()}`,
      ...input,
      agencyName: ag.name,
      totalCost,
      status: 'CONFIRMED',
    };
    setAgencyAllocations((prev) => [alloc, ...prev]);
    setExpenses((prev) => [
      {
        id: `exp-ag-${alloc.id}`,
        category: 'EXTERNAL_AGENCY',
        description: `${ag.name} — ${input.roleDescription} (${input.eventBookingId})`,
        amount: Math.round(totalCost),
        expenseDate: new Date().toISOString().slice(0, 10),
        status: 'SUBMITTED',
      },
      ...prev,
    ]);
    addAudit('event-booking-management', 'CREATE', `Assigned ${ag.name} (${formatSimpleINR(totalCost)}) to event ${input.eventBookingId}`);
  };

  const addEquipmentItem: ErpContextValue['addEquipmentItem'] = (input) => {
    const item: ClientEquipmentItem = {
      id: `eq-${Date.now()}`,
      ...input,
      availableQuantity: input.totalQuantity,
    };
    setEquipmentItems((prev) => [item, ...prev]);
    addAudit('equipment-management', 'CREATE', `Added equipment "${item.name}" (${item.totalQuantity} ${item.unit})`);
  };

  const dispatchEquipment: ErpContextValue['dispatchEquipment'] = (input) => {
    const lines = input.lines.map((l) => {
      const item = equipmentItems.find((e) => e.id === l.equipmentItemId);
      return {
        equipmentItemId: l.equipmentItemId,
        itemName: item?.name ?? l.equipmentItemId,
        tamilName: item?.tamilName,
        dispatchedQty: l.dispatchedQty,
        returnedQty: 0,
        damagedQty: 0,
        missingQty: 0,
        rentalCharge: round2((item?.rentalRatePerEvent ?? 0) * l.dispatchedQty),
        breakageCost: 0,
      };
    });
    setEquipmentItems((prev) =>
      prev.map((item) => {
        const match = input.lines.find((l) => l.equipmentItemId === item.id);
        return match ? { ...item, availableQuantity: Math.max(0, item.availableQuantity - match.dispatchedQty) } : item;
      }),
    );
    const dsp: ClientEquipmentDispatch = {
      id: `dsp-${Date.now()}`,
      challanNumber: `GP-2027-${String(equipmentDispatches.length + 42).padStart(4, '0')}`,
      eventBookingId: input.eventBookingId,
      vehicleNumber: input.vehicleNumber,
      supervisorName: input.supervisorName,
      dispatchDate: input.dispatchDate,
      expectedReturnDate: input.expectedReturnDate,
      status: 'DISPATCHED',
      rentalTotal: round2(lines.reduce((s, l) => s + l.rentalCharge, 0)),
      breakageCharge: 0,
      notes: input.notes,
      lines,
    };
    setEquipmentDispatches((prev) => [dsp, ...prev]);
    addAudit('equipment-management', 'CREATE', `Issued Gate Pass ${dsp.challanNumber} (${lines.length} items)`);
    addNotification('INFO', `Equipment Dispatched: ${dsp.challanNumber}`, `Supervisor ${dsp.supervisorName} — ${lines.length} line items issued.`);
    return dsp;
  };

  const returnEquipmentDispatch: ErpContextValue['returnEquipmentDispatch'] = (dispatchId, returnDate, lines, notes) => {
    const existing = equipmentDispatches.find((d) => d.id === dispatchId);
    if (!existing) return;
    let totalBreakage = 0;
    let allReturned = true;
    const nextLines = existing.lines.map((line) => {
      const upd = lines.find((u) => u.equipmentItemId === line.equipmentItemId);
      if (!upd) return line;
      const eq = equipmentItems.find((e) => e.id === line.equipmentItemId);
      const breakageCost = round2((upd.damagedQty + upd.missingQty) * (eq?.replacementCost ?? 500));
      totalBreakage += breakageCost;
      if (upd.returnedQty + upd.damagedQty + upd.missingQty < line.dispatchedQty) allReturned = false;
      return { ...line, ...upd, breakageCost };
    });

    setEquipmentItems((prev) =>
      prev.map((item) => {
        const prevLine = existing.lines.find((l) => l.equipmentItemId === item.id);
        const upd = lines.find((u) => u.equipmentItemId === item.id);
        if (!prevLine || !upd) return item;
        const delta = Math.max(0, upd.returnedQty - prevLine.returnedQty);
        return { ...item, availableQuantity: Math.min(item.totalQuantity, item.availableQuantity + delta) };
      }),
    );

    setEquipmentDispatches((prev) =>
      prev.map((d) =>
        d.id === dispatchId
          ? { ...d, returnDate, lines: nextLines, breakageCharge: round2(totalBreakage), notes: notes ?? d.notes, status: allReturned ? 'RETURNED' : 'PARTIAL_RETURN' }
          : d,
      ),
    );
    if (totalBreakage > 0) {
      setExpenses((prev) => [
        {
          id: `exp-brk-${Date.now()}`,
          category: 'CROCKERY_BREAKAGE',
          description: `Breakage/Missing items on Gate Pass ${existing.challanNumber}`,
          amount: Math.round(totalBreakage),
          expenseDate: returnDate,
          status: 'SUBMITTED',
        },
        ...prev,
      ]);
      addNotification('WARNING', `Breakage Recorded: ${existing.challanNumber}`, `₹${Math.round(totalBreakage).toLocaleString('en-IN')} added to Event P&L & Expenses.`);
    } else {
      addNotification('SUCCESS', `Gate Pass Returned Intact: ${existing.challanNumber}`, 'All vessels/crockery restored to available stock.');
    }
    addAudit('equipment-management', 'UPDATE', `Processed return for ${existing.challanNumber} (Breakage ₹${Math.round(totalBreakage).toLocaleString('en-IN')})`);
  };

  const addExpense = (exp: Omit<ClientExpense, 'id' | 'status'>) => {
    setExpenses((prev) => [{ ...exp, id: `exp-${Date.now()}`, status: 'SUBMITTED' }, ...prev]);
    addAudit('expense-management', 'CREATE', `Submitted expense "${exp.description}" (₹${exp.amount.toLocaleString('en-IN')})`);
  };

  const approveExpense = (id: string) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, status: 'APPROVED' } : e)));
    addAudit('expense-management', 'APPROVE', `Approved expense ${id}`);
  };

  const addInvoice: ErpContextValue['addInvoice'] = (input) => {
    const requiresOwner = input.totalAmount > 250000;
    const inv: ClientInvoice = {
      id: `invce-${Date.now()}`,
      invoiceNumber: `${input.billingSource === 'EVENT_BOOKING' ? 'INV-EVT' : input.billingSource === 'MESS_AUTO' ? 'INV-MESS' : 'INV-2026'}-${415 + invoices.length}`,
      companyId: input.companyId,
      messId: input.messId,
      eventBookingId: input.eventBookingId,
      billingSource: input.billingSource ?? 'MANUAL',
      period: input.period,
      dueDate: input.dueDate,
      subtotal: input.subtotal ?? input.totalAmount,
      discountAmount: input.discountAmount ?? 0,
      taxPercent: input.taxPercent ?? businessProfile.defaultTaxPercent,
      taxAmount: input.taxAmount ?? 0,
      totalAmount: input.totalAmount,
      paidAmount: 0,
      status: requiresOwner ? 'PENDING_APPROVAL' : 'ISSUED',
      ruleVersion: configVersions.find((v) => v.configKey === 'pricing.default_markup' && v.status === 'PUBLISHED')?.version ?? 1,
      lines: input.lines,
      notes: input.notes,
    };
    setInvoices((prev) => [inv, ...prev]);
    addAudit('invoice-management', 'CREATE', `Created ${inv.invoiceNumber} (${inv.billingSource}) for ₹${inv.totalAmount.toLocaleString('en-IN')}`);
    return inv;
  };

  const approveInvoice = (id: string) => {
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'ISSUED' } : i)));
    addAudit('invoice-management', 'APPROVE', `Approved & issued invoice ${id}`);
  };

  const toggleModule = (moduleId: string, enabled: boolean) => {
    const mod = modules.find((m) => m.moduleId === moduleId);
    if (!mod) return { ok: false, message: 'Module not found' };
    if (!enabled) {
      if (mod.isCore) return { ok: false, message: `Core module "${mod.name}" cannot be disabled.` };
      const dependents = modules.filter((m) => m.status === 'ACTIVE' && m.dependencies.includes(moduleId)).map((m) => m.moduleId);
      if (dependents.length > 0) {
        return { ok: false, message: `Cannot disable "${mod.name}" because active modules depend on it. Data remains safe.`, dependents };
      }
    } else {
      const inactiveDeps = mod.dependencies.filter((d) => modules.find((m) => m.moduleId === d)?.status !== 'ACTIVE');
      if (inactiveDeps.length > 0) {
        return { ok: false, message: `Enable required dependencies first: ${inactiveDeps.join(', ')}`, dependents: inactiveDeps };
      }
    }
    setModules((prev) => prev.map((m) => (m.moduleId === moduleId ? { ...m, status: enabled ? 'ACTIVE' : 'DISABLED' } : m)));
    addAudit('system-configuration', enabled ? 'ENABLE' : 'DISABLE', `${enabled ? 'Enabled' : 'Disabled'} module ${moduleId} (data preserved)`);
    return { ok: true, message: `${mod.name} ${enabled ? 'enabled' : 'disabled safely (data preserved)'}` };
  };

  const addRule = (rule: BusinessRuleDTO) => {
    setRules((prev) => [rule, ...prev]);
    addAudit('system-configuration', 'CREATE', `Added business rule ${rule.code}`);
  };

  const addFormField = (field: DynamicFieldDefinition) => {
    setFormFields((prev) => [...prev, field]);
    addAudit('system-configuration', 'UPDATE', `Added dynamic form field "${field.label}" (${field.type})`);
  };

  const removeFormField = (id: string) => {
    setFormFields((prev) => prev.filter((f) => f.id !== id));
    addAudit('system-configuration', 'DELETE', `Removed dynamic field ${id}`);
  };

  const moveFormField = (id: string, dir: 'up' | 'down') => {
    setFormFields((prev) => {
      const idx = prev.findIndex((f) => f.id === id);
      if (idx < 0) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy.map((f, i) => ({ ...f, order: i }));
    });
  };

  const rollbackConfig = (configKey: string, targetVersion: number) => {
    const target = configVersions.find((v) => v.configKey === configKey && v.version === targetVersion);
    if (!target) return;
    const nextVer = Math.max(...configVersions.filter((v) => v.configKey === configKey).map((v) => v.version)) + 1;
    setConfigVersions((prev) => [
      ...prev.map((v) => (v.configKey === configKey && v.status === 'PUBLISHED' ? { ...v, status: 'SUPERSEDED' as const } : v)),
      { configKey, configType: target.configType, version: nextVer, status: 'PUBLISHED', summary: `Rolled back to v${targetVersion} (immutable new version)`, payload: target.payload, publishedAt: new Date().toISOString().slice(0, 10) },
    ]);
    addAudit('system-configuration', 'ROLLBACK', `Rolled back ${configKey} to v${targetVersion} -> active v${nextVer}`);
  };

  const saveWorkflowVersion = (code: string, graph: WorkflowGraphDTO, publish = false) => {
    setWorkflows((prev) =>
      prev.map((w) => {
        if (w.code !== code) return w;
        const nextVer = w.versions.length + 1;
        const updatedVersions = publish
          ? w.versions.map((v) => (v.status === 'PUBLISHED' ? { ...v, status: 'SUPERSEDED' as const } : v))
          : w.versions;
        return {
          ...w,
          activeVersion: publish ? nextVer : w.activeVersion,
          versions: [
            ...updatedVersions,
            { version: nextVer, status: publish ? 'PUBLISHED' : 'DRAFT', createdAt: new Date().toISOString().slice(0, 10), graph: { ...graph, version: nextVer, status: publish ? 'PUBLISHED' : 'DRAFT' } },
          ],
        };
      }),
    );
    addAudit('workflow-management', publish ? 'PUBLISH' : 'CREATE', `${publish ? 'Published' : 'Saved draft'} workflow ${code}`);
  };

  const rollbackWorkflow = (code: string, targetVersion: number) => {
    const wf = workflows.find((w) => w.code === code);
    const target = wf?.versions.find((v) => v.version === targetVersion);
    if (!wf || !target) return;
    saveWorkflowVersion(code, target.graph, true);
    addAudit('workflow-management', 'ROLLBACK', `Rolled back workflow ${code} to v${targetVersion}`);
  };

  const updateWidgets = (widgets: DashboardWidgetDTO[]) => {
    setUiLayout((prev) => ({ ...prev, dashboardWidgets: widgets, version: prev.version + 1 }));
    addAudit('system-configuration', 'UPDATE', `Updated dashboard widget layout (v${uiLayout.version + 1})`);
  };

  const restoreDefaultLayout = () => {
    setUiLayout((prev) => ({ ...prev, dashboardWidgets: DEFAULT_WIDGETS, version: prev.version + 1 }));
    addAudit('system-configuration', 'ROLLBACK', 'Restored default dashboard widget layout');
  };

  const recordPayment: ErpContextValue['recordPayment'] = (invoiceId, amount, details) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return null;
    const status: PaymentClearanceStatus = details?.status ?? 'CLEARED';
    const payment: ClientPayment = {
      id: `pay-${Date.now()}`,
      paymentNumber: `PAY-2026-${893 + payments.length}`,
      companyId: inv.companyId,
      invoiceId,
      invoiceNumber: inv.invoiceNumber,
      messId: inv.messId,
      eventBookingId: inv.eventBookingId,
      amount: round2(amount),
      paymentMethod: details?.paymentMethod ?? 'BANK_TRANSFER',
      referenceNumber: details?.referenceNumber ?? '',
      paymentDate: details?.paymentDate ?? new Date().toISOString().slice(0, 10),
      status,
      notes: details?.notes ?? '',
      receivedBy: 'owner@rekhacaters.com',
    };
    setPayments((prev) => [payment, ...prev]);
    if (status === 'CLEARED') {
      setInvoices((prev) =>
        prev.map((x) => {
          if (x.id !== invoiceId) return x;
          const paidAmount = Math.min(x.totalAmount, round2(x.paidAmount + amount));
          return { ...x, paidAmount, status: paidAmount >= x.totalAmount ? 'PAID' : 'PARTIAL' };
        }),
      );
    }
    addAudit('payment-management', 'CREATE', `Recorded ${payment.paymentMethod} payment ${payment.paymentNumber} of ₹${amount.toLocaleString('en-IN')} against ${inv.invoiceNumber} (${status})`);
    addNotification('SUCCESS', `Payment Recorded: ${payment.paymentNumber}`, `₹${Math.round(amount).toLocaleString('en-IN')} via ${payment.paymentMethod} for ${inv.invoiceNumber}.`);
    return payment;
  };

  const updatePaymentClearance = (paymentId: string, nextStatus: PaymentClearanceStatus) => {
    const target = payments.find((p) => p.id === paymentId);
    if (!target || target.status === nextStatus) return;
    setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, status: nextStatus } : p)));
    if (target.status === 'CLEARED' && nextStatus === 'BOUNCED') {
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id !== target.invoiceId) return inv;
          const paidAmount = Math.max(0, round2(inv.paidAmount - target.amount));
          return { ...inv, paidAmount, status: paidAmount <= 0 ? 'ISSUED' : 'PARTIAL' };
        }),
      );
      addNotification('CRITICAL', `Cheque / Payment Bounced: ${target.paymentNumber}`, `Reversed ₹${Math.round(target.amount).toLocaleString('en-IN')} on ${target.invoiceNumber}.`);
    } else if (target.status !== 'CLEARED' && nextStatus === 'CLEARED') {
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.id !== target.invoiceId) return inv;
          const paidAmount = Math.min(inv.totalAmount, round2(inv.paidAmount + target.amount));
          return { ...inv, paidAmount, status: paidAmount >= inv.totalAmount ? 'PAID' : 'PARTIAL' };
        }),
      );
      addNotification('SUCCESS', `Payment Cleared: ${target.paymentNumber}`, `Credited ₹${Math.round(target.amount).toLocaleString('en-IN')} on ${target.invoiceNumber}.`);
    }
    addAudit('payment-management', 'UPDATE', `Payment ${target.paymentNumber} status changed ${target.status} → ${nextStatus}`);
  };

  const recordVendorPayment: ErpContextValue['recordVendorPayment'] = (input) => {
    const rec: ClientVendorPayment = {
      id: `vpay-${Date.now()}`,
      payoutNumber: `VP-2026-${103 + vendorPayments.length}`,
      ...input,
    };
    setVendorPayments((prev) => [rec, ...prev]);
    addAudit('payment-management', 'CREATE', `Paid ${rec.vendorType} "${rec.vendorName}" ₹${rec.amount.toLocaleString('en-IN')} (${rec.payoutNumber})`);
    addNotification('INFO', `Vendor Payout Recorded: ${rec.payoutNumber}`, `${rec.vendorName} — ₹${Math.round(rec.amount).toLocaleString('en-IN')} via ${rec.paymentMethod}.`);
    return rec;
  };

  const addMess: ErpContextValue['addMess'] = (input) => {
    const rec: ClientMessSite = {
      id: `mess-${Date.now()}`,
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
    setMesses((prev) => [rec, ...prev]);
    addAudit('client-contract-management', 'CREATE', `Created mess contract "${rec.messName}" (${rec.contractNumber})`);
    addNotification('SUCCESS', `Mess Contract Created: ${rec.messCode}`, `${rec.messName} — active until ${rec.endDate}.`);
    return rec;
  };

  const updateMess = (id: string, patch: Partial<ClientMessSite>) => {
    setMesses((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    addAudit('client-contract-management', 'UPDATE', `Updated mess contract details (${id})`);
  };

  const renewMessContract: ErpContextValue['renewMessContract'] = (messId, input) => {
    setMesses((prev) =>
      prev.map((m) => {
        if (m.id !== messId) return m;
        return {
          ...m,
          endDate: input.newEndDate,
          breakfastRate: input.breakfastRate ?? m.breakfastRate,
          lunchRate: input.lunchRate ?? m.lunchRate,
          dinnerRate: input.dinnerRate ?? m.dinnerRate,
          snacksRate: input.snacksRate ?? m.snacksRate,
          status: 'ACTIVE',
          renewalHistory: [
            { version: m.renewalHistory.length + 1, renewedAt: new Date().toISOString().slice(0, 10), previousEndDate: m.endDate, newEndDate: input.newEndDate, notes: input.notes },
            ...m.renewalHistory,
          ],
        };
      }),
    );
    addAudit('client-contract-management', 'UPDATE', `Renewed mess contract ${messId} until ${input.newEndDate}`);
    addNotification('SUCCESS', 'Mess Contract Renewed', `Extended through ${input.newEndDate} with updated rate card.`);
  };

  const addMessDocument = (messId: string, label: string, ref: string) => {
    setMesses((prev) =>
      prev.map((m) =>
        m.id === messId
          ? { ...m, documents: [{ label, ref, uploadedAt: new Date().toISOString().slice(0, 10) }, ...m.documents] }
          : m,
      ),
    );
    addAudit('client-contract-management', 'UPDATE', `Attached contract doc "${label}" to ${messId}`);
  };

  const generateMessBill = (messId: string, billingMonth: string, discountAmount = 0, dueDate?: string) => {
    const mess = messes.find((m) => m.id === messId);
    if (!mess) return { ok: false };
    const counts = mealCounts.filter((mc) => (mc.messId === messId || (!mc.messId && mc.companyId === mess.companyId)) && mc.serviceDate.startsWith(billingMonth) && mc.status === 'APPROVED');
    const rateFor = (mt: MealType) => (mt === 'BREAKFAST' ? mess.breakfastRate : mt === 'DINNER' ? mess.dinnerRate : mt === 'SNACKS' ? mess.snacksRate : mess.lunchRate);
    const lines: ClientInvoiceLine[] = [];
    if (counts.length > 0) {
      for (const mc of counts) {
        const rate = rateFor(mc.mealType);
        const reg = Math.min(mc.actualCount, mc.contractCount);
        const ovg = Math.max(0, mc.actualCount - mc.contractCount);
        if (reg > 0) lines.push({ description: `${mess.messName} — ${mc.mealType} (${mc.serviceDate})`, mealType: mc.mealType, quantity: reg, unitPrice: rate, lineTotal: round2(reg * rate) });
        if (ovg > 0) {
          const ovgRate = round2(rate * mess.overageRateMultiplier);
          lines.push({ description: `${mess.messName} — ${mc.mealType} Overage (${mc.serviceDate})`, mealType: mc.mealType, quantity: ovg, unitPrice: ovgRate, lineTotal: round2(ovg * ovgRate) });
        }
      }
    } else {
      const avgDaily = Math.round((mess.minDailyMeals + mess.maxDailyMeals) / 2);
      if (mess.lunchRate > 0) lines.push({ description: `${mess.messName} — Monthly Lunch Estimate (26 days)`, mealType: 'LUNCH', quantity: avgDaily * 26, unitPrice: mess.lunchRate, lineTotal: round2(avgDaily * 26 * mess.lunchRate) });
      if (mess.breakfastRate > 0) lines.push({ description: `${mess.messName} — Monthly Breakfast Estimate (26 days)`, mealType: 'BREAKFAST', quantity: Math.round(avgDaily * 0.8) * 26, unitPrice: mess.breakfastRate, lineTotal: round2(Math.round(avgDaily * 0.8) * 26 * mess.breakfastRate) });
    }
    const subtotal = round2(lines.reduce((s, l) => s + l.lineTotal, 0));
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = round2(taxable * (mess.taxPercent / 100));
    const totalAmount = round2(taxable + taxAmount);
    const due = dueDate ?? new Date(Date.now() + mess.paymentTermsDays * 86400000).toISOString().slice(0, 10);
    const inv = addInvoice({
      companyId: mess.companyId,
      messId: mess.id,
      billingSource: 'MESS_AUTO',
      period: `${billingMonth} (${mess.messCode})`,
      dueDate: due,
      subtotal,
      discountAmount,
      taxPercent: mess.taxPercent,
      taxAmount,
      totalAmount,
      lines,
      notes: counts.length > 0 ? `Auto-billed from ${counts.length} approved meal count log(s).` : 'Projected monthly estimate (no approved counts recorded yet for selected month).',
    });
    return { ok: true, invoiceNumber: inv.invoiceNumber, totalAmount: inv.totalAmount };
  };

  const updateInventoryItem = (id: string, patch: Partial<ClientInventoryItem>) => {
    setInventory((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    addAudit('inventory-management', 'UPDATE', `Updated inventory SKU ${id}`);
  };
  const deleteInventoryItem = (id: string) => {
    setInventory((prev) => prev.filter((i) => i.id !== id));
    addAudit('inventory-management', 'DELETE', `Deleted inventory SKU ${id}`);
  };
  const rejectPR = (prId: string) => {
    setPurchaseRequests((prev) => prev.map((p) => (p.id === prId ? { ...p, status: 'REJECTED' } : p)));
    addAudit('purchase-management', 'REJECT', `Rejected purchase request ${prId}`);
  };
  const rejectMealCount = (id: string) => {
    setMealCounts((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'REJECTED' } : m)));
    addAudit('meal-count-management', 'REJECT', `Rejected meal count ${id}`);
  };
  const deleteMealCount = (id: string) => {
    setMealCounts((prev) => prev.filter((m) => m.id !== id));
    addAudit('meal-count-management', 'DELETE', `Deleted meal count ${id}`);
  };
  const addProductionPlan = (input: Omit<ClientProductionPlan, 'id' | 'status'>) => {
    setProductionPlans((prev) => [{ ...input, id: `pp-${Date.now()}`, status: 'PLANNED' }, ...prev]);
    addAudit('kitchen-production', 'CREATE', `Added kitchen production plan (${input.totalServings} servings)`);
  };
  const deleteWastageLog = (id: string) => {
    setWastageLogs((prev) => prev.filter((w) => w.id !== id));
  };
  const deleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    addAudit('expense-management', 'DELETE', `Deleted expense ${id}`);
  };
  const updateCompany = (id: string, patch: Partial<ClientCompany>) => {
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    addAudit('company-management', 'UPDATE', `Updated company ${id}`);
  };
  const updateEquipmentItem = (id: string, patch: Partial<ClientEquipmentItem>) => {
    setEquipmentItems((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };
  const deleteEquipmentItem = (id: string) => {
    setEquipmentItems((prev) => prev.filter((e) => e.id !== id));
  };
  const deleteEventSubEvent = (bookingId: string, subEventId: string) => {
    setEventBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? recalcEventTotals({ ...b, subEvents: b.subEvents.filter((s) => s.id !== subEventId) })
          : b,
      ),
    );
  };
  const voidInvoice = (id: string) => {
    setInvoices((prev) => prev.map((i) => (i.id === id ? { ...i, status: 'VOID' } : i)));
    addAudit('invoice-management', 'UPDATE', `Voided invoice ${id}`);
  };
  const addSupplier = (input: Omit<ClientSupplier, 'id'>) => {
    setSuppliers((prev) => [{ ...input, id: `sup-${Date.now()}` }, ...prev]);
    addAudit('supplier-management', 'CREATE', `Added supplier "${input.name}"`);
  };
  const deleteSupplier = (id: string) => {
    setSuppliers((prev) => prev.filter((s) => s.id !== id));
  };
  const updateBusinessProfile = (profile: ClientBusinessProfile) => {
    setBusinessProfile(profile);
    addAudit('system-configuration', 'UPDATE', `Updated business profile (${profile.businessName}, GSTIN ${profile.gstin})`);
    addNotification('SUCCESS', 'Business Profile Saved', 'Invoices, Receipts, Quotations, Gate Passes & Payslips now show your updated details.');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setCompanies(SEED_COMPANIES);
    setFoodItems(SEED_FOOD_ITEMS);
    setRecipes(SEED_RECIPES);
    setMenus(SEED_MENUS);
    setInventory(SEED_INVENTORY);
    setModules(INITIAL_MODULES);
    setPurchaseRequests(SEED_PRs);
    setMealCounts(SEED_MEAL_COUNTS);
    setProductionPlans(SEED_PRODUCTION_PLANS);
    setWastageLogs(SEED_WASTAGE);
    setEmployees(SEED_EMPLOYEES);
    setCrmLeads(SEED_CRM_LEADS);
    setCrmActivities(SEED_CRM_ACTIVITIES);
    setCrmProposals(SEED_CRM_PROPOSALS);
    setOnboardings(SEED_ONBOARDINGS);
    setAttendanceRecords(SEED_ATTENDANCE_RECORDS);
    setLeaveRequests(SEED_LEAVE_REQUESTS);
    setShiftRosters(SEED_SHIFT_ROSTERS);
    setSalaryAdvances(SEED_SALARY_ADVANCES);
    setPayrollRuns(SEED_PAYROLL_RUNS);
    setEventBookings(SEED_EVENT_BOOKINGS);
    setEquipmentItems(SEED_EQUIPMENT);
    setEquipmentDispatches(SEED_EQUIPMENT_DISPATCHES);
    setAgencies(SEED_AGENCIES);
    setAgencyAllocations(SEED_AGENCY_ALLOCATIONS);
    setMesses(SEED_MESSES);
    setPayments(SEED_PAYMENTS);
    setVendorPayments(SEED_VENDOR_PAYMENTS);
    setSuppliers(SEED_SUPPLIERS);
    setStockMovements(SEED_STOCK_MOVEMENTS);
    setBusinessProfile(DEFAULT_BUSINESS_PROFILE);
    setExpenses(SEED_EXPENSES);
    setInvoices(SEED_INVOICES);
    setNotifications(SEED_NOTIFICATIONS);
    setRules(SEED_RULES);
    setFormFields(SEED_FORM_FIELDS);
    setConfigVersions(SEED_CONFIG_VERSIONS);
    setUiLayout(DEFAULT_UI_LAYOUT);
    setAuditLogs(SEED_AUDIT);
  };

  return (
    <ErpContext.Provider
      value={{
        darkMode, toggleDarkMode, apiMode, companies, foodItems, recipes, menus, inventory, modules,
        purchaseRequests, mealCounts, productionPlans, wastageLogs, employees, crmLeads, crmActivities,
        crmProposals, onboardings, attendanceRecords, leaveRequests, shiftRosters,
        salaryAdvances, payrollRuns, eventBookings, equipmentItems, equipmentDispatches,
        agencies, agencyAllocations, messes, payments, vendorPayments, suppliers, stockMovements, businessProfile, expenses, invoices,
        notifications, rules, formFields, configVersions, workflows, uiLayout, auditLogs,
        addAudit, addNotification, markAllNotificationsRead, addCompany, updateCompany, addFoodItem,
        toggleFoodAvailability, deleteFoodItem, addRecipe, updateRecipe, deleteRecipe, duplicateRecipe,
        assignFoodToMenu, removeFoodFromMenu, publishCompanyMenus, addInventoryItem, updateInventoryItem, deleteInventoryItem, adjustInventoryStock,
        createPurchaseRequest, approvePR, rejectPR, receivePurchaseOrder, addSupplier, deleteSupplier,
        addMealCount, approveMealCount, rejectMealCount, deleteMealCount,
        addProductionPlan, advanceProductionStatus, logWastage, deleteWastageLog, addEmployee, updateEmployee, exitEmployee,
        addCrmLead, updateCrmLeadStage, addCrmActivity, createCrmProposal, updateCrmProposalStatus,
        convertLeadToCompany, addOnboarding, updateOnboardingTask, activateOnboarding,
        markAttendance, bulkMarkAllPresent, assignShiftRoster, addLeaveRequest, decideLeaveRequest,
        addSalaryAdvance, decideSalaryAdvance, generatePayrollRun, adjustPayrollItem,
        submitPayrollRun, approvePayrollRun, markPayrollRunPaid, addEventBooking, addSubEvent, deleteEventSubEvent,
        toggleSubEventDish, updateEventStatus, createEventShortagePR, generateEventInvoice,
        addAgency, assignAgencyToEvent, addEquipmentItem, updateEquipmentItem, deleteEquipmentItem, dispatchEquipment, returnEquipmentDispatch,
        addMess, updateMess, renewMessContract, addMessDocument, generateMessBill,
        addExpense, approveExpense, deleteExpense,
        addInvoice, approveInvoice, voidInvoice, recordPayment, updatePaymentClearance, recordVendorPayment, updateBusinessProfile,
        toggleModule, addRule, addFormField,
        removeFormField, moveFormField, rollbackConfig, saveWorkflowVersion, rollbackWorkflow,
        updateWidgets, restoreDefaultLayout, resetDemoData,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
}

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
