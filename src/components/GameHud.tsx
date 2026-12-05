import type { HudSnapshot } from "../types/game";

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
}

export function GameHud({ hud, onToggleMute }: GameHudProps) {
  const isPunchReady = hud.punchCooldown <= 0;

  return (
    <div className="mb-2.5 flex w-full max-w-[480px] flex-wrap items-center justify-between gap-2 rounded-[10px] bg-slate-800 px-3.5 py-2.5 text-sm text-slate-50">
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
  );
}
