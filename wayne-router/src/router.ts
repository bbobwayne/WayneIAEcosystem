/**
 * WayneRouter Core
 *
 * Intelligent task classification and model routing for AI agents.
 * Classifies tasks by complexity, maps to optimal model tier, and routes to
 * the cheapest sufficient model.
 */

import {
  RouterConfig,
  ModelTier,
  CostMatrix,
  RouterThresholds,
  DEFAULT_COST_MATRIX,
  DEFAULT_THRESHOLDS
} from './config';

export type TaskComplexity = 'TRIVIAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TaskClassification {
  complexity: TaskComplexity;
  complexityScore: number; // 0.0-1.0
  reasoning: string;
  estimatedTokens: number;
}

export interface ModelSelection {
  tier: ModelTier;
  model: string;
  provider: string;
  reasoning: string;
}

export interface RouteResult {
  classification: TaskClassification;
  selection: ModelSelection;
  estimatedCost: number;
  timestamp: Date;
}

/**
 * Maps task complexity to numeric score for threshold comparison
 */
const COMPLEXITY_TO_SCORE: Record<TaskComplexity, number> = {
  TRIVIAL: 0.1,
  LOW: 0.3,
  MEDIUM: 0.6,
  HIGH: 0.85,
  CRITICAL: 0.95
};

/**
 * WayneRouter - Intelligent model routing for AI agents
 */
export class WayneRouter {
  private config: RouterConfig;
  private costMatrix: CostMatrix;
  private thresholds: RouterThresholds;

  constructor(config: RouterConfig) {
    this.config = config;
    this.costMatrix = config.costMatrix || DEFAULT_COST_MATRIX;
    this.thresholds = config.thresholds || DEFAULT_THRESHOLDS;
  }

  /**
   * Classify an incoming task by complexity
   *
   * In production, this would call a cheap G3 model (Haiku/Flash) to analyze
   * the task. For now, we use heuristics based on task characteristics.
   */
  async classifyTask(input: string): Promise<TaskClassification> {
    // Heuristic classification (in production, call G3 model)
    const tokens = this.estimateTokens(input);
    const hasCodeBlock = /```/.test(input);
    const hasDesignKeywords = /\b(design|architect|system|distributed|scale)\b/i.test(input);
    const hasComplexKeywords = /\b(analyze|research|investigate|comprehensive)\b/i.test(input);
    const hasSimpleKeywords = /\b(weather|define|what is|simple|quick)\b/i.test(input);

    let complexity: TaskComplexity;
    let score: number;
    let reasoning: string;

    if (hasDesignKeywords && (tokens > 100 || hasCodeBlock)) {
      complexity = 'CRITICAL';
      score = COMPLEXITY_TO_SCORE.CRITICAL;
      reasoning = 'Complex design/architecture task requiring strategic reasoning';
    } else if (hasComplexKeywords || (hasCodeBlock && tokens > 50)) {
      complexity = 'HIGH';
      score = COMPLEXITY_TO_SCORE.HIGH;
      reasoning = 'Complex analysis or code generation task';
    } else if (hasCodeBlock || (tokens > 30 && !hasSimpleKeywords)) {
      complexity = 'MEDIUM';
      score = COMPLEXITY_TO_SCORE.MEDIUM;
      reasoning = 'Moderate complexity task requiring reasoning';
    } else if (hasSimpleKeywords || tokens < 20) {
      complexity = 'TRIVIAL';
      score = COMPLEXITY_TO_SCORE.TRIVIAL;
      reasoning = 'Simple lookup or basic Q&A';
    } else {
      complexity = 'LOW';
      score = COMPLEXITY_TO_SCORE.LOW;
      reasoning = 'Routine automation or template task';
    }

    return {
      complexity,
      complexityScore: score,
      reasoning,
      estimatedTokens: tokens
    };
  }

  /**
   * Select the optimal model based on task classification
   */
  selectModel(classification: TaskClassification): ModelSelection {
    const { complexityScore } = classification;
    let tier: ModelTier;
    let reasoning: string;

    if (complexityScore >= this.thresholds.g1) {
      tier = 'g1';
      reasoning = 'High complexity requires strategic tier (G1)';
    } else if (complexityScore >= this.thresholds.g2) {
      tier = 'g2';
      reasoning = 'Medium complexity routed to steering tier (G2)';
    } else {
      tier = 'g3';
      reasoning = 'Low complexity routed to bridging tier (G3)';
    }

    const modelConfig = this.config.models[tier];

    return {
      tier,
      model: modelConfig.model,
      provider: modelConfig.provider,
      reasoning
    };
  }

  /**
   * Calculate estimated cost for a task
   */
  calculateCost(
    tier: ModelTier,
    inputTokens: number,
    outputTokens: number = inputTokens * 0.5 // Assume output is 50% of input
  ): number {
    const costs = this.costMatrix[tier];
    const inputCost = (inputTokens / 1000) * costs.input;
    const outputCost = (outputTokens / 1000) * costs.output;
    return inputCost + outputCost;
  }

  /**
   * Full routing pipeline: classify → select → estimate cost
   */
  async route(input: string): Promise<RouteResult> {
    const classification = await this.classifyTask(input);
    const selection = this.selectModel(classification);
    const estimatedCost = this.calculateCost(
      selection.tier,
      classification.estimatedTokens
    );

    return {
      classification,
      selection,
      estimatedCost,
      timestamp: new Date()
    };
  }

  /**
   * Estimate token count from input string (rough heuristic)
   */
  private estimateTokens(input: string): number {
    // Rough estimate: ~4 characters per token
    return Math.ceil(input.length / 4);
  }

  /**
   * Get current configuration
   */
  getConfig(): RouterConfig {
    return this.config;
  }

  /**
   * Update cost matrix (e.g., when prices change)
   */
  updateCostMatrix(costMatrix: Partial<CostMatrix>): void {
    this.costMatrix = { ...this.costMatrix, ...costMatrix };
  }

  /**
   * Update routing thresholds
   */
  updateThresholds(thresholds: Partial<RouterThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }
}

/**
 * Convenience function for quick routing without instantiation
 */
export async function quickRoute(
  input: string,
  config: RouterConfig
): Promise<RouteResult> {
  const router = new WayneRouter(config);
  return router.route(input);
}
