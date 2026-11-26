// 신규 브랜드 상담(/new-brand): 로고·패키지가 아직 없는 고객용.
// AI를 부르지 않는다. 미리 정한 팔레트·형태 목록을 입력한 분위기·선호 컬러에 맞춰 점수로 고른다.

export const MOODS = ["신뢰", "친근", "프리미엄", "건강·자연", "전통", "젊음", "전문성"] as const;
export const COLORS = ["초록", "파랑", "빨강", "주황", "노랑", "보라", "분홍", "갈색", "검정·무채색"] as const;
export type Mood = (typeof MOODS)[number];
export type ColorTag = (typeof COLORS)[number];

/** 자유 입력에서 태그를 찾을 때 쓰는 낱말. 부분 일치로 찾는다. */
const MOOD_WORDS: Record<Mood, string[]> = {
  신뢰: ["신뢰", "믿음", "정직", "안정", "든든", "튼튼"],
  친근: ["친근", "따뜻", "따스", "편안", "귀여", "다정", "포근", "정겨", "소박"],
  프리미엄: ["프리미엄", "고급", "럭셔리", "세련", "우아", "품격", "선물"],
  "건강·자연": ["건강", "자연", "유기농", "친환경", "신선", "내추럴", "농장", "산지", "깨끗", "웰빙"],
  전통: ["전통", "한국적", "한국", "정통", "옛", "클래식", "오래", "역사", "장인", "명가"],
  젊음: ["젊", "활기", "발랄", "트렌디", "힙", "생기", "경쾌", "통통", "재미", "mz", "MZ", "밝은"],
  전문성: ["전문", "기술", "정밀", "과학", "의료", "연구", "똑똑", "깔끔", "정확"],
};

const COLOR_WORDS: Record<ColorTag, string[]> = {
  초록: ["초록", "녹색", "그린", "연두", "올리브", "민트", "풀색"],
  파랑: ["파랑", "파란", "블루", "남색", "네이비", "하늘", "푸른", "청색"],
  빨강: ["빨강", "빨간", "레드", "붉", "와인", "버건디"],
  주황: ["주황", "오렌지", "귤", "살구"],
  노랑: ["노랑", "노란", "옐로", "금색", "골드", "황금", "겨자"],
  보라: ["보라", "퍼플", "라벤더", "자주"],
  분홍: ["분홍", "핑크", "코랄", "복숭아"],
  갈색: ["갈색", "브라운", "베이지", "나무", "흙", "커피", "크라프트"],
  "검정·무채색": ["검정", "검은", "블랙", "회색", "그레이", "무채색", "흰", "화이트", "모노", "흑백"],
};

export type Palette = { id: string; name: string; colors: string[]; moods: Mood[]; tones: ColorTag[] };

// 시안 색 조합. 순서가 곧 동점일 때의 우선순위다.
export const PALETTES: Palette[] = [
  { id: "forest", name: "숲속 초록", colors: ["#2F6B3F", "#8DB580", "#F1EBDD", "#4A3B2A"], moods: ["건강·자연", "신뢰"], tones: ["초록", "갈색"] },
  { id: "navy-trust", name: "깊은 남색", colors: ["#1F3A5F", "#4F7CAC", "#E8EEF5", "#C9A54C"], moods: ["신뢰", "전문성", "프리미엄"], tones: ["파랑", "노랑"] },
  { id: "warm-sun", name: "햇살 오렌지", colors: ["#F28C28", "#FFD166", "#FFF6E5", "#5A3E2B"], moods: ["친근", "젊음"], tones: ["주황", "노랑", "갈색"] },
  { id: "black-gold", name: "블랙 앤 골드", colors: ["#1B1B1B", "#B8975A", "#F4EFE6", "#6B6B6B"], moods: ["프리미엄", "전통"], tones: ["검정·무채색", "노랑"] },
  { id: "hanji", name: "한지와 먹", colors: ["#2B2B2B", "#A33B2C", "#EFE6D2", "#8C7B5E"], moods: ["전통", "프리미엄"], tones: ["검정·무채색", "빨강", "갈색"] },
  { id: "fresh-mint", name: "산뜻 민트", colors: ["#3BB59A", "#BDEBDD", "#FFFFFF", "#24435A"], moods: ["건강·자연", "젊음", "전문성"], tones: ["초록", "파랑"] },
  { id: "clinic-blue", name: "맑은 블루", colors: ["#1E6FD9", "#8EC5FF", "#F5F8FC", "#2E3440"], moods: ["전문성", "신뢰"], tones: ["파랑", "검정·무채색"] },
  { id: "berry-pop", name: "베리 팝", colors: ["#E0457B", "#FFB3C7", "#FFF0F4", "#3D2B56"], moods: ["젊음", "친근"], tones: ["분홍", "보라"] },
  { id: "lavender", name: "라벤더 안개", colors: ["#7A5BA6", "#C8B6E2", "#F6F2FA", "#3F3550"], moods: ["프리미엄", "친근"], tones: ["보라", "분홍"] },
  { id: "apple-red", name: "사과 레드", colors: ["#C8102E", "#F6B042", "#FFF8EE", "#2F2F2F"], moods: ["젊음", "친근", "전통"], tones: ["빨강", "노랑"] },
  { id: "earth-kraft", name: "흙과 크라프트", colors: ["#8B5E3C", "#D9B38C", "#F3EADF", "#4C6B3C"], moods: ["건강·자연", "친근", "전통"], tones: ["갈색", "초록"] },
  { id: "mono-modern", name: "모던 모노", colors: ["#171717", "#8A8A85", "#F5F5F0", "#FFFFFF"], moods: ["전문성", "프리미엄"], tones: ["검정·무채색"] },
  { id: "citrus", name: "레몬 라임", colors: ["#F7D046", "#9BC53D", "#FFFBEA", "#2D4A22"], moods: ["젊음", "건강·자연"], tones: ["노랑", "초록"] },
  { id: "wine-cream", name: "와인과 크림", colors: ["#6D1F2F", "#C98A6B", "#F7EFE5", "#2A1A1F"], moods: ["프리미엄", "전통"], tones: ["빨강", "갈색"] },
  { id: "peach-soft", name: "복숭아 크림", colors: ["#F4A68C", "#FBD9C9", "#FFF7F2", "#7A4E3A"], moods: ["친근", "건강·자연"], tones: ["분홍", "주황"] },
];

export type ShapeId = "round" | "angular" | "hand" | "line" | "emblem" | "geo" | "organic";
export type Shape = { id: ShapeId; name: string; desc: string; moods: Mood[] };

export const SHAPES: Shape[] = [
  { id: "round", name: "둥근·부드러운", desc: "모서리를 둥글린 글자와 원형 심볼로 편안하고 다가가기 쉬운 느낌", moods: ["친근", "젊음", "건강·자연"] },
  { id: "angular", name: "각진·단단한", desc: "곧은 직선과 굵은 획으로 믿음직하고 힘 있는 느낌", moods: ["신뢰", "전문성"] },
  { id: "hand", name: "손글씨·따뜻한", desc: "붓·손으로 쓴 듯한 글씨로 정성과 사람 냄새가 나는 느낌", moods: ["친근", "전통", "건강·자연"] },
  { id: "line", name: "얇은 선·미니멀", desc: "가는 선과 넓은 여백으로 정돈되고 세련된 느낌", moods: ["프리미엄", "전문성"] },
  { id: "emblem", name: "클래식·엠블럼", desc: "테두리 안에 이름을 담은 인장·배지 형태로 오래된 명가 같은 느낌", moods: ["전통", "프리미엄", "신뢰"] },
  { id: "geo", name: "기하학·모던", desc: "원·삼각·사각을 조합한 도형으로 또렷하고 현대적인 느낌", moods: ["젊음", "전문성"] },
  { id: "organic", name: "자연·유기적", desc: "잎·물결처럼 흐르는 곡선으로 신선하고 자연스러운 느낌", moods: ["건강·자연", "친근"] },
];

const DEFAULT_PALETTES = ["forest", "navy-trust", "warm-sun"];
const DEFAULT_SHAPES: ShapeId[] = ["round", "angular", "hand"];

export type NewBrandAnswers = {
  name: string;
  moods: string[]; // 고른 칩
  moodText: string; // 자유 입력
  values: string; // 방향성과 가치
  colors: string[];
  colorText: string;
  audience: string;
  story: string;
};

export const EMPTY_ANSWERS: NewBrandAnswers = { name: "", moods: [], moodText: "", values: "", colors: [], colorText: "", audience: "", story: "" };

/** 입력 화면의 '예시로 채우기'. 분위기·컬러는 칩과 겹치지 않게 직접 입력 칸에만 넣는다. */
export const EXAMPLE_ANSWERS: NewBrandAnswers = {
  name: "햇살농원",
  moods: [],
  moodText: "자연스럽고 따뜻한",
  values: "직접 키운 사과로 만든 정직한 사과즙",
  colors: [],
  colorText: "초록, 베이지",
  audience: "건강을 챙기는 30~40대 가족",
  story: "3대째 이어온 과수원이에요",
};

/** 상담 요청에 담겨 디자이너에게 전달되는 요약. */
export type NewBrandBrief = {
  answers: NewBrandAnswers;
  palette: { id: string; name: string; colors: string[] };
  shape: { id: string; name: string; desc: string };
  note: string; // 원하는 디자인을 짧게
  direction: string; // 규칙 기반 한 줄 방향
};

function findTags<T extends string>(text: string, words: Record<T, string[]>): T[] {
  const t = text.toLowerCase();
  if (!t.trim()) return [];
  return (Object.keys(words) as T[]).filter((k) => words[k].some((w) => t.includes(w.toLowerCase())));
}

/** 칩 + 자유 입력에서 찾은 분위기. 칩이 먼저, 중복 없이. */
export function moodTags(a: NewBrandAnswers): Mood[] {
  const chips = a.moods.filter((m): m is Mood => (MOODS as readonly string[]).includes(m));
  return [...new Set([...chips, ...findTags(a.moodText, MOOD_WORDS)])];
}

export function colorTags(a: NewBrandAnswers): ColorTag[] {
  const chips = a.colors.filter((c): c is ColorTag => (COLORS as readonly string[]).includes(c));
  return [...new Set([...chips, ...findTags(a.colorText, COLOR_WORDS)])];
}

/** 분위기 칸 밖(방향성·고객층·이야기)에서 찾은 분위기. 점수는 약하게만 준다. */
function hintMoods(a: NewBrandAnswers): Mood[] {
  return findTags(`${a.values} ${a.audience} ${a.story}`, MOOD_WORDS);
}

function top3<T extends { id: string }>(items: T[], score: (x: T) => number, defaults: string[]): T[] {
  const scored = items.map((x, i) => ({ x, i, s: score(x) }));
  if (scored.every((r) => r.s === 0)) return defaults.map((id) => items.find((x) => x.id === id)!).filter(Boolean);
  return scored
    .sort((p, q) => q.s - p.s || p.i - q.i)
    .slice(0, 3)
    .map((r) => r.x);
}

export function pickPalettes(a: NewBrandAnswers): Palette[] {
  const moods = moodTags(a);
  const tones = colorTags(a);
  const hints = hintMoods(a);
  return top3(
    PALETTES,
    (p) =>
      3 * p.tones.filter((t) => tones.includes(t)).length +
      2 * p.moods.filter((m) => moods.includes(m)).length +
      p.moods.filter((m) => hints.includes(m)).length,
    DEFAULT_PALETTES,
  );
}

export function pickShapes(a: NewBrandAnswers): Shape[] {
  const moods = moodTags(a);
  const hints = hintMoods(a);
  return top3(
    SHAPES,
    (s) => 2 * s.moods.filter((m) => moods.includes(m)).length + s.moods.filter((m) => hints.includes(m)).length,
    DEFAULT_SHAPES,
  );
}

const MOOD_ADJ: Record<Mood, string> = {
  신뢰: "믿음직한",
  친근: "친근한",
  프리미엄: "고급스러운",
  "건강·자연": "건강하고 자연스러운",
  전통: "전통 있는",
  젊음: "젊고 활기찬",
  전문성: "전문적인",
};

/** 두 분위기를 이을 때 앞쪽에 쓰는 꼴 (예: 전통 있고 고급스러운) */
const MOOD_LINK: Record<Mood, string> = {
  신뢰: "믿음직하고",
  친근: "친근하고",
  프리미엄: "고급스럽고",
  "건강·자연": "건강하고 자연스러우며",
  전통: "전통 있고",
  젊음: "젊고 활기차며",
  전문성: "전문적이고",
};

/** 마지막 글자에 받침이 있으면 true. 한글이 아니면 false(는/를 쪽). */
function hasBatchim(word: string) {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return /[0-9]$/.test(ch) ? "013678".includes(ch) : false;
  return code % 28 !== 0;
}

/** 규칙 기반 한 줄 방향 문장. */
export function directionSentence(a: NewBrandAnswers, palette: Pick<Palette, "name"> & { id: string }, shape: Pick<Shape, "name" | "moods">): string {
  const name = a.name.trim();
  const subject = name ? `'${name}'${hasBatchim(name) ? "은" : "는"}` : "새 브랜드는";
  const moods = moodTags(a).slice(0, 2);
  let mood: string;
  if (moods.length === 2) mood = `${MOOD_LINK[moods[0]]} ${MOOD_ADJ[moods[1]]}`;
  else if (moods.length) mood = MOOD_ADJ[moods[0]];
  else if (a.moodText.trim()) mood = `'${a.moodText.trim().slice(0, 20)}'`;
  else {
    const p = PALETTES.find((x) => x.id === palette.id);
    mood = MOOD_ADJ[p?.moods[0] ?? shape.moods[0] ?? "친근"];
  }
  return `${subject} ${shape.name} 형태에 '${palette.name}' 색으로 ${mood} 인상을 주는 방향을 추천해요.`;
}

/** 서버에서 받은 brief를 길이 제한해 정리한다. 형식이 틀리면 null. */
export function sanitizeBrief(raw: unknown): NewBrandBrief | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const a = (b.answers ?? {}) as Record<string, unknown>;
  const p = (b.palette ?? {}) as Record<string, unknown>;
  const s = (b.shape ?? {}) as Record<string, unknown>;
  const str = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const list = (v: unknown, n: number) => (Array.isArray(v) ? v.slice(0, n).map((x) => str(x, 20)) : []);
  const hex = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#cccccc");
  if (!p.name || !s.name) return null;
  return {
    answers: {
      name: str(a.name, 40),
      moods: list(a.moods, 10),
      moodText: str(a.moodText, 100),
      values: str(a.values, 300),
      colors: list(a.colors, 12),
      colorText: str(a.colorText, 100),
      audience: str(a.audience, 200),
      story: str(a.story, 500),
    },
    palette: { id: str(p.id, 30), name: str(p.name, 30), colors: Array.isArray(p.colors) ? p.colors.slice(0, 5).map(hex) : [] },
    shape: { id: str(s.id, 30), name: str(s.name, 30), desc: str(s.desc, 120) },
    note: str(b.note, 500),
    direction: str(b.direction, 300),
  };
}
