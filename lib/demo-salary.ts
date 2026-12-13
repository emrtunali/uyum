import type { SalaryRecord } from "./salary";
import { salaryStats } from "./salary.ts";
import { CITIES, ROLE_FAMILIES, type RoleFamily } from "./taxonomy.ts";

/** Fictional salaries for /maas?ornek. Shapes only: not real market data. */
function demoRecords(): SalaryRecord[] {
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: SalaryRecord[] = [];
  for (const role of ROLE_FAMILIES) {
    const base = 38_000 + (role.length % 7) * 6_000;
    for (let i = 0; i < 90; i++) {
      const years = Math.floor(rnd() ** 1.6 * 16);
      const level = base * (1 + years * 0.17) * (0.8 + rnd() * 0.45);
      const expect = rnd() < 0.35;
      out.push({
        kind: expect ? "beklenti" : "mevcut",
        role_family: role,
        years,
        city: CITIES[Math.floor(rnd() * CITIES.length)],
        net: Math.round((expect ? level * (1.15 + rnd() * 0.3) : level) / 500) * 500,
        verified: !expect && rnd() < 0.55,
        month: "2026-12",
      });
    }
  }
  return out;
}

const records = demoRecords();
export const demoSalaryStats = (role: RoleFamily, city?: string) => salaryStats(records, role, city);
