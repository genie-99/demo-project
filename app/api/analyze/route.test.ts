import OpenAI from "openai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import mockAnalysis from "@/sample/analysis.json";

const { parse } = vi.hoisted(() => ({ parse: vi.fn() }));

// 실제 OpenAI 클래스를 상속해 에러 클래스(static)는 SDK 것을 그대로 쓰고, 네트워크 호출(responses.parse)만 대체
vi.mock("openai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("openai")>();
  class MockOpenAI extends actual.default {
    responses = { parse } as unknown as InstanceType<typeof actual.default>["responses"];
  }
  return { ...actual, default: MockOpenAI };
});

// route.ts는 API 키를 모듈 로드 시점에 읽으므로 env를 바꾼 뒤 매번 새로 import
async function callRoute(body: unknown) {
  vi.resetModules();
  const { POST } = await import("./route");
  return POST(
    new Request("http://localhost/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

const transcript = "[09:00] 민수: 안녕";

beforeEach(() => {
  parse.mockReset();
  vi.unstubAllEnvs();
  vi.stubEnv("OPENAI_API_KEY", "sk-test");
  vi.stubEnv("API_KEY", undefined);
  vi.stubEnv("ANALYZE_MOCK", undefined);
});

describe("POST /api/analyze", () => {
  it("정상 응답이면 파싱 결과를 그대로 반환하고, 모델은 gpt-5.5", async () => {
    parse.mockResolvedValue({ output_parsed: mockAnalysis });
    const res = await callRoute({ transcript });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(mockAnalysis);
    expect(parse).toHaveBeenCalledWith(
      expect.objectContaining({ model: "gpt-5.5", input: expect.stringContaining(transcript) }),
    );
  });

  it("OPENAI_API_KEY가 없어도 API_KEY가 있으면 동작한다", async () => {
    vi.stubEnv("OPENAI_API_KEY", undefined);
    vi.stubEnv("API_KEY", "sk-test");
    parse.mockResolvedValue({ output_parsed: mockAnalysis });
    expect((await callRoute({ transcript })).status).toBe(200);
  });

  it("API 키가 없으면 500 + 한국어 안내", async () => {
    vi.stubEnv("OPENAI_API_KEY", undefined);
    const res = await callRoute({ transcript });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: expect.stringContaining(".env") });
    expect(parse).not.toHaveBeenCalled();
  });

  it("transcript가 비어 있으면 400", async () => {
    const res = await callRoute({ transcript: "   " });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "채팅 내용이 비어 있어요." });
  });

  it("output_parsed가 없으면 502", async () => {
    parse.mockResolvedValue({ output_parsed: null });
    const res = await callRoute({ transcript });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "분석 결과를 해석하지 못했어요." });
  });

  it.each([
    ["AuthenticationError", () => new OpenAI.AuthenticationError(401, undefined, "bad key", new Headers()), 500, "API 키"],
    ["RateLimitError", () => new OpenAI.RateLimitError(429, undefined, "limit", new Headers()), 429, "한도"],
    ["기타 APIError", () => new OpenAI.APIError(500, undefined, "boom", new Headers()), 502, "OpenAI API 오류"],
  ])("%s → %i", async (_name, makeError, status, text) => {
    parse.mockRejectedValue(makeError());
    const res = await callRoute({ transcript });
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ error: expect.stringContaining(text) });
  });

  it("OpenAI 에러가 아니면 그대로 throw", async () => {
    parse.mockRejectedValue(new TypeError("unexpected"));
    await expect(callRoute({ transcript })).rejects.toThrow("unexpected");
  });

  it("ANALYZE_MOCK=1이면 API 키 없이도 고정 응답 + x-analyze-mock 헤더, OpenAI 미호출", async () => {
    vi.stubEnv("OPENAI_API_KEY", undefined);
    vi.stubEnv("ANALYZE_MOCK", "1");
    const res = await callRoute({ transcript });
    expect(res.status).toBe(200);
    expect(res.headers.get("x-analyze-mock")).toBe("1");
    expect(await res.json()).toEqual(mockAnalysis);
    expect(parse).not.toHaveBeenCalled();
  });
});
