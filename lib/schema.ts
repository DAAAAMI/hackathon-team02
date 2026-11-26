import { z } from "zod";
import type { NewBrandBrief } from "./newBrand";

// PRD §7-3 — 모든 화면·API·샘플이 이 형식을 기준으로 동작한다.

export type Kind = "logo" | "package";

export const CRITERIA: Record<Kind, { id: string; label: string; desc: string }[]> = {
  logo: [
    { id: "small_size", label: "축소 가독성", desc: "16~32px, 명함·간판 크기로 줄였을 때도 읽히고 알아볼 수 있는가" },
    { id: "contrast", label: "대비·흑백 대응", desc: "흰 배경·어두운 배경·흑백 인쇄에서도 형태가 살아있는가" },
    { id: "simplicity", label: "형태 단순성", desc: "요소가 너무 많거나 복잡하지 않아 한눈에 기억되는가" },
    { id: "consistency", label: "일관성", desc: "색과 서체 수가 절제되고 톤이 통일되었는가" },
    { id: "fit", label: "업종·인상 적합성", desc: "업종과 원하는 인상에 어울리는가" },
  ],
  package: [
    { id: "readability", label: "가독성", desc: "진열 거리(1~2m)에서 제품명이 바로 읽히는가" },
    { id: "contrast", label: "색 대비", desc: "글자와 배경의 명도 대비가 충분한가" },
    { id: "hierarchy", label: "정보 위계", desc: "브랜드명·제품명·핵심 특징·용량이 중요한 순서대로 보이는가" },
    { id: "consistency", label: "일관성", desc: "색·서체·그래픽 톤이 통일되었는가" },
    { id: "fit", label: "업종·채널 적합성", desc: "판매 채널에서 눈에 띄고 업종·원하는 인상에 어울리는가" },
  ],
};

export const CRITERION_IDS = [
  "small_size",
  "contrast",
  "simplicity",
  "consistency",
  "fit",
  "readability",
  "hierarchy",
] as const;

export const BoxSchema = z.object({
  x: z.number().describe("문제 영역 왼쪽 위 x, 이미지 너비 대비 0~1"),
  y: z.number().describe("문제 영역 왼쪽 위 y, 이미지 높이 대비 0~1"),
  w: z.number().describe("문제 영역 너비, 이미지 너비 대비 0~1"),
  h: z.number().describe("문제 영역 높이, 이미지 높이 대비 0~1"),
});

export const IssueSchema = z.object({
  n: z.number().int().describe("문제 번호, 1부터"),
  criterion: z.enum(CRITERION_IDS),
  severity: z.enum(["high", "medium", "low"]),
  box: BoxSchema,
  title: z.string().describe("문제 한 줄, 20자 안팎"),
  why: z.string().describe("왜 문제인지 한두 문장"),
  fix: z.string().describe("어떻게 고치면 되는지 구체적인 한두 문장"),
});

// AI가 채우는 부분 (source/kind/점수 평균은 서버가 붙인다)
export const AiDiagnosisSchema = z.object({
  overall: z.object({
    grade: z.enum(["좋음", "보통", "개선 필요"]),
    summary: z.string().describe("가장 중요한 문제를 대표에게 말하듯 한 문장"),
  }),
  criteria: z.array(
    z.object({
      id: z.enum(CRITERION_IDS),
      score: z.number().int().describe("0~100"),
      verdict: z.string().describe("한 줄 판정"),
    }),
  ),
  issues: z.array(IssueSchema),
  strength: z.string().describe("잘된 점 한 가지"),
  top3: z.array(z.number().int()).describe("가장 먼저 고칠 문제 번호 3개, 우선순위 순"),
  consultQuestions: z.array(z.string()).describe("디자이너가 첫 상담에서 대표에게 물어볼 질문 3개"),
});

export type AiDiagnosis = z.infer<typeof AiDiagnosisSchema>;
export type Issue = z.infer<typeof IssueSchema>;

export type Diagnosis = {
  kind: Kind;
  overall: { score: number; grade: string; summary: string };
  criteria: { id: string; label: string; score: number; verdict: string }[];
  issues: Issue[];
  strength: string;
  top3: number[];
  consultQuestions: string[];
  source: "ai" | "sample";
};

export type DiagnoseInput = {
  kind: Kind;
  industry: string;
  channels: string[];
  impressions: string[];
};

export const INDUSTRIES = ["제조·기술", "농식품", "뷰티·생활", "의료", "기타"];
export const CHANNELS = ["온라인몰", "마트·편의점", "전통시장·직판", "B2B·납품"];
export const IMPRESSIONS = ["신뢰", "친근", "프리미엄", "건강·자연", "전통", "젊음", "전문성"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 박스 보정값 (PRD §7-4 "넉넉한 영역"): 사방 여유와 최소 크기, 모두 이미지 대비 비율. */
const BOX_PAD = 0.01;
const BOX_MIN = 0.05;

/** 한 축의 [시작, 끝]을 이미지 안으로 넣고, 여유를 더하고, 최소 크기를 보장한다. 넘치면 자르지 않고 안으로 민다. */
function fitSpan(start: number, size: number): [number, number] {
  const s0 = Number.isFinite(start) ? start : 0;
  const len = Number.isFinite(size) ? size : 0;
  let a = clamp(Math.min(s0, s0 + len), 0, 1) - BOX_PAD;
  let b = clamp(Math.max(s0, s0 + len), 0, 1) + BOX_PAD;
  if (b - a < BOX_MIN) {
    const c = (a + b) / 2;
    a = c - BOX_MIN / 2;
    b = c + BOX_MIN / 2;
  }
  if (a < 0) [a, b] = [0, b - a];
  if (b > 1) [a, b] = [a - (b - 1), 1];
  a = clamp(a, 0, 1);
  const r = (v: number) => Math.round(v * 10000) / 10000;
  return [r(a), r(b - a)];
}

/** AI box를 화면에 그릴 수 있게 보정한다: 이미지 밖·음수·NaN 정리, 여유 추가, 최소 크기 보장. */
export function fitBox(box: { x: number; y: number; w: number; h: number }) {
  const [x, w] = fitSpan(box.x, box.w);
  const [y, h] = fitSpan(box.y, box.h);
  return { x, y, w, h };
}

/** AI 출력을 화면에서 쓰는 형태로 정리하고 값 범위를 보정한다. */
export function finalizeDiagnosis(kind: Kind, ai: AiDiagnosis): Diagnosis {
  const criteria = CRITERIA[kind].map((d) => {
    const hit = ai.criteria.find((c) => c.id === d.id);
    return {
      id: d.id,
      label: d.label,
      score: clamp(Math.round(hit?.score ?? 60), 0, 100),
      verdict: hit?.verdict ?? "판정 정보가 없어요",
    };
  });
  const kept = ai.issues.slice(0, 5);
  const renumber = new Map(kept.map((it, i) => [it.n, i + 1]));
  const issues = kept.map((it, i) => ({ ...it, n: i + 1, box: fitBox(it.box) }));
  let top3 = ai.top3.map((n) => renumber.get(n)).filter((n): n is number => !!n);
  top3 = [...new Set(top3)];
  for (const it of issues) if (top3.length < 3 && !top3.includes(it.n)) top3.push(it.n);
  const score = Math.round(criteria.reduce((s, c) => s + c.score, 0) / criteria.length);
  return {
    kind,
    overall: { score, grade: ai.overall.grade, summary: ai.overall.summary },
    criteria,
    issues,
    strength: ai.strength,
    top3: top3.slice(0, 3),
    consultQuestions: ai.consultQuestions.slice(0, 3),
    source: "ai",
  };
}

type ConsultBase = {
  id: string;
  createdAt: string; // ISO-8601
  status: "new" | "reviewing" | "contacted";
  company: string;
  contactName: string;
  contact: string;
  wish: string;
  memo: string;
  thumbnail: string; // data URL 또는 /samples 경로 (신규 브랜드는 빈 문자열)
  sample?: boolean;
};

/** 진단 결과로 보낸 상담 요청. kind가 없던 기존 요청도 이 종류다. */
export type DiagnosisRequest = ConsultBase & { kind?: "diagnosis"; input: DiagnoseInput; diagnosis: Diagnosis };
/** 로고·패키지가 아직 없는 고객의 신규 브랜드 상담 요청(/new-brand). */
export type NewBrandRequest = ConsultBase & { kind: "new-brand"; brief: NewBrandBrief };

export type ConsultRequest = DiagnosisRequest | NewBrandRequest;
