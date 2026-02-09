/**
 * Team features for shared routing intelligence
 *
 * Aggregates routing decisions across team members, implements
 * collective learning, and supports role-based routing policies.
 */

import { QuadrantRouter, Quadrant, TaskComplexity, RoutingDecision, TeamHistory } from './quadrant';
import { Predictor, PredictionResult, PredictorConfig } from './predictor';

/**
 * User roles for role-based routing
 */
export enum UserRole {
  MANAGER = 'manager',
  ANALYST = 'analyst',
  COORDINATOR = 'coordinator',
  INTERN = 'intern',
}

/**
 * Role-based routing policy
 */
export interface RolePolicy {
  defaultComplexity: TaskComplexity;
  allowOverride: boolean;
  preferredDomains?: Quadrant[];
}

/**
 * Team context for routing decisions
 */
export interface TeamContext {
  userId?: string;
  userRole?: string;
  teamId?: string;
  sessionId?: string;
}

/**
 * Team router configuration
 */
export interface TeamRouterConfig {
  teamId: string;
  rolePolicies: Record<string, RolePolicy>;
  sharedLearning: boolean;
  predictorConfig: PredictorConfig;
}

/**
 * Team routing request
 */
export interface TeamRoutingRequest {
  input: string;
  userId: string;
  userRole: UserRole | string;
  overrideComplexity?: TaskComplexity;
}

/**
 * Team router that aggregates intelligence across team members
 *
 * Implements collective learning where successful routing decisions
 * inform future task assignments for all team members.
 */
export class TeamRouter {
  private config: TeamRouterConfig;
  private predictor: Predictor;
  private quadrantRouter: QuadrantRouter;
  private teamHistory: TeamHistory;

  constructor(config: TeamRouterConfig) {
    this.config = config;

    // Initialize team history
    this.teamHistory = {
      routingDecisions: [],
      modelPerformance: new Map(),
    };

    // Initialize routers
    this.predictor = new Predictor(config.predictorConfig);
    this.quadrantRouter = new QuadrantRouter({
      teamHistory: this.teamHistory,
      enableAdaptiveRouting: config.sharedLearning,
    });
  }

  /**
   * Route a task with team context
   *
   * Applies role-based policies, leverages shared learning,
   * and logs decisions for collective intelligence.
   */
  public async route(request: TeamRoutingRequest): Promise<PredictionResult> {
    const startTime = Date.now();

    // Apply role-based policy
    const policy = this.getRolePolicy(request.userRole);
    const context: TeamContext = {
      userId: request.userId,
      userRole: request.userRole,
      teamId: this.config.teamId,
    };

    // Override complexity if specified and allowed
    if (request.overrideComplexity && policy.allowOverride) {
      // Inject complexity preference (implementation would modify predictor behavior)
      context.sessionId = `override-${request.overrideComplexity}`;
    }

    // Execute prediction
    const result = await this.predictor.predict(request.input, context);

    // Log for team learning
    if (this.config.sharedLearning) {
      const decision: RoutingDecision = {
        domain: result.domain,
        complexity: result.complexity,
        modelUsed: result.model,
        success: true, // Will be updated after T+7 scoring
        latency: Date.now() - startTime,
        timestamp: new Date(),
      };
      this.quadrantRouter.logRoutingDecision(decision);
    }

    return result;
  }

  /**
   * Get aggregated team performance metrics
   *
   * Returns routing statistics across all team members.
   */
  public getTeamMetrics(): TeamMetrics {
    const totalDecisions = this.teamHistory.routingDecisions.length;

    // Aggregate by domain
    const domainStats = new Map<Quadrant, DomainStats>();
    for (const domain of Object.values(Quadrant)) {
      const domainDecisions = this.teamHistory.routingDecisions.filter(
        d => d.domain === domain
      );
      domainStats.set(domain, {
        totalTasks: domainDecisions.length,
        successRate: this.calculateSuccessRate(domainDecisions),
        avgLatency: this.calculateAvgLatency(domainDecisions),
      });
    }

    // Aggregate by complexity
    const complexityStats = new Map<TaskComplexity, ComplexityStats>();
    for (const complexity of Object.values(TaskComplexity)) {
      const complexityDecisions = this.teamHistory.routingDecisions.filter(
        d => d.complexity === complexity
      );
      complexityStats.set(complexity, {
        totalTasks: complexityDecisions.length,
        successRate: this.calculateSuccessRate(complexityDecisions),
        avgLatency: this.calculateAvgLatency(complexityDecisions),
      });
    }

    return {
      teamId: this.config.teamId,
      totalDecisions,
      domainStats,
      complexityStats,
      modelPerformance: Array.from(this.teamHistory.modelPerformance.values()),
    };
  }

  /**
   * Update routing decision outcome (e.g., after T+7 scoring)
   *
   * Allows updating the success status of a decision after verification.
   */
  public updateDecisionOutcome(
    timestamp: Date,
    modelUsed: string,
    success: boolean
  ): void {
    const decision = this.teamHistory.routingDecisions.find(
      d => d.timestamp === timestamp && d.modelUsed === modelUsed
    );

    if (decision) {
      decision.success = success;
      // Recalculate model performance
      this.recalculateModelPerformance(modelUsed);
    }
  }

  /**
   * Get role-based routing policy
   */
  private getRolePolicy(userRole: string): RolePolicy {
    const policy = this.config.rolePolicies[userRole];
    if (policy) {
      return policy;
    }

    // Default policy for unknown roles
    return {
      defaultComplexity: TaskComplexity.G2,
      allowOverride: true,
    };
  }

  /**
   * Calculate success rate for a set of decisions
   */
  private calculateSuccessRate(decisions: RoutingDecision[]): number {
    if (decisions.length === 0) return 0;
    const successful = decisions.filter(d => d.success).length;
    return successful / decisions.length;
  }

  /**
   * Calculate average latency for a set of decisions
   */
  private calculateAvgLatency(decisions: RoutingDecision[]): number {
    if (decisions.length === 0) return 0;
    const totalLatency = decisions.reduce((sum, d) => sum + d.latency, 0);
    return totalLatency / decisions.length;
  }

  /**
   * Recalculate performance metrics for a specific model
   */
  private recalculateModelPerformance(modelUsed: string): void {
    const modelDecisions = this.teamHistory.routingDecisions.filter(
      d => d.modelUsed === modelUsed
    );

    if (modelDecisions.length === 0) return;

    const metrics = {
      model: modelUsed,
      totalUses: modelDecisions.length,
      successRate: this.calculateSuccessRate(modelDecisions),
      avgLatency: this.calculateAvgLatency(modelDecisions),
      avgCost: 0.0, // Calculated separately
    };

    this.teamHistory.modelPerformance.set(modelUsed, metrics);
  }
}

/**
 * Team performance metrics
 */
export interface TeamMetrics {
  teamId: string;
  totalDecisions: number;
  domainStats: Map<Quadrant, DomainStats>;
  complexityStats: Map<TaskComplexity, ComplexityStats>;
  modelPerformance: Array<{
    model: string;
    totalUses: number;
    successRate: number;
    avgLatency: number;
    avgCost: number;
  }>;
}

/**
 * Domain-specific statistics
 */
export interface DomainStats {
  totalTasks: number;
  successRate: number;
  avgLatency: number;
}

/**
 * Complexity-specific statistics
 */
export interface ComplexityStats {
  totalTasks: number;
  successRate: number;
  avgLatency: number;
}
