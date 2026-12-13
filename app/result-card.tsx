import type { Mode, Result } from "@/lib/schema";
import { CREDIT, WEIGHT } from "@/lib/score";
import { Overlap, StatusGlyph } from "./marks";

const VERDICT_NOTE = {
  güçlü: "Zorunlu şartların hepsi karşılanıyor.",
  orta: "Temel uyum var; birkaç şart eksik ya da belirsiz.",
  zayıf: "İlanın önemli şartlarının çoğu CV'de görünmüyor.",
} as const;

function Ledger({ result }: { result: Result }) {
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
          <th className="w-8 pb-2 font-normal" />
          <th className="pb-2 font-normal">İlanın istediği</th>
          <th className="hidden pb-2 font-normal sm:table-cell">CV&apos;deki kanıt</th>
        </tr>
      </thead>
      <tbody>
        {result.requirements.map((r, i) => (
          <tr key={i} className="border-t border-rule align-top">
            <td className="py-3 pr-2 pt-[18px]">
              <StatusGlyph status={r.status} />
            </td>
            <td className="py-3 pr-4">
              <span className="text-[17px] leading-snug">{r.requirement}</span>
              <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-muted">
                {r.importance === "zorunlu" ? "zorunlu" : "tercih"}
              </span>
              <p className="mt-1 text-[15px] italic leading-snug text-muted sm:hidden">“{r.evidence}”</p>
            </td>
            <td className="hidden py-3 text-[15px] italic leading-snug text-muted sm:table-cell">
              {r.evidence === "CV'de geçmiyor" ? <span className="not-italic text-miss">CV&apos;de geçmiyor</span> : `“${r.evidence}”`}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HowScored({ result }: { result: Result }) {
  const total = result.requirements.reduce((s, r) => s + WEIGHT[r.importance], 0);
  const got = result.requirements.reduce((s, r) => s + WEIGHT[r.importance] * CREDIT[r.status], 0);
  return (
    <details className="font-mono text-xs text-muted">
      <summary className="cursor-pointer select-none hover:text-ink">Puan nasıl hesaplandı?</summary>
      <p className="mt-2 leading-relaxed">
        Zorunlu şart 2, tercih 1 puan ağırlığında. “var” tam, “kısmen” yarım puan alır, “yok” almaz.
        <br />
        Bu ilanda: {got.toLocaleString("tr-TR")} / {total} → %{result.score}. Model puan uydurmaz; puan yukarıdaki tablodan hesaplanır.
      </p>
    </details>
  );
}

export function ResultCard({ result, mode, compact = false }: { result: Result; mode: Mode; compact?: boolean }) {
  return (
    <article className={compact ? "space-y-6" : "space-y-8 border border-rule bg-sheet px-6 py-8 shadow-[0_1px_0_#d9d1c3,0_12px_30px_-18px_rgba(28,27,25,.35)] sm:px-10"}>
      {!compact && (
        <header className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
          <Overlap score={result.score} />
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              Uyum raporu · {result.met}/{result.total} şart karşılanıyor
            </p>
            <h2 className="mt-2 text-3xl font-semibold">
              {result.verdict === "güçlü" ? "Güçlü uyum" : result.verdict === "orta" ? "Orta uyum" : "Zayıf uyum"}
            </h2>
            <p className="mt-1 text-sm text-muted">{VERDICT_NOTE[result.verdict]}</p>
            <p className="mt-3 text-[17px] leading-relaxed">{result.summary}</p>
          </div>
        </header>
      )}
      {compact && <p className="text-[17px] leading-relaxed">{result.summary}</p>}

      <Ledger result={result} />

      {result.next_steps.length > 0 && (
        <section>
          <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            {mode === "aday" ? "Bu ilan için CV'nizde" : "Mülakatta sorun"}
          </h3>
          <ol className="mt-3 space-y-2">
            {result.next_steps.map((s, i) => (
              <li key={i} className="flex gap-3 text-[16px] leading-snug">
                <span className="font-mono text-xs text-miss">{String(i + 1).padStart(2, "0")}</span>
                {s}
              </li>
            ))}
          </ol>
        </section>
      )}

      <HowScored result={result} />
    </article>
  );
}
