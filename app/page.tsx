"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Mode, Result } from "@/lib/schema";
import { DEMO_JOB, DEMO_RESULT } from "@/lib/demo";
import { LIMITS } from "@/lib/schema";
import { ResultCard } from "./result-card";
import { Circles, Strip } from "./marks";

const MAX_CANDIDATES = 10;
const READING_STEPS = ["İlanı şartlarına ayırıyorum", "Her şartı CV'nde arıyorum", "Kanıtları tartıyorum", "Puanı hesaplıyorum"];

async function callApi(mode: Mode, job: string, cv: File | null, cvText: string, contribute = false): Promise<Result> {
  const fd = new FormData();
  if (contribute) fd.set("contribute", "1");
  fd.set("mode", mode);
  fd.set("job", job);
  if (cv) fd.set("cv", cv);
  else fd.set("cvText", cvText);
  const res = await fetch("/api/analyze", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({ error: "Sunucudan geçersiz yanıt geldi." }));
  if (!res.ok) throw new Error(data.error || "Analiz yapılamadı.");
  return data as Result;
}

export default function Home() {
  const [mode, setMode] = useState<Mode>("aday");
  return (
    <main className="mx-auto w-full max-w-[720px] px-6 pb-24 pt-8">
      <nav className="no-print flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Circles size={44} /> uyum
        </Link>
        <span className="flex items-center gap-6 text-sm">
          <Link href="/maas" className="text-soft hover:text-ink">Maaşlar</Link>
          <button onClick={() => setMode(mode === "aday" ? "isveren" : "aday")} className="text-soft hover:text-ink">
            {mode === "aday" ? "İşe alım mı yapıyorsun? →" : "← İş arıyorum"}
          </button>
        </span>
      </nav>
      {mode === "aday" ? (
        <Suspense>
          <CandidateFlow />
        </Suspense>
      ) : (
        <EmployerFlow />
      )}
    </main>
  );
}

function Reading() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, READING_STEPS.length - 1)), 9000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-col items-center py-24 text-center" aria-live="polite">
      <Circles reading />
      <p className="mt-4 text-lg">{READING_STEPS[i]}…</p>
      <p className="mt-1 text-sm text-faint">Genelde 30–60 saniye sürüyor.</p>
    </div>
  );
}

function JobInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={value ? 10 : 5}
      placeholder="İlanı olduğu gibi buraya yapıştır."
      className="w-full resize-none rounded-2xl border border-line bg-white p-5 text-[17px] leading-relaxed outline-none transition placeholder:text-faint focus:border-cobalt"
    />
  );
}

function DropZone({ files, multiple, onPick }: { files: File[]; multiple?: boolean; onPick: (f: File[]) => void }) {
  const [over, setOver] = useState(false);
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onPick(Array.from(e.dataTransfer.files).filter((f) => f.type === "application/pdf"));
      }}
      className={`flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-8 text-center transition ${
        over ? "border-cobalt bg-cobalt-soft" : "border-line bg-white hover:border-soft"
      }`}
    >
      <input type="file" accept="application/pdf" multiple={multiple} className="sr-only"
        onChange={(e) => onPick(Array.from(e.target.files ?? []))} />
      {files.length === 0 ? (
        <>
          <span className="text-[17px]">{multiple ? "CV'leri buraya bırak" : "CV'ni buraya bırak"}</span>
          <span className="mt-1 text-sm text-faint">ya da seçmek için tıkla · PDF, en fazla 5 MB</span>
        </>
      ) : (
        <>
          <span className="text-[17px]">{files.length === 1 ? files[0].name : `${files.length} CV seçildi`}</span>
          <span className="mt-1 text-sm text-faint">değiştirmek için tıkla</span>
        </>
      )}
    </label>
  );
}

function Step({ n, title, children, show = true }: { n: number; title: string; children: React.ReactNode; show?: boolean }) {
  if (!show) return null;
  return (
    <section className="rise">
      <h2 className="mb-4 flex items-baseline gap-3 text-xl font-medium">
        <span className="text-faint" style={{ fontFeatureSettings: "'tnum'" }}>{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Go({ children, disabled }: { children: React.ReactNode; disabled?: boolean }) {
  return (
    <button disabled={disabled}
      className="rise rounded-full bg-ink px-8 py-4 text-[17px] font-medium text-white transition hover:bg-cobalt disabled:cursor-not-allowed disabled:opacity-30">
      {children}
    </button>
  );
}

function CandidateFlow() {
  // /?ornek opens straight on the example report (used for screenshots and shared links)
  const startWithDemo = useSearchParams().has("ornek");
  const [job, setJob] = useState(startWithDemo ? DEMO_JOB : "");
  const [file, setFile] = useState<File | null>(null);
  const [cvText, setCvText] = useState("");
  const [paste, setPaste] = useState(false);
  const [contribute, setContribute] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(startWithDemo ? DEMO_RESULT : null);
  const top = useRef<HTMLDivElement>(null);

  const jobReady = job.trim().length >= LIMITS.minJobChars;
  const cvReady = paste ? cvText.trim().length > 40 : file !== null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await callApi("aday", job, paste ? null : file, paste ? cvText : "", contribute));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analiz yapılamadı.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <Reading />;

  if (result)
    return (
      <div ref={top} className="pt-14">
        {result === DEMO_RESULT && (
          <p className="mb-8 text-center text-sm text-faint">Bu kurgusal bir örnek. Kendi CV&apos;nle denemek için en alttan yeniden başla.</p>
        )}
        <ResultCard result={result} mode="aday" />
        <div className="no-print mt-16 flex flex-wrap items-center justify-center gap-6 text-sm">
          <button onClick={() => setResult(null)} className="rounded-full border border-line px-6 py-3 hover:border-ink">
            Başka bir ilanla dene
          </button>
          <button onClick={() => window.print()} className="text-soft hover:text-ink">Raporu yazdır</button>
        </div>
      </div>
    );

  return (
    <form onSubmit={submit}>
      <header className="pb-14 pt-20 text-center">
        <h1 className="text-balance text-[40px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[56px]">
          Bu ilan seni istiyor mu?
        </h1>
        <p className="mx-auto mt-5 max-w-md text-balance text-lg leading-relaxed text-soft">
          İlanı şart şart okur, her şartı CV&apos;nde kanıtıyla arar. Sonra sana en hızlı neyi kapatabileceğini söyler.
        </p>
      </header>

      <div className="space-y-12">
        <Step n={1} title="Hangi ilan?">
          <JobInput value={job} onChange={setJob} />
        </Step>

        <Step n={2} title="Şimdi CV'n" show={jobReady}>
          {paste ? (
            <textarea value={cvText} onChange={(e) => setCvText(e.target.value)} rows={8}
              placeholder="CV metnini yapıştır."
              className="w-full resize-none rounded-2xl border border-line bg-white p-5 text-[17px] leading-relaxed outline-none placeholder:text-faint focus:border-cobalt" />
          ) : (
            <DropZone files={file ? [file] : []} onPick={(f) => setFile(f[0] ?? null)} />
          )}
          <button type="button" onClick={() => setPaste(!paste)} className="mt-3 text-sm text-soft hover:text-ink">
            {paste ? "PDF yüklemeyi tercih ederim" : "PDF'im yok, metin yapıştıracağım"}
          </button>
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-4 text-[15px] leading-snug">
            <input type="checkbox" checked={contribute} onChange={(e) => setContribute(e.target.checked)} className="mt-1 accent-cobalt" />
            <span>
              Anonim sonucumu katkı olarak ekle
              <span className="mt-1 block text-sm text-soft">
                CV&apos;n değil; yalnızca rol, seviye, puan ve şartların var/yok durumu saklanır. Böylece senden sonra gelenler
                diğer adaylarla karşılaştırılabilir.
              </span>
            </span>
          </label>
        </Step>

        {error && <p className="rounded-xl bg-red-50 px-5 py-4 text-red-800">{error}</p>}

        <div className="flex flex-col items-center gap-4 pt-2">
          {jobReady && <Go disabled={!cvReady}>Karşılaştır</Go>}
          <button type="button" onClick={() => { setJob(DEMO_JOB); setResult(DEMO_RESULT); }}
            className="text-sm text-soft underline decoration-line underline-offset-4 hover:text-ink">
            Önce bir örnek görmek istiyorum
          </button>
        </div>
      </div>

      <p className="mt-24 text-center text-sm leading-relaxed text-faint">
        CV&apos;n hiçbir zaman kaydedilmez; yalnızca analiz süresince bellekte durur.
        <br />
        uyum bir ön değerlendirmedir. Yapay zekâ yanılabilir, karar her zaman senin.
      </p>
    </form>
  );
}

type Row = { file: string; status: "sırada" | "okunuyor" | "tamam" | "hata"; result?: Result; error?: string };

function EmployerFlow() {
  const [job, setJob] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (files.length > MAX_CANDIDATES) return setError(`En fazla ${MAX_CANDIDATES} CV seçebilirsin.`);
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
  const jobReady = job.trim().length >= LIMITS.minJobChars;

  return (
    <form onSubmit={run}>
      <header className="pb-14 pt-20 text-center">
        <h1 className="text-balance text-[40px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[56px]">
          Kim bu işe en yakın?
        </h1>
        <p className="mx-auto mt-5 max-w-md text-balance text-lg leading-relaxed text-soft">
          Her aday aynı şart listesiyle, adsız ve gerekçeli olarak sıralanır. İsim, yaş, cinsiyet ve fotoğraf hesaba katılmaz.
        </p>
      </header>

      <div className="space-y-12">
        <Step n={1} title="İlan">
          <JobInput value={job} onChange={setJob} />
        </Step>
        <Step n={2} title={`Adaylar (en fazla ${MAX_CANDIDATES})`} show={jobReady}>
          <DropZone multiple files={files} onPick={setFiles} />
        </Step>
        {error && <p className="rounded-xl bg-red-50 px-5 py-4 text-red-800">{error}</p>}
        {jobReady && (
          <div className="flex justify-center">
            <Go disabled={running || files.length === 0}>{running ? `Okunuyor · ${done}/${rows.length}` : "Sırala"}</Go>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <ol className="mt-16 divide-y divide-line border-y border-line">
          {ranked.map((r, rank) => (
            <li key={r.i} className="rise">
              <button type="button" disabled={!r.result} onClick={() => setOpen(open === r.i ? null : r.i)}
                className="grid w-full grid-cols-[2rem_3rem_1fr] items-center gap-4 py-5 text-left sm:grid-cols-[2rem_3rem_1fr_auto]">
                <span className="text-faint" style={{ fontFeatureSettings: "'tnum'" }}>{r.result ? rank + 1 : ""}</span>
                <span className="text-2xl font-semibold" style={{ fontFeatureSettings: "'tnum'" }}>
                  {r.result ? r.result.score : <span className="text-base font-normal text-faint">…</span>}
                </span>
                <span>
                  <span className="block text-[17px]">{r.result?.profile_label ?? r.file}</span>
                  <span className="block text-sm text-faint">
                    {r.result ? `${r.result.met}/${r.result.total} şart · ${r.file}` : r.error ?? r.status}
                  </span>
                </span>
                <span className="hidden sm:block">{r.result && <Strip reqs={r.result.requirements} />}</span>
              </button>
              {open === r.i && r.result && (
                <div className="pb-10 pt-4">
                  <ResultCard result={r.result} mode="isveren" compact />
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </form>
  );
}
