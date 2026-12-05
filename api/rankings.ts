import { validateNickname } from "../src/utils/nicknameFilter";
import type { RankingEntry } from "../src/types/game";

declare const process: {
  env: Record<string, string | undefined>;
};

const RANKING_KEY = "magpie_dodge:rankings:zset:v1";
const MAX_RANKINGS = 5;
const MAX_PLAUSIBLE_SCORE = 1_000_000;

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function redisCommand<T = unknown>(
  config: { url: string; token: string },
  args: Array<string | number>
): Promise<T> {
  const res = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) {
    throw new Error(data.error);
  }
  return data.result;
}

async function fetchTopRankings(config: {
  url: string;
  token: string;
}): Promise<RankingEntry[]> {
  const raw = await redisCommand<string[]>(config, [
    "ZREVRANGE",
    RANKING_KEY,
    0,
    MAX_RANKINGS - 1,
    "WITHSCORES",
  ]);
  if (!Array.isArray(raw)) return [];

  const entries: RankingEntry[] = [];
  for (let i = 0; i + 1 < raw.length; i += 2) {
    const nickname = String(raw[i]);
    const score = Math.floor(Number(raw[i + 1]));
    if (nickname && Number.isFinite(score) && score > 0) {
      entries.push({ nickname, score });
    }
  }
  return entries;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(): Promise<Response> {
  const config = getRedisConfig();
  if (!config) {
    return jsonResponse({ rankings: [], configured: false });
  }

  try {
    const rankings = await fetchTopRankings(config);
    return jsonResponse({ rankings, configured: true });
  } catch {
    return jsonResponse({ rankings: [], configured: false, error: "랭킹 조회 실패" }, 500);
  }
}

export async function POST(request: Request): Promise<Response> {
  const config = getRedisConfig();
  if (!config) {
    return jsonResponse(
      { rankings: [], configured: false, error: "공용 랭킹 저장소가 설정되지 않았습니다." },
      503
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "잘못된 요청 형식입니다." }, 400);
  }

  const rawNickname =
    typeof (payload as { nickname?: unknown })?.nickname === "string"
      ? (payload as { nickname: string }).nickname
      : "";
  const rawScore = Number((payload as { score?: unknown })?.score);

  const validation = validateNickname(rawNickname);
  if (!validation.valid) {
    return jsonResponse({ error: validation.error }, 400);
  }

  if (!Number.isFinite(rawScore) || rawScore <= 0 || rawScore > MAX_PLAUSIBLE_SCORE) {
    return jsonResponse({ error: "유효하지 않은 점수입니다." }, 400);
  }

  const safeScore = Math.floor(rawScore);

  try {
    // GT: 기존 점수보다 높을 때만 갱신
    await redisCommand(config, ["ZADD", RANKING_KEY, "GT", safeScore, validation.normalized]);
    const rankings = await fetchTopRankings(config);
    return jsonResponse({ rankings, configured: true });
  } catch {
    return jsonResponse({ error: "랭킹 등록 중 오류가 발생했습니다." }, 500);
  }
}
