"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sampleItemRun, saveLast } from "@/lib/client";
import { SAMPLES, type SampleItem } from "@/lib/samples";
import ScanScreen, { MIN_SCAN_MS } from "@/components/ScanScreen";

/** [샘플로 체험하기]: 가상 브랜드 샘플을 고르면 스캔 화면(최소 MIN_SCAN_MS)을 보여 준 뒤 결과로 간다. */
export default function SampleButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [chosen, setChosen] = useState<SampleItem | null>(null);

  useEffect(() => {
    if (!chosen) return;
    const t = setTimeout(() => {
      saveLast(sampleItemRun(chosen));
      router.push("/result");
    }, MIN_SCAN_MS);
    return () => clearTimeout(t);
  }, [chosen, router]);

  useEffect(() => {
    if (!picking) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPicking(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picking]);

  // 다른 화면으로 넘어가 이 페이지가 숨겨지면(cacheComponents는 상태를 보존한다) 선택·스캔 화면을 닫는다
  useLayoutEffect(
    () => () => {
      setPicking(false);
      setChosen(null);
    },
    [],
  );

  return (
    <>
      <button type="button" className={className} onClick={() => setPicking(true)}>
        {children}
      </button>

      {picking && !chosen && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/50 px-4 py-8" onClick={() => setPicking(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sample-picker-title"
            className="w-full max-w-3xl rounded-2xl bg-paper p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="sample-picker-title" className="text-lg font-bold">어떤 샘플로 체험해 볼까요?</h2>
                <p className="mt-1 text-xs text-muted">모두 [샘플 데이터] 가상 브랜드예요. 실제 기업 데이터가 아니에요.</p>
              </div>
              <button type="button" onClick={() => setPicking(false)} className="shrink-0 text-sm text-muted underline">닫기</button>
            </div>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {SAMPLES.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => setChosen(s)}
                    className="flex w-full items-center gap-3 rounded-xl border border-line bg-card p-3 text-left hover:border-ink sm:flex-col sm:items-stretch"
                  >
                    <span className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white sm:h-28 sm:w-full">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.image} alt="" className="max-h-full max-w-full object-contain" />
                    </span>
                    <span>
                      <span className="mr-1.5 rounded bg-ink px-1.5 py-0.5 text-[11px] font-bold text-white">{s.input.kind === "logo" ? "로고" : "패키지"}</span>
                      <span className="font-semibold">{s.brand}</span>
                      <span className="mt-0.5 block text-xs text-muted">{s.label}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {chosen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-paper px-5 py-10">
          <ScanScreen
            kind={chosen.input.kind}
            image={chosen.image}
            title="뚝딱뚝딱! 뭉치가 진단 중이에요"
            label="샘플 데이터 체험 중"
            note={`샘플 데이터 체험이에요 · 가상 브랜드 '${chosen.brand}'`}
          />
        </div>
      )}
    </>
  );
}
