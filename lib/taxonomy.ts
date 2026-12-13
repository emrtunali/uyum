/** Fixed vocabularies, so anonymous records from different people can be compared. */

export const ROLE_FAMILIES = [
  "Backend",
  "Frontend",
  "Full-stack",
  "Mobil",
  "Veri ve yapay zekâ",
  "DevOps ve bulut",
  "Test ve kalite",
  "Ürün ve proje",
  "Tasarım",
  "İnsan kaynakları",
  "Satış ve pazarlama",
  "Finans ve muhasebe",
  "Operasyon ve lojistik",
  "Diğer",
] as const;
export type RoleFamily = (typeof ROLE_FAMILIES)[number];

export const LEVELS = ["stajyer", "junior", "mid", "senior", "lead"] as const;
export type Level = (typeof LEVELS)[number];

export const CITIES = ["İstanbul", "Ankara", "İzmir", "Diğer şehir", "Uzaktan"] as const;
export type City = (typeof CITIES)[number];

/** Experience bands for salary tables: wide enough to fill up, narrow enough to mean something. */
export const EXP_BANDS = [
  { id: "0-1", label: "0–1 yıl", min: 0, max: 1 },
  { id: "2-3", label: "2–3 yıl", min: 2, max: 3 },
  { id: "4-6", label: "4–6 yıl", min: 4, max: 6 },
  { id: "7-10", label: "7–10 yıl", min: 7, max: 10 },
  { id: "11+", label: "11+ yıl", min: 11, max: 99 },
] as const;
export type ExpBand = (typeof EXP_BANDS)[number]["id"];

export function bandOf(years: number): ExpBand {
  return EXP_BANDS.find((b) => years >= b.min && years <= b.max)!.id;
}

/** Below this many records a group is not shown: too few to be useful, too few to stay anonymous. */
export const MIN_GROUP = 5;

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/** "PostgreSQL 14+", "postgresql", "Postgre SQL" → "postgresql" */
export function skillKey(s: string): string {
  return s
    .replace(/I/g, "ı")
    .replace(/İ/g, "i")
    .toLowerCase()
    .replace(/[çğıöşüâîû]/g, (c) => FOLD[c])
    .replace(/\(.*?\)/g, "")
    .replace(/\s+v?\d+(\.\d+)*\+?\s*$/, "") // trailing version: "PostgreSQL 14+", "Python 3"
    .replace(/\d+\s*\+?\s*(yil|yıl|year)s?/g, "")
    .replace(/[^a-z0-9#+]/g, "");
}
