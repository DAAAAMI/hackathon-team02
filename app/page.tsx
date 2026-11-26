import Link from "next/link";
import SampleButton from "@/components/SampleButton";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <section className="pt-14 pb-8 sm:pt-20 sm:pb-10">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-card border border-line px-3 py-1 text-xs text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-ink" /> 디자인 담당자가 없는 중소기업·농가를 위한 브랜드 진단
          </p>
          <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold leading-[1.15] tracking-tight">
            우리 브랜드,<br />
            <span className="bg-accent px-1 -mx-0.5 rounded-sm [box-decoration-break:clone]">뭐가 문제</span>일까?
          </h1>
          <p className="mt-5 text-lg text-muted leading-relaxed">
            로고나 패키지 사진 한 장만 올리면, AI가 <b className="text-ink">어디가 왜 문제인지</b> 그림 위에 짚어 드려요.
            디자인 회사에 가기 전, 고칠 점을 말로 설명할 수 있게요.
          </p>
          {/* 휴대폰은 화면 폭 전체, sm부터는 두 버튼 줄 폭에 맞춘다. auto-rows-fr로 두 줄의 높이를 같게 */}
          <div className="mt-8 grid w-full auto-rows-fr gap-2.5 sm:w-fit sm:gap-3">
            <div className="flex flex-nowrap gap-2.5 sm:gap-3">
              <Link href="/diagnose?kind=package" className="flex-auto text-center whitespace-nowrap rounded-full bg-accent text-on-accent font-bold text-[15px] sm:text-base px-5 sm:px-6 py-3.5 hover:bg-accent-dark">
                패키지 진단하기
              </Link>
              <Link href="/diagnose?kind=logo" className="flex-auto text-center whitespace-nowrap rounded-full bg-ink text-white font-bold text-[15px] sm:text-base px-5 sm:px-6 py-3.5">
                로고 진단하기
              </Link>
            </div>
            <Link href="/new-brand" className="flex items-center justify-center whitespace-nowrap rounded-full border-[1.5px] border-ink bg-card text-ink font-bold text-[15px] sm:text-base px-5 sm:px-6 py-[12.5px] hover:bg-paper">
              로고가 없다면? 신규 브랜드 상담하기 →
            </Link>
          </div>
          <SampleButton className="mt-4 text-sm font-medium text-ink underline underline-offset-4 decoration-ink/40 hover:decoration-ink cursor-pointer">
            샘플로 먼저 체험하기
          </SampleButton>
          <p className="mt-4 text-xs text-muted">사진은 진단에만 쓰고 저장하지 않아요. 상담을 요청할 때만 동의 후 전달돼요.</p>
        </div>
      </section>

      <section className="pb-16 grid sm:grid-cols-3 gap-4">
        {[
          { n: "01", t: "사진 한 장", d: "휴대폰으로 찍은 로고·패키지 사진이면 충분해요. 업종과 원하는 인상만 골라 주세요." },
          { n: "02", dark: true, t: "문제 위치 표시", d: "가독성·색 대비·정보 순서 등 5가지를 보고, 문제가 되는 곳을 그림 위에 짚어 드려요." },
          { n: "03", t: "디자이너에게 전달", d: "고칠 순서가 정리된 리포트를 ㈜디엔비 디자이너에게 바로 보내 상담을 시작해요." },
        ].map((s) => (
          <div key={s.n} className={`rounded-2xl border p-5 ${s.dark ? "bg-ink border-ink" : "bg-card border-line"}`}>
            {/* 단계 번호: 검정 원 + 라임 숫자, 검정 카드에서는 라임 원 + 검정 숫자로 반전 */}
            <span className={`grid place-items-center w-8 h-8 rounded-full font-mono text-sm font-bold ${s.dark ? "bg-accent text-on-accent" : "bg-ink text-accent"}`}>{s.n}</span>
            <h3 className={`mt-3 font-bold text-lg ${s.dark ? "text-white" : ""}`}>{s.t}</h3>
            <p className={`mt-1 text-sm ${s.dark ? "text-white/80" : "text-muted"}`}>{s.d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
