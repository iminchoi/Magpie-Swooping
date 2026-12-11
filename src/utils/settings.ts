import { GAME_CONFIG } from "../constants/game";
import type { DisplayScaleMode, GameSettings, MobileControlMode } from "../types/game";

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  volume: 80,
  displayScale: "auto",
  mobileControl: "touch",
  screenShake: true,
};

function isDisplayScale(v: unknown): v is DisplayScaleMode {
  return v === "auto" || v === "compact" || v === "large";
}

function isMobileControl(v: unknown): v is MobileControlMode {
  return v === "touch" || v === "buttons";
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(GAME_CONFIG.settingsStorageKey);
    if (!raw) {
      return { ...DEFAULT_GAME_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const volume =
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : DEFAULT_GAME_SETTINGS.volume;

    return {
      volume,
      displayScale: isDisplayScale(parsed.displayScale)
        ? parsed.displayScale
        : DEFAULT_GAME_SETTINGS.displayScale,
      mobileControl: isMobileControl(parsed.mobileControl)
        ? parsed.mobileControl
        : DEFAULT_GAME_SETTINGS.mobileControl,
      screenShake:
        typeof parsed.screenShake === "boolean"
          ? parsed.screenShake
          : DEFAULT_GAME_SETTINGS.screenShake,
    };
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(GAME_CONFIG.settingsStorageKey, JSON.stringify(settings));
  } catch {
    // 스토리지 접근 불가 환경 무시
  }
}
