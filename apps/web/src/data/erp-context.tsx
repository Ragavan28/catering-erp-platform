import React, { createContext, useContext, useState } from 'react';
import type {
  BusinessRuleDTO,
  DashboardWidgetDTO,
  DynamicFieldDefinition,
  MealType,
  UILayoutConfigDTO,
  WorkflowGraphDTO,
} from '@catering-erp/contracts';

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

export interface ClientPurchaseRequest {
  id: string;
  requestNumber: string;
  source: 'MANUAL' | 'RULE_AUTO' | 'EVENT_SHORTAGE' | 'AI_DRAFT';
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED';
  neededByDate: string;
  totalEstimatedAmount: number;
  itemSummary: string;
}

export interface ClientMealCount {
  id: string;
  companyId: string;
  serviceDate: string;
  mealType: MealType;
  plannedCount: number;
  actualCount: number;
  contractCount: number;
  status: 'PENDING_APPROVAL' | 'APPROVED';
}

export interface ClientInvoice {
  id: string;
  invoiceNumber: string;
  companyId: string;
  period: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: 'PENDING_APPROVAL' | 'ISSUED' | 'PARTIAL' | 'PAID';
  ruleVersion: number;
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
  { moduleId: 'company-location-management', name: 'Company Locations', version: '1.0.0', tier: 'PLATFORM', description: 'Campuses, plant mess halls & kitchen sites.', dependencies: ['company-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['LocationCreated.v1'] },
  { moduleId: 'client-contract-management', name: 'Client Contracts', version: '1.0.0', tier: 'PLATFORM', description: 'Rate cards, volume limits & expiry alerts.', dependencies: ['company-management', 'company-location-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ContractExpired.v1'] },
  { moduleId: 'food-item-management', name: 'Food Item Management', version: '1.0.0', tier: 'CULINARY', description: 'Visual catalog & centralized S3 media metadata.', dependencies: ['system-configuration'], status: 'ACTIVE', isCore: false, emittedEvents: ['FoodItemCreated.v1'] },
  { moduleId: 'recipe-management', name: 'Recipe Management', version: '1.0.0', tier: 'CULINARY', description: 'Yield-scaled BOMs with wastage buffers.', dependencies: ['food-item-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['RecipePublished.v1'] },
  { moduleId: 'menu-management', name: 'Menu Management', version: '1.0.0', tier: 'CULINARY', description: 'Company-wise visual menu planning.', dependencies: ['company-management', 'food-item-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['MenuPublished.v1'] },
  { moduleId: 'menu-scheduling', name: 'Menu Scheduling', version: '1.0.0', tier: 'CULINARY', description: 'Daily/weekly/monthly meal calendar.', dependencies: ['menu-management', 'company-location-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['MenuScheduled.v1'] },
  { moduleId: 'supplier-management', name: 'Supplier Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Vendor directory, ratings & payment terms.', dependencies: ['audit-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['SupplierCreated.v1'] },
  { moduleId: 'inventory-management', name: 'Inventory Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Ingredient stock, thresholds & expiry alerts.', dependencies: ['system-configuration'], status: 'ACTIVE', isCore: false, emittedEvents: ['InventoryStockLow.v1'] },
  { moduleId: 'stock-movement', name: 'Stock Movement', version: '1.0.0', tier: 'OPERATIONS', description: 'Idempotent IN/OUT ledger for GRN & kitchen.', dependencies: ['inventory-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['StockAdjusted.v1'] },
  { moduleId: 'purchase-management', name: 'Purchase Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Shortage PR drafts, POs & GRNs.', dependencies: ['supplier-management', 'inventory-management', 'workflow-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['PurchaseRequestCreated.v1', 'GoodsReceived.v1'] },
  { moduleId: 'meal-count-management', name: 'Meal Count Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Shift headcount & contract overage rules.', dependencies: ['client-contract-management', 'menu-scheduling'], status: 'ACTIVE', isCore: false, emittedEvents: ['MealCountApproved.v1'] },
  { moduleId: 'meal-forecasting', name: 'Meal Forecasting', version: '1.0.0', tier: 'OPERATIONS', description: 'Demand & wastage risk predictions.', dependencies: ['meal-count-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['MealForecastGenerated.v1'] },
  { moduleId: 'kitchen-production', name: 'Kitchen Production', version: '1.0.0', tier: 'OPERATIONS', description: 'Batch plans & food wastage tracking.', dependencies: ['meal-count-management', 'recipe-management', 'inventory-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ProductionPlanCreated.v1', 'FoodWastageRecorded.v1'] },
  { moduleId: 'employee-management', name: 'Employee Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Staff directory & site assignments.', dependencies: ['company-location-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['EmployeeOnboarded.v1'] },
  { moduleId: 'attendance-management', name: 'Attendance Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Shift attendance & overtime.', dependencies: ['employee-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['AttendanceMarked.v1'] },
  { moduleId: 'salary-management', name: 'Salary Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Payroll processing & deductions.', dependencies: ['employee-management', 'attendance-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['PayrollProcessed.v1'] },
  { moduleId: 'expense-management', name: 'Expense Management', version: '1.0.0', tier: 'OPERATIONS', description: 'Operational expenses & approvals.', dependencies: ['company-management', 'workflow-management'], status: 'ACTIVE', isCore: false, emittedEvents: ['ExpenseApproved.v1'] },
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

interface ErpContextValue {
  darkMode: boolean;
  toggleDarkMode: () => void;
  apiMode: 'LIVE' | 'PREVIEW';
  companies: ClientCompany[];
  foodItems: ClientFoodItem[];
  menus: ClientMenuSlot[];
  inventory: ClientInventoryItem[];
  modules: ClientModule[];
  purchaseRequests: ClientPurchaseRequest[];
  mealCounts: ClientMealCount[];
  invoices: ClientInvoice[];
  rules: BusinessRuleDTO[];
  formFields: DynamicFieldDefinition[];
  configVersions: ClientConfigVersion[];
  workflows: StoredWorkflowSummary[];
  uiLayout: UILayoutConfigDTO;
  auditLogs: ClientAuditEntry[];
  addAudit: (moduleId: string, action: string, summary: string) => void;
  addCompany: (c: Omit<ClientCompany, 'id' | 'monthlyRevenue' | 'monthlyFoodCost' | 'dailyMealAvg'>) => void;
  addFoodItem: (item: Omit<ClientFoodItem, 'id'>) => void;
  assignFoodToMenu: (companyId: string, mealType: MealType, foodItemId: string) => void;
  removeFoodFromMenu: (companyId: string, mealType: MealType, foodItemId: string) => void;
  publishCompanyMenus: (companyId: string) => void;
  approveMealCount: (id: string) => void;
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
  recordPayment: (invoiceId: string, amount: number) => void;
  approvePR: (prId: string) => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState(false);
  const [apiMode] = useState<'LIVE' | 'PREVIEW'>('PREVIEW');

  const [companies, setCompanies] = useState<ClientCompany[]>([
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
  ]);

  const [foodItems, setFoodItems] = useState<ClientFoodItem[]>([
    { id: 'fd-idli', code: 'IDLI', name: 'Soft Idli & Sambar', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 45, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/idli.jpg', imageAltText: 'Steamed South Indian idli with sambar and coconut chutney', calories: 280, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-dosa', code: 'DOSA', name: 'Masala Dosa', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 65, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/dosa.jpg', imageAltText: 'Crispy golden masala dosa with chutneys and sambar', calories: 360, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-pongal', code: 'PONGAL', name: 'Ven Pongal & Chutney', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 55, servingUnit: 'bowl', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/pongal.jpg', imageAltText: 'Ghee-tempered ven pongal with roasted cashews', calories: 340, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-poori', code: 'POORI', name: 'Poori Masala', category: 'TIFFIN', dietaryType: 'VEG', basePrice: 60, servingUnit: 'plate', hasRecipe: false, isAvailable: true, primaryImageUrl: '/images/poori.jpg', imageAltText: 'Puffed golden poori with potato masala', calories: 420, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-vegmeal', code: 'VEG-MEAL', name: 'South Indian Veg Meals', category: 'COMBO_MEAL', dietaryType: 'VEG', basePrice: 125, servingUnit: 'thali', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/veg-meals.jpg', imageAltText: 'Complete banana-leaf South Indian vegetarian meals thali', calories: 640, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-biryani', code: 'CHK-BIRYANI', name: 'Chicken Dum Biryani', category: 'BIRYANI', dietaryType: 'NON_VEG', basePrice: 185, servingUnit: 'box', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chicken-biryani.jpg', imageAltText: 'Aromatic basmati chicken dum biryani with raita', calories: 720, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-chapati', code: 'CHAPATI', name: 'Chapati & Veg Kurma', category: 'BREAD', dietaryType: 'VEG', basePrice: 95, servingUnit: 'plate', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chapati-kurma.jpg', imageAltText: 'Soft whole-wheat chapatis with mixed vegetable kurma', calories: 410, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
    { id: 'fd-chkcurry', code: 'CHK-CURRY', name: 'Spicy Chicken Curry', category: 'CURRY', dietaryType: 'NON_VEG', basePrice: 145, servingUnit: 'bowl', hasRecipe: true, isAvailable: true, primaryImageUrl: '/images/chicken-curry.jpg', imageAltText: 'Rich South Indian spicy chicken curry', calories: 480, sourceType: 'UPLOADED', reviewStatus: 'APPROVED' },
  ]);

  const [menus, setMenus] = useState<ClientMenuSlot[]>([
    { id: 'm-abc-bf', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'BREAKFAST', expectedQty: 480, pricePerMeal: 68, status: 'PUBLISHED', foodItemIds: ['fd-idli', 'fd-pongal'] },
    { id: 'm-abc-ln', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'LUNCH', expectedQty: 560, pricePerMeal: 135, status: 'PUBLISHED', foodItemIds: ['fd-vegmeal'] },
    { id: 'm-abc-dn', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'DINNER', expectedQty: 320, pricePerMeal: 120, status: 'DRAFT', foodItemIds: ['fd-chapati'] },
    { id: 'm-abc-sn', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'SNACKS', expectedQty: 260, pricePerMeal: 42, status: 'DRAFT', foodItemIds: [] },
    { id: 'm-xyz-bf', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'BREAKFAST', expectedQty: 920, pricePerMeal: 58, status: 'PUBLISHED', foodItemIds: ['fd-poori', 'fd-dosa'] },
    { id: 'm-xyz-ln', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'LUNCH', expectedQty: 1050, pricePerMeal: 115, status: 'PUBLISHED', foodItemIds: ['fd-biryani'] },
    { id: 'm-xyz-dn', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'DINNER', expectedQty: 680, pricePerMeal: 108, status: 'PUBLISHED', foodItemIds: ['fd-dosa', 'fd-chkcurry'] },
    { id: 'm-xyz-sn', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'SNACKS', expectedQty: 450, pricePerMeal: 35, status: 'DRAFT', foodItemIds: [] },
  ]);

  const [inventory] = useState<ClientInventoryItem[]>([
    { id: 'inv-rice', sku: 'INV-RICE-01', name: 'Sona Masoori Rice', category: 'GRAINS', unit: 'kg', currentQuantity: 420, minimumQuantity: 150, reorderQuantity: 500, unitCost: 58, expiryDate: '2027-06-30', imageUrl: '/images/veg-meals.jpg' },
    { id: 'inv-onion', sku: 'INV-ONION-01', name: 'Red Onion', category: 'VEGETABLES', unit: 'kg', currentQuantity: 48, minimumQuantity: 80, reorderQuantity: 200, unitCost: 32, expiryDate: '2027-01-10' },
    { id: 'inv-tomato', sku: 'INV-TOMATO-01', name: 'Farm Fresh Tomato', category: 'VEGETABLES', unit: 'kg', currentQuantity: 35, minimumQuantity: 60, reorderQuantity: 180, unitCost: 28, expiryDate: '2027-01-03' },
    { id: 'inv-chicken', sku: 'INV-CHK-01', name: 'Fresh Chicken (Curry Cut)', category: 'MEAT_POULTRY', unit: 'kg', currentQuantity: 92, minimumQuantity: 120, reorderQuantity: 250, unitCost: 225, expiryDate: '2026-12-30', imageUrl: '/images/chicken-curry.jpg' },
    { id: 'inv-oil', sku: 'INV-OIL-01', name: 'Refined Sunflower Oil', category: 'OILS', unit: 'L', currentQuantity: 110, minimumQuantity: 40, reorderQuantity: 120, unitCost: 142, expiryDate: '2027-08-15' },
    { id: 'inv-lpg', sku: 'INV-LPG-01', name: 'Commercial LPG Cylinder (19kg)', category: 'FUEL_LPG', unit: 'cyl', currentQuantity: 6, minimumQuantity: 10, reorderQuantity: 15, unitCost: 1790 },
  ]);

  const [modules, setModules] = useState<ClientModule[]>(INITIAL_MODULES);
  const [purchaseRequests, setPurchaseRequests] = useState<ClientPurchaseRequest[]>([
    { id: 'pr-1', requestNumber: 'PR-2026-1001', source: 'EVENT_SHORTAGE', status: 'PENDING_APPROVAL', neededByDate: '2026-12-29', totalEstimatedAmount: 38240, itemSummary: 'Red Onion (140 kg), Chicken (150 kg)' },
    { id: 'pr-2', requestNumber: 'PR-2026-1002', source: 'AI_DRAFT', status: 'DRAFT', neededByDate: '2026-12-30', totalEstimatedAmount: 17900, itemSummary: 'Commercial LPG 19kg (10 cyl)' },
  ]);
  const [mealCounts, setMealCounts] = useState<ClientMealCount[]>([
    { id: 'mc-1', companyId: 'cmp-abc', serviceDate: '2026-12-28', mealType: 'LUNCH', plannedCount: 560, actualCount: 575, contractCount: 520, status: 'APPROVED' },
    { id: 'mc-2', companyId: 'cmp-xyz', serviceDate: '2026-12-28', mealType: 'LUNCH', plannedCount: 1050, actualCount: 1185, contractCount: 1050, status: 'PENDING_APPROVAL' },
    { id: 'mc-3', companyId: 'cmp-nova', serviceDate: '2026-12-28', mealType: 'BREAKFAST', plannedCount: 340, actualCount: 332, contractCount: 340, status: 'APPROVED' },
  ]);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([
    { id: 'invce-1', invoiceNumber: 'INV-2026-0412', companyId: 'cmp-abc', period: 'Dec 2026', dueDate: '2027-01-30', totalAmount: 1480000, paidAmount: 980000, status: 'PARTIAL', ruleVersion: 1 },
    { id: 'invce-2', invoiceNumber: 'INV-2026-0413', companyId: 'cmp-xyz', period: 'Dec 2026', dueDate: '2027-01-15', totalAmount: 1920000, paidAmount: 1920000, status: 'PAID', ruleVersion: 1 },
    { id: 'invce-3', invoiceNumber: 'INV-2026-0414', companyId: 'cmp-nova', period: 'Dec 2026', dueDate: '2027-01-30', totalAmount: 860000, paidAmount: 0, status: 'PENDING_APPROVAL', ruleVersion: 1 },
  ]);

  const [rules, setRules] = useState<BusinessRuleDTO[]>([
    { code: 'MEAL_OVERAGE_APPROVAL', name: 'Meal Count Overage Requires Manager Approval', moduleId: 'meal-count-management', triggerEvent: 'MealCountSubmitted.v1', roles: [], priority: 10, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'actualCount', operator: 'GT', valueRef: 'contractCount' }, actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OPERATIONS_MANAGER' } }] },
    { code: 'HIGH_VALUE_INVOICE_OWNER', name: 'High-Value Invoice Requires Owner Approval', moduleId: 'invoice-management', triggerEvent: 'InvoiceGenerated.v1', roles: [], priority: 20, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'totalAmount', operator: 'GT', value: 250000 }, actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }] },
    { code: 'LOW_STOCK_AUTO_PR', name: 'Inventory Below Minimum Creates Draft PR', moduleId: 'inventory-management', triggerEvent: 'InventoryStockLow.v1', roles: [], priority: 30, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'currentQuantity', operator: 'LT', valueRef: 'minimumQuantity' }, actions: [{ type: 'CREATE_PURCHASE_REQUEST_DRAFT', params: {} }] },
    { code: 'WASTAGE_THRESHOLD_ALERT', name: 'Wastage Above 4% Notifies Kitchen Manager', moduleId: 'kitchen-production', triggerEvent: 'FoodWastageRecorded.v1', roles: [], priority: 40, version: 1, status: 'PUBLISHED', condition: { type: 'CONDITION', field: 'wastagePercent', operator: 'GT', value: 4 }, actions: [{ type: 'SEND_NOTIFICATION', params: { role: 'KITCHEN_MANAGER' } }] },
  ]);

  const [formFields, setFormFields] = useState<DynamicFieldDefinition[]>([
    { id: 'cf-1', key: 'cateringTier', label: 'Catering Tier', type: 'DROPDOWN', sectionId: 'default', order: 0, options: [{ label: 'Premium Corporate', value: 'PREMIUM' }, { label: 'Industrial Standard', value: 'INDUSTRIAL' }, { label: 'Dietary / Hospital', value: 'DIETARY_STRICT' }], validation: { required: true }, editableRoles: ['OWNER', 'ADMIN'], visibleRoles: [], reportable: true, width: 'HALF' },
    { id: 'cf-2', key: 'halalCertified', label: 'Halal Certification Required', type: 'BOOLEAN', sectionId: 'default', order: 1, validation: { required: false }, editableRoles: ['OWNER', 'ADMIN'], visibleRoles: [], reportable: true, width: 'HALF' },
    { id: 'cf-3', key: 'monthlyBudget', label: 'Estimated Monthly Budget', type: 'CURRENCY', sectionId: 'default', order: 2, validation: { required: false, min: 0 }, editableRoles: ['OWNER', 'ACCOUNTANT'], visibleRoles: [], reportable: true, width: 'HALF' },
    { id: 'cf-4', key: 'servingMode', label: 'Service Style', type: 'RADIO', sectionId: 'default', order: 3, options: [{ label: 'Buffet', value: 'BUFFET' }, { label: 'Packed Meal Box', value: 'PACKED' }, { label: 'Plated', value: 'PLATED' }], validation: { required: true }, editableRoles: ['OWNER', 'ADMIN'], visibleRoles: [], reportable: true, width: 'HALF' },
  ]);

  const [configVersions, setConfigVersions] = useState<ClientConfigVersion[]>([
    { configKey: 'pricing.default_markup', configType: 'PRICING_RULES', version: 1, status: 'SUPERSEDED', summary: 'Initial launch pricing rules', payload: { taxPct: 5, overageMultiplier: 1.1 }, publishedAt: '2026-10-01' },
    { configKey: 'pricing.default_markup', configType: 'PRICING_RULES', version: 2, status: 'PUBLISHED', summary: 'Updated overage multiplier to 1.12x', payload: { taxPct: 5, overageMultiplier: 1.12 }, publishedAt: '2026-12-10' },
  ]);

  const [workflows, setWorkflows] = useState<StoredWorkflowSummary[]>([
    {
      code: 'MEAL_TO_PRODUCTION',
      name: INITIAL_WORKFLOW.name,
      triggerEvent: 'MealCountApproved.v1',
      activeVersion: 1,
      versions: [{ version: 1, status: 'PUBLISHED', createdAt: '2026-12-15', graph: INITIAL_WORKFLOW }],
    },
  ]);

  const [uiLayout, setUiLayout] = useState<UILayoutConfigDTO>({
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
  });

  const [auditLogs, setAuditLogs] = useState<ClientAuditEntry[]>([
    { id: 'aud-1', timestamp: '2026-12-28 09:15', actor: 'owner@annapoorna-erp.com', moduleId: 'workflow-management', action: 'PUBLISH', summary: 'Published MEAL_TO_PRODUCTION v1 (immutable snapshot)' },
    { id: 'aud-2', timestamp: '2026-12-28 08:40', actor: 'system-event-bus', moduleId: 'purchase-management', action: 'CREATE', summary: 'Auto-created shortage draft PR-2026-1001 from MealCountApproved.v1' },
    { id: 'aud-3', timestamp: '2026-12-28 08:05', actor: 'owner@annapoorna-erp.com', moduleId: 'system-configuration', action: 'PUBLISH', summary: 'Published pricing.default_markup v2 (overage multiplier 1.12x)' },
  ]);

  const addAudit = (moduleId: string, action: string, summary: string) => {
    setAuditLogs((prev) => [
      { id: `aud-${Date.now()}`, timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '), actor: 'owner@annapoorna-erp.com', moduleId, action, summary },
      ...prev,
    ]);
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

  const approveMealCount = (id: string) => {
    const target = mealCounts.find((m) => m.id === id);
    setMealCounts((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'APPROVED' } : m)));
    if (target) {
      setPurchaseRequests((prev) => [
        {
          id: `pr-auto-${Date.now()}`,
          requestNumber: `PR-AUTO-${1003 + prev.length}`,
          source: 'EVENT_SHORTAGE',
          status: 'DRAFT',
          neededByDate: target.serviceDate,
          totalEstimatedAmount: 19450,
          itemSummary: `Shortage draft from ${target.actualCount} ${target.mealType} servings`,
        },
        ...prev,
      ]);
      addAudit('meal-count-management', 'APPROVE', `Approved ${target.actualCount} servings → triggered Event Bus shortage PR & kitchen plan`);
    }
  };

  const toggleModule = (moduleId: string, enabled: boolean) => {
    const mod = modules.find((m) => m.moduleId === moduleId);
    if (!mod) return { ok: false, message: 'Module not found' };
    if (!enabled) {
      if (mod.isCore) return { ok: false, message: `Core module "${mod.name}" cannot be disabled.` };
      const dependents = modules.filter((m) => m.status === 'ACTIVE' && m.dependencies.includes(moduleId)).map((m) => m.moduleId);
      if (dependents.length > 0) {
        return {
          ok: false,
          message: `Cannot disable "${mod.name}" because active modules depend on it. Data remains safe.`,
          dependents,
        };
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

  const recordPayment = (invoiceId: string, amount: number) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const paidAmount = Math.min(inv.totalAmount, inv.paidAmount + amount);
        return { ...inv, paidAmount, status: paidAmount >= inv.totalAmount ? 'PAID' : 'PARTIAL' };
      }),
    );
    addAudit('payment-management', 'CREATE', `Recorded payment of ₹${amount.toLocaleString('en-IN')} against ${invoiceId}`);
  };

  const approvePR = (prId: string) => {
    setPurchaseRequests((prev) => prev.map((p) => (p.id === prId ? { ...p, status: 'APPROVED' } : p)));
    addAudit('purchase-management', 'APPROVE', `Approved purchase request ${prId}`);
  };

  return (
    <ErpContext.Provider
      value={{
        darkMode, toggleDarkMode, apiMode, companies, foodItems, menus, inventory, modules,
        purchaseRequests, mealCounts, invoices, rules, formFields, configVersions, workflows,
        uiLayout, auditLogs, addAudit, addCompany, addFoodItem, assignFoodToMenu, removeFoodFromMenu,
        publishCompanyMenus, approveMealCount, toggleModule, addRule, addFormField, removeFormField,
        moveFormField, rollbackConfig, saveWorkflowVersion, rollbackWorkflow, updateWidgets,
        restoreDefaultLayout, recordPayment, approvePR,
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
