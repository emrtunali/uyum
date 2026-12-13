import * as z from "zod/v4";
import { CITIES, EXP_BANDS, MIN_GROUP, ROLE_FAMILIES, bandOf, type ExpBand, type RoleFamily } from "./taxonomy.ts";

export const SALARY_KINDS = ["mevcut", "beklenti"] as const;
export type SalaryKind = (typeof SALARY_KINDS)[number];

/** Net monthly TRY. Outside this range an entry is almost certainly a typo (yearly, gross, extra zero). */
export const SALARY_RANGE = { min: 10_000, max: 2_000_000 };

export const SalaryInput = z.object({
  kind: z.enum(SALARY_KINDS),
  role_family: z.enum(ROLE_FAMILIES),
  years: z.coerce.number().int().min(0).max(45),
  city: z.enum(CITIES),
  net: z.coerce.number().int().min(SALARY_RANGE.min).max(SALARY_RANGE.max),
});
export type SalaryInput = z.infer<typeof SalaryInput>;

export type SalaryRecord = SalaryInput & { verified: boolean; month: string };

export type Spread = { n: number; p25: number; median: number; p75: number } | { n: number; hidden: true };

export type BandStats = {
  band: ExpBand;
  label: string;
  verified: Spread; // current salaries backed by a payslip
  reported: Spread; // all current salaries, with or without a document
  expected: Spread; // what people ask for
  /** median expectation vs median current salary, when both are visible */
  gap: number | null;
};

export function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return Math.round(sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo));
}

export function spread(values: number[]): Spread {
  if (values.length < MIN_GROUP) return { n: values.length, hidden: true };
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, p25: quantile(s, 0.25), median: quantile(s, 0.5), p75: quantile(s, 0.75) };
}

const visible = (s: Spread): s is { n: number; p25: number; median: number; p75: number } => !("hidden" in s);

export function salaryStats(records: SalaryRecord[], role: RoleFamily, city?: string): BandStats[] {
  const mine = records.filter((r) => r.role_family === role && (!city || r.city === city));
  return EXP_BANDS.map((b) => {
    const inBand = mine.filter((r) => bandOf(r.years) === b.id);
    const current = inBand.filter((r) => r.kind === "mevcut");
    const verified = spread(current.filter((r) => r.verified).map((r) => r.net));
    const reported = spread(current.map((r) => r.net));
    const expected = spread(inBand.filter((r) => r.kind === "beklenti").map((r) => r.net));
    const base = visible(verified) ? verified : visible(reported) ? reported : null;
    const gap = base && visible(expected) ? expected.median / base.median - 1 : null;
    return { band: b.id, label: b.label, verified, reported, expected, gap };
  });
}

// ── payslip check ────────────────────────────────────────────────────────────

/** What is read from a payslip. Names, ID numbers and IBANs are never asked for. */
export const PayslipSchema = z.object({
  is_payslip: z.boolean(),
  net_pay: z.number().nullable(),
  currency: z.string().nullable(),
  period: z.string().nullable(), // YYYY-MM
});
export type Payslip = z.infer<typeof PayslipSchema>;

/**
 * A payslip backs a declared salary when it is a payslip, in TRY, from the last 13 months,
 * and its net pay is within 10% of what the person typed.
 */
export function payslipBacks(p: Payslip, declaredNet: number, today = new Date()): { ok: boolean; reason: string } {
  if (!p.is_payslip) return { ok: false, reason: "Belge bir bordroya benzemiyor." };
  if (p.currency && !/^(TRY|TL|₺)$/i.test(p.currency.trim())) return { ok: false, reason: "Bordro TL cinsinden değil." };
  if (p.net_pay === null) return { ok: false, reason: "Bordroda net tutar okunamadı." };
  if (!p.period || !/^\d{4}-\d{2}$/.test(p.period)) return { ok: false, reason: "Bordronun dönemi okunamadı." };
  const [y, m] = p.period.split("-").map(Number);
  const months = (today.getFullYear() - y) * 12 + (today.getMonth() + 1 - m);
  if (months < 0 || months > 13) return { ok: false, reason: "Bordro son 13 aya ait değil." };
  if (Math.abs(p.net_pay - declaredNet) / declaredNet > 0.1)
    return { ok: false, reason: "Bordrodaki net tutar yazdığın rakamla uyuşmuyor." };
  return { ok: true, reason: "Bordro yazdığın rakamı doğruluyor." };
}
