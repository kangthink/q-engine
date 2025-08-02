import { FiveWOneHTransform } from '../FiveWOneHTransform';
import { MockLLMProvider } from '../../providers/MockLLMProvider';
import { PromptManager } from '../../prompts/PromptManager';
import { NodeModel } from '../../models/Node';
import { TransformMode, NodeType } from '../../types';

describe('FiveWOneHTransform', () => {
  let transform: FiveWOneHTransform;
  let mockLLMProvider: MockLLMProvider;
  let promptManager: PromptManager;

  beforeEach(() => {
    mockLLMProvider = new MockLLMProvider();
    promptManager = new PromptManager();
    transform = new FiveWOneHTransform(mockLLMProvider, promptManager);
  });

  it('should have correct mode', () => {
    expect(transform.mode).toBe(TransformMode.FIVE_W_ONE_H);
  });

  it('should transform a question to an answer', async () => {
    const question = NodeModel.createQuestion('What is climate change?');
    
    const result = await transform.transform({
      sourceNode: question,
      mode: TransformMode.FIVE_W_ONE_H,
      options: { targetNodeType: NodeType.ANSWER }
    });

    expect(result.targetNode.type).toBe(NodeType.ANSWER);
    expect(result.targetNode.content).toContain('5W1H');
    expect(result.edge.transform).toBe(TransformMode.FIVE_W_ONE_H);
  });

  it('should transform an answer to a question by default', async () => {
    const answer = NodeModel.createAnswer('Climate change is the long-term warming of the planet.');
    
    const result = await transform.transform({
      sourceNode: answer,
      mode: TransformMode.FIVE_W_ONE_H,
    });

    expect(result.targetNode.type).toBe(NodeType.QUESTION);
  });

  it('should include all 5W1H elements in multiple response', async () => {
    const question = NodeModel.createQuestion('민주주의에 대해 설명하세요');
    
    const result = await transform.transformMultiple({
      sourceNode: question,
      mode: TransformMode.FIVE_W_ONE_H,
      options: { count: 6 }
    });

    // 다중 변환에서는 여러 질문이 생성되므로 전체 내용을 합쳐서 확인
    const allContent = result.targetNodes.map(node => node.content).join(' ');
    
    expect(result.targetNodes.length).toBeGreaterThan(1);
    expect(result.targetNodes[0].type).toBe(NodeType.QUESTION);
    
    // 5W1H 요소가 포함되어야 함 (전체 결과에서)
    expect(allContent).toContain('누가');
    expect(allContent).toContain('무엇');
    expect(allContent).toContain('언제');
  });

  it('should generate single question from transform', async () => {
    const question = NodeModel.createQuestion('민주주의에 대해 설명하세요');
    
    const result = await transform.transform({
      sourceNode: question,
      mode: TransformMode.FIVE_W_ONE_H,
    });

    expect(result.targetNode.type).toBe(NodeType.QUESTION);
    expect(result.targetNode.content).toBeTruthy();
    expect(result.edge.transform).toBe(TransformMode.FIVE_W_ONE_H);
  });
});