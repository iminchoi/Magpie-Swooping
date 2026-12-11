import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { GAME_CONFIG } from "../constants/game";
import { useGameLoop } from "../hooks/useGameLoop";
import type { CommuteZone, DisplayScaleMode } from "../types/game";
import { GameHud } from "./GameHud";
import { RankingBoard } from "./RankingBoard";
import { SettingsOverlay } from "./SettingsOverlay";

const PAUSE_ZONE_LABELS: Record<CommuteZone, string> = {
  SUBURB: "🏘️ 집 앞 주택가",
  PARK: "🌿 호주 공원",
  EUCALYPTUS: "🌳 유칼립투스 숲길",
  DOWNTOWN: "🏙️ 도심 출근길",
  ENDLESS: "🏢 출근 완료",
};

function getContainerWidthStyle(
  scale: DisplayScaleMode,
  hasControlBar: boolean
): CSSProperties {
  if (scale === "compact") {
    return { width: "min(100%, 384px)" };
  }
  if (scale === "large") {
    return { width: "min(100%, 560px)" };
  }
  const verticalReserve = hasControlBar ? 235 : 155;
  return {
    width: `min(100%, 480px, max(280px, calc((100dvh - ${verticalReserve}px) * 0.75)))`,
  };
}

export function MagpieDodgeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const {
    hud,
    settings,
    settingsOpen,
    updateSettings,
    openSettings,
    closeSettings,
    startOrRestart,
    goToTitle,
    resumeGame,
    togglePause,
    resumeEndless,
    toggleMute,
    submitNickname,
    updateSavedNickname,
    setMoveLeft,
    setMoveRight,
    triggerPunchAction,
    handleCanvasPointerDown,
    handleCanvasPointerMove,
  } = useGameLoop(canvasRef);
  const [nickname, setNickname] = useState("");
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showControlBar = settings.mobileControl === "buttons";
  const isPunchReady = hud.punchCooldown <= 0;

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
    <div className="flex min-h-dvh flex-col items-center justify-center bg-slate-950 p-3 text-slate-50 select-none sm:p-4">
      {/* 메인 게임 창을 기기·환경설정에 맞춰 중앙 배치, 데스크톱에서는 랭킹을 우측에 배치 */}
      <div
        className="relative mx-auto flex flex-col items-center transition-[width] duration-200"
        style={getContainerWidthStyle(settings.displayScale, showControlBar)}
      >
        <GameHud hud={hud} onToggleMute={toggleMute} onTogglePause={togglePause} />

        <div className="relative w-full">
          <canvas
            ref={canvasRef}
            width={GAME_CONFIG.width}
            height={GAME_CONFIG.height}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            className="block aspect-[3/4] w-full touch-none rounded-[14px] shadow-2xl"
          />

          {/* 오프닝 (READY) 오버레이 */}
          {hud.status === "READY" && !settingsOpen && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-between rounded-[14px] px-6 pt-9 pb-3.5 text-center"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15, 23, 42, 0.28) 0%, rgba(15, 23, 42, 0.08) 34%, rgba(15, 23, 42, 0) 56%, rgba(15, 23, 42, 0.42) 100%)",
              }}
            >
              {/* 우측 상단 미니멀 설정 버튼 */}
              <button
                type="button"
                onClick={openSettings}
                className="absolute top-3.5 right-3.5 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-900/50 text-base text-white shadow-md backdrop-blur-sm transition hover:bg-slate-900/75 active:scale-95"
                title="환경설정"
                aria-label="환경설정 열기"
              >
                ⚙
              </button>

              <div className="flex flex-col items-center">
                <span className="text-[10px] font-semibold tracking-[0.24em] text-white/75 drop-shadow-[0_1px_4px_rgba(15,23,42,0.4)]">
                  AUSTRALIAN SPRING SURVIVAL
                </span>
                <h2 className="mt-2 whitespace-nowrap text-[32px] leading-none font-black tracking-tight text-white drop-shadow-[0_3px_14px_rgba(15,23,42,0.5)] sm:text-[38px]">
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

          {/* 일시정지 (PAUSED) 오버레이 */}
          {hud.status === "PAUSED" && !settingsOpen && (
            <div
              className="absolute inset-0 z-10 flex flex-col items-center justify-between rounded-[14px] px-6 pt-10 pb-5 text-center backdrop-blur-[6px]"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15, 23, 42, 0.80) 0%, rgba(15, 23, 42, 0.48) 48%, rgba(15, 23, 42, 0.84) 100%)",
              }}
            >
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-semibold tracking-[0.26em] text-sky-300/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.5)]">
                  PAUSED
                </span>
                <h2 className="mt-2 whitespace-nowrap text-[30px] leading-none font-black tracking-tight text-white drop-shadow-[0_3px_14px_rgba(15,23,42,0.55)] sm:text-[34px]">
                  잠시 쉬어가는 중
                </h2>
                <div className="mt-3 h-[2px] w-10 rounded-full bg-white/60" />
                <p className="mt-3 text-xs font-semibold text-slate-200/90">
                  점수 {hud.score.toLocaleString()} · {PAUSE_ZONE_LABELS[hud.zone]} · HP{" "}
                  {hud.hp}
                </p>
              </div>

              <div className="flex w-full max-w-[230px] flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={resumeGame}
                  className="w-full rounded-full bg-white px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-slate-100 active:scale-95"
                >
                  ▶ 계속하기
                </button>
                <button
                  type="button"
                  onClick={startOrRestart}
                  className="w-full rounded-full border border-white/25 bg-white/12 px-6 py-2 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
                >
                  ↺ 처음부터 다시
                </button>
                <button
                  type="button"
                  onClick={openSettings}
                  className="w-full rounded-full border border-white/25 bg-white/12 px-6 py-2 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-95"
                >
                  ⚙ 환경설정
                </button>
                <button
                  type="button"
                  onClick={goToTitle}
                  className="mt-0.5 px-4 py-1.5 text-xs font-semibold text-slate-300/85 transition hover:text-white"
                >
                  ⌂ 타이틀로 나가기
                </button>
              </div>

              <p className="text-[10px] font-semibold tracking-[0.18em] text-white/70">
                PRESS ESC TO RESUME
              </p>
            </div>
          )}

          {/* 환경설정 (SETTINGS) 오버레이 */}
          {settingsOpen && (
            <SettingsOverlay
              settings={settings}
              muted={hud.muted}
              savedNickname={hud.savedNickname}
              onUpdateSettings={updateSettings}
              onUpdateNickname={updateSavedNickname}
              onClose={closeSettings}
            />
          )}

          {/* 회사 도착 (ARRIVED) 오버레이 */}
          {hud.status === "ARRIVED" && !settingsOpen && (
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

              {hud.isNewBest && !hud.savedNickname && (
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

              {hud.savedNickname && hud.isNewBest && (
                <p className="mt-3 text-xs font-semibold text-emerald-300/90">
                  ✓ {hud.savedNickname} 님 랭킹 자동 반영
                </p>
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

          {/* 게임오버 (GAMEOVER) 오버레이 */}
          {hud.status === "GAMEOVER" && !settingsOpen && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-between rounded-[14px] px-6 pt-10 pb-5 text-center"
              style={{
                background:
                  "linear-gradient(180deg, rgba(15, 23, 42, 0.78) 0%, rgba(15, 23, 42, 0.45) 48%, rgba(15, 23, 42, 0.78) 100%)",
              }}
            >
              <div className="flex flex-col items-center">
                <span className="text-[10px] font-semibold tracking-[0.26em] text-rose-400/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.5)]">
                  GAME OVER
                </span>
                <h2 className="mt-2 whitespace-nowrap text-[30px] leading-none font-black tracking-tight text-white drop-shadow-[0_3px_14px_rgba(15,23,42,0.55)] sm:text-[36px]">
                  머리를 쪼였습니다
                </h2>
                <div className="mt-3.5 h-[2px] w-10 rounded-full bg-white/60" />
              </div>

              <div className="flex w-full flex-col items-center">
                <span className="text-xs font-semibold tracking-[0.2em] text-slate-300/80">
                  FINAL SCORE
                </span>
                <strong className="mt-1.5 text-5xl font-extrabold tabular-nums tracking-tight text-white drop-shadow-[0_4px_16px_rgba(15,23,42,0.6)]">
                  {hud.score.toLocaleString()}
                </strong>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="text-xs font-medium tabular-nums tracking-[0.12em] text-slate-300/85">
                    BEST {hud.bestScore.toLocaleString()}
                  </span>
                  {(hud.isNewBest || (hud.score > 0 && hud.score >= hud.bestScore)) && (
                    <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold tracking-[0.12em] text-amber-300 ring-1 ring-amber-400/45">
                      NEW RECORD
                    </span>
                  )}
                </div>

                {hud.isNewBest && !hud.savedNickname && (
                  <form
                    onSubmit={handleNicknameSubmit}
                    className="mt-4 flex w-full max-w-[300px] flex-col gap-2 rounded-xl border border-white/15 bg-slate-950/70 p-3 backdrop-blur-sm"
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
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-sm text-slate-50 placeholder-slate-500 outline-none focus:border-sky-400"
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

                {hud.savedNickname && hud.isNewBest && (
                  <p className="mt-2.5 text-xs font-semibold text-emerald-300/90">
                    ✓ {hud.savedNickname} 님 랭킹 자동 반영
                  </p>
                )}
              </div>

              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={startOrRestart}
                  className="rounded-full bg-white px-8 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-slate-100 active:scale-95"
                >
                  다시 도전
                </button>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-white/75 drop-shadow-[0_1px_4px_rgba(15,23,42,0.5)]">
                  SPACE / CLICK TO RESTART
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 모바일 하단 전용 컨트롤 바 (환경설정에서 "하단 전용 버튼" 선택 시 표시) */}
        {showControlBar && (
          <div className="mt-2.5 flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setMoveLeft(true);
                }}
                onPointerUp={() => setMoveLeft(false)}
                onPointerLeave={() => setMoveLeft(false)}
                onPointerCancel={() => setMoveLeft(false)}
                className="flex h-13 w-16 touch-none items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xl font-black text-white transition active:scale-95 active:bg-white/25"
                aria-label="왼쪽으로 위빙"
              >
                ◀
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setMoveRight(true);
                }}
                onPointerUp={() => setMoveRight(false)}
                onPointerLeave={() => setMoveRight(false)}
                onPointerCancel={() => setMoveRight(false)}
                className="flex h-13 w-16 touch-none items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-xl font-black text-white transition active:scale-95 active:bg-white/25"
                aria-label="오른쪽으로 위빙"
              >
                ▶
              </button>
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                triggerPunchAction();
              }}
              className={`flex h-14 min-w-[84px] touch-none flex-col items-center justify-center rounded-full border-2 px-4 font-black transition active:scale-95 ${
                isPunchReady
                  ? "border-sky-200 bg-gradient-to-br from-sky-400 to-sky-600 text-slate-950 shadow-[0_0_18px_rgba(56,189,248,0.45)]"
                  : "border-slate-700 bg-slate-800 text-slate-400"
              }`}
              aria-label="카운터 펀치"
            >
              <span className="text-sm leading-tight">🥊 펀치</span>
              <span className="text-[10px] font-extrabold tracking-wider opacity-85">
                {isPunchReady ? "READY" : `${hud.punchCooldown.toFixed(1)}s`}
              </span>
            </button>
          </div>
        )}

        <p className="mt-2.5 text-center text-[12px] text-slate-400 sm:text-[13px]">
          {showControlBar
            ? "조작: 하단 ◀ ▶ 위빙 · 🥊 펀치 (키보드 ← → / Space 지원) · ESC 일시정지"
            : "조작: ← → / A·D (터치 좌우) 위빙 · ↑ / W / Space (스와이프) 펀치 · ESC 일시정지 · M 음소거"}
        </p>

        <RankingBoard rankings={hud.rankings} />
      </div>
    </div>
  );
}
