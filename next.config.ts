import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // next dev가 AI 에이전트 감지 시 AGENTS.md를 자동 생성하지 않도록 끔 (Next.js 주의사항은 CLAUDE.md에 있음)
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
