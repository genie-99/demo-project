import { readFileSync } from "node:fs";
import Papa from "papaparse";
import { describe, expect, it } from "vitest";
import { buildTranscript, toChatRows } from "./chat";

describe("toChatRows", () => {
  it("컬럼 이름과 상관없이 첫 행(헤더)을 제거한다", () => {
    const rows = toChatRows([
      ["time", "who", "text"],
      ["09:00", "민수", "안녕"],
    ]);
    expect(rows).toEqual([{ time: "09:00", sender: "민수", message: "안녕" }]);
  });

  it("3열 미만 행은 제외한다", () => {
    const rows = toChatRows([
      ["시간", "보낸사람", "메시지"],
      ["09:00", "민수"],
      ["09:01"],
      ["09:02", "지영", "하이"],
    ]);
    expect(rows).toEqual([{ time: "09:02", sender: "지영", message: "하이" }]);
  });

  it("따옴표 없는 쉼표로 나뉜 메시지는 쉼표로 다시 합친다", () => {
    const rows = toChatRows([
      ["시간", "보낸사람", "메시지"],
      ["09:00", "민수", "사과", " 배", " 귤"],
    ]);
    expect(rows[0].message).toBe("사과, 배, 귤");
  });

  it("빈 입력이나 헤더만 있으면 빈 배열", () => {
    expect(toChatRows([])).toEqual([]);
    expect(toChatRows([["시간", "보낸사람", "메시지"]])).toEqual([]);
  });

  it("sample/chat.csv를 Papa Parse로 읽으면 42개 메시지, 7명 참여자", () => {
    const csv = readFileSync(new URL("../sample/chat.csv", import.meta.url), "utf8");
    const { data } = Papa.parse<string[]>(csv, { skipEmptyLines: true });
    const rows = toChatRows(data);
    expect(rows).toHaveLength(42);
    expect(new Set(rows.map((r) => r.sender)).size).toBe(7);
  });
});

describe("buildTranscript", () => {
  it("[시간] 보낸사람: 메시지 형식으로 줄바꿈 결합한다", () => {
    expect(
      buildTranscript([
        { time: "09:00", sender: "민수", message: "안녕" },
        { time: "09:01", sender: "지영", message: "반가워요, 다들" },
      ]),
    ).toBe("[09:00] 민수: 안녕\n[09:01] 지영: 반가워요, 다들");
  });

  it("빈 배열이면 빈 문자열", () => {
    expect(buildTranscript([])).toBe("");
  });
});
