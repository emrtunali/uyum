"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Mode, Result } from "@/lib/schema";
import { ResultCard } from "./result-card";
import { Overlap, Strip } from "./marks";
import { DEMO_JOB, DEMO_RESULT } from "@/lib/demo";

type Row = { file: string; status: "sırada" | "okunuyor" | "tamam" | "hata"; result?: Result; error?: string };

const MAX_CANDIDATES = 10;

async function callApi(mode: Mode, job: string, cv: File | null, cvText: string): Promise<Result> {
  const fd = new FormData();
  fd.set("mode", mode);
  fd.set("job", job);
  if (cv) fd.set("cv", cv);
  else fd.set("cvText", cvText);
  const res = await fetch("/api/analyze", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({ error: "Sunucudan geçersiz yanıt." }));
  if (!res.ok) throw new Error(data.error || "Analiz başarısız.");
  return data as Result;
}

const sheet = "relative border border-rule bg-sheet p-5 shadow-[0_1px_0_#d9d1c3]";
const sheetLabel = "mb-3 flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-muted";
const area = "ruled w-full resize-y bg-transparent text-[16px] outline-none placeholder:text-muted/70";
const primary =
  "inline-flex items-center gap-3 bg-ink px-6 py-3.5 font-mono text-sm uppercase tracking-[0.14em] text-sheet transition hover:bg-miss disabled:opacity-50";

export default function Home() {
  const [mode, setMode] = useState<Mode>("aday");
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-10 sm:px-8">
      <nav className="flex items-center justify-between border-b border-rule pb-4">
        <div className="flex items-center gap-2">
          <Overlap size={40} label={false} />
          <span className="text-2xl font-semibold tracking-tight">uyum</span>
        </div>
        <div role="tablist" className="flex gap-6 font-mono text-xs uppercase tracking-[0.14em]">
          {(
            [
              ["aday", "İş arıyorum"],
              ["isveren", "İşe alıyorum"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`border-b-2 pb-1 transition ${mode === m ? "border-miss text-ink" : "border-transparent text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <header className="max-w-3xl py-12">
        <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
          İlanın istediği ile CV&apos;nin anlattığı <em className="font-normal text-miss">nerede buluşuyor?</em>
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
          {mode === "aday"
            ? "uyum ilanı şartlarına ayırır ve her birini CV'nizde kanıtıyla arar. Ne var, ne eksik, neyi daha görünür yazmalısınız, tek sayfada."
            : "Her aday aynı şart listesine göre, adsız ve gerekçeli olarak değerlendirilir. İsim, yaş, cinsiyet ve fotoğraf hesaba katılmaz; karar sizde kalır."}
        </p>
      </header>

      {mode === "aday" ? (
        <Suspense>
          <CandidateView />
        </Suspense>
      ) : (
        <EmployerView />
      )}

      <footer className="mt-20 grid gap-6 border-t border-rule pt-6 font-mono text-[11px] leading-relaxed text-muted sm:grid-cols-3">
        <p>CV&apos;ler kaydedilmez. Dosya yalnızca analiz süresince bellekte durur.</p>
        <p>Puan, modelin tahmini değil: şart tablosundan açık bir formülle hesaplanır.</p>
        <p>Yapay zekâ hata yapabilir. Bu bir ön değerlendirmedir, karar yerine geçmez.</p>
      </footer>
    </main>
  );
}

function JobSheet({ value, onChange, n }: { value: string; onChange: (v: string) => void; n: string }) {
  return (
    <label className={sheet}>
      <span className={sheetLabel}>
        <span>{n} · İlan</span>
        <span>{value.length > 0 ? `${value.length.toLocaleString("tr-TR")} karakter` : ""}</span>
      </span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={11}
        placeholder="İlanın tamamını yapıştırın: sorumluluklar, aranan nitelikler, tercih sebepleri…"
        className={area}
      />
    </label>
  );
}

function FilePick({ multiple, files, onPick }: { multiple?: boolean; files: File[]; onPick: (f: File[]) => void }) {
  return (
    <label className="flex min-h-[308px] cursor-pointer flex-col items-center justify-center gap-3 border border-dashed border-rule text-center transition hover:border-ink">
      <input type="file" accept="application/pdf" multiple={multiple} className="sr-only"
        onChange={(e) => onPick(Array.from(e.target.files ?? []))} />
      {files.length === 0 ? (
        <>
          <span className="text-xl">{multiple ? "CV'leri buraya bırakın" : "CV'nizi buraya bırakın"}</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            PDF · en fazla 5 MB{multiple ? ` · ${MAX_CANDIDATES} dosya` : ""}
          </span>
        </>
      ) : (
        <ul className="space-y-1 px-4 text-[15px]">
          {files.map((f) => (
            <li key={f.name}>📄 {f.name}</li>
          ))}
          <li className="pt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">değiştirmek için tıklayın</li>
        </ul>
      )}
    </label>
  );
}

function CandidateView() {
  // /?ornek opens straight on the example report (used for screenshots and shared links)
  const startWithDemo = useSearchParams().has("ornek");
  const [job, setJob] = useState(startWithDemo ? DEMO_JOB : "");
  const [file, setFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState("");
  const [usePaste, setUsePaste] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(startWithDemo ? DEMO_RESULT : null);

  function showDemo() {
    setJob(DEMO_JOB);
    setError(null);
    setResult(DEMO_RESULT);
  }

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
    <form onSubmit={submit} className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2">
        <JobSheet value={job} onChange={setJob} n="01" />
        <div className={sheet}>
          <div className={sheetLabel}>
            <span>02 · CV</span>
            <button type="button" onClick={() => setUsePaste(!usePaste)} className="uppercase hover:text-ink">
              {usePaste ? "PDF yükle" : "metin yapıştır"}
            </button>
          </div>
          {usePaste ? (
            <textarea value={cvText} onChange={(e) => setCvText(e.target.value)} rows={11}
              placeholder="CV metninizi yapıştırın" className={area} />
          ) : (
            <FilePick files={file ? [file] : []} onPick={(f) => setFile(f[0] ?? null)} />
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <button disabled={loading} className={primary}>
          {loading ? "Okunuyor…" : "Karşılaştır"} <span aria-hidden>→</span>
        </button>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          {loading ? "ilan şartlara ayrılıyor, CV'de kanıt aranıyor · 30–60 sn" : "tek analiz · kayıt yok"}
        </span>
        {!loading && (
          <button type="button" onClick={showDemo} className="ml-auto font-mono text-[11px] uppercase tracking-[0.14em] text-muted underline decoration-rule underline-offset-4 hover:text-ink">
            örnek raporu gör
          </button>
        )}
      </div>
      {error && <p className="border-l-2 border-miss pl-4 text-miss">{error}</p>}
      {result && (
        <>
          {result === DEMO_RESULT && (
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">örnek · kurgusal bir aday ve ilan</p>
          )}
          <ResultCard result={result} mode="aday" />
        </>
      )}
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
    setRows(files.map((f) => ({ file: f.name, status: "sırada" })));
    setOpen(null);
    setRunning(true);
    // One request per CV keeps every call well under the serverless time limit.
    for (let i = 0; i < files.length; i++) {
      setRows((r) => r.map((x, k) => (k === i ? { ...x, status: "okunuyor" } : x)));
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

  const ranked = rows.map((r, i) => ({ ...r, i })).sort((a, b) => (b.result?.score ?? -1) - (a.result?.score ?? -1));
  const done = rows.filter((r) => r.status === "tamam" || r.status === "hata").length;

  return (
    <form onSubmit={run} className="space-y-8">
      <div className="grid gap-5 md:grid-cols-2">
        <JobSheet value={job} onChange={setJob} n="01" />
        <div className={sheet}>
          <div className={sheetLabel}>
            <span>02 · Adaylar</span>
            <span>{files.length > 0 ? `${files.length} dosya` : ""}</span>
          </div>
          <FilePick multiple files={files} onPick={setFiles} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <button disabled={running} className={primary}>
          {running ? `Okunuyor ${done}/${rows.length}` : "Adayları sırala"} <span aria-hidden>→</span>
        </button>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          her aday aynı şart listesiyle · adsız
        </span>
      </div>
      {error && <p className="border-l-2 border-miss pl-4 text-miss">{error}</p>}

      {rows.length > 0 && (
        <section className="border border-rule bg-sheet">
          <div className="grid grid-cols-[2.5rem_3.5rem_1fr_auto] gap-4 border-b border-rule px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            <span>#</span>
            <span>puan</span>
            <span>aday</span>
            <span className="hidden sm:block">şartlar</span>
          </div>
          <ol>
            {ranked.map((r, rank) => (
              <li key={r.i} className="border-b border-rule last:border-0">
                <button type="button" disabled={!r.result} onClick={() => setOpen(open === r.i ? null : r.i)}
                  className="grid w-full grid-cols-[2.5rem_3.5rem_1fr_auto] items-center gap-4 px-5 py-4 text-left hover:bg-paper/60">
                  <span className="font-mono text-sm text-muted">{r.result ? String(rank + 1).padStart(2, "0") : "··"}</span>
                  <span className="text-2xl font-semibold">{r.result ? r.result.score : ""}</span>
                  <span>
                    <span className="block text-[17px]">{r.result?.profile_label ?? r.file}</span>
                    <span className="block font-mono text-[11px] text-muted">
                      {r.result ? `${r.file} · ${r.result.met}/${r.result.total} şart` : r.error ? r.error : r.status}
                    </span>
                  </span>
                  <span className="hidden sm:block">{r.result && <Strip reqs={r.result.requirements} />}</span>
                </button>
                {open === r.i && r.result && (
                  <div className="border-t border-rule px-5 py-6 sm:px-10">
                    <ResultCard result={r.result} mode="isveren" compact />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </form>
  );
}
