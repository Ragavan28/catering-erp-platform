import crypto from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  assignAgencySchema,
  createCateringAgencySchema,
  createEquipmentDispatchSchema,
  createEquipmentItemSchema,
  createEventBookingSchema,
  createSubEventSchema,
  returnEquipmentDispatchSchema,
  updateEventBookingStatusSchema,
} from '@catering-erp/contracts';
import type { AppContainer } from '../container.js';
import { requirePermission } from '../core/auth/auth.js';
import { AppError } from '../core/errors/app-error.js';

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createEventsCateringRouter(c: AppContainer): Router {
  const router = Router();
  const guard = (moduleId: string) => c.moduleRegistry.guardMiddleware(moduleId);
  const ok = (res: Response, data: unknown, meta?: Record<string, unknown>, status = 200) => {
    res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
  };

  // ==========================================================================
  // EVENT & WEDDING BOOKINGS
  // ==========================================================================

  router.get('/event-bookings', guard('event-booking-management'), requirePermission('event-booking-management:read'), (_req, res) => {
    ok(res, {
      bookings: c.eventsCatering.bookings,
      agencies: c.eventsCatering.agencies,
      allocations: c.eventsCatering.allocations,
    });
  });

  router.post(
    '/event-bookings',
    guard('event-booking-management'),
    requirePermission('event-booking-management:write'),
    asyncHandler(async (req, res) => {
      const body = createEventBookingSchema.parse(req.body);
      const booking = c.eventsCatering.createBooking(body);
      c.audit.record({ actor: req.actor, moduleId: 'event-booking-management', entityType: 'EventBooking', entityId: booking.id, action: 'CREATE', afterState: booking });
      await c.eventBus.publish({
        eventType: 'EventBookingCreated.v1',
        sourceModule: 'event-booking-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `evt-create-${booking.id}`,
        payload: { eventBookingId: booking.id, bookingNumber: booking.bookingNumber, title: booking.title },
      });
      ok(res, booking, undefined, 201);
    }),
  );

  router.post(
    '/event-bookings/:id/sub-events',
    guard('event-booking-management'),
    requirePermission('event-booking-management:write'),
    asyncHandler(async (req, res) => {
      const body = createSubEventSchema.parse(req.body);
      const updated = c.eventsCatering.addSubEvent(req.params.id, body);
      if (!updated) throw AppError.notFound('EventBooking', req.params.id);
      await c.eventBus.publish({
        eventType: 'SubEventUpdated.v1',
        sourceModule: 'event-booking-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `subevt-${updated.id}-${Date.now()}`,
        payload: { eventBookingId: updated.id, subEventCount: updated.subEvents.length },
      });
      ok(res, updated, undefined, 201);
    }),
  );

  router.patch(
    '/event-bookings/:id/status',
    guard('event-booking-management'),
    requirePermission('event-booking-management:write'),
    asyncHandler(async (req, res) => {
      const body = updateEventBookingStatusSchema.parse(req.body);
      const booking = c.eventsCatering.bookings.find((b) => b.id === req.params.id);
      if (!booking) throw AppError.notFound('EventBooking', req.params.id);
      booking.status = body.status;
      if (body.advanceReceived !== undefined) booking.advanceReceived = body.advanceReceived;
      if (body.status === 'CONFIRMED') {
        const totalGuests = booking.subEvents.reduce((s, se) => s + se.vegGuests + se.nonVegGuests, 0);
        await c.eventBus.publish({
          eventType: 'EventBookingConfirmed.v1',
          sourceModule: 'event-booking-management',
          tenantId: req.actor!.tenantId,
          idempotencyKey: `evt-conf-${booking.id}`,
          payload: {
            eventBookingId: booking.id,
            bookingNumber: booking.bookingNumber,
            title: booking.title,
            totalAmount: booking.totalAmount,
            totalGuests,
          },
        });
      }
      ok(res, booking);
    }),
  );

  router.get('/event-bookings/:id/raw-materials', guard('event-booking-management'), requirePermission('event-booking-management:read'), (req, res) => {
    const result = c.eventsCatering.calculateCombinedRawMaterials(req.params.id);
    if (!result) throw AppError.notFound('EventBooking', req.params.id);
    ok(res, result);
  });

  router.get('/event-bookings/:id/pnl', guard('event-booking-management'), requirePermission('event-booking-management:read'), (req, res) => {
    const pnl = c.eventsCatering.computeEventPnL(req.params.id);
    if (!pnl) throw AppError.notFound('EventBooking', req.params.id);
    ok(res, pnl);
  });

  router.post(
    '/event-bookings/:id/shortage-pr',
    guard('event-booking-management'),
    requirePermission('purchase-management:write'),
    (req, res) => {
      const sheet = c.eventsCatering.calculateCombinedRawMaterials(req.params.id);
      if (!sheet) throw AppError.notFound('EventBooking', req.params.id);
      const shortages = sheet.lines.filter((l) => l.shortageQty > 0);
      if (shortages.length === 0) {
        ok(res, { created: false, message: 'All ingredients are in stock!' });
        return;
      }
      const items = shortages.map((s) => ({
        inventoryItemId: s.inventoryItemId,
        itemName: s.itemName,
        requestedQty: s.shortageQty,
        unit: s.unit,
        estimatedUnitPrice: s.unitCost,
      }));
      const pr = {
        id: `pr_${crypto.randomUUID().slice(0, 8)}`,
        requestNumber: `PR-EVT-${c.erp.purchaseRequests.length + 1002}`,
        source: 'EVENT_SHORTAGE' as const,
        status: 'DRAFT' as const,
        neededByDate: new Date().toISOString().slice(0, 10),
        totalEstimatedAmount: Math.round(items.reduce((s, i) => s + i.requestedQty * i.estimatedUnitPrice, 0)),
        items,
        createdAt: new Date().toISOString(),
      };
      c.erp.purchaseRequests.unshift(pr);
      ok(res, { created: true, purchaseRequest: pr }, undefined, 201);
    },
  );

  // ==========================================================================
  // EXTERNAL CATERING AGENCIES
  // ==========================================================================

  router.get('/agencies', guard('event-booking-management'), requirePermission('event-booking-management:read'), (_req, res) => {
    ok(res, c.eventsCatering.agencies);
  });

  router.post('/agencies', guard('event-booking-management'), requirePermission('event-booking-management:write'), (req, res) => {
    const body = createCateringAgencySchema.parse(req.body);
    const agency = {
      id: `ag_${crypto.randomUUID().slice(0, 8)}`,
      code: `AG-${String(c.eventsCatering.agencies.length + 1).padStart(2, '0')}`,
      ...body,
    };
    c.eventsCatering.agencies.unshift(agency);
    ok(res, agency, undefined, 201);
  });

  router.post(
    '/event-bookings/:id/agencies',
    guard('event-booking-management'),
    requirePermission('event-booking-management:write'),
    asyncHandler(async (req, res) => {
      const body = assignAgencySchema.parse({ ...req.body, eventBookingId: req.params.id });
      const agency = c.eventsCatering.agencies.find((a) => a.id === body.agencyId);
      if (!agency) throw AppError.notFound('CateringAgency', body.agencyId);
      const totalCost = Math.round(body.headcountOrPlates * body.agreedRate * 100) / 100;
      const alloc = {
        id: `al_${crypto.randomUUID().slice(0, 8)}`,
        eventBookingId: req.params.id,
        subEventId: body.subEventId,
        agencyId: agency.id,
        agencyName: agency.name,
        headcountOrPlates: body.headcountOrPlates,
        agreedRate: body.agreedRate,
        totalCost,
        roleDescription: body.roleDescription,
        status: 'ASSIGNED' as const,
      };
      c.eventsCatering.allocations.unshift(alloc);
      await c.eventBus.publish({
        eventType: 'EventAgencyAssigned.v1',
        sourceModule: 'event-booking-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `ag-assign-${alloc.id}`,
        payload: { eventBookingId: req.params.id, agencyId: agency.id, totalCost },
      });
      ok(res, alloc, undefined, 201);
    }),
  );

  // ==========================================================================
  // CROCKERY, VESSELS & EQUIPMENT GATE PASS
  // ==========================================================================

  router.get('/equipment', guard('equipment-management'), requirePermission('equipment-management:read'), (_req, res) => {
    ok(res, {
      items: c.eventsCatering.equipment,
      dispatches: c.eventsCatering.dispatches,
    });
  });

  router.post('/equipment', guard('equipment-management'), requirePermission('equipment-management:write'), (req, res) => {
    const body = createEquipmentItemSchema.parse(req.body);
    const item = {
      id: `eq_${crypto.randomUUID().slice(0, 8)}`,
      ...body,
      availableQuantity: body.totalQuantity,
    };
    c.eventsCatering.equipment.unshift(item);
    ok(res, item, undefined, 201);
  });

  router.post(
    '/equipment/dispatches',
    guard('equipment-management'),
    requirePermission('equipment-management:write'),
    asyncHandler(async (req, res) => {
      const body = createEquipmentDispatchSchema.parse(req.body);
      const dispatch = c.eventsCatering.dispatchEquipment(body);
      c.audit.record({ actor: req.actor, moduleId: 'equipment-management', entityType: 'EquipmentDispatch', entityId: dispatch.id, action: 'CREATE', afterState: dispatch });
      await c.eventBus.publish({
        eventType: 'EquipmentDispatched.v1',
        sourceModule: 'equipment-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `eq-dsp-${dispatch.id}`,
        payload: { dispatchId: dispatch.id, challanNumber: dispatch.challanNumber, eventBookingId: dispatch.eventBookingId },
      });
      ok(res, dispatch, undefined, 201);
    }),
  );

  router.post(
    '/equipment/dispatches/:id/return',
    guard('equipment-management'),
    requirePermission('equipment-management:write'),
    asyncHandler(async (req, res) => {
      const body = returnEquipmentDispatchSchema.parse(req.body);
      const updated = c.eventsCatering.processEquipmentReturn(req.params.id, body);
      if (!updated) throw AppError.notFound('EquipmentDispatch', req.params.id);
      c.audit.record({ actor: req.actor, moduleId: 'equipment-management', entityType: 'EquipmentDispatch', entityId: updated.id, action: 'UPDATE', afterState: { status: updated.status, breakageCharge: updated.breakageCharge } });
      await c.eventBus.publish({
        eventType: 'EquipmentReturned.v1',
        sourceModule: 'equipment-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `eq-ret-${updated.id}-${Date.now()}`,
        payload: {
          dispatchId: updated.id,
          challanNumber: updated.challanNumber,
          eventBookingId: updated.eventBookingId,
          breakageCharge: updated.breakageCharge,
        },
      });
      ok(res, updated);
    }),
  );

  return router;
}
