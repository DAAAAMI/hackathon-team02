import type { ConsultRequest, Diagnosis, DiagnoseInput, Kind } from "./schema";

// [샘플 데이터] 가상 브랜드 "햇살농원". 실제 기업·고객 데이터가 아니다.
// box 좌표는 public/samples/*.svg 의 실제 요소 위치에 맞춰 손으로 잡았다.

export const SAMPLE_IMAGE: Record<Kind, string> = {
  logo: "/samples/logo.svg",
  package: "/samples/package.svg",
};

export const SAMPLE_INPUT: Record<Kind, DiagnoseInput> = {
  logo: { kind: "logo", industry: "농식품", channels: ["온라인몰", "전통시장·직판"], impressions: ["신뢰", "건강·자연"] },
  package: { kind: "package", industry: "농식품", channels: ["마트·편의점", "온라인몰"], impressions: ["건강·자연", "프리미엄"] },
};

export const SAMPLE_RESULT: Record<Kind, Diagnosis> = {
  package: {
    kind: "package",
    source: "sample",
    overall: { score: 47, grade: "개선 필요", summary: "가장 중요한 '사과즙' 글자가 배경에 묻혀서, 진열대에서 무슨 제품인지 바로 알기 어려워요." },
    criteria: [
      { id: "readability", label: "가독성", score: 32, verdict: "제품명이 가늘고 연해서 1m만 떨어져도 안 읽혀요" },
      { id: "contrast", label: "색 대비", score: 38, verdict: "연분홍 글자와 주황 배경의 밝기가 거의 같아요" },
      { id: "hierarchy", label: "정보 위계", score: 41, verdict: "브랜드명 → 배지 → 제품명 순으로 보여 순서가 거꾸로예요" },
      { id: "consistency", label: "일관성", score: 52, verdict: "배지 색 5가지, 서체 4가지가 섞여 산만해요" },
      { id: "fit", label: "업종·채널 적합성", score: 72, verdict: "사과 색감은 건강·자연 인상과 잘 맞아요" },
    ],
    issues: [
      { n: 1, criterion: "readability", severity: "high", box: { x: 0.25, y: 0.365, w: 0.5, h: 0.13 }, title: "제품명 '사과즙'이 안 읽혀요", why: "아주 가는 서체(굵기 200)에 연분홍색이라, 복잡한 배경 무늬 위에서 글자가 녹아 보여요.", fix: "제품명을 지금보다 2배 이상 굵게 하고, 흰색 단색 띠나 진한 바탕 위에 올리세요." },
      { n: 2, criterion: "hierarchy", severity: "high", box: { x: 0.1, y: 0.06, w: 0.8, h: 0.15 }, title: "브랜드명이 제품명보다 커요", why: "손님은 '무엇을 파는지'를 먼저 찾는데, 가장 큰 글자가 브랜드명이라 제품을 알아보기 늦어요.", fix: "브랜드명은 지금의 절반 크기로 줄여 위쪽에 두고, 가장 큰 글자를 '사과즙'에 주세요." },
      { n: 3, criterion: "consistency", severity: "medium", box: { x: 0.06, y: 0.57, w: 0.88, h: 0.18 }, title: "배지 5개가 색도 모양도 제각각이에요", why: "초록·파랑·주황·보라·노랑에 원·사각형·마름모가 섞여 시선이 흩어지고 저렴해 보여요.", fix: "꼭 필요한 배지 2~3개(국내산·무첨가)만 남기고, 같은 모양·한 가지 색으로 맞추세요." },
      { n: 4, criterion: "hierarchy", severity: "medium", box: { x: 0.8, y: 0.94, w: 0.17, h: 0.035 }, title: "용량·구성이 너무 작아요", why: "'110ml × 15포'는 구매 결정에 중요한 정보인데 손톱보다 작아 찾기 어려워요.", fix: "용량·구성을 제품명 아래에 지금의 2배 크기로 옮기세요." },
      { n: 5, criterion: "consistency", severity: "low", box: { x: 0.13, y: 0.805, w: 0.74, h: 0.065 }, title: "필기체 문구가 톤을 흐려요", why: "'~♥'가 들어간 필기체 문구가 프리미엄 인상과 어긋나요.", fix: "문구를 빼거나, 제품명과 같은 계열의 서체로 짧게 바꾸세요." },
    ],
    strength: "빨강·주황 사과 색감이 한눈에 '사과 제품'이라는 걸 알려 줘요. 이 색은 살리세요.",
    top3: [1, 2, 3],
    consultQuestions: [
      "진열대에서 손님이 가장 먼저 봐야 하는 글자는 '햇살농원'인가요, '사과즙'인가요?",
      "마트와 온라인몰 중 어디 매출이 더 크신가요? 썸네일 크기에 맞춘 버전이 필요할 수 있어요.",
      "'국내산·무첨가·HACCP' 중 손님이 가장 궁금해하는 것은 무엇이었나요?",
    ],
  },
  logo: {
    kind: "logo",
    source: "sample",
    overall: { score: 51, grade: "개선 필요", summary: "햇살과 사과 그림이 너무 섬세해서, 명함이나 스마트폰 아이콘 크기로 줄이면 형태가 뭉개져요." },
    criteria: [
      { id: "small_size", label: "축소 가독성", score: 35, verdict: "32px로 줄이면 '햇살농원' 글자가 거의 안 읽혀요" },
      { id: "contrast", label: "대비·흑백 대응", score: 40, verdict: "연노랑 햇살은 흰 배경에서 거의 사라져요" },
      { id: "simplicity", label: "형태 단순성", score: 45, verdict: "햇살 24개 + 사과 + 잎 + 물방울로 요소가 많아요" },
      { id: "consistency", label: "일관성", score: 55, verdict: "색 6가지, 서체 3가지가 함께 쓰였어요" },
      { id: "fit", label: "업종·인상 적합성", score: 80, verdict: "사과와 햇살은 농원의 자연스러운 인상과 잘 맞아요" },
    ],
    issues: [
      { n: 1, criterion: "small_size", severity: "high", box: { x: 0.455, y: 0.37, w: 0.46, h: 0.18 }, title: "로고 글자가 가늘고 연해요", why: "얇은 기울임 명조체에 연주황색이라, 작게 쓰거나 멀리서 보면 글자가 흐려져요.", fix: "기울임을 없애고 굵기를 두 단계 올린 뒤, 진한 갈색이나 짙은 빨강으로 바꾸세요." },
      { n: 2, criterion: "contrast", severity: "high", box: { x: 0.04, y: 0.17, w: 0.42, h: 0.65 }, title: "햇살이 흰 배경에서 안 보여요", why: "연노랑 선은 흰 바탕과 밝기 차이가 거의 없어 인쇄하면 사라지고, 흑백 인쇄에서는 아예 없어져요.", fix: "햇살 선을 8~12개로 줄이고 굵게 하거나, 진한 주황 원 하나로 단순하게 표현하세요." },
      { n: 3, criterion: "simplicity", severity: "medium", box: { x: 0.17, y: 0.33, w: 0.16, h: 0.32 }, title: "사과 그림이 너무 섬세해요", why: "그라데이션·반짝임·물방울까지 있어서 도장, 자수, 스티커로 만들기 어려워요.", fix: "단색 사과 실루엣 + 잎 하나로 줄이세요. 줄였을 때도 사과인 걸 알아볼 수 있어요." },
      { n: 4, criterion: "consistency", severity: "low", box: { x: 0.46, y: 0.57, w: 0.5, h: 0.12 }, title: "보조 문구의 색·서체가 제각각이에요", why: "보라 필기체와 초록 고딕이 더해져 로고 하나에 색 6가지, 서체 3가지가 쓰였어요.", fix: "보조 문구는 로고에서 빼고, 꼭 필요하면 로고 글자와 같은 색·서체로 작게 넣으세요." },
    ],
    strength: "사과와 햇살이라는 소재가 '햇살 받고 자란 농원'이라는 이름을 바로 떠올리게 해요.",
    top3: [1, 2, 3],
    consultQuestions: [
      "로고를 가장 많이 쓰는 곳은 어디인가요? (택배 박스, 스티커, 간판, 스마트스토어 등)",
      "'신뢰'와 '건강·자연' 중 손님이 먼저 느꼈으면 하는 인상은 무엇인가요?",
      "지금 로고에서 꼭 지키고 싶은 요소(사과, 햇살, 색)가 있나요?",
    ],
  },
};

// [샘플 데이터] 가상 브랜드 "경남햅쌀" 로고 (public/samples/gyeongnam-logo.jpg, 1400×560).
// box는 이미지 픽셀을 재서 잡았다 (엠블럼 x100~399·y130~429, 상단 문구 y141~173, 워드마크 x474~1171·y186~361,
// 영문 x470~1268·y375~395, 필기체 x470~927·y423~459, 낙관 x1200~1299·y90~189).
export const GYEONGNAM_LOGO_INPUT: DiagnoseInput = {
  kind: "logo",
  industry: "농식품",
  channels: ["온라인몰", "마트·편의점"],
  impressions: ["건강·자연", "전통", "프리미엄"],
};

export const GYEONGNAM_LOGO_RESULT: Diagnosis = {
  kind: "logo",
  source: "sample",
  overall: { score: 48, grade: "개선 필요", summary: "엠블럼·낙관·문구 4줄까지 담을 게 너무 많아서, 작게 쓰면 '경남햅쌀' 글자 말고는 거의 다 뭉개지거나 사라져요." },
  criteria: [
    { id: "small_size", label: "축소 가독성", score: 38, verdict: "작게 줄이면 연한 보조 문구 3줄이 사라지고 엠블럼 그림이 뭉개져요" },
    { id: "contrast", label: "대비·흑백 대응", score: 45, verdict: "연한 글자는 흰 배경에서 흐리고, 워드마크의 그라데이션·그림자는 흑백 인쇄에서 탁해져요" },
    { id: "simplicity", label: "형태 단순성", score: 35, verdict: "엠블럼 안에 산·해·강·들판·벼 이삭, 여기에 낙관과 문구 4줄까지 요소가 많아요" },
    { id: "consistency", label: "일관성", score: 40, verdict: "서체 5종, 색은 초록 여러 단계에 노랑·주황·파랑·빨강까지 섞였어요" },
    { id: "fit", label: "업종·인상 적합성", score: 82, verdict: "초록·벼 이삭·들판 그림이 쌀·농산물과 잘 맞아요" },
  ],
  issues: [
    { n: 1, criterion: "small_size", severity: "high", box: { x: 0.326, y: 0.655, w: 0.588, h: 0.17 }, title: "아래 보조 문구 2줄이 너무 연해요", why: "연한 초록 영문과 연한 주황 필기체(손글씨 느낌 서체)가 작고 흐려서, 스티커나 스마트폰 화면 크기로 줄이면 거의 보이지 않아요.", fix: "로고 본체에서는 두 줄을 빼고, 꼭 필요하면 한 줄만 남겨 워드마크와 같은 진한 초록으로 넣으세요." },
    { n: 2, criterion: "simplicity", severity: "high", box: { x: 0.062, y: 0.213, w: 0.228, h: 0.575 }, title: "엠블럼 안 그림이 너무 많아요", why: "작은 원 안에 산 두 개·해·강·들판·벼 이삭이 모두 들어 있어, 포장 스티커나 SNS 프로필처럼 작게 쓰면 무슨 그림인지 알아보기 어려워요.", fix: "벼 이삭 + 들판처럼 2가지만 남기고, 선과 색 수를 줄인 단순한 엠블럼(상징 그림)으로 정리하세요." },
    { n: 3, criterion: "contrast", severity: "medium", box: { x: 0.3, y: 0.325, w: 0.545, h: 0.335 }, title: "워드마크 효과가 인쇄에서 탁해져요", why: "'경남햅쌀' 글자에 그라데이션(색이 점점 변하는 효과)·흰 테두리·그림자가 겹쳐 있어, 흑백·한 가지 색 인쇄나 작은 크기에서 글자 가장자리가 지저분해질 수 있어요.", fix: "그라데이션·그림자를 빼고 진한 초록 단색으로 바꾸세요. 굵은 글자라 효과 없이도 충분히 눈에 띄어요." },
    { n: 4, criterion: "consistency", severity: "medium", box: { x: 0.85, y: 0.15, w: 0.085, h: 0.2 }, title: "낙관까지 더해져 서체·색이 많아요", why: "굵은 고딕 워드마크, 명조풍 상단 문구, 영문 대문자, 영문 필기체, 한자 낙관(도장)까지 서체가 5종이고, 빨간 낙관이 초록 중심의 색 톤에서 따로 놀아요.", fix: "서체는 2종(한글 1 + 영문 1)으로 줄이세요. 낙관을 유지한다면 크기를 줄이고 로고 밖(포장 한쪽 등)으로 옮기는 것도 방법이에요." },
    { n: 5, criterion: "small_size", severity: "low", box: { x: 0.33, y: 0.222, w: 0.412, h: 0.09 }, title: "윗줄 문구도 연하고 작아요", why: "'청정 경남 들녘에서 정성껏 키운'이 연한 회갈색의 가는 명조풍 글자라, 흰 배경과 대비(밝기 차이)가 낮아 작게 쓰면 읽히지 않아요.", fix: "이 문구는 로고가 아닌 포장·상세페이지 문구로 옮기고, 로고에는 '경남햅쌀'과 엠블럼만 남기세요." },
  ],
  strength: "초록색과 벼 이삭·들판 그림이 쌀·농산물이라는 걸 바로 알려 주고, '경남햅쌀' 글자 자체는 굵고 커서 큰 크기에서는 잘 읽혀요.",
  top3: [1, 2, 3],
  consultQuestions: [
    "엠블럼만 따로 쓸 일이 있나요? (포장 스티커, SNS 프로필 사진 등)",
    "빨간 낙관(慶南新米)은 꼭 유지하고 싶으신가요, 빼도 괜찮을까요?",
    "'프리미엄'과 '친근함' 중 손님이 먼저 느꼈으면 하는 인상은 무엇인가요?",
  ],
};

/** [샘플로 체험하기]에서 고를 수 있는 가상 브랜드 샘플. 첫 항목이 기본값. */
export type SampleItem = { id: string; brand: string; label: string; image: string; input: DiagnoseInput; result: Diagnosis };

export const SAMPLES: SampleItem[] = [
  { id: "haetsal-package", brand: "햇살농원", label: "햇살농원 사과즙 · 패키지", image: SAMPLE_IMAGE.package, input: SAMPLE_INPUT.package, result: SAMPLE_RESULT.package },
  { id: "haetsal-logo", brand: "햇살농원", label: "햇살농원 · 로고", image: SAMPLE_IMAGE.logo, input: SAMPLE_INPUT.logo, result: SAMPLE_RESULT.logo },
  { id: "gyeongnam-logo", brand: "경남햅쌀", label: "경남햅쌀 · 로고", image: "/samples/gyeongnam-logo.jpg", input: GYEONGNAM_LOGO_INPUT, result: GYEONGNAM_LOGO_RESULT },
];

export const SAMPLE_REQUESTS: ConsultRequest[] = [
  {
    id: "S-1001",
    createdAt: "2026-11-26T09:12:00.000Z",
    status: "new",
    company: "햇살농원 (가상)",
    contactName: "김햇살",
    contact: "010-0000-0001",
    wish: "패키지 리뉴얼",
    memo: "마트 입점을 앞두고 사과즙 박스를 바꾸고 싶어요.",
    input: SAMPLE_INPUT.package,
    diagnosis: SAMPLE_RESULT.package,
    thumbnail: SAMPLE_IMAGE.package,
    sample: true,
  },
  {
    id: "S-1002",
    createdAt: "2026-11-26T07:40:00.000Z",
    status: "reviewing",
    company: "햇살농원 (가상)",
    contactName: "김햇살",
    contact: "sample@example.com",
    wish: "로고 리뉴얼",
    memo: "스마트스토어 프로필에 로고가 잘 안 보여요.",
    input: SAMPLE_INPUT.logo,
    diagnosis: SAMPLE_RESULT.logo,
    thumbnail: SAMPLE_IMAGE.logo,
    sample: true,
  },
  {
    id: "S-1003",
    createdAt: "2026-11-25T14:05:00.000Z",
    status: "contacted",
    company: "달빛정밀 (가상)",
    contactName: "박달빛",
    contact: "010-0000-0003",
    wish: "둘 다",
    memo: "수출 상담용 카탈로그와 로고를 함께 정리하고 싶습니다.",
    input: { kind: "logo", industry: "제조·기술", channels: ["B2B·납품"], impressions: ["신뢰", "전문성"] },
    diagnosis: { ...SAMPLE_RESULT.logo, overall: { score: 58, grade: "개선 필요", summary: "회사 이름 글자가 가늘어 작은 명함에서 잘 안 읽혀요." } },
    thumbnail: SAMPLE_IMAGE.logo,
    sample: true,
  },
];
