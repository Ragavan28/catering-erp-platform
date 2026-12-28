import { z } from 'zod';

export const dashboardWidgetSchema = z.object({
  id: z.string(),
  type: z.enum([
    'KPI_REVENUE',
    'KPI_PROFIT',
    'KPI_MEAL_COUNT',
    'KPI_PENDING_INVOICES',
    'CHART_MEAL_TREND',
    'CHART_COMPANY_PROFIT',
    'MENU_PREVIEW_CARDS',
    'INVENTORY_ALERTS',
    'WORKFLOW_STATUS',
    'AI_ASSISTANT_CARD',
    'FOOD_GALLERY_SPOTLIGHT',
  ]),
  title: z.string(),
  visible: z.boolean().default(true),
  order: z.number().int().nonnegative(),
  colSpan: z.enum(['1', '2', '3', '4']).default('1'),
  settings: z.record(z.unknown()).default({}),
});

export const uiLayoutConfigSchema = z.object({
  scopeType: z.enum(['TENANT', 'COMPANY', 'ROLE']).default('TENANT'),
  scopeId: z.string().nullable().optional(),
  theme: z
    .object({
      mode: z.enum(['LIGHT', 'DARK', 'SYSTEM']).default('LIGHT'),
      primaryColor: z.string().default('#0F2547'),
      accentColor: z.string().default('#16A34A'),
      warningColor: z.string().default('#EA580C'),
      surfaceStyle: z.enum(['SOFT_SHADOW', 'FLAT_BORDER', 'ELEVATED']).default('SOFT_SHADOW'),
      cardRadius: z.enum(['SM', 'MD', 'LG', 'XL']).default('LG'),
    })
    .default({}),
  menuCardDesign: z.enum(['PHOTO_TOP', 'HORIZONTAL_SPLIT', 'COMPACT_GRID']).default('PHOTO_TOP'),
  imageDisplayMode: z.enum(['COVER', 'CONTAIN']).default('COVER'),
  sidebarCollapsedByDefault: z.boolean().default(false),
  visibleSidebarPaths: z.array(z.string()).default([]),
  hiddenSidebarPaths: z.array(z.string()).default([]),
  tableColumns: z.record(z.array(z.string())).default({}),
  dashboardWidgets: z.array(dashboardWidgetSchema),
  version: z.number().int().positive().default(1),
});

export type UILayoutConfigDTO = z.infer<typeof uiLayoutConfigSchema>;
export type DashboardWidgetDTO = z.infer<typeof dashboardWidgetSchema>;
