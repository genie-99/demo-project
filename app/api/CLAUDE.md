# API (`app/api/`)

## 구조

- `app/api/analyze/route.ts`: `POST /api/analyze`, body `{ transcript }` → OpenAI Responses API `client.responses.parse` + `zodTextFormat(AnalysisSchema, "chat_analysis")` → 파싱된 결과를 그대로 JSON 반환
- `lib/schema.ts`의 `.describe()` 문자열은 route의 `INSTRUCTIONS`와 함께 LLM 프롬프트의 일부. 필드를 추가·변경하면 `app/page.tsx`의 결과 카드와 `sample/analysis.json`도 함께 수정 (`lib/schema.test.ts`가 고정 응답과 스키마 불일치를 잡음)
- 에러 응답 형식: `Response.json({ error: "<한국어 메시지>" }, { status })` — 클라이언트가 `data.error`를 그대로 화면에 표시
- OpenAI 클라이언트는 키 확인 뒤 요청 안에서 생성 — 모듈 최상단으로 올리지 말 것 (키가 없으면 생성자가 예외를 던져 한국어 안내 대신 모듈 로드가 실패함)
- mock 모드: `ANALYZE_MOCK=1`(개발 전용, production에서는 무시)이면 `sample/analysis.json`을 `x-analyze-mock: 1` 헤더와 함께 반환. `scripts/dev.sh mock`으로 켬

## 고정값 (임의로 바꾸지 말 것)

- LLM은 OpenAI SDK(`openai`), 모델 ID `gpt-5.5` — 의도된 값. 다른 SDK·모델로 교체 제안 금지

## 환경 변수

- API 키는 `OPENAI_API_KEY ?? API_KEY` 순으로 읽음 (`.env.example`에는 `API_KEY`만 있음)

## 검증

- `app/api/analyze/route.test.ts`: `responses.parse`만 mock하고 에러 클래스는 실제 SDK 것을 사용. 분기(상태 코드·에러 메시지)를 추가·변경하면 테스트 먼저 (TDD 가드)
- `sample/analysis.json`: `sample/chat.csv`에 대한 실제 gpt-5.5 응답 고정본. route 테스트와 mock 모드가 공유
- 실제 호출 확인은 `/smoke-analyze` (OpenAI 크레딧 소모, 사용자가 실행)
