import OpenAI from 'openai';
import { LLMProvider } from '../types';

export interface OpenAIProviderConfig {
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export class OpenAIProvider implements LLMProvider {
  private openai: OpenAI;
  private model: string;
  private temperature: number;
  private maxTokens: number;

  constructor(config: OpenAIProviderConfig) {
    this.openai = new OpenAI({
      apiKey: config.apiKey,
    });
    this.model = config.model || 'gpt-3.5-turbo';
    this.temperature = config.temperature || 0.7;
    this.maxTokens = config.maxTokens || 1000;
  }

  async generateResponse(prompt: string): Promise<string> {
    try {
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: '당신은 생각을 자극하는 질문과 답변을 생성하는 전문가입니다. 사용자의 요청에 따라 육하원칙, 소크라테스식 문답법, 또는 Matrix 방법을 사용하여 응답하세요.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: this.temperature,
        max_tokens: this.maxTokens,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        throw new Error('OpenAI API에서 응답을 받지 못했습니다.');
      }

      return response.trim();
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`OpenAI API 호출 실패: ${error.message}`);
      }
      throw new Error('OpenAI API 호출 중 알 수 없는 오류가 발생했습니다.');
    }
  }

  // 설정 업데이트 메서드들
  setModel(model: string): void {
    this.model = model;
  }

  setTemperature(temperature: number): void {
    this.temperature = Math.max(0, Math.min(2, temperature)); // 0-2 범위로 제한
  }

  setMaxTokens(maxTokens: number): void {
    this.maxTokens = Math.max(1, maxTokens);
  }

  // 현재 설정 조회
  getConfig(): { model: string; temperature: number; maxTokens: number } {
    return {
      model: this.model,
      temperature: this.temperature,
      maxTokens: this.maxTokens,
    };
  }
}