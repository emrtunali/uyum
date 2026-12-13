import type { Requirement } from "./schema";
import { MIN_GROUP, skillKey, type Level, type RoleFamily } from "./taxonomy.ts";

/** What is kept when someone chooses to contribute: no CV text, no name, no posting text. */
export type AnalysisRecord = {
  role_family: RoleFamily;
  level: Level;
  score: number;
  reqs: { skill: string; importance: Requirement["importance"]; status: Requirement["status"] }[];
};

export type SkillPosition = {
  skill: string;
  you: Requirement["status"];
  /** share of comparable candidates who had it, among those whose postings asked for it */
  peersHave: number;
  /** how often postings for this role ask for it */
  demand: number;
  kind: "eşik" | "fark" | "avantaj" | "olağan";
};

export type Market = {
  role_family: RoleFamily;
  peers: number;
  /** share of comparable candidates with a lower score */
  percentile: number;
  /** peer scores in ten buckets (0–9, 10–19, … 90–100), for the distribution chart */
  histogram: number[];
  demand: { skill: string; share: number }[];
  positions: SkillPosition[];
};

/**
 * Compare one result with earlier anonymous records of the same role family.
 * Returns null until there are enough records to say something without identifying anyone.
 */
export function marketFor(
  role: RoleFamily,
  score: number,
  reqs: Pick<Requirement, "skill" | "status">[],
  records: AnalysisRecord[],
): Market | null {
  const peers = records.filter((r) => r.role_family === role);
  if (peers.length < MIN_GROUP) return null;

  // how often each skill shows up in this role's postings
  const asked = new Map<string, { name: string; n: number; have: number }>();
  for (const p of peers) {
    const seen = new Set<string>();
    for (const q of p.reqs) {
      const k = skillKey(q.skill);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      const e = asked.get(k) ?? { name: q.skill, n: 0, have: 0 };
      e.n += 1;
      e.have += q.status === "var" ? 1 : q.status === "kısmen" ? 0.5 : 0;
      asked.set(k, e);
    }
  }

  const demand = [...asked.values()]
    .filter((e) => e.n >= MIN_GROUP)
    .map((e) => ({ skill: e.name, share: e.n / peers.length }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 8);

  const positions: SkillPosition[] = [];
  for (const r of reqs) {
    const e = asked.get(skillKey(r.skill));
    if (!e || e.n < MIN_GROUP) continue;
    const peersHave = e.have / e.n;
    const missing = r.status !== "var";
    const kind: SkillPosition["kind"] =
      missing && peersHave >= 0.6 ? "eşik" : missing && peersHave <= 0.3 ? "fark" : !missing && peersHave <= 0.4 ? "avantaj" : "olağan";
    positions.push({ skill: r.skill, you: r.status, peersHave, demand: e.n / peers.length, kind });
  }
  // the ones that change a decision first: thresholds you miss, then your rare strengths
  const order = { eşik: 0, avantaj: 1, fark: 2, olağan: 3 };
  positions.sort((a, b) => order[a.kind] - order[b.kind] || b.peersHave - a.peersHave);

  const lower = peers.filter((p) => p.score < score).length + 0.5 * peers.filter((p) => p.score === score).length;
  const histogram = Array.from({ length: 10 }, () => 0);
  for (const p of peers) histogram[Math.min(9, Math.floor(p.score / 10))] += 1;
  return { role_family: role, peers: peers.length, percentile: lower / peers.length, histogram, demand, positions };
}
