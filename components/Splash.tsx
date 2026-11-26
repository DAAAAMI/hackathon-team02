"use client";

import { useEffect, useRef } from "react";

/**
 * 홈('/') 첫 진입 시작 화면. 보일지 말지는 <head> 인라인 스크립트(lib/splash.ts)가 html.splash-on으로 정하고
 * (첫 페인트부터 검정), 1.2초 표시·페이드는 globals.css가 맡는다.
 * 여기서는 탭/클릭/Enter/Esc 즉시 넘기기와, 페이드가 끝난 뒤 클래스 정리만 한다.
 */
export default function Splash() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!el || !root.classList.contains("splash-on")) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "Escape") close();
    };
    const onEnd = (e: AnimationEvent) => {
      if (e.target === el) close();
    };
    function close() {
      root.classList.remove("splash-on");
      window.clearTimeout(fallback);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", close);
      el?.removeEventListener("animationend", onEnd);
    }
    // animationend가 오지 않는 경우(백그라운드 탭 등)를 위한 안전장치
    const fallback = window.setTimeout(close, Math.max(0, 1600 - performance.now()));
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", close);
    el.addEventListener("animationend", onEnd);
    return close;
  }, []);

  return (
    <div
      ref={ref}
      className="splash fixed inset-0 z-[100] flex-col items-center justify-center bg-ink cursor-pointer select-none"
      aria-hidden="true"
    >
      <div className="splash-logo w-[min(64vw,340px)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/splash-wordmark.png" alt="" className="splash-wordmark" draggable={false} fetchPriority="high" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/splash-hammer.png" alt="" className="splash-hammer" draggable={false} fetchPriority="high" />
      </div>
      <p className="mt-6 text-[11px] sm:text-xs font-semibold tracking-[0.4em] text-accent">BRAND DIAGNOSIS AI</p>
    </div>
  );
}
