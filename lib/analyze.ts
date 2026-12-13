import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { AnalysisSchema, type AnalyzeInput, type Result } from "./schema";
import { PayslipSchema, type Payslip } from "./salary";
import { toResult } from "./score";
import { SYSTEM_PROMPT, modeInstructions } from "./prompt";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

let client: Anthropic | null = null;
function getClient() {
  // Reads ANTHROPIC_API_KEY (or an `ant auth login` profile locally) from the environment.
  client ??= new Anthropic();
  return client;
}

export class AnalyzeError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

export async function analyze(input: AnalyzeInput): Promise<Result> {
  const cvBlock: Anthropic.Beta.BetaContentBlockParam =
    input.cv.kind === "pdf"
      ? {
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data: input.cv.base64 },
          title: "CV",
        }
      : { type: "text", text: `<cv>\n${input.cv.text}\n</cv>` };

  let response;
  try {
    response = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // a policy decline is retried on a suitable model in the same call
      output_config: { effort: "medium", format: betaZodOutputFormat(AnalysisSchema) },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            cvBlock,
            { type: "text", text: `<ilan>\n${input.job}\n</ilan>\n\n${modeInstructions(input.mode)}` },
          ],
        },
      ],
    });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) throw new AnalyzeError("Servis şu an yoğun, biraz sonra tekrar deneyin.", 429);
    if (err instanceof Anthropic.BadRequestError) throw new AnalyzeError("Dosya işlenemedi. PDF bozuk ya da çok büyük olabilir.", 400);
    if (err instanceof Anthropic.AuthenticationError) throw new AnalyzeError("Sunucu yapılandırması eksik (API anahtarı).", 500);
    if (err instanceof Anthropic.APIConnectionError) throw new AnalyzeError("Analiz servisine ulaşılamadı.", 502);
    if (err instanceof Anthropic.APIError) throw err; // other HTTP errors: logged by the route
    // Thrown before any request is sent, e.g. no ANTHROPIC_API_KEY configured.
    if (err instanceof Anthropic.AnthropicError) throw new AnalyzeError("Sunucu yapılandırması eksik (API anahtarı).", 500);
    throw err;
  }

  if (response.stop_reason === "refusal") throw new AnalyzeError("Bu içerik analiz edilemedi.", 422);
  if (response.stop_reason === "max_tokens" || !response.parsed_output)
    throw new AnalyzeError("Analiz tamamlanamadı, tekrar deneyin.", 502);
  if (response.parsed_output.requirements.length === 0)
    throw new AnalyzeError("İlanda değerlendirilebilecek bir şart bulunamadı.", 422);
  return toResult(response.parsed_output);
}

const PAYSLIP_PROMPT = `Sana bir belge veriliyor. Bunun bir maaş bordrosu (ücret pusulası) olup olmadığına karar ver.
Bordroysa yalnızca şunları oku: net ödenen tutar (sayı olarak, kuruşsuz), para birimi ve dönem (YYYY-MM).
Ad, soyad, T.C. kimlik numarası, IBAN, adres, işveren adı gibi hiçbir kişisel bilgiyi çıktıya yazma.
Bordro değilse ya da bir alan okunamıyorsa o alanı null bırak.`;

/** Reads only net pay, currency and period from a payslip. The file is never stored. */
export async function readPayslip(file: { base64: string; mediaType: string }): Promise<Payslip> {
  const doc: Anthropic.Beta.BetaContentBlockParam =
    file.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: file.base64 } }
      : { type: "image", source: { type: "base64", media_type: file.mediaType as "image/png" | "image/jpeg", data: file.base64 } };
  try {
    const r = await getClient().beta.messages.parse({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: betaZodOutputFormat(PayslipSchema) },
      system: PAYSLIP_PROMPT,
      messages: [{ role: "user", content: [doc, { type: "text", text: "Bu belgeyi oku." }] }],
    });
    if (r.stop_reason === "refusal" || !r.parsed_output) throw new AnalyzeError("Belge okunamadı.", 422);
    return r.parsed_output;
  } catch (err) {
    if (err instanceof AnalyzeError) throw err;
    if (err instanceof Anthropic.RateLimitError) throw new AnalyzeError("Servis şu an yoğun, biraz sonra tekrar deneyin.", 429);
    if (err instanceof Anthropic.BadRequestError) throw new AnalyzeError("Belge işlenemedi.", 400);
    if (err instanceof Anthropic.AnthropicError && !(err instanceof Anthropic.APIError))
      throw new AnalyzeError("Sunucu yapılandırması eksik (API anahtarı).", 500);
    throw err;
  }
}
