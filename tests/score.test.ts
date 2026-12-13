import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreOf, verdictOf, toResult } from "../lib/score.ts";
import type { Requirement } from "../lib/schema.ts";

const r = (importance: Requirement["importance"], status: Requirement["status"]): Requirement => ({
  requirement: "x", importance, status, evidence: "",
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
  const res = toResult({ profile_label: "", summary: "", next_steps: [], requirements: [r("zorunlu", "var"), r("tercih", "kısmen")] });
  assert.equal(res.met, 1);
  assert.equal(res.total, 2);
  assert.equal(res.score, 83);
});
