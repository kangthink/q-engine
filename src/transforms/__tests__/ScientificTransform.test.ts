import { ScientificTransform } from '../ScientificTransform';
import { PromptManager } from '../../prompts/PromptManager';
import { MockLLMProvider } from '../../providers/MockLLMProvider';
import { NodeBuilder } from '../../models/Node';
import { TransformMode, NodeType } from '../../types';

describe('ScientificTransform', () => {
  let transform: ScientificTransform;
  let mockProvider: MockLLMProvider;
  let promptManager: PromptManager;

  beforeEach(() => {
    mockProvider = new MockLLMProvider();
    promptManager = new PromptManager();
    transform = new ScientificTransform(mockProvider, promptManager);
  });

  describe('transform', () => {
    it('should have SCIENTIFIC mode', () => {
      expect(transform.mode).toBe(TransformMode.SCIENTIFIC);
    });

    it('should transform answer to scientific question', async () => {
      const sourceNode = NodeBuilder.createAnswer('식물의 성장에 빛이 미치는 영향');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.SCIENTIFIC,
        options: {}
      });

      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toBeTruthy();
      expect(result.edge.transform).toBe(TransformMode.SCIENTIFIC);
      expect(result.edge.from).toBe(sourceNode.id);
      expect(result.edge.to).toBe(result.targetNode.id);
    });

    it('should transform question to scientific question', async () => {
      const sourceNode = NodeBuilder.createQuestion('물의 끓는점에 압력이 미치는 영향은?');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.SCIENTIFIC,
        options: {}
      });

      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toBeTruthy();
      expect(result.edge.transform).toBe(TransformMode.SCIENTIFIC);
    });

    it('should respect target node type option', async () => {
      const sourceNode = NodeBuilder.createQuestion('과학 실험의 중요성은?');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.SCIENTIFIC,
        options: { targetNodeType: NodeType.ANSWER }
      });

      expect(result.targetNode.type).toBe(NodeType.ANSWER);
      expect(result.edge.metadata?.targetType).toBe(NodeType.ANSWER);
    });
  });

  describe('transformMultiple', () => {
    it('should generate multiple scientific questions', async () => {
      const sourceNode = NodeBuilder.createAnswer('실험 설계의 원칙');
      
      const result = await transform.transformMultiple({
        sourceNode,
        mode: TransformMode.SCIENTIFIC,
        options: { count: 3 }
      });

      expect(result.targetNodes).toHaveLength(3);
      expect(result.edges).toHaveLength(3);
      
      result.targetNodes.forEach(node => {
        expect(node.type).toBe(NodeType.QUESTION);
        expect(node.content).toBeTruthy();
      });

      result.edges.forEach(edge => {
        expect(edge.transform).toBe(TransformMode.SCIENTIFIC);
        expect(edge.from).toBe(sourceNode.id);
      });
    });
  });
});