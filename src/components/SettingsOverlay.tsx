import { useState, type FormEvent } from "react";
import type { DisplayScaleMode, GameSettings, MobileControlMode } from "../types/game";

interface SettingsOverlayProps {
  settings: GameSettings;
  muted: boolean;
  savedNickname: string | null;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateNickname: (
    nickname: string
  ) => { ok: true; nickname: string } | { ok: false; error: string };
  onClose: () => void;
}

const SCALE_OPTIONS: Array<{ value: DisplayScaleMode; label: string }> = [
  { value: "auto", label: "자동 맞춤" },
  { value: "compact", label: "컴팩트" },
  { value: "large", label: "크게" },
];

const CONTROL_OPTIONS: Array<{ value: MobileControlMode; label: string }> = [
  { value: "touch", label: "화면 터치" },
  { value: "buttons", label: "하단 전용 버튼" },
];

export function SettingsOverlay({
  settings,
  muted,
  savedNickname,
  onUpdateSettings,
  onUpdateNickname,
  onClose,
}: SettingsOverlayProps) {
  const [editingNick, setEditingNick] = useState(false);
  const [nickInput, setNickInput] = useState(savedNickname ?? "");
  const [nickError, setNickError] = useState<string | null>(null);
  const [nickSavedFlash, setNickSavedFlash] = useState(false);

  const displayVolume = muted ? 0 : settings.volume;

  const handleNickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onUpdateNickname(nickInput);
    if (!res.ok) {
      setNickError(res.error);
      return;
    }
    setNickError(null);
    setEditingNick(false);
    setNickSavedFlash(true);
    setTimeout(() => setNickSavedFlash(false), 1600);
  };

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-center justify-between overflow-y-auto rounded-[14px] px-5 py-6 text-center backdrop-blur-[6px]"
      style={{
        background:
          "linear-gradient(180deg, rgba(15, 23, 42, 0.84) 0%, rgba(15, 23, 42, 0.58) 50%, rgba(15, 23, 42, 0.86) 100%)",
      }}
    >
      {/* 상단 타이틀 위계 (오프닝·게임오버·일시정지와 통일) */}
      <div className="flex flex-col items-center">
        <span className="text-[10px] font-semibold tracking-[0.26em] text-sky-300/90 drop-shadow-[0_1px_4px_rgba(15,23,42,0.5)]">
          SETTINGS
        </span>
        <h2 className="mt-1.5 text-[28px] leading-none font-black tracking-tight text-white drop-shadow-[0_3px_14px_rgba(15,23,42,0.55)]">
          환경설정
        </h2>
        <div className="mt-2.5 h-[2px] w-9 rounded-full bg-white/60" />
      </div>

      {/* 중앙 글래스 설정 패널 */}
      <div className="my-3 flex w-full max-w-[360px] flex-col gap-3.5 rounded-2xl border border-white/15 bg-slate-950/65 p-4 text-left backdrop-blur-md">
        {/* 1. 효과음 볼륨 */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-200">
            <span>{displayVolume === 0 ? "🔇" : "🔊"} 효과음 볼륨</span>
            <span className="tabular-nums text-sky-400">
              {displayVolume === 0 ? "음소거" : `${displayVolume}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={displayVolume}
            onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-sky-400"
            aria-label="효과음 볼륨"
          />
        </div>

        {/* 2. 화면 크기 (기기 맞춤) */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-slate-200">📐 화면 크기 (기기 맞춤)</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-900/90 p-1">
            {SCALE_OPTIONS.map((opt) => {
              const active = settings.displayScale === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ displayScale: opt.value })}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 모바일 조작 방식 */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-slate-200">📱 모바일 조작 방식</span>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-900/90 p-1">
            {CONTROL_OPTIONS.map((opt) => {
              const active = settings.mobileControl === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ mobileControl: opt.value })}
                  className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                    active
                      ? "bg-white text-slate-950 shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. 화면 흔들림 효과 */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-200">⚡ 화면 흔들림 효과</span>
          <button
            type="button"
            role="switch"
            aria-checked={settings.screenShake}
            onClick={() => onUpdateSettings({ screenShake: !settings.screenShake })}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              settings.screenShake ? "bg-sky-400" : "bg-slate-700"
            }`}
          >
            <span
              className={`block h-4.5 w-4.5 translate-y-0 rounded-full bg-white shadow transition-transform ${
                settings.screenShake ? "translate-x-5.5" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* 5. 랭킹 닉네임 관리 */}
        <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-200">🏷️ 랭킹 닉네임</span>
            {!editingNick ? (
              <button
                type="button"
                onClick={() => {
                  setNickInput(savedNickname ?? "");
                  setNickError(null);
                  setEditingNick(true);
                }}
                className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-300 transition hover:bg-amber-400/25"
              >
                {nickSavedFlash
                  ? "✓ 저장됨"
                  : savedNickname
                    ? `${savedNickname} · 변경`
                    : "미설정 · 등록"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingNick(false);
                  setNickError(null);
                }}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-200"
              >
                취소
              </button>
            )}
          </div>

          {editingNick && (
            <form onSubmit={handleNickSubmit} className="flex flex-col gap-1">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={12}
                  value={nickInput}
                  onChange={(e) => {
                    setNickInput(e.target.value);
                    if (nickError) setNickError(null);
                  }}
                  placeholder="닉네임 (2~12자)"
                  autoFocus
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1 text-xs text-slate-50 placeholder-slate-500 outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  저장
                </button>
              </div>
              {nickError && (
                <p className="text-[11px] font-medium text-rose-400">{nickError}</p>
              )}
            </form>
          )}
        </div>
      </div>

      {/* 하단 저장 및 돌아가기 버튼 */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-white px-8 py-2 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-slate-100 active:scale-95"
        >
          ✓ 저장하고 돌아가기
        </button>
        <p className="text-[10px] font-semibold tracking-[0.18em] text-white/70">
          ESC TO CLOSE
        </p>
      </div>
    </div>
  );
}
