# FFM Deployment Guide

Enterprise deployment guide for Fractal Foundation Model (FFM).

## Prerequisites

### Hardware Requirements

**Minimum Production**:
- GPU: NVIDIA RTX 4070 Super or equivalent (12GB VRAM, 24 TOPS)
- CPU: 8-core x86_64, 3.0GHz+
- RAM: 32GB DDR4
- Storage: 500GB NVMe SSD
- Network: 1Gbps LAN

**Recommended Production**:
- GPU: NVIDIA RTX 4090 or A100 (24GB VRAM, 80+ TOPS)
- CPU: 16-core x86_64, 3.5GHz+
- RAM: 64GB DDR4
- Storage: 1TB NVMe SSD
- Network: 10Gbps LAN

### Software Requirements

- **OS**: Ubuntu 22.04 LTS or RHEL 8+
- **CUDA**: 12.0+ (for GPU inference)
- **Docker**: 24.0+ (for containerized deployment)
- **Node.js**: 18.0+ (for router service)
- **Python**: 3.10+ (for domain nodes)

## Deployment Options

### Option 1: Docker Deployment (Recommended)

Docker provides the fastest deployment path with automatic dependency management.

#### Step 1: Install Docker and NVIDIA Container Toolkit

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Install NVIDIA Container Toolkit
distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list | \
  sudo tee /etc/apt/sources.list.d/nvidia-docker.list

sudo apt-get update
sudo apt-get install -y nvidia-container-toolkit
sudo systemctl restart docker
```

#### Step 2: Pull FFM Images

```bash
# Pull router image
docker pull wayneia/ffm-master-router:latest

# Pull domain node images
docker pull wayneia/ffm-math-node:latest
docker pull wayneia/ffm-code-node:latest
docker pull wayneia/ffm-spatial-node:latest
docker pull wayneia/ffm-action-node:latest
docker pull wayneia/ffm-image-node:latest
docker pull wayneia/ffm-video-node:latest
docker pull wayneia/ffm-routing-node:latest
```

#### Step 3: Configure Environment

Create `ffm-config.env`:

```bash
# Enterprise license
FFM_LICENSE_KEY=your_enterprise_license_key

# Router configuration
MASTER_ROUTER_PORT=8500
WORKER_COUNT=8
HEALTH_CHECK_INTERVAL_MS=30000
MAX_PIPELINE_STEPS=5
DEFAULT_TIMEOUT_MS=30000

# Domain endpoints (will be container IPs)
MATH_NODE_URL=http://math-node:8501
CODE_NODE_URL=http://code-node:8503
SPATIAL_NODE_URL=http://spatial-node:8502
ACTION_NODE_URL=http://action-node:8504
IMAGE_NODE_URL=http://image-node:8505
VIDEO_NODE_URL=http://video-node:8506
ROUTING_NODE_URL=http://routing-node:8507

# Compliance
COMPLIANCE_MODE=hipaa,soc2
DATA_RESIDENCY=us-east

# Logging
LOG_LEVEL=info
LOG_FORMAT=json
```

#### Step 4: Create Docker Compose File

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  master-router:
    image: wayneia/ffm-master-router:latest
    container_name: ffm-router
    ports:
      - "8500:8500"
    env_file:
      - ffm-config.env
    depends_on:
      - math-node
      - code-node
      - spatial-node
      - action-node
      - image-node
      - video-node
      - routing-node
    restart: unless-stopped
    networks:
      - ffm-network

  math-node:
    image: wayneia/ffm-math-node:latest
    container_name: ffm-math
    ports:
      - "8501:8501"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    restart: unless-stopped
    networks:
      - ffm-network

  code-node:
    image: wayneia/ffm-code-node:latest
    container_name: ffm-code
    ports:
      - "8503:8503"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    restart: unless-stopped
    networks:
      - ffm-network

  spatial-node:
    image: wayneia/ffm-spatial-node:latest
    container_name: ffm-spatial
    ports:
      - "8502:8502"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    restart: unless-stopped
    networks:
      - ffm-network

  action-node:
    image: wayneia/ffm-action-node:latest
    container_name: ffm-action
    ports:
      - "8504:8504"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    restart: unless-stopped
    networks:
      - ffm-network

  image-node:
    image: wayneia/ffm-image-node:latest
    container_name: ffm-image
    ports:
      - "8505:8505"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    restart: unless-stopped
    networks:
      - ffm-network

  video-node:
    image: wayneia/ffm-video-node:latest
    container_name: ffm-video
    ports:
      - "8506:8506"
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    restart: unless-stopped
    networks:
      - ffm-network

  routing-node:
    image: wayneia/ffm-routing-node:latest
    container_name: ffm-routing
    ports:
      - "8507:8507"
    restart: unless-stopped
    networks:
      - ffm-network

networks:
  ffm-network:
    driver: bridge
```

#### Step 5: Launch Services

```bash
# Start all services
docker-compose up -d

# Check service health
docker-compose ps

# View router logs
docker-compose logs -f master-router

# Test routing endpoint
curl -X POST http://localhost:8500/route \
  -H "Content-Type: application/json" \
  -d '{
    "input": "Prove that sqrt(2) is irrational",
    "context": {
      "requestId": "test-001",
      "userId": "test-user"
    }
  }'
```

### Option 2: Bare Metal Deployment

For maximum performance and control, deploy directly on hardware.

#### Step 1: Install System Dependencies

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install NVIDIA drivers
sudo apt install -y nvidia-driver-535

# Install CUDA toolkit
wget https://developer.download.nvidia.com/compute/cuda/repos/ubuntu2204/x86_64/cuda-keyring_1.0-1_all.deb
sudo dpkg -i cuda-keyring_1.0-1_all.deb
sudo apt update
sudo apt install -y cuda

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install Python
sudo apt install -y python3.10 python3.10-venv python3-pip

# Install build tools
sudo apt install -y build-essential git
```

#### Step 2: Clone FFM Repository

```bash
# Clone from source
git clone https://github.com/wayneia/fractal-foundation-model.git
cd fractal-foundation-model

# Install router dependencies
npm install

# Build TypeScript
npm run build
```

#### Step 3: Install Domain Nodes

```bash
# Create Python virtual environment
python3 -m venv venv
source venv/bin/activate

# Install domain node requirements
pip install -r requirements.txt

# Install PyTorch with CUDA support
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121
```

#### Step 4: Configure Services

Create `/etc/ffm/config.yaml`:

```yaml
router:
  port: 8500
  workerCount: 8
  healthCheckIntervalMs: 30000
  maxPipelineSteps: 5
  defaultTimeoutMs: 30000

domains:
  math:
    endpoint: http://localhost:8501
    gpu: 0
  code:
    endpoint: http://localhost:8503
    gpu: 0
  spatial:
    endpoint: http://localhost:8502
    gpu: 0
  action:
    endpoint: http://localhost:8504
    gpu: 0
  image:
    endpoint: http://localhost:8505
    gpu: 1
  video:
    endpoint: http://localhost:8506
    gpu: 1
  routing:
    endpoint: http://localhost:8507
    gpu: -1  # CPU only

compliance:
  modes:
    - hipaa
    - soc2
  dataResidency: us-east
  auditLogPath: /var/log/ffm/audit

logging:
  level: info
  format: json
  path: /var/log/ffm

license:
  key: ${FFM_LICENSE_KEY}
```

#### Step 5: Create systemd Services

Create `/etc/systemd/system/ffm-router.service`:

```ini
[Unit]
Description=FFM Master Router
After=network.target

[Service]
Type=simple
User=ffm
WorkingDirectory=/opt/fractal-foundation-model
Environment="NODE_ENV=production"
Environment="FFM_CONFIG=/etc/ffm/config.yaml"
ExecStart=/usr/bin/node dist/cli.js start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Create similar services for each domain node:
- `ffm-math-node.service`
- `ffm-code-node.service`
- `ffm-spatial-node.service`
- `ffm-action-node.service`
- `ffm-image-node.service`
- `ffm-video-node.service`
- `ffm-routing-node.service`

#### Step 6: Start Services

```bash
# Create ffm user
sudo useradd -r -s /bin/bash ffm
sudo mkdir -p /var/log/ffm/audit
sudo chown -R ffm:ffm /var/log/ffm

# Enable and start services
sudo systemctl daemon-reload
sudo systemctl enable ffm-router ffm-math-node ffm-code-node \
  ffm-spatial-node ffm-action-node ffm-image-node ffm-video-node \
  ffm-routing-node

sudo systemctl start ffm-router ffm-math-node ffm-code-node \
  ffm-spatial-node ffm-action-node ffm-image-node ffm-video-node \
  ffm-routing-node

# Check status
sudo systemctl status ffm-router
```

## Configuration for Compliance

### HIPAA Compliance

**Requirements**:
- Encrypt all data in transit (TLS 1.3)
- Encrypt all data at rest (AES-256)
- Audit trail for all PHI access
- Access controls and authentication
- Automatic session timeout

**Configuration**:

```yaml
compliance:
  modes:
    - hipaa

  encryption:
    inTransit:
      enabled: true
      protocol: tls1.3
      certPath: /etc/ffm/certs/server.crt
      keyPath: /etc/ffm/certs/server.key
    atRest:
      enabled: true
      algorithm: aes-256-gcm
      keyManagement: hsm  # or 'kms' for cloud

  audit:
    enabled: true
    phiAccess: true
    retentionDays: 2555  # 7 years
    immutable: true
    storagePath: /var/log/ffm/audit

  session:
    timeoutMinutes: 15
    requireMfa: true
```

### SOC2 Compliance

**Requirements**:
- Access controls and monitoring
- Change management
- Vendor management
- Security incident response
- Business continuity

**Configuration**:

```yaml
compliance:
  modes:
    - soc2

  accessControl:
    rbac: true
    mfa: true
    ipWhitelist:
      - 10.0.0.0/8
      - 192.168.0.0/16

  monitoring:
    enabled: true
    alerts:
      - type: unauthorized_access
        destination: security@example.com
      - type: service_degradation
        destination: ops@example.com

  changeManagement:
    approvalRequired: true
    rollbackEnabled: true

  backups:
    enabled: true
    intervalHours: 6
    retentionDays: 90
    offsite: true
```

### GDPR Compliance

**Requirements**:
- Data minimization
- Right to deletion
- Data portability
- Consent management
- Data residency

**Configuration**:

```yaml
compliance:
  modes:
    - gdpr

  dataMinimization:
    enabled: true
    retentionDays: 90
    anonymizeAfterDays: 365

  userRights:
    deletion:
      enabled: true
      gracePeriodDays: 30
    export:
      enabled: true
      format: json

  consent:
    required: true
    granular: true
    withdrawable: true

  dataResidency:
    region: eu-west
    transferRestrictions: true
```

## Monitoring and Observability

### Prometheus Metrics

FFM exposes Prometheus-compatible metrics at `/metrics`:

```bash
# Add to prometheus.yml
scrape_configs:
  - job_name: 'ffm-router'
    static_configs:
      - targets: ['localhost:8500']
```

**Key Metrics**:
- `ffm_requests_total`: Total requests by domain
- `ffm_request_duration_seconds`: Request latency histogram
- `ffm_pipeline_steps`: Pipeline length distribution
- `ffm_lambda_resonance`: Current lambda value
- `ffm_worker_health`: Worker status (0=unhealthy, 1=healthy)

### Grafana Dashboard

Import FFM dashboard from `grafana/dashboard.json`:

1. Open Grafana → Dashboards → Import
2. Upload `grafana/dashboard.json`
3. Select Prometheus data source
4. View real-time routing metrics

**Dashboard Panels**:
- Request rate by domain
- P50/P95/P99 latency
- Lambda resonance over time
- Worker health status
- Cross-domain transfer heatmap

### Log Aggregation

**Elasticsearch/Kibana**:

```bash
# Install Filebeat
curl -L -O https://artifacts.elastic.co/downloads/beats/filebeat/filebeat-8.0.0-amd64.deb
sudo dpkg -i filebeat-8.0.0-amd64.deb

# Configure Filebeat
sudo nano /etc/filebeat/filebeat.yml
```

```yaml
filebeat.inputs:
  - type: log
    enabled: true
    paths:
      - /var/log/ffm/*.log
    json.keys_under_root: true
    json.add_error_key: true

output.elasticsearch:
  hosts: ["localhost:9200"]
  index: "ffm-logs-%{+yyyy.MM.dd}"
```

**Splunk**:

```bash
# Install Splunk Universal Forwarder
wget -O splunkforwarder.deb 'https://www.splunk.com/bin/splunk/DownloadActivityServlet?...'
sudo dpkg -i splunkforwarder.deb

# Add monitor
/opt/splunkforwarder/bin/splunk add monitor /var/log/ffm \
  -index ffm -sourcetype ffm:json
```

## Scaling Considerations

### Horizontal Scaling

**Add Domain Nodes**:

1. Deploy additional instances of domain services
2. Update router configuration with new endpoints
3. Load balancer distributes requests across instances

**Example Multi-Node Configuration**:

```yaml
domains:
  math:
    endpoints:
      - http://math-node-1:8501
      - http://math-node-2:8501
      - http://math-node-3:8501
    loadBalancing: round-robin
```

**Scaling Limits**:
- Linear scaling up to 10 nodes per domain
- Beyond 10 nodes, consider domain sharding

### Vertical Scaling

**Upgrade GPU**:
- RTX 4070S (24 TOPS) → A100 (312 TOPS) = 6× performance
- A100 → H100 (513 TOPS) = 1.6× performance

**Increase Workers**:
- Default: 8 workers per node
- Maximum: 2× worker per CPU core
- Diminishing returns beyond 16 workers

### Auto-Scaling

**Kubernetes HPA** (Horizontal Pod Autoscaler):

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ffm-math-node-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ffm-math-node
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
```

## Troubleshooting

### Router Not Starting

**Check logs**:
```bash
sudo journalctl -u ffm-router -n 100
```

**Common issues**:
- License key invalid: Set `FFM_LICENSE_KEY` environment variable
- Port already in use: Check with `sudo lsof -i :8500`
- Domain nodes unreachable: Verify network connectivity

### High Latency

**Check worker health**:
```bash
curl http://localhost:8500/health
```

**Common causes**:
- GPU memory exhausted: Reduce batch size or add GPU
- Network latency: Check domain node connectivity
- Cold start: First request warms up models

### Lambda Degradation

**Check lambda metrics**:
```bash
curl http://localhost:8500/metrics | grep lambda
```

**Possible causes**:
- Insufficient training data: Wait for more requests
- Domain drift: Update domain knowledge bases
- Worker unhealthy: Check worker logs

### Compliance Violations

**Check audit logs**:
```bash
tail -f /var/log/ffm/audit/audit.log
```

**Investigate**:
- Unauthorized access attempts
- PHI logging (should never happen)
- Session timeout violations

## Security Best Practices

1. **Change default ports** in production
2. **Use TLS** for all external communication
3. **Rotate API keys** every 90 days
4. **Enable MFA** for admin access
5. **Restrict network access** with firewall rules
6. **Scan images** for vulnerabilities (Docker)
7. **Backup audit logs** to immutable storage
8. **Test disaster recovery** quarterly

## Support

**Documentation**: https://docs.wayneia.com/ffm
**Community**: https://community.wayneia.com
**Enterprise Support**: support@wayneia.com
**Security Issues**: security@wayneia.com

---

**Last Updated**: February 9, 2026
**Version**: 0.1.0
**Author**: WayneIA LLC
