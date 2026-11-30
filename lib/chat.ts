// CSV 파싱 결과(행 배열)를 채팅 메시지로 변환하는 순수 함수들.
// papaparse를 import하지 않아 node에서 직접 import 가능 (.claude/skills/smoke-analyze 스크립트가 사용)

export type ChatRow = { time: string; sender: string; message: string };

// 첫 줄은 헤더, 컬럼 이름과 상관없이 1~3번째 컬럼을 시간/보낸사람/메시지로 사용.
// 따옴표 없는 쉼표로 열이 더 나뉜 경우 나머지를 메시지로 다시 합침
export function toChatRows(data: string[][]): ChatRow[] {
  return data
    .slice(1)
    .filter((r) => r.length >= 3)
    .map(([time, sender, ...rest]) => ({ time, sender, message: rest.join(",") }));
}

export function buildTranscript(rows: ChatRow[]): string {
  return rows.map((r) => `[${r.time}] ${r.sender}: ${r.message}`).join("\n");
}
