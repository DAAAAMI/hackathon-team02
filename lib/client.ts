"use client";

import { useSyncExternalStore } from "react";
import type { DiagnoseInput, Diagnosis, Kind } from "./schema";

const noSubscribe = () => () => {};

/** sessionStorage 값을 렌더링 중에 읽는다. 서버 렌더링 중에는 undefined. */
export function useSessionItem(key: string): string | null | undefined {
  return useSyncExternalStore(
    noSubscribe,
    () => sessionStorage.getItem(key),
    () => undefined,
  );
}
import { SAMPLE_IMAGE, SAMPLE_INPUT, SAMPLE_RESULT, type SampleItem } from "./samples";

export type LastRun = {
  input: DiagnoseInput;
  image: string; // data URL 또는 /samples 경로
  result: Diagnosis;
  fallback: boolean;
  reason?: string;
  /** reason이 "matched"일 때, 원래 샘플로 바뀐 이유 (예: api_400, timeout) */
  fallbackReason?: string;
  /** 샘플일 때 가상 브랜드 이름 (없으면 기본 샘플 '햇살농원') */
  brand?: string;
  at: string; // ISO-8601
};

export const LAST = "bd:last";
export const STUDIO_KEY = "bd:studio";

export function saveLast(run: LastRun) {
  sessionStorage.setItem(LAST, JSON.stringify(run));
}

export function parseLast(raw: string | null): LastRun | null {
  try {
    return raw ? (JSON.parse(raw) as LastRun) : null;
  } catch {
    return null;
  }
}

export function sampleRun(kind: Kind, reason?: string): LastRun {
  return {
    input: SAMPLE_INPUT[kind],
    image: SAMPLE_IMAGE[kind],
    result: SAMPLE_RESULT[kind],
    fallback: true,
    reason,
    at: new Date().toISOString(),
  };
}

/** [샘플로 체험하기]에서 고른 샘플로 결과를 만든다. */
export function sampleItemRun(item: SampleItem): LastRun {
  return {
    input: item.input,
    image: item.image,
    result: item.result,
    fallback: true,
    reason: "demo",
    brand: item.brand,
    at: new Date().toISOString(),
  };
}

export const DEFAULT_BRAND = "햇살농원";

/**
 * 업로드 진단이 샘플로 바뀌었는데, 올린 이미지가 준비된 샘플과 같은 그림일 때(lib/imageMatch).
 * 그 샘플의 미리 준비한 결과를 올린 이미지 위에 보여 준다. 종류·업종 등은 샘플 것을 따른다.
 */
export function matchedSampleRun(item: SampleItem, image: string, result: Diagnosis, fallbackReason?: string): LastRun {
  return {
    input: item.input,
    image,
    result,
    fallback: true,
    reason: "matched",
    fallbackReason,
    brand: item.brand,
    at: new Date().toISOString(),
  };
}

/** 파일·URL 이미지를 흰 배경 JPEG로 바꾸고 긴 변을 maxSide 이하로 줄인다. */
export async function toJpeg(src: string | Blob, maxSide = 1568, quality = 0.88) {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("이미지를 읽을 수 없어요"));
      el.src = url;
    });
    const w0 = img.naturalWidth || 800;
    const h0 = img.naturalHeight || 800;
    const scale = Math.min(1, maxSide / Math.max(w0, h0));
    const w = Math.round(w0 * scale);
    const h = Math.round(h0 * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: canvas.toDataURL("image/jpeg", quality), width: w, height: h };
  } finally {
    if (typeof src !== "string") URL.revokeObjectURL(url);
  }
}

export function studioHeaders(): HeadersInit {
  return { "x-studio-code": sessionStorage.getItem(STUDIO_KEY) ?? "" };
}

// 샘플 결과로 바뀐 이유별 안내. 사실과 다른 말(예: 늦지 않았는데 "늦어서")은 쓰지 않는다.
const DEMO_LEAD = "시연 모드: 지금은 AI 대신 준비된 예시 결과를 보여 드려요.";
export const REASON_TEXT: Record<string, string> = {
  timeout: "AI 응답이 늦어 준비된 예시 결과를 보여 드려요.",
  network: "인터넷 연결이 불안정해 준비된 예시 결과를 보여 드려요.",
  rate_limit: "지금 진단 요청이 많아 준비된 예시 결과를 보여 드려요.",
  refusal: "AI가 이 이미지를 진단하지 못해 준비된 예시 결과를 보여 드려요.",
  matched: "시연 모드: 올려 주신 이미지가 준비된 가상 브랜드 '{brand}' 예시와 같아서, 미리 준비한 진단 결과를 보여 드려요.",
  demo: "샘플 데이터로 체험 중이에요. 가상 브랜드 '{brand}'의 진단 예시예요.",
};

/**
 * 업로드 후 AI 대신 샘플 이미지·결과로 바뀐 경우인지.
 * 체험 버튼(demo)과, 올린 이미지가 샘플과 같아 올린 이미지를 그대로 보여 주는 경우(matched)는 아니다.
 */
export function isSwapped(reason?: string) {
  return !!reason && reason !== "demo" && reason !== "matched";
}

export function reasonText(reason?: string, brand = DEFAULT_BRAND) {
  const text = !reason ? REASON_TEXT.demo : (REASON_TEXT[reason] ?? DEMO_LEAD);
  return text.replace("{brand}", brand);
}
