import * as z from "zod/v4";
import type { Market } from "./market";
import { LEVELS, ROLE_FAMILIES } from "./taxonomy.ts";

export const MODES = ["aday", "isveren"] as const;
export type Mode = (typeof MODES)[number];

/**
 * What the model returns: the posting broken into requirements, each one checked against the CV
 * with a piece of evidence. The score is NOT asked from the model; lib/score.ts computes it from
 * this table so every point can be traced back to a line of the posting.
 */
export const RequirementSchema = z.object({
  requirement: z.string(),
  // Short canonical name of the skill behind the requirement ("Docker", "İngilizce", "SQL"), for anonymous comparison.
  skill: z.string(),
  importance: z.enum(["zorunlu", "tercih"]),
  status: z.enum(["var", "kısmen", "yok"]),
  // A short quote or paraphrase from the CV, or "CV'de geçmiyor".
  evidence: z.string(),
});

export const AnalysisSchema = z.object({
  // Anonymous: role and level only, never a name.
  profile_label: z.string(),
  // Fixed vocabularies so anonymous records can be compared across people.
  role_family: z.enum(ROLE_FAMILIES),
  level: z.enum(LEVELS),
  // One sentence a person would actually say: the strongest point and the biggest gap.
  headline: z.string(),
  requirements: z.array(RequirementSchema),
  // The single most valuable move for this posting.
  top_move: z.object({ title: z.string(), why: z.string() }),
  // Gaps that can realistically be closed soon, with an honest effort estimate.
  quick_wins: z.array(
    z.object({ skill: z.string(), effort: z.enum(["1 gün", "1 hafta", "1 ay"]), how: z.string() }),
  ),
  // aday: questions this CV will likely trigger; isveren: questions to ask. hint = what a good answer shows.
  likely_questions: z.array(z.object({ question: z.string(), why: z.string(), hint: z.string() })),
  // Reading between the lines of the posting: seniority signals, unusual demands, what really matters.
  posting_signals: z.array(z.string()),
});

export type Requirement = z.infer<typeof RequirementSchema>;
export type Analysis = z.infer<typeof AnalysisSchema>;
export type Verdict = "güçlü" | "orta" | "zayıf";
export type WhatIf = { requirement: string; score: number };
export type Result = Analysis & {
  score: number;
  verdict: Verdict;
  met: number;
  total: number;
  what_if: WhatIf[];
  market?: Market | null;
  contributed?: boolean;
};

export const LIMITS = {
  maxPdfBytes: 5 * 1024 * 1024,
  maxJobChars: 20_000,
  minJobChars: 80,
  maxCvTextChars: 30_000,
};

export type AnalyzeInput =
  | { mode: Mode; job: string; cv: { kind: "pdf"; base64: string } }
  | { mode: Mode; job: string; cv: { kind: "text"; text: string } };

/** Validates raw form values; returns an error message in Turkish or null. */
export function validateInput(v: {
  mode: unknown;
  job: unknown;
  pdfSize?: number;
  pdfType?: string;
  cvText?: unknown;
}): string | null {
  if (!MODES.includes(v.mode as Mode)) return "Geçersiz mod.";
  if (typeof v.job !== "string" || v.job.trim().length < LIMITS.minJobChars)
    return "İlan metni çok kısa. İlanın tamamını yapıştırın.";
  if (v.job.length > LIMITS.maxJobChars) return "İlan metni çok uzun.";
  const hasPdf = typeof v.pdfSize === "number" && v.pdfSize > 0;
  const hasText = typeof v.cvText === "string" && v.cvText.trim().length > 0;
  if (!hasPdf && !hasText) return "Bir CV yükleyin (PDF) ya da CV metnini yapıştırın.";
  if (hasPdf) {
    if (v.pdfType !== "application/pdf") return "CV dosyası PDF olmalı.";
    if (v.pdfSize! > LIMITS.maxPdfBytes) return "PDF en fazla 5 MB olabilir.";
  }
  if (hasText && (v.cvText as string).length > LIMITS.maxCvTextChars) return "CV metni çok uzun.";
  return null;
}
