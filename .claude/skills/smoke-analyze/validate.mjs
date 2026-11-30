// /api/analyze 응답을 lib/schema.ts의 AnalysisSchema로 검증
// 사용법: node --no-warnings validate.mjs <response.json>
import { readFileSync } from "node:fs";
import { AnalysisSchema } from "../../../lib/schema.ts";

const r = AnalysisSchema.safeParse(JSON.parse(readFileSync(process.argv[2], "utf8")));
if (!r.success) {
  console.log("SCHEMA FAIL");
  console.log(JSON.stringify(r.error.issues, null, 2));
  process.exit(1);
}
const a = r.data;
console.log("SCHEMA OK");
console.log(`topics=${a.topics.length} actionItems=${a.actionItems.length} notableMembers=${a.notableMembers.length}`);
console.log(`summary: ${a.summary}`);
