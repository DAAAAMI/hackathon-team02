import { checkStudioCode, getRequest, updateStatus } from "@/lib/store";

const STATUSES = ["new", "reviewing", "contacted"] as const;

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!checkStudioCode(req)) return Response.json({ error: "입장 코드가 맞지 않아요" }, { status: 401 });
  const { id } = await ctx.params;
  const r = await getRequest(id);
  return r ? Response.json(r) : Response.json({ error: "요청을 찾을 수 없어요" }, { status: 404 });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!checkStudioCode(req)) return Response.json({ error: "입장 코드가 맞지 않아요" }, { status: 401 });
  const { id } = await ctx.params;
  const b = await req.json().catch(() => null);
  if (!b || !STATUSES.includes(b.status)) return Response.json({ error: "상태 값이 올바르지 않아요" }, { status: 400 });
  const r = await updateStatus(id, b.status);
  return r ? Response.json(r) : Response.json({ error: "요청을 찾을 수 없어요" }, { status: 404 });
}
