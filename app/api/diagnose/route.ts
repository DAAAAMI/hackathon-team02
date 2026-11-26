import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { finalizeDiagnosis, type DiagnoseInput, type Kind } from "@/lib/schema";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompt";
import { SAMPLE_RESULT } from "@/lib/samples";
import { AiPixelDiagnosisSchema, processedSize, readImageSize, toNormalized } from "./ai-output";

export const maxDuration = 60;

/** AI 호출 전체(재시도 포함) 마감. 함수 한도 60초·화면 대기 55초보다 먼저 끝나 샘플 결과로라도 응답한다. */
const DEADLINE_MS = 48_000;

type Body = DiagnoseInput & {
  image: string; // data:image/jpeg;base64,...
  width: number;
  height: number;
};

const MEDIA = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type Media = (typeof MEDIA)[number];

/** 실패 시 샘플 결과로 전환한다. detail은 원인 확인용(화면에는 쓰지 않음) — API 키 값은 담지 않는다. */
function fallback(kind: Kind, reason: string, detail?: string) {
  console.warn("[diagnose] fallback:", reason, detail ?? "");
  return Response.json({ fallback: true, reason, detail, result: SAMPLE_RESULT[kind] });
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "요청 형식이 올바르지 않아요" }, { status: 400 });
  }
  const kind: Kind = body.kind === "logo" ? "logo" : "package";

  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(body.image ?? "");
  if (!m || !MEDIA.includes(m[1] as Media)) {
    return Response.json({ error: "JPG·PNG·WEBP 이미지만 올릴 수 있어요" }, { status: 400 });
  }
  if (!process.env.ANTHROPIC_API_KEY) return fallback(kind, "no_api_key");

  const input: DiagnoseInput = {
    kind,
    industry: String(body.industry ?? ""),
    channels: Array.isArray(body.channels) ? body.channels.map(String).slice(0, 4) : [],
    impressions: Array.isArray(body.impressions) ? body.impressions.map(String).slice(0, 3) : [],
  };

  // 박스 좌표 기준: 파일 헤더의 실제 크기 → Claude가 보는 크기(한도 초과 시 축소된 크기).
  const real = readImageSize(Buffer.from(m[2], "base64")) ?? { w: Number(body.width) || 0, h: Number(body.height) || 0 };
  const [pw, ph] = real.w > 0 && real.h > 0 ? processedSize(real.w, real.h) : [0, 0];
  const seen = { w: pw, h: ph };
  if (!seen.w || !seen.h) return fallback(kind, "image_size", "이미지 크기를 읽을 수 없어 박스 좌표 기준을 정할 수 없음");

  const started = Date.now();
  try {
    const client = new Anthropic({ timeout: 45_000, maxRetries: 1 });
    const res = await client.beta.messages.parse(
      {
        model: "claude-opus-5-5",
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
          effort: "low",
          format: betaZodOutputFormat(AiPixelDiagnosisSchema),
        },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: m[1] as Media, data: m[2] } },
              { type: "text", text: buildUserPrompt(input, seen) },
            ],
          },
        ],
      },
      { signal: AbortSignal.timeout(DEADLINE_MS) },
    );
    const ms = Date.now() - started;
    if (res.stop_reason === "refusal") return fallback(kind, "refusal", res.stop_details?.category ?? undefined);
    if (!res.parsed_output) return fallback(kind, `unparsed:${res.stop_reason}`);
    console.info("[diagnose] ok", { kind, ms, model: res.model, issues: res.parsed_output.issues.length });
    return Response.json({ fallback: false, ms, result: finalizeDiagnosis(kind, toNormalized(res.parsed_output, seen)) });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return fallback(kind, "rate_limit");
    if (err instanceof Anthropic.AuthenticationError) return fallback(kind, "auth");
    if (err instanceof Anthropic.APIConnectionTimeoutError || err instanceof Anthropic.APIUserAbortError) {
      return fallback(kind, "timeout", `${Date.now() - started}ms`);
    }
    if (err instanceof Anthropic.APIError) return fallback(kind, `api_${err.status ?? "error"}`, err.message.slice(0, 400));
    return fallback(kind, "error", err instanceof Error ? err.message.slice(0, 400) : "unknown");
  }
}
