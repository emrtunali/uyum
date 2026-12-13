import type { NextRequest } from "next/server";
import { analyze, AnalyzeError } from "@/lib/analyze";
import { validateInput, type AnalyzeInput, type Mode } from "@/lib/schema";
import { allow } from "@/lib/ratelimit";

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

  // Nothing is stored: the CV lives only in this request's memory.
  const input: AnalyzeInput = pdf
    ? { mode: mode as Mode, job: job as string, cv: { kind: "pdf", base64: Buffer.from(await pdf.arrayBuffer()).toString("base64") } }
    : { mode: mode as Mode, job: job as string, cv: { kind: "text", text: cvText as string } };

  try {
    return Response.json(await analyze(input));
  } catch (err) {
    if (err instanceof AnalyzeError) return Response.json({ error: err.message }, { status: err.status });
    console.error("analyze failed", err instanceof Error ? err.message : err);
    return Response.json({ error: "Beklenmeyen bir hata oluştu." }, { status: 500 });
  }
}
