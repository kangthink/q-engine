import { TransformContext, TransformResult, TransformMode, NodeType } from '../types';
import { BaseTransform } from './BaseTransform';

export class ScientificTransform extends BaseTransform {
  mode = TransformMode.SCIENTIFIC;

  async transform(context: TransformContext): Promise<TransformResult> {
    const { sourceNode, options } = context;
    
    // Scientific method typically generates questions to systematically investigate a topic
    const targetNodeType = options?.targetNodeType || this.defaultTargetType;
    
    // Get or create prompt template
    const promptTemplate = this.promptManager.getPrompt(this.mode) || 
      this.promptManager.getDefaultPrompt(this.mode);
    
    // Build prompt with variables
    const targetTypeKorean = targetNodeType === NodeType.QUESTION ? '질문' : '답변';
    const count = options?.count ? ` ${options.count}` : '';
    
    const prompt = this.buildPrompt(promptTemplate.template, {
      content: sourceNode.content,
      targetType: targetTypeKorean,
      count: count,
    });
    
    // Generate content using LLM
    const generatedContent = await this.generateContent(prompt);
    
    // Parse content to extract single result (first item if multiple)
    const parsedContent = this.extractSingleResult(generatedContent);
    
    // Create and return transform result
    return this.createTransformResult(sourceNode, parsedContent, targetNodeType);
  }

  /**
   * 다중 결과에서 첫 번째 결과만 추출
   */
  private extractSingleResult(content: string): string {
    const parsedResults = this.parseMultipleResults(content);
    return parsedResults.length > 0 ? parsedResults[0] : content.trim();
  }
}