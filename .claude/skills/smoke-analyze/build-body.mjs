// app/page.tsx와 같은 lib/chat.ts 함수로 CSV → { transcript } JSON 생성
// 사용법: node --no-warnings build-body.mjs <csv> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import Papa from "papaparse";
import { buildTranscript, toChatRows } from "../../../lib/chat.ts";

const [csvPath, outPath] = process.argv.slice(2);
const { data } = Papa.parse(readFileSync(csvPath, "utf8"), { skipEmptyLines: true });
const rows = toChatRows(data);
writeFileSync(outPath, JSON.stringify({ transcript: buildTranscript(rows) }));
console.log(`rows=${rows.length} chars=${buildTranscript(rows).length}`);
if (rows.length === 0) process.exit(1);
