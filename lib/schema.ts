import * as z from "zod/v4";

export const MODES = ["aday", "isveren"] as const;
export type Mode = (typeof MODES)[number];

/** What the model must return for one CV against one job posting. */
export const AnalysisSchema = z.object({
  score: z.number().int().min(0).max(100),
  verdict: z.enum(["güçlü", "orta", "zayıf"]),
  summary: z.string(),
  // Short, anonymous description of the candidate (no name, age, gender, photo, nationality).
  profile_label: z.string(),
  matched: z.array(z.string()),
  missing: z.array(z.string()),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  // aday: honest CV improvements; isveren: interview questions to verify the gaps.
  next_steps: z.array(z.string()),
});

export type Analysis = z.infer<typeof AnalysisSchema>;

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
