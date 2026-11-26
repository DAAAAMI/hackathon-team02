"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CHANNELS, IMPRESSIONS, INDUSTRIES, type Diagnosis, type Kind } from "@/lib/schema";
import { SAMPLE_IMAGE, SAMPLE_INPUT } from "@/lib/samples";
import { matchedSampleRun, sampleRun, saveLast, toJpeg, type LastRun } from "@/lib/client";
import { matchSample, resultForUpload } from "@/lib/imageMatch";
import ScanScreen, { MIN_SCAN_MS } from "@/components/ScanScreen";

const CLIENT_TIMEOUT_MS = 55_000;

export default function DiagnoseForm({ initialKind }: { initialKind: Kind }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>(initialKind);
  const [preview, setPreview] = useState<{ dataUrl: string; width: number; height: number } | null>(null);
  const [industry, setIndustry] = useState("농식품");
  const [channels, setChannels] = useState<string[]>([]);
  const [impressions, setImpressions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [drag, setDrag] = useState(false);

  // 다른 화면으로 넘어가 이 페이지가 숨겨지면(cacheComponents는 상태를 보존한다) 대기 중인 전환을 취소하고 입력 화면으로 되돌린다
  const runRef = useRef(0);
  useLayoutEffect(
    () => () => {
      runRef.current += 1;
      setBusy(false);
    },
    [],
  );

  async function loadFile(f: File | undefined) {
    if (!f) return;
    setErr("");
    if (!f.type.startsWith("image/")) return setErr("이미지 파일만 올릴 수 있어요");
    if (f.size > 15 * 1024 * 1024) return setErr("15MB 이하 이미지만 올릴 수 있어요");
    try {
      setPreview(await toJpeg(f));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "이미지를 읽을 수 없어요");
    }
  }

  async function useSampleImage() {
    setErr("");
    setPreview(await toJpeg(SAMPLE_IMAGE[kind]));
    const s = SAMPLE_INPUT[kind];
    setIndustry(s.industry);
    setChannels(s.channels);
    setImpressions(s.impressions);
  }

  const toggle = (list: string[], set: (v: string[]) => void, v: string, max: number) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v]);

  async function submit() {
    if (!preview) return setErr("먼저 이미지를 올려 주세요");
    const startedAt = performance.now();
    const runId = ++runRef.current;
    setBusy(true);
    setErr("");
    window.scrollTo({ top: 0 });
    // 결과가 빨리 와도 스캔 화면을 MIN_SCAN_MS만큼은 보여 준 뒤 넘어간다
    const showResult = async (run: LastRun) => {
      const wait = MIN_SCAN_MS - (performance.now() - startedAt);
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      if (runRef.current !== runId) return;
      saveLast(run);
      router.push("/result");
    };
    // AI 대신 샘플로 넘어갈 때만 쓴다: 올린 이미지가 준비된 샘플과 같은 그림이면 그 샘플 결과를 올린 이미지 위에 보여 준다
    const image = preview.dataUrl;
    const matching = matchSample(image).catch(() => null);
    const fallbackRun = async (reason?: string): Promise<LastRun> => {
      const m = await matching;
      return m ? matchedSampleRun(m.item, image, resultForUpload(m), reason) : sampleRun(kind, reason);
    };
    const input = { kind, industry, channels, impressions };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CLIENT_TIMEOUT_MS);
    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...input, image: preview.dataUrl, width: preview.width, height: preview.height }),
        signal: ctrl.signal,
      });
      type Data = { fallback?: boolean; reason?: string; result?: Diagnosis; error?: string };
      let data: Data | null = null;
      try {
        data = (await res.json()) as Data;
      } catch (e) {
        // 함수 시간 초과(504)·용량 초과(413) 같은 플랫폼 오류는 JSON이 아닌 본문으로 온다 → 샘플로 전환
        if (!(e instanceof SyntaxError)) throw e;
      }
      if (!data?.result) {
        // 입력 문제(4xx + 안내 문구)만 화면에 알리고, 나머지 실패는 모두 샘플 결과로 넘어간다
        if (res.status >= 400 && res.status < 500 && data?.error) throw new Error(data.error);
        await showResult(await fallbackRun(res.status === 504 ? "timeout" : `http_${res.status}`));
        return;
      }
      await showResult(
        data.fallback
          ? await fallbackRun(data.reason)
          : { input, image: preview.dataUrl, result: data.result, fallback: false, at: new Date().toISOString() },
      );
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") {
        await showResult(await fallbackRun("timeout"));
        return;
      }
      if (e instanceof TypeError) {
        await showResult(await fallbackRun("network"));
        return;
      }
      setErr(e instanceof Error ? e.message : "진단에 실패했어요");
      setBusy(false);
    } finally {
      clearTimeout(timer);
    }
  }

  if (busy && preview) {
    return (
      <ScanScreen
        kind={kind}
        image={preview.dataUrl}
        title="뚝딱뚝딱! 뭉치가 진단 중이에요"
        note="잠시만 기다려 주세요. 오래 걸리면 예시 결과로 바로 보여 드려요."
      />
    );
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-3xl font-bold">무엇을 진단할까요?</h1>
        <div className="mt-4 inline-flex rounded-full bg-card border border-line p-1">
          {(["package", "logo"] as Kind[]).map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className={`rounded-full px-5 py-2 text-sm font-semibold ${kind === k ? "bg-ink text-white" : "text-muted"}`}
            >
              {k === "logo" ? "로고" : "패키지"}
            </button>
          ))}
        </div>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); loadFile(e.dataTransfer.files?.[0]); }}
        onClick={() => fileRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${drag ? "border-ink bg-accent/25" : "border-line bg-card"}`}
      >
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => loadFile(e.target.files?.[0])} />
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview.dataUrl} alt="올린 이미지" className="mx-auto max-h-80 rounded-xl" />
        ) : (
          <div className="py-10">
            {/* -my-1: 48px 아이콘이 이전 이모지 줄 높이(40px)만 차지해 아래 요소가 밀리지 않게 한다 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hammer.png" alt="" width={48} height={48} className="mx-auto -my-1 h-auto w-12" />
            <p className="mt-3 font-semibold">{kind === "logo" ? "로고" : "패키지"} 사진을 끌어다 놓거나 눌러서 올려 주세요</p>
            <p className="mt-1 text-sm text-muted">휴대폰에서는 바로 촬영할 수 있어요 · JPG, PNG, WEBP</p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-3 text-sm -mt-4">
        {preview && <button onClick={() => setPreview(null)} className="text-muted underline">다른 사진 고르기</button>}
        <button onClick={useSampleImage} className="text-ink underline decoration-accent decoration-2 underline-offset-2">샘플 이미지로 해 보기 (가상 브랜드 &lsquo;햇살농원&rsquo;)</button>
      </div>

      <Group label="업종">
        <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5">
          {INDUSTRIES.map((i) => <option key={i}>{i}</option>)}
        </select>
      </Group>

      <Group label="주로 어디서 파세요? (여러 개 선택)">
        <Chips options={CHANNELS} value={channels} onToggle={(v) => toggle(channels, setChannels, v, 4)} />
      </Group>

      <Group label="손님이 어떤 느낌을 받았으면 하나요? (최대 3개)">
        <Chips options={IMPRESSIONS} value={impressions} onToggle={(v) => toggle(impressions, setImpressions, v, 3)} />
      </Group>

      {err && <p className="text-sev-high text-sm">{err}</p>}

      <div>
        <button
          onClick={submit}
          disabled={!preview}
          className="w-full rounded-full bg-accent text-on-accent text-lg font-bold py-4 disabled:opacity-40 hover:bg-accent-dark"
        >
          진단하기
        </button>
        <p className="mt-3 text-center text-xs text-muted">사진은 진단에만 쓰고 저장하지 않아요. 상담을 요청할 때만 동의 후 전달돼요.</p>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-semibold mb-2">{label}</p>
      {children}
    </div>
  );
}

function Chips({ options, value, onToggle }: { options: string[]; value: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onToggle(o)}
          className={`rounded-full border px-4 py-2 text-sm ${value.includes(o) ? "bg-ink text-white border-ink" : "bg-card border-line"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
