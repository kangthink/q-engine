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

  it('should include all 5W1H elements in response', async () => {
    const question = NodeModel.createQuestion('민주주의에 대해 설명하세요');
    
    const result = await transform.transform({
      sourceNode: question,
      mode: TransformMode.FIVE_W_ONE_H,
    });

    const content = result.targetNode.content;
    expect(content).toContain('누가');
    expect(content).toContain('무엇');
    expect(content).toContain('언제');
    expect(content).toContain('어디');
    expect(content).toContain('왜');
    expect(content).toContain('어떻게');
  });
});