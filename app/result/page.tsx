"use client";

import { useMemo } from "react";
import Link from "next/link";
import ResultView from "@/components/ResultView";
import { LAST, isSwapped, parseLast, reasonText, useSessionItem } from "@/lib/client";

export default function ResultPage() {
  const raw = useSessionItem(LAST);
  const run = useMemo(() => (raw === undefined ? undefined : parseLast(raw)), [raw]);

  if (run === undefined) return <div className="mx-auto max-w-6xl px-5 py-20 text-center text-muted">불러오는 중…</div>;

  if (!run) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-2xl font-bold">아직 진단한 이미지가 없어요</h1>
        <Link href="/diagnose" className="mt-6 inline-block rounded-full bg-accent text-on-accent font-bold px-6 py-3">진단하러 가기</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8">
      <ResultView
        key={run.at}
        image={run.image}
        input={run.input}
        diagnosis={run.result}
        mode="owner"
        brand={run.brand}
        banner={run.result.source === "sample" ? reasonText(run.reason, run.brand) : undefined}
        note={
          run.result.source === "sample" && isSwapped(run.reason)
            ? `올리신 사진 대신 예시 ${run.result.kind === "logo" ? "로고" : "패키지"}(가상 브랜드 '햇살농원')로 보여 드려요. 하이라이트도 이 예시 이미지 기준이에요.`
            : undefined
        }
      />
    </div>
  );
}
