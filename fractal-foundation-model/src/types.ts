/**
 * Core type definitions for Fractal Foundation Model
 */

export enum Domain {
  Math = 'math',
  Code = 'code',
  Spatial = 'spatial',
  Action = 'action',
  Image = 'image',
  Video = 'video',
  Routing = 'routing'
}

export interface EnterpriseContext {
  /** Unique request identifier for audit trails */
  requestId: string;

  /** User identity for RBAC */
  userId?: string;

  /** Organization/tenant identifier */
  organizationId?: string;

  /** Compliance requirements (HIPAA, SOC2, etc.) */
  complianceMode?: ComplianceMode[];

  /** Geographic data residency requirements */
  dataResidency?: string;

  /** Session context for multi-turn interactions */
  sessionId?: string;

  /** Previous routing decisions in session */
  routingHistory?: RoutingDecision[];

  /** Domain-specific metadata */
  domainMetadata?: Record<string, unknown>;
}

export enum ComplianceMode {
  HIPAA = 'hipaa',
  SOC2 = 'soc2',
  ISO27001 = 'iso27001',
  GDPR = 'gdpr'
}

export interface RoutingDecision {
  timestamp: Date;
  domain: Domain;
  input: string;
  confidence: number;
  executionTimeMs: number;
  transferLearningApplied: boolean;
}

export interface OrchestratedResult {
  /** Final output from the pipeline */
  output: string;

  /** Domains involved in execution */
  domainsUsed: Domain[];

  /** Execution pipeline steps */
  pipeline: PipelineStep[];

  /** Total execution time */
  executionTimeMs: number;

  /** Cost estimate (if applicable) */
  estimatedCost?: number;

  /** Cross-domain transfer applied */
  transferLearning: TransferLearningMetrics;

  /** Audit trail */
  audit: AuditTrail;
}

export interface PipelineStep {
  domain: Domain;
  input: string;
  output: string;
  model?: string;
  executionTimeMs: number;
  confidence: number;
}

export interface TransferLearningMetrics {
  /** Cross-domain correlation applied */
  lambdaApplied: number;

  /** Source domain that influenced routing */
  sourceDomain?: Domain;

  /** Target domain benefiting from transfer */
  targetDomain?: Domain;

  /** Performance improvement from transfer */
  improvementPercent?: number;
}

export interface AuditTrail {
  requestId: string;
  timestamp: Date;
  userId?: string;
  organizationId?: string;
  complianceModes: ComplianceMode[];
  routingRationale: string;
  pipelineDecisions: string[];
}

export interface DomainKnowledge {
  domain: Domain;
  expertiseLevel: 'basic' | 'intermediate' | 'expert';
  facts: string[];
  rules: string[];
  examples: Array<{ input: string; output: string }>;
}

export interface Pipeline {
  steps: PipelineStep[];
  currentStepIndex: number;
  context: EnterpriseContext;
}

export interface WorkerHealth {
  workerId: string;
  domain: Domain;
  status: 'healthy' | 'degraded' | 'unhealthy';
  lastHeartbeat: Date;
  requestCount: number;
  errorRate: number;
  averageLatencyMs: number;
}

export interface LambdaMeasurement {
  sourceDomain: Domain;
  targetDomain: Domain;
  correlation: number;
  sampleSize: number;
  lastUpdated: Date;
}

export interface RoutingRequest {
  input: string;
  context: EnterpriseContext;
  preferredDomain?: Domain;
  maxPipelineSteps?: number;
  timeoutMs?: number;
}
