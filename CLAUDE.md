# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

API(`app/api/`, OpenAI 호출, `lib/schema.ts`) 관련 지침: @app/api/CLAUDE.md

## 도구

- 세션 시작 시 상태 파악: `npm run doctor` (의존성, `.next/types`, `.env` 키 설정 여부(값은 숨김), dev 서버, git)
- dev 서버: `scripts/dev.sh start|mock|status|stop` — 떠 있으면 재사용, 없으면 띄우고 응답할 때까지 대기. 로그는 `.dev-server.log`
  - `mock`: `/api/analyze`가 OpenAI 대신 `sample/analysis.json` 반환 — 크레딧 없이 업로드→결과 카드 흐름 확인

## 검증

- 코드 수정 후: `npm run verify` (`.next/types` 없으면 `next typegen` → lint → tsc → test, 실패한 단계 출력만 표시)
- 테스트는 Vitest(node 환경):
  - `lib/chat.test.ts`: CSV 행 변환·transcript 생성(`lib/chat.ts`). 이 로직은 `page.tsx`에 다시 인라인하지 말 것 (smoke skill 스크립트도 import함)
  - `lib/schema.test.ts`, `app/api/analyze/route.test.ts`: 스키마와 API route (OpenAI는 mock) — @app/api/CLAUDE.md
- TDD 가드 훅: 짝이 되는 `*.test.ts`가 없는 `.ts`/`.tsx`는 Write/Edit이 차단됨 (`page.tsx`·`layout.tsx`·설정 파일 제외). 새 모듈은 테스트 파일부터
- Vitest는 4.x 유지 — 5.x는 `@types/node` ≥22를 요구해 현재 `^20`과 충돌

## 구조

- 흐름: `app/page.tsx`(클라이언트 컴포넌트)에서 Papa Parse로 CSV 파싱 → transcript 문자열 → `POST /api/analyze`

## 고정값 (임의로 바꾸지 말 것)

- CSV 형식: 헤더 1행(이름 무시) + 위치 기반 3열 `시간,보낸사람,메시지`. 3열을 넘는 부분은 메시지로 재결합. 예시 `sample/chat.csv`

## 주의

- Next.js 16은 학습 데이터와 API·규칙이 다름 — Next API를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 가이드 확인. `AGENTS.md`는 `next.config.ts`의 `agentRules: false`로 생성을 껐으니 다시 만들지 말 것
- Tailwind v4는 PostCSS 없이 `next.config.ts`의 Turbopack 로더(`@tailwindcss/turbopack`)로만 연결됨 — `--webpack`으로 실행하면 CSS가 처리되지 않음. `postcss.config`/`tailwind.config` 추가하지 말 것
- `.env`의 `PORT`는 Next가 무시함 — 포트 변경은 `next dev -p <port>`

## 규칙

- 코드 주석, UI 문구, 에러 메시지, LLM 프롬프트: 한국어
- 커밋 메시지: 영어
- 브랜치 없이 `main`에 직접 커밋
