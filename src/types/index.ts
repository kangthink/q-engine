export enum NodeType {
  QUESTION = 'QUESTION',
  ANSWER = 'ANSWER',
}

export interface Node {
  id: string;
  type: NodeType;
  content: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface QuestionNode extends Node {
  type: NodeType.QUESTION;
}

export interface AnswerNode extends Node {
  type: NodeType.ANSWER;
}

export interface Edge {
  id: string;
  from: string; // Node ID
  to: string; // Node ID
  transform: string; // Transform mode identifier
  metadata?: Record<string, any>;
  createdAt: Date;
}

export enum TransformMode {
  FIVE_W_ONE_H = 'FIVE_W_ONE_H', // 육하원칙
  SOCRATIC = 'SOCRATIC', // 소크라테스
  MATRIX = 'MATRIX', // Matrix mode
}

export interface TransformContext {
  sourceNode: Node;
  mode: TransformMode;
  options?: Record<string, any>;
}

export interface TransformResult {
  targetNode: Node;
  edge: Edge;
}

export interface MultiTransformResult {
  targetNodes: Node[];
  edges: Edge[];
}

export interface Transform {
  mode: TransformMode;
  transform(context: TransformContext): Promise<TransformResult>;
  transformMultiple?(context: TransformContext): Promise<MultiTransformResult>;
}

export interface PromptTemplate {
  id: string;
  mode: TransformMode;
  template: string;
  variables: string[];
}

export interface LLMProvider {
  generateResponse(prompt: string): Promise<string>;
}

// Matrix mode specific types
export enum MatrixLevel {
  FACT_CHECK = 1, // 사실 확인
  UNDERSTAND_EXPLAIN = 2, // 이해·설명
  CAUSE_CONTEXT = 3, // 원인·맥락 파악
  APPLY_COMPARE = 4, // 적용·비교
  EVALUATE_CREATE_CRITIQUE = 5, // 평가·창의·비판
}

export enum MatrixDirection {
  FOCUSED = 'FOCUSED', // 직진 - 본문·대상 내부에 깊이 파고드는 질문
  CONTEXT = 'CONTEXT', // 확장 - 주변 문맥·관련 주제·유사 사례로 시야 확장
  APPLIED = 'APPLIED', // 응용 - 배운 개념을 새로운 상황·분야에 적용
  CRITICAL = 'CRITICAL', // 비판 - 한계·문제점·대안을 비판적 관점에서 제기
}

export interface MatrixOptions {
  level: MatrixLevel;
  direction: MatrixDirection;
}