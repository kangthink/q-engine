import { PromptTemplate, TransformMode } from '../types';
import * as fs from 'fs';
import * as path from 'path';

export class PromptManager {
  private prompts: Map<string, PromptTemplate> = new Map();
  private promptsDirectory: string;

  constructor(promptsDirectory?: string) {
    this.promptsDirectory = promptsDirectory || path.join(__dirname, 'templates');
  }

  async loadFromFile(filePath: string): Promise<void> {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const template = JSON.parse(content) as PromptTemplate;
      this.addPrompt(template);
    } catch (error) {
      throw new Error(`Failed to load prompt from file: ${filePath}`);
    }
  }

  async loadFromDirectory(directory?: string): Promise<void> {
    const dir = directory || this.promptsDirectory;
    
    if (!fs.existsSync(dir)) {
      return;
    }

    const files = fs.readdirSync(dir).filter(file => file.endsWith('.json'));
    
    for (const file of files) {
      await this.loadFromFile(path.join(dir, file));
    }
  }

  addPrompt(template: PromptTemplate): void {
    const key = this.generateKey(template.mode, template.id);
    this.prompts.set(key, template);
  }

  getPrompt(mode: TransformMode, id?: string): PromptTemplate | undefined {
    if (id) {
      return this.prompts.get(this.generateKey(mode, id));
    }
    
    // If no specific id, return the first prompt for the mode
    for (const [key, prompt] of this.prompts.entries()) {
      if (prompt.mode === mode) {
        return prompt;
      }
    }
    
    return undefined;
  }

  getDefaultPrompt(mode: TransformMode): PromptTemplate {
    const defaultPrompts = this.getDefaultPrompts();
    const prompt = defaultPrompts.find(p => p.mode === mode);
    
    if (!prompt) {
      throw new Error(`No default prompt found for mode: ${mode}`);
    }
    
    return prompt;
  }

  private generateKey(mode: TransformMode, id: string): string {
    return `${mode}:${id}`;
  }

  private getDefaultPrompts(): PromptTemplate[] {
    return [
      {
        id: 'default',
        mode: TransformMode.FIVE_W_ONE_H,
        template: `"{{content}}"에 대해 육하원칙(누가, 무엇을, 언제, 어디서, 왜, 어떻게)을 적용한 {{targetType}}{{count}}개를 생성하세요. 각 줄에 하나씩 질문만 작성하세요.`,
        variables: ['content', 'targetType', 'count'],
      },
      {
        id: 'default',
        mode: TransformMode.SOCRATIC,
        template: `"{{content}}"에 대해 소크라테스식 {{targetType}}{{count}}개를 생성하세요. 가정을 의심하고 더 깊은 사고를 유도하는 질문만 각 줄에 하나씩 작성하세요.`,
        variables: ['content', 'targetType', 'count'],
      },
      {
        id: 'default',
        mode: TransformMode.MATRIX,
        template: `"{{content}}"에 대해 Matrix 방법(레벨{{level}}, {{direction}})으로 {{targetType}}{{count}}개를 생성하세요. {{levelDescription}} {{directionDescription}} 질문만 각 줄에 하나씩 작성하세요.`,
        variables: ['content', 'targetType', 'count', 'level', 'levelDescription', 'direction', 'directionDescription'],
      },
    ];
  }
}