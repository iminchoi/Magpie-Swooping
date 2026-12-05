const RANKING_KEY = "magpie_dodge:rankings:zset:v1";
const MAX_RANKINGS = 5;
const MAX_PLAUSIBLE_SCORE = 1_000_000;
const MIN_NICKNAME_LENGTH = 2;
const MAX_NICKNAME_LENGTH = 12;

const ALLOWED_CHARS_REGEX = /^[가-힣a-zA-Z0-9 _-]+$/;
const HAS_JAMO_REGEX = /[ㄱ-ㅎㅏ-ㅣ]/;

const BANNED_CHOSUNG = [
  "ㅅㅂ",
  "ㅆㅂ",
  "ㅅㅍ",
  "ㅂㅅ",
  "ㅄ",
  "ㄱㅅㄲ",
  "ㅅㅂㅅㄲ",
  "ㅆㅂㅅㄲ",
  "ㅈㄹ",
  "ㅁㅊ",
  "ㄲㅈ",
  "ㄴㄱㅁ",
  "ㄴㅇㅁ",
  "ㄷㅊ",
  "ㅈㄱ",
  "ㅈㄴ",
  "ㅈㄲ",
  "ㅇㅁ",
  "ㅎㅈ",
  "ㄱㅊ",
  "ㅂㅈ",
  "ㅈㅈ",
  "ㅆㄹㄱ",
  "ㄱㅈㅅ",
  "ㅇㅂ",
  "ㅁㄱ",
];

const BANNED_KOREAN = [
  "시발",
  "씨발",
  "시팔",
  "씨팔",
  "씨바",
  "시바",
  "씹",
  "병신",
  "븅신",
  "빙신",
  "개새끼",
  "개색기",
  "개세끼",
  "개새기",
  "새끼",
  "색기",
  "썅",
  "쌍년",
  "쌍놈",
  "지랄",
  "미친놈",
  "미친년",
  "미친새끼",
  "닥쳐",
  "꺼져",
  "존나",
  "졸라",
  "느금마",
  "느개비",
  "니미",
  "니애미",
  "애미",
  "애비",
  "염병",
  "호로",
  "후레자식",
  "창녀",
  "창년",
  "걸레",
  "보지",
  "자지",
  "부랄",
  "불알",
  "고추",
  "야동",
  "야사",
  "섹스",
  "쎅스",
  "성교",
  "자위",
  "딸딸이",
  "오르가즘",
  "강간",
  "성폭행",
  "성추행",
  "변태",
  "젖꼭지",
  "노브라",
  "음란",
  "포르노",
  "한남",
  "한녀",
  "김치녀",
  "맘충",
  "틀딱",
  "일베",
  "메갈",
  "워마드",
  "재기해",
  "자살",
  "나치",
  "히틀러",
];

const BANNED_ENGLISH = [
  "fuck",
  "fuk",
  "fck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "cock",
  "pussy",
  "cunt",
  "whore",
  "slut",
  "porn",
  "sex",
  "nude",
  "naked",
  "hentai",
  "rape",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "nazi",
  "hitler",
  "suicide",
  "boob",
  "tits",
  "penis",
  "vagina",
  "cum",
  "milf",
];

declare const process: {
  env: Record<string, string | undefined>;
};

interface RankingEntry {
  nickname: string;
  score: number;
}

interface NodeLikeRequest {
  method?: string;
  body?: unknown;
  [Symbol.asyncIterator](): AsyncIterator<Uint8Array | string>;
}

interface NodeLikeResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(chunk?: string): void;
}

function validateNickname(raw: string): { valid: boolean; normalized: string; error?: string } {
  const normalized = raw.trim().replace(/\s+/g, " ");
  if (normalized.length < MIN_NICKNAME_LENGTH || normalized.length > MAX_NICKNAME_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `닉네임은 ${MIN_NICKNAME_LENGTH}~${MAX_NICKNAME_LENGTH}자로 입력해주세요.`,
    };
  }

  const compact = normalized.toLowerCase().replace(/[\s_-]+/g, "");
  const leet = compact
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s");

  const hasBanned =
    BANNED_CHOSUNG.some((t) => compact.includes(t)) ||
    BANNED_KOREAN.some((t) => compact.includes(t)) ||
    BANNED_ENGLISH.some((t) => compact.includes(t) || leet.includes(t));

  if (hasBanned) {
    return {
      valid: false,
      normalized,
      error: "욕설, 비속어, 초성 및 부적절한 표현은 사용할 수 없습니다.",
    };
  }

  if (HAS_JAMO_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "초성이나 모음 단독 입력은 사용할 수 없습니다.",
    };
  }

  if (!ALLOWED_CHARS_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "한글, 영문, 숫자, 공백, _, -만 사용할 수 있습니다.",
    };
  }

  return { valid: true, normalized };
}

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

function sendJson(res: NodeLikeResponse, body: unknown, status = 200): void {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: NodeLikeRequest): Promise<unknown> {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    return JSON.parse(req.body);
  }
  const chunks: string[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? chunk : new TextDecoder().decode(chunk));
  }
  const raw = chunks.join("");
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(
  req: NodeLikeRequest,
  res: NodeLikeResponse
): Promise<void> {
  const method = (req.method || "GET").toUpperCase();
  const config = getRedisConfig();

  if (method === "GET") {
    if (!config) {
      sendJson(res, { rankings: [], configured: false });
      return;
    }
    try {
      const rankings = await fetchTopRankings(config);
      sendJson(res, { rankings, configured: true });
    } catch {
      sendJson(res, { rankings: [], configured: false, error: "랭킹 조회 실패" }, 500);
    }
    return;
  }

  if (method === "POST") {
    if (!config) {
      sendJson(
        res,
        { rankings: [], configured: false, error: "공용 랭킹 저장소가 설정되지 않았습니다." },
        503
      );
      return;
    }

    let payload: unknown;
    try {
      payload = await readJsonBody(req);
    } catch {
      sendJson(res, { error: "잘못된 요청 형식입니다." }, 400);
      return;
    }

    const rawNickname =
      typeof (payload as { nickname?: unknown })?.nickname === "string"
        ? (payload as { nickname: string }).nickname
        : "";
    const rawScore = Number((payload as { score?: unknown })?.score);

    const validation = validateNickname(rawNickname);
    if (!validation.valid) {
      sendJson(res, { error: validation.error }, 400);
      return;
    }

    if (!Number.isFinite(rawScore) || rawScore <= 0 || rawScore > MAX_PLAUSIBLE_SCORE) {
      sendJson(res, { error: "유효하지 않은 점수입니다." }, 400);
      return;
    }

    const safeScore = Math.floor(rawScore);

    try {
      await redisCommand(config, ["ZADD", RANKING_KEY, "GT", safeScore, validation.normalized]);
      const rankings = await fetchTopRankings(config);
      sendJson(res, { rankings, configured: true });
    } catch {
      sendJson(res, { error: "랭킹 등록 중 오류가 발생했습니다." }, 500);
    }
    return;
  }

  sendJson(res, { error: "Method Not Allowed" }, 405);
}
