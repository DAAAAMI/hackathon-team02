"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ConsultModal from "@/components/ConsultModal";
import { NewBrandSummary, ShapePreview, Swatches } from "@/components/NewBrandParts";
import {
  COLORS,
  EMPTY_ANSWERS,
  EXAMPLE_ANSWERS,
  MOODS,
  directionSentence,
  pickPalettes,
  pickShapes,
  type NewBrandAnswers,
  type NewBrandBrief,
} from "@/lib/newBrand";

type Step = "input" | "pick" | "result";
const STEPS: { v: Step; t: string }[] = [
  { v: "input", t: "브랜드 이야기" },
  { v: "pick", t: "시안 고르기" },
  { v: "result", t: "결과" },
];
const DRAFT = "bd:new-brand";

type Draft = { answers: NewBrandAnswers; paletteId: string; shapeId: string; note: string };

function readDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<Draft>;
    return { answers: { ...EMPTY_ANSWERS, ...d.answers }, paletteId: d.paletteId ?? "", shapeId: d.shapeId ?? "", note: d.note ?? "" };
  } catch {
    return null;
  }
}

const stepFromUrl = (): Step => {
  const s = new URLSearchParams(window.location.search).get("step");
  return s === "pick" || s === "result" ? s : "input";
};

export default function NewBrandFlow() {
  const [step, setStep] = useState<Step>("input");
  const [a, setA] = useState<NewBrandAnswers>(EMPTY_ANSWERS);
  const [paletteId, setPaletteId] = useState("");
  const [shapeId, setShapeId] = useState("");
  const [note, setNote] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [consult, setConsult] = useState(false);

  const palettes = useMemo(() => pickPalettes(a), [a]);
  const shapes = useMemo(() => pickShapes(a), [a]);
  // 입력을 바꿔 후보가 달라지면, 목록에 없는 선택은 풀린 것으로 본다
  const palette = palettes.find((p) => p.id === paletteId);
  const shape = shapes.find((s) => s.id === shapeId);

  // 새로고침·다른 화면에서 돌아와도 입력값과 단계를 이어 간다
  useEffect(() => {
    Promise.resolve(readDraft()).then((d) => {
      if (d) {
        setA(d.answers);
        setPaletteId(d.paletteId);
        setShapeId(d.shapeId);
        setNote(d.note);
      }
      const want = stepFromUrl();
      const ok = want === "input" || (want === "pick" && !!d) || (want === "result" && !!d?.paletteId && !!d?.shapeId);
      setStep(ok ? want : "input");
      if (!ok) window.history.replaceState(null, "", "/new-brand");
      setLoaded(true);
    });
    const onPop = () => setStep(stepFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ answers: a, paletteId, shapeId, note } satisfies Draft));
    } catch {}
  }, [loaded, a, paletteId, shapeId, note]);

  function go(next: Step) {
    window.history.pushState(null, "", next === "input" ? "/new-brand" : `/new-brand?step=${next}`);
    setStep(next);
    window.scrollTo({ top: 0 });
  }

  const set = <K extends keyof NewBrandAnswers>(k: K, v: NewBrandAnswers[K]) => setA((p) => ({ ...p, [k]: v }));
  const toggle = (k: "moods" | "colors", v: string) =>
    setA((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));

  const brief: NewBrandBrief | null =
    palette && shape
      ? {
          answers: a,
          palette: { id: palette.id, name: palette.name, colors: palette.colors },
          shape: { id: shape.id, name: shape.name, desc: shape.desc },
          note: note.trim(),
          direction: directionSentence(a, palette, shape),
        }
      : null;

  const shown: Step = step === "result" && !brief ? "pick" : step;
  const idx = STEPS.findIndex((s) => s.v === shown);

  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:py-10">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted">로고·패키지가 아직 없으신가요?</p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight">신규 브랜드 상담</h1>
        </div>
        {shown === "input" && (
          <button
            type="button"
            onClick={() => setA(EXAMPLE_ANSWERS)}
            className="shrink-0 rounded-full border border-ink bg-white px-3 py-1.5 text-xs font-bold text-ink hover:bg-paper"
          >
            예시로 채우기
          </button>
        )}
      </div>

      <ol className="mt-5 flex flex-wrap gap-2 text-xs sm:text-sm">
        {STEPS.map((s, i) => (
          <li
            key={s.v}
            aria-current={i === idx ? "step" : undefined}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold ${
              i === idx ? "bg-ink text-white" : i < idx ? "bg-card border border-ink text-ink" : "bg-card border border-line text-muted"
            }`}
          >
            <span className={`grid place-items-center w-5 h-5 rounded-full text-[11px] font-mono ${i === idx ? "bg-accent text-on-accent" : "bg-paper"}`}>{i + 1}</span>
            {s.t}
          </li>
        ))}
      </ol>

      {shown === "input" && (
        <form
          className="mt-6 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            go("pick");
          }}
        >
          <p className="text-sm text-muted">모두 선택 사항이에요. 떠오르는 만큼만 적어 주세요. 비워 두어도 다음으로 넘어갈 수 있어요.</p>
          <TextField label="브랜드 이름" value={a.name} onChange={(v) => set("name", v)} placeholder="예: 햇살농원" max={40} />
          <ChipField
            label="원하는 분위기"
            options={MOODS}
            picked={a.moods}
            onToggle={(v) => toggle("moods", v)}
            text={a.moodText}
            onText={(v) => set("moodText", v)}
            placeholder="직접 적어도 돼요. 예: 따뜻하고 정직한 느낌"
          />
          <TextField label="방향성과 가치" value={a.values} onChange={(v) => set("values", v)} placeholder="예: 3대째 이어 온 농사, 약 없이 키운 정직한 먹거리" area max={300} />
          <ChipField
            label="선호 컬러"
            options={COLORS}
            picked={a.colors}
            onToggle={(v) => toggle("colors", v)}
            text={a.colorText}
            onText={(v) => set("colorText", v)}
            placeholder="직접 적어도 돼요. 예: 연두색, 베이지"
          />
          <TextField label="주요 고객층" value={a.audience} onChange={(v) => set("audience", v)} placeholder="예: 30~40대 주부, 선물용으로 사는 직장인" max={200} />
          <TextField label="추가로 전하고 싶은 이야기" value={a.story} onChange={(v) => set("story", v)} placeholder="예: 지역 특산물이라는 점을 꼭 보여 주고 싶어요" area max={500} />
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button className="rounded-full bg-accent text-on-accent font-bold px-6 py-3.5 hover:bg-accent-dark">시안 보기</button>
            <Link href="/" className="text-sm text-ink underline underline-offset-4 decoration-ink/40">처음으로</Link>
          </div>
        </form>
      )}

      {shown === "pick" && (
        <div className="mt-6 space-y-8">
          <section>
            <h2 className="text-xl font-bold">색 조합</h2>
            <p className="mt-1 text-sm text-muted">마음에 드는 색 조합 하나를 골라 주세요.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="색 조합">
              {palettes.map((p) => (
                <PickCard key={p.id} on={p.id === paletteId} onClick={() => setPaletteId(p.id)}>
                  <Swatches colors={p.colors} />
                  <h3 className="mt-3 font-bold">{p.name}</h3>
                  <p className="mt-1 font-mono text-[10px] text-muted break-all leading-relaxed">{p.colors.join(" ")}</p>
                </PickCard>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-bold">형태 키워드</h2>
            <p className="mt-1 text-sm text-muted">로고·패키지에 쓰일 모양의 방향 하나를 골라 주세요.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="형태 키워드">
              {shapes.map((s) => (
                <PickCard key={s.id} on={s.id === shapeId} onClick={() => setShapeId(s.id)}>
                  <div className="rounded-xl bg-paper px-3 py-2">
                    <ShapePreview id={s.id} className="h-14 w-full" />
                  </div>
                  <h3 className="mt-3 font-bold">{s.name}</h3>
                  <p className="mt-1 text-xs text-muted">{s.desc}</p>
                </PickCard>
              ))}
            </div>
          </section>

          <label className="block">
            <span className="text-sm font-bold">원하는 디자인을 짧게 적어 주세요</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm focus:outline-hidden focus:border-ink"
              placeholder="예: 사과 모양을 살짝 넣은 둥근 로고, 선물 상자에도 잘 어울렸으면 해요"
            />
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => go("input")} className="rounded-full border border-ink bg-card text-ink font-bold px-5 py-3.5">
              ← 이전 단계
            </button>
            <button
              type="button"
              disabled={!brief}
              onClick={() => go("result")}
              className="rounded-full bg-accent text-on-accent font-bold px-6 py-3.5 hover:bg-accent-dark disabled:opacity-40 disabled:hover:bg-accent"
            >
              결과 보기
            </button>
            {!brief && <span className="text-xs text-muted">색 조합과 형태를 하나씩 골라 주세요</span>}
          </div>
        </div>
      )}

      {shown === "result" && brief && (
        <div className="mt-6 space-y-6">
          <NewBrandSummary brief={brief} hideEmpty />
          <div className="rounded-2xl border border-line bg-card p-5 text-center">
            <p className="font-bold">이 내용을 디자이너에게 그대로 전달할 수 있어요</p>
            <p className="mt-1 text-sm text-muted">㈜디엔비 디자이너가 요약을 보고 연락드려요.</p>
            <button onClick={() => setConsult(true)} className="mt-4 w-full sm:w-auto rounded-full bg-accent text-on-accent font-bold px-8 py-3.5 hover:bg-accent-dark">
              디엔비에 상담 요청
            </button>
          </div>
          <button type="button" onClick={() => go("pick")} className="rounded-full border border-ink bg-card text-ink font-bold px-5 py-3.5">
            ← 이전 단계
          </button>
        </div>
      )}

      {consult && brief && <ConsultModal newBrand={brief} brand={a.name.trim() || undefined} onClose={() => setConsult(false)} />}
    </div>
  );
}

function TextField(props: { label: string; value: string; onChange: (v: string) => void; placeholder: string; area?: boolean; max: number }) {
  const cls = "mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm focus:outline-hidden focus:border-ink";
  return (
    <label className="block">
      <span className="text-sm font-bold">{props.label}</span>
      {props.area ? (
        <textarea value={props.value} onChange={(e) => props.onChange(e.target.value)} placeholder={props.placeholder} maxLength={props.max} rows={2} className={cls} />
      ) : (
        <input value={props.value} onChange={(e) => props.onChange(e.target.value)} placeholder={props.placeholder} maxLength={props.max} className={cls} />
      )}
    </label>
  );
}

function ChipField(props: {
  label: string;
  options: readonly string[];
  picked: string[];
  onToggle: (v: string) => void;
  text: string;
  onText: (v: string) => void;
  placeholder: string;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-bold">{props.label}</legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {props.options.map((o) => {
          const on = props.picked.includes(o);
          return (
            <button
              type="button"
              key={o}
              aria-pressed={on}
              onClick={() => props.onToggle(o)}
              className={`rounded-full border px-3 py-1.5 text-sm ${on ? "bg-ink text-white border-ink" : "border-line bg-white text-ink"}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      <input
        value={props.text}
        onChange={(e) => props.onText(e.target.value)}
        placeholder={props.placeholder}
        maxLength={100}
        aria-label={`${props.label} 직접 입력`}
        className="mt-2 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm focus:outline-hidden focus:border-ink"
      />
    </fieldset>
  );
}

function PickCard({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      className={`relative min-w-0 text-left rounded-2xl bg-card p-4 transition ${on ? "border-2 border-ink" : "border-2 border-line hover:border-ink/40"}`}
    >
      {on && (
        <span className="absolute top-3 right-3 grid place-items-center w-6 h-6 rounded-full bg-accent text-on-accent text-sm font-bold border border-ink" aria-hidden>
          ✓
        </span>
      )}
      {children}
    </button>
  );
}
