/**
 * WayneRouter Heartbeat Integration
 *
 * Optimized routing for proactive autonomous agent heartbeat checks.
 * Routes 95% of routine checks to G3 (cheap), escalates anomalies to G1.
 */

import { WayneRouter, RouteResult } from './router';
import { HeartbeatConfig, DEFAULT_HEARTBEAT_CONFIG } from './config';
import * as fs from 'fs';

export interface HeartbeatResult {
  timestamp: Date;
  status: 'ROUTINE' | 'ANOMALY';
  route: RouteResult;
  findings?: string[];
  standingOrders?: string;
}

export interface HeartbeatStats {
  totalChecks: number;
  routineChecks: number;
  anomalyChecks: number;
  totalCost: number;
  averageCostPerCheck: number;
  g1Usage: number;
  g2Usage: number;
  g3Usage: number;
}

/**
 * HeartbeatRouter - Optimized routing for proactive agent health checks
 */
export class HeartbeatRouter {
  private router: WayneRouter;
  private config: HeartbeatConfig;
  private intervalId: NodeJS.Timeout | null = null;
  private stats: HeartbeatStats;
  private standingOrders: string | null = null;
  private listeners: Array<(result: HeartbeatResult) => void> = [];

  constructor(config: HeartbeatConfig) {
    this.config = {
      ...DEFAULT_HEARTBEAT_CONFIG,
      ...config
    } as HeartbeatConfig;

    this.router = new WayneRouter(this.config.routerConfig);

    this.stats = {
      totalChecks: 0,
      routineChecks: 0,
      anomalyChecks: 0,
      totalCost: 0,
      averageCostPerCheck: 0,
      g1Usage: 0,
      g2Usage: 0,
      g3Usage: 0
    };

    this.loadStandingOrders();
  }

  /**
   * Load standing orders from HEARTBEAT.md or provided path
   */
  private loadStandingOrders(): void {
    if (!this.config.standingOrders) return;

    try {
      this.standingOrders = fs.readFileSync(this.config.standingOrders, 'utf-8');
    } catch (error) {
      console.warn(`Failed to load standing orders from ${this.config.standingOrders}:`, error);
      this.standingOrders = null;
    }
  }

  /**
   * Perform a heartbeat check
   */
  async check(): Promise<HeartbeatResult> {
    const timestamp = new Date();

    // Construct heartbeat prompt
    const prompt = this.buildHeartbeatPrompt();

    // Route the heartbeat task
    const route = await this.router.route(prompt);

    // Determine if this is routine or anomaly based on classification
    const isAnomaly = route.classification.complexityScore >= this.config.escalationThreshold;
    const status = isAnomaly ? 'ANOMALY' : 'ROUTINE';

    // Update statistics
    this.updateStats(route, status);

    const result: HeartbeatResult = {
      timestamp,
      status,
      route,
      standingOrders: this.standingOrders || undefined
    };

    // Notify listeners
    this.notifyListeners(result);

    return result;
  }

  /**
   * Build the heartbeat prompt based on standing orders
   */
  private buildHeartbeatPrompt(): string {
    const basePrompt = 'Perform routine health check of agent systems.';

    if (this.standingOrders) {
      return `${basePrompt}\n\nStanding Orders:\n${this.standingOrders}`;
    }

    return basePrompt;
  }

  /**
   * Update statistics after each heartbeat
   */
  private updateStats(route: RouteResult, status: 'ROUTINE' | 'ANOMALY'): void {
    this.stats.totalChecks++;

    if (status === 'ROUTINE') {
      this.stats.routineChecks++;
    } else {
      this.stats.anomalyChecks++;
    }

    this.stats.totalCost += route.estimatedCost;
    this.stats.averageCostPerCheck = this.stats.totalCost / this.stats.totalChecks;

    // Track tier usage
    switch (route.selection.tier) {
      case 'g1':
        this.stats.g1Usage++;
        break;
      case 'g2':
        this.stats.g2Usage++;
        break;
      case 'g3':
        this.stats.g3Usage++;
        break;
    }
  }

  /**
   * Start periodic heartbeat checks
   */
  start(): void {
    if (this.intervalId) {
      console.warn('Heartbeat already running');
      return;
    }

    console.log(`Starting heartbeat with ${this.config.interval}ms interval`);

    // Perform immediate check
    this.check();

    // Schedule periodic checks
    this.intervalId = setInterval(() => {
      this.check();
    }, this.config.interval);
  }

  /**
   * Stop periodic heartbeat checks
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      console.log('Heartbeat stopped');
    }
  }

  /**
   * Register a listener for heartbeat results
   */
  onHeartbeat(listener: (result: HeartbeatResult) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Notify all listeners of heartbeat result
   */
  private notifyListeners(result: HeartbeatResult): void {
    this.listeners.forEach(listener => {
      try {
        listener(result);
      } catch (error) {
        console.error('Heartbeat listener error:', error);
      }
    });
  }

  /**
   * Get current statistics
   */
  getStats(): HeartbeatStats {
    return { ...this.stats };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats = {
      totalChecks: 0,
      routineChecks: 0,
      anomalyChecks: 0,
      totalCost: 0,
      averageCostPerCheck: 0,
      g1Usage: 0,
      g2Usage: 0,
      g3Usage: 0
    };
  }

  /**
   * Calculate projected monthly cost based on current stats
   */
  getMonthlyProjection(): {
    checksPerMonth: number;
    costPerMonth: number;
    g3Percentage: number;
    savings: {
      vsUnrouted: number;
      percentageSaved: number;
    };
  } {
    const checksPerDay = (24 * 60 * 60 * 1000) / this.config.interval;
    const checksPerMonth = checksPerDay * 30;
    const costPerMonth = this.stats.averageCostPerCheck * checksPerMonth;

    // Calculate percentage of checks routed to G3
    const g3Percentage = this.stats.totalChecks > 0
      ? (this.stats.g3Usage / this.stats.totalChecks) * 100
      : 0;

    // Compare to unrouted (all G1) cost
    // Assume 200 tokens per heartbeat, G1 costs $0.015/1K input + $0.075/1K output
    const unroutedCostPerCheck = (200 / 1000) * 0.015 + (100 / 1000) * 0.075;
    const unroutedMonthly = unroutedCostPerCheck * checksPerMonth;
    const savings = unroutedMonthly - costPerMonth;
    const percentageSaved = (savings / unroutedMonthly) * 100;

    return {
      checksPerMonth,
      costPerMonth,
      g3Percentage,
      savings: {
        vsUnrouted: savings,
        percentageSaved
      }
    };
  }

  /**
   * Get a summary report
   */
  getSummary(): string {
    const projection = this.getMonthlyProjection();

    return `
Heartbeat Summary
=================
Total Checks: ${this.stats.totalChecks}
Routine: ${this.stats.routineChecks} (${((this.stats.routineChecks / this.stats.totalChecks) * 100).toFixed(1)}%)
Anomalies: ${this.stats.anomalyChecks} (${((this.stats.anomalyChecks / this.stats.totalChecks) * 100).toFixed(1)}%)

Tier Usage:
  G1: ${this.stats.g1Usage} (${((this.stats.g1Usage / this.stats.totalChecks) * 100).toFixed(1)}%)
  G2: ${this.stats.g2Usage} (${((this.stats.g2Usage / this.stats.totalChecks) * 100).toFixed(1)}%)
  G3: ${this.stats.g3Usage} (${((this.stats.g3Usage / this.stats.totalChecks) * 100).toFixed(1)}%)

Cost:
  Total: $${this.stats.totalCost.toFixed(4)}
  Average per check: $${this.stats.averageCostPerCheck.toFixed(6)}
  Projected monthly: $${projection.costPerMonth.toFixed(2)}

Savings vs Unrouted:
  Monthly: $${projection.savings.vsUnrouted.toFixed(2)} (${projection.savings.percentageSaved.toFixed(1)}%)
    `.trim();
  }
}
