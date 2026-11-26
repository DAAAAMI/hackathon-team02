"use client";

import { useEffect, useState } from "react";
import localFont from "next/font/local";
import type { Kind } from "@/lib/schema";

/** 진단 중 화면 제목에만 쓰는 지마켓 산스 Bold (라이선스: public/fonts/GmarketSans-LICENSE.txt) */
const titleFont = localFont({
  src: "../public/fonts/GmarketSansBold.woff2",
  weight: "700",
  display: "swap",
  // 한글에는 Arial 기반 보정 폴백이 맞지 않아, 로딩 중에는 본문과 같은 글꼴로 보여 준다
  adjustFontFallback: false,
  fallback: ["Pretendard Variable", "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "sans-serif"],
});

/** 진단 시작부터 결과 화면으로 넘어가기까지 스캔 화면을 보여 주는 최소 시간 */
export const MIN_SCAN_MS = 4000;

/** 진단 중 문구가 바뀌는 간격 */
const MESSAGE_MS = 1000;

// 로고·패키지 공통으로 이 3개를 순환한다
const MESSAGES = ["색 대비 보는 중…", "글자 크기 보는 중…", "정보 순서 보는 중…"];

// kind는 호출부 호환을 위해 받지만, 문구가 종류와 상관없이 같아 쓰지 않는다
export default function ScanScreen({ image, title, label, note }: { kind: Kind; image: string; title: string; label?: string; note: string }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setStep((s) => s + 1), MESSAGE_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="text-center">
      <div className="flex flex-col items-center">
        {/* 지마켓 산스는 폭이 넓어, 375px 미만은 22px·360px 미만은 20px로 줄여 제목을 한 줄로 유지한다.
            줄 높이는 고정해 글자 크기가 줄어도 아래 망치의 위치가 달라지지 않게 한다 */}
        <h1 className={`${titleFont.className} text-2xl leading-8 font-bold max-[375px]:text-[22px] max-[360px]:text-[20px]`}>{title}</h1>
        {label && <p className="mt-1 text-xs text-muted">{label}</p>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/mungchi-icon_black_transparent.png"
          alt=""
          aria-hidden="true"
          width={60}
          height={60}
          className="mungchi-tap mt-3 block h-[60px] w-[60px] shrink-0"
        />
      </div>
      <div className="relative mx-auto mt-4 w-full max-w-md rounded-2xl overflow-hidden border border-line bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="진단 중인 이미지" className="block w-full h-auto opacity-90" />
        <div className="scan-line" aria-hidden="true" />
      </div>
      <p className="mt-4 font-semibold min-h-6" aria-live="polite">
        {MESSAGES[step % MESSAGES.length]}
      </p>
      <p className="mt-2 text-xs text-muted">{note}</p>
    </div>
  );
}
