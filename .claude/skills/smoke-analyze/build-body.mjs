// app/page.tsx와 동일한 방식으로 CSV → { transcript } JSON 생성
// 사용법: node build-body.mjs <csv> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
import Papa from "papaparse";

const [csvPath, outPath] = process.argv.slice(2);
const { data } = Papa.parse(readFileSync(csvPath, "utf8"), { skipEmptyLines: true });
const rows = data.slice(1).filter((r) => r.length >= 3);
const transcript = rows
  .map(([time, sender, ...rest]) => `[${time}] ${sender}: ${rest.join(",")}`)
  .join("\n");
writeFileSync(outPath, JSON.stringify({ transcript }));
console.log(`rows=${rows.length} chars=${transcript.length}`);
if (rows.length === 0) process.exit(1);
