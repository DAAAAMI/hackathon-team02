"use client";

import { useState } from "react";
import type { DiagnoseInput, Diagnosis } from "@/lib/schema";
import HighlightImage, { SEV_STYLE } from "./HighlightImage";
import ConsultModal from "./ConsultModal";

type Props = {
  image: string;
  input: DiagnoseInput;
  diagnosis: Diagnosis;
  mode: "owner" | "studio";
  banner?: string;
  /** 배너 아래 보조 안내 한 줄 (예: 업로드 이미지 대신 샘플 이미지를 보여 줄 때) */
  note?: string;
  /** 샘플일 때 가상 브랜드 이름 (상담 요청 예시 채우기에 쓴다) */
  brand?: string;
};

/** 경고 색(연한 빨강 바탕 + 진한 빨강 글자). '심각' 칩·종합 등급 칩·50점 미만 점수가 같은 값을 쓴다. */
const DANGER_BG = "bg-[#ffe3e3]";
const DANGER_TEXT = "text-[#a51111]";

/** 개선 카드의 심각도 칩 색. */
const SEV_CHIP: Record<Diagnosis["issues"][number]["severity"], string> = {
  high: `border-transparent ${DANGER_BG} ${DANGER_TEXT}`,
  medium: "border-transparent bg-[#e8e8e1] text-[#3d3d37]",
  low: "border-line bg-card text-muted",
};

export default function ResultView({ image, input, diagnosis: d, mode, banner, note, brand }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const [consult, setConsult] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const what = d.kind === "logo" ? "로고" : "패키지";
  const ordered = [
    ...d.top3.map((n) => d.issues.find((i) => i.n === n)).filter((i): i is NonNullable<typeof i> => !!i),
    ...d.issues.filter((i) => !d.top3.includes(i.n)),
  ];
  // PRD S4: 개선 카드는 우선순위 상위 3개. 나머지는 하이라이트로 남기고 "더 보기"로 펼친다.
  const top = ordered.slice(0, 3);
  const rest = ordered.slice(3);
  const restOpen = showMore || rest.some((i) => i.n === active);
  const cards = restOpen ? ordered : top;

  return (
    <div className="space-y-6">
      {/* 인쇄(PDF 저장) 시 헤더가 빠지므로 서비스 이름을 따로 찍는다 */}
      <p className="hidden print:block text-sm font-bold tracking-wide">MUNGCHI · 브랜드 진단 리포트</p>
      {(d.source === "sample" || banner) && (
        <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-sev-low/50 bg-[#fff8db] px-4 py-2.5 text-sm">
          <span className="rounded bg-ink text-white text-xs font-bold px-1.5 py-0.5">샘플 데이터</span>
          <span>{banner ?? "가상 브랜드의 진단 예시예요. 실제 기업 데이터가 아니에요."}</span>
          {note && <span className="basis-full text-xs text-muted">{note}</span>}
        </div>
      )}

      {/* 상단: 종합 점수 + 한 줄 요약 */}
      <section className="rounded-2xl bg-card border border-line p-5 sm:p-6 flex flex-col sm:flex-row gap-5 sm:items-center">
        <div className="flex items-center gap-4 shrink-0">
          <div
            className="grid place-items-center w-24 h-24 rounded-full [print-color-adjust:exact]"
            style={{ background: `conic-gradient(var(--color-ink) ${d.overall.score * 3.6}deg, var(--color-line) 0deg)` }}
          >
            <div className="grid place-items-center w-[78px] h-[78px] rounded-full bg-card text-ink">
              <span className="text-3xl font-extrabold leading-none">{d.overall.score}</span>
              <span className="text-[11px] text-muted -mt-3">/ 100</span>
            </div>
          </div>
          <span className={`rounded-full border px-3 py-1 text-sm font-bold [print-color-adjust:exact] ${SEV_CHIP.high}`}>
            {d.overall.grade}
          </span>
        </div>
        <div>
          <p className="text-sm text-muted">{what} 진단 결과 · {input.industry} · {input.impressions.join("·") || "인상 미선택"}</p>
          <h1 className="mt-1 text-xl sm:text-2xl font-bold leading-snug">{d.overall.summary}</h1>
          <p className="mt-2 text-sm text-ink">
            <span className="mr-1.5 inline-block rounded bg-accent text-on-accent text-xs font-bold px-1.5 py-0.5 align-[1px] [print-color-adjust:exact]">잘된 점</span>
            {d.strength}
          </p>
        </div>
      </section>

      {/* 중앙: 하이라이트 + 항목 점수 */}
      <section className="grid lg:grid-cols-[1.25fr_1fr] gap-6 items-start">
        <div>
          <HighlightImage src={image} issues={d.issues} active={active} onSelect={setActive} animate={mode === "owner"} />
          <p className="no-print mt-2 text-xs text-muted">
            번호를 누르면 해당 개선 포인트가 강조돼요.{" "}
            {d.source === "sample" ? "표시 위치는 미리 준비한 예시예요." : "표시 위치는 AI 추정이라 조금 어긋날 수 있어요."}
          </p>
        </div>
        <div className="rounded-2xl bg-card border border-line p-5">
          <h2 className="font-bold mb-3">항목별 점수</h2>
          <ul className="space-y-4">
            {d.criteria.map((c) => (
              <li key={c.id}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">{c.label}</span>
                  <span className={`font-bold ${c.score < 50 ? DANGER_TEXT : "text-ink"}`}>{c.score}</span>
                </div>
                <div className="mt-1 h-2.5 rounded-full bg-line overflow-hidden">
                  <div className="h-full rounded-full bg-ink transition-all duration-700 [print-color-adjust:exact]" style={{ width: `${c.score}%` }} />
                </div>
                <p className="mt-1 text-xs text-muted">{c.verdict}</p>
              </li>
            ))}
          </ul>
          <MiniPreview src={image} kind={d.kind} />
        </div>
      </section>

      {/* 하단: 개선 카드 */}
      <section>
        <h2 className="font-bold text-lg mb-3">먼저 고치면 좋은 순서</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {cards.map((it, idx) => {
            const isTop = idx < 3;
            return (
              <button
                key={it.n}
                type="button"
                onClick={() => setActive(active === it.n ? null : it.n)}
                className={`text-left rounded-2xl border bg-card p-4 transition ${active === it.n ? "ring-2 ring-ink" : ""} ${isTop ? "" : "opacity-80"}`}
                style={{ borderColor: active === it.n ? "var(--color-ink)" : "var(--color-line)" }}
              >
                <div className="flex items-center gap-2">
                  <span className="grid place-items-center w-6 h-6 rounded-full bg-ink text-accent text-xs font-bold [print-color-adjust:exact]">{it.n}</span>
                  <span className={`ml-auto text-[11px] rounded-full border px-2 py-0.5 ${SEV_CHIP[it.severity]}`}>{SEV_STYLE[it.severity].label}</span>
                </div>
                <h3 className="mt-2 font-bold">{it.title}</h3>
                <dl className="mt-2 space-y-1.5 text-sm">
                  <div><dt className="inline font-semibold text-muted">이유 </dt><dd className="inline">{it.why}</dd></div>
                  <div><dt className="inline font-bold text-ink">고칠 방법 </dt><dd className="inline">{it.fix}</dd></div>
                </dl>
              </button>
            );
          })}
        </div>
        {rest.length > 0 && (
          <button
            type="button"
            onClick={() => {
              if (restOpen) setActive(null);
              setShowMore(!restOpen);
            }}
            className="no-print mt-3 text-sm text-muted underline"
          >
            {restOpen ? "접기" : `나머지 개선 포인트 ${rest.length}개 더 보기`}
          </button>
        )}
      </section>

      {mode === "studio" && (
        <section className="rounded-2xl border-2 border-dashed border-ink/25 bg-card p-5">
          <h2 className="font-bold">첫 상담 준비 메모 — 물어볼 질문</h2>
          <ol className="mt-2 list-decimal pl-5 space-y-1 text-sm">
            {d.consultQuestions.map((q) => <li key={q}>{q}</li>)}
          </ol>
        </section>
      )}

      {mode === "owner" && (
        <section className="no-print flex flex-wrap gap-3 items-center justify-between rounded-2xl bg-ink text-white p-5">
          <div>
            <p className="font-bold text-lg">이 리포트를 들고 디자이너와 상담해 보세요</p>
            <p className="text-sm text-white/70">㈜디엔비 디자이너가 진단 내용을 미리 보고 연락드려요.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => window.print()} className="rounded-full border border-white/40 px-4 py-2.5 text-sm">리포트 저장(PDF)</button>
            <a href="/diagnose" className="rounded-full border border-white/40 px-4 py-2.5 text-sm">다시 진단</a>
            <button onClick={() => setConsult(true)} className="rounded-full bg-accent text-on-accent px-5 py-2.5 text-sm font-bold hover:bg-accent-dark">디엔비에 상담 요청 →</button>
          </div>
        </section>
      )}

      {consult && <ConsultModal image={image} input={input} diagnosis={d} brand={brand} onClose={() => setConsult(false)} />}
    </div>
  );
}

function MiniPreview({ src, kind }: { src: string; kind: Diagnosis["kind"] }) {
  const sizes = kind === "logo" ? [32, 64, 120] : [48, 90, 150];
  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="text-sm font-bold">{kind === "logo" ? "작게 줄이면 이렇게 보여요" : "진열대에서 멀리 보면 이렇게 보여요"}</h3>
      <div className="mt-2 flex items-end gap-3 flex-wrap">
        {sizes.map((s) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s} src={src} alt={`${s}px 미리보기`} style={{ width: s }} className="h-auto rounded border border-line bg-white" />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="흑백 미리보기" style={{ width: sizes[2] }} className="h-auto rounded border border-line bg-white grayscale contrast-125" />
      </div>
      <p className="mt-1 text-[11px] text-muted">왼쪽부터 {sizes.join("·")}px, 마지막은 흑백 인쇄 미리보기</p>
    </div>
  );
}
