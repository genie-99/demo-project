#!/bin/bash
# 코드 수정 후 검증: typegen(필요 시) → lint → tsc → test
# 단계마다 한 줄씩 출력하고, 실패하면 그 단계 출력의 끝부분만 보여준 뒤 종료
set -u
cd "$(dirname "$0")/.." || exit 1
BIN=node_modules/.bin

OUT=""
step() {
  local name=$1
  shift
  if OUT=$("$@" 2>&1); then
    echo "✓ $name"
  else
    echo "✗ $name"
    printf '%s\n' "$OUT" | tail -40
    exit 1
  fi
}

# .next/types가 없으면 LayoutProps 같은 Next 전역 타입이 없어 tsc가 실패함
[ -d .next/types ] || step "typegen" "$BIN/next" typegen
step "lint" "$BIN/eslint"
step "tsc" "$BIN/tsc" --noEmit
step "test" "$BIN/vitest" run
printf '%s\n' "$OUT" | grep -E '^ +Tests ' | sed 's/^ */  /'
