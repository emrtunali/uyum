import type { Analysis, Mode } from "@/lib/schema";

function color(score: number) {
  return score >= 75 ? "#0f9d8f" : score >= 50 ? "#d99a1e" : "#d4533b";
}

export function ScoreBadge({ score, small = false }: { score: number; small?: boolean }) {
  const size = small ? 48 : 96;
  const stroke = small ? 5 : 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Uyum puanı ${score}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color(score)}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={small ? 15 : 28} fontWeight={700} fill="#0e1a2b">
        {score}
      </text>
    </svg>
  );
}

function List({ title, items, tone }: { title: string; items: string[]; tone: "good" | "bad" | "plain" }) {
  if (!items.length) return null;
  const dot = tone === "good" ? "bg-accent" : tone === "bad" ? "bg-red-400" : "bg-slate-400";
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      <ul className="space-y-1.5">
        {items.map((t, i) => (
          <li key={i} className="flex gap-2 text-sm leading-snug text-slate-700">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dot}`} />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Chips({ items, tone }: { items: string[]; tone: "good" | "bad" }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((t, i) => (
        <span
          key={i}
          className={`rounded-full px-2.5 py-1 text-xs ${tone === "good" ? "bg-teal-50 text-teal-800" : "bg-red-50 text-red-700"}`}
        >
          {t}
        </span>
      ))}
    </div>
  );
}

export function ResultCard({ result, mode, bare = false }: { result: Analysis; mode: Mode; bare?: boolean }) {
  return (
    <div className={bare ? "space-y-5" : "space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"}>
      {!bare && (
        <div className="flex items-center gap-5">
          <ScoreBadge score={result.score} />
          <div>
            <p className="text-sm uppercase tracking-wide text-slate-500">Uyum: {result.verdict}</p>
            <p className="mt-1 leading-snug">{result.summary}</p>
          </div>
        </div>
      )}
      {bare && <p className="leading-snug">{result.summary}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold">Eşleşen</h3>
          <Chips items={result.matched} tone="good" />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold">Eksik</h3>
          <Chips items={result.missing} tone="bad" />
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <List title="Güçlü yanlar" items={result.strengths} tone="good" />
        <List title="Açık noktalar" items={result.gaps} tone="bad" />
      </div>
      <List title={mode === "aday" ? "CV'yi güçlendirmek için" : "Mülakatta sorulabilecekler"} items={result.next_steps} tone="plain" />
    </div>
  );
}
