import { Suspense } from "react";
import StudioDetail from "./StudioDetail";

export default function StudioDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-center text-muted py-20">불러오는 중…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StudioDetail key={id} id={id} />;
}
