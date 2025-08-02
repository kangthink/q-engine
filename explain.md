# Q-Engine 코드베이스 구조 설명

## 개요

Q-Engine은 생각을 자극하는 질문-답변 생성 엔진입니다. 주어진 내용을 다양한 변환 방법(육하원칙, 소크라테스 문답법, Matrix 방법)을 통해 새로운 질문이나 답변으로 변환하는 시스템입니다.

## 전체 아키텍처

```
Q-Engine
├── 코어 엔진 (QEngine)
├── 변환 시스템 (Transform System)
├── 프롬프트 관리 (Prompt Management)
├── LLM 제공자 (LLM Providers)
├── 그래프 모델 (Node/Edge Models)
└── CLI 인터페이스
```

## 모듈별 상세 분석

### 1. 코어 엔진 (`src/engine/QEngine.ts`)

**역할**: 전체 시스템의 중앙 관리자

**핵심 기능**:
- 변환 모드별 Transform 인스턴스 관리
- Node와 Edge의 생명주기 관리
- 단일/다중/연쇄 변환 실행
- 그래프 데이터 내보내기/가져오기

**의존성**:
- `PromptManager`: 프롬프트 템플릿 관리
- `Transform 구현체들`: 실제 변환 로직 수행
- `LLMProvider`: AI 모델과의 통신
- `Node/Edge 모델`: 데이터 구조

**인터페이스**:
```typescript
interface QEngineConfig {
  llmProvider: LLMProvider;
  promptsDirectory?: string;
}

class QEngine {
  async transform(sourceNode, mode, options?): Promise<TransformResult>
  async transformMultiple(sourceNode, mode, options?): Promise<MultiTransformResult>
  async transformChain(sourceNode, modes[], options[]?): Promise<TransformResult[]>
  getNode(id): Node | undefined
  getEdge(id): Edge | undefined
  exportGraph(): { nodes, edges }
  importGraph(data): void
}
```

### 2. 변환 시스템 (`src/transforms/`)

#### 기본 구조 (`BaseTransform.ts`)
**역할**: 모든 변환의 공통 기능 제공

**핵심 기능**:
- LLM과 PromptManager 공통 인터페이스
- 다중 결과 파싱 로직
- 프롬프트 템플릿 변수 치환
- Node/Edge 생성 헬퍼

**의존성**:
- `LLMProvider`: 실제 AI 모델 호출
- `PromptManager`: 템플릿 관리
- `NodeModel/EdgeModel`: 결과 객체 생성

#### 구체적 변환 구현체들

**FiveWOneHTransform** (육하원칙):
- 누가, 무엇을, 언제, 어디서, 왜, 어떻게의 관점으로 변환
- 기본적인 프롬프트 템플릿 사용

**SocraticTransform** (소크라테스 문답법):
- 가정을 의심하고 깊은 사고를 유도하는 질문 생성
- 비판적 사고를 촉진하는 방향

**MatrixTransform** (Matrix 방법):
- 5단계 레벨 × 4가지 방향의 매트릭스 사용
- 레벨: 사실확인 → 이해설명 → 원인맥락 → 적용비교 → 평가창의비판
- 방향: 직진, 확장, 응용, 비판

**공통 인터페이스**:
```typescript
interface Transform {
  mode: TransformMode;
  transform(context: TransformContext): Promise<TransformResult>;
  transformMultiple?(context: TransformContext): Promise<MultiTransformResult>;
}
```

### 3. 프롬프트 관리 (`src/prompts/PromptManager.ts`)

**역할**: AI 모델에 전달할 프롬프트 템플릿 관리

**핵심 기능**:
- JSON 파일에서 프롬프트 템플릿 로드
- 변환 모드별 기본 템플릿 제공
- 템플릿 변수 치환 지원

**의존성**:
- Node.js `fs` 모듈: 파일 시스템 접근
- `TransformMode` 열거형: 모드별 구분

**인터페이스**:
```typescript
interface PromptTemplate {
  id: string;
  mode: TransformMode;
  template: string;
  variables: string[];
}

class PromptManager {
  async loadFromDirectory(directory?): Promise<void>
  getPrompt(mode, id?): PromptTemplate | undefined
  getDefaultPrompt(mode): PromptTemplate
}
```

### 4. LLM 제공자 (`src/providers/`)

#### OpenAIProvider
**역할**: OpenAI API와의 실제 통신

**핵심 기능**:
- OpenAI Chat Completions API 호출
- 모델, 온도, 최대 토큰 설정 관리
- 한국어 시스템 메시지 적용

**의존성**:
- `openai` 패키지: OpenAI 공식 SDK
- 환경변수: API 키 및 설정값

#### MockLLMProvider
**역할**: 개발/테스트용 모의 AI 응답 제공

**핵심 기능**:
- 프롬프트 패턴 기반 응답 생성
- 5W1H, Socratic, Matrix 모드별 응답 로직
- 다중 결과 생성 지원

**공통 인터페이스**:
```typescript
interface LLMProvider {
  generateResponse(prompt: string): Promise<string>;
}
```

### 5. 그래프 모델 (`src/models/`)

#### NodeModel
**역할**: 질문/답변 데이터의 표현

**핵심 기능**:
- UUID 기반 고유 ID 생성
- 질문/답변 타입 구분
- 생성/수정 시간 자동 관리
- 메타데이터 지원

**의존성**:
- `uuid` 패키지: 고유 식별자 생성
- `NodeType` 열거형: 타입 구분

#### EdgeModel
**역할**: Node 간의 변환 관계 표현

**핵심 기능**:
- 소스-타겟 Node 연결
- 사용된 변환 모드 기록
- 변환 메타데이터 저장

**의존성**:
- `uuid` 패키지: 고유 식별자 생성

**공통 인터페이스**:
```typescript
interface Node {
  id: string;
  type: NodeType;
  content: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

interface Edge {
  id: string;
  from: string; // Node ID
  to: string; // Node ID
  transform: string; // Transform mode
  metadata?: Record<string, any>;
  createdAt: Date;
}
```

### 6. 타입 정의 (`src/types/index.ts`)

**역할**: 전체 시스템의 타입 안전성 보장

**핵심 정의**:
- `NodeType`: QUESTION, ANSWER
- `TransformMode`: FIVE_W_ONE_H, SOCRATIC, MATRIX
- `MatrixLevel`: 1-5 (사실확인 → 평가창의비판)
- `MatrixDirection`: FOCUSED, CONTEXT, APPLIED, CRITICAL
- 각종 인터페이스와 구조체

### 7. CLI 인터페이스 (`src/cli/index.ts`)

**역할**: 명령줄에서 Q-Engine 기능 사용

**핵심 기능**:
- `transform`: 단일/다중 변환 실행
- `chain`: 연쇄 변환 실행
- `export/import`: 그래프 데이터 저장/로드
- `config`: 환경변수 설정 가이드
- `examples`: 사용 예제 제공

**의존성**:
- `commander` 패키지: CLI 프레임워크
- Node.js `fs/path`: 파일 입출력
- 모든 Q-Engine 컴포넌트

## 데이터 흐름

```
1. CLI 명령 실행
   ↓
2. QEngine 인스턴스 생성 (LLMProvider와 함께)
   ↓
3. PromptManager 초기화 및 프롬프트 로드
   ↓
4. Transform 인스턴스들 등록
   ↓
5. 사용자 입력으로 Node 생성
   ↓
6. 해당 Transform의 transform() 메서드 호출
   ↓
7. PromptManager에서 템플릿 가져오기
   ↓
8. 템플릿에 변수 치환하여 프롬프트 생성
   ↓
9. LLMProvider로 AI 모델 호출
   ↓
10. 응답 파싱하여 새로운 Node(s) 생성
    ↓
11. 변환 관계를 나타내는 Edge 생성
    ↓
12. 결과를 QEngine에 저장 및 반환
    ↓
13. CLI에서 JSON 형태로 출력
```

## 의존성 그래프

### 외부 의존성
- `openai`: OpenAI API 통신
- `uuid`: 고유 식별자 생성
- `commander`: CLI 프레임워크
- TypeScript 관련: `typescript`, `@types/*`
- 테스팅: `jest`, `ts-jest`

### 내부 의존성
```
QEngine
├── PromptManager
├── Transform 구현체들
│   ├── BaseTransform
│   │   ├── LLMProvider 구현체들
│   │   ├── PromptManager
│   │   └── NodeModel/EdgeModel
│   └── 각종 타입 정의들
└── NodeModel/EdgeModel
    └── 타입 정의들

CLI
└── QEngine (모든 의존성 포함)
```

## 확장 포인트

1. **새로운 변환 모드 추가**:
   - `BaseTransform` 상속
   - `TransformMode` 열거형에 추가
   - `QEngine`의 `initializeTransforms()`에 등록

2. **새로운 LLM 제공자 추가**:
   - `LLMProvider` 인터페이스 구현
   - 필요시 CLI에서 설정 옵션 추가

3. **프롬프트 템플릿 커스터마이징**:
   - JSON 파일로 새 템플릿 생성
   - `PromptManager`가 자동으로 로드

4. **Node/Edge 메타데이터 확장**:
   - 기존 구조는 `Record<string, any>` 지원
   - 타입 안전성 위해 인터페이스 확장 가능

## 설계 원칙

1. **인터페이스 기반 설계**: 각 컴포넌트는 인터페이스를 통해 통신
2. **의존성 주입**: QEngine이 필요한 의존성을 주입받음
3. **단일 책임 원칙**: 각 클래스는 명확한 하나의 역할
4. **확장성**: 새로운 변환 모드나 LLM 제공자 쉽게 추가 가능
5. **타입 안전성**: TypeScript로 컴파일 타임 오류 방지

이 구조를 통해 Q-Engine은 유연하고 확장 가능한 질문-답변 생성 시스템을 제공합니다.