import type { RankingEntry } from "../types/game";

export interface GlobalRankingResponse {
  rankings: RankingEntry[];
  configured: boolean;
  error?: string;
}

export async function fetchGlobalRankings(): Promise<GlobalRankingResponse | null> {
  try {
    const res = await fetch("/api/rankings", {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as GlobalRankingResponse;
    if (!Array.isArray(data.rankings)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function submitGlobalRanking(
  nickname: string,
  score: number
): Promise<{ ok: true; data: GlobalRankingResponse } | { ok: false; error: string; fallbackLocal: boolean }> {
  try {
    const res = await fetch("/api/rankings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ nickname, score }),
    });
    const data = (await res.json().catch(() => ({}))) as GlobalRankingResponse;

    if (res.status === 400 && data.error) {
      return { ok: false, error: data.error, fallbackLocal: false };
    }

    if (!res.ok || !data.configured) {
      return {
        ok: false,
        error: data.error ?? "공용 랭킹 서버를 사용할 수 없습니다.",
        fallbackLocal: true,
      };
    }

    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "네트워크 오류로 공용 랭킹에 연결할 수 없습니다.",
      fallbackLocal: true,
    };
  }
}
