import { AnswerTransform } from '../AnswerTransform';
import { MockLLMProvider } from '../../providers/MockLLMProvider';
import { PromptManager } from '../../prompts/PromptManager';
import { NodeModel } from '../../models/Node';
import { TransformMode, NodeType, AnswerLength } from '../../types';

describe('AnswerTransform', () => {
  let answerTransform: AnswerTransform;
  let mockLLMProvider: MockLLMProvider;
  let promptManager: PromptManager;

  beforeEach(() => {
    mockLLMProvider = new MockLLMProvider();
    promptManager = new PromptManager();
    answerTransform = new AnswerTransform(mockLLMProvider, promptManager);
  });

  describe('transform', () => {
    it('should generate answer from question with default options', async () => {
      const questionNode = NodeModel.createQuestion('인공지능이란 무엇인가?');
      
      const result = await answerTransform.transform({
        sourceNode: questionNode,
        mode: TransformMode.ANSWER,
      });

      expect(result.targetNode.type).toBe(NodeType.ANSWER);
      expect(result.targetNode.content).toContain('Mock 답변');
      expect(result.edge.transform).toBe(TransformMode.ANSWER);
      expect(result.edge.from).toBe(questionNode.id);
      expect(result.edge.to).toBe(result.targetNode.id);
    });

    it('should generate answer with short length', async () => {
      const questionNode = NodeModel.createQuestion('인공지능이란 무엇인가?');
      
      const result = await answerTransform.transform({
        sourceNode: questionNode,
        mode: TransformMode.ANSWER,
        options: {
          answerOptions: {
            length: AnswerLength.SHORT,
            tone: 'simple'
          }
        }
      });

      expect(result.targetNode.type).toBe(NodeType.ANSWER);
      expect(result.targetNode.content).toBeDefined();
    });

    it('should generate answer with detailed length and examples', async () => {
      const questionNode = NodeModel.createQuestion('머신러닝의 원리는?');
      
      const result = await answerTransform.transform({
        sourceNode: questionNode,
        mode: TransformMode.ANSWER,
        options: {
          answerOptions: {
            length: AnswerLength.DETAILED,
            tone: 'academic',
            includeExamples: true
          }
        }
      });

      expect(result.targetNode.type).toBe(NodeType.ANSWER);
      expect(result.targetNode.content).toBeDefined();
      expect(result.edge.metadata).toMatchObject({
        sourceType: NodeType.QUESTION,
        targetType: NodeType.ANSWER
      });
    });
  });

  describe('transformMultiple', () => {
    it('should generate multiple answers with different perspectives', async () => {
      const questionNode = NodeModel.createQuestion('블록체인이란?');
      
      const result = await answerTransform.transformMultiple({
        sourceNode: questionNode,
        mode: TransformMode.ANSWER,
        options: {
          count: 3,
          answerOptions: {
            length: AnswerLength.MEDIUM,
            tone: 'casual'
          }
        }
      });

      expect(result.targetNodes.length).toBeGreaterThan(0);
      expect(result.edges.length).toBeGreaterThan(0);
      
      result.targetNodes.forEach(node => {
        expect(node.type).toBe(NodeType.ANSWER);
        expect(node.content).toBeDefined();
      });

      result.edges.forEach(edge => {
        expect(edge.transform).toBe(TransformMode.ANSWER);
        expect(edge.from).toBe(questionNode.id);
      });
    });
  });

  describe('length adjustment', () => {
    it('should handle different answer lengths appropriately', async () => {
      const questionNode = NodeModel.createQuestion('테스트 질문');
      
      // Test short length
      const shortResult = await answerTransform.transform({
        sourceNode: questionNode,
        mode: TransformMode.ANSWER,
        options: {
          answerOptions: {
            length: AnswerLength.SHORT
          }
        }
      });

      // Test long length
      const longResult = await answerTransform.transform({
        sourceNode: questionNode,
        mode: TransformMode.ANSWER,
        options: {
          answerOptions: {
            length: AnswerLength.LONG
          }
        }
      });

      expect(shortResult.targetNode.content).toBeDefined();
      expect(longResult.targetNode.content).toBeDefined();
    });
  });
});