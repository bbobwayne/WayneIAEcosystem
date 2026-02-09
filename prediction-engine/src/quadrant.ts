/**
 * Quadrant routing logic
 *
 * Maps domains (Q1-Q4) to optimal model configurations based on
 * complexity level (G1-G4) and team learning history.
 */

/**
 * Four domain quadrants
 */
export enum Quadrant {
  Q1_MATH = 'Q1_MATH',
  Q2_SPATIAL = 'Q2_SPATIAL',
  Q3_CODE = 'Q3_CODE',
  Q4_ACTION = 'Q4_ACTION',
}

/**
 * Task complexity levels (aligned with WayneRouter grades)
 */
export enum TaskComplexity {
  G1 = 'G1', // Genius: Complex reasoning
  G2 = 'G2', // Advanced: Moderate complexity
  G3 = 'G3', // Standard: Routine tasks
  G4 = 'G4', // Minimal: Simple lookups
}

/**
 * Model configuration for a specific (domain, complexity) pair
 */
export interface ModelConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  fallbackModel?: string;
}

/**
 * Team learning history for routing optimization
 */
export interface TeamHistory {
  routingDecisions: RoutingDecision[];
  modelPerformance: Map<string, PerformanceMetrics>;
}

/**
 * Individual routing decision record
 */
export interface RoutingDecision {
  domain: Quadrant;
  complexity: TaskComplexity;
  modelUsed: string;
  success: boolean;
  latency: number;
  timestamp: Date;
}

/**
 * Performance metrics for a specific model
 */
export interface PerformanceMetrics {
  model: string;
  totalUses: number;
  successRate: number;
  avgLatency: number;
  avgCost: number;
}

/**
 * QuadrantRouter configuration
 */
export interface QuadrantRouterConfig {
  teamHistory?: TeamHistory;
  enableAdaptiveRouting?: boolean;
}

/**
 * Quadrant-aware routing engine
 *
 * Routes tasks to optimal models based on domain (Q1-Q4) and
 * complexity (G1-G4). Learns from team history to improve routing.
 */
export class QuadrantRouter {
  private config: QuadrantRouterConfig;
  private modelRegistry: Map<string, Map<string, ModelConfig>>;

  constructor(config: QuadrantRouterConfig) {
    this.config = config;
    this.modelRegistry = this.initializeModelRegistry();
  }

  /**
   * Get optimal model for a specific (domain, complexity) pair
   *
   * Uses team history to adjust routing if adaptive routing is enabled.
   */
  public getOptimalModel(
    domain: Quadrant,
    complexity: TaskComplexity
  ): ModelConfig {
    const domainModels = this.modelRegistry.get(domain);
    if (!domainModels) {
      throw new Error(`No models registered for domain ${domain}`);
    }

    let modelConfig = domainModels.get(complexity);
    if (!modelConfig) {
      // Fallback to G2 (moderate) if exact complexity not found
      modelConfig = domainModels.get(TaskComplexity.G2);
    }

    if (!modelConfig) {
      throw new Error(`No model configuration for ${domain}, ${complexity}`);
    }

    // Apply adaptive routing if enabled
    if (this.config.enableAdaptiveRouting && this.config.teamHistory) {
      modelConfig = this.applyAdaptiveRouting(domain, complexity, modelConfig);
    }

    return modelConfig;
  }

  /**
   * Log a routing decision for team learning
   */
  public logRoutingDecision(decision: RoutingDecision): void {
    if (!this.config.teamHistory) {
      return;
    }

    this.config.teamHistory.routingDecisions.push(decision);

    // Update model performance metrics
    const existing = this.config.teamHistory.modelPerformance.get(decision.modelUsed);
    if (existing) {
      existing.totalUses++;
      existing.successRate =
        (existing.successRate * (existing.totalUses - 1) + (decision.success ? 1 : 0)) /
        existing.totalUses;
      existing.avgLatency =
        (existing.avgLatency * (existing.totalUses - 1) + decision.latency) /
        existing.totalUses;
    } else {
      this.config.teamHistory.modelPerformance.set(decision.modelUsed, {
        model: decision.modelUsed,
        totalUses: 1,
        successRate: decision.success ? 1.0 : 0.0,
        avgLatency: decision.latency,
        avgCost: 0.0, // Populated separately
      });
    }
  }

  /**
   * Initialize model registry with optimal configurations
   */
  private initializeModelRegistry(): Map<string, Map<string, ModelConfig>> {
    const registry = new Map<string, Map<string, ModelConfig>>();

    // Q1 Math: Reasoning-optimized models
    const q1Models = new Map<string, ModelConfig>();
    q1Models.set(TaskComplexity.G1, {
      model: 'claude-opus-4',
      temperature: 0.3,
      maxTokens: 4096,
      fallbackModel: 'openai-o1',
    });
    q1Models.set(TaskComplexity.G2, {
      model: 'claude-sonnet-4',
      temperature: 0.4,
      maxTokens: 2048,
      fallbackModel: 'gpt-4',
    });
    q1Models.set(TaskComplexity.G3, {
      model: 'gemini-flash',
      temperature: 0.5,
      maxTokens: 1024,
      fallbackModel: 'claude-haiku',
    });
    q1Models.set(TaskComplexity.G4, {
      model: 'gemini-flash',
      temperature: 0.6,
      maxTokens: 512,
    });
    registry.set(Quadrant.Q1_MATH, q1Models);

    // Q2 Spatial: Vision/spatial models
    const q2Models = new Map<string, ModelConfig>();
    q2Models.set(TaskComplexity.G1, {
      model: 'gemini-pro-vision',
      temperature: 0.3,
      maxTokens: 4096,
      fallbackModel: 'claude-opus-4',
    });
    q2Models.set(TaskComplexity.G2, {
      model: 'gemini-pro',
      temperature: 0.4,
      maxTokens: 2048,
      fallbackModel: 'gpt-4v',
    });
    q2Models.set(TaskComplexity.G3, {
      model: 'gemini-flash',
      temperature: 0.5,
      maxTokens: 1024,
    });
    q2Models.set(TaskComplexity.G4, {
      model: 'vision-specialist',
      temperature: 0.6,
      maxTokens: 512,
    });
    registry.set(Quadrant.Q2_SPATIAL, q2Models);

    // Q3 Code: Code-optimized models
    const q3Models = new Map<string, ModelConfig>();
    q3Models.set(TaskComplexity.G1, {
      model: 'claude-opus-4',
      temperature: 0.2,
      maxTokens: 8192,
      fallbackModel: 'gpt-4',
    });
    q3Models.set(TaskComplexity.G2, {
      model: 'claude-sonnet-4',
      temperature: 0.3,
      maxTokens: 4096,
      fallbackModel: 'gpt-4o',
    });
    q3Models.set(TaskComplexity.G3, {
      model: 'claude-haiku',
      temperature: 0.4,
      maxTokens: 2048,
      fallbackModel: 'codex',
    });
    q3Models.set(TaskComplexity.G4, {
      model: 'codex-fast',
      temperature: 0.5,
      maxTokens: 1024,
    });
    registry.set(Quadrant.Q3_CODE, q3Models);

    // Q4 Action: Fast execution models
    const q4Models = new Map<string, ModelConfig>();
    q4Models.set(TaskComplexity.G1, {
      model: 'claude-sonnet-4',
      temperature: 0.4,
      maxTokens: 2048,
      fallbackModel: 'gpt-4o',
    });
    q4Models.set(TaskComplexity.G2, {
      model: 'gpt-4o',
      temperature: 0.5,
      maxTokens: 1024,
      fallbackModel: 'gemini-pro',
    });
    q4Models.set(TaskComplexity.G3, {
      model: 'claude-haiku',
      temperature: 0.6,
      maxTokens: 1024,
      fallbackModel: 'gemini-flash',
    });
    q4Models.set(TaskComplexity.G4, {
      model: 'gemini-flash',
      temperature: 0.7,
      maxTokens: 512,
    });
    registry.set(Quadrant.Q4_ACTION, q4Models);

    return registry;
  }

  /**
   * Apply adaptive routing based on team history
   *
   * Adjusts model selection if historical data suggests better alternatives.
   */
  private applyAdaptiveRouting(
    domain: Quadrant,
    complexity: TaskComplexity,
    defaultConfig: ModelConfig
  ): ModelConfig {
    if (!this.config.teamHistory) {
      return defaultConfig;
    }

    // Find similar historical decisions
    const similarDecisions = this.config.teamHistory.routingDecisions.filter(
      d => d.domain === domain && d.complexity === complexity
    );

    if (similarDecisions.length < 5) {
      // Not enough data, use default
      return defaultConfig;
    }

    // Calculate success rates by model
    const modelSuccessRates = new Map<string, { success: number; total: number }>();
    for (const decision of similarDecisions) {
      const existing = modelSuccessRates.get(decision.modelUsed) || { success: 0, total: 0 };
      modelSuccessRates.set(decision.modelUsed, {
        success: existing.success + (decision.success ? 1 : 0),
        total: existing.total + 1,
      });
    }

    // Find best-performing model
    let bestModel = defaultConfig.model;
    let bestSuccessRate = 0;
    for (const [model, stats] of modelSuccessRates.entries()) {
      const successRate = stats.success / stats.total;
      if (successRate > bestSuccessRate) {
        bestSuccessRate = successRate;
        bestModel = model;
      }
    }

    // If best model differs significantly from default, switch
    const defaultSuccessRate = modelSuccessRates.get(defaultConfig.model);
    const defaultRate = defaultSuccessRate
      ? defaultSuccessRate.success / defaultSuccessRate.total
      : 0;

    if (bestSuccessRate > defaultRate + 0.1) {
      // 10% improvement threshold
      return {
        ...defaultConfig,
        model: bestModel,
      };
    }

    return defaultConfig;
  }
}
