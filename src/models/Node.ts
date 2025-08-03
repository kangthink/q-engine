import { Node, NodeType, QuestionNode, AnswerNode } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class NodeBuilder implements Node {
  id: string;
  type: NodeType;
  content: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;

  constructor(type: NodeType, content: string, metadata?: Record<string, any>) {
    this.id = uuidv4();
    this.type = type;
    this.content = content;
    this.metadata = metadata;
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  static createQuestion(content: string, metadata?: Record<string, any>): QuestionNode {
    return new NodeBuilder(NodeType.QUESTION, content, metadata) as QuestionNode;
  }

  static createAnswer(content: string, metadata?: Record<string, any>): AnswerNode {
    return new NodeBuilder(NodeType.ANSWER, content, metadata) as AnswerNode;
  }

  update(content: string, metadata?: Record<string, any>): void {
    this.content = content;
    if (metadata) {
      this.metadata = { ...this.metadata, ...metadata };
    }
    this.updatedAt = new Date();
  }

  toJSON(): Node {
    return {
      id: this.id,
      type: this.type,
      content: this.content,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

// Backward compatibility alias
export const NodeModel = NodeBuilder;