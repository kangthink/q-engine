import { EdgeModel } from '../Edge';

describe('EdgeModel', () => {
  describe('constructor', () => {
    it('should create an edge with the correct properties', () => {
      const edge = new EdgeModel('node1', 'node2', 'SOCRATIC');
      
      expect(edge.id).toBeDefined();
      expect(edge.from).toBe('node1');
      expect(edge.to).toBe('node2');
      expect(edge.transform).toBe('SOCRATIC');
      expect(edge.createdAt).toBeInstanceOf(Date);
    });

    it('should create an edge with metadata', () => {
      const metadata = { confidence: 0.9, category: 'deep-thinking' };
      const edge = new EdgeModel('node1', 'node2', 'MATRIX', metadata);
      
      expect(edge.metadata).toEqual(metadata);
    });
  });

  describe('toJSON', () => {
    it('should return a plain object representation', () => {
      const edge = new EdgeModel('from-id', 'to-id', 'FIVE_W_ONE_H');
      const json = edge.toJSON();
      
      expect(json).toEqual({
        id: edge.id,
        from: 'from-id',
        to: 'to-id',
        transform: 'FIVE_W_ONE_H',
        metadata: undefined,
        createdAt: edge.createdAt,
      });
    });

    it('should include metadata in JSON representation', () => {
      const metadata = { level: 3 };
      const edge = new EdgeModel('a', 'b', 'MATRIX', metadata);
      const json = edge.toJSON();
      
      expect(json.metadata).toEqual(metadata);
    });
  });
});