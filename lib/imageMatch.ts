"use client";

import type { Diagnosis } from "./schema";
import { SAMPLES, type SampleItem } from "./samples";

// 시연 모드용: 올린 이미지가 준비된 샘플 이미지와 "같은 그림"인지 지각 해시로 판별한다.
// 같은 파일·다시 저장한 JPG/PNG·리사이즈·약한 압축·흰 여백 추가는 같다고 보고, 다른 그림은 다르다고 본다.
//
// 방식: 이미지를 흰 배경 위에 긴 변 256px로 그린 뒤 → 그레이스케일 → 흰 여백을 잘라 낸 내용 영역을
// 블록 평균으로 9×8 / 8×9 격자로 줄이고 → 가로·세로 dHash 64bit씩(총 128bit)을 만든다.
// 두 이미지의 해밍 거리가 MATCH_MAX_DISTANCE 이하이고 내용 영역 가로세로 비가 비슷하면 같은 그림으로 본다.
// 샘플 쪽 해시도 업로드와 똑같은 경로(브라우저 캔버스)로 런타임에 계산한다 → 렌더링 차이로 어긋나지 않는다.

/** 128bit 중 이 거리 이하면 매칭. 실험: 같은 그림 변형(재저장·리사이즈·압축·여백) 0~7, 다른 그림 48 이상. */
export const MATCH_MAX_DISTANCE = 16;
/** 내용 영역 가로세로 비가 이 배율 이상 다르면 다른 그림으로 본다. */
const MAX_ASPECT_DIFF = 1.15;

const WORK_SIDE = 256;
/** R·G·B 중 하나라도 이 값보다 어두우면 내용 픽셀 (JPEG 잡티로 흰 배경이 250 언저리가 되는 것은 무시). */
const WHITE_CUTOFF = 238;

export type Box = { x: number; y: number; w: number; h: number };

export type ImageSignature = {
  /** 가로 dHash 64bit, 세로 dHash 64bit */
  hash: [bigint, bigint];
  /** 내용 영역(흰 여백 제외), 0~1 비율 */
  content: Box;
  /** 내용 영역의 실제 가로세로 비 (w/h) */
  aspect: number;
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("이미지를 읽을 수 없어요"));
    el.src = src;
  });
}

/** 이미지 주소(data URL 또는 /samples 경로)의 지각 해시를 만든다. */
export async function imageSignature(src: string): Promise<ImageSignature> {
  const img = await loadImage(src);
  const w0 = img.naturalWidth || 800;
  const h0 = img.naturalHeight || 800;
  const scale = WORK_SIDE / Math.max(w0, h0);
  const w = Math.max(1, Math.round(w0 * scale));
  const h = Math.max(1, Math.round(h0 * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const gray = new Float32Array(w * h);
  const rows = new Array<number>(h).fill(0);
  const cols = new Array<number>(w).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      if (Math.min(r, g, b) < WHITE_CUTOFF) {
        rows[y]++;
        cols[x]++;
      }
    }
  }

  // 흰 여백 자르기: 내용 픽셀이 한 줄의 0.5% 넘게 있는 첫·마지막 행/열 (점 하나짜리 잡티는 무시)
  const span = (counts: number[], len: number, across: number): [number, number] => {
    const min = Math.max(1, across * 0.005);
    let a = 0;
    let b = len - 1;
    while (a < len && counts[a] < min) a++;
    while (b > a && counts[b] < min) b--;
    return a >= len ? [0, len] : [a, b + 1];
  };
  const [y0, y1] = span(rows, h, w);
  const [x0, x1] = span(cols, w, h);

  // 내용 영역을 cw×ch 격자로 블록 평균한다
  const grid = (cw: number, ch: number) => {
    const out = new Float32Array(cw * ch);
    for (let gy = 0; gy < ch; gy++) {
      const ya = Math.floor(y0 + ((y1 - y0) * gy) / ch);
      const yb = Math.max(ya + 1, Math.ceil(y0 + ((y1 - y0) * (gy + 1)) / ch));
      for (let gx = 0; gx < cw; gx++) {
        const xa = Math.floor(x0 + ((x1 - x0) * gx) / cw);
        const xb = Math.max(xa + 1, Math.ceil(x0 + ((x1 - x0) * (gx + 1)) / cw));
        let sum = 0;
        let n = 0;
        for (let y = ya; y < Math.min(h, yb); y++) {
          for (let x = xa; x < Math.min(w, xb); x++) {
            sum += gray[y * w + x];
            n++;
          }
        }
        out[gy * cw + gx] = n ? sum / n : 255;
      }
    }
    return out;
  };
  const gh = grid(9, 8);
  const gv = grid(8, 9);
  let hx = BigInt(0);
  let vx = BigInt(0);
  const one = BigInt(1);
  const zero = BigInt(0);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      hx = (hx << one) | (gh[y * 9 + x] < gh[y * 9 + x + 1] ? one : zero);
      vx = (vx << one) | (gv[y * 8 + x] < gv[(y + 1) * 8 + x] ? one : zero);
    }
  }

  return {
    hash: [hx, vx],
    content: { x: x0 / w, y: y0 / h, w: (x1 - x0) / w, h: (y1 - y0) / h },
    aspect: ((x1 - x0) / (y1 - y0)) * (w0 / h0) * (h / w),
  };
}

function popcount(v: bigint) {
  let n = 0;
  for (const c of v.toString(2)) if (c === "1") n++;
  return n;
}

export function hashDistance(a: ImageSignature, b: ImageSignature) {
  return popcount(a.hash[0] ^ b.hash[0]) + popcount(a.hash[1] ^ b.hash[1]);
}

export function aspectDiff(a: ImageSignature, b: ImageSignature) {
  return Math.max(a.aspect, b.aspect) / Math.min(a.aspect, b.aspect);
}

// 샘플 이미지 해시는 한 번만 계산해 둔다 (실패하면 다음에 다시 시도)
let sampleSigs: Promise<{ item: SampleItem; sig: ImageSignature }[]> | null = null;
export function sampleSignatures() {
  sampleSigs ??= Promise.all(SAMPLES.map(async (item) => ({ item, sig: await imageSignature(item.image) }))).catch((e) => {
    sampleSigs = null;
    throw e;
  });
  return sampleSigs;
}

export type SampleMatch = { item: SampleItem; distance: number; sig: ImageSignature; sampleSig: ImageSignature };

/** 올린 이미지와 같은 그림인 샘플. 없으면 null. */
export async function matchSample(src: string): Promise<SampleMatch | null> {
  const [sig, samples] = await Promise.all([imageSignature(src), sampleSignatures()]);
  let best: SampleMatch | null = null;
  for (const { item, sig: sampleSig } of samples) {
    const distance = hashDistance(sig, sampleSig);
    if (distance > MATCH_MAX_DISTANCE || aspectDiff(sig, sampleSig) > MAX_ASPECT_DIFF) continue;
    if (!best || distance < best.distance) best = { item, distance, sig, sampleSig };
  }
  return best;
}

/**
 * 샘플 이미지 기준 박스(0~1)를 올린 이미지 기준으로 옮긴다: 샘플의 내용 영역 → 올린 이미지의 내용 영역.
 * 같은 파일이면 사실상 그대로이고, 흰 여백을 더 붙여 저장한 경우에도 박스가 내용을 따라간다.
 */
export function remapBox(box: Box, from: Box, to: Box): Box {
  const sx = to.w / from.w;
  const sy = to.h / from.h;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  const x = clamp(to.x + (box.x - from.x) * sx);
  const y = clamp(to.y + (box.y - from.y) * sy);
  return { x, y, w: Math.min(1 - x, box.w * sx), h: Math.min(1 - y, box.h * sy) };
}

/** 매칭된 샘플 결과를 올린 이미지에 맞춘다. 내용 영역이 2% 넘게 다를 때만 박스를 옮긴다. */
export function resultForUpload(m: SampleMatch): Diagnosis {
  const from = m.sampleSig.content;
  const to = m.sig.content;
  const moved = (["x", "y", "w", "h"] as const).some((k) => Math.abs(from[k] - to[k]) > 0.02);
  if (!moved) return m.item.result;
  return { ...m.item.result, issues: m.item.result.issues.map((it) => ({ ...it, box: remapBox(it.box, from, to) })) };
}
