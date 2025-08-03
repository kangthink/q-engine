import { SocraticTransform } from '../SocraticTransform';
import { PromptManager } from '../../prompts/PromptManager';
import { MockLLMProvider } from '../../providers/MockLLMProvider';
import { NodeBuilder } from '../../models/Node';
import { TransformMode, NodeType } from '../../types';

describe('SocraticTransform', () => {
  let transform: SocraticTransform;
  let mockProvider: MockLLMProvider;
  let promptManager: PromptManager;

  beforeEach(() => {
    mockProvider = new MockLLMProvider();
    promptManager = new PromptManager();
    transform = new SocraticTransform(mockProvider, promptManager);
  });

  describe('transform', () => {
    it('should have SOCRATIC mode', () => {
      expect(transform.mode).toBe(TransformMode.SOCRATIC);
    });

    it('should transform answer to socratic question', async () => {
      const sourceNode = NodeBuilder.createAnswer('인공지능의 윤리적 문제');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.SOCRATIC,
        options: {}
      });

      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toBeTruthy();
      expect(result.edge.transform).toBe(TransformMode.SOCRATIC);
      expect(result.edge.from).toBe(sourceNode.id);
      expect(result.edge.to).toBe(result.targetNode.id);
    });

    it('should transform question to socratic question', async () => {
      const sourceNode = NodeBuilder.createQuestion('진실이란 무엇인가?');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.SOCRATIC,
        options: {}
      });

      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toBeTruthy();
      expect(result.edge.transform).toBe(TransformMode.SOCRATIC);
    });

    it('should respect target node type option', async () => {
      const sourceNode = NodeBuilder.createQuestion('지식의 본질은?');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.SOCRATIC,
        options: { targetNodeType: NodeType.ANSWER }
      });

      expect(result.targetNode.type).toBe(NodeType.ANSWER);
      expect(result.edge.metadata?.targetType).toBe(NodeType.ANSWER);
    });
  });

  describe('transformMultiple', () => {
    it('should generate multiple socratic questions', async () => {
      const sourceNode = NodeBuilder.createAnswer('의식의 정의');
      
      const result = await transform.transformMultiple({
        sourceNode,
        mode: TransformMode.SOCRATIC,
        options: { count: 3 }
      });

      expect(result.targetNodes).toHaveLength(3);
      expect(result.edges).toHaveLength(3);
      
      result.targetNodes.forEach(node => {
        expect(node.type).toBe(NodeType.QUESTION);
        expect(node.content).toBeTruthy();
      });

      result.edges.forEach(edge => {
        expect(edge.transform).toBe(TransformMode.SOCRATIC);
        expect(edge.from).toBe(sourceNode.id);
      });
    });
  });
});