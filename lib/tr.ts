/** Turkish suffixes after a percentage follow how the number is read aloud: %34'ünde, %27'sinde, %90'ında. */
const UNITS = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];

function lastWord(n: number): string {
  n = Math.abs(Math.round(n));
  if (n === 0) return "sıfır";
  if (n % 10) return UNITS[n % 10];
  if (n % 100) return TENS[(n % 100) / 10];
  if (n % 1000) return "yüz";
  return "bin";
}

/** "%34" + possessive + case: pct(34, "de") → "%34'ünde", pct(27, "den") → "%27'sinden" */
export function pct(n: number, kase: "de" | "den"): string {
  const w = lastWord(n);
  const vowel = [...w].reverse().find((c) => "aeıioöuü".includes(c))!;
  const poss = { a: "ı", ı: "ı", o: "u", u: "u", e: "i", i: "i", ö: "ü", ü: "ü" }[vowel]!;
  const front = "eiöü".includes(vowel);
  const s = "aeıioöuü".includes(w.at(-1)!) ? "s" : "";
  return `%${Math.round(n)}'${s}${poss}${kase === "de" ? (front ? "nde" : "nda") : front ? "nden" : "ndan"}`;
}
