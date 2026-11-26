import type { NewBrandBrief } from "@/lib/newBrand";

/** 형태 키워드의 예시 도형. 색은 검정 하나로만 그려 형태만 보이게 한다. */
export function ShapePreview({ id, className = "" }: { id: string; className?: string }) {
  const ink = "#171717";
  const common = { viewBox: "0 0 120 72", className, role: "img" as const, "aria-hidden": true };
  switch (id) {
    case "round":
      return (
        <svg {...common}>
          <circle cx="30" cy="36" r="20" fill={ink} />
          <rect x="58" y="22" width="48" height="28" rx="14" fill="none" stroke={ink} strokeWidth="6" />
        </svg>
      );
    case "angular":
      return (
        <svg {...common}>
          <rect x="12" y="16" width="40" height="40" fill={ink} />
          <path d="M64 56 L84 16 L104 56 Z" fill="none" stroke={ink} strokeWidth="6" strokeLinejoin="miter" />
        </svg>
      );
    case "hand":
      return (
        <svg {...common}>
          <path d="M12 46 C 22 18, 34 18, 36 40 S 52 60, 60 34 S 78 14, 84 40 S 100 56, 108 30" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M20 58 C 44 62, 76 62, 100 56" fill="none" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "line":
      return (
        <svg {...common}>
          <circle cx="36" cy="36" r="20" fill="none" stroke={ink} strokeWidth="1.5" />
          <line x1="66" y1="28" x2="108" y2="28" stroke={ink} strokeWidth="1.5" />
          <line x1="66" y1="44" x2="96" y2="44" stroke={ink} strokeWidth="1.5" />
        </svg>
      );
    case "emblem":
      return (
        <svg {...common}>
          <circle cx="60" cy="36" r="30" fill="none" stroke={ink} strokeWidth="3" />
          <circle cx="60" cy="36" r="24" fill="none" stroke={ink} strokeWidth="1.2" />
          <path d="M60 20 L64 32 L76 32 L66 40 L70 52 L60 44 L50 52 L54 40 L44 32 L56 32 Z" fill={ink} />
        </svg>
      );
    case "geo":
      return (
        <svg {...common}>
          <circle cx="28" cy="36" r="16" fill={ink} />
          <path d="M50 52 L62 20 L74 52 Z" fill={ink} />
          <rect x="84" y="22" width="26" height="28" fill="none" stroke={ink} strokeWidth="5" />
        </svg>
      );
    case "organic":
      return (
        <svg {...common}>
          <path d="M34 60 C 10 46, 14 18, 44 12 C 50 36, 50 50, 34 60 Z" fill={ink} />
          <path d="M60 46 C 72 34, 84 58, 96 46 S 112 38, 114 42" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M60 30 C 72 18, 84 42, 96 30" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    default:
      return <svg {...common} />;
  }
}

export function Swatches({ colors, size = "w-9 h-9" }: { colors: string[]; size?: string }) {
  return (
    <div className="flex -space-x-1.5">
      {colors.map((c, i) => (
        <span key={`${c}-${i}`} className={`${size} rounded-full border-2 border-white shadow-[0_0_0_1px_#e2e2da] shrink-0`} style={{ background: c }} />
      ))}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-2 border-b border-line last:border-0 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className={`break-words ${value ? "" : "text-muted"}`}>{value || "입력 안 함"}</dd>
    </div>
  );
}

/**
 * 신규 브랜드 상담 요약. 결과 화면과 디자이너 요청함 상세에서 같이 쓴다.
 * hideEmpty면 비워 둔(공백뿐인 것 포함) 항목과 카드를 아예 그리지 않는다.
 */
export function NewBrandSummary({ brief, hideEmpty = false }: { brief: NewBrandBrief; hideEmpty?: boolean }) {
  const a = brief.answers;
  const join = (chips: string[], text: string) => [...chips, text.trim()].filter(Boolean).join(", ");
  const rows = [
    { label: "브랜드 이름", value: a.name },
    { label: "원하는 분위기", value: join(a.moods, a.moodText) },
    { label: "방향성과 가치", value: a.values },
    { label: "선호 컬러", value: join(a.colors, a.colorText) },
    { label: "주요 고객층", value: a.audience },
    { label: "전하고 싶은 이야기", value: a.story },
  ].filter((r) => !hideEmpty || r.value.trim());
  const showNote = !hideEmpty || brief.note.trim() !== "";
  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-ink text-white p-5">
        <p className="text-xs font-bold text-white/60">추천 방향</p>
        <p className="mt-2 text-lg font-bold leading-snug">{brief.direction}</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-bold text-muted">고른 색 조합</p>
          <h3 className="mt-1 text-lg font-bold">{brief.palette.name}</h3>
          <div className="mt-3">
            <Swatches colors={brief.palette.colors} size="w-11 h-11" />
          </div>
          <p className="mt-2 font-mono text-[11px] text-muted break-all">{brief.palette.colors.join(" · ")}</p>
        </section>
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-bold text-muted">고른 형태</p>
          <h3 className="mt-1 text-lg font-bold">{brief.shape.name}</h3>
          <ShapePreview id={brief.shape.id} className="mt-2 h-14 w-auto" />
          <p className="mt-1 text-sm text-muted">{brief.shape.desc}</p>
        </section>
      </div>

      {showNote && (
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-bold text-muted">원하는 디자인</p>
          <p className={`mt-1 whitespace-pre-wrap break-words ${brief.note ? "" : "text-muted text-sm"}`}>{brief.note || "적은 내용 없음"}</p>
        </section>
      )}

      {rows.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-bold text-muted">입력한 정보</p>
          <dl className="mt-1">
            {rows.map((r) => (
              <Row key={r.label} label={r.label} value={r.value} />
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
