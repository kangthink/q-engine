import { QEngine } from '../QEngine';
import { NodeModel } from '../../models/Node';
import { MockLLMProvider } from '../../providers/MockLLMProvider';
import { NodeType, TransformMode, MatrixLevel, MatrixDirection } from '../../types';

describe('QEngine', () => {
  let engine: QEngine;
  let mockLLMProvider: MockLLMProvider;

  beforeEach(() => {
    mockLLMProvider = new MockLLMProvider();
    engine = new QEngine({ llmProvider: mockLLMProvider });
  });

  describe('initialization', () => {
    it('should initialize without errors', async () => {
      await expect(engine.initialize()).resolves.not.toThrow();
    });
  });

  describe('transform', () => {
    it('should transform a question using 5W1H mode', async () => {
      const question = NodeModel.createQuestion('What is artificial intelligence?');
      
      const result = await engine.transform(question, TransformMode.FIVE_W_ONE_H);
      
      expect(result.targetNode).toBeDefined();
      expect(result.edge).toBeDefined();
      expect(result.edge.from).toBe(question.id);
      expect(result.edge.to).toBe(result.targetNode.id);
      expect(result.edge.transform).toBe(TransformMode.FIVE_W_ONE_H);
    });

    it('should transform using Socratic mode', async () => {
      const answer = NodeModel.createAnswer('AI는 컴퓨터 과학의 한 분야입니다.');
      
      const result = await engine.transform(answer, TransformMode.SOCRATIC);
      
      expect(result.targetNode.type).toBe(NodeType.QUESTION);
      expect(result.targetNode.content).toContain('가정');
    });

    it('should transform using Matrix mode with options', async () => {
      const question = NodeModel.createQuestion('How does machine learning work?');
      
      const result = await engine.transform(question, TransformMode.MATRIX, {
        matrixOptions: {
          level: MatrixLevel.APPLY_COMPARE,
          direction: MatrixDirection.CONTEXT,
        }
      });
      
      expect(result.edge.metadata?.matrixLevel).toBe(MatrixLevel.APPLY_COMPARE);
      expect(result.edge.metadata?.matrixDirection).toBe(MatrixDirection.CONTEXT);
    });

    it('should throw error for unsupported transform mode', async () => {
      const question = NodeModel.createQuestion('Test question');
      
      await expect(
        engine.transform(question, 'INVALID_MODE' as TransformMode)
      ).rejects.toThrow('Transform mode not supported');
    });
  });

  describe('transformChain', () => {
    it('should apply multiple transforms in sequence', async () => {
      const question = NodeModel.createQuestion('What is consciousness?');
      const modes = [
        TransformMode.FIVE_W_ONE_H,
        TransformMode.SOCRATIC,
        TransformMode.MATRIX,
      ];
      
      const results = await engine.transformChain(question, modes);
      
      expect(results).toHaveLength(3);
      expect(results[0].edge.transform).toBe(TransformMode.FIVE_W_ONE_H);
      expect(results[1].edge.transform).toBe(TransformMode.SOCRATIC);
      expect(results[2].edge.transform).toBe(TransformMode.MATRIX);
      
      // Verify chain connection
      expect(results[1].edge.from).toBe(results[0].targetNode.id);
      expect(results[2].edge.from).toBe(results[1].targetNode.id);
    });
  });

  describe('node and edge management', () => {
    it('should store and retrieve nodes', async () => {
      const question = NodeModel.createQuestion('Test question');
      await engine.transform(question, TransformMode.SOCRATIC);
      
      const retrieved = engine.getNode(question.id);
      expect(retrieved).toEqual(question);
    });

    it('should get all nodes', async () => {
      const question = NodeModel.createQuestion('Question 1');
      await engine.transform(question, TransformMode.SOCRATIC);
      
      const nodes = engine.getAllNodes();
      expect(nodes.length).toBeGreaterThanOrEqual(2); // Source + generated
    });

    it('should get nodes by type', async () => {
      const question = NodeModel.createQuestion('Question');
      await engine.transform(question, TransformMode.FIVE_W_ONE_H, {
        targetNodeType: NodeType.ANSWER
      });
      
      const questions = engine.getNodesByType(NodeType.QUESTION);
      const answers = engine.getNodesByType(NodeType.ANSWER);
      
      expect(questions.length).toBeGreaterThanOrEqual(1);
      expect(answers.length).toBeGreaterThanOrEqual(1);
    });

    it('should get connected nodes', async () => {
      const q1 = NodeModel.createQuestion('First question');
      const result1 = await engine.transform(q1, TransformMode.SOCRATIC);
      const result2 = await engine.transform(result1.targetNode, TransformMode.MATRIX);
      
      const connected = engine.getConnectedNodes(result1.targetNode.id);
      
      expect(connected.incoming).toHaveLength(1);
      expect(connected.incoming[0].id).toBe(q1.id);
      expect(connected.outgoing).toHaveLength(1);
      expect(connected.outgoing[0].id).toBe(result2.targetNode.id);
    });
  });

  describe('graph import/export', () => {
    it('should export and import graph data', async () => {
      const question = NodeModel.createQuestion('Export test');
      await engine.transform(question, TransformMode.SOCRATIC);
      
      const exported = engine.exportGraph();
      expect(exported.nodes.length).toBeGreaterThanOrEqual(2);
      expect(exported.edges.length).toBeGreaterThanOrEqual(1);
      
      // Create new engine and import
      const newEngine = new QEngine({ llmProvider: mockLLMProvider });
      newEngine.importGraph(exported);
      
      const importedNode = newEngine.getNode(question.id);
      expect(importedNode).toEqual(question);
      expect(newEngine.getAllNodes()).toHaveLength(exported.nodes.length);
      expect(newEngine.getAllEdges()).toHaveLength(exported.edges.length);
    });
  });
});