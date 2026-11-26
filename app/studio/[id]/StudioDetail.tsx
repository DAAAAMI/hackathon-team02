"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { ConsultRequest } from "@/lib/schema";
import ResultView from "@/components/ResultView";
import { NewBrandSummary } from "@/components/NewBrandParts";
import { studioHeaders } from "@/lib/client";

const STATUS: { v: ConsultRequest["status"]; t: string }[] = [
  { v: "new", t: "새 요청" },
  { v: "reviewing", t: "검토 중" },
  { v: "contacted", t: "연락 완료" },
];

export default function StudioDetail({ id }: { id: string }) {
  const [r, setR] = useState<ConsultRequest | null | undefined>(undefined);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch(`/api/requests/${id}`, { headers: studioHeaders(), cache: "no-store" }).then(async (res) => {
      if (res.status === 401) setMsg("입장 코드가 필요해요. 요청함에서 다시 들어와 주세요.");
      setR(res.ok ? await res.json() : null);
    });
  }, [id]);

  async function setStatus(status: ConsultRequest["status"]) {
    const res = await fetch(`/api/requests/${id}`, {
      method: "PATCH",
      headers: { ...studioHeaders(), "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) setR(await res.json());
  }

  if (r === undefined) return <div className="mx-auto max-w-6xl px-5 py-20 text-center text-muted">불러오는 중…</div>;
  if (!r) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-xl font-bold">{msg || "요청을 찾을 수 없어요"}</h1>
        <Link href="/studio" className="mt-6 inline-block underline">요청함으로</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 space-y-6">
      <Link href="/studio" className="no-print text-sm text-muted">← 요청함</Link>
      <section className="rounded-2xl bg-ink text-white p-5 grid sm:grid-cols-[1fr_auto] gap-4 items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{r.company}</h1>
            {r.sample && <span className="rounded bg-white text-ink text-[10px] font-bold px-1.5 py-0.5">샘플 데이터</span>}
          </div>
          <p className="mt-1 text-sm text-white/75">
            {r.contactName || "담당자 미기재"} · {r.contact} · 원하는 작업: {r.wish}
          </p>
          {r.kind === "new-brand" ? (
            <p className="mt-1 text-sm text-white/75">신규 브랜드 상담 · 로고·패키지 아직 없음</p>
          ) : (
            <p className="mt-1 text-sm text-white/75">
              {r.input?.industry} · 채널 {r.input?.channels?.join(", ") || "-"} · 원하는 인상 {r.input?.impressions?.join(", ") || "-"}
            </p>
          )}
          {r.memo && <p className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-sm">&ldquo;{r.memo}&rdquo;</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS.map((s) => (
            <button
              key={s.v}
              onClick={() => setStatus(s.v)}
              className={`rounded-full px-3 py-2 text-sm font-semibold ${r.status === s.v ? "bg-accent text-on-accent" : "bg-white/10 text-white/80"}`}
            >
              {s.t}
            </button>
          ))}
        </div>
      </section>
      {r.kind === "new-brand" ? (
        <NewBrandSummary brief={r.brief} />
      ) : (
        <ResultView image={r.thumbnail} input={r.input} diagnosis={r.diagnosis} mode="studio" />
      )}
    </div>
  );
}
