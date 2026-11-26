import { z } from "zod";
import { AiDiagnosisSchema, CRITERION_IDS, type AiDiagnosis } from "@/lib/schema";

// AI에게만 쓰는 출력 형식. 화면·저장 형식(PRD §7-3, lib/schema.ts)은 그대로 두고,
// box만 "픽셀 좌표"로 받아 서버에서 0~1 비율로 바꾼다.
// Claude는 0~1 비율보다 실제 픽셀 좌표를 훨씬 정확하게 짚는다
// (platform.claude.com/docs/en/build-with-claude/vision-coordinates).

const PixelBoxSchema = z.object({
  x1: z.number().describe("문제 요소 왼쪽 끝 x (px, 이미지 왼쪽 끝이 0)"),
  y1: z.number().describe("문제 요소 위쪽 끝 y (px, 이미지 위쪽 끝이 0)"),
  x2: z.number().describe("문제 요소 오른쪽 끝 x (px)"),
  y2: z.number().describe("문제 요소 아래쪽 끝 y (px)"),
});

const AiIssueSchema = z.object({
  n: z.number().int().describe("문제 번호, 1부터"),
  criterion: z.enum(CRITERION_IDS),
  severity: z.enum(["high", "medium", "low"]),
  title: z.string().describe("문제 한 줄, 20자 안팎"),
  target: z.string().describe("box가 감싸는 요소를 이미지에 보이는 그대로 짧게. 예: \"가운데 제품명 '사과즙' 글자\""),
  box: PixelBoxSchema,
  why: z.string().describe("왜 문제인지 한두 문장"),
  fix: z.string().describe("어떻게 고치면 되는지 구체적인 한두 문장"),
});

export const AiPixelDiagnosisSchema = AiDiagnosisSchema.extend({
  issues: z.array(AiIssueSchema),
});
export type AiPixelDiagnosis = z.infer<typeof AiPixelDiagnosisSchema>;

/** Claude 4.7 이후 모델(Opus 5.5와 서버 fallback 대상)은 고해상도 등급: 긴 변 2576px, 시각 토큰 4784개. */
const MAX_EDGE = 2576;
const MAX_TOKENS = 4784;

const tokens = (w: number, h: number) => Math.ceil(w / 28) * Math.ceil(h / 28);

function roundTiesToEven(v: number) {
  const f = Math.floor(v);
  if (v - f !== 0.5) return Math.round(v);
  return f % 2 === 0 ? f : f + 1;
}

/** Claude가 실제로 보는 이미지 크기 (vision-coordinates 문서의 참조 구현). 한도 안이면 그대로. */
export function processedSize(width: number, height: number): [number, number] {
  const fits = (w: number, h: number) =>
    Math.ceil(w / 28) * 28 <= MAX_EDGE && Math.ceil(h / 28) * 28 <= MAX_EDGE && tokens(w, h) <= MAX_TOKENS;
  if (fits(width, height)) return [width, height];
  if (height > width) {
    const [h, w] = processedSize(height, width);
    return [w, h];
  }
  const ratio = width / height;
  let lo = 1;
  let hi = width;
  while (lo + 1 < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid, Math.max(roundTiesToEven(mid / ratio), 1))) lo = mid;
    else hi = mid;
  }
  return [lo, Math.max(roundTiesToEven(lo / ratio), 1)];
}

/** PNG·JPEG·GIF·WEBP 헤더에서 픽셀 크기를 읽는다. 못 읽으면 null. */
export function readImageSize(buf: Buffer): { w: number; h: number } | null {
  if (buf.length < 30) return null;
  // PNG: IHDR
  if (buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  // GIF
  if (buf.toString("ascii", 0, 3) === "GIF") return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  // WEBP
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") {
      const b = buf.readUInt32LE(21);
      return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  // JPEG: SOFn 마커
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
        i += 2;
        continue;
      }
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
  }
  return null;
}

/**
 * 픽셀 box(x1,y1,x2,y2)를 0~1 비율 box(x,y,w,h)로 바꿔 lib/schema.ts의 AiDiagnosis 형태로 만든다.
 * 모델이 지시와 달리 0~1 비율로 답한 경우(네 값이 모두 ≤ 1)도 그대로 받아 준다.
 */
export function toNormalized(ai: AiPixelDiagnosis, size: { w: number; h: number }): AiDiagnosis {
  return {
    ...ai,
    issues: ai.issues.map((it) => {
      const { box } = it;
      const ratio = [box.x1, box.y1, box.x2, box.y2].every((v) => v >= 0 && v <= 1) && size.w > 2 && size.h > 2;
      const sx = ratio ? 1 : size.w;
      const sy = ratio ? 1 : size.h;
      const x1 = Math.min(box.x1, box.x2) / sx;
      const x2 = Math.max(box.x1, box.x2) / sx;
      const y1 = Math.min(box.y1, box.y2) / sy;
      const y2 = Math.max(box.y1, box.y2) / sy;
      return {
        n: it.n,
        criterion: it.criterion,
        severity: it.severity,
        box: { x: x1, y: y1, w: x2 - x1, h: y2 - y1 },
        title: it.title,
        why: it.why,
        fix: it.fix,
      };
    }),
  };
}
