import crypto from 'node:crypto';
import type { EventBusService } from '../core/event-bus/event-bus.service.js';
import type { RulesEngineService } from '../core/rules-engine/rules-engine.service.js';
import type { ErpStateService } from './erp-state.service.js';

/**
 * Registers idempotent cross-module domain event integrations.
 * Example chain: MealCountApproved -> Recipe demand -> Inventory check -> Shortage PR draft -> Production Plan.
 */
export function registerEventOrchestration(
  eventBus: EventBusService,
  erp: ErpStateService,
  rules: RulesEngineService,
) {
  eventBus.subscribe('MealCountApproved.v1', 'kitchen-production', 'create-plan-and-check-stock', async (event) => {
    const p = event.payload as {
      mealCountId: string;
      companyId: string;
      serviceDate: string;
      mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACKS';
      approvedCount: number;
      menuId?: string;
    };

    const demand = erp.calculateDemandForMenu(p.menuId, p.approvedCount);
    const planId = `pp_${p.mealCountId}`;
    if (!erp.productionPlans.some((x) => x.id === planId)) {
      erp.productionPlans.unshift({
        id: planId,
        companyId: p.companyId,
        mealCountId: p.mealCountId,
        serviceDate: p.serviceDate,
        mealType: p.mealType,
        totalServings: p.approvedCount,
        status: 'PLANNED',
        ingredients: demand,
        createdAt: new Date().toISOString(),
      });
    }

    const shortages = demand.filter((d) => d.shortageQty > 0);
    if (shortages.length > 0) {
      const prKey = `auto-pr-${p.mealCountId}`;
      if (!erp.purchaseRequests.some((r) => r.idempotencyKey === prKey)) {
        const prItems = shortages.map((s) => ({
          inventoryItemId: s.inventoryItemId,
          itemName: s.itemName,
          requestedQty: s.shortageQty,
          unit: s.unit,
          estimatedUnitPrice: s.unitCost,
        }));
        const totalEst = Math.round(prItems.reduce((sum, i) => sum + i.requestedQty * i.estimatedUnitPrice, 0));
        erp.purchaseRequests.unshift({
          id: `pr_${crypto.randomUUID().slice(0, 8)}`,
          requestNumber: `PR-AUTO-${erp.purchaseRequests.length + 1001}`,
          source: 'EVENT_SHORTAGE',
          status: 'DRAFT',
          neededByDate: p.serviceDate,
          totalEstimatedAmount: totalEst,
          idempotencyKey: prKey,
          items: prItems,
          createdAt: new Date().toISOString(),
        });
        erp.addNotification(
          'WARNING',
          `Auto Shortage PR Created (${shortages.length} items)`,
          `Triggered by MealCountApproved for ${p.approvedCount} servings. Review draft PR before ordering.`,
        );
      }
    }
  });

  eventBus.subscribe('FoodWastageRecorded.v1', 'notifications', 'evaluate-wastage-alert', (event) => {
    const evals = rules.evaluate({
      tenantId: event.tenantId,
      triggerEvent: 'FoodWastageRecorded.v1',
      context: event.payload,
    });
    if (evals.some((e) => e.matched)) {
      erp.addNotification(
        'WARNING',
        'Food Wastage Threshold Exceeded',
        `Wastage recorded at ${String(event.payload.wastagePercent)}% (cost ₹${String(event.payload.estimatedCost)}).`,
      );
    }
  });

  eventBus.subscribe('ContractExpired.v1', 'notifications', 'notify-contract-expiry', (event) => {
    erp.addNotification(
      'CRITICAL',
      'Client Contract Expired',
      `Contract ${String(event.payload.contractId)} requires immediate renewal review.`,
    );
  });
}
