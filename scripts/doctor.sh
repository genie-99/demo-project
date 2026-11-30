#!/bin/bash
# 세션 시작 시 프로젝트 상태 점검. .env 값은 절대 출력하지 않음 (키 이름과 설정 여부만)
set -u
cd "$(dirname "$0")/.." || exit 1
ok() { echo "✓ $*"; }
warn() { echo "! $*"; }

ok "node $(node -v)"
if [ -d node_modules ]; then ok "node_modules 있음"; else warn "node_modules 없음 → npm install"; fi
if [ -d .next/types ]; then ok ".next/types 있음"; else warn ".next/types 없음 → npm run verify가 next typegen을 먼저 실행함"; fi

if [ -f .env ]; then
  # KEY=값 줄에서 키 이름과 비었는지 여부만 출력
  keys=$(awk -F= '/^[A-Za-z_][A-Za-z0-9_]*=/ { k = $1; v = substr($0, length(k) + 2); printf "%s(%s) ", k, (length(v) > 0 ? "set" : "empty") }' .env)
  ok ".env: $keys"
  if grep -qE '^(OPENAI_API_KEY|API_KEY)=.+' .env; then
    ok "OpenAI 키 있음 (OPENAI_API_KEY 또는 API_KEY)"
  else
    warn "OpenAI 키 없음 → .env의 API_KEY에 설정 (scripts/dev.sh mock은 키 없이 동작)"
  fi
else
  warn ".env 없음 → cp .env.example .env"
fi

ok "dev 서버: $(scripts/dev.sh status)"

branch=$(git branch --show-current)
dirty=$(git status --porcelain | wc -l | tr -d ' ')
if counts=$(git rev-list --left-right --count '@{u}...HEAD' 2>/dev/null); then
  read -r behind ahead <<<"$counts"
  sync="origin 대비 ahead $ahead / behind $behind (마지막 fetch 기준)"
else
  sync="upstream 없음"
fi
ok "git: $branch, 미커밋 파일 ${dirty}개, $sync"
