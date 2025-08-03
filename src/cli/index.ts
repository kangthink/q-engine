#!/usr/bin/env node

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import { 
  QEngine, 
  NodeModel, 
  MockLLMProvider,
  OpenAIProvider,
  LLMProvider,
  TransformMode, 
  NodeType,
  MatrixLevel,
  MatrixDirection,
  MultiTransformResult,
  TypeDetector,
  AnswerLength,
  AnswerOptions
} from '../index';

const program = new Command();

// package.json에서 버전 읽기
const packagePath = path.join(__dirname, '../../package.json');
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf-8'));
const version = packageJson.version;

// LLM Provider 생성 함수 (CLI에서만 환경변수 사용)
function createLLMProvider(): LLMProvider {
  const openaiApiKey = process.env.OPENAI_API_KEY;
  
  if (openaiApiKey) {
    console.log('✅ OpenAI API 키가 감지되었습니다. OpenAI Provider를 사용합니다.');
    return new OpenAIProvider({
      apiKey: openaiApiKey,
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7'),
      maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '1000'),
    });
  } else {
    console.log('ℹ️  OpenAI API 키가 없습니다. Mock Provider를 사용합니다.');
    console.log('💡 실제 AI 응답을 받으려면 환경변수 OPENAI_API_KEY를 설정하세요.');
    return new MockLLMProvider();
  }
}

program
  .name('q-engine')
  .description('생각을 자극하는 질문답변을 생성하는 엔진')
  .version(version);

program
  .command('transform <content>')
  .description('지정된 모드를 사용하여 질문 또는 답변을 변환')
  .option('-m, --mode <mode>', '변환 모드 (5w1h, socratic, matrix, scientific, answer)', '5w1h')
  .option('-t, --type <type>', '입력 타입 (question, answer, auto)', 'auto')
  .option('--target-type <type>', '대상 노드 타입 (question, answer)')
  .option('--matrix-level <level>', 'Matrix 모드의 레벨 (1-5)', '2')
  .option('--matrix-direction <direction>', 'Matrix 방향 (focused, context, applied, critical)', 'focused')
  .option('--answer-length <length>', '답변 길이 (short, medium, long, detailed)', 'medium')
  .option('--answer-tone <tone>', '답변 톤 (formal, casual, academic, simple)', 'formal')
  .option('--include-examples', '답변에 예시 포함')
  .option('-n, --count <count>', '생성할 질문/답변 개수', '1')
  .action(async (content, options) => {
    try {
      const llmProvider = createLLMProvider();
      const engine = new QEngine({ llmProvider });
      await engine.initialize();

      // Determine source node type
      let sourceNodeType: NodeType;
      if (options.type === 'auto') {
        const analysis = TypeDetector.analyzeType(content);
        sourceNodeType = analysis.type;
        console.log(`🤖 자동 감지: "${content}" → ${sourceNodeType === NodeType.QUESTION ? '질문' : '답변/진술'} (${analysis.reason}, 신뢰도: ${Math.round(analysis.confidence * 100)}%)`);
      } else {
        sourceNodeType = options.type === 'question' ? NodeType.QUESTION : NodeType.ANSWER;
      }

      // Create source node
      const sourceNode = sourceNodeType === NodeType.QUESTION
        ? NodeModel.createQuestion(content)
        : NodeModel.createAnswer(content);

      // Map mode string to enum
      const modeMap: Record<string, TransformMode> = {
        '5w1h': TransformMode.FIVE_W_ONE_H,
        'socratic': TransformMode.SOCRATIC,
        'matrix': TransformMode.MATRIX,
        'scientific': TransformMode.SCIENTIFIC,
        'answer': TransformMode.ANSWER,
      };

      const mode = modeMap[options.mode.toLowerCase()];
      if (!mode) {
        console.error(`❌ 잘못된 모드: ${options.mode}`);
        process.exit(1);
      }

      // Prepare transform options
      const transformOptions: any = {
        count: parseInt(options.count)
      };
      
      if (options.targetType) {
        transformOptions.targetNodeType = options.targetType.toUpperCase() as NodeType;
      }

      if (mode === TransformMode.MATRIX) {
        const directionMap: Record<string, MatrixDirection> = {
          'focused': MatrixDirection.FOCUSED,
          'context': MatrixDirection.CONTEXT,
          'applied': MatrixDirection.APPLIED,
          'critical': MatrixDirection.CRITICAL,
        };

        transformOptions.matrixOptions = {
          level: parseInt(options.matrixLevel) as MatrixLevel,
          direction: directionMap[options.matrixDirection.toLowerCase()] || MatrixDirection.FOCUSED,
        };
      }

      if (mode === TransformMode.ANSWER) {
        const lengthMap: Record<string, AnswerLength> = {
          'short': AnswerLength.SHORT,
          'medium': AnswerLength.MEDIUM,
          'long': AnswerLength.LONG,
          'detailed': AnswerLength.DETAILED,
        };

        transformOptions.answerOptions = {
          length: lengthMap[options.answerLength.toLowerCase()] || AnswerLength.MEDIUM,
          tone: options.answerTone || 'formal',
          includeExamples: !!options.includeExamples,
        } as AnswerOptions;
      }

      console.log('\\n🔄 변환 중...');

      // Use multiple transform if count > 1
      if (parseInt(options.count) > 1) {
        const result = await engine.transformMultiple(sourceNode, mode, transformOptions);
        
        // Display JSON output
        const output = {
          source: {
            id: sourceNode.id,
            type: sourceNode.type,
            content: sourceNode.content
          },
          results: result.targetNodes.map(node => ({
            id: node.id,
            type: node.type,
            content: node.content
          })),
          edges: result.edges.map(edge => ({
            id: edge.id,
            from: edge.from,
            to: edge.to,
            transform: edge.transform,
            metadata: edge.metadata
          })),
          count: result.targetNodes.length,
          transform_mode: mode
        };
        
        console.log('\\n' + JSON.stringify(output, null, 2));
      } else {
        const result = await engine.transform(sourceNode, mode, transformOptions);

        // Display JSON output
        const output = {
          source: {
            id: sourceNode.id,
            type: sourceNode.type,
            content: sourceNode.content
          },
          result: {
            id: result.targetNode.id,
            type: result.targetNode.type,
            content: result.targetNode.content
          },
          edge: {
            id: result.edge.id,
            from: result.edge.from,
            to: result.edge.to,
            transform: result.edge.transform,
            metadata: result.edge.metadata
          },
          transform_mode: mode
        };
        
        console.log('\\n' + JSON.stringify(output, null, 2));
      }
    } catch (error) {
      console.error('❌ 오류:', error);
      process.exit(1);
    }
  });

program
  .command('chain <content>')
  .description('여러 변환을 순차적으로 적용')
  .option('-m, --modes <modes>', '쉼표로 구분된 모드 목록', '5w1h,socratic')
  .option('-t, --type <type>', '입력 타입 (question, answer, auto)', 'auto')
  .action(async (content, options) => {
    try {
      const llmProvider = createLLMProvider();
      const engine = new QEngine({ llmProvider });
      await engine.initialize();

      // Determine source node type
      let sourceNodeType: NodeType;
      if (options.type === 'auto') {
        const analysis = TypeDetector.analyzeType(content);
        sourceNodeType = analysis.type;
        console.log(`🤖 자동 감지: "${content}" → ${sourceNodeType === NodeType.QUESTION ? '질문' : '답변/진술'} (${analysis.reason}, 신뢰도: ${Math.round(analysis.confidence * 100)}%)`);
      } else {
        sourceNodeType = options.type === 'question' ? NodeType.QUESTION : NodeType.ANSWER;
      }

      // Create source node
      const sourceNode = sourceNodeType === NodeType.QUESTION
        ? NodeModel.createQuestion(content)
        : NodeModel.createAnswer(content);

      // Parse modes
      const modeStrings = options.modes.split(',');
      const modeMap: Record<string, TransformMode> = {
        '5w1h': TransformMode.FIVE_W_ONE_H,
        'socratic': TransformMode.SOCRATIC,
        'matrix': TransformMode.MATRIX,
        'scientific': TransformMode.SCIENTIFIC,
        'answer': TransformMode.ANSWER,
      };

      const modes = modeStrings.map((m: string) => {
        const mode = modeMap[m.trim().toLowerCase()];
        if (!mode) {
          throw new Error(`잘못된 모드: ${m}`);
        }
        return mode;
      });

      // Perform chain transformation
      console.log('\\n🔗 연쇄 변환 시작...');
      const results = await engine.transformChain(sourceNode, modes);

      // Display results
      console.log(`\\n📝 초기: ${sourceNode.content}`);
      
      results.forEach((result: any, index: number) => {
        console.log(`\\n✨ --- 단계 ${index + 1} (${result.edge.transform}) ---`);
        console.log(`${result.targetNode.type === 'QUESTION' ? '질문' : '답변'}: ${result.targetNode.content}`);
      });
    } catch (error) {
      console.error('❌ 오류:', error);
      process.exit(1);
    }
  });

program
  .command('export <filename>')
  .description('현재 그래프를 JSON 파일로 내보내기')
  .action(async (filename) => {
    try {
      const llmProvider = createLLMProvider();
      const engine = new QEngine({ llmProvider });
      const graph = engine.exportGraph();
      
      if (graph.nodes.length === 0) {
        console.log('📭 내보낼 데이터가 없습니다. 먼저 일부 변환을 실행하세요.');
        return;
      }

      const outputPath = path.resolve(filename);
      fs.writeFileSync(outputPath, JSON.stringify(graph, null, 2));
      
      console.log(`✅ ${graph.nodes.length}개 노드와 ${graph.edges.length}개 엣지를 ${outputPath}로 내보냈습니다.`);
    } catch (error) {
      console.error('❌ 오류:', error);
      process.exit(1);
    }
  });

program
  .command('import <filename>')
  .description('JSON 파일에서 그래프 가져오기')
  .action(async (filename) => {
    try {
      const llmProvider = createLLMProvider();
      const engine = new QEngine({ llmProvider });
      
      const inputPath = path.resolve(filename);
      const data = fs.readFileSync(inputPath, 'utf-8');
      const graph = JSON.parse(data);
      
      engine.importGraph(graph);
      
      console.log(`✅ ${graph.nodes.length}개 노드와 ${graph.edges.length}개 엣지를 ${inputPath}에서 가져왔습니다.`);
    } catch (error) {
      console.error('❌ 오류:', error);
      process.exit(1);
    }
  });

program
  .command('config')
  .description('환경변수 설정 가이드')
  .action(() => {
    console.log(`
🔧 Q-Engine 환경변수 설정 가이드

OpenAI API 사용을 위한 환경변수:
  OPENAI_API_KEY=your_api_key_here           (필수)
  OPENAI_MODEL=gpt-3.5-turbo                 (선택, 기본값: gpt-3.5-turbo)
  OPENAI_TEMPERATURE=0.7                     (선택, 기본값: 0.7)
  OPENAI_MAX_TOKENS=1000                     (선택, 기본값: 1000)

설정 예시:
  export OPENAI_API_KEY="sk-..."
  export OPENAI_MODEL="gpt-4"
  export OPENAI_TEMPERATURE="0.9"
  
또는 .env 파일을 사용할 수 있습니다:
  echo "OPENAI_API_KEY=your_api_key_here" > .env

💡 환경변수가 설정되지 않으면 Mock Provider가 사용됩니다.
`);
  });

// Add examples command
program
  .command('examples')
  .description('사용 예제 보기')
  .action(() => {
    console.log(`
🚀 Q-Engine 사용 예제

1. 기본 변환 (단일):
   $ q-engine transform "인공지능이란 무엇인가?" --mode socratic

2. 다중 질문 생성:
   $ q-engine transform "인공지능의 윤리" --mode socratic -n 5

3. Matrix 모드 (여러 개):
   $ q-engine transform "머신러닝은 어떻게 작동하나요?" --mode matrix --matrix-level 3 --matrix-direction context -n 3

4. 육하원칙 다중 생성:
   $ q-engine transform "기후변화 문제" --mode 5w1h -n 6

5. 과학적 질문법 (Scientific Method):
   $ q-engine transform "식물의 성장에 빛이 미치는 영향" --mode scientific -n 6

6. 답변 생성 (짧게):
   $ q-engine transform "인공지능이란 무엇인가?" --mode answer --answer-length short

7. 답변 생성 (상세히, 예시 포함):
   $ q-engine transform "머신러닝의 원리는?" --mode answer --answer-length detailed --answer-tone academic --include-examples

8. 답변 생성 (여러 개):
   $ q-engine transform "블록체인 기술이란?" --mode answer --answer-length medium -n 3

9. 연쇄 변환:
   $ q-engine chain "의식이란 무엇인가?" --modes "5w1h,socratic,scientific,answer"

10. 환경변수 설정 확인:
    $ q-engine config

11. 내보내기 및 가져오기:
    $ q-engine export graph.json
    $ q-engine import graph.json

💡 팁: 
- OpenAI API 키를 설정하면 실제 AI 응답을 받을 수 있습니다!
- 결과는 JSON 형태로 출력되어 디버깅과 후처리가 쉽습니다!
`);
  });

program.parse(process.argv);