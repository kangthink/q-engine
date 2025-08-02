import { NodeModel } from '../Node';
import { NodeType } from '../../types';

describe('NodeModel', () => {
  describe('constructor', () => {
    it('should create a node with the correct properties', () => {
      const node = new NodeModel(NodeType.QUESTION, 'What is life?');
      
      expect(node.id).toBeDefined();
      expect(node.type).toBe(NodeType.QUESTION);
      expect(node.content).toBe('What is life?');
      expect(node.createdAt).toBeInstanceOf(Date);
      expect(node.updatedAt).toBeInstanceOf(Date);
    });

    it('should create a node with metadata', () => {
      const metadata = { category: 'philosophy', difficulty: 'hard' };
      const node = new NodeModel(NodeType.ANSWER, 'Life is...', metadata);
      
      expect(node.metadata).toEqual(metadata);
    });
  });

  describe('createQuestion', () => {
    it('should create a question node', () => {
      const question = NodeModel.createQuestion('Why is the sky blue?');
      
      expect(question.type).toBe(NodeType.QUESTION);
      expect(question.content).toBe('Why is the sky blue?');
    });
  });

  describe('createAnswer', () => {
    it('should create an answer node', () => {
      const answer = NodeModel.createAnswer('The sky is blue because...');
      
      expect(answer.type).toBe(NodeType.ANSWER);
      expect(answer.content).toBe('The sky is blue because...');
    });
  });

  describe('update', () => {
    it('should update node content', (done) => {
      const node = new NodeModel(NodeType.QUESTION, 'Initial question');
      const originalUpdatedAt = node.updatedAt;
      
      // Wait a bit to ensure timestamp difference
      setTimeout(() => {
        node.update('Updated question');
        
        expect(node.content).toBe('Updated question');
        expect(node.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
        done();
      }, 10);
    });

    it('should merge metadata when updating', () => {
      const node = new NodeModel(NodeType.QUESTION, 'Question', { a: 1, b: 2 });
      
      node.update('Updated', { b: 3, c: 4 });
      
      expect(node.metadata).toEqual({ a: 1, b: 3, c: 4 });
    });
  });

  describe('toJSON', () => {
    it('should return a plain object representation', () => {
      const node = new NodeModel(NodeType.QUESTION, 'Test question');
      const json = node.toJSON();
      
      expect(json).toEqual({
        id: node.id,
        type: NodeType.QUESTION,
        content: 'Test question',
        metadata: undefined,
        createdAt: node.createdAt,
        updatedAt: node.updatedAt,
      });
    });
  });
});