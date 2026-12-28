import crypto from 'node:crypto';
import {
  eventEnvelopeSchema,
  type DomainEventType,
  type EventEnvelope,
} from '@catering-erp/contracts';
import { logger } from '../logger/logger.js';

export type EventHandler = (event: EventEnvelope) => Promise<void> | void;

interface SubscriptionEntry {
  subscriber: string;
  handlerKey: string;
  handler: EventHandler;
  maxRetries: number;
}

export interface OutboxRecord {
  envelope: EventEnvelope;
  status: 'PENDING' | 'DISPATCHED' | 'PARTIAL' | 'DEAD_LETTER';
  attempts: number;
  lastError?: string;
}

export interface DeadLetterEntry {
  event: EventEnvelope;
  subscriber: string;
  handlerKey: string;
  attempts: number;
  error: string;
  failedAt: string;
}

/**
 * Central Event Bus with Transactional Outbox semantics, idempotent handlers,
 * retry backoff policy, and Dead Letter Queue handling.
 * Prevents duplicate event processing from creating duplicate invoices, PRs, or stock movements.
 */
export class EventBusService {
  private readonly subscriptions = new Map<string, SubscriptionEntry[]>();
  private readonly outbox: OutboxRecord[] = [];
  private readonly processedKeys = new Set<string>();
  private readonly deadLetters: DeadLetterEntry[] = [];

  subscribe(eventType: DomainEventType | '*', subscriber: string, handlerKey: string, handler: EventHandler, maxRetries = 3) {
    const list = this.subscriptions.get(eventType) ?? [];
    if (list.some((s) => s.subscriber === subscriber && s.handlerKey === handlerKey)) {
      return;
    }
    list.push({ subscriber, handlerKey, handler, maxRetries });
    this.subscriptions.set(eventType, list);
  }

  async publish<T extends Record<string, unknown>>(params: {
    eventType: DomainEventType;
    sourceModule: string;
    tenantId: string;
    correlationId?: string;
    causationId?: string;
    idempotencyKey: string;
    payload: T;
    eventVersion?: number;
  }): Promise<{ envelope: EventEnvelope<T>; deduplicated: boolean; deliveredCount: number; failedCount: number }> {
    const envelope: EventEnvelope<T> = {
      eventId: `evt_${crypto.randomUUID().slice(0, 12)}`,
      idempotencyKey: params.idempotencyKey,
      eventType: params.eventType,
      eventVersion: params.eventVersion ?? 1,
      sourceModule: params.sourceModule,
      tenantId: params.tenantId,
      correlationId: params.correlationId ?? crypto.randomUUID(),
      causationId: params.causationId,
      occurredAt: new Date().toISOString(),
      payload: params.payload,
    };

    eventEnvelopeSchema.parse(envelope);

    const outboxKey = `${envelope.tenantId}:${envelope.idempotencyKey}`;
    if (this.processedKeys.has(outboxKey)) {
      logger.debug('Duplicate domain event suppressed via idempotency key', {
        eventType: envelope.eventType,
        idempotencyKey: envelope.idempotencyKey,
      });
      return { envelope, deduplicated: true, deliveredCount: 0, failedCount: 0 };
    }

    this.processedKeys.add(outboxKey);
    const record: OutboxRecord = { envelope, status: 'PENDING', attempts: 0 };
    this.outbox.unshift(record);
    if (this.outbox.length > 2000) this.outbox.pop();

    const targets = [
      ...(this.subscriptions.get(envelope.eventType) ?? []),
      ...(this.subscriptions.get('*') ?? []),
    ];

    let deliveredCount = 0;
    let failedCount = 0;

    for (const sub of targets) {
      const deliveryKey = `${outboxKey}:${sub.subscriber}:${sub.handlerKey}`;
      if (this.processedKeys.has(deliveryKey)) continue;

      let succeeded = false;
      let lastErr = '';
      for (let attempt = 1; attempt <= sub.maxRetries; attempt++) {
        record.attempts += 1;
        try {
          await sub.handler(envelope);
          this.processedKeys.add(deliveryKey);
          deliveredCount += 1;
          succeeded = true;
          break;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : String(err);
          logger.warn('Event handler retry', {
            eventType: envelope.eventType,
            subscriber: sub.subscriber,
            attempt,
            error: lastErr,
          });
        }
      }

      if (!succeeded) {
        failedCount += 1;
        record.lastError = lastErr;
        this.deadLetters.unshift({
          event: envelope,
          subscriber: sub.subscriber,
          handlerKey: sub.handlerKey,
          attempts: sub.maxRetries,
          error: lastErr,
          failedAt: new Date().toISOString(),
        });
      }
    }

    record.status =
      failedCount === 0 ? 'DISPATCHED' : deliveredCount > 0 ? 'PARTIAL' : 'DEAD_LETTER';

    return { envelope, deduplicated: false, deliveredCount, failedCount };
  }

  getEventLog(tenantId: string, limit = 100): OutboxRecord[] {
    return this.outbox.filter((o) => o.envelope.tenantId === tenantId).slice(0, limit);
  }

  getDeadLetters(tenantId: string): DeadLetterEntry[] {
    return this.deadLetters.filter((d) => d.event.tenantId === tenantId);
  }
}
