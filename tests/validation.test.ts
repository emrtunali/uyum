import { test } from "node:test";
import assert from "node:assert/strict";
import { validateInput, AnalysisSchema, LIMITS } from "../lib/schema.ts";
import { allow } from "../lib/ratelimit.ts";

const job = "Junior Backend Developer: Python, FastAPI, PostgreSQL, Docker. REST API tasarımı ve test yazma deneyimi.";

test("accepts a PDF CV with a real job posting", () => {
  assert.equal(validateInput({ mode: "aday", job, pdfSize: 1000, pdfType: "application/pdf" }), null);
});

test("accepts pasted CV text", () => {
  assert.equal(validateInput({ mode: "isveren", job, cvText: "Python geliştirici" }), null);
});

test("rejects unknown mode, short job, missing CV, wrong type and big files", () => {
  assert.match(validateInput({ mode: "admin", job, cvText: "x" })!, /mod/);
  assert.match(validateInput({ mode: "aday", job: "kısa", cvText: "x" })!, /kısa/);
  assert.match(validateInput({ mode: "aday", job })!, /CV/);
  assert.match(validateInput({ mode: "aday", job, pdfSize: 10, pdfType: "text/plain" })!, /PDF/);
  assert.match(validateInput({ mode: "aday", job, pdfSize: LIMITS.maxPdfBytes + 1, pdfType: "application/pdf" })!, /5 MB/);
});

test("analysis schema rejects unknown statuses", () => {
  const row = { requirement: "Python", skill: "Python", importance: "zorunlu", status: "var", evidence: "3 Python projesi" };
  const base = { profile_label: "", role_family: "Backend", level: "junior", headline: "", top_move: { title: "", why: "" }, quick_wins: [], likely_questions: [], posting_signals: [] };
  assert.ok(AnalysisSchema.safeParse({ ...base, requirements: [row] }).success);
  assert.ok(!AnalysisSchema.safeParse({ ...base, requirements: [{ ...row, status: "belki" }] }).success);
});

test("rate limit blocks after the limit and frees up after the window", () => {
  const t = 1_000_000;
  assert.ok(allow("ip", 2, 1000, t));
  assert.ok(allow("ip", 2, 1000, t + 1));
  assert.ok(!allow("ip", 2, 1000, t + 2));
  assert.ok(allow("ip", 2, 1000, t + 1500));
});
