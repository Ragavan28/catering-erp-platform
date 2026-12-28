import {
  uiLayoutConfigSchema,
  type RequestActor,
  type UILayoutConfigDTO,
} from '@catering-erp/contracts';
import type { AuditService } from '../audit/audit.service.js';

export const DEFAULT_UI_LAYOUT: UILayoutConfigDTO = {
  scopeType: 'TENANT',
  theme: {
    mode: 'LIGHT',
    primaryColor: '#0F2547',
    accentColor: '#16A34A',
    warningColor: '#EA580C',
    surfaceStyle: 'SOFT_SHADOW',
    cardRadius: 'LG',
  },
  menuCardDesign: 'PHOTO_TOP',
  imageDisplayMode: 'COVER',
  sidebarCollapsedByDefault: false,
  visibleSidebarPaths: [],
  hiddenSidebarPaths: [],
  tableColumns: {
    inventory: ['item', 'category', 'stock', 'status', 'unitCost', 'expiry'],
    invoices: ['invoiceNumber', 'company', 'period', 'totalAmount', 'status'],
  },
  dashboardWidgets: [
    { id: 'w-rev', type: 'KPI_REVENUE', title: 'Monthly Revenue', visible: true, order: 0, colSpan: '1', settings: {} },
    { id: 'w-prof', type: 'KPI_PROFIT', title: 'Net Profit & Margin', visible: true, order: 1, colSpan: '1', settings: {} },
    { id: 'w-meals', type: 'KPI_MEAL_COUNT', title: 'Meals Served Today', visible: true, order: 2, colSpan: '1', settings: {} },
    { id: 'w-inv', type: 'KPI_PENDING_INVOICES', title: 'Pending Collections', visible: true, order: 3, colSpan: '1', settings: {} },
    { id: 'w-chart-meals', type: 'CHART_MEAL_TREND', title: 'Meal Count Trend', visible: true, order: 4, colSpan: '2', settings: {} },
    { id: 'w-chart-profit', type: 'CHART_COMPANY_PROFIT', title: 'Company-Wise Profit', visible: true, order: 5, colSpan: '2', settings: {} },
    { id: 'w-menu', type: 'MENU_PREVIEW_CARDS', title: "Today's Visual Menus", visible: true, order: 6, colSpan: '2', settings: {} },
    { id: 'w-alerts', type: 'INVENTORY_ALERTS', title: 'Inventory & Expiry Alerts', visible: true, order: 7, colSpan: '1', settings: {} },
    { id: 'w-ai', type: 'AI_ASSISTANT_CARD', title: 'AI Intelligence Insights', visible: true, order: 8, colSpan: '1', settings: {} },
    { id: 'w-wf', type: 'WORKFLOW_STATUS', title: 'Active Workflow Runs', visible: true, order: 9, colSpan: '2', settings: {} },
  ],
  version: 1,
};

export class UIStudioService {
  private readonly history = new Map<string, UILayoutConfigDTO[]>();

  constructor(private readonly audit: AuditService) {}

  getActive(tenantId: string): UILayoutConfigDTO {
    const list = this.history.get(tenantId);
    if (!list || list.length === 0) return structuredClone(DEFAULT_UI_LAYOUT);
    return structuredClone(list[list.length - 1]);
  }

  saveLayout(tenantId: string, rawLayout: unknown, actor?: RequestActor): UILayoutConfigDTO {
    const parsed = uiLayoutConfigSchema.parse(rawLayout);
    const list = this.history.get(tenantId) ?? [structuredClone(DEFAULT_UI_LAYOUT)];
    const next: UILayoutConfigDTO = {
      ...parsed,
      version: list.length + 1,
    };
    list.push(next);
    this.history.set(tenantId, list);

    this.audit.record({
      actor,
      tenantId,
      moduleId: 'system-configuration',
      entityType: 'UILayoutConfig',
      entityId: `ui_v${next.version}`,
      action: 'PUBLISH',
      afterState: { version: next.version, mode: next.theme.mode, widgetCount: next.dashboardWidgets.length },
    });
    return next;
  }

  restoreDefault(tenantId: string, actor?: RequestActor): UILayoutConfigDTO {
    return this.saveLayout(tenantId, DEFAULT_UI_LAYOUT, actor);
  }

  getHistory(tenantId: string): UILayoutConfigDTO[] {
    return this.history.get(tenantId) ?? [structuredClone(DEFAULT_UI_LAYOUT)];
  }
}
