import crypto from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import {
  aiQueryRequestSchema,
  createCompanySchema,
  createFoodItemSchema,
  createInvoiceSchema,
  createMenuSchema,
  createPurchaseRequestSchema,
  createStockMovementSchema,
  recordPaymentSchema,
  rollbackConfigSchema,
  submitMealCountSchema,
  toggleModuleRequestSchema,
  updateModuleConfigRequestSchema,
  workflowGraphSchema,
} from '@catering-erp/contracts';
import type { AppContainer } from '../container.js';
import { requirePermission } from '../core/auth/auth.js';
import { AppError } from '../core/errors/app-error.js';
import { buildOpenApiSpec } from '../core/openapi/spec.js';
import { createCrmHrRouter } from './crm-hr-router.js';
import { createEventsCateringRouter } from './events-catering-router.js';
import { createMessFinanceRouter } from './mess-finance-router.js';

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createApiRouter(c: AppContainer): Router {
  const router = Router();
  const guard = (moduleId: string) => c.moduleRegistry.guardMiddleware(moduleId);
  const ok = (res: Response, data: unknown, meta?: Record<string, unknown>, status = 200) => {
    res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
  };

  // ---- Health & OpenAPI ----
  router.get('/health', (_req, res) => {
    const dag = c.moduleRegistry.validateAllDependencies();
    ok(res, {
      status: dag.valid ? 'HEALTHY' : 'DEGRADED',
      moduleCount: c.moduleRegistry.list().length,
      dependencyGraph: dag,
      mediaProvider: c.mediaService.getProviderInfo(),
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/openapi.json', (_req, res) => {
    res.json(buildOpenApiSpec(c.moduleRegistry.list().map((m) => m.manifest)));
  });

  // ---- Module Registry ----
  router.get('/modules', requirePermission('system-configuration:read'), (_req, res) => {
    const items = c.moduleRegistry.list().map((m) => ({
      ...m,
      activeDependents: c.moduleRegistry.getActiveDependents(m.manifest.moduleId),
    }));
    ok(res, items, { total: items.length });
  });

  router.patch(
    '/modules/:moduleId/toggle',
    requirePermission('system-configuration:publish'),
    (req, res) => {
      const body = toggleModuleRequestSchema.parse(req.body);
      const updated = c.moduleRegistry.setEnabled(req.params.moduleId, body.enabled, req.actor, body.reason);
      ok(res, updated);
    },
  );

  router.patch(
    '/modules/:moduleId/config',
    requirePermission('system-configuration:write'),
    (req, res) => {
      const body = updateModuleConfigRequestSchema.parse(req.body);
      ok(res, c.moduleRegistry.updateConfig(req.params.moduleId, body.config, req.actor));
    },
  );

  // ---- Configuration Engine ----
  router.get('/configs', requirePermission('system-configuration:read'), (req, res) => {
    ok(res, c.configEngine.listAll(req.actor!.tenantId));
  });
  router.post('/configs/drafts', requirePermission('system-configuration:write'), (req, res) => {
    ok(res, c.configEngine.createDraft(req.actor!.tenantId, req.body, req.actor), undefined, 201);
  });
  router.post(
    '/configs/publish',
    requirePermission('system-configuration:publish'),
    asyncHandler(async (req, res) => {
      const versionId = String(req.body?.versionId ?? '');
      ok(res, await c.configEngine.publish(req.actor!.tenantId, versionId, req.actor));
    }),
  );
  router.post(
    '/configs/:configKey/rollback',
    requirePermission('system-configuration:publish'),
    asyncHandler(async (req, res) => {
      const body = rollbackConfigSchema.parse(req.body);
      const restored = await c.configEngine.rollback(
        req.actor!.tenantId,
        req.params.configKey,
        body.targetVersionNumber,
        body.reason,
        'TENANT',
        null,
        req.actor,
      );
      ok(res, restored);
    }),
  );

  // ---- Dynamic Forms ----
  router.get('/forms', requirePermission('system-configuration:read'), (req, res) => {
    ok(res, c.formEngine.listForms(req.actor!.tenantId));
  });
  router.post('/forms', requirePermission('system-configuration:write'), (req, res) => {
    ok(res, c.formEngine.saveDraft(req.actor!.tenantId, req.body, req.actor), undefined, 201);
  });
  router.post('/forms/:code/publish/:version', requirePermission('system-configuration:publish'), (req, res) => {
    ok(res, c.formEngine.publish(req.actor!.tenantId, req.params.code, Number(req.params.version), req.actor));
  });

  // ---- Business Rules ----
  router.get('/rules', requirePermission('system-configuration:read'), (req, res) => {
    ok(res, c.rulesEngine.list(req.actor!.tenantId));
  });
  router.post('/rules', requirePermission('system-configuration:write'), (req, res) => {
    ok(res, c.rulesEngine.registerRule(req.body, req.actor!.tenantId, req.actor), undefined, 201);
  });
  router.post('/rules/:id/publish', requirePermission('system-configuration:publish'), (req, res) => {
    ok(res, c.rulesEngine.publishRule(req.params.id, req.actor));
  });

  // ---- UI Configuration Studio ----
  router.get('/ui-layout', (req, res) => {
    ok(res, c.uiStudio.getActive(req.actor!.tenantId));
  });
  router.put('/ui-layout', requirePermission('system-configuration:write'), (req, res) => {
    ok(res, c.uiStudio.saveLayout(req.actor!.tenantId, req.body, req.actor));
  });
  router.post('/ui-layout/restore-default', requirePermission('system-configuration:write'), (req, res) => {
    ok(res, c.uiStudio.restoreDefault(req.actor!.tenantId, req.actor));
  });
  router.get('/ui-layout/history', (req, res) => {
    ok(res, c.uiStudio.getHistory(req.actor!.tenantId));
  });

  // ---- Workflows ----
  router.get('/workflows', guard('workflow-management'), requirePermission('workflow-management:read'), (req, res) => {
    ok(res, {
      workflows: c.workflowEngine.listWorkflows(req.actor!.tenantId),
      instances: c.workflowEngine.listInstances(req.actor!.tenantId),
    });
  });
  router.post('/workflows/validate', guard('workflow-management'), requirePermission('workflow-management:write'), (req, res) => {
    ok(res, c.workflowEngine.validateGraph(req.body));
  });
  router.post('/workflows', guard('workflow-management'), requirePermission('workflow-management:write'), (req, res) => {
    const graph = workflowGraphSchema.parse(req.body);
    ok(res, c.workflowEngine.saveDraft(req.actor!.tenantId, graph, req.actor), undefined, 201);
  });
  router.post(
    '/workflows/:code/publish',
    guard('workflow-management'),
    requirePermission('workflow-management:publish'),
    asyncHandler(async (req, res) => {
      const versionNumber = Number(req.body?.versionNumber ?? 1);
      ok(res, await c.workflowEngine.publishVersion(req.actor!.tenantId, req.params.code, versionNumber, req.actor));
    }),
  );
  router.post(
    '/workflows/:code/rollback',
    guard('workflow-management'),
    requirePermission('workflow-management:publish'),
    (req, res) => {
      const target = Number(req.body?.targetVersionNumber);
      ok(res, c.workflowEngine.rollback(req.actor!.tenantId, req.params.code, target, req.actor));
    },
  );
  router.post(
    '/workflows/:code/execute',
    guard('workflow-management'),
    requirePermission('workflow-management:execute'),
    asyncHandler(async (req, res) => {
      const instance = await c.workflowEngine.startInstance(req.actor!.tenantId, req.params.code, req.body ?? {}, req.actor);
      ok(res, instance, undefined, 201);
    }),
  );
  router.post(
    '/workflows/instances/:instanceId/tasks/:taskId/decide',
    guard('workflow-management'),
    requirePermission('workflow-management:execute'),
    asyncHandler(async (req, res) => {
      const decision = req.body?.decision === 'REJECTED' ? 'REJECTED' : 'APPROVED';
      const updated = await c.workflowEngine.resolveTask(
        req.params.instanceId,
        req.params.taskId,
        decision,
        req.body?.note,
        req.actor,
      );
      ok(res, updated);
    }),
  );

  // ---- Media / Image Management Service ----
  router.get('/media', (req, res) => {
    ok(res, {
      provider: c.mediaService.getProviderInfo(),
      assets: c.mediaService.list(req.actor!.tenantId),
    });
  });
  router.post(
    '/media/upload',
    requirePermission('food-item-management:write'),
    asyncHandler(async (req, res) => {
      const asset = await c.mediaService.upload(req.actor!.tenantId, req.body, req.actor);
      ok(res, asset, undefined, 201);
    }),
  );
  router.post('/media/:id/review', requirePermission('food-item-management:write'), (req, res) => {
    ok(res, c.mediaService.approveImage(req.params.id, Boolean(req.body?.approved), req.actor));
  });

  // ---- Companies, Locations & Contracts ----
  router.get('/companies', guard('company-management'), requirePermission('company-management:read'), (_req, res) => {
    ok(res, c.erp.companies);
  });
  router.post(
    '/companies',
    guard('company-management'),
    requirePermission('company-management:write'),
    asyncHandler(async (req, res) => {
      const body = createCompanySchema.parse(req.body);
      const activeForm = c.formEngine.getActiveForm(req.actor!.tenantId, 'company_onboarding_ext');
      if (activeForm && Object.keys(body.customAttributes).length > 0) {
        const check = c.formEngine.validateCustomAttributes(activeForm, body.customAttributes, req.actor!.roles);
        if (!check.valid) throw AppError.validationFailed('Custom field validation failed', check.errors);
      }
      const company = {
        id: `cmp_${crypto.randomUUID().slice(0, 8)}`,
        tenantId: req.actor!.tenantId,
        code: body.code,
        name: body.name,
        industry: body.industry ?? 'Corporate',
        contactName: body.contactName ?? '',
        contactEmail: body.contactEmail ?? '',
        contactPhone: body.contactPhone ?? '',
        logoUrl: body.logoUrl ?? '',
        coverImageUrl: body.coverImageUrl ?? '/images/veg-meals.jpg',
        billingCurrency: body.billingCurrency,
        paymentTermsDays: body.paymentTermsDays,
        monthlyRevenue: 0,
        monthlyFoodCost: 0,
        dailyMealAvg: 0,
        status: 'ACTIVE' as const,
        customAttributes: body.customAttributes,
      };
      c.erp.companies.unshift(company);
      c.audit.record({ actor: req.actor, moduleId: 'company-management', entityType: 'Company', entityId: company.id, action: 'CREATE', afterState: company });
      await c.eventBus.publish({
        eventType: 'CompanyCreated.v1',
        sourceModule: 'company-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `cmp-create-${company.id}`,
        payload: { companyId: company.id, name: company.name, code: company.code },
      });
      ok(res, company, undefined, 201);
    }),
  );
  router.get('/contracts', guard('client-contract-management'), requirePermission('client-contract-management:read'), (_req, res) => {
    ok(res, c.erp.contracts);
  });

  // ---- Food Items, Recipes & Menus ----
  router.get('/food-items', guard('food-item-management'), requirePermission('food-item-management:read'), (_req, res) => {
    ok(res, c.erp.foodItems);
  });
  router.post('/food-items', guard('food-item-management'), requirePermission('food-item-management:write'), (req, res) => {
    const body = createFoodItemSchema.parse(req.body);
    const created = {
      id: `fd_${crypto.randomUUID().slice(0, 8)}`,
      code: body.code,
      name: body.name,
      category: body.category,
      dietaryType: body.dietaryType,
      basePrice: Number(body.basePrice),
      servingUnit: body.servingUnit,
      hasRecipe: false,
      isAvailable: body.isAvailable,
      primaryImageUrl: body.primaryImageUrl ?? '/images/veg-meals.jpg',
      galleryImageUrls: body.galleryImageUrls,
      imageAltText: body.imageAltText ?? body.name,
      calories: body.calories ?? 350,
    };
    c.erp.foodItems.unshift(created);
    c.audit.record({ actor: req.actor, moduleId: 'food-item-management', entityType: 'FoodItem', entityId: created.id, action: 'CREATE', afterState: created });
    ok(res, created, undefined, 201);
  });
  router.get('/recipes', guard('recipe-management'), requirePermission('recipe-management:read'), (_req, res) => {
    ok(res, c.erp.recipes);
  });
  router.get('/recipes/:id/scale', guard('recipe-management'), requirePermission('recipe-management:read'), (req, res) => {
    const servings = Math.max(1, Number(req.query.servings ?? 100));
    const result = c.erp.scaleRecipe(req.params.id, servings);
    if (!result) throw AppError.notFound('Recipe', req.params.id);
    ok(res, result);
  });
  router.post(
    '/recipes',
    guard('recipe-management'),
    requirePermission('recipe-management:write'),
    asyncHandler(async (req, res) => {
      const schema = z.object({
        foodItemId: z.string().min(1),
        name: z.string().min(2).max(160),
        status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
        yieldServings: z.coerce.number().int().positive().default(100),
        prepTimeMinutes: z.coerce.number().int().nonnegative().default(30),
        cookTimeMinutes: z.coerce.number().int().nonnegative().default(45),
        kitchenStation: z.string().default('HOT_KITCHEN'),
        targetFoodCostPct: z.coerce.number().min(5).max(90).default(35),
        allergens: z.array(z.string()).default([]),
        chefNotes: z.string().default(''),
        instructions: z.array(z.string()).default([]),
        items: z
          .array(
            z.object({
              inventoryItemId: z.string().min(1),
              quantityPerYield: z.coerce.number().positive(),
              unit: z.string().default('kg'),
              wastageBufferPercent: z.coerce.number().min(0).max(50).default(5),
            }),
          )
          .min(1),
      });
      const body = schema.parse(req.body);
      const items = body.items.map((it) => {
        const inv = c.erp.inventory.find((x) => x.id === it.inventoryItemId);
        return { ...it, itemName: inv?.name ?? it.inventoryItemId };
      });
      const created = c.erp.addRecipe({ ...body, items });
      c.audit.record({ actor: req.actor, moduleId: 'recipe-management', entityType: 'Recipe', entityId: created.id, action: 'CREATE', afterState: created });
      await c.eventBus.publish({
        eventType: 'RecipePublished.v1',
        sourceModule: 'recipe-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `rcp-pub-${created.id}-v${created.version}`,
        payload: { recipeId: created.id, foodItemId: created.foodItemId, version: created.version },
      });
      ok(res, created, undefined, 201);
    }),
  );
  router.put('/recipes/:id', guard('recipe-management'), requirePermission('recipe-management:write'), (req, res) => {
    const schema = z.object({
      foodItemId: z.string().min(1).optional(),
      name: z.string().min(2).max(160).optional(),
      status: z.enum(['DRAFT', 'PUBLISHED']).optional(),
      yieldServings: z.coerce.number().int().positive().optional(),
      prepTimeMinutes: z.coerce.number().int().nonnegative().optional(),
      cookTimeMinutes: z.coerce.number().int().nonnegative().optional(),
      kitchenStation: z.string().optional(),
      targetFoodCostPct: z.coerce.number().min(5).max(90).optional(),
      allergens: z.array(z.string()).optional(),
      chefNotes: z.string().optional(),
      instructions: z.array(z.string()).optional(),
      items: z
        .array(
          z.object({
            inventoryItemId: z.string().min(1),
            quantityPerYield: z.coerce.number().positive(),
            unit: z.string().default('kg'),
            wastageBufferPercent: z.coerce.number().min(0).max(50).default(5),
          }),
        )
        .min(1)
        .optional(),
    });
    const { items: rawItems, ...restBody } = schema.parse(req.body);
    const items = rawItems?.map((it) => {
      const inv = c.erp.inventory.find((x) => x.id === it.inventoryItemId);
      return { ...it, itemName: inv?.name ?? it.inventoryItemId };
    });
    const updated = c.erp.updateRecipe(req.params.id, { ...restBody, ...(items ? { items } : {}) });
    if (!updated) throw AppError.notFound('Recipe', req.params.id);
    c.audit.record({ actor: req.actor, moduleId: 'recipe-management', entityType: 'Recipe', entityId: updated.id, action: 'UPDATE', afterState: updated });
    ok(res, updated);
  });
  router.delete('/recipes/:id', guard('recipe-management'), requirePermission('recipe-management:write'), (req, res) => {
    const removed = c.erp.deleteRecipe(req.params.id);
    if (!removed) throw AppError.notFound('Recipe', req.params.id);
    c.audit.record({ actor: req.actor, moduleId: 'recipe-management', entityType: 'Recipe', entityId: removed.id, action: 'DELETE', beforeState: removed });
    ok(res, removed);
  });
  router.get('/menus', guard('menu-management'), requirePermission('menu-management:read'), (_req, res) => {
    ok(res, c.erp.menus);
  });
  router.post('/menus', guard('menu-management'), requirePermission('menu-management:write'), (req, res) => {
    const body = createMenuSchema.parse(req.body);
    const menu = {
      id: `mn_${crypto.randomUUID().slice(0, 8)}`,
      companyId: body.companyId,
      name: body.name,
      serviceDate: body.serviceDate,
      mealType: body.mealType,
      expectedQty: body.expectedQty,
      pricePerMeal: Number(body.pricePerMeal),
      status: body.status === 'PUBLISHED' ? ('PUBLISHED' as const) : ('DRAFT' as const),
      foodItemIds: body.items.map((i) => i.foodItemId),
    };
    c.erp.menus.unshift(menu);
    ok(res, menu, undefined, 201);
  });

  // ---- Meal Counts & Kitchen Production ----
  router.get('/meal-counts', guard('meal-count-management'), requirePermission('meal-count-management:read'), (_req, res) => {
    ok(res, c.erp.mealCounts);
  });
  router.post('/meal-counts', guard('meal-count-management'), requirePermission('meal-count-management:write'), (req, res) => {
    const body = submitMealCountSchema.parse(req.body);
    const contract = c.erp.contracts.find((ct) => ct.companyId === body.companyId);
    const contractCount = contract?.maxDailyMeals ?? body.plannedCount;
    const ruleHits = c.rulesEngine.evaluate({
      tenantId: req.actor!.tenantId,
      triggerEvent: 'MealCountSubmitted.v1',
      context: { actualCount: body.actualCount, contractCount, companyId: body.companyId },
      companyId: body.companyId,
    });
    const requiresApproval = ruleHits.some((r) => r.matched && r.actionsToExecute.some((a) => a.type === 'REQUIRE_APPROVAL'));

    const record = {
      id: `mc_${crypto.randomUUID().slice(0, 8)}`,
      companyId: body.companyId,
      menuId: body.menuId,
      serviceDate: body.serviceDate,
      mealType: body.mealType,
      plannedCount: body.plannedCount,
      actualCount: body.actualCount,
      contractCount,
      status: requiresApproval ? ('PENDING_APPROVAL' as const) : ('SUBMITTED' as const),
      requiresApproval,
      ruleSnapshot: ruleHits,
    };
    c.erp.mealCounts.unshift(record);
    ok(res, record, undefined, 201);
  });
  router.post(
    '/meal-counts/:id/approve',
    guard('meal-count-management'),
    requirePermission('meal-count-management:approve'),
    asyncHandler(async (req, res) => {
      const mc = c.erp.mealCounts.find((m) => m.id === req.params.id);
      if (!mc) throw AppError.notFound('MealCount', req.params.id);
      mc.status = 'APPROVED';
      mc.approvedCount = mc.actualCount;

      const evt = await c.eventBus.publish({
        eventType: 'MealCountApproved.v1',
        sourceModule: 'meal-count-management',
        tenantId: req.actor!.tenantId,
        correlationId: req.actor!.correlationId,
        idempotencyKey: `mc-approved-${mc.id}`,
        payload: {
          mealCountId: mc.id,
          companyId: mc.companyId,
          serviceDate: mc.serviceDate,
          mealType: mc.mealType,
          approvedCount: mc.approvedCount,
          contractCount: mc.contractCount,
          menuId: mc.menuId,
        },
      });
      c.audit.record({ actor: req.actor, moduleId: 'meal-count-management', entityType: 'MealCount', entityId: mc.id, action: 'APPROVE', afterState: mc });
      ok(res, { mealCount: mc, eventDispatch: evt });
    }),
  );

  router.get('/kitchen/plans', guard('kitchen-production'), requirePermission('kitchen-production:read'), (_req, res) => {
    ok(res, { plans: c.erp.productionPlans, wastageLogs: c.erp.wastageLogs });
  });

  // ---- Inventory, Stock Movements, Suppliers & Purchase ----
  router.get('/inventory', guard('inventory-management'), requirePermission('inventory-management:read'), (_req, res) => {
    ok(res, c.erp.inventory);
  });
  router.post('/stock-movements', guard('stock-movement'), requirePermission('stock-movement:write'), (req, res) => {
    const body = createStockMovementSchema.parse(req.body);
    const result = c.erp.recordStockMovement({
      inventoryItemId: body.inventoryItemId,
      movementType: body.movementType,
      quantity: body.quantity,
      referenceType: body.referenceType,
      referenceId: body.referenceId,
    });
    if (!result) throw AppError.notFound('InventoryItem', body.inventoryItemId);
    ok(res, result, undefined, 201);
  });
  router.get('/suppliers', guard('supplier-management'), requirePermission('supplier-management:read'), (_req, res) => {
    ok(res, c.erp.suppliers);
  });
  router.get('/purchases', guard('purchase-management'), requirePermission('purchase-management:read'), (_req, res) => {
    ok(res, { requests: c.erp.purchaseRequests, suppliers: c.erp.suppliers });
  });
  router.post('/purchases/requests', guard('purchase-management'), requirePermission('purchase-management:write'), (req, res) => {
    const body = createPurchaseRequestSchema.parse(req.body);
    const items = body.items.map((it) => {
      const inv = c.erp.inventory.find((x) => x.id === it.inventoryItemId);
      return { ...it, itemName: inv?.name ?? it.inventoryItemId };
    });
    const pr = {
      id: `pr_${crypto.randomUUID().slice(0, 8)}`,
      requestNumber: `PR-2026-${c.erp.purchaseRequests.length + 1002}`,
      source: body.source,
      status: 'DRAFT' as const,
      neededByDate: body.neededByDate,
      totalEstimatedAmount: Math.round(items.reduce((s, i) => s + i.requestedQty * i.estimatedUnitPrice, 0)),
      items,
      createdAt: new Date().toISOString(),
    };
    c.erp.purchaseRequests.unshift(pr);
    ok(res, pr, undefined, 201);
  });

  // ---- Employees & Expenses ----
  router.get('/employees', guard('employee-management'), requirePermission('employee-management:read'), (_req, res) => {
    ok(res, c.erp.employees);
  });
  router.get('/expenses', guard('expense-management'), requirePermission('expense-management:read'), (_req, res) => {
    ok(res, c.erp.expenses);
  });

  // ---- Billing, Invoices, Payments, Accounts & P&L ----
  router.get('/invoices', guard('invoice-management'), requirePermission('invoice-management:read'), (_req, res) => {
    ok(res, c.erp.invoices);
  });
  router.post(
    '/invoices',
    guard('invoice-management'),
    requirePermission('invoice-management:write'),
    asyncHandler(async (req, res) => {
      const body = createInvoiceSchema.parse(req.body);
      const subtotal = Math.round(body.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0) * 100) / 100;
      const taxAmount = Math.round(subtotal * (body.taxPercent / 100) * 100) / 100;
      const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
      const ruleEval = c.rulesEngine.evaluate({
        tenantId: req.actor!.tenantId,
        triggerEvent: 'InvoiceGenerated.v1',
        context: { totalAmount, companyId: body.companyId },
        companyId: body.companyId,
      });
      const requiresApproval = ruleEval.some((r) => r.matched && r.actionsToExecute.some((a) => a.type === 'REQUIRE_APPROVAL'));
      const configSnapshot = c.configEngine.captureSnapshot(req.actor!.tenantId, 'pricing.default_markup');

      const invoice = {
        id: `invce_${crypto.randomUUID().slice(0, 8)}`,
        invoiceNumber: `INV-2026-${415 + c.erp.invoices.length}`,
        companyId: body.companyId,
        billingPeriodStart: body.billingPeriodStart,
        billingPeriodEnd: body.billingPeriodEnd,
        dueDate: body.dueDate,
        subtotal,
        taxPercent: body.taxPercent,
        taxAmount,
        totalAmount,
        paidAmount: 0,
        status: requiresApproval ? ('PENDING_APPROVAL' as const) : ('ISSUED' as const),
        requiresApproval,
        ruleVersion: ruleEval[0]?.version,
        configSnapshot,
      };
      c.erp.invoices.unshift(invoice);
      await c.eventBus.publish({
        eventType: 'InvoiceGenerated.v1',
        sourceModule: 'invoice-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `inv-gen-${invoice.id}`,
        payload: { invoiceId: invoice.id, invoiceNumber: invoice.invoiceNumber, companyId: invoice.companyId, totalAmount },
      });
      ok(res, invoice, undefined, 201);
    }),
  );
  router.get('/payments', guard('payment-management'), requirePermission('payment-management:read'), (_req, res) => {
    ok(res, c.erp.payments);
  });
  router.post('/payments', guard('payment-management'), requirePermission('payment-management:write'), (req, res) => {
    const body = recordPaymentSchema.parse(req.body);
    const inv = c.erp.invoices.find((i) => i.id === body.invoiceId);
    if (!inv) throw AppError.notFound('Invoice', body.invoiceId);
    inv.paidAmount = Math.min(inv.totalAmount, Math.round((inv.paidAmount + body.amount) * 100) / 100);
    inv.status = inv.paidAmount >= inv.totalAmount ? 'PAID' : 'PARTIAL';
    const payment = {
      id: `pay_${crypto.randomUUID().slice(0, 8)}`,
      paymentNumber: `PAY-2026-${893 + c.erp.payments.length}`,
      companyId: body.companyId,
      invoiceId: body.invoiceId,
      amount: body.amount,
      paymentMethod: body.paymentMethod,
      paymentDate: body.paymentDate,
    };
    c.erp.payments.unshift(payment);
    ok(res, { payment, invoice: inv }, undefined, 201);
  });
  router.get('/accounts', guard('accounts-management'), requirePermission('accounts-management:read'), (_req, res) => {
    ok(res, c.erp.ledgerAccounts);
  });
  router.get('/pnl', guard('profit-and-loss'), requirePermission('profit-and-loss:read'), (_req, res) => {
    ok(res, c.erp.computePnL());
  });
  router.get('/reports/dashboard', guard('reports-and-analytics'), requirePermission('reports-and-analytics:read'), (req, res) => {
    ok(res, {
      pnl: c.erp.computePnL(),
      companies: c.erp.companies,
      lowStock: c.erp.inventory.filter((i) => i.currentQuantity < i.minimumQuantity),
      pendingInvoices: c.erp.invoices.filter((i) => i.totalAmount > i.paidAmount),
      notifications: c.erp.notifications,
      activeWorkflowRuns: c.workflowEngine.listInstances(req.actor!.tenantId).length,
    });
  });

  // ---- AI Intelligence Assistant ----
  router.get('/ai/logs', guard('ai-assistant'), requirePermission('ai-assistant:read'), (req, res) => {
    ok(res, c.aiGateway.getLogs(req.actor!.tenantId));
  });
  router.post(
    '/ai/query',
    guard('ai-assistant'),
    requirePermission('ai-assistant:propose'),
    asyncHandler(async (req, res) => {
      const body = aiQueryRequestSchema.parse(req.body);
      const response = await c.aiGateway.runQuery({
        actor: req.actor!,
        mode: body.mode,
        prompt: body.prompt,
        contextCompanyId: body.contextCompanyId,
        dataResolver: async (toolCalls) => {
          if (body.mode === 'WORKFLOW_GENERATOR') {
            const draftWorkflow = {
              code: `AI_WF_${Date.now().toString().slice(-4)}`,
              name: 'AI Draft: Meal Approval → Stock Check → Purchase → Kitchen',
              description: `Generated draft from natural language prompt: "${body.prompt}"`,
              moduleId: 'workflow-management',
              triggerType: 'DOMAIN_EVENT' as const,
              triggerEvent: 'MealCountApproved.v1',
              version: 1,
              status: 'DRAFT' as const,
              inputSchema: {},
              outputSchema: {},
              permissions: ['workflow-management:execute'],
              timeoutMs: 86400000,
              retryPolicy: { maxAttempts: 3, backoffMs: 2000, strategy: 'EXPONENTIAL' as const },
              nodes: [
                { id: 'ai-n1', type: 'START' as const, label: 'Meal Count Approved', position: { x: 40, y: 120 }, config: { timeoutMs: 60000, onError: 'FAIL' as const } },
                { id: 'ai-n2', type: 'ACTION' as const, label: 'Check Stock', position: { x: 260, y: 120 }, config: { actionHandler: 'CHECK_INVENTORY_STOCK' as const, timeoutMs: 60000, onError: 'FAIL' as const } },
                { id: 'ai-n3', type: 'APPROVAL' as const, label: 'Manager PR Approval', position: { x: 500, y: 120 }, config: { assignedRoles: ['PURCHASE_MANAGER'], timeoutMs: 86400000, onError: 'FAIL' as const } },
                { id: 'ai-n4', type: 'ACTION' as const, label: 'Create Production Plan', position: { x: 740, y: 120 }, config: { actionHandler: 'CREATE_PRODUCTION_PLAN' as const, timeoutMs: 60000, onError: 'FAIL' as const } },
                { id: 'ai-n5', type: 'END' as const, label: 'Complete', position: { x: 960, y: 120 }, config: { timeoutMs: 60000, onError: 'FAIL' as const } },
              ],
              edges: [
                { id: 'ae1', source: 'ai-n1', target: 'ai-n2', conditionHandle: 'default' as const },
                { id: 'ae2', source: 'ai-n2', target: 'ai-n3', conditionHandle: 'default' as const },
                { id: 'ae3', source: 'ai-n3', target: 'ai-n4', conditionHandle: 'approved' as const },
                { id: 'ae4', source: 'ai-n4', target: 'ai-n5', conditionHandle: 'default' as const },
              ],
            };
            return {
              answer:
                'Draft workflow generated using validated ERP node types. Review, edit, validate, test, and approve before publishing — AI never publishes directly to production.',
              structuredData: draftWorkflow,
              proposalType: 'WORKFLOW_DRAFT',
              confidencePercent: 91,
              requiresHumanReview: true,
            };
          }

          if (body.mode === 'DOCUMENT_EXTRACTION') {
            return {
              answer: 'Extracted supplier invoice fields. Please verify totals and taxes before approving into Accounts.',
              proposalType: 'INVOICE_EXTRACTION',
              confidencePercent: 93,
              requiresHumanReview: true,
              structuredData: {
                supplierName: 'Kaveri Agro & Fresh Supplies',
                invoiceNumber: 'KAG-2026-884',
                invoiceDate: '2026-12-27',
                items: [
                  { itemName: 'Sona Masoori Rice', quantity: 200, unit: 'kg', unitPrice: 58, taxPercent: 5, lineTotal: 11600 },
                  { itemName: 'Red Onion', quantity: 100, unit: 'kg', unitPrice: 32, taxPercent: 0, lineTotal: 3200 },
                ],
                subtotal: 14800,
                taxAmount: 580,
                totalAmount: 15380,
                requiresHumanReview: true,
              },
            };
          }

          const lowStockCall = await c.aiGateway.invokeTool(req.actor!, 'get_low_stock_inventory', {});
          const profitCall = await c.aiGateway.invokeTool(req.actor!, 'get_company_profitability', {});
          const arCall = await c.aiGateway.invokeTool(req.actor!, 'get_pending_receivables', {});
          toolCalls.push(lowStockCall, profitCall, arCall);

          const lowItems = (Array.isArray(lowStockCall.output) ? lowStockCall.output : []) as Array<{ name: string }>;
          const totalPending = ((Array.isArray(arCall.output) ? arCall.output : []) as Array<{ pending: number }>).reduce(
            (s, x) => s + x.pending,
            0,
          );
          return {
            answer: `Current operational summary: ${lowItems.length} ingredients are below minimum stock (${lowItems.map((i) => i.name).join(', ')}). Total pending receivables: ₹${totalPending.toLocaleString('en-IN')}. Top margin client: ABC Technologies (53.4% gross margin before labor/overhead).`,
            structuredData: { lowStock: lowStockCall.output, profitability: profitCall.output, pendingReceivables: totalPending },
            confidencePercent: 89,
            requiresHumanReview: false,
          };
        },
      });
      ok(res, response);
    }),
  );

  // ---- Notifications, Audit & Event Log ----
  router.get('/notifications', guard('notifications'), requirePermission('notifications:read'), (_req, res) => {
    ok(res, c.erp.notifications);
  });
  router.get('/audit-logs', requirePermission('audit-management:read'), (req, res) => {
    ok(res, c.audit.list(req.actor!.tenantId, { moduleId: req.query.moduleId as string | undefined }));
  });
  router.get('/events', requirePermission('audit-management:read'), (req, res) => {
    ok(res, {
      outbox: c.eventBus.getEventLog(req.actor!.tenantId),
      deadLetters: c.eventBus.getDeadLetters(req.actor!.tenantId),
    });
  });

  // ---- CRM, Onboarding, Attendance, Leave & Payroll ----
  router.use('/', createCrmHrRouter(c));

  // ---- Hybrid Event / Wedding Bookings, Crockery Gate Pass & Agencies ----
  router.use('/', createEventsCateringRouter(c));

  // ---- Individual Mess Contracts, Auto-Billing & Complete Payments ----
  router.use('/', createMessFinanceRouter(c));

  return router;
}
