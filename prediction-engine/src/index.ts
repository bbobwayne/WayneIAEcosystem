/**
 * Prediction Engine
 *
 * Cross-domain prediction routing for teams.
 * Extends WayneRouter with domain-aware model selection (Q1-Q4 quadrants).
 *
 * @packageDocumentation
 */

export { Predictor } from './predictor';
export { QuadrantRouter, Quadrant, TaskComplexity } from './quadrant';
export { TeamRouter, TeamContext } from './team';

export type {
  DomainClassification,
  PredictionResult,
  PredictionScore,
  PredictorConfig,
} from './predictor';

export type {
  ModelConfig,
  QuadrantRouterConfig,
  RoutingDecision,
} from './quadrant';

export type {
  TeamRouterConfig,
  RolePolicy,
  UserRole,
} from './team';
