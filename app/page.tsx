"use client";

import { useState } from "react";
import Papa from "papaparse";
import type { Analysis } from "@/lib/schema";

type Row = { time: string; sender: string; message: string };

const PRIORITY_STYLE = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-slate-100 text-slate-600",
} as const;

export default function Home() {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);

  function handleFile(file: File) {
    setFileName(file.name);
    setResult(null);
    setError("");
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      complete: ({ data }) => {
        // 첫 줄은 헤더, 컬럼 이름과 상관없이 1~3번째 컬럼을 시간/보낸사람/메시지로 사용
        const parsed = data
          .slice(1)
          .filter((r) => r.length >= 3)
          .map(([time, sender, ...rest]) => ({ time, sender, message: rest.join(",") }));
        setRows(parsed);
        if (parsed.length === 0) setError("메시지를 찾지 못했어요. CSV 형식을 확인해주세요.");
      },
      error: (e) => setError(`CSV 파싱 실패: ${e.message}`),
    });
  }

  async function analyze() {
    setLoading(true);
    setError("");
    setResult(null);
    const transcript = rows.map((r) => `[${r.time}] ${r.sender}: ${r.message}`).join("\n");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "분석 실패");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "분석 실패");
    } finally {
      setLoading(false);
    }
  }

  const memberCount = new Set(rows.map((r) => r.sender)).size;

  return (
    <main className="mx-auto w-full max-w-3xl p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-bold">채팅방 분석기</h1>
        <p className="text-sm text-slate-500">
          CSV(시간, 보낸사람, 메시지)를 올리면 요약과 방장 액션 아이템을 만들어줘요.
        </p>
      </header>

      <section className="rounded-xl border border-dashed border-slate-300 p-6 space-y-3">
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="block text-sm"
        />
        {rows.length > 0 && (
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              <b>{fileName}</b> · 메시지 {rows.length}개 · 참여자 {memberCount}명
            </p>
            <button
              onClick={analyze}
              disabled={loading}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {loading ? "분석 중..." : "분석하기"}
            </button>
          </div>
        )}
      </section>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {result && (
        <div className="space-y-6">
          <Card title="요약">
            <p className="leading-relaxed">{result.summary}</p>
            <p className="mt-2 text-sm text-slate-500">분위기: {result.sentiment}</p>
          </Card>

          <Card title="액션 아이템">
            <ul className="space-y-3">
              {result.actionItems.map((a, i) => (
                <li key={i} className="flex gap-3">
                  <span className={`h-fit rounded px-2 py-0.5 text-xs font-semibold ${PRIORITY_STYLE[a.priority]}`}>
                    {a.priority}
                  </span>
                  <div>
                    <p className="font-medium">{a.task}</p>
                    <p className="text-sm text-slate-500">{a.reason}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="주요 토픽">
            <ul className="space-y-2">
              {result.topics.map((t, i) => (
                <li key={i}>
                  <b>{t.title}</b> — <span className="text-slate-600">{t.description}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="주목할 멤버">
            <ul className="space-y-2">
              {result.notableMembers.map((m, i) => (
                <li key={i}>
                  <b>{m.name}</b> — <span className="text-slate-600">{m.note}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 p-5">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
