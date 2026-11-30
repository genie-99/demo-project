import { zodTextFormat } from "openai/helpers/zod";
import { describe, expect, it } from "vitest";
import fixture from "../sample/analysis.json";
import { AnalysisSchema } from "./schema";

describe("AnalysisSchema", () => {
  // 스키마를 바꾸면 이 테스트가 실패 → sample/analysis.json과 app/page.tsx 결과 카드도 함께 갱신할 것
  it("sample/analysis.json(sample/chat.csv에 대한 실제 gpt-5.5 응답)이 스키마를 통과한다", () => {
    const r = AnalysisSchema.safeParse(fixture);
    expect(r.error?.issues).toBeUndefined();
  });

  it("priority가 high/medium/low가 아니면 거부한다", () => {
    const bad = structuredClone(fixture);
    bad.actionItems[0].priority = "urgent";
    expect(AnalysisSchema.safeParse(bad).success).toBe(false);
  });

  it("OpenAI 구조화 출력 형식(strict json_schema)으로 변환된다", () => {
    expect(zodTextFormat(AnalysisSchema, "chat_analysis")).toMatchObject({
      type: "json_schema",
      name: "chat_analysis",
      strict: true,
    });
  });
});
