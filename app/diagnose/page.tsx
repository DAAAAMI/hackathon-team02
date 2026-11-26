import { Suspense } from "react";
import DiagnoseForm from "./DiagnoseForm";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default function DiagnosePage({ searchParams }: { searchParams: SP }) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <Suspense fallback={<p className="text-center text-muted py-20">불러오는 중…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const kind = sp.kind === "logo" ? "logo" : "package";
  return <DiagnoseForm key={kind} initialKind={kind} />;
}
