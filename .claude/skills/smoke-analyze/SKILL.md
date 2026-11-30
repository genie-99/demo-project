---
name: smoke-analyze
description: dev 서버의 /api/analyze에 샘플 CSV를 실제로 보내 OpenAI 응답이 AnalysisSchema를 만족하는지 확인하는 end-to-end 스모크 테스트. OpenAI 크레딧을 소모함.
disable-model-invocation: true
argument-hint: "[csv 경로 — 기본값 sample/chat.csv]"
---

`/api/analyze`를 실제로 호출해 끝까지 동작하는지 확인한다. 모든 명령은 저장소 루트에서 실행하고, 임시 파일은 스크래치패드 디렉터리에 둔다.

1. **키 확인** — 값은 절대 출력하지 말 것:
   `grep -qE '^(OPENAI_API_KEY|API_KEY)=.+' .env && echo key-present`
   없으면 중단하고 `.env`에 키를 넣으라고 안내.

2. **요청 본문 생성** — `app/page.tsx`와 같은 파싱 로직. CSV 경로는 `$ARGUMENTS`, 비어 있으면 `sample/chat.csv`:
   `node --no-warnings .claude/skills/smoke-analyze/build-body.mjs <csv> <scratch>/body.json`
   `rows=0`이면 CSV 형식(헤더 + `시간,보낸사람,메시지` 3열, UTF-8) 문제로 보고 중단.

3. **dev 서버 확보**: `scripts/dev.sh status`로 이미 떠 있었는지 기록한 뒤 `scripts/dev.sh start` (실제 호출 모드, 떠 있으면 재사용).
   mock 서버가 떠 있어 거부되면 중단하고 사용자에게 `scripts/dev.sh stop` 후 다시 실행하라고 안내. 이 skill이 직접 띄운 서버만 마지막에 `scripts/dev.sh stop`으로 종료.

4. **호출** (보통 수십 초 걸림):
   `curl -s -D <scratch>/headers.txt -o <scratch>/res.json -w 'status=%{http_code} time=%{time_total}s\n' -X POST -H 'Content-Type: application/json' --data @<scratch>/body.json --max-time 180 http://localhost:3000/api/analyze`
   `headers.txt`에 `x-analyze-mock`이 있으면 실제 호출이 아니므로 SCHEMA 결과와 상관없이 실패로 보고.

5. **검증**:
   - 200이 아니면 `res.json`의 `{ error }`와 상태 코드를 보고 (500 키 누락/잘못됨, 429 한도·크레딧, 502 OpenAI 오류·파싱 실패). dev 서버 로그(`.dev-server.log`, 외부에서 띄운 서버면 그 터미널)도 확인.
   - 200이면 `node --no-warnings .claude/skills/smoke-analyze/validate.mjs <scratch>/res.json` 실행.

6. **보고**: 상태 코드, 응답 시간, `SCHEMA OK/FAIL`, 토픽·액션 아이템·멤버 수, 요약 첫 문장, 그리고 액션 아이템이 실제 대화에 근거하는지 한 줄 소견.
