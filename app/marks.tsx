import type { Requirement } from "@/lib/schema";

const COLOR = { var: "var(--color-met)", kısmen: "var(--color-part)", yok: "var(--color-miss)" } as const;
export const STATUS_LABEL = { var: "var", kısmen: "kısmen", yok: "yok" } as const;

/** ● var, ◐ kısmen, ○ yok: readable without colour too. */
export function StatusGlyph({ status, size = 14 }: { status: Requirement["status"]; size?: number }) {
  const c = COLOR[status];
  const r = size / 2 - 1.5;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={STATUS_LABEL[status]} role="img">
      <circle cx={size / 2} cy={size / 2} r={r} fill={status === "var" ? c : "none"} stroke={c} strokeWidth={1.6} />
      {status === "kısmen" && (
        <path d={`M ${size / 2} ${size / 2 - r} A ${r} ${r} 0 0 1 ${size / 2} ${size / 2 + r} Z`} fill={c} />
      )}
    </svg>
  );
}

/** The logo and the score: two overlapping sheets, posting and CV. */
export function Overlap({ score, size = 168, label = true }: { score?: number; size?: number; label?: boolean }) {
  const r = size * 0.3;
  const cy = size / 2;
  const shift = score === undefined ? r * 0.55 : r * (1.15 - (score / 100) * 0.95); // closer = more overlap
  const lx = size / 2 - shift;
  const rx = size / 2 + shift;
  return (
    <svg width={size} height={size * 0.78} viewBox={`0 ${size * 0.11} ${size} ${size * 0.78}`} role="img"
      aria-label={score === undefined ? "uyum" : `Uyum puanı ${score}`}>
      <defs>
        <clipPath id={`left-${size}`}>
          <circle cx={lx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <circle cx={lx} cy={cy} r={r} fill="none" stroke="var(--color-ink)" strokeWidth={1.4} />
      <circle cx={rx} cy={cy} r={r} fill="none" stroke="var(--color-ink)" strokeWidth={1.4} strokeDasharray="3 3" />
      <circle cx={rx} cy={cy} r={r} fill="var(--color-miss)" opacity={0.9} clipPath={`url(#left-${size})`} />
      {score !== undefined && (
        <text x={size / 2} y={cy} textAnchor="middle" dominantBaseline="central" fill="var(--color-sheet)"
          fontFamily="var(--font-fraunces)" fontWeight={600} fontSize={size * 0.15}>
          {score}
        </text>
      )}
      {label && score !== undefined && (
        <>
          <text x={lx - r * 0.55} y={cy + r + size * 0.08} textAnchor="middle" fontFamily="var(--font-plex-mono)"
            fontSize={size * 0.06} fill="var(--color-muted)">İLAN</text>
          <text x={rx + r * 0.55} y={cy + r + size * 0.08} textAnchor="middle" fontFamily="var(--font-plex-mono)"
            fontSize={size * 0.06} fill="var(--color-muted)">CV</text>
        </>
      )}
    </svg>
  );
}

/** One small square per requirement: the candidate's coverage at a glance. */
export function Strip({ reqs }: { reqs: Requirement[] }) {
  return (
    <span className="inline-flex gap-[3px]" aria-label="Şart bazında uyum">
      {reqs.map((r, i) => (
        <span
          key={i}
          title={`${r.requirement}: ${r.status}`}
          className={`h-3 ${r.importance === "zorunlu" ? "w-3" : "w-2"} rounded-[2px]`}
          style={{
            background: r.status === "yok" ? "transparent" : COLOR[r.status],
            opacity: r.status === "kısmen" ? 0.65 : 1,
            boxShadow: r.status === "yok" ? `inset 0 0 0 1.5px ${COLOR.yok}` : undefined,
          }}
        />
      ))}
    </span>
  );
}
