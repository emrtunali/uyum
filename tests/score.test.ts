import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreOf, verdictOf, toResult, whatIf } from "../lib/score.ts";
import type { Requirement } from "../lib/schema.ts";

const EMPTY = { profile_label: "", role_family: "Backend" as const, level: "junior" as const, headline: "", top_move: { title: "", why: "" }, quick_wins: [], likely_questions: [], posting_signals: [] };

const r = (importance: Requirement["importance"], status: Requirement["status"]): Requirement => ({
  requirement: "x", skill: "x", importance, status, evidence: "",
});

test("must-haves weigh twice, partial matches earn half", () => {
  // weights 2+2+1 = 5; earned 2 (var) + 1 (kısmen) + 0 = 3 → 60
  assert.equal(scoreOf([r("zorunlu", "var"), r("zorunlu", "kısmen"), r("tercih", "yok")]), 60);
});

test("empty requirement list scores zero", () => {
  assert.equal(scoreOf([]), 0);
});

test("a missing must-have caps the verdict at orta", () => {
  const reqs = [...Array(9)].map(() => r("tercih", "var")).concat([r("zorunlu", "yok")]);
  const score = scoreOf(reqs); // 9 / 11 → 82
  assert.equal(score, 82);
  assert.equal(verdictOf(score, reqs), "orta");
  assert.equal(verdictOf(80, [r("zorunlu", "var")]), "güçlü");
  assert.equal(verdictOf(40, [r("zorunlu", "var")]), "zayıf");
});

test("toResult counts fully met rows", () => {
  const res = toResult({ ...EMPTY, requirements: [r("zorunlu", "var"), r("tercih", "kısmen")] });
  assert.equal(res.met, 1);
  assert.equal(res.total, 2);
  assert.equal(res.score, 83);
});

test("whatIf ranks the rows that would raise the score most", () => {
  const reqs = [r("zorunlu", "var"), r("zorunlu", "yok"), r("tercih", "yok"), r("zorunlu", "kısmen")];
  reqs[1].requirement = "Docker";
  reqs[2].requirement = "AWS";
  reqs[3].requirement = "PostgreSQL";
  const w = whatIf(reqs);
  // Docker: 3/7 → 5/7. PostgreSQL (half → full) and AWS (nice-to-have) tie at 4/7.
  assert.equal(w[0].requirement, "Docker");
  assert.equal(w[0].score, 71);
  assert.equal(w.length, 3);
  assert.ok(w.every((x) => x.score > scoreOf(reqs)));
});
