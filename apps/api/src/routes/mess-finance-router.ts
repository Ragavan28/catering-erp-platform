import crypto from 'node:crypto';
import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  businessProfileSchema,
  createMessSchema,
  generateMessBillSchema,
  paymentClearanceStatusSchema,
  recordClientPaymentSchema,
  recordVendorPaymentSchema,
  renewMessContractSchema,
} from '@catering-erp/contracts';
import type { AppContainer } from '../container.js';
import { requirePermission } from '../core/auth/auth.js';
import { AppError } from '../core/errors/app-error.js';

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void> | void) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createMessFinanceRouter(c: AppContainer): Router {
  const router = Router();
  const guard = (moduleId: string) => c.moduleRegistry.guardMiddleware(moduleId);
  const ok = (res: Response, data: unknown, meta?: Record<string, unknown>, status = 200) => {
    res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
  };

  // ---- Individual Mess Sites & Contracts ----
  router.get('/messes', guard('client-contract-management'), requirePermission('client-contract-management:read'), (_req, res) => {
    ok(res, c.messFinance.messes);
  });

  router.get('/messes/:id', guard('client-contract-management'), requirePermission('client-contract-management:read'), (req, res) => {
    const mess = c.messFinance.messes.find((m) => m.id === req.params.id);
    if (!mess) throw AppError.notFound('Mess', req.params.id);
    ok(res, mess);
  });

  router.post(
    '/messes',
    guard('client-contract-management'),
    requirePermission('client-contract-management:write'),
    asyncHandler(async (req, res) => {
      const body = createMessSchema.parse(req.body);
      const mess = c.messFinance.addMess(body);
      c.audit.record({ actor: req.actor, moduleId: 'client-contract-management', entityType: 'MessContract', entityId: mess.id, action: 'CREATE', afterState: mess });
      await c.eventBus.publish({
        eventType: 'ContractActivated.v1',
        sourceModule: 'client-contract-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `mess-act-${mess.id}`,
        payload: { messId: mess.id, contractNumber: mess.contractNumber, messName: mess.messName },
      });
      ok(res, mess, undefined, 201);
    }),
  );

  router.post(
    '/messes/:id/renew',
    guard('client-contract-management'),
    requirePermission('client-contract-management:write'),
    asyncHandler(async (req, res) => {
      const body = renewMessContractSchema.parse(req.body);
      const renewed = c.messFinance.renewMessContract(req.params.id, body);
      if (!renewed) throw AppError.notFound('Mess', req.params.id);
      c.audit.record({ actor: req.actor, moduleId: 'client-contract-management', entityType: 'MessContract', entityId: renewed.id, action: 'UPDATE', afterState: { endDate: renewed.endDate } });
      await c.eventBus.publish({
        eventType: 'ContractRenewed.v1',
        sourceModule: 'client-contract-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `mess-ren-${renewed.id}-${renewed.endDate}`,
        payload: { messId: renewed.id, newEndDate: renewed.endDate },
      });
      ok(res, renewed);
    }),
  );

  router.post('/messes/:id/generate-bill', guard('billing-management'), requirePermission('billing-management:write'), (req, res) => {
    const body = generateMessBillSchema.parse(req.body);
    const preview = c.messFinance.previewMessBill(req.params.id, body.billingMonth, body.discountAmount);
    if (!preview) throw AppError.notFound('Mess', req.params.id);
    const mess = c.messFinance.messes.find((m) => m.id === req.params.id)!;
    const invoice = {
      id: `invce_${crypto.randomUUID().slice(0, 8)}`,
      invoiceNumber: `INV-MESS-${420 + c.erp.invoices.length}`,
      companyId: mess.companyId,
      billingPeriodStart: `${body.billingMonth}-01`,
      billingPeriodEnd: `${body.billingMonth}-28`,
      dueDate: body.dueDate ?? new Date(Date.now() + mess.paymentTermsDays * 86400000).toISOString().slice(0, 10),
      subtotal: preview.subtotal,
      taxPercent: preview.taxPercent,
      taxAmount: preview.taxAmount,
      totalAmount: preview.totalAmount,
      paidAmount: 0,
      status: preview.totalAmount > 250000 ? ('PENDING_APPROVAL' as const) : ('ISSUED' as const),
      requiresApproval: preview.totalAmount > 250000,
    };
    c.erp.invoices.unshift(invoice);
    ok(res, { invoice, preview }, undefined, 201);
  });

  // ---- Enhanced Client & Vendor Payments ----
  router.get('/payments/history', guard('payment-management'), requirePermission('payment-management:read'), (_req, res) => {
    ok(res, c.messFinance.paymentHistory);
  });

  router.post(
    '/payments/collect',
    guard('payment-management'),
    requirePermission('payment-management:write'),
    asyncHandler(async (req, res) => {
      const body = recordClientPaymentSchema.parse(req.body);
      const resData = c.messFinance.recordClientPayment(body);
      if (!resData) throw AppError.notFound('Invoice', body.invoiceId);
      c.audit.record({ actor: req.actor, moduleId: 'payment-management', entityType: 'Payment', entityId: resData.payment.id, action: 'CREATE', afterState: resData.payment });
      await c.eventBus.publish({
        eventType: 'PaymentReceived.v1',
        sourceModule: 'payment-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `pay-rec-${resData.payment.id}`,
        payload: { paymentId: resData.payment.id, companyId: body.companyId, amount: body.amount, paymentMethod: body.paymentMethod },
      });
      ok(res, resData, undefined, 201);
    }),
  );

  router.patch('/payments/:id/status', guard('payment-management'), requirePermission('payment-management:write'), (req, res) => {
    const nextStatus = paymentClearanceStatusSchema.parse(req.body?.status);
    const updated = c.messFinance.updatePaymentStatus(req.params.id, nextStatus);
    if (!updated) throw AppError.notFound('Payment', req.params.id);
    ok(res, updated);
  });

  router.get('/vendor-payments', guard('payment-management'), requirePermission('payment-management:read'), (_req, res) => {
    ok(res, c.messFinance.vendorPayments);
  });

  router.post(
    '/vendor-payments',
    guard('payment-management'),
    requirePermission('payment-management:write'),
    asyncHandler(async (req, res) => {
      const body = recordVendorPaymentSchema.parse(req.body);
      const payout = c.messFinance.recordVendorPayment(body);
      await c.eventBus.publish({
        eventType: 'VendorPaymentRecorded.v1',
        sourceModule: 'payment-management',
        tenantId: req.actor!.tenantId,
        idempotencyKey: `vpay-${payout.id}`,
        payload: { payoutId: payout.id, vendorName: payout.vendorName, amount: payout.amount },
      });
      ok(res, payout, undefined, 201);
    }),
  );

  // ---- Business Profile ----
  router.get('/business-profile', (_req, res) => {
    ok(res, c.messFinance.businessProfile);
  });

  router.put('/business-profile', requirePermission('system-configuration:write'), (req, res) => {
    const body = businessProfileSchema.parse(req.body);
    c.messFinance.businessProfile = body;
    ok(res, body);
  });

  return router;
}
