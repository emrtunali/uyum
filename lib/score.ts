import type { Analysis, Requirement, Result, Verdict, WhatIf } from "./schema";

/** Must-haves count twice as much as nice-to-haves; a partial match earns half. */
export const WEIGHT = { zorunlu: 2, tercih: 1 } as const;
export const CREDIT = { var: 1, kısmen: 0.5, yok: 0 } as const;

export function scoreOf(reqs: Requirement[]): number {
  const total = reqs.reduce((s, r) => s + WEIGHT[r.importance], 0);
  if (total === 0) return 0;
  const got = reqs.reduce((s, r) => s + WEIGHT[r.importance] * CREDIT[r.status], 0);
  return Math.round((100 * got) / total);
}

export function verdictOf(score: number, reqs: Requirement[]): Verdict {
  // A missing must-have caps the verdict at "orta", whatever the arithmetic says.
  const missingMust = reqs.some((r) => r.importance === "zorunlu" && r.status === "yok");
  if (score >= 75 && !missingMust) return "güçlü";
  return score >= 50 ? "orta" : "zayıf";
}

/** For every unmet row: the score if that one row became "var". Biggest gains first. */
export function whatIf(reqs: Requirement[], limit = 3): WhatIf[] {
  const now = scoreOf(reqs);
  return reqs
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r.status !== "var")
    .map(({ r, i }) => ({
      requirement: r.requirement,
      score: scoreOf(reqs.map((x, k) => (k === i ? { ...x, status: "var" as const } : x))),
    }))
    .filter((w) => w.score > now)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function toResult(a: Analysis): Result {
  const score = scoreOf(a.requirements);
  return {
    ...a,
    score,
    verdict: verdictOf(score, a.requirements),
    met: a.requirements.filter((r) => r.status === "var").length,
    total: a.requirements.length,
    what_if: whatIf(a.requirements),
  };
}
