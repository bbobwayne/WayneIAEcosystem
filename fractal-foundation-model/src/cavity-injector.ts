/**
 * CAVITY_INJECTOR: O(1) Context Injection
 *
 * CODE_KEY[700-704]: C-14 CAVITY_INJECTOR
 * Pre-compiles domain knowledge for constant-time injection
 * Traditional approach: O(n) - add context to every token
 * FFM approach: O(1) - pre-compiled injection cavities
 */

import {
  Domain,
  EnterpriseContext,
  DomainKnowledge,
  Pipeline,
  ComplianceMode
} from './types';

export interface CavityConfig {
  maxCavitySize: number;
  compressionEnabled: boolean;
  cacheEnabled: boolean;
}

export interface InjectionCavity {
  domain: Domain;
  knowledge: string[];
  complianceRules: string[];
  routingHistory: string[];
  compiled: boolean;
  size: number;
}

export class CavityInjector {
  private config: CavityConfig;
  private cavityCache: Map<string, InjectionCavity>;
  private domainKnowledge: Map<Domain, DomainKnowledge>;

  constructor(config?: Partial<CavityConfig>) {
    this.config = {
      maxCavitySize: 2048, // tokens
      compressionEnabled: true,
      cacheEnabled: true,
      ...config
    };
    this.cavityCache = new Map();
    this.domainKnowledge = this.initializeDomainKnowledge();
  }

  /**
   * Inject domain knowledge and context at O(1) cost
   *
   * Theory: Instead of concatenating context to every prompt (O(n) per request),
   * pre-compile domain-specific knowledge into injection-ready format.
   * The cavity is a pre-processed knowledge structure that can be inserted
   * without reprocessing.
   */
  async injectContext(
    domain: Domain,
    context: EnterpriseContext
  ): Promise<EnterpriseContext> {
    const cacheKey = this.buildCacheKey(domain, context);

    // Check cache for O(1) retrieval
    let cavity = this.cavityCache.get(cacheKey);

    if (!cavity) {
      // Build cavity (one-time cost)
      cavity = await this.buildCavity(domain, context);

      if (this.config.cacheEnabled) {
        this.cavityCache.set(cacheKey, cavity);
      }
    }

    // Inject cavity into context (O(1) operation)
    const injectedContext: EnterpriseContext = {
      ...context,
      domainMetadata: {
        ...context.domainMetadata,
        injectedKnowledge: cavity.knowledge,
        complianceRules: cavity.complianceRules,
        cavitySize: cavity.size
      }
    };

    return injectedContext;
  }

  /**
   * Inject knowledge into a pipeline step
   */
  inject(pipeline: Pipeline, knowledge: DomainKnowledge): Pipeline {
    const currentStep = pipeline.steps[pipeline.currentStepIndex];

    if (currentStep.domain === knowledge.domain) {
      // Inject domain expertise into current step
      const cavity = this.compileDomainKnowledge(knowledge);

      currentStep.input = this.mergeWithCavity(currentStep.input, cavity);
    }

    return pipeline;
  }

  /**
   * Build injection cavity for a specific domain and context
   */
  private async buildCavity(
    domain: Domain,
    context: EnterpriseContext
  ): Promise<InjectionCavity> {
    const knowledge: string[] = [];
    const complianceRules: string[] = [];
    const routingHistory: string[] = [];

    // 1. Domain-specific expertise
    const domainKnowledge = this.domainKnowledge.get(domain);
    if (domainKnowledge) {
      knowledge.push(...domainKnowledge.facts.slice(0, 5)); // Top 5 facts
    }

    // 2. Compliance rules (if applicable)
    if (context.complianceMode) {
      complianceRules.push(...this.getComplianceRules(context.complianceMode));
    }

    // 3. Routing history (recent decisions)
    if (context.routingHistory) {
      routingHistory.push(
        ...context.routingHistory.slice(-3).map(decision =>
          `Previous: ${decision.domain} (${decision.confidence})`
        )
      );
    }

    // Compile into single cavity
    const cavity: InjectionCavity = {
      domain,
      knowledge,
      complianceRules,
      routingHistory,
      compiled: true,
      size: this.calculateCavitySize(knowledge, complianceRules, routingHistory)
    };

    // Apply compression if enabled and oversized
    if (this.config.compressionEnabled && cavity.size > this.config.maxCavitySize) {
      return this.compressCavity(cavity);
    }

    return cavity;
  }

  /**
   * Initialize domain-specific knowledge bases
   */
  private initializeDomainKnowledge(): Map<Domain, DomainKnowledge> {
    const knowledge = new Map<Domain, DomainKnowledge>();

    knowledge.set(Domain.Math, {
      domain: Domain.Math,
      expertiseLevel: 'expert',
      facts: [
        'Formal proofs require axioms, inference rules, and logical steps',
        'Lean4, Isabelle, Coq are theorem provers',
        'Pythagorean theorem: a² + b² = c² for right triangles',
        'Group theory studies algebraic structures with symmetry',
        'Calculus deals with rates of change and accumulation'
      ],
      rules: [
        'Always verify proof completeness',
        'Check for gaps in logical steps',
        'Validate theorem statements before proving'
      ],
      examples: []
    });

    knowledge.set(Domain.Code, {
      domain: Domain.Code,
      expertiseLevel: 'expert',
      facts: [
        'TypeScript provides static typing for JavaScript',
        'Async/await simplifies promise-based code',
        'Dependency injection improves testability',
        'SOLID principles guide object-oriented design',
        'Edge cases include null, undefined, empty arrays'
      ],
      rules: [
        'Handle errors explicitly',
        'Write tests before implementation (TDD)',
        'Keep functions small and focused'
      ],
      examples: []
    });

    knowledge.set(Domain.Spatial, {
      domain: Domain.Spatial,
      expertiseLevel: 'expert',
      facts: [
        'ARC-AGI tests abstract visual reasoning',
        'Transformations include rotation, flip, scale, translate',
        'Grid patterns encode spatial relationships',
        'Symmetry detection improves accuracy',
        'Color mapping often preserves structure'
      ],
      rules: [
        'Identify invariants across examples',
        'Test transformation hypotheses systematically',
        'Look for repeated spatial patterns'
      ],
      examples: []
    });

    knowledge.set(Domain.Action, {
      domain: Domain.Action,
      expertiseLevel: 'intermediate',
      facts: [
        'LAM (Language-Action Model) maps language to workflows',
        'Actions require preconditions and postconditions',
        'Workflows decompose into atomic steps',
        'Error recovery strategies prevent cascade failures',
        'State management ensures action consistency'
      ],
      rules: [
        'Validate preconditions before execution',
        'Log all actions for audit trails',
        'Implement rollback for failed actions'
      ],
      examples: []
    });

    knowledge.set(Domain.Image, {
      domain: Domain.Image,
      expertiseLevel: 'intermediate',
      facts: [
        'Multi-model pipelines combine specialized generators',
        'Imagen-3 generates high-quality images from text',
        'Upscaling improves resolution post-generation',
        'Style transfer applies artistic transformations',
        'Critique-iterate loops refine output quality'
      ],
      rules: [
        'Generate multiple candidates for selection',
        'Apply upscaling to final selected image',
        'Use critique feedback to refine prompts'
      ],
      examples: []
    });

    knowledge.set(Domain.Video, {
      domain: Domain.Video,
      expertiseLevel: 'intermediate',
      facts: [
        'Video generation requires script, storyboard, keyframes',
        'Veo-2 synthesizes video from text prompts',
        'MusicGen composes background audio',
        'Bark provides voice synthesis',
        'FFmpeg handles video assembly and encoding'
      ],
      rules: [
        'Decompose video into scenes',
        'Generate keyframes before synthesis',
        'Synchronize audio with visual timeline'
      ],
      examples: []
    });

    knowledge.set(Domain.Routing, {
      domain: Domain.Routing,
      expertiseLevel: 'expert',
      facts: [
        'Cross-domain transfer improves routing accuracy',
        'Lambda measures correlation between domains',
        'Multi-step pipelines require task decomposition',
        'Load balancing prevents worker overload',
        'Health monitoring enables circuit breakers'
      ],
      rules: [
        'Apply transfer learning when lambda > 0.5',
        'Monitor worker health continuously',
        'Implement backoff for unhealthy workers'
      ],
      examples: []
    });

    return knowledge;
  }

  /**
   * Get compliance rules for specific modes
   */
  private getComplianceRules(modes: ComplianceMode[]): string[] {
    const rules: string[] = [];

    for (const mode of modes) {
      switch (mode) {
        case ComplianceMode.HIPAA:
          rules.push(
            'PHI must not be logged or cached',
            'All data in transit must be encrypted',
            'Audit trail required for all PHI access'
          );
          break;
        case ComplianceMode.SOC2:
          rules.push(
            'Implement access controls',
            'Monitor security events',
            'Maintain audit logs'
          );
          break;
        case ComplianceMode.GDPR:
          rules.push(
            'User consent required for data processing',
            'Right to deletion must be supported',
            'Data minimization principle applies'
          );
          break;
      }
    }

    return rules;
  }

  /**
   * Compile domain knowledge into injection-ready format
   */
  private compileDomainKnowledge(knowledge: DomainKnowledge): string {
    const parts: string[] = [
      `Domain: ${knowledge.domain}`,
      `Expertise: ${knowledge.expertiseLevel}`,
      '',
      'Facts:',
      ...knowledge.facts.map((fact, i) => `  ${i + 1}. ${fact}`),
      '',
      'Rules:',
      ...knowledge.rules.map((rule, i) => `  ${i + 1}. ${rule}`)
    ];

    if (knowledge.examples.length > 0) {
      parts.push('', 'Examples:');
      knowledge.examples.forEach((ex, i) => {
        parts.push(`  ${i + 1}. Input: ${ex.input}`);
        parts.push(`     Output: ${ex.output}`);
      });
    }

    return parts.join('\n');
  }

  /**
   * Merge input with cavity knowledge
   */
  private mergeWithCavity(input: string, cavity: string): string {
    return `${cavity}\n\n---\n\nTask: ${input}`;
  }

  /**
   * Calculate cavity size in tokens (approximate)
   */
  private calculateCavitySize(
    knowledge: string[],
    complianceRules: string[],
    routingHistory: string[]
  ): number {
    const totalChars =
      knowledge.join(' ').length +
      complianceRules.join(' ').length +
      routingHistory.join(' ').length;

    // Rough approximation: 4 chars per token
    return Math.ceil(totalChars / 4);
  }

  /**
   * Compress cavity to fit within size limits
   */
  private compressCavity(cavity: InjectionCavity): InjectionCavity {
    // Simple compression: keep top N items from each category
    return {
      ...cavity,
      knowledge: cavity.knowledge.slice(0, 3),
      complianceRules: cavity.complianceRules.slice(0, 2),
      routingHistory: cavity.routingHistory.slice(0, 2),
      size: this.config.maxCavitySize
    };
  }

  /**
   * Build cache key for cavity
   */
  private buildCacheKey(domain: Domain, context: EnterpriseContext): string {
    const parts = [
      domain,
      context.organizationId || 'default',
      context.complianceMode?.join(',') || 'none'
    ];
    return parts.join(':');
  }

  /**
   * Clear cavity cache (e.g., when domain knowledge updates)
   */
  clearCache(): void {
    this.cavityCache.clear();
  }
}
