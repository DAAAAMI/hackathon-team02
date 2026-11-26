"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Issue } from "@/lib/schema";

export const SEV_STYLE: Record<Issue["severity"], { label: string }> = {
  high: { label: "심각" },
  medium: { label: "보통" },
  low: { label: "가벼움" },
};

/* 사진 위 핀·박스는 심각도와 무관하게 브랜드 색만 쓴다: 기본 검정 + 라임 숫자, 선택된 것만 라임 바탕.
   흰 외곽선은 어두운 사진 위에서도 검정 선·핀이 묻히지 않게 한다. */
const INK = "var(--color-ink)";
const LIME = "var(--color-accent)";

type Props = {
  src: string;
  issues: Issue[];
  active: number | null;
  onSelect?: (n: number | null) => void;
  animate?: boolean;
};

type Pin = { x: number; y: number };

/** 작은 화면(이미지 폭 480px 미만)에서는 핀을 조금 줄인다. */
const pinSize = (width: number) => (width < 480 ? 24 : 28);

/**
 * 핀 위치를 정한다 (컨테이너 픽셀 좌표, 핀 중심).
 * 핀이 문제 영역 안의 글자·로고를 덮지 않도록 박스 **바깥**에 붙이는 것이 기본이다.
 *  1) 바깥 모서리: 왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래. 핀 중심을 꼭짓점에서
 *     바깥 대각선으로 반지름만큼 떨어뜨려, 원이 꼭짓점에 닿은 채 박스 밖에 놓이게 한다.
 *  2) 변 바깥: 위 → 왼쪽 → 오른쪽 → 아래 변을 따라 변에 닿게.
 *  바깥 후보는 이미지 안에 온전히 들어가고 이미 놓인 핀과 떨어져 있어야 하며,
 *  가능하면 다른 문제 영역도 덮지 않는 자리를 먼저 고른다.
 *  3) 그래도 자리가 없으면 예전처럼 박스 테두리 위(모서리 → 변 가운데 → 테두리 위 다른 지점)에
 *     놓고 이미지 안쪽으로 당긴다.
 * 박스 자체의 위치·크기는 건드리지 않는다.
 */
function layoutPins(issues: Issue[], width: number, height: number): Pin[] {
  const size = pinSize(width);
  const r = size / 2;
  const minDist = size + 4;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
  const boxes = issues.map((it) => ({
    x0: it.box.x * width,
    y0: it.box.y * height,
    x1: (it.box.x + it.box.w) * width,
    y1: (it.box.y + it.box.h) * height,
  }));
  const placed: Pin[] = [];

  const gap = (c: Pin) => placed.reduce((m, p) => Math.min(m, Math.hypot(c.x - p.x, c.y - p.y)), Infinity);
  const inImage = (c: Pin) => c.x >= r - 0.5 && c.x <= width - r + 0.5 && c.y >= r - 0.5 && c.y <= height - r + 0.5;
  // 원이 박스 안쪽으로 1px 넘게 들어가면 겹친 것으로 본다 (꼭짓점·변에 닿는 것은 허용).
  const coversBox = (c: Pin, b: (typeof boxes)[number]) => {
    const dx = c.x - clamp(c.x, b.x0, b.x1);
    const dy = c.y - clamp(c.y, b.y0, b.y1);
    return Math.hypot(dx, dy) < r - 1;
  };

  return issues.map((_, idx) => {
    const { x0, y0, x1, y1 } = boxes[idx];
    const d = r / Math.SQRT2;

    // 1) 바깥 모서리 + 2) 변 바깥
    const outside: Pin[] = [
      { x: x0 - d, y: y0 - d }, { x: x1 + d, y: y0 - d }, { x: x0 - d, y: y1 + d }, { x: x1 + d, y: y1 + d },
    ];
    const steps = 8;
    const alongX = (t: number) => x0 + r + t * Math.max(0, x1 - x0 - 2 * r);
    const alongY = (t: number) => y0 + r + t * Math.max(0, y1 - y0 - 2 * r);
    for (let i = 0; i <= steps; i++) outside.push({ x: alongX(i / steps), y: y0 - r });
    for (let i = 0; i <= steps; i++) outside.push({ x: x0 - r, y: alongY(i / steps) });
    for (let i = 0; i <= steps; i++) outside.push({ x: x1 + r, y: alongY(i / steps) });
    for (let i = 0; i <= steps; i++) outside.push({ x: alongX(i / steps), y: y1 + r });

    const free = outside.filter((c) => inImage(c) && gap(c) >= minDist);
    let pick: Pin | undefined =
      free.find((c) => !boxes.some((b, j) => j !== idx && coversBox(c, b))) ?? free[0];

    // 3) 폴백: 기존 테두리 위 배치
    if (!pick) {
      const along = (t: number): [number, number] => {
        // 테두리를 한 바퀴 도는 매개변수 t∈[0,1): 위 → 오른쪽 → 아래 → 왼쪽
        const w = x1 - x0;
        const h = y1 - y0;
        let dd = t * 2 * (w + h);
        if (dd < w) return [x0 + dd, y0];
        dd -= w;
        if (dd < h) return [x1, y0 + dd];
        dd -= h;
        if (dd < w) return [x1 - dd, y1];
        dd -= w;
        return [x0, y1 - dd];
      };
      const raw: [number, number][] = [
        [x0, y0], [x1, y0], [x0, y1], [x1, y1],
        [(x0 + x1) / 2, y0], [(x0 + x1) / 2, y1], [x0, (y0 + y1) / 2], [x1, (y0 + y1) / 2],
      ];
      for (let i = 1; i < 32; i++) raw.push(along(i / 32));
      const candidates = raw.map(([x, y]) => ({ x: clamp(x, r, width - r), y: clamp(y, r, height - r) }));
      pick = candidates.find((c) => gap(c) >= minDist) ?? candidates.reduce((a, b) => (gap(b) > gap(a) ? b : a));
    }
    placed.push(pick);
    return pick;
  });
}

/** 원본 이미지 위에 문제 영역을 번호 핀 + 영역 테두리로 표시한다 (PRD §7-4). */
export default function HighlightImage({ src, issues, active, onSelect, animate = true }: Props) {
  const [shown, setShown] = useState(animate ? 0 : issues.length);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setDims((d) => (d && d.w === w && d.h === h ? d : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pins = useMemo(() => (dims ? layoutPins(issues, dims.w, dims.h) : null), [issues, dims]);
  const size = dims ? pinSize(dims.w) : 28;

  useEffect(() => {
    if (!animate) return;
    const timers = issues.map((_, i) => setTimeout(() => setShown(i + 1), 500 + i * 650));
    return () => timers.forEach(clearTimeout);
  }, [animate, issues]);

  return (
    <div ref={wrapRef} className="relative w-full select-none rounded-2xl overflow-visible bg-white border border-line">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="진단한 이미지" className="block w-full h-auto rounded-2xl" />
      {issues.slice(0, shown).map((it) => {
        const isActive = active === it.n;
        const dim = active !== null && !isActive;
        return (
          <button
            key={it.n}
            type="button"
            onClick={() => onSelect?.(isActive ? null : it.n)}
            className="pop-in absolute rounded-lg transition-opacity cursor-pointer"
            style={{
              left: `${it.box.x * 100}%`,
              top: `${it.box.y * 100}%`,
              width: `${it.box.w * 100}%`,
              height: `${it.box.h * 100}%`,
              border: `${isActive ? 4 : 2}px solid ${INK}`,
              boxShadow: isActive ? `0 0 0 2px #fff, 0 0 0 5px ${LIME}` : "0 0 0 1px rgb(255 255 255 / 0.85)",
              background: isActive ? `color-mix(in srgb, ${LIME} 22%, transparent)` : "transparent",
              opacity: dim ? 0.3 : 1,
              zIndex: isActive ? 20 : 10,
            }}
            aria-label={`문제 ${it.n}: ${it.title}`}
          />
        );
      })}
      {/* 번호 핀·제목은 모든 박스 위 한 층에 그려, 뒤에 그려진 박스의 반투명 면에 가려지지 않게 한다.
          스크린 리더용 이름은 위 박스 버튼에 있으므로 여기서는 숨긴다. */}
      {issues.slice(0, shown).map((it, i) => {
        const isActive = active === it.n;
        const pin = pins?.[i];
        return (
          <span key={it.n} aria-hidden="true">
            <span
              data-pin={it.n}
              onClick={() => onSelect?.(isActive ? null : it.n)}
              className="pop-in absolute cursor-pointer"
              style={{
                left: pin ? pin.x - size / 2 : `calc(${it.box.x * 100}% - ${size / 2}px)`,
                top: pin ? pin.y - size / 2 : `calc(${it.box.y * 100}% - ${size / 2}px)`,
                width: size,
                height: size,
                zIndex: isActive ? 32 : 30,
              }}
            >
              <span
                className={`grid place-items-center w-full h-full rounded-full border-[1.5px] border-white font-bold shadow [print-color-adjust:exact] ${size < 28 ? "text-xs" : "text-sm"} ${isActive ? "pulse-ring" : ""}`}
                style={{ background: isActive ? LIME : INK, color: isActive ? INK : LIME }}
              >
                {it.n}
              </span>
            </span>
            {isActive && (
              <span
                className="absolute whitespace-nowrap rounded-md bg-ink text-white text-xs font-semibold px-2 py-1 shadow-lg pointer-events-none"
                style={{ left: `${it.box.x * 100}%`, top: `calc(${(it.box.y + it.box.h) * 100}% + 6px)`, zIndex: 40 }}
              >
                {it.title}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
