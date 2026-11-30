import { defineConfig } from "vitest/config";

export default defineConfig({
  // route.ts 등에서 쓰는 "@/..." 경로를 tsconfig paths로 해석
  resolve: { tsconfigPaths: true },
});
