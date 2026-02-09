/**
 * WayneRouter Configuration
 *
 * Types and defaults for router configuration, model providers, cost matrix,
 * and routing thresholds.
 */

export type ModelProvider = 'anthropic' | 'openai' | 'google' | 'local';

export type ModelTier = 'g1' | 'g2' | 'g3';

export interface ModelConfig {
  provider: ModelProvider;
  model: string;
  apiKey?: string;
  endpoint?: string;
}

export interface CostMatrix {
  g1: { input: number; output: number }; // Cost per 1K tokens
  g2: { input: number; output: number };
  g3: { input: number; output: number };
}

export interface RouterThresholds {
  g1: number; // Complexity threshold for G1 (Strategic tier)
  g2: number; // Complexity threshold for G2 (Steering tier)
  // Below g2 threshold routes to G3 (Bridging tier)
}

export interface RouterConfig {
  models: {
    g1: ModelConfig; // Strategic tier (0.9+ fidelity)
    g2: ModelConfig; // Steering tier (0.7-0.9 fidelity)
    g3: ModelConfig; // Bridging tier (<0.7 fidelity)
  };
  costMatrix?: CostMatrix;
  thresholds?: RouterThresholds;
  fallback?: ModelTier;
}

/**
 * Default cost matrix (February 2026 pricing)
 */
export const DEFAULT_COST_MATRIX: CostMatrix = {
  g1: {
    input: 0.015,  // Claude Opus 4 / GPT-4o
    output: 0.075
  },
  g2: {
    input: 0.003,  // Claude Sonnet 3.5 / Gemini Pro
    output: 0.015
  },
  g3: {
    input: 0.00025, // Gemini Flash / Claude Haiku
    output: 0.00125
  }
};

/**
 * Default complexity thresholds for tier routing
 */
export const DEFAULT_THRESHOLDS: RouterThresholds = {
  g1: 0.85, // Use G1 for complexity >= 0.85
  g2: 0.60  // Use G2 for complexity >= 0.60, else G3
};

/**
 * Default model configurations (requires API keys via environment)
 */
export const DEFAULT_MODELS: RouterConfig['models'] = {
  g1: {
    provider: 'anthropic',
    model: 'claude-opus-4',
    apiKey: process.env.ANTHROPIC_API_KEY
  },
  g2: {
    provider: 'anthropic',
    model: 'claude-sonnet-3.5',
    apiKey: process.env.ANTHROPIC_API_KEY
  },
  g3: {
    provider: 'google',
    model: 'gemini-2.0-flash',
    apiKey: process.env.GOOGLE_API_KEY
  }
};

/**
 * Heartbeat-specific configuration
 */
export interface HeartbeatConfig {
  interval: number;           // Milliseconds between heartbeats (default: 1800000 = 30min)
  standingOrders?: string;    // Path to HEARTBEAT.md or instructions
  routerConfig: RouterConfig; // Router config for classification
  escalationThreshold: number; // Anomaly score threshold for G1 escalation
}

export const DEFAULT_HEARTBEAT_CONFIG: Partial<HeartbeatConfig> = {
  interval: 1800000,        // 30 minutes (48 checks/day)
  escalationThreshold: 0.75 // Escalate to G1 if anomaly >= 0.75
};
