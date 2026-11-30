import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { AnalysisSchema } from "@/lib/schema";
import mockAnalysis from "@/sample/analysis.json";

// .env의 OPENAI_API_KEY 또는 API_KEY 사용
const apiKey = process.env.OPENAI_API_KEY ?? process.env.API_KEY;

const INSTRUCTIONS = `너는 온라인 커뮤니티 채팅방의 방장을 돕는 어시스턴트야.
채팅 기록을 읽고 방장이 알아야 할 것과 해야 할 일을 한국어로 정리해.
- 액션 아이템은 구체적으로: 누구에게/무엇을/왜. 실제 대화에 근거한 것만.
- 질문에 답이 안 달린 것, 갈등, 반복되는 불만, 공지/규칙이 필요한 상황, 이벤트 제안 등을 놓치지 마.`;

export async function POST(request: Request) {
  // 개발용 mock 모드(scripts/dev.sh mock): OpenAI 호출 없이 sample/analysis.json 반환. production에서는 무시
  if (process.env.ANALYZE_MOCK === "1" && process.env.NODE_ENV !== "production") {
    return Response.json(mockAnalysis, { headers: { "x-analyze-mock": "1" } });
  }
  if (!apiKey) {
    return Response.json(
      { error: ".env 파일에 OPENAI_API_KEY(또는 API_KEY)를 넣고 서버를 다시 시작해주세요." },
      { status: 500 },
    );
  }
  const { transcript } = (await request.json()) as { transcript?: string };
  if (!transcript?.trim()) {
    return Response.json({ error: "채팅 내용이 비어 있어요." }, { status: 400 });
  }

  try {
    // 키 확인 뒤에 생성: OpenAI 생성자는 키가 없으면 바로 예외를 던져 위의 한국어 안내가 나가지 않음
    const client = new OpenAI({ apiKey });
    const response = await client.responses.parse({
      model: "gpt-5.5",
      instructions: INSTRUCTIONS,
      input: `다음 채팅 기록을 분석해줘:\n\n${transcript}`,
      text: { format: zodTextFormat(AnalysisSchema, "chat_analysis") },
    });

    if (!response.output_parsed) {
      return Response.json({ error: "분석 결과를 해석하지 못했어요." }, { status: 502 });
    }
    return Response.json(response.output_parsed);
  } catch (err) {
    if (err instanceof OpenAI.AuthenticationError) {
      return Response.json({ error: "OpenAI API 키가 올바르지 않아요." }, { status: 500 });
    }
    if (err instanceof OpenAI.RateLimitError) {
      return Response.json({ error: "요청 한도 초과 또는 크레딧 부족이에요. 잠시 후 다시 시도해주세요." }, { status: 429 });
    }
    if (err instanceof OpenAI.APIError) {
      return Response.json({ error: `OpenAI API 오류: ${err.message}` }, { status: 502 });
    }
    throw err;
  }
}
