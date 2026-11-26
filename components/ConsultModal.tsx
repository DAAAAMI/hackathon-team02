"use client";

import { useState } from "react";
import Link from "next/link";
import type { DiagnoseInput, Diagnosis } from "@/lib/schema";
import type { NewBrandBrief } from "@/lib/newBrand";
import { toJpeg } from "@/lib/client";

type Props = {
  /** 샘플 체험 중인 가상 브랜드 이름 (예시로 채우기에 쓴다) */
  brand?: string;
  onClose: () => void;
} & (
  | { image: string; input: DiagnoseInput; diagnosis: Diagnosis; newBrand?: undefined }
  /** 신규 브랜드 상담(/new-brand): 진단 결과 대신 상담 요약을 보낸다 */
  | { newBrand: NewBrandBrief; image?: undefined; input?: undefined; diagnosis?: undefined }
);

const WISHES = ["로고 리뉴얼", "패키지 리뉴얼", "둘 다", "아직 모르겠어요"];
const NEW_WISHES = ["로고 개발", "패키지 개발", "둘 다", "아직 모르겠어요"];

export default function ConsultModal({ image, input, diagnosis, newBrand, brand, onClose }: Props) {
  const [company, setCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [contact, setContact] = useState("");
  const [wish, setWish] = useState(newBrand ? "로고 개발" : input?.kind === "logo" ? "로고 리뉴얼" : "패키지 리뉴얼");
  const [memo, setMemo] = useState("");
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [doneId, setDoneId] = useState("");
  const [err, setErr] = useState("");

  const fillSample = () => {
    setCompany(`${brand ?? "햇살농원"} (가상)`);
    setContactName(brand === "경남햅쌀" ? "이햅쌀" : "김햇살");
    setContact("010-0000-0000");
    setMemo(newBrand ? "새로 시작하는 브랜드예요. 로고부터 같이 만들고 싶어요." : "진단 리포트를 보고 연락드려요. 마트 입점 전에 바꾸고 싶어요.");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!agree) return;
    setState("sending");
    setErr("");
    try {
      const payload = newBrand
        ? { company, contactName, contact, wish, memo, agree, kind: "new-brand", brief: newBrand }
        : {
            company, contactName, contact, wish, memo, agree, input, diagnosis,
            thumbnail: image.startsWith("data:") ? (await toJpeg(image, 400, 0.8)).dataUrl : image,
          };
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "전송에 실패했어요");
      setDoneId(data.id);
      setState("done");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "전송에 실패했어요");
      setState("error");
    }
  }

  return (
    <div className="no-print fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {state === "done" ? (
          <div className="text-center py-6">
            <div className="mx-auto mb-4 grid place-items-center w-14 h-14 rounded-full bg-leaf text-white text-2xl">✓</div>
            <h2 className="text-xl font-bold">상담 요청을 보냈어요</h2>
            <p className="mt-2 text-muted">㈜디엔비 디자이너가 {newBrand ? "상담 요약을" : "진단 리포트를"} 보고 연락드려요.</p>
            <p className="mt-4 text-sm">요청 번호 <b className="font-mono">{doneId}</b></p>
            <div className="mt-6 flex gap-2 justify-center">
              <Link href="/studio" className="rounded-full border border-line px-4 py-2 text-sm">디자이너 요청함 보기</Link>
              <button onClick={onClose} className="rounded-full bg-ink text-white px-4 py-2 text-sm">닫기</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">디엔비에 상담 요청</h2>
                <p className="text-sm text-muted mt-1">{newBrand ? "상담 요약이" : "진단 리포트가"} 함께 전달돼요. 첫 상담에서 같은 설명을 반복하지 않아도 돼요.</p>
              </div>
              <button type="button" onClick={onClose} className="text-muted text-xl leading-none px-1" aria-label="닫기">×</button>
            </div>
            <button type="button" onClick={fillSample} className="text-xs text-ink underline decoration-accent decoration-2 underline-offset-2">
              샘플 데이터로 채우기 (시연용)
            </button>
            <Field label="회사명 *" value={company} onChange={setCompany} placeholder="예: 햇살농원" required />
            <Field label="담당자 이름" value={contactName} onChange={setContactName} placeholder="예: 김햇살" />
            <Field label="연락처 (전화 또는 이메일) *" value={contact} onChange={setContact} placeholder="010-0000-0000" required />
            <label className="block">
              <span className="text-sm font-medium">원하는 작업</span>
              <div className="mt-1 flex flex-wrap gap-2">
                {(newBrand ? NEW_WISHES : WISHES).map((w) => (
                  <button
                    type="button"
                    key={w}
                    onClick={() => setWish(w)}
                    className={`rounded-full border px-3 py-1.5 text-sm ${wish === w ? "bg-ink text-white border-ink" : "border-line bg-white"}`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </label>
            <label className="block">
              <span className="text-sm font-medium">하고 싶은 말 (선택)</span>
              <textarea
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                rows={3}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
                placeholder="예: 마트 입점 전에 바꾸고 싶어요"
              />
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
              <span>{newBrand ? "입력한 브랜드 정보와 상담 요약을" : "진단 리포트와 축소 이미지를"} ㈜디엔비에 전달하는 데 동의합니다. (필수)</span>
            </label>
            {err && <p className="text-sm text-sev-high">{err}</p>}
            <button
              disabled={!agree || state === "sending"}
              className="w-full rounded-full bg-accent text-on-accent font-semibold py-3 disabled:opacity-40"
            >
              {state === "sending" ? "보내는 중…" : "상담 요청 보내기"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{props.label}</span>
      <input
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        required={props.required}
        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm"
      />
    </label>
  );
}
