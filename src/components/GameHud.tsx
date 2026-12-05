import { GAME_CONFIG } from "../constants/game";
import type { HudSnapshot } from "../types/game";

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
}

export function GameHud({ hud, onToggleMute }: GameHudProps) {
  const isPunchReady = hud.punchCooldown <= 0;
  const commutePct = Math.min(100, Math.round((hud.score / GAME_CONFIG.officeGoalScore) * 100));

  return (
    <div className="mb-2.5 flex w-full max-w-[480px] flex-col gap-2 rounded-[10px] bg-slate-800 px-3.5 py-2.5 text-sm text-slate-50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span>
            점수: <strong className="text-sky-400">{hud.score}</strong>
          </span>
          <span>
            최고: <strong className="text-sky-400">{hud.bestScore}</strong>
          </span>
          <span>
            HP: <strong className="text-sky-400">{hud.hp}</strong>
          </span>
          <span>
            펀치:{" "}
            <strong className={isPunchReady ? "text-emerald-400" : "text-rose-400"}>
              {isPunchReady ? "준비됨" : `${hud.punchCooldown.toFixed(1)}s`}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-semibold text-amber-300">
            {hud.combo}콤보 · {hud.multiplier.toFixed(1)}x
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            className="rounded bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-600"
            title="음소거 토글 (단축키 M)"
          >
            {hud.muted ? "음소거됨" : "사운드 ON"}
          </button>
        </div>
      </div>

      {/* 호주 자전거 출근길 진행 바 (10,000점 = 회사 도착) */}
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="shrink-0 font-semibold text-sky-300">
          {hud.officeArrived ? "🏢 출근 완료" : "🚲 출근길"}
        </span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900">
          <div
            className={`h-full rounded-full transition-all duration-150 ${
              hud.officeArrived
                ? "bg-gradient-to-r from-emerald-400 to-sky-400"
                : "bg-gradient-to-r from-sky-400 to-amber-300"
            }`}
            style={{ width: `${commutePct}%` }}
          />
        </div>
        <span className="shrink-0 font-mono text-[10px] text-slate-400">
          {hud.officeArrived
            ? "무한 주행"
            : `${commutePct}% · 🏢 ${GAME_CONFIG.officeGoalScore.toLocaleString()}`}
        </span>
      </div>
    </div>
  );
}
