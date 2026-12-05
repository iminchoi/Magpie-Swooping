import type { RankingEntry } from "../types/game";

interface RankingBoardProps {
  rankings: RankingEntry[];
  bestScore: number;
}

const MEDALS = ["🥇", "🥈", "🥉"];

export function RankingBoard({ rankings, bestScore }: RankingBoardProps) {
  return (
    <aside className="mt-5 w-full max-w-[480px] rounded-[14px] border border-slate-800 bg-slate-900/80 p-4 text-slate-50 shadow-xl lg:absolute lg:top-0 lg:left-full lg:mt-0 lg:ml-6 lg:w-[240px]">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <h2 className="text-base font-bold text-amber-300">최고 기록 TOP 5</h2>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-semibold text-sky-400">
          BEST {bestScore}
        </span>
      </div>

      {rankings.length === 0 ? (
        <p className="py-8 text-center text-xs leading-relaxed text-slate-400">
          아직 등록된 기록이 없습니다.
          <br />
          최고기록을 달성하고 닉네임을 남겨보세요!
        </p>
      ) : (
        <ol className="mt-3 space-y-2">
          {rankings.map((entry, idx) => (
            <li
              key={entry.nickname}
              className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm ${
                idx === 0
                  ? "bg-amber-500/15 ring-1 ring-amber-400/30"
                  : "bg-slate-800/75"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="w-5 shrink-0 text-center font-bold">
                  {MEDALS[idx] ?? `${idx + 1}.`}
                </span>
                <span className="truncate font-medium text-slate-100">
                  {entry.nickname}
                </span>
              </div>
              <span className="ml-2 shrink-0 font-bold text-sky-400">
                {entry.score.toLocaleString()}점
              </span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
