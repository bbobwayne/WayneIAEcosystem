/**
 * Core prediction routing engine
 *
 * Wraps WayneRouter with domain awareness, classifies tasks into quadrants,
 * routes to optimal models, and logs predictions for T+7 scoring.
 */

import { WayneRouter } from '@wayneia/wayne-router';
import { QuadrantRouter, Quadrant, TaskComplexity } from './quadrant';
import { TeamContext } from './team';

/**
 * Domain classification result
 */
export interface DomainClassification {
  domain: Quadrant;
  confidence: number;
  reasoning: string;
}

/**
 * Prediction result with routing metadata
 */
export interface PredictionResult {
  predictionId: string;
  domain: Quadrant;
  complexity: TaskComplexity;
  model: string;
  output: string;
  confidence: number;
  timestamp: Date;
  metadata: {
    userId?: string;
    userRole?: string;
    routingTime: number;
    executionTime: number;
  };
}

/**
 * T+7 prediction score
 */
export interface PredictionScore {
  predictionId: string;
  accuracy: number;
  errorMargin: number;
  verifiedAt: Date;
  notes?: string;
}

/**
 * Predictor configuration
 */
export interface PredictorConfig {
  apiKeys: {
    anthropic?: string;
    openai?: string;
    google?: string;
  };
  teamId?: string;
  enableT7Scoring?: boolean;
  logPredictions?: boolean;
}

/**
 * Main prediction engine
 *
 * Classifies input by domain (Q1-Q4), determines complexity (G1-G4),
 * routes to optimal model, and logs for T+7 verification.
 */
export class Predictor {
  private wayneRouter: WayneRouter;
  private quadrantRouter: QuadrantRouter;
  private config: PredictorConfig;
  private predictionLog: Map<string, PredictionResult>;

  constructor(config: PredictorConfig) {
    this.config = config;
    this.wayneRouter = new WayneRouter({
      apiKeys: config.apiKeys,
    });
    this.quadrantRouter = new QuadrantRouter({});
    this.predictionLog = new Map();
  }

  /**
   * Classify input into domain quadrant
   *
   * Uses keyword analysis and pattern matching to determine whether
   * the task is Math, Spatial, Code, or Action-oriented.
   */
  public classifyDomain(input: string): DomainClassification {
    const inputLower = input.toLowerCase();

    // Q1 Math keywords
    const mathKeywords = [
      'forecast', 'predict', 'revenue', 'financial', 'budget',
      'calculate', 'quantitative', 'statistical', 'trend', 'model',
      'projection', 'estimate', 'analysis', 'metric', 'kpi',
    ];

    // Q2 Spatial keywords
    const spatialKeywords = [
      'layout', 'location', 'geographic', 'territory', 'site',
      'pattern', 'visual', 'image', 'map', 'distribution',
      'placement', 'spatial', 'region', 'area', 'zone',
    ];

    // Q3 Code keywords
    const codeKeywords = [
      'code', 'script', 'automation', 'pipeline', 'integration',
      'api', 'function', 'algorithm', 'software', 'technical',
      'implement', 'develop', 'build', 'generate', 'workflow',
    ];

    // Q4 Action keywords
    const actionKeywords = [
      'schedule', 'coordinate', 'execute', 'plan', 'timeline',
      'task', 'procurement', 'vendor', 'checklist', 'operations',
      'assign', 'organize', 'manage', 'workflow', 'process',
    ];

    // Score each domain
    const scores = {
      [Quadrant.Q1_MATH]: mathKeywords.filter(k => inputLower.includes(k)).length,
      [Quadrant.Q2_SPATIAL]: spatialKeywords.filter(k => inputLower.includes(k)).length,
      [Quadrant.Q3_CODE]: codeKeywords.filter(k => inputLower.includes(k)).length,
      [Quadrant.Q4_ACTION]: actionKeywords.filter(k => inputLower.includes(k)).length,
    };

    // Determine winner
    const maxScore = Math.max(...Object.values(scores));
    const domain = (Object.keys(scores) as Quadrant[]).find(
      d => scores[d] === maxScore
    ) || Quadrant.Q1_MATH;

    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
    const confidence = totalScore > 0 ? maxScore / totalScore : 0.25;

    return {
      domain,
      confidence,
      reasoning: `Keyword match: ${maxScore} ${domain} keywords detected`,
    };
  }

  /**
   * Generate prediction with domain-aware routing
   *
   * 1. Classify domain (Q1-Q4)
   * 2. Determine complexity via WayneRouter (G1-G4)
   * 3. Route to optimal model for (domain, complexity)
   * 4. Execute prediction
   * 5. Log for T+7 scoring
   */
  public async predict(
    input: string,
    context: TeamContext = {}
  ): Promise<PredictionResult> {
    const startTime = Date.now();

    // Step 1: Classify domain
    const classification = this.classifyDomain(input);

    // Step 2: Determine complexity via WayneRouter
    const routingResult = await this.wayneRouter.route({
      input,
      context: {
        userId: context.userId,
        userRole: context.userRole,
      },
    });

    const complexity = this.mapGradeToComplexity(routingResult.grade);

    const routingTime = Date.now() - startTime;

    // Step 3: Get optimal model for (domain, complexity)
    const modelConfig = this.quadrantRouter.getOptimalModel(
      classification.domain,
      complexity
    );

    // Step 4: Execute prediction
    const executionStart = Date.now();
    const output = await this.executeModel(modelConfig.model, input);
    const executionTime = Date.now() - executionStart;

    // Step 5: Create prediction result
    const predictionId = this.generatePredictionId();
    const result: PredictionResult = {
      predictionId,
      domain: classification.domain,
      complexity,
      model: modelConfig.model,
      output,
      confidence: classification.confidence,
      timestamp: new Date(),
      metadata: {
        userId: context.userId,
        userRole: context.userRole,
        routingTime,
        executionTime,
      },
    };

    // Step 6: Log for T+7 scoring
    if (this.config.logPredictions !== false) {
      this.predictionLog.set(predictionId, result);
    }

    return result;
  }

  /**
   * Score a prediction at T+7 (seven days after generation)
   *
   * Compares predicted outcome to actual outcome, calculates accuracy.
   */
  public scorePrediction(
    predictionId: string,
    actual: any
  ): PredictionScore {
    const prediction = this.predictionLog.get(predictionId);
    if (!prediction) {
      throw new Error(`Prediction ${predictionId} not found in log`);
    }

    // Placeholder scoring logic — in production, this would compare
    // predicted values to actual outcomes based on domain-specific metrics
    const accuracy = this.calculateAccuracy(prediction.output, actual);
    const errorMargin = 100 - accuracy;

    const score: PredictionScore = {
      predictionId,
      accuracy,
      errorMargin,
      verifiedAt: new Date(),
    };

    return score;
  }

  /**
   * Map WayneRouter grade (G1-G4) to TaskComplexity enum
   */
  private mapGradeToComplexity(grade: string): TaskComplexity {
    switch (grade) {
      case 'G1':
        return TaskComplexity.G1;
      case 'G2':
        return TaskComplexity.G2;
      case 'G3':
        return TaskComplexity.G3;
      case 'G4':
        return TaskComplexity.G4;
      default:
        return TaskComplexity.G2; // Default to moderate
    }
  }

  /**
   * Execute model (placeholder — integrates with actual model APIs)
   */
  private async executeModel(model: string, input: string): Promise<string> {
    // In production, this would call the actual model API
    // For now, return placeholder
    return `[Prediction from ${model}]: ${input}`;
  }

  /**
   * Generate unique prediction ID
   */
  private generatePredictionId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);
    return `pred-${timestamp}-${random}`;
  }

  /**
   * Calculate accuracy (placeholder — domain-specific in production)
   */
  private calculateAccuracy(predicted: string, actual: any): number {
    // Placeholder: in production, this would use domain-specific
    // comparison logic (e.g., percentage error for Q1 Math,
    // classification accuracy for Q2 Spatial, etc.)
    return 85.0;
  }
}
