import { useRef } from "react";
import { GAME_CONFIG } from "../constants/game";
import { useGameLoop } from "../hooks/useGameLoop";
import { GameHud } from "./GameHud";
import { RankingBoard } from "./RankingBoard";

export function MagpieDodgeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { hud, startOrRestart, toggleMute, handleCanvasPointerDown } = useGameLoop(canvasRef);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-4 text-slate-50 select-none">
      <div className="flex w-full max-w-[760px] flex-col items-center justify-center gap-5 lg:flex-row lg:items-start">
        <div className="flex w-full max-w-[480px] flex-col items-center">
          <GameHud hud={hud} onToggleMute={toggleMute} />

          <div className="relative w-full max-w-[480px]">
            <canvas
              ref={canvasRef}
              width={GAME_CONFIG.width}
              height={GAME_CONFIG.height}
              onPointerDown={handleCanvasPointerDown}
              className="block h-[640px] w-full touch-none rounded-[14px] shadow-2xl"
            />

            {hud.status === "READY" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] bg-slate-950/70 p-6 text-center">
                <h2 className="text-3xl font-bold">맥파이 스우핑 회피</h2>
                <p className="mt-3 text-base text-slate-300">스페이스바 또는 화면 클릭으로 시작</p>
                <button
                  type="button"
                  onClick={startOrRestart}
                  className="mt-5 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
                >
                  게임 시작
                </button>
              </div>
            )}

            {hud.status === "GAMEOVER" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] bg-slate-950/75 p-6 text-center">
                <h2 className="text-3xl font-bold text-rose-400">공격 당함! (GAME OVER)</h2>
                <p className="mt-3 text-base text-slate-200">
                  최종 점수: <strong>{hud.score}</strong>
                </p>
                <p className="mt-1 text-sm text-slate-400">클릭 또는 스페이스바로 재시작</p>
                <button
                  type="button"
                  onClick={startOrRestart}
                  className="mt-5 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
                >
                  다시 플레이
                </button>
              </div>
            )}
          </div>

          <p className="mt-2.5 text-center text-[13px] text-slate-400">
            조작: ← → 또는 A / D 위빙 · ↑ / W / Space 위쪽 펀치 · M키 음소거
          </p>
        </div>

        <RankingBoard rankings={hud.rankings} bestScore={hud.bestScore} />
      </div>
    </div>
  );
}
