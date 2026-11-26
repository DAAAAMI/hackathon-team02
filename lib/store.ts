import { Redis } from "@upstash/redis";
import type { ConsultRequest } from "./schema";
import { SAMPLE_REQUESTS } from "./samples";

// Upstash Redis가 연결되어 있으면 사용하고, 없으면 서버 메모리에 저장한다(시연용 대체).
const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const INDEX = "requests:index";
const key = (id: string) => `req:${id}`;

const g = globalThis as unknown as { __memRequests?: Map<string, ConsultRequest> };
const mem = (g.__memRequests ??= new Map());

export const storageMode = redis ? "redis" : "memory";

export async function saveRequest(r: ConsultRequest) {
  if (redis) {
    await redis.set(key(r.id), r);
    await redis.zadd(INDEX, { score: Date.parse(r.createdAt), member: r.id });
  } else {
    mem.set(r.id, r);
  }
}

export async function listRequests(): Promise<ConsultRequest[]> {
  let real: ConsultRequest[] = [];
  if (redis) {
    const ids = await redis.zrange<string[]>(INDEX, 0, 99, { rev: true });
    if (ids.length) {
      const rows = await redis.mget<(ConsultRequest | null)[]>(...ids.map(key));
      real = rows.filter((r): r is ConsultRequest => !!r);
    }
  } else {
    real = [...mem.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return [...real, ...(await samplesWithStatus())];
}

// 샘플 요청의 상태 변경은 Redis가 있으면 따로 저장해, 서버리스 인스턴스가 바뀌어도 유지한다.
const sampleStatusKey = (id: string) => `sample-status:${id}`;

async function samplesWithStatus(): Promise<ConsultRequest[]> {
  if (!redis) return SAMPLE_REQUESTS;
  const st = await redis.mget<(ConsultRequest["status"] | null)[]>(...SAMPLE_REQUESTS.map((r) => sampleStatusKey(r.id)));
  return SAMPLE_REQUESTS.map((r, i) => (st[i] ? { ...r, status: st[i]! } : r));
}

export async function getRequest(id: string): Promise<ConsultRequest | null> {
  if (SAMPLE_REQUESTS.some((r) => r.id === id)) return (await samplesWithStatus()).find((r) => r.id === id) ?? null;
  if (redis) return (await redis.get<ConsultRequest>(key(id))) ?? null;
  return mem.get(id) ?? null;
}

export async function updateStatus(id: string, status: ConsultRequest["status"]) {
  const sample = SAMPLE_REQUESTS.find((r) => r.id === id);
  if (sample) {
    if (redis) {
      await redis.set(sampleStatusKey(id), status);
      return { ...sample, status };
    }
    sample.status = status; // 메모리 모드: 서버가 다시 시작되면 원래대로 돌아간다
    return sample;
  }
  const r = await getRequest(id);
  if (!r) return null;
  r.status = status;
  if (redis) await redis.set(key(id), r);
  else mem.set(id, r);
  return r;
}

export function checkStudioCode(req: Request) {
  const expected = process.env.STUDIO_CODE || "dnb2026";
  return req.headers.get("x-studio-code") === expected;
}
