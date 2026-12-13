import type { NextRequest } from "next/server";
import { analyze, AnalyzeError } from "@/lib/analyze";
import { validateInput, type AnalyzeInput, type Mode } from "@/lib/schema";
import { allow } from "@/lib/ratelimit";
import { marketFor } from "@/lib/market";
import { getStore } from "@/lib/store";

export const maxDuration = 60;

const PER_HOUR = Number(process.env.RATE_LIMIT_PER_HOUR || 20);

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allow(ip, PER_HOUR, 60 * 60 * 1000))
    return Response.json({ error: "Saatlik analiz sınırına ulaştınız. Biraz sonra tekrar deneyin." }, { status: 429 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Form okunamadı." }, { status: 400 });
  }

  const mode = form.get("mode");
  const job = form.get("job");
  const file = form.get("cv");
  const cvText = form.get("cvText");
  const pdf = file instanceof File && file.size > 0 ? file : null;

  const problem = validateInput({ mode, job, pdfSize: pdf?.size, pdfType: pdf?.type, cvText });
  if (problem) return Response.json({ error: problem }, { status: 400 });

  // The CV itself is never stored: it lives only in this request's memory.
  const input: AnalyzeInput = pdf
    ? { mode: mode as Mode, job: job as string, cv: { kind: "pdf", base64: Buffer.from(await pdf.arrayBuffer()).toString("base64") } }
    : { mode: mode as Mode, job: job as string, cv: { kind: "text", text: cvText as string } };

  try {
    const result = await analyze(input);
    // Compare with earlier anonymous contributions, then (only if the person agreed, and only
    // for their own CV) keep this one's anonymous summary. Employer mode never stores anything:
    // those CVs belong to other people.
    const store = getStore();
    if (store && mode === "aday") {
      try {
        result.market = marketFor(result.role_family, result.score, result.requirements, await store.analyses(result.role_family));
        if (form.get("contribute") === "1") {
          await store.addAnalysis({
            role_family: result.role_family,
            level: result.level,
            score: result.score,
            reqs: result.requirements.map(({ skill, importance, status }) => ({ skill, importance, status })),
          });
          result.contributed = true;
        }
      } catch (e) {
        console.error("store unavailable", e instanceof Error ? e.message : e);
      }
    }
    return Response.json(result);
  } catch (err) {
    if (err instanceof AnalyzeError) return Response.json({ error: err.message }, { status: err.status });
    console.error("analyze failed", err instanceof Error ? err.message : err);
    return Response.json({ error: "Beklenmeyen bir hata oluştu." }, { status: 500 });
  }
}
