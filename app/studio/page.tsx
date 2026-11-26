"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { ConsultRequest } from "@/lib/schema";
import { STUDIO_KEY, studioHeaders } from "@/lib/client";
import { Swatches } from "@/components/NewBrandParts";

const STATUS_LABEL: Record<ConsultRequest["status"], { t: string; c: string }> = {
  new: { t: "새 요청", c: "bg-accent text-on-accent" },
  reviewing: { t: "검토 중", c: "bg-sev-low text-ink" },
  contacted: { t: "연락 완료", c: "bg-leaf text-white" },
};

async function fetchRequests(): Promise<{ requests: ConsultRequest[]; storage: string } | null> {
  const res = await fetch("/api/requests", { headers: studioHeaders(), cache: "no-store" });
  return res.ok ? res.json() : null;
}

export default function StudioPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [rows, setRows] = useState<ConsultRequest[]>([]);
  const [storage, setStorage] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(
    (): Promise<boolean> =>
      fetchRequests().then((data) => {
        if (!data) {
          setAuthed(false);
          return false;
        }
        setRows(data.requests);
        setStorage(data.storage);
        setAuthed(true);
        return true;
      }),
    [],
  );

  useEffect(() => {
    const hasCode = !!sessionStorage.getItem(STUDIO_KEY);
    Promise.resolve(hasCode).then((ok) => {
      if (ok) load();
      else setAuthed(false);
    });
  }, [load]);

  useEffect(() => {
    if (!authed) return;
    const t = setInterval(load, 5000); // 시연 중 새 요청이 바로 보이도록
    return () => clearInterval(t);
  }, [authed, load]);

  async function enter(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem(STUDIO_KEY, code.trim());
    setErr("");
    if (!(await load())) setErr("입장 코드가 맞지 않아요");
  }

  if (authed === null) return <div className="mx-auto max-w-6xl px-5 py-20 text-center text-muted">불러오는 중…</div>;

  if (!authed) {
    return (
      <div className="mx-auto max-w-sm px-5 py-20">
        <h1 className="text-2xl font-bold">디자이너 요청함</h1>
        <p className="mt-2 text-sm text-muted">㈜디엔비 디자이너 전용 화면이에요. 입장 코드를 넣어 주세요.</p>
        <form onSubmit={enter} className="mt-6 space-y-3">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="입장 코드"
            className="w-full rounded-xl border-2 border-accent bg-white px-4 py-3 focus:outline-hidden focus:ring-1 focus:ring-ink"
            autoFocus
          />
          {err && <p className="text-sm text-sev-high">{err}</p>}
          <button className="w-full rounded-full bg-ink text-white font-bold py-3">들어가기</button>
        </form>
        <p className="mt-4 text-xs text-muted">시연용 간이 보호예요. 실제 서비스에서는 계정 로그인으로 바꿔야 해요.</p>
      </div>
    );
  }

  const fresh = rows.filter((r) => r.status === "new").length;

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">㈜디엔비 디자이너 요청함</p>
          <h1 className="text-3xl font-bold">상담 요청 {rows.length}건 <span className="text-muted">· 새 요청 {fresh}</span></h1>
        </div>
        <p className="text-xs text-muted">5초마다 새로고침 · 저장소: {storage === "redis" ? "Upstash Redis" : "서버 메모리(시연용)"}</p>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-3">
        {rows.map((r) => (
          <Link
            key={r.id}
            href={`/studio/${r.id}`}
            className="flex items-center gap-4 rounded-2xl border border-line bg-card p-3 pr-5 hover:border-ink transition"
          >
            {r.kind === "new-brand" ? (
              <div className="grid place-items-center w-16 h-16 rounded-lg bg-white border border-line shrink-0" aria-hidden>
                <Swatches colors={r.brief.palette.colors.slice(0, 3)} size="w-5 h-5" />
              </div>
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={r.thumbnail} alt="" className="w-16 h-16 object-contain rounded-lg bg-white border border-line shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${STATUS_LABEL[r.status].c}`}>{STATUS_LABEL[r.status].t}</span>
                <b>{r.company}</b>
                <span className="text-xs text-muted">{r.kind === "new-brand" ? "신규 브랜드" : r.diagnosis.kind === "logo" ? "로고" : "패키지"} · {r.wish}</span>
                {r.sample && <span className="rounded bg-ink text-white text-[10px] font-bold px-1.5 py-0.5">샘플 데이터</span>}
              </div>
              <p className="mt-1 text-sm text-muted truncate">{r.kind === "new-brand" ? r.brief.direction : r.diagnosis.overall.summary}</p>
            </div>
            <div className="text-right shrink-0">
              {r.kind === "new-brand" ? (
                <p className="text-sm font-bold py-1">신규</p>
              ) : (
                <p className="text-2xl font-extrabold">{r.diagnosis.overall.score}</p>
              )}
              <p className="text-[11px] text-muted">{new Date(r.createdAt).toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
