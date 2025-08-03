import { Edge } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class EdgeBuilder implements Edge {
  id: string;
  from: string;
  to: string;
  transform: string;
  metadata?: Record<string, any>;
  createdAt: Date;

  constructor(from: string, to: string, transform: string, metadata?: Record<string, any>) {
    this.id = uuidv4();
    this.from = from;
    this.to = to;
    this.transform = transform;
    this.metadata = metadata;
    this.createdAt = new Date();
  }

  toJSON(): Edge {
    return {
      id: this.id,
      from: this.from,
      to: this.to,
      transform: this.transform,
      metadata: this.metadata,
      createdAt: this.createdAt,
    };
  }
}

// Backward compatibility alias
export const EdgeModel = EdgeBuilder;