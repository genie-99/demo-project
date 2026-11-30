import { z } from "zod";

export const AnalysisSchema = z.object({
  summary: z.string().describe("대화 전체 요약 (3~5문장)"),
  sentiment: z.string().describe("채팅방 전반적 분위기 한 줄"),
  topics: z
    .array(z.object({ title: z.string(), description: z.string() }))
    .describe("주요 토픽"),
  actionItems: z
    .array(
      z.object({
        task: z.string().describe("방장이 해야 할 일"),
        priority: z.enum(["high", "medium", "low"]),
        reason: z.string().describe("근거가 된 대화 내용"),
      }),
    )
    .describe("방장용 액션 아이템, 우선순위 높은 순"),
  notableMembers: z
    .array(z.object({ name: z.string(), note: z.string() }))
    .describe("활발하거나 주의가 필요한 멤버"),
});

export type Analysis = z.infer<typeof AnalysisSchema>;
