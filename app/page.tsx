"use client";

import { useState } from "react";
import type { Analysis, Mode } from "@/lib/schema";
import { ResultCard, ScoreBadge } from "./result-card";

type Row = { file: string; status: "bekliyor" | "analiz" | "tamam" | "hata"; result?: Analysis; error?: string };

const MAX_CANDIDATES = 10;

async function callApi(mode: Mode, job: string, cv: File | null, cvText: string): Promise<Analysis> {
  const fd = new FormData();
  fd.set("mode", mode);
  fd.set("job", job);
  if (cv) fd.set("cv", cv);
  else fd.set("cvText", cvText);
  const res = await fetch("/api/analyze", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({ error: "Sunucudan geçersiz yanıt." }));
  if (!res.ok) throw new Error(data.error || "Analiz başarısız.");
  return data as Analysis;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("aday");
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">uyum</h1>
        <p className="mt-2 text-slate-600">
          CV ile iş ilanı arasındaki uyumu ölçer. Gerekçeli puan, eksik beceriler ve dürüst öneriler. CV&apos;ler
          kaydedilmez, analiz bitince bellekten silinir.
        </p>
      </header>

      <div role="tablist" className="mb-6 inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
        {(
          [
            ["aday", "İş arıyorum"],
            ["isveren", "Aday değerlendiriyorum"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              mode === m ? "bg-ink text-white" : "text-slate-600 hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "aday" ? <CandidateView /> : <EmployerView />}

      <footer className="mt-12 border-t border-slate-200 pt-6 text-xs leading-relaxed text-slate-500">
        Sonuçlar yapay zekâ tarafından üretilir ve hata içerebilir; bir karar aracı değil, bir ön değerlendirmedir.
        İşveren modunda isim, yaş, cinsiyet ve fotoğraf değerlendirmeye katılmaz; son karar her zaman insana aittir.
      </footer>
    </main>
  );
}

function JobField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">İlan metni</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={8}
        placeholder="İlanın tamamını buraya yapıştırın: sorumluluklar, aranan nitelikler, tercih sebepleri…"
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
    </label>
  );
}

function CandidateView() {
  const [job, setJob] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState("");
  const [usePaste, setUsePaste] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await callApi("aday", job, usePaste ? null : file, usePaste ? cvText : ""));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analiz başarısız.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">CV</span>
          <button type="button" onClick={() => setUsePaste(!usePaste)} className="text-xs text-accent hover:underline">
            {usePaste ? "PDF yükle" : "Metin olarak yapıştır"}
          </button>
        </div>
        {usePaste ? (
          <textarea
            value={cvText}
            onChange={(e) => setCvText(e.target.value)}
            rows={8}
            placeholder="CV metninizi yapıştırın"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        ) : (
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1 block w-full rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2"
          />
        )}
      </div>
      <JobField value={job} onChange={setJob} />
      <button
        disabled={loading}
        className="rounded-xl bg-accent px-5 py-3 font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
      >
        {loading ? "Analiz ediliyor… (30–60 sn)" : "Uyumu analiz et"}
      </button>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {result && <ResultCard result={result} mode="aday" />}
    </form>
  );
}

function EmployerView() {
  const [job, setJob] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (files.length === 0) return setError("En az bir CV (PDF) seçin.");
    if (files.length > MAX_CANDIDATES) return setError(`En fazla ${MAX_CANDIDATES} CV seçebilirsiniz.`);
    const initial: Row[] = files.map((f) => ({ file: f.name, status: "bekliyor" }));
    setRows(initial);
    setRunning(true);
    // One request per CV keeps every call well under the serverless time limit.
    for (let i = 0; i < files.length; i++) {
      setRows((r) => r.map((x, k) => (k === i ? { ...x, status: "analiz" } : x)));
      try {
        const result = await callApi("isveren", job, files[i], "");
        setRows((r) => r.map((x, k) => (k === i ? { ...x, status: "tamam", result } : x)));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Hata";
        setRows((r) => r.map((x, k) => (k === i ? { ...x, status: "hata", error: msg } : x)));
      }
    }
    setRunning(false);
  }

  const ranked = rows
    .map((r, i) => ({ ...r, i }))
    .sort((a, b) => (b.result?.score ?? -1) - (a.result?.score ?? -1));

  return (
    <form onSubmit={run} className="space-y-5">
      <JobField value={job} onChange={setJob} />
      <label className="block">
        <span className="text-sm font-medium">Aday CV&apos;leri (PDF, en fazla {MAX_CANDIDATES})</span>
        <input
          type="file"
          accept="application/pdf"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          className="mt-1 block w-full rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2"
        />
      </label>
      <button
        disabled={running}
        className="rounded-xl bg-accent px-5 py-3 font-semibold text-white shadow-sm transition hover:brightness-110 disabled:opacity-60"
      >
        {running ? "Değerlendiriliyor…" : "Adayları değerlendir"}
      </button>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {rows.length > 0 && (
        <ol className="space-y-3">
          {ranked.map((r, rank) => (
            <li key={r.i} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <button
                type="button"
                onClick={() => setOpen(open === r.i ? null : r.i)}
                className="flex w-full items-center gap-4 text-left"
              >
                <span className="w-6 text-sm text-slate-400">{r.result ? rank + 1 : "–"}</span>
                {r.result ? <ScoreBadge score={r.result.score} small /> : <span className="w-12 text-center text-xs text-slate-400">{r.status}</span>}
                <span className="flex-1">
                  <span className="block font-medium">{r.result?.profile_label ?? `Aday ${r.i + 1}`}</span>
                  <span className="block text-xs text-slate-500">
                    {r.file}
                    {r.error ? ` · ${r.error}` : ""}
                  </span>
                </span>
                {r.result && <span className="text-xs text-accent">{open === r.i ? "Gizle" : "Ayrıntı"}</span>}
              </button>
              {open === r.i && r.result && (
                <div className="mt-4">
                  <ResultCard result={r.result} mode="isveren" bare />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </form>
  );
}
