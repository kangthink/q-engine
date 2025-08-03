import { 
  Node, 
  Edge, 
  Transform, 
  TransformMode, 
  TransformContext,
  TransformResult,
  MultiTransformResult,
  LLMProvider 
} from '../types';
import { PromptManager } from '../prompts/PromptManager';
import { 
  FiveWOneHTransform, 
  SocraticTransform, 
  MatrixTransform,
  ScientificTransform,
  AnswerTransform 
} from '../transforms';

export interface QEngineConfig {
  llmProvider: LLMProvider;
  promptsDirectory?: string;
}

export class QEngine {
  private llmProvider: LLMProvider;
  private promptManager: PromptManager;
  private transforms: Map<TransformMode, Transform> = new Map();
  private nodes: Map<string, Node> = new Map();
  private edges: Map<string, Edge> = new Map();

  constructor(config: QEngineConfig) {
    this.llmProvider = config.llmProvider;
    this.promptManager = new PromptManager(config.promptsDirectory);
    
    // Initialize transforms
    this.initializeTransforms();
  }

  private initializeTransforms(): void {
    this.transforms.set(
      TransformMode.FIVE_W_ONE_H,
      new FiveWOneHTransform(this.llmProvider, this.promptManager)
    );
    
    this.transforms.set(
      TransformMode.SOCRATIC,
      new SocraticTransform(this.llmProvider, this.promptManager)
    );
    
    this.transforms.set(
      TransformMode.MATRIX,
      new MatrixTransform(this.llmProvider, this.promptManager)
    );
    
    this.transforms.set(
      TransformMode.SCIENTIFIC,
      new ScientificTransform(this.llmProvider, this.promptManager)
    );
    
    this.transforms.set(
      TransformMode.ANSWER,
      new AnswerTransform(this.llmProvider, this.promptManager)
    );
  }

  async initialize(): Promise<void> {
    // Load prompts from directory if available
    await this.promptManager.loadFromDirectory();
  }

  async transform(
    sourceNode: Node,
    mode: TransformMode,
    options?: Record<string, any>
  ): Promise<TransformResult> {
    const transform = this.transforms.get(mode);
    
    if (!transform) {
      throw new Error(`Transform mode not supported: ${mode}`);
    }

    const context: TransformContext = {
      sourceNode,
      mode,
      options,
    };

    const result = await transform.transform(context);
    
    // Store nodes and edges
    this.nodes.set(sourceNode.id, sourceNode);
    this.nodes.set(result.targetNode.id, result.targetNode);
    this.edges.set(result.edge.id, result.edge);
    
    return result;
  }

  async transformMultiple(
    sourceNode: Node,
    mode: TransformMode,
    options?: Record<string, any>
  ): Promise<MultiTransformResult> {
    const transform = this.transforms.get(mode);
    
    if (!transform) {
      throw new Error(`Transform mode not supported: ${mode}`);
    }

    if (!transform.transformMultiple) {
      throw new Error(`Multiple transform not supported for mode: ${mode}`);
    }

    const context: TransformContext = {
      sourceNode,
      mode,
      options,
    };

    const result = await transform.transformMultiple(context);
    
    // Store nodes and edges
    this.nodes.set(sourceNode.id, sourceNode);
    result.targetNodes.forEach(node => {
      this.nodes.set(node.id, node);
    });
    result.edges.forEach(edge => {
      this.edges.set(edge.id, edge);
    });
    
    return result;
  }

  async transformChain(
    sourceNode: Node,
    modes: TransformMode[],
    options?: Record<string, any>[]
  ): Promise<TransformResult[]> {
    const results: TransformResult[] = [];
    let currentNode = sourceNode;

    for (let i = 0; i < modes.length; i++) {
      const mode = modes[i];
      const modeOptions = options?.[i] || {};
      
      const result = await this.transform(currentNode, mode, modeOptions);
      results.push(result);
      
      currentNode = result.targetNode;
    }

    return results;
  }

  getNode(id: string): Node | undefined {
    return this.nodes.get(id);
  }

  getEdge(id: string): Edge | undefined {
    return this.edges.get(id);
  }

  getAllNodes(): Node[] {
    return Array.from(this.nodes.values());
  }

  getAllEdges(): Edge[] {
    return Array.from(this.edges.values());
  }

  getNodesByType(type: string): Node[] {
    return this.getAllNodes().filter(node => node.type === type);
  }

  getEdgesByTransform(transform: string): Edge[] {
    return this.getAllEdges().filter(edge => edge.transform === transform);
  }

  getConnectedNodes(nodeId: string): { incoming: Node[], outgoing: Node[] } {
    const incoming: Node[] = [];
    const outgoing: Node[] = [];

    for (const edge of this.edges.values()) {
      if (edge.to === nodeId) {
        const fromNode = this.nodes.get(edge.from);
        if (fromNode) incoming.push(fromNode);
      }
      if (edge.from === nodeId) {
        const toNode = this.nodes.get(edge.to);
        if (toNode) outgoing.push(toNode);
      }
    }

    return { incoming, outgoing };
  }

  exportGraph(): { nodes: Node[], edges: Edge[] } {
    return {
      nodes: this.getAllNodes(),
      edges: this.getAllEdges(),
    };
  }

  importGraph(data: { nodes: Node[], edges: Edge[] }): void {
    // Clear existing data
    this.nodes.clear();
    this.edges.clear();

    // Import nodes
    for (const node of data.nodes) {
      this.nodes.set(node.id, node);
    }

    // Import edges
    for (const edge of data.edges) {
      this.edges.set(edge.id, edge);
    }
  }
}