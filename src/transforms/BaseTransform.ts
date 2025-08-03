import { Transform, TransformContext, TransformResult, MultiTransformResult, TransformMode, Node, NodeType } from '../types';
import { NodeBuilder } from '../models/Node';
import { EdgeBuilder } from '../models/Edge';
import { PromptManager } from '../prompts/PromptManager';
import { LLMProvider } from '../types';

export abstract class BaseTransform implements Transform {
  abstract mode: TransformMode;
  protected promptManager: PromptManager;
  protected llmProvider: LLMProvider;
  
  // 각 Transform의 기본 타겟 타입 (하위 클래스에서 오버라이드 가능)
  protected defaultTargetType: NodeType = NodeType.QUESTION;

  constructor(llmProvider: LLMProvider, promptManager: PromptManager) {
    this.llmProvider = llmProvider;
    this.promptManager = promptManager;
  }

  abstract transform(context: TransformContext): Promise<TransformResult>;

  async transformMultiple(context: TransformContext): Promise<MultiTransformResult> {
    const { sourceNode, options } = context;
    const count = options?.count || 3;
    const targetNodeType = options?.targetNodeType || this.defaultTargetType;

    // Get or create prompt template
    const promptTemplate = this.promptManager.getPrompt(this.mode) || 
      this.promptManager.getDefaultPrompt(this.mode);
    
    // Build prompt for multiple generation
    const targetTypeKorean = targetNodeType === NodeType.QUESTION ? '질문' : '답변';
    const prompt = this.buildMultiplePrompt(promptTemplate.template, {
      content: sourceNode.content,
      targetType: targetTypeKorean,
      count: count,
      ...options
    });

    // Generate content using LLM
    const generatedContent = await this.generateContent(prompt);
    
    // Parse multiple results
    const contents = this.parseMultipleResults(generatedContent);
    
    // Create nodes and edges
    const targetNodes: Node[] = [];
    const edges: EdgeBuilder[] = [];

    contents.forEach(content => {
      const targetNode = targetNodeType === NodeType.QUESTION
        ? NodeBuilder.createQuestion(content.trim())
        : NodeBuilder.createAnswer(content.trim());

      const edge = new EdgeBuilder(
        sourceNode.id,
        targetNode.id,
        this.mode,
        {
          transformedAt: new Date(),
          sourceType: sourceNode.type,
          targetType: targetNodeType,
        }
      );

      targetNodes.push(targetNode);
      edges.push(edge);
    });

    return {
      targetNodes,
      edges,
    };
  }

  protected async generateContent(prompt: string): Promise<string> {
    return await this.llmProvider.generateResponse(prompt);
  }

  protected createTransformResult(
    sourceNode: Node,
    generatedContent: string,
    targetNodeType: NodeType = NodeType.QUESTION
  ): TransformResult {
    const targetNode = targetNodeType === NodeType.QUESTION
      ? NodeBuilder.createQuestion(generatedContent)
      : NodeBuilder.createAnswer(generatedContent);

    const edge = new EdgeBuilder(
      sourceNode.id,
      targetNode.id,
      this.mode,
      {
        transformedAt: new Date(),
        sourceType: sourceNode.type,
        targetType: targetNodeType,
      }
    );

    return {
      targetNode,
      edge,
    };
  }

  protected buildPrompt(template: string, variables: Record<string, any>): string {
    let prompt = template;
    
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      prompt = prompt.replace(new RegExp(placeholder, 'g'), String(value));
    });

    return prompt;
  }

  protected buildMultiplePrompt(template: string, variables: Record<string, any>): string {
    return this.buildPrompt(template, variables);
  }

  protected parseMultipleResults(content: string): string[] {
    // 번호가 매겨진 리스트 파싱 (1. 2. 3. 또는 1) 2) 3) 형식)
    const numbered = content.match(/^\d+[.)]\s*(.+)$/gm);
    if (numbered && numbered.length > 1) {
      return numbered.map(line => line.replace(/^\d+[.)]\s*/, '').trim());
    }

    // 줄바꿈으로 구분된 경우 - 빈 줄과 구분자는 제외
    const lines = content.split('\n')
      .map(line => line.trim())
      .filter(line => {
        if (line.length === 0) return false;
        if (line.match(/^[\d\-\*\.•]\s*$/)) return false;
        if (line.match(/^-+$/)) return false;
        if (line.match(/^\*+$/)) return false;
        return true;
      });
    
    // 각 줄이 유효한 질문/답변인지 확인
    const validLines = lines.filter(line => {
      // 너무 짧은 텍스트는 제외
      if (line.length < 3) return false;
      // 단순 구분자는 제외
      if (line.match(/^[\d\-\*\.•\s]+$/)) return false;
      return true;
    });
    
    if (validLines.length > 1) {
      return validLines;
    }

    // 단일 결과인 경우 - 여러 질문이 하나의 텍스트에 들어있을 수 있음
    const singleContent = content.trim();
    
    // 질문 패턴으로 분리 시도 (? 로 끝나는 문장들)
    const questionPattern = /[^?]*\?/g;
    const questions = singleContent.match(questionPattern);
    if (questions && questions.length > 1) {
      return questions.map(q => q.trim()).filter(q => q.length > 3);
    }

    // 문장 단위로 분리 시도 (. 또는 ? 또는 ! 로 끝나는 문장들)
    const sentencePattern = /[^.!?]*[.!?]/g;
    const sentences = singleContent.match(sentencePattern);
    if (sentences && sentences.length > 1) {
      return sentences.map(s => s.trim()).filter(s => s.length > 3);
    }

    return [singleContent];
  }
}