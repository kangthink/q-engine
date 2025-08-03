import { MatrixTransform } from '../MatrixTransform';
import { PromptManager } from '../../prompts/PromptManager';
import { MockLLMProvider } from '../../providers/MockLLMProvider';
import { NodeBuilder } from '../../models/Node';
import { TransformMode, NodeType, MatrixLevel, MatrixDirection } from '../../types';

describe('MatrixTransform', () => {
  let transform: MatrixTransform;
  let mockProvider: MockLLMProvider;
  let promptManager: PromptManager;

  beforeEach(() => {
    mockProvider = new MockLLMProvider();
    promptManager = new PromptManager();
    transform = new MatrixTransform(mockProvider, promptManager);
  });

  describe('transform', () => {
    it('should have MATRIX mode', () => {
      expect(transform.mode).toBe(TransformMode.MATRIX);
    });

    it('should transform with matrix options', async () => {
      const sourceNode = NodeBuilder.createAnswer('머신러닝의 원리');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.MATRIX,
        options: {
          matrixOptions: {
            level: MatrixLevel.UNDERSTAND_EXPLAIN,
            direction: MatrixDirection.FOCUSED
          }
        }
      });

      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toBeTruthy();
      expect(result.edge.transform).toBe(TransformMode.MATRIX);
      expect(result.edge.from).toBe(sourceNode.id);
      expect(result.edge.to).toBe(result.targetNode.id);
    });

    it('should use default matrix options when not provided', async () => {
      const sourceNode = NodeBuilder.createQuestion('인공지능이란 무엇인가?');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.MATRIX,
        options: {}
      });

      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toBeTruthy();
      expect(result.edge.transform).toBe(TransformMode.MATRIX);
    });

    it('should respect target node type option', async () => {
      const sourceNode = NodeBuilder.createQuestion('딥러닝의 한계는?');
      
      const result = await transform.transform({
        sourceNode,
        mode: TransformMode.MATRIX,
        options: { 
          targetNodeType: NodeType.ANSWER,
          matrixOptions: {
            level: MatrixLevel.EVALUATE_CREATE_CRITIQUE,
            direction: MatrixDirection.CRITICAL
          }
        }
      });

      expect(result.targetNode.type).toBe(NodeType.ANSWER);
      expect(result.edge.metadata?.targetType).toBe(NodeType.ANSWER);
    });
  });

  describe('transformMultiple', () => {
    it('should generate multiple matrix-based questions', async () => {
      const sourceNode = NodeBuilder.createAnswer('블록체인 기술');
      
      const result = await transform.transformMultiple({
        sourceNode,
        mode: TransformMode.MATRIX,
        options: { 
          count: 3,
          matrixOptions: {
            level: MatrixLevel.APPLY_COMPARE,
            direction: MatrixDirection.APPLIED
          }
        }
      });

      expect(result.targetNodes).toHaveLength(3);
      expect(result.edges).toHaveLength(3);
      
      result.targetNodes.forEach(node => {
        expect(node.type).toBe(NodeType.QUESTION);
        expect(node.content).toBeTruthy();
      });

      result.edges.forEach(edge => {
        expect(edge.transform).toBe(TransformMode.MATRIX);
        expect(edge.from).toBe(sourceNode.id);
      });
    });
  });

  describe('matrix level descriptions', () => {
    it('should handle different matrix levels', () => {
      const levels = [
        MatrixLevel.FACT_CHECK,
        MatrixLevel.UNDERSTAND_EXPLAIN,
        MatrixLevel.CAUSE_CONTEXT,
        MatrixLevel.APPLY_COMPARE,
        MatrixLevel.EVALUATE_CREATE_CRITIQUE
      ];

      levels.forEach(level => {
        expect(typeof level).toBe('number');
        expect(level).toBeGreaterThanOrEqual(1);
        expect(level).toBeLessThanOrEqual(5);
      });
    });
  });

  describe('matrix direction descriptions', () => {
    it('should handle different matrix directions', () => {
      const directions = [
        MatrixDirection.FOCUSED,
        MatrixDirection.CONTEXT,
        MatrixDirection.APPLIED,
        MatrixDirection.CRITICAL
      ];

      directions.forEach(direction => {
        expect(typeof direction).toBe('string');
        expect(direction).toBeTruthy();
      });
    });
  });
});