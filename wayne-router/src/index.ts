/**
 * WayneRouter - Intelligent routing for AI agents
 *
 * Export barrel for all public APIs
 */

// Core router
export { WayneRouter, quickRoute } from './router';
export type {
  TaskComplexity,
  TaskClassification,
  ModelSelection,
  RouteResult
} from './router';

// Heartbeat integration
export { HeartbeatRouter } from './heartbeat';
export type {
  HeartbeatResult,
  HeartbeatStats
} from './heartbeat';

// Configuration
export type {
  ModelProvider,
  ModelTier,
  ModelConfig,
  CostMatrix,
  RouterThresholds,
  RouterConfig,
  HeartbeatConfig
} from './config';

export {
  DEFAULT_COST_MATRIX,
  DEFAULT_THRESHOLDS,
  DEFAULT_MODELS,
  DEFAULT_HEARTBEAT_CONFIG
} from './config';
