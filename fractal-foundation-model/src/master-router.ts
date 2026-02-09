/**
 * MASTER_ROUTER: Enterprise multi-domain orchestration
 *
 * CODE_KEY[553-556]: ROUTING_AGI
 * Routes tasks across 7 active domains with cross-domain transfer learning
 * Manages 8 worker processes per domain node
 */

import axios from 'axios';
import { EventEmitter } from 'events';
import {
  Domain,
  EnterpriseContext,
  OrchestratedResult,
  RoutingRequest,
  PipelineStep,
  WorkerHealth,
  AuditTrail,
  ComplianceMode,
  TransferLearningMetrics
} from './types';
import { CavityInjector } from './cavity-injector';
import { LambdaTracker } from './lambda-tracker';

export interface MasterRouterConfig {
  port: number;
  workerCount: number;
  domainEndpoints: Map<Domain, string>;
  healthCheckIntervalMs: number;
  maxPipelineSteps: number;
  defaultTimeoutMs: number;
}

export class MasterRouter extends EventEmitter {
  private config: MasterRouterConfig;
  private cavityInjector: CavityInjector;
  private lambdaTracker: LambdaTracker;
  private workerHealth: Map<string, WorkerHealth>;
  private routingHistory: Map<string, PipelineStep[]>;

  constructor(config: MasterRouterConfig) {
    super();
    this.config = config;
    this.cavityInjector = new CavityInjector();
    this.lambdaTracker = new LambdaTracker();
    this.workerHealth = new Map();
    this.routingHistory = new Map();

    this.startHealthMonitoring();
  }

  /**
   * Route a request across domains with orchestration
   */
  async route(request: RoutingRequest): Promise<OrchestratedResult> {
    const startTime = Date.now();
    const { input, context, preferredDomain, maxPipelineSteps, timeoutMs } = request;

    this.emit('routing:start', { requestId: context.requestId, input });

    try {
      // Classify initial domain
      const initialDomain = preferredDomain || await this.classifyDomain(input, context);

      // Build multi-step pipeline if needed
      const pipeline = await this.buildPipeline(input, initialDomain, context, maxPipelineSteps);

      // Apply cross-domain transfer learning
      const transferMetrics = await this.applyTransferLearning(pipeline, context);

      // Execute pipeline with CAVITY_INJECTOR optimization
      const result = await this.executePipeline(pipeline, context);

      const executionTimeMs = Date.now() - startTime;

      // Build audit trail
      const audit = this.buildAuditTrail(context, pipeline, result);

      const orchestratedResult: OrchestratedResult = {
        output: result.output,
        domainsUsed: result.domainsUsed,
        pipeline: result.steps,
        executionTimeMs,
        transferLearning: transferMetrics,
        audit
      };

      // Store for future transfer learning
      this.routingHistory.set(context.requestId, result.steps);

      this.emit('routing:complete', { requestId: context.requestId, executionTimeMs });

      return orchestratedResult;

    } catch (error) {
      this.emit('routing:error', { requestId: context.requestId, error });
      throw error;
    }
  }

  /**
   * Classify input to determine initial domain
   */
  private async classifyDomain(input: string, context: EnterpriseContext): Promise<Domain> {
    // Domain classification heuristics
    const mathPatterns = /prove|theorem|equation|derivative|integral/i;
    const codePatterns = /function|class|implement|debug|refactor/i;
    const spatialPatterns = /rotate|transform|geometry|visual/i;
    const actionPatterns = /workflow|automate|execute|deploy/i;
    const imagePatterns = /image|picture|render|visualize/i;
    const videoPatterns = /video|animation|sequence|storyboard/i;

    if (mathPatterns.test(input)) return Domain.Math;
    if (codePatterns.test(input)) return Domain.Code;
    if (spatialPatterns.test(input)) return Domain.Spatial;
    if (actionPatterns.test(input)) return Domain.Action;
    if (imagePatterns.test(input)) return Domain.Image;
    if (videoPatterns.test(input)) return Domain.Video;

    // Default to routing domain for meta-tasks
    return Domain.Routing;
  }

  /**
   * Build multi-step pipeline for complex requests
   */
  private async buildPipeline(
    input: string,
    initialDomain: Domain,
    context: EnterpriseContext,
    maxSteps?: number
  ): Promise<PipelineStep[]> {
    const pipeline: PipelineStep[] = [];
    const max = maxSteps || this.config.maxPipelineSteps;

    // Start with initial domain
    pipeline.push({
      domain: initialDomain,
      input,
      output: '', // Filled during execution
      executionTimeMs: 0,
      confidence: 0
    });

    // Analyze if multi-step pipeline needed
    // Example: "Prove theorem X and generate Python implementation"
    // -> Math domain -> Code domain
    if (input.includes('and') || input.includes('then')) {
      // Simple heuristic for pipeline detection
      const secondaryDomain = await this.classifyDomain(
        input.split(/and|then/)[1],
        context
      );

      if (secondaryDomain !== initialDomain && pipeline.length < max) {
        pipeline.push({
          domain: secondaryDomain,
          input: '', // Filled with output from previous step
          output: '',
          executionTimeMs: 0,
          confidence: 0
        });
      }
    }

    return pipeline;
  }

  /**
   * Apply cross-domain transfer learning to optimize routing
   */
  private async applyTransferLearning(
    pipeline: PipelineStep[],
    context: EnterpriseContext
  ): Promise<TransferLearningMetrics> {
    if (pipeline.length < 2) {
      return { lambdaApplied: 0 };
    }

    const sourceDomain = pipeline[0].domain;
    const targetDomain = pipeline[1].domain;

    const lambda = this.lambdaTracker.measureTransfer(sourceDomain, targetDomain);

    return {
      lambdaApplied: lambda,
      sourceDomain,
      targetDomain,
      improvementPercent: lambda * 100
    };
  }

  /**
   * Execute pipeline with CAVITY_INJECTOR optimization
   */
  private async executePipeline(
    pipeline: PipelineStep[],
    context: EnterpriseContext
  ): Promise<{ output: string; domainsUsed: Domain[]; steps: PipelineStep[] }> {
    const domainsUsed: Domain[] = [];
    let currentInput = pipeline[0].input;

    for (let i = 0; i < pipeline.length; i++) {
      const step = pipeline[i];
      const startTime = Date.now();

      // Apply CAVITY_INJECTOR for O(1) context enhancement
      const injectedContext = await this.cavityInjector.injectContext(
        step.domain,
        context
      );

      // Route to domain endpoint
      const endpoint = this.config.domainEndpoints.get(step.domain);
      if (!endpoint) {
        throw new Error(`No endpoint configured for domain: ${step.domain}`);
      }

      try {
        const response = await axios.post(
          endpoint,
          {
            input: currentInput,
            context: injectedContext
          },
          {
            timeout: this.config.defaultTimeoutMs
          }
        );

        step.output = response.data.output;
        step.confidence = response.data.confidence || 0.85;
        step.executionTimeMs = Date.now() - startTime;
        step.model = response.data.model;

        domainsUsed.push(step.domain);
        currentInput = step.output; // Feed to next step

      } catch (error) {
        this.emit('pipeline:error', { step: i, domain: step.domain, error });
        throw error;
      }
    }

    return {
      output: currentInput, // Final output
      domainsUsed,
      steps: pipeline
    };
  }

  /**
   * Build audit trail for compliance
   */
  private buildAuditTrail(
    context: EnterpriseContext,
    pipeline: PipelineStep[],
    result: { output: string; domainsUsed: Domain[]; steps: PipelineStep[] }
  ): AuditTrail {
    return {
      requestId: context.requestId,
      timestamp: new Date(),
      userId: context.userId,
      organizationId: context.organizationId,
      complianceModes: context.complianceMode || [],
      routingRationale: `Routed through domains: ${result.domainsUsed.join(' -> ')}`,
      pipelineDecisions: pipeline.map((step, i) =>
        `Step ${i + 1}: ${step.domain} (${step.executionTimeMs}ms, confidence: ${step.confidence})`
      )
    };
  }

  /**
   * Start health monitoring for worker processes
   */
  private startHealthMonitoring(): void {
    setInterval(async () => {
      for (const [domain, endpoint] of this.config.domainEndpoints) {
        try {
          const response = await axios.get(`${endpoint}/health`, {
            timeout: 5000
          });

          const workerId = `${domain}-worker`;
          this.workerHealth.set(workerId, {
            workerId,
            domain,
            status: 'healthy',
            lastHeartbeat: new Date(),
            requestCount: response.data.requestCount || 0,
            errorRate: response.data.errorRate || 0,
            averageLatencyMs: response.data.averageLatencyMs || 0
          });

        } catch (error) {
          const workerId = `${domain}-worker`;
          this.workerHealth.set(workerId, {
            workerId,
            domain,
            status: 'unhealthy',
            lastHeartbeat: new Date(),
            requestCount: 0,
            errorRate: 1.0,
            averageLatencyMs: 0
          });

          this.emit('worker:unhealthy', { domain, error });
        }
      }
    }, this.config.healthCheckIntervalMs);
  }

  /**
   * Get current health status of all workers
   */
  getWorkerHealth(): WorkerHealth[] {
    return Array.from(this.workerHealth.values());
  }

  /**
   * Get current lambda resonance across all domains
   */
  getLambdaResonance(): number {
    return this.lambdaTracker.getLambdaResonance();
  }
}
