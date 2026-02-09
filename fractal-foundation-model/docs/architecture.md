# FFM Architecture

## System Overview

Fractal Foundation Model (FFM) is an enterprise multi-model orchestration platform that routes tasks across 7 active domains with learned cross-domain transfer intelligence.

```
┌─────────────────────────────────────────────────────────────────┐
│                        MASTER_ROUTER                             │
│                         (Port 8500)                              │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ CLASSIFIER   │  │   PIPELINE   │  │   LAMBDA     │          │
│  │   Domain     │→ │   Builder    │→ │   Transfer   │          │
│  │   Detection  │  │  Multi-step  │  │   Learning   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                                   │
│  ┌──────────────────────────────────────────────────┐           │
│  │         CAVITY_INJECTOR (O(1) Context)           │           │
│  │   Pre-compiled domain knowledge + compliance     │           │
│  └──────────────────────────────────────────────────┘           │
└───────────────────────────┬─────────────────────────────────────┘
                            │
                 ┌──────────┴──────────┐
                 │   Load Balancer     │
                 │   (8 workers/node)  │
                 └──────────┬──────────┘
                            │
        ┏━━━━━━━━━━━┳━━━━━━┻━━━━━━┳━━━━━━━━━━━┓
        ┃           ┃               ┃           ┃
    ┌───▼───┐   ┌───▼───┐     ┌───▼───┐   ┌───▼───┐
    │ Math  │   │ Code  │     │Spatial│   │Action │
    │ :8501 │   │ :8503 │     │ :8502 │   │ :8504 │
    └───────┘   └───────┘     └───────┘   └───────┘
        │           │               │           │
        │       ┌───▼───┐       ┌───▼───┐     │
        │       │ Image │       │ Video │     │
        │       │ :8505 │       │ :8506 │     │
        │       └───────┘       └───────┘     │
        │                                      │
        └────────────┬─────────────────────────┘
                     │
                 ┌───▼───┐
                 │Routing│
                 │ :8507 │
                 └───────┘

    Cross-Domain Transfer: λ = 0.5704 (21 measured pairs)
```

## Core Components

### 1. MASTER_ROUTER

The central orchestration service that:

- **Classifies** incoming requests to determine initial domain
- **Builds** multi-step pipelines for complex tasks
- **Applies** cross-domain transfer learning
- **Executes** pipelines with O(1) context injection
- **Monitors** worker health and load balances requests
- **Audits** all routing decisions for compliance

**Architecture**:
- 8 worker processes per router instance
- Event-driven design (EventEmitter)
- Async/await throughout for concurrency
- Circuit breakers for fault tolerance

**Key Methods**:
```typescript
async route(request: RoutingRequest): Promise<OrchestratedResult>
private async classifyDomain(input: string): Promise<Domain>
private async buildPipeline(input: string, domain: Domain): Promise<PipelineStep[]>
private async executePipeline(pipeline: PipelineStep[]): Promise<Result>
```

### 2. CAVITY_INJECTOR

Pre-compiles domain knowledge for constant-time injection.

**Theory**: Traditional approach requires concatenating context to every prompt (O(n) tokens per request). CAVITY_INJECTOR pre-processes domain expertise into "injection cavities" that can be inserted at O(1) cost.

**Components**:
- **Domain Knowledge Base**: Facts, rules, examples per domain
- **Compliance Rules**: HIPAA, SOC2, GDPR requirements
- **Routing History**: Recent decisions for context continuity
- **Cache**: Avoid rebuilding identical cavities

**Example Cavity**:
```
Domain: Math
Expertise: expert

Facts:
  1. Formal proofs require axioms, inference rules, logical steps
  2. Lean4, Isabelle, Coq are theorem provers
  3. Pythagorean theorem: a² + b² = c² for right triangles

Rules:
  1. Always verify proof completeness
  2. Check for gaps in logical steps
  3. Validate theorem statements before proving

Compliance:
  - PHI must not be logged or cached (HIPAA)
  - Audit trail required for all PHI access (HIPAA)

---

Task: Prove that sqrt(2) is irrational
```

**Cost Savings**: For a typical enterprise deployment processing 10,000 requests/day with 500 token context, CAVITY_INJECTOR saves:
- Traditional: 10,000 × 500 = 5M tokens/day
- FFM: 10,000 × 50 (compiled cavity) = 500K tokens/day
- **Savings**: 90% context cost reduction

### 3. LAMBDA_TRACKER

Measures and tracks cross-domain transfer learning.

**Lambda (λ)**: Correlation coefficient measuring how routing improvements in one domain transfer to another. Range: [0, 1], where 1.0 = perfect transfer.

**Methodology**:
1. Track routing decisions and performance in each domain
2. When domain A improves (better latency, accuracy, cost), measure if domain B performance also improves
3. Calculate correlation across time windows
4. Update measurements with exponential moving average

**21 Measured Pairs** (7 domains × 6 other domains = 42 directed pairs, 21 unique undirected):

| Source → Target | Lambda | Interpretation |
|-----------------|--------|----------------|
| Image → Video | 1.0000 | Same visual reasoning domain |
| Spatial → Action | 0.9760 | Visual reasoning → physical actions |
| Code → Action | 0.9380 | Programming logic → workflows |
| Math → Code | 0.8700 | Formal reasoning → program synthesis |
| Math → Spatial | 0.6500 | Geometry overlap |
| Code → Image | 0.5500 | Code structure → visual composition |
| Routing → * | 0.47-0.54 | Meta-routing knowledge transfers moderately |

**Lambda Resonance**: Mean of all pair correlations, weighted by sample size. Currently **0.5704** (indicating strong cross-domain learning).

**Use Case**: When routing a spatial reasoning task, if spatial-action lambda is high (0.976), the router applies action domain heuristics to improve spatial routing.

## Domain Nodes

Each domain runs as an independent service with 8 worker processes:

### Math Node (Port 8501)
- Symbolic reasoning
- Proof planning (Lean4, Isabelle, Coq)
- Theorem verification
- Equation solving

### Code Node (Port 8503)
- Program synthesis
- Code completion
- Architecture generation
- Debugging assistance

### Spatial Node (Port 8502)
- Visual reasoning
- Geometry problems
- ARC-AGI challenges
- Transformation detection

### Action Node (Port 8504)
- Language-action models (LAM)
- Workflow automation
- Task decomposition
- Execution planning

### Image Node (Port 8505)
- Multi-model image pipelines
- Imagen-3 generation
- Upscaling and style transfer
- Critique-iterate loops

### Video Node (Port 8506)
- Multi-model video orchestration
- Veo-2 synthesis
- MusicGen audio composition
- Bark voice synthesis
- FFmpeg assembly

### Routing Node (Port 8507)
- Meta-routing optimization
- Pipeline composition
- Transfer learning coordination
- Performance monitoring

## Deployment Options

### Cloud Deployment

**Managed Service**:
- Hosted on WayneIA infrastructure
- Autoscaling based on load
- 99.9% SLA with multi-region failover
- Managed updates and monitoring

**Self-Hosted Cloud**:
- Deploy on AWS, GCP, Azure
- Docker containers with Kubernetes orchestration
- Bring your own infrastructure
- Full control over regions and compliance

### On-Premises Deployment

**Enterprise Data Center**:
- Air-gapped networks supported
- Hardware: NVIDIA RTX 4070S or better
- GPU memory: 12GB VRAM minimum
- Storage: 500GB NVMe SSD
- Network: 1Gbps LAN

**Hybrid Deployment**:
- Sensitive data processing on-prem
- Compute-intensive tasks in cloud
- Encrypted tunnel between environments
- Data residency compliance maintained

## Hardware Requirements

### Minimum Production Configuration

| Component | Specification |
|-----------|---------------|
| GPU | NVIDIA RTX 4070 Super (24 TOPS) |
| CPU | 8-core x86_64, 3.0GHz+ |
| RAM | 32GB DDR4 |
| VRAM | 12GB |
| Storage | 500GB NVMe SSD |
| Network | 1Gbps LAN |

### Reference Deployment (WayneIA Validated)

**WaynePC (Primary Node)**:
- RTX 4070 Super: 24 TOPS
- RTX 3080: 30 TOPS
- Total: 54 TOPS
- Runs: Math, Code, Spatial, Action nodes

**WindowsPC (Secondary Node)**:
- RTX 3070: 20 TOPS
- 8× Coral TPU: 10 TOPS
- Total: 30 TOPS
- Runs: Image, Video, Routing nodes

**Total Deployment**:
- 84 TOPS across 7 active domains
- P95 latency: <200ms single-domain
- Throughput: 50 concurrent pipelines
- Cost: <$5K hardware investment

### Scaling Considerations

**Horizontal Scaling**:
- Add domain nodes for increased capacity
- Each node runs 8 workers independently
- Load balancer distributes across nodes
- Linear scaling up to 10 nodes per domain

**Vertical Scaling**:
- Upgrade GPU for faster inference
- A100 (312 TOPS) → 6× performance
- H100 (513 TOPS) → 10× performance
- Diminishing returns beyond 2× workers/core

## API Reference Overview

### POST /route

Route a request across domains with orchestration.

**Request**:
```json
{
  "input": "Prove the Pythagorean theorem and implement in Python",
  "context": {
    "requestId": "req-12345",
    "userId": "user-67890",
    "organizationId": "org-abc",
    "complianceMode": ["hipaa", "soc2"]
  },
  "preferredDomain": "math",
  "maxPipelineSteps": 3,
  "timeoutMs": 30000
}
```

**Response**:
```json
{
  "output": "# Pythagorean Theorem Proof\n...\n\n# Python Implementation\n...",
  "domainsUsed": ["math", "code"],
  "pipeline": [
    {
      "domain": "math",
      "input": "Prove the Pythagorean theorem",
      "output": "Proof: Let ABC be a right triangle...",
      "executionTimeMs": 1250,
      "confidence": 0.92
    },
    {
      "domain": "code",
      "input": "Implement Pythagorean theorem in Python",
      "output": "import math\n\ndef pythagorean(a, b):\n  return math.sqrt(a**2 + b**2)",
      "executionTimeMs": 850,
      "confidence": 0.95
    }
  ],
  "executionTimeMs": 2100,
  "transferLearning": {
    "lambdaApplied": 0.87,
    "sourceDomain": "math",
    "targetDomain": "code",
    "improvementPercent": 87
  },
  "audit": {
    "requestId": "req-12345",
    "timestamp": "2026-02-09T14:30:00Z",
    "userId": "user-67890",
    "organizationId": "org-abc",
    "complianceModes": ["hipaa", "soc2"],
    "routingRationale": "Routed through domains: math -> code",
    "pipelineDecisions": [
      "Step 1: math (1250ms, confidence: 0.92)",
      "Step 2: code (850ms, confidence: 0.95)"
    ]
  }
}
```

### GET /health

Check router and worker health.

**Response**:
```json
{
  "router": "healthy",
  "workers": [
    {
      "workerId": "math-worker",
      "domain": "math",
      "status": "healthy",
      "lastHeartbeat": "2026-02-09T14:30:00Z",
      "requestCount": 1250,
      "errorRate": 0.002,
      "averageLatencyMs": 180
    },
    ...
  ],
  "lambdaResonance": 0.5704
}
```

### GET /metrics

Get lambda measurements and transfer learning metrics.

**Response**:
```json
{
  "lambdaResonance": 0.5704,
  "measurements": [
    {
      "sourceDomain": "image",
      "targetDomain": "video",
      "correlation": 1.0,
      "sampleSize": 5000,
      "lastUpdated": "2026-02-09T14:30:00Z"
    },
    ...
  ],
  "strongestTransfers": [...],
  "weakestTransfers": [...]
}
```

## Security Architecture

### Authentication & Authorization

- **SSO Integration**: OAuth2, SAML 2.0
- **RBAC**: Role-based access control
- **API Keys**: Scoped to organization/user
- **JWT Tokens**: Short-lived session tokens

### Data Protection

- **Encryption in Transit**: TLS 1.3
- **Encryption at Rest**: AES-256
- **Key Management**: HSM or cloud KMS
- **Data Residency**: Configurable per region

### Audit & Compliance

- **Full Request Logging**: Every routing decision
- **Immutable Audit Trail**: Write-once storage
- **Compliance Reports**: HIPAA, SOC2, ISO27001
- **Data Retention**: Configurable policies

### Network Security

- **VPN Support**: WireGuard, OpenVPN
- **Firewall Rules**: Restrict domain node access
- **DDoS Protection**: Rate limiting, IP filtering
- **Air-Gapped**: Full on-prem deployment option

## Monitoring & Observability

### Metrics

- Request count, latency, error rate per domain
- Lambda resonance over time
- Worker health and load distribution
- Pipeline execution breakdown

### Logging

- Structured JSON logs
- Log levels: DEBUG, INFO, WARN, ERROR
- Log aggregation: Elasticsearch, Splunk
- Log retention: Configurable

### Alerting

- Unhealthy workers
- High error rates
- Lambda degradation
- SLA violations

### Dashboards

- Real-time routing visualization
- Cross-domain transfer heatmap
- Performance trends
- Cost analysis

## Cost Model

### Compute Costs

**On-Premises**: One-time hardware investment (~$5K for 84 TOPS)

**Cloud**: Pay-per-request or reserved instances
- Single-domain request: $0.001 - $0.005
- Multi-domain pipeline: $0.005 - $0.020
- Reserved capacity: $500 - $2000/month

### Context Costs

**Traditional routing**: 500 tokens × 10K requests = 5M tokens/day
**FFM (with CAVITY_INJECTOR)**: 50 tokens × 10K requests = 500K tokens/day
**Savings**: 90% reduction = $200 - $500/month at scale

### Transfer Learning ROI

Lambda resonance of 0.5704 means ~57% of routing improvements transfer across domains. Over time, this compounds to:
- Fewer failed routes
- Lower latency (optimal paths learned faster)
- Better model selection
- Reduced compute costs

**Estimated ROI**: 15-25% reduction in total routing costs within 6 months of deployment.

---

**Last Updated**: February 9, 2026
**Version**: 0.1.0
**Author**: WayneIA LLC
