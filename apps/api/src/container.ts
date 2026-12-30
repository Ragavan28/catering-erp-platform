import { AuditService } from './core/audit/audit.service.js';
import { ModuleRegistryService } from './core/module-registry/module-registry.service.js';
import { EventBusService } from './core/event-bus/event-bus.service.js';
import { RulesEngineService } from './core/rules-engine/rules-engine.service.js';
import { ConfigEngineService } from './core/config-engine/config-engine.service.js';
import { FormEngineService } from './core/form-engine/form-engine.service.js';
import { WorkflowEngineService } from './core/workflow-engine/workflow-engine.service.js';
import { MediaService } from './core/media-service/media.service.js';
import { UIStudioService } from './core/ui-studio/ui-studio.service.js';
import { AIGatewayService } from './core/ai-gateway/ai-gateway.service.js';
import { ErpStateService } from './modules/erp-state.service.js';
import { CrmHrService } from './modules/crm-hr.service.js';
import { EventsCateringService } from './modules/events-catering.service.js';
import { MessFinanceService } from './modules/mess-finance.service.js';
import { MODULE_CATALOG } from './modules/catalog.js';
import { registerEventOrchestration } from './modules/event-orchestration.js';

export interface AppContainer {
  audit: AuditService;
  moduleRegistry: ModuleRegistryService;
  eventBus: EventBusService;
  rulesEngine: RulesEngineService;
  configEngine: ConfigEngineService;
  formEngine: FormEngineService;
  workflowEngine: WorkflowEngineService;
  mediaService: MediaService;
  uiStudio: UIStudioService;
  aiGateway: AIGatewayService;
  erp: ErpStateService;
  crmHr: CrmHrService;
  eventsCatering: EventsCateringService;
  messFinance: MessFinanceService;
}

export function createContainer(): AppContainer {
  const audit = new AuditService();
  const eventBus = new EventBusService();
  const moduleRegistry = new ModuleRegistryService(audit);
  const rulesEngine = new RulesEngineService(audit);
  const configEngine = new ConfigEngineService(audit, eventBus);
  const formEngine = new FormEngineService(audit);
  const workflowEngine = new WorkflowEngineService(audit, eventBus);
  const mediaService = new MediaService(audit);
  const uiStudio = new UIStudioService(audit);
  const aiGateway = new AIGatewayService(audit);
  const erp = new ErpStateService();
  const crmHr = new CrmHrService(erp);
  const eventsCatering = new EventsCateringService(erp);
  const messFinance = new MessFinanceService(erp);

  // Register all domain modules (validates acyclic dependency graph)
  for (const manifest of MODULE_CATALOG) {
    moduleRegistry.register(manifest);
  }

  // Register cross-module idempotent event handlers
  registerEventOrchestration(eventBus, erp, rulesEngine, crmHr);

  // Seed default controlled business rules (zero eval / zero SQL)
  rulesEngine.registerRule(
    {
      code: 'MEAL_OVERAGE_APPROVAL',
      name: 'Meal Count Overage Requires Manager Approval',
      description: 'If actual meal count exceeds contract baseline, require approval.',
      moduleId: 'meal-count-management',
      triggerEvent: 'MealCountSubmitted.v1',
      roles: [],
      priority: 10,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: 'actualCount', operator: 'GT', valueRef: 'contractCount' },
      actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OPERATIONS_MANAGER' } }],
    },
    'tenant-acme',
  );

  rulesEngine.registerRule(
    {
      code: 'HIGH_VALUE_INVOICE_OWNER',
      name: 'High-Value Invoice Requires Owner Approval',
      description: 'Invoices above ₹2,50,000 must be reviewed by Owner before issue.',
      moduleId: 'invoice-management',
      triggerEvent: 'InvoiceGenerated.v1',
      roles: [],
      priority: 20,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: 'totalAmount', operator: 'GT', value: 250000 },
      actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }],
    },
    'tenant-acme',
  );

  rulesEngine.registerRule(
    {
      code: 'WASTAGE_ALERT_THRESHOLD',
      name: 'Food Wastage Threshold Alert',
      description: 'Notify manager when food wastage exceeds 4% of prepared volume.',
      moduleId: 'kitchen-production',
      triggerEvent: 'FoodWastageRecorded.v1',
      roles: [],
      priority: 30,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: 'wastagePercent', operator: 'GT', value: 4 },
      actions: [{ type: 'SEND_NOTIFICATION', params: { severity: 'WARNING', role: 'KITCHEN_MANAGER' } }],
    },
    'tenant-acme',
  );

  rulesEngine.registerRule(
    {
      code: 'HIGH_VALUE_PROPOSAL_REVIEW',
      name: 'High-Value CRM Proposal Requires Owner Approval',
      description: 'Proposals above ₹10,00,000/month require Owner review before sending.',
      moduleId: 'crm-management',
      triggerEvent: 'ProposalSent.v1',
      roles: [],
      priority: 35,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: 'monthlyEstimatedValue', operator: 'GT', value: 1000000 },
      actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }],
    },
    'tenant-acme',
  );

  rulesEngine.registerRule(
    {
      code: 'LONG_LEAVE_MANAGER_APPROVAL',
      name: 'Leave Exceeding 3 Days Requires HR/Ops Approval',
      description: 'Leave requests longer than 3 days escalate to Operations/HR Manager.',
      moduleId: 'leave-management',
      triggerEvent: 'LeaveRequested.v1',
      roles: [],
      priority: 40,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: 'totalDays', operator: 'GT', value: 3 },
      actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'HR_MANAGER' } }],
    },
    'tenant-acme',
  );

  rulesEngine.registerRule(
    {
      code: 'PAYROLL_OWNER_APPROVAL',
      name: 'Monthly Payroll Run Requires Owner Sign-off',
      description: 'Payroll runs above ₹1,00,000 net payable require Owner approval before bank disbursement.',
      moduleId: 'salary-management',
      triggerEvent: 'PayrollProcessed.v1',
      roles: [],
      priority: 45,
      version: 1,
      status: 'PUBLISHED',
      condition: { type: 'CONDITION', field: 'totalNetPayable', operator: 'GT', value: 100000 },
      actions: [{ type: 'REQUIRE_APPROVAL', params: { approverRole: 'OWNER' } }],
    },
    'tenant-acme',
  );

  // Seed initial versioned configuration snapshot
  const pricingDraft = configEngine.createDraft('tenant-acme', {
    configKey: 'pricing.default_markup',
    configType: 'PRICING_RULES',
    moduleId: 'billing-management',
    scopeType: 'TENANT',
    payload: { defaultTaxPercent: 5, overageMultiplier: 1.12, minimumMarginPct: 18 },
    changeSummary: 'Initial production pricing rules v1',
  });
  void configEngine.publish('tenant-acme', pricingDraft.id);

  // Seed initial Dynamic Form definition (Company Onboarding)
  const formDraft = formEngine.saveDraft('tenant-acme', {
    code: 'company_onboarding_ext',
    name: 'Company Onboarding Extended Fields',
    entityType: 'COMPANY',
    moduleId: 'company-management',
    sections: [{ id: 'sec-prefs', title: 'Catering Preferences & SLA', order: 0, columns: 2 }],
    fields: [
      {
        id: 'cf-1',
        key: 'cateringTier',
        label: 'Catering Tier',
        type: 'DROPDOWN',
        sectionId: 'sec-prefs',
        order: 0,
        options: [
          { label: 'Premium Corporate', value: 'PREMIUM' },
          { label: 'Industrial Standard', value: 'INDUSTRIAL' },
          { label: 'Dietary / Hospital', value: 'DIETARY_STRICT' },
        ],
        validation: { required: true },
        editableRoles: ['OWNER', 'ADMIN'],
        visibleRoles: [],
        reportable: true,
        width: 'HALF',
      },
      {
        id: 'cf-2',
        key: 'halalCertifiedRequired',
        label: 'Halal Certification Required',
        type: 'BOOLEAN',
        sectionId: 'sec-prefs',
        order: 1,
        validation: { required: false },
        editableRoles: ['OWNER', 'ADMIN', 'OPERATIONS_MANAGER'],
        visibleRoles: [],
        reportable: true,
        width: 'HALF',
      },
      {
        id: 'cf-3',
        key: 'estimatedMonthlyBudget',
        label: 'Estimated Monthly Budget',
        type: 'CURRENCY',
        sectionId: 'sec-prefs',
        order: 2,
        validation: { required: false, min: 0 },
        editableRoles: ['OWNER', 'ACCOUNTANT'],
        visibleRoles: [],
        reportable: true,
        width: 'HALF',
      },
    ],
  });
  formEngine.publish('tenant-acme', formDraft.code, formDraft.version);

  // Seed default published catering workflow (Meal Count -> Stock Check -> Approval -> Production Plan)
  const wfDraft = workflowEngine.saveDraft('tenant-acme', {
    code: 'MEAL_TO_PRODUCTION',
    name: 'Meal Count Approval to Kitchen Production',
    description: 'Validates stock after meal count approval, drafts shortage PR for manager approval, then creates kitchen production plan.',
    moduleId: 'workflow-management',
    triggerType: 'DOMAIN_EVENT',
    triggerEvent: 'MealCountApproved.v1',
    version: 1,
    status: 'DRAFT',
    inputSchema: {},
    outputSchema: {},
    permissions: ['workflow-management:execute'],
    timeoutMs: 86400000,
    retryPolicy: { maxAttempts: 3, backoffMs: 2000, strategy: 'EXPONENTIAL' },
    nodes: [
      { id: 'n-start', type: 'START', label: 'Meal Count Approved', position: { x: 40, y: 160 }, config: { timeoutMs: 60000, onError: 'FAIL' } },
      { id: 'n-stock', type: 'ACTION', label: 'Check Inventory Stock', position: { x: 260, y: 160 }, config: { actionHandler: 'CHECK_INVENTORY_STOCK', timeoutMs: 60000, onError: 'FAIL' } },
      {
        id: 'n-cond',
        type: 'CONDITION',
        label: 'Stock Sufficient?',
        position: { x: 500, y: 160 },
        config: {
          condition: { type: 'CONDITION', field: 'shortageCount', operator: 'EQ', value: 0 },
          timeoutMs: 60000,
          onError: 'FAIL',
        },
      },
      { id: 'n-pr', type: 'ACTION', label: 'Draft Purchase Request', position: { x: 740, y: 290 }, config: { actionHandler: 'CREATE_PURCHASE_REQUEST_DRAFT', timeoutMs: 60000, onError: 'FAIL' } },
      { id: 'n-appr', type: 'APPROVAL', label: 'Manager PR Approval', position: { x: 980, y: 290 }, config: { assignedRoles: ['PURCHASE_MANAGER', 'OWNER'], timeoutMs: 86400000, onError: 'FAIL' } },
      { id: 'n-plan', type: 'ACTION', label: 'Create Production Plan', position: { x: 980, y: 80 }, config: { actionHandler: 'CREATE_PRODUCTION_PLAN', timeoutMs: 60000, onError: 'FAIL' } },
      { id: 'n-end', type: 'END', label: 'Ready for Kitchen', position: { x: 1240, y: 160 }, config: { timeoutMs: 60000, onError: 'FAIL' } },
    ],
    edges: [
      { id: 'e1', source: 'n-start', target: 'n-stock', conditionHandle: 'default' },
      { id: 'e2', source: 'n-stock', target: 'n-cond', conditionHandle: 'default' },
      { id: 'e3', source: 'n-cond', target: 'n-plan', label: 'Yes', conditionHandle: 'true' },
      { id: 'e4', source: 'n-cond', target: 'n-pr', label: 'No (Shortage)', conditionHandle: 'false' },
      { id: 'e5', source: 'n-pr', target: 'n-appr', conditionHandle: 'default' },
      { id: 'e6', source: 'n-appr', target: 'n-plan', label: 'Approved', conditionHandle: 'approved' },
      { id: 'e7', source: 'n-plan', target: 'n-end', conditionHandle: 'default' },
    ],
  });
  void workflowEngine.publishVersion('tenant-acme', wfDraft.code, wfDraft.versionNumber);

  // Register authorized AI tools (strict RBAC check inside AIGatewayService)
  aiGateway.registerTool({
    name: 'get_low_stock_inventory',
    description: 'Reads inventory items below minimum stock threshold.',
    requiredPermission: 'inventory-management:read',
    execute: () => erp.inventory.filter((i) => i.currentQuantity < i.minimumQuantity),
  });
  aiGateway.registerTool({
    name: 'get_company_profitability',
    description: 'Reads monthly revenue and food cost breakdown by company.',
    requiredPermission: 'profit-and-loss:read',
    execute: () =>
      erp.companies.map((c) => ({
        company: c.name,
        revenue: c.monthlyRevenue,
        foodCost: c.monthlyFoodCost,
        grossMargin: c.monthlyRevenue - c.monthlyFoodCost,
        marginPct: Math.round(((c.monthlyRevenue - c.monthlyFoodCost) / c.monthlyRevenue) * 1000) / 10,
      })),
  });
  aiGateway.registerTool({
    name: 'get_pending_receivables',
    description: 'Reads unpaid invoice balances across client companies.',
    requiredPermission: 'invoice-management:read',
    execute: () =>
      erp.invoices
        .filter((i) => i.totalAmount > i.paidAmount)
        .map((i) => ({ invoiceNumber: i.invoiceNumber, companyId: i.companyId, pending: i.totalAmount - i.paidAmount, status: i.status })),
  });
  aiGateway.registerTool({
    name: 'get_wastage_summary',
    description: 'Reads recorded food wastage logs and cost impact.',
    requiredPermission: 'kitchen-production:read',
    execute: () => erp.wastageLogs,
  });
  aiGateway.registerTool({
    name: 'get_crm_pipeline_summary',
    description: 'Reads active CRM leads, tasting schedules, and total pipeline value.',
    requiredPermission: 'crm-management:read',
    execute: () => ({
      totalLeads: crmHr.leads.length,
      pipelineValue: crmHr.leads.filter((l) => l.stage !== 'LOST').reduce((s, l) => s + l.estimatedMonthlyValue, 0),
      byStage: crmHr.leads.reduce<Record<string, number>>((acc, l) => {
        acc[l.stage] = (acc[l.stage] ?? 0) + 1;
        return acc;
      }, {}),
    }),
  });
  aiGateway.registerTool({
    name: 'get_payroll_summary',
    description: 'Reads recent monthly payroll runs and employee onboarding count.',
    requiredPermission: 'salary-management:read',
    execute: () => ({
      activeEmployees: erp.employees.filter((e) => e.status !== 'EXITED').length,
      pendingOnboardings: crmHr.onboardings.filter((o) => o.stage !== 'COMPLETED').length,
      pendingLeaves: crmHr.leaveRequests.filter((l) => l.status === 'PENDING').length,
      latestPayrollRun: crmHr.payrollRuns[0]
        ? {
            runNumber: crmHr.payrollRuns[0].runNumber,
            month: crmHr.payrollRuns[0].payrollMonth,
            status: crmHr.payrollRuns[0].status,
            netPayable: crmHr.payrollRuns[0].totalNetPayable,
          }
        : null,
    }),
  });

  // Register seed food images in central MediaService metadata registry
  for (const item of erp.foodItems) {
    mediaService.seedAsset({
      id: `med_${item.id}`,
      tenantId: 'tenant-acme',
      category: 'FOOD_ITEM',
      sourceType: 'UPLOADED',
      provider: 'LOCAL',
      bucket: 'catering-erp-media',
      objectKey: `tenant-acme/food_item/${item.code.toLowerCase()}.jpg`,
      thumbnailKey: `tenant-acme/food_item/thumbs/${item.code.toLowerCase()}.jpg`,
      publicUrl: item.primaryImageUrl,
      thumbnailUrl: item.primaryImageUrl,
      fileName: `${item.code.toLowerCase()}.jpg`,
      mimeType: 'image/jpeg',
      sizeBytes: 185400,
      width: 1024,
      height: 768,
      altText: item.imageAltText,
      version: 1,
      reviewStatus: 'APPROVED',
      tags: [item.category.toLowerCase(), item.dietaryType.toLowerCase()],
      createdAt: '2026-12-28T00:00:00.000Z',
    });
  }

  return {
    audit,
    moduleRegistry,
    eventBus,
    rulesEngine,
    configEngine,
    formEngine,
    workflowEngine,
    mediaService,
    uiStudio,
    aiGateway,
    erp,
    crmHr,
    eventsCatering,
    messFinance,
  };
}
