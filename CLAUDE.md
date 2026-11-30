# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

API(`app/api/`, OpenAI 호출, `lib/schema.ts`) 관련 지침: @app/api/CLAUDE.md

## 검증

- 코드 수정 후: `npm run lint && npx tsc --noEmit && npm test`
- 테스트는 Vitest(node 환경), 순수 로직만 대상: CSV 행 변환·transcript 생성은 `lib/chat.ts` + `lib/chat.test.ts`. 이 로직은 `page.tsx`에 다시 인라인하지 말 것 (smoke skill 스크립트도 import함)
- Vitest는 4.x 유지 — 5.x는 `@types/node` ≥22를 요구해 현재 `^20`과 충돌
- `.next/`가 없는 새 클론에서는 `tsc` 전에 `npx next typegen` 실행 — `LayoutProps<"/">` 같은 전역 타입이 `.next/types`에 생성됨

## 구조

- 흐름: `app/page.tsx`(클라이언트 컴포넌트)에서 Papa Parse로 CSV 파싱 → transcript 문자열 → `POST /api/analyze`

## 고정값 (임의로 바꾸지 말 것)

- CSV 형식: 헤더 1행(이름 무시) + 위치 기반 3열 `시간,보낸사람,메시지`. 3열을 넘는 부분은 메시지로 재결합. 예시 `sample/chat.csv`

## 주의

- Tailwind v4는 PostCSS 없이 `next.config.ts`의 Turbopack 로더(`@tailwindcss/turbopack`)로만 연결됨 — `--webpack`으로 실행하면 CSS가 처리되지 않음. `postcss.config`/`tailwind.config` 추가하지 말 것
- `.env`의 `PORT`는 Next가 무시함 — 포트 변경은 `next dev -p <port>`

## 규칙

- 코드 주석, UI 문구, 에러 메시지, LLM 프롬프트: 한국어
- 커밋 메시지: 영어
- 브랜치 없이 `main`에 직접 커밋
