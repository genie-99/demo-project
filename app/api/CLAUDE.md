# API (`app/api/`)

## 구조

- `app/api/analyze/route.ts`: `POST /api/analyze`, body `{ transcript }` → OpenAI Responses API `client.responses.parse` + `zodTextFormat(AnalysisSchema, "chat_analysis")` → 파싱된 결과를 그대로 JSON 반환
- `lib/schema.ts`의 `.describe()` 문자열은 route의 `INSTRUCTIONS`와 함께 LLM 프롬프트의 일부. 필드를 추가·변경하면 `app/page.tsx`의 결과 카드도 함께 수정
- 에러 응답 형식: `Response.json({ error: "<한국어 메시지>" }, { status })` — 클라이언트가 `data.error`를 그대로 화면에 표시

## 고정값 (임의로 바꾸지 말 것)

- LLM은 OpenAI SDK(`openai`), 모델 ID `gpt-5.5` — 의도된 값. 다른 SDK·모델로 교체 제안 금지

## 환경 변수

- API 키는 `OPENAI_API_KEY ?? API_KEY` 순으로 읽음 (`.env.example`에는 `API_KEY`만 있음)

## 검증

- 실제 호출 확인은 `/smoke-analyze` (OpenAI 크레딧 소모, 사용자가 실행)
