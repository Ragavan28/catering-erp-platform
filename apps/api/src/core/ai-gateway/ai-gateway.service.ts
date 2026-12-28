import crypto from 'node:crypto';
import type {
  AIExecutionResponse,
  AIProposalType,
  AIProviderType,
  AIToolInvocation,
  RequestActor,
} from '@catering-erp/contracts';
import { hasPermission } from '../auth/auth.js';
import { env } from '../config/env.js';
import type { AuditService } from '../audit/audit.service.js';
import { AppError } from '../errors/app-error.js';

export interface AIProviderPort {
  readonly providerType: AIProviderType;
  readonly modelName: string;
  complete(params: { systemPrompt: string; userPrompt: string; mode: string }): Promise<{ text: string; structured?: unknown }>;
}

export interface AIAuthorizedTool {
  name: string;
  description: string;
  requiredPermission: string;
  execute: (actor: RequestActor, input: Record<string, unknown>) => Promise<unknown> | unknown;
}

export interface AIExecutionLogEntry extends AIExecutionResponse {
  tenantId: string;
  userId: string;
  promptPreview: string;
  promptHash: string;
  proposalStatus: 'DRAFT' | 'APPROVED' | 'REJECTED';
}

/**
 * Provider-Independent AI Intelligence Gateway.
 * Business modules never import OpenAI/Gemini/Anthropic SDKs directly.
 * All AI actions pass through RBAC tool checks, emit drafts/proposals, and log every invocation.
 */
export class AIGatewayService {
  private readonly tools = new Map<string, AIAuthorizedTool>();
  private readonly logs: AIExecutionLogEntry[] = [];
  private provider: AIProviderPort;

  constructor(private readonly audit: AuditService) {
    this.provider = this.createDefaultProvider();
  }

  private createDefaultProvider(): AIProviderPort {
    const map: Record<string, AIProviderType> = {
      mock: 'MOCK',
      openai: 'OPENAI',
      gemini: 'GEMINI',
      anthropic: 'ANTHROPIC',
    };
    const providerType = map[env.AI_PROVIDER] ?? 'MOCK';
    return {
      providerType,
      modelName: env.AI_MODEL,
      async complete({ userPrompt, mode }) {
        return {
          text: `[${providerType}:${env.AI_MODEL}] Processed ${mode} request for: "${userPrompt.slice(0, 100)}"`,
        };
      },
    };
  }

  setProvider(provider: AIProviderPort) {
    this.provider = provider;
  }

  registerTool(tool: AIAuthorizedTool) {
    this.tools.set(tool.name, tool);
  }

  async invokeTool(actor: RequestActor, toolName: string, input: Record<string, unknown>): Promise<AIToolInvocation> {
    const tool = this.tools.get(toolName);
    if (!tool) throw AppError.notFound('AITool', toolName);
    const authorized = hasPermission(actor, tool.requiredPermission);
    if (!authorized) {
      return {
        toolName,
        input,
        authorized: false,
        permissionChecked: tool.requiredPermission,
        output: { error: `Permission denied: ${tool.requiredPermission}` },
      };
    }
    const output = await tool.execute(actor, input);
    return {
      toolName,
      input,
      authorized: true,
      permissionChecked: tool.requiredPermission,
      output,
    };
  }

  async runQuery(params: {
    actor: RequestActor;
    mode:
      | 'BUSINESS_ASSISTANT'
      | 'MEAL_FORECAST'
      | 'PURCHASE_ASSISTANT'
      | 'DOCUMENT_EXTRACTION'
      | 'WORKFLOW_GENERATOR'
      | 'CONFIG_ASSISTANT'
      | 'IMAGE_ASSISTANT';
    prompt: string;
    contextCompanyId?: string;
    dataResolver: (toolCalls: AIToolInvocation[]) => Promise<{
      answer: string;
      structuredData?: unknown;
      proposalType?: AIProposalType;
      confidencePercent?: number;
      requiresHumanReview?: boolean;
    }>;
  }): Promise<AIExecutionResponse> {
    const toolCalls: AIToolInvocation[] = [];
    const resolved = await params.dataResolver(toolCalls);
    await this.provider.complete({
      systemPrompt: 'Catering ERP governed AI assistant',
      userPrompt: params.prompt,
      mode: params.mode,
    });

    const executionId = `ai_${crypto.randomUUID().slice(0, 10)}`;
    const proposalId = resolved.proposalType ? `prop_${crypto.randomUUID().slice(0, 8)}` : undefined;
    const response: AIExecutionLogEntry = {
      executionId,
      tenantId: params.actor.tenantId,
      userId: params.actor.userId,
      provider: this.provider.providerType,
      model: this.provider.modelName,
      mode: params.mode,
      promptPreview: params.prompt.slice(0, 160),
      promptHash: crypto.createHash('sha256').update(params.prompt).digest('hex').slice(0, 16),
      answer: resolved.answer,
      structuredData: resolved.structuredData,
      proposalId,
      proposalType: resolved.proposalType,
      proposalStatus: 'DRAFT',
      toolCalls,
      requiresHumanReview: resolved.requiresHumanReview ?? env.AI_REQUIRE_HUMAN_APPROVAL === 'true',
      confidencePercent: resolved.confidencePercent,
      createdAt: new Date().toISOString(),
    };

    this.logs.unshift(response);
    this.audit.record({
      actor: params.actor,
      moduleId: 'ai-assistant',
      entityType: 'AIExecutionLog',
      entityId: executionId,
      action: 'AI_PROPOSE',
      afterState: {
        mode: params.mode,
        proposalType: resolved.proposalType,
        requiresHumanReview: response.requiresHumanReview,
        toolCount: toolCalls.length,
      },
    });
    return response;
  }

  getLogs(tenantId: string) {
    return this.logs.filter((l) => l.tenantId === tenantId);
  }
}
