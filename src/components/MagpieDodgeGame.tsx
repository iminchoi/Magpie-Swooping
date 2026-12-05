import { useRef, useState, type FormEvent } from "react";
import { GAME_CONFIG } from "../constants/game";
import { useGameLoop } from "../hooks/useGameLoop";
import { GameHud } from "./GameHud";
import { RankingBoard } from "./RankingBoard";

export function MagpieDodgeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {
    hud,
    startOrRestart,
    toggleMute,
    submitNickname,
    handlePunch,
    setMoveInput,
    handleCanvasPointerDown,
  } = useGameLoop(canvasRef);
  const [nickname, setNickname] = useState("");
  const isPunchReady = hud.punchCooldown <= 0;

  const handleNicknameSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitNickname(nickname);
    setNickname("");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 p-4 text-slate-50 select-none">
      {/* 메인 게임 창을 화면 정가운데에 고정하고, 데스크톱에서는 랭킹을 우측에 배치 */}
      <div className="relative mx-auto flex w-full max-w-[480px] flex-col items-center">
        <GameHud hud={hud} onToggleMute={toggleMute} />

        <div className="relative w-full">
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
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] bg-slate-950/80 p-6 text-center">
              <h2 className="text-3xl font-bold text-rose-400">공격 당함! (GAME OVER)</h2>
              <p className="mt-3 text-base text-slate-200">
                최종 점수: <strong>{hud.score}</strong>
              </p>

              {hud.isNewBest && (
                <form
                  onSubmit={handleNicknameSubmit}
                  className="mt-4 flex w-full max-w-[300px] flex-col gap-2 rounded-xl border border-amber-400/40 bg-slate-900/90 p-3"
                >
                  <span className="text-xs font-bold text-amber-300">
                    🎉 최고 기록 달성! 랭킹에 닉네임을 등록하세요
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={12}
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="닉네임 입력"
                      autoFocus
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-50 placeholder-slate-500 outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                    >
                      등록
                    </button>
                  </div>
                </form>
              )}

              <p className="mt-3 text-sm text-slate-400">클릭 또는 스페이스바로 재시작</p>
              <button
                type="button"
                onClick={startOrRestart}
                className="mt-3 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
              >
                다시 플레이
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 grid w-full grid-cols-3 gap-2.5 sm:hidden">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setMoveInput("left", true);
            }}
            onPointerUp={() => setMoveInput("left", false)}
            onPointerLeave={() => setMoveInput("left", false)}
            onPointerCancel={() => setMoveInput("left", false)}
            className="rounded-xl bg-slate-800 py-3.5 text-base font-bold text-slate-100 active:bg-slate-700"
          >
            ◀ 왼쪽
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handlePunch();
            }}
            disabled={hud.status !== "PLAYING" || !isPunchReady}
            className={`rounded-xl py-3.5 text-base font-bold transition-colors ${
              hud.status === "PLAYING" && isPunchReady
                ? "bg-rose-500 text-white active:bg-rose-400"
                : "bg-slate-800/70 text-slate-400"
            }`}
          >
            {isPunchReady ? "🥊 펀치" : `${hud.punchCooldown.toFixed(1)}s`}
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              setMoveInput("right", true);
            }}
            onPointerUp={() => setMoveInput("right", false)}
            onPointerLeave={() => setMoveInput("right", false)}
            onPointerCancel={() => setMoveInput("right", false)}
            className="rounded-xl bg-slate-800 py-3.5 text-base font-bold text-slate-100 active:bg-slate-700"
          >
            오른쪽 ▶
          </button>
        </div>

        <p className="mt-2.5 text-center text-[13px] text-slate-400">
          조작: ← → 또는 A / D 위빙 · ↑ / W / Space 위쪽 펀치 · M키 음소거
        </p>

        <RankingBoard rankings={hud.rankings} bestScore={hud.bestScore} />
      </div>
    </div>
  );
}
