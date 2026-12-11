import { GAME_CONFIG } from "../constants/game";
import type { CommuteZone, HudSnapshot } from "../types/game";

const ZONE_LABELS: Record<CommuteZone, string> = {
  SUBURB: "🏘️ 집 앞 주택가",
  PARK: "🌿 호주 공원",
  EUCALYPTUS: "🌳 유칼립투스 숲길",
  DOWNTOWN: "🏙️ 도심 출근길",
  ENDLESS: "🏢 출근 완료",
};

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onTogglePause: () => void;
}

export function GameHud({ hud, onToggleMute, onTogglePause }: GameHudProps) {
  const isPunchReady = hud.punchCooldown <= 0;
  const commutePct = Math.min(100, Math.round((hud.score / GAME_CONFIG.officeGoalScore) * 100));
  const canPause = hud.status === "PLAYING" || hud.status === "PAUSED";

  return (
    <div className="mb-2 flex w-full flex-col gap-1.5 rounded-[10px] bg-slate-800 px-3 py-2 text-xs text-slate-50 sm:mb-2.5 sm:gap-2 sm:px-3.5 sm:py-2.5 sm:text-sm">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <span>
            점수: <strong className="tabular-nums text-sky-400">{hud.score}</strong>
          </span>
          <span className="hidden sm:inline">
            최고: <strong className="tabular-nums text-sky-400">{hud.bestScore}</strong>
          </span>
          <span>
            HP: <strong className="tabular-nums text-sky-400">{hud.hp}</strong>
          </span>
          <span>
            펀치:{" "}
            <strong className={isPunchReady ? "text-emerald-400" : "text-rose-400"}>
              {isPunchReady ? "준비됨" : `${hud.punchCooldown.toFixed(1)}s`}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-amber-300 sm:text-xs">
            {hud.combo}콤보 · {hud.multiplier.toFixed(1)}x
          </span>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-700 text-xs font-medium text-slate-100 transition hover:bg-slate-600 active:scale-95 sm:h-auto sm:w-auto sm:px-2.5 sm:py-1"
            title="음소거 토글 (단축키 M)"
            aria-label={hud.muted ? "사운드 켜기" : "음소거"}
          >
            <span className="sm:hidden">{hud.muted ? "🔇" : "🔊"}</span>
            <span className="hidden sm:inline">{hud.muted ? "음소거됨" : "사운드 ON"}</span>
          </button>

          {canPause && (
            <button
              type="button"
              onClick={onTogglePause}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-white/10 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95"
              title="일시정지 (단축키 ESC)"
              aria-label={hud.status === "PAUSED" ? "게임 계속하기" : "일시정지"}
            >
              {hud.status === "PAUSED" ? "▶" : "⏸"}
            </button>
          )}
        </div>
      </div>

      {/* 호주 자전거 출근길 진행 바 (10,000점 = 회사 도착) */}
      <div className="flex items-center gap-2 text-[11px] text-slate-300">
        <span className="shrink-0 font-semibold text-sky-300">
          {ZONE_LABELS[hud.zone]}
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
