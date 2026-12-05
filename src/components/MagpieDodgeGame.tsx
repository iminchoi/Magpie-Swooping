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
    resumeEndless,
    toggleMute,
    submitNickname,
    handleCanvasPointerDown,
    handleCanvasPointerMove,
  } = useGameLoop(canvasRef);
  const [nickname, setNickname] = useState("");
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNicknameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setNicknameError(null);

    const result = await submitNickname(nickname);
    setIsSubmitting(false);

    if (!result.ok) {
      setNicknameError(result.error);
      return;
    }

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
            onPointerMove={handleCanvasPointerMove}
            className="block h-[640px] w-full touch-none rounded-[14px] shadow-2xl"
          />

          {hud.status === "READY" && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-between rounded-[14px] px-6 pt-9 pb-3.5 text-center"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15, 23, 42, 0.28) 0%, rgba(15, 23, 42, 0.08) 34%, rgba(15, 23, 42, 0) 56%, rgba(15, 23, 42, 0.42) 100%)",
              }}
            >
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-semibold tracking-[0.24em] text-white/75 drop-shadow-[0_1px_4px_rgba(15,23,42,0.4)]">
                  AUSTRALIAN SPRING SURVIVAL
                </span>
                <h2 className="mt-2 whitespace-nowrap text-[34px] leading-none font-black tracking-tight text-white drop-shadow-[0_3px_14px_rgba(15,23,42,0.5)] sm:text-[38px]">
                  머리 조심하세요
                </h2>
                <p className="mt-2 text-[13px] font-semibold tracking-[0.06em] text-white/90 drop-shadow-[0_1px_6px_rgba(15,23,42,0.45)]">
                  맥파이 스우핑 회피
                </p>
                <div className="mt-3 h-[2px] w-8 rounded-full bg-white/65" />
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={startOrRestart}
                  className="rounded-full bg-white px-8 py-2 text-sm font-extrabold text-slate-950 shadow-[0_8px_22px_rgba(15,23,42,0.38)] transition hover:bg-slate-100 active:scale-95"
                >
                  게임 시작
                </button>
                <p className="text-[10px] font-semibold tracking-[0.16em] text-white/85 drop-shadow-[0_1px_4px_rgba(15,23,42,0.5)]">
                  SPACE / CLICK TO START
                </p>
              </div>
            </div>
          )}

          {hud.status === "ARRIVED" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] bg-slate-950/78 p-6 text-center backdrop-blur-[2px]">
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold tracking-wider text-emerald-300 ring-1 ring-emerald-400/40">
                10,000점 달성 · OFFICE ARRIVED
              </span>
              <h2 className="mt-3 text-3xl font-black text-white">🏢 무사 출근 성공!</h2>
              <p className="mt-2 text-sm text-slate-200">
                맥파이의 습격을 뚫고 무사히 회사에 도착했습니다!
              </p>
              <p className="mt-1 text-base text-sky-300">
                현재 점수: <strong>{hud.score.toLocaleString()}점</strong>
              </p>

              {hud.isNewBest && (
                <form
                  onSubmit={handleNicknameSubmit}
                  className="mt-4 flex w-full max-w-[320px] flex-col gap-2 rounded-xl border border-amber-400/40 bg-slate-900/90 p-3"
                >
                  <span className="text-xs font-bold text-amber-300">
                    🎉 TOP 5 기록 달성! 닉네임을 등록하세요
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={12}
                      value={nickname}
                      onChange={(e) => {
                        setNickname(e.target.value);
                        if (nicknameError) setNicknameError(null);
                      }}
                      placeholder="닉네임 (2~12자)"
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-50 placeholder-slate-500 outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                    >
                      {isSubmitting ? "등록중" : "등록"}
                    </button>
                  </div>
                  {nicknameError && (
                    <p className="text-left text-[11px] font-medium text-rose-400">
                      {nicknameError}
                    </p>
                  )}
                </form>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={resumeEndless}
                  className="rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-emerald-300"
                >
                  🚲 퇴근길 계속 달리기
                </button>
                <button
                  type="button"
                  onClick={startOrRestart}
                  className="rounded-full bg-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-600"
                >
                  다시 출근하기
                </button>
              </div>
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
                  className="mt-4 flex w-full max-w-[320px] flex-col gap-2 rounded-xl border border-amber-400/40 bg-slate-900/90 p-3"
                >
                  <span className="text-xs font-bold text-amber-300">
                    🎉 TOP 5 기록 달성! 랭킹에 닉네임을 등록해보세요!
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={12}
                      value={nickname}
                      onChange={(e) => {
                        setNickname(e.target.value);
                        if (nicknameError) setNicknameError(null);
                      }}
                      placeholder="닉네임 (2~12자)"
                      autoFocus
                      className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-50 placeholder-slate-500 outline-none focus:border-sky-400"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                    >
                      {isSubmitting ? "등록중" : "등록"}
                    </button>
                  </div>
                  {nicknameError && (
                    <p className="text-left text-[11px] font-medium text-rose-400">
                      {nicknameError}
                    </p>
                  )}
                  <p className="text-left text-[11px] leading-snug text-slate-400">
                    2~12자의 한글, 영문, 숫자로 입력!
                  </p>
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

        <p className="mt-2.5 text-center text-[13px] text-slate-400">
          조작: ← → / A·D (터치 좌우) 위빙 · ↑ / W / Space (위·아래 스와이프) 펀치 · M키 음소거
        </p>

        <RankingBoard rankings={hud.rankings} />
      </div>
    </div>
  );
}
