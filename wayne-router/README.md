# WayneRouter

**The routing brain for autonomous AI agents**

WayneRouter is a lightweight TypeScript routing layer that intelligently classifies incoming agent tasks by complexity and routes them to the cheapest sufficient AI model. Stop overpaying for simple tasks. Stop underserving complex ones.

## The Problem

Most AI agents default to expensive frontier models for every request, including routine tasks that could be handled by cheaper alternatives. This leads to unsustainable costs:

- **Power user without routing**: $405/month
- **With proactive heartbeat checks**: $750/month

For autonomous agents running 24/7, this gets worse fast.

## The Solution

WayneRouter adds intelligence between your agent and the model provider:

1. **Classify** — Analyze the task to determine complexity (TRIVIAL → CRITICAL)
2. **Calibrate** — Map complexity to the minimum required model tier
3. **Route** — Send the request to the optimal model based on cost/capability

### Real Savings

| User Type | Without Router | With WayneRouter | Savings |
|-----------|---------------|------------------|---------|
| Power user | $405/mo | $175/mo | **57%** |
| With heartbeat | $750/mo | $195/mo | **74%** |
| Enterprise (10 agents) | $7,500/mo | $1,950/mo | **74%** |

Even if model prices drop 10x, the savings percentage holds. You're optimizing routing, not just prices.

## Quick Start

### Installation

```bash
npm install @wayneia/router
```

### Basic Usage

```typescript
import { WayneRouter } from '@wayneia/router';

const router = new WayneRouter({
  models: {
    g1: { provider: 'anthropic', model: 'claude-opus-4', apiKey: process.env.ANTHROPIC_API_KEY },
    g2: { provider: 'anthropic', model: 'claude-sonnet-3.5', apiKey: process.env.ANTHROPIC_API_KEY },
    g3: { provider: 'google', model: 'gemini-2.0-flash', apiKey: process.env.GOOGLE_API_KEY }
  }
});

const result = await router.route("What's the weather in San Francisco?");
// Routes to G3 (Flash) — $0.00025/1K tokens
console.log(`Routed to: ${result.model} (cost: $${result.estimatedCost})`);

const complexResult = await router.route("Design a distributed system for real-time video processing");
// Routes to G1 (Opus) — $0.015/1K tokens
console.log(`Routed to: ${complexResult.model} (cost: $${complexResult.estimatedCost})`);
```

## How It Works

### Task Classification

WayneRouter uses a small, fast model (Haiku or Flash) to classify each incoming task:

- **TRIVIAL** — Simple lookups, basic Q&A (weather, definitions)
- **LOW** — Routine automation, template filling
- **MEDIUM** — Analysis, summarization, code review
- **HIGH** — Creative work, complex reasoning, design
- **CRITICAL** — Architecture decisions, safety-critical code

### Model Tiers

Classification maps to three model tiers:

| Tier | Fidelity | Models | Cost/1K | Use Cases |
|------|----------|--------|---------|-----------|
| **G1 Strategic** | 0.9+ | Claude Opus, GPT-4o | $0.015 | Architecture, critical decisions |
| **G2 Steering** | 0.7-0.9 | Claude Sonnet, Gemini Pro | $0.005 | Analysis, code generation |
| **G3 Bridging** | <0.7 | Claude Haiku, Gemini Flash | $0.0003 | Routing, lookups, heartbeats |

### Heartbeat Pattern Integration

For proactive autonomous agents, WayneRouter includes optimized heartbeat routing:

```typescript
import { HeartbeatRouter } from '@wayneia/router/heartbeat';

const heartbeat = new HeartbeatRouter({
  interval: 1800000, // 30 minutes
  standingOrders: './HEARTBEAT.md', // Instructions file
  router: router
});

heartbeat.start();
// 95% of checks route to G3 (cheap)
// Anomalies escalate to G1 (expensive)
// Cost: $2.34/mo instead of $28.80/mo (91% savings on heartbeat alone)
```

## Supported Models

### Current Support

- **Anthropic**: Claude Opus 4, Sonnet 3.5/4, Haiku 3.5
- **OpenAI**: GPT-4o, GPT-4o-mini
- **Google**: Gemini 2.0 Pro, Gemini 2.0 Flash

### Coming Soon

- Local models (Llama, Mistral)
- Custom model endpoints
- Fine-tuned model integration

## Configuration

### RouterConfig

```typescript
interface RouterConfig {
  models: {
    g1: ModelConfig; // Strategic tier
    g2: ModelConfig; // Steering tier
    g3: ModelConfig; // Bridging tier
  };
  costMatrix?: CostMatrix; // Override default pricing
  thresholds?: {
    g1: number; // Complexity score threshold for G1
    g2: number; // Complexity score threshold for G2
  };
  fallback?: 'g1' | 'g2' | 'g3'; // Default if classification fails
}
```

### Example: Custom Cost Matrix

```typescript
const router = new WayneRouter({
  models: { /* ... */ },
  costMatrix: {
    g1: { input: 0.015, output: 0.075 }, // Claude Opus pricing
    g2: { input: 0.003, output: 0.015 }, // Claude Sonnet pricing
    g3: { input: 0.00025, output: 0.00125 } // Gemini Flash pricing
  },
  thresholds: {
    g1: 0.85, // Use G1 for complexity > 0.85
    g2: 0.60  // Use G2 for complexity > 0.60, else G3
  }
});
```

## Cost Comparison Deep Dive

See [COST_COMPARISON.md](./COST_COMPARISON.md) for detailed benchmarks across 10 task types, monthly projections, and sensitivity analysis.

**Key findings**:
- 57% average cost reduction across typical workloads
- 383x ROI on routing overhead costs
- Savings percentage holds even if model prices drop 10x

## Architecture

WayneRouter is model-agnostic and provider-agnostic. It sits between your agent logic and the model API:

```
Agent Task → WayneRouter → Model Provider API
              ↓ classify
              ↓ calibrate
              ↓ route
```

The classification step itself uses a cheap model (G3), ensuring routing overhead stays minimal (<1% of total costs).

## Development

### Build

```bash
npm run build
```

### Test

```bash
npm test
```

### Type Checking

```bash
npx tsc --noEmit
```

## License

MIT License - see [LICENSE](./LICENSE) for details.

## Credits

WayneRouter is developed by **WayneIA LLC** (bbobwayne) and builds on the D-STAR routing architecture [CODE_KEY 269-274] from the WayneIA ecosystem.

**Routing pattern**: Extends OpenClaw's heartbeat pattern with intelligent model selection.

---

**Version**: 0.1.0
**Status**: Production-ready beta
**Last Updated**: February 9, 2026
