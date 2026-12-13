import type { NextRequest } from "next/server";
import { AnalyzeError, readPayslip } from "@/lib/analyze";
import { allow } from "@/lib/ratelimit";
import { SalaryInput, payslipBacks, salaryStats } from "@/lib/salary";
import { getStore } from "@/lib/store";
import { ROLE_FAMILIES, type RoleFamily } from "@/lib/taxonomy";

export const maxDuration = 60;

const PROOF_TYPES = ["application/pdf", "image/png", "image/jpeg"];

export async function GET(request: NextRequest) {
  const role = request.nextUrl.searchParams.get("role") as RoleFamily;
  if (!ROLE_FAMILIES.includes(role)) return Response.json({ error: "Geçersiz rol." }, { status: 400 });
  const city = request.nextUrl.searchParams.get("city") || undefined;
  const store = getStore();
  if (!store) return Response.json({ enabled: false, bands: [] });
  return Response.json({ enabled: true, bands: salaryStats(await store.salaries(role), role, city) });
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allow(`salary:${ip}`, 5, 60 * 60 * 1000))
    return Response.json({ error: "Bir saatte en fazla 5 kayıt eklenebilir." }, { status: 429 });
  const store = getStore();
  if (!store) return Response.json({ error: "Maaş katkıları bu kurulumda kapalı." }, { status: 503 });

  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "Form okunamadı." }, { status: 400 });
  const parsed = SalaryInput.safeParse(Object.fromEntries(["kind", "role_family", "years", "city", "net"].map((k) => [k, form.get(k)])));
  if (!parsed.success) return Response.json({ error: "Alanları kontrol et: net maaş aylık ve TL olmalı (10.000 – 2.000.000)." }, { status: 400 });
  const entry = parsed.data;

  let verified = false;
  let note = entry.kind === "beklenti" ? "Beklentin eklendi." : "Maaşın belgesiz olarak eklendi.";
  const proof = form.get("proof");
  if (entry.kind === "mevcut" && proof instanceof File && proof.size > 0) {
    if (!PROOF_TYPES.includes(proof.type) || proof.size > 5 * 1024 * 1024)
      return Response.json({ error: "Bordro PDF, PNG ya da JPG olmalı (en fazla 5 MB)." }, { status: 400 });
    try {
      // the document is read in memory and dropped; only the yes/no outcome is kept
      const slip = await readPayslip({ base64: Buffer.from(await proof.arrayBuffer()).toString("base64"), mediaType: proof.type });
      const check = payslipBacks(slip, entry.net);
      verified = check.ok;
      note = check.ok ? "Bordron rakamı doğruladı; maaşın belgeli olarak eklendi." : `${check.reason} Maaşın belgesiz olarak eklendi.`;
    } catch (err) {
      if (err instanceof AnalyzeError) return Response.json({ error: err.message }, { status: err.status });
      throw err;
    }
  }

  await store.addSalary({ ...entry, verified, month: new Date().toISOString().slice(0, 7) });
  return Response.json({ ok: true, verified, note });
}
