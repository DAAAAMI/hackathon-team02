import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Splash from "@/components/Splash";
import { SPLASH_SCRIPT } from "@/lib/splash";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MUNGCHI — 로고·패키지 AI 진단",
    template: "%s · MUNGCHI",
  },
  description: "MUNGCHI — 로고·패키지 사진 한 장으로 무엇이 왜 문제인지 알려 드려요. 2026 NI2.0 AID 해커톤 뭉치스 × ㈜디엔비",
  applicationName: "MUNGCHI",
  appleWebApp: { title: "MUNGCHI" },
};

export const viewport: Viewport = {
  themeColor: "#171717",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SPLASH_SCRIPT }} />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Splash />
        {/* 로고 글자가 거의 흰색이라 헤더는 블랙 배경으로 둔다 */}
        <header className="no-print bg-ink text-white sticky top-0 z-30">
          <div className="mx-auto max-w-6xl px-4 sm:px-5 h-12 sm:h-14 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/mungchi-logo.png" alt="MUNGCHI" width={172} height={32} className="block h-5 sm:h-8 w-auto" />
            </Link>
            <nav className="flex items-center gap-4 text-sm text-white/75 overflow-x-auto">
              <Link href="/diagnose?kind=logo" className="hidden sm:inline hover:text-accent whitespace-nowrap">로고 진단</Link>
              <Link href="/diagnose?kind=package" className="hidden sm:inline hover:text-accent whitespace-nowrap">패키지 진단</Link>
              <Link href="/diagnose" className="sm:hidden hover:text-accent whitespace-nowrap">진단</Link>
              <Link href="/studio" className="hover:text-accent whitespace-nowrap">요청함</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="no-print border-t border-line text-xs text-muted">
          <div className="mx-auto max-w-6xl px-5 py-6 flex flex-wrap gap-x-6 gap-y-1 justify-between">
            <span><b className="font-bold text-ink">MUNGCHI</b> · 2026 NI2.0 AID 해커톤 2팀 뭉치스 · 계명문화대학교 디자인융합학부 × ㈜디엔비 연계 과제</span>
            <span>AI 진단은 참고용이며 전문 디자이너 검토를 대신하지 않습니다.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
