# Prediction Engine

**Cross-domain prediction routing for teams**

Version: 0.1.0
License: MIT
Author: WayneIA LLC

---

## Overview

Prediction Engine is a team-scale AI prediction routing system that extends WayneRouter by adding domain-aware model selection. While WayneRouter classifies tasks by complexity (G1-G4), Prediction Engine adds a second dimension: domain classification across four quadrants (Q1-Q4). This two-dimensional routing ensures tasks are handled by models optimized for both their complexity level and their domain-specific requirements.

Teams using Prediction Engine share routing intelligence, enabling collective learning where successful routing decisions inform future task assignments across all team members.

---

## How It Extends WayneRouter

WayneRouter provides complexity-based routing:
- G1 (Genius): Complex, multi-step reasoning tasks → Opus/O1
- G2 (Advanced): Moderate complexity → Sonnet/GPT-4
- G3 (Standard): Routine tasks → Haiku/Flash
- G4 (Minimal): Simple lookups → Cached/Fast models

**Prediction Engine adds domain classification:**

Each task is classified into one of four quadrants based on its domain, then routed to models optimized for that domain at the appropriate complexity level.

---

## The Four Quadrants

### Q1: Math
**Domain**: Quantitative analysis, forecasting, financial modeling, statistical reasoning

**Optimal Models**:
- Complex (G1): Claude Opus, OpenAI O1 (chain-of-thought reasoning)
- Moderate (G2): Claude Sonnet, GPT-4 (structured analysis)
- Standard (G3): Gemini Flash (fast numerical computation)

**Use Cases**:
- Revenue forecasting for franchise operations
- Financial model validation
- Statistical trend analysis
- Budget optimization

---

### Q2: Spatial
**Domain**: Pattern recognition, visual analysis, layout optimization, geographic reasoning

**Optimal Models**:
- Complex (G1): Gemini Pro Vision, Claude Opus (multimodal reasoning)
- Moderate (G2): Gemini Pro, GPT-4V (image analysis)
- Standard (G3): Specialized vision models (object detection, layout)

**Use Cases**:
- Store layout optimization
- Geographic territory planning
- Visual quality inspection
- Pattern detection in operational data

---

### Q3: Code
**Domain**: Software engineering, automation, pipeline generation, technical implementation

**Optimal Models**:
- Complex (G1): Claude Opus, GPT-4 (architecture design)
- Moderate (G2): Claude Sonnet, GPT-4o (code generation)
- Standard (G3): Codex, Haiku (routine scripting)

**Use Cases**:
- Automation pipeline generation
- Integration development
- Data processing workflows
- API orchestration

---

### Q4: Action
**Domain**: Execution planning, scheduling, procurement, task coordination, real-world operations

**Optimal Models**:
- Complex (G1): Claude Sonnet (multi-step planning)
- Moderate (G2): GPT-4o, Gemini Pro (structured execution)
- Standard (G3): Haiku, Flash (fast scheduling)

**Use Cases**:
- Franchise opening timeline coordination
- Inventory procurement scheduling
- Team task assignment
- Operational workflow optimization

---

## Team Features

### Shared Routing Intelligence
Routing decisions and outcomes are aggregated across team members. When one user discovers an effective model-domain pairing, that knowledge propagates to the entire team.

### Collective Learning
The system tracks:
- Which models were selected for each domain/complexity combination
- Task completion success rates
- User satisfaction feedback
- Prediction accuracy (T+7 scoring)

This data informs future routing decisions, continuously improving team-wide performance.

### Role-Based Routing Policies
Teams can configure default routing policies based on user roles:
- **Managers**: Default to G1 models for strategic decisions
- **Analysts**: Default to G2 models for operational analysis
- **Coordinators**: Default to G3 models for routine tasks
- **Interns/Assistants**: Default to G3-G4 models with supervisor review

---

## T+7 Prediction Scorecard

Prediction Engine implements a verification system for tracking prediction accuracy:

1. **T+0 (Prediction Made)**: System generates prediction with confidence score, logs prediction ID
2. **T+7 (Verification)**: Seven days later, actual outcome is recorded
3. **Scoring**: System calculates prediction accuracy, updates model performance metrics
4. **Feedback Loop**: High-accuracy predictions reinforce routing decisions; low-accuracy predictions trigger model re-evaluation

**Tracked Metrics**:
- Prediction accuracy by domain (Q1-Q4)
- Prediction accuracy by complexity (G1-G4)
- Model performance by domain
- Time-to-result by model
- Cost-per-prediction by model

---

## Use Cases

### Franchise Operations
- **Revenue Prediction (Q1 Math)**: Forecast weekly revenue by location using historical data and market trends
- **Site Selection (Q2 Spatial)**: Analyze geographic territories for optimal franchise placement
- **Opening Timeline (Q4 Action)**: Coordinate 90-day franchise opening checklist across vendors, inspectors, and staff
- **Inventory Optimization (Q1 Math + Q4 Action)**: Predict demand and schedule procurement

### Team Analytics
- **Performance Forecasting (Q1 Math)**: Predict team productivity trends based on historical data
- **Resource Allocation (Q4 Action)**: Optimize team member assignments to projects
- **Skill Development (Q2 Spatial)**: Identify skill gaps through pattern analysis of task outcomes

### Multi-Domain Forecasting
- **Portfolio Risk Assessment (Q1 Math + Q2 Spatial)**: Combine quantitative analysis with geographic distribution patterns
- **Pipeline Automation (Q3 Code + Q4 Action)**: Generate code for operational workflows and schedule execution

---

## Quick Start

### Installation

```bash
npm install @wayneia/prediction-engine
```

### Basic Usage

```typescript
import { Predictor, QuadrantRouter } from '@wayneia/prediction-engine';

// Initialize predictor
const predictor = new Predictor({
  apiKeys: {
    anthropic: process.env.ANTHROPIC_API_KEY,
    openai: process.env.OPENAI_API_KEY,
  },
  teamId: 'my-team',
});

// Make a prediction
const result = await predictor.predict(
  'Forecast revenue for Q2 2026 based on current trends',
  {
    userId: 'analyst-1',
    userRole: 'analyst',
  }
);

console.log(`Domain: ${result.domain}`); // Q1_MATH
console.log(`Model: ${result.model}`); // claude-opus-4
console.log(`Prediction: ${result.output}`);
console.log(`Prediction ID: ${result.predictionId}`); // For T+7 scoring

// Seven days later, score the prediction
const score = await predictor.scorePrediction(
  result.predictionId,
  { actualRevenue: 2500000 }
);

console.log(`Accuracy: ${score.accuracy}%`);
```

### Advanced: Custom Quadrant Routing

```typescript
import { QuadrantRouter, Quadrant, TaskComplexity } from '@wayneia/prediction-engine';

const router = new QuadrantRouter({
  teamHistory: await loadTeamHistory('my-team'),
});

// Get optimal model for a specific domain/complexity
const modelConfig = router.getOptimalModel(
  Quadrant.Q1_MATH,
  TaskComplexity.G1
);

console.log(`Model: ${modelConfig.model}`);
console.log(`Temperature: ${modelConfig.temperature}`);
console.log(`Max tokens: ${modelConfig.maxTokens}`);
```

### Team Configuration

```typescript
import { TeamRouter } from '@wayneia/prediction-engine';

const teamRouter = new TeamRouter({
  teamId: 'my-team',
  rolePolicies: {
    manager: { defaultComplexity: 'G1', allowOverride: true },
    analyst: { defaultComplexity: 'G2', allowOverride: true },
    intern: { defaultComplexity: 'G3', allowOverride: false },
  },
  sharedLearning: true,
});

// Route a task with team context
const result = await teamRouter.route({
  input: 'Optimize inventory levels for next quarter',
  userId: 'analyst-1',
  userRole: 'analyst',
});
```

---

## Architecture

### Core Components

1. **Predictor**: Main prediction engine, wraps WayneRouter with domain awareness
2. **QuadrantRouter**: Maps domains (Q1-Q4) to optimal model configurations
3. **TeamRouter**: Aggregates routing intelligence across team members
4. **Domain Classifier**: Analyzes input to determine quadrant (Q1/Q2/Q3/Q4)
5. **T+7 Scorer**: Tracks predictions and calculates accuracy at verification time

### Data Flow

```
Input Task
    ↓
Domain Classifier → Quadrant (Q1/Q2/Q3/Q4)
    ↓
WayneRouter → Complexity (G1/G2/G3/G4)
    ↓
QuadrantRouter → Optimal Model for (Quadrant, Complexity)
    ↓
Model Execution → Prediction
    ↓
Prediction Logger → T+7 Scorer (future)
    ↓
Team Intelligence Update
```

---

## Performance Metrics

The system tracks:
- **Routing Accuracy**: % of tasks routed to optimal model on first attempt
- **Prediction Accuracy**: % of T+7 predictions within acceptable error margins
- **Cost Efficiency**: Average cost per prediction by domain
- **Latency**: Time from task submission to prediction completion
- **Team Learning Rate**: Improvement in routing decisions over time

---

## Roadmap

### Version 0.2.0
- Multi-model consensus for high-stakes predictions
- Real-time model performance monitoring
- Automatic fallback routing on model failure

### Version 0.3.0
- Cross-domain task decomposition (e.g., Q1+Q4 hybrid tasks)
- Custom domain definitions beyond Q1-Q4
- Integration with external data sources for prediction context

### Version 0.4.0
- Visual dashboard for team routing analytics
- Prediction marketplace (share predictions across teams)
- Automated T+7 verification via webhook integration

---

## License

MIT License

Copyright (c) 2026 WayneIA LLC

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

---

## Contact

For questions, issues, or contributions:
- GitHub: https://github.com/wayneia/prediction-engine
- Email: support@wayneia.com
- Documentation: https://docs.wayneia.com/prediction-engine

---

**Built by WayneIA LLC** | Extending WayneRouter with domain intelligence
