import { test } from "node:test";
import assert from "node:assert/strict";
import { marketFor, type AnalysisRecord } from "../lib/market.ts";
import { payslipBacks, salaryStats, spread, type SalaryRecord } from "../lib/salary.ts";
import { bandOf, skillKey } from "../lib/taxonomy.ts";

const rec = (score: number, docker: "var" | "yok", aws: "var" | "yok"): AnalysisRecord => ({
  role_family: "Backend",
  level: "junior",
  score,
  reqs: [
    { skill: "Docker", importance: "zorunlu", status: docker },
    { skill: "AWS", importance: "tercih", status: aws },
    { skill: "Python", importance: "zorunlu", status: "var" },
  ],
});

test("skill names from different postings meet on one key", () => {
  assert.equal(skillKey("PostgreSQL 14+"), skillKey("postgresql"));
  assert.equal(skillKey("İngilizce"), skillKey("ingilizce"));
  assert.equal(skillKey("C#"), "c#");
});

test("nothing is shown below five comparable records", () => {
  const few = [rec(50, "var", "yok"), rec(60, "var", "yok")];
  assert.equal(marketFor("Backend", 70, [{ skill: "Docker", status: "yok" }], few), null);
});

test("a skill most peers have is a threshold; one few have is a differentiator", () => {
  const peers = [rec(80, "var", "yok"), rec(70, "var", "yok"), rec(65, "var", "yok"), rec(40, "var", "var"), rec(55, "yok", "yok")];
  const m = marketFor("Backend", 66, [{ skill: "docker", status: "yok" }, { skill: "AWS", status: "var" }], peers)!;
  assert.equal(m.peers, 5);
  assert.equal(m.positions[0].skill, "docker");
  assert.equal(m.positions[0].kind, "eşik");
  assert.equal(m.positions.find((p) => p.skill === "AWS")!.kind, "avantaj");
  assert.equal(m.percentile, 0.6); // 40, 55, 65 are below 66
  assert.equal(m.demand[0].share, 1);
});

test("other role families are not mixed in", () => {
  const peers = Array.from({ length: 6 }, () => ({ ...rec(50, "var", "var"), role_family: "Tasarım" as const }));
  assert.equal(marketFor("Backend", 50, [], peers), null);
});

const sal = (kind: "mevcut" | "beklenti", years: number, net: number, verified = false): SalaryRecord => ({
  kind, role_family: "Backend", years, city: "İstanbul", net, verified, month: "2026-12",
});

test("salary bands hide small groups and compare expectations with reality", () => {
  const recs = [
    ...[60, 65, 70, 75, 80].map((k) => sal("mevcut", 2, k * 1000, true)),
    ...[80, 85, 90, 95, 100].map((k) => sal("beklenti", 3, k * 1000)),
    sal("mevcut", 8, 150000, true),
  ];
  const s = salaryStats(recs, "Backend");
  const b = s.find((x) => x.band === "2-3")!;
  assert.deepEqual(b.verified, { n: 5, p25: 65000, median: 70000, p75: 75000 });
  assert.equal(Math.round(b.gap! * 100), 29); // 90k expected vs 70k earned
  assert.deepEqual(s.find((x) => x.band === "7-10")!.verified, { n: 1, hidden: true });
  assert.equal(bandOf(0), "0-1");
  assert.equal(bandOf(12), "11+");
  assert.deepEqual(spread([1, 2]), { n: 2, hidden: true });
});

test("a payslip backs a salary only when everything lines up", () => {
  const today = new Date("2026-12-13");
  const slip = { is_payslip: true, net_pay: 71000, currency: "TRY", period: "2026-11" };
  assert.ok(payslipBacks(slip, 70000, today).ok);
  assert.ok(!payslipBacks({ ...slip, net_pay: 90000 }, 70000, today).ok);
  assert.ok(!payslipBacks({ ...slip, period: "2025-06" }, 70000, today).ok);
  assert.ok(!payslipBacks({ ...slip, currency: "USD" }, 70000, today).ok);
  assert.ok(!payslipBacks({ ...slip, is_payslip: false }, 70000, today).ok);
});

import { pct } from "../lib/tr.ts";
test("Turkish percentage suffixes follow the spoken number", () => {
  assert.equal(pct(34, "de"), "%34'ünde");
  assert.equal(pct(27, "de"), "%27'sinde");
  assert.equal(pct(90, "de"), "%90'ında");
  assert.equal(pct(66, "de"), "%66'sında");
  assert.equal(pct(100, "den"), "%100'ünden");
  assert.equal(pct(40, "den"), "%40'ından");
  assert.equal(pct(85, "de"), "%85'inde");
});
