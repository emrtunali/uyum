import type { Requirement } from "@/lib/schema";

/** ● var, ◐ kısmen, ○ yok: one colour, readable without it. */
export function StatusDot({ status, size = 12 }: { status: Requirement["status"]; size?: number }) {
  const r = size / 2 - 1.25;
  const c = size / 2;
  const label = { var: "var", kısmen: "kısmen", yok: "yok" }[status];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className="shrink-0">
      <circle cx={c} cy={c} r={r} fill={status === "var" ? "var(--color-cobalt)" : "none"}
        stroke={status === "yok" ? "var(--color-faint)" : "var(--color-cobalt)"} strokeWidth={1.5} />
      {status === "kısmen" && <path d={`M ${c} ${c - r} A ${r} ${r} 0 0 1 ${c} ${c + r} Z`} fill="var(--color-cobalt)" />}
    </svg>
  );
}

/**
 * The mark and the score are the same drawing: the posting (ink) and the CV (cobalt).
 * The better they match, the further the circles overlap.
 */
export function Circles({ score, size = 220, reading = false }: { score?: number; size?: number; reading?: boolean }) {
  const r = size * 0.27;
  const cy = size * 0.32;
  const gap = score === undefined ? r * 0.7 : r * (1.2 - (score / 100) * 1.0);
  const lx = size / 2 - gap;
  const rx = size / 2 + gap;
  const id = `clip-${size}-${score ?? "x"}`;
  return (
    <svg width={size} height={size * 0.64} viewBox={`0 0 ${size} ${size * 0.64}`} role="img"
      aria-label={score === undefined ? "uyum" : `Uyum: ${score}`}>
      <defs>
        <clipPath id={id}>
          <circle cx={lx} cy={cy} r={r} className={reading ? "meet-left" : undefined} />
        </clipPath>
      </defs>
      <g className={reading ? "meet-left" : undefined}>
        <circle cx={lx} cy={cy} r={r} fill="none" stroke="var(--color-ink)" strokeWidth={1.5} />
      </g>
      <g className={reading ? "meet-right" : undefined}>
        <circle cx={rx} cy={cy} r={r} fill="none" stroke="var(--color-cobalt)" strokeWidth={1.5} />
        <circle cx={rx} cy={cy} r={r} fill="var(--color-cobalt)" clipPath={`url(#${id})`} />
      </g>
      {score !== undefined && !reading && (
        <text x={size / 2} y={cy} textAnchor="middle" dominantBaseline="central" fill="#fff"
          fontWeight={600} fontSize={size * 0.12} style={{ fontFeatureSettings: "'tnum'" }}>
          {score}
        </text>
      )}
    </svg>
  );
}

/** One mark per requirement: a candidate's coverage at a glance. Bigger = must-have. */
export function Strip({ reqs }: { reqs: Requirement[] }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label="Şart bazında uyum">
      {reqs.map((r, i) => (
        <span key={i} title={`${r.requirement}: ${r.status}`}>
          <StatusDot status={r.status} size={r.importance === "zorunlu" ? 11 : 8} />
        </span>
      ))}
    </span>
  );
}
