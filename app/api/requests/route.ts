import { checkStudioCode, listRequests, saveRequest, storageMode } from "@/lib/store";
import type { ConsultRequest } from "@/lib/schema";
import { sanitizeBrief } from "@/lib/newBrand";

export async function GET(req: Request) {
  if (!checkStudioCode(req)) return Response.json({ error: "입장 코드가 맞지 않아요" }, { status: 401 });
  return Response.json({ storage: storageMode, requests: await listRequests() });
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const newBrand = b?.kind === "new-brand";
  const brief = newBrand ? sanitizeBrief(b.brief) : null;
  if (!b || !b.company || !b.contact || (newBrand ? !brief : !b.diagnosis) || b.agree !== true) {
    return Response.json({ error: "회사명, 연락처, 동의가 필요해요" }, { status: 400 });
  }
  const thumb = newBrand ? "" : String(b.thumbnail ?? "");
  if (thumb.length > 400_000) return Response.json({ error: "이미지가 너무 커요" }, { status: 413 });

  const base = {
    id: `R-${Date.now().toString(36).toUpperCase()}`,
    createdAt: new Date().toISOString(),
    status: "new" as const,
    company: String(b.company).slice(0, 60),
    contactName: String(b.contactName ?? "").slice(0, 30),
    contact: String(b.contact).slice(0, 60),
    wish: String(b.wish ?? "").slice(0, 30),
    memo: String(b.memo ?? "").slice(0, 500),
    thumbnail: thumb,
  };
  const r: ConsultRequest = brief ? { ...base, kind: "new-brand", brief } : { ...base, input: b.input, diagnosis: b.diagnosis };
  await saveRequest(r);
  return Response.json({ id: r.id });
}
