#!/bin/bash
# dev 서버 관리 (포트 3000). 이미 떠 있으면 재사용, 없으면 백그라운드로 띄우고 응답할 때까지 대기
# 사용법:
#   scripts/dev.sh start   실제 OpenAI 호출
#   scripts/dev.sh mock    ANALYZE_MOCK=1 — /api/analyze가 sample/analysis.json 반환 (크레딧 소모 없음)
#   scripts/dev.sh status  실행 여부, mode, 로그 위치
#   scripts/dev.sh stop    포트 3000 서버 종료
set -u
cd "$(dirname "$0")/.." || exit 1
PORT=3000
URL="http://localhost:$PORT"
LOG=.dev-server.log
STATE=.dev-server.state # "<mode> <pid>" — 이 스크립트로 띄운 서버만 기록됨

is_up() { curl -s -o /dev/null --max-time 2 "$URL/"; }
port_pids() { lsof -ti "tcp:$PORT" -sTCP:LISTEN 2>/dev/null; }
state_pid() { [ -f "$STATE" ] && awk '{print $2}' "$STATE"; }

# 상태 파일의 프로세스가 살아 있을 때만 mode를 믿음 (아니면 외부에서 띄운 서버)
current_mode() {
  local pid
  pid=$(state_pid)
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then awk '{print $1}' "$STATE"; else echo "unknown"; fi
}

start() {
  local mode=$1 cur pid
  if is_up; then
    cur=$(current_mode)
    if [ "$cur" = "$mode" ]; then
      echo "재사용: $URL (mode=$mode, log: $LOG)"
      return 0
    fi
    echo "이미 $URL 에 서버가 있음 (mode=$cur) — 요청한 mode=$mode 와 다름. scripts/dev.sh stop 후 다시 실행" >&2
    return 1
  fi
  if [ "$mode" = mock ]; then export ANALYZE_MOCK=1; else unset ANALYZE_MOCK; fi
  nohup node_modules/.bin/next dev -p "$PORT" >"$LOG" 2>&1 &
  pid=$!
  echo "$mode $pid" >"$STATE"
  if ! curl -s -o /dev/null --retry 60 --retry-delay 1 --retry-connrefused --retry-max-time 90 "$URL/"; then
    echo "서버가 응답하지 않음. 로그 끝부분:" >&2
    tail -20 "$LOG" >&2
    return 1
  fi
  echo "시작: $URL (mode=$mode, log: $LOG)"
}

stop() {
  local pids launcher
  pids=$(port_pids)
  launcher=$(state_pid)
  if [ -z "$pids" ] && ! { [ -n "$launcher" ] && kill -0 "$launcher" 2>/dev/null; }; then
    rm -f "$STATE"
    echo "실행 중인 서버 없음"
    return 0
  fi
  [ -n "$launcher" ] && pkill -P "$launcher" 2>/dev/null
  # shellcheck disable=SC2086
  kill $pids $launcher 2>/dev/null
  for _ in $(seq 1 20); do
    [ -z "$(port_pids)" ] && break
    sleep 0.5
  done
  rm -f "$STATE"
  if [ -n "$(port_pids)" ]; then
    echo "종료 실패: 포트 $PORT 를 아직 사용 중" >&2
    return 1
  fi
  echo "종료됨"
}

case "${1:-}" in
  start) start real ;;
  mock) start mock ;;
  status) if is_up; then echo "실행 중: $URL (mode=$(current_mode), log: $LOG)"; else echo "중지됨"; fi ;;
  stop) stop ;;
  *)
    echo "사용법: scripts/dev.sh start|mock|status|stop" >&2
    exit 2
    ;;
esac
