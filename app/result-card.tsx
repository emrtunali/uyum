import type { Mode, Result } from "@/lib/schema";
import { CREDIT, WEIGHT } from "@/lib/score";
import { Circles, StatusDot } from "./marks";

const VERDICT = { güçlü: "Güçlü uyum", orta: "Orta uyum", zayıf: "Zayıf uyum" } as const;

function Section({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <section className="rise border-t border-line pt-8" style={{ animationDelay: `${delay}ms` }}>
      <h3 className="mb-5 text-sm font-medium text-soft">{title}</h3>
      {children}
    </section>
  );
}

function Requirements({ result }: { result: Result }) {
  return (
    <ul className="divide-y divide-line">
      {result.requirements.map((r, i) => (
        <li key={i} className="grid grid-cols-[1rem_1fr] gap-x-4 py-3.5 sm:grid-cols-[1rem_1fr_1.1fr]">
          <span className="pt-1.5">
            <StatusDot status={r.status} />
          </span>
          <span className="text-[17px] leading-snug">
            {r.requirement}
            {r.importance === "tercih" && <span className="ml-2 text-sm text-faint">tercih</span>}
          </span>
          <span className={`col-start-2 mt-1 text-[15px] leading-snug sm:col-start-3 sm:mt-0 ${r.status === "yok" ? "text-faint" : "text-soft"}`}>
            {r.evidence}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Formula({ result }: { result: Result }) {
  const total = result.requirements.reduce((s, r) => s + WEIGHT[r.importance], 0);
  const got = result.requirements.reduce((s, r) => s + WEIGHT[r.importance] * CREDIT[r.status], 0);
  return (
    <details className="text-sm text-soft">
      <summary className="cursor-pointer select-none hover:text-ink">Bu sayı nereden geliyor?</summary>
      <p className="mt-3 max-w-xl leading-relaxed">
        Puanı yapay zekâ söylemiyor; şart listesinden hesaplanıyor. Zorunlu şart 2, tercih 1 ağırlığında. Karşılanan şart
        tam, kısmen karşılanan yarım puan alıyor. Bu ilanda {got.toLocaleString("tr-TR")} / {total}, yani {result.score}.
        Zorunlu bir şart eksikse sonuç &quot;güçlü&quot; çıkamaz.
      </p>
    </details>
  );
}

export function ResultCard({ result, mode, compact = false }: { result: Result; mode: Mode; compact?: boolean }) {
  const you = mode === "aday";
  return (
    <article className="space-y-12">
      {!compact && (
        <header className="rise flex flex-col items-center text-center">
          <Circles score={result.score} />
          <p className="mt-2 text-sm text-soft">
            {VERDICT[result.verdict]} · {result.total} şartın {result.met} tanesi tam karşılanıyor
          </p>
          <h2 className="mt-5 max-w-2xl text-balance text-[28px] font-semibold leading-[1.2] tracking-[-0.01em] sm:text-[34px]">
            {result.headline}
          </h2>
        </header>
      )}
      {compact && <p className="text-xl font-medium leading-snug">{result.headline}</p>}

      <section className="rise rounded-2xl bg-cobalt px-7 py-7 text-white sm:px-9" style={{ animationDelay: "120ms" }}>
        <p className="text-sm text-white/70">{you ? "Yapacağın tek şey" : "Görüşmede odaklanın"}</p>
        <p className="mt-2 text-2xl font-semibold leading-tight">{result.top_move.title}</p>
        <p className="mt-2 max-w-xl leading-relaxed text-white/85">{result.top_move.why}</p>
      </section>

      {result.what_if.length > 0 && (
        <Section title={you ? "Puanını en çok yükseltecek şartlar" : "Bu açıklar kapanırsa"} delay={200}>
          <ul className="grid gap-3 sm:grid-cols-3">
            {result.what_if.map((w) => (
              <li key={w.requirement} className="rounded-xl border border-line p-4">
                <p className="text-[15px] leading-snug">{w.requirement}</p>
                <p className="mt-3 text-sm text-soft" style={{ fontFeatureSettings: "'tnum'" }}>
                  {result.score} <span className="text-faint">→</span>{" "}
                  <span className="text-2xl font-semibold text-cobalt">{w.score}</span>
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {result.quick_wins.length > 0 && (
        <Section title={you ? "Kısa sürede kapatabileceklerin" : "İşe başladıktan sonra kısa sürede kapanabilir"} delay={260}>
          <ul className="space-y-5">
            {result.quick_wins.map((q) => (
              <li key={q.skill} className="grid grid-cols-[5.5rem_1fr] gap-4">
                <span className="h-fit rounded-full bg-cobalt-soft px-2.5 py-1 text-center text-xs font-medium text-cobalt">{q.effort}</span>
                <span>
                  <span className="font-medium">{q.skill}</span>
                  <span className="mt-1 block leading-relaxed text-soft">{q.how}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {result.likely_questions.length > 0 && (
        <Section title={you ? "Mülakatta seni bekleyen sorular" : "Sorulacak sorular"} delay={320}>
          <ul className="space-y-6">
            {result.likely_questions.map((q) => (
              <li key={q.question}>
                <p className="text-lg font-medium leading-snug">“{q.question}”</p>
                <p className="mt-1 text-sm text-faint">{q.why}</p>
                <p className="mt-2 leading-relaxed text-soft">
                  <span className="text-ink">İyi bir cevap:</span> {q.hint}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Şart şart" delay={380}>
        <Requirements result={result} />
      </Section>

      {result.posting_signals.length > 0 && (
        <Section title="İlanın satır arası" delay={440}>
          <ul className="space-y-3">
            {result.posting_signals.map((s) => (
              <li key={s} className="border-l-2 border-cobalt pl-4 leading-relaxed">{s}</li>
            ))}
          </ul>
        </Section>
      )}

      <Formula result={result} />
    </article>
  );
}
