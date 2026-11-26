import type { Metadata } from "next";
import NewBrandFlow from "./NewBrandFlow";

export const metadata: Metadata = { title: "신규 브랜드 상담" };

export default function NewBrandPage() {
  return <NewBrandFlow />;
}
