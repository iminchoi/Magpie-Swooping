import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { loadMutedPreference, MagpieSoundEngine } from "../audio/soundEngine";
import { GAME_CONFIG } from "../constants/game";
import { renderSimulation } from "../engine/renderer";
import {
  continueAfterArrival,
  createInitialSimulation,
  pauseSimulation,
  resumeSimulation,
  saveSavedNickname,
  stepSimulation,
  submitRecordNickname,
  toHudSnapshot,
  triggerPunch,
} from "../engine/simulation";
import { fetchGlobalRankings, submitGlobalRanking } from "../services/rankingApi";
import type {
  GameSettings,
  HudSnapshot,
  InputState,
  RankingEntry,
  SimulationState,
} from "../types/game";
import { validateNickname } from "../utils/nicknameFilter";
import { loadGameSettings, saveGameSettings } from "../utils/settings";

function isSameHud(a: HudSnapshot, b: HudSnapshot): boolean {
  return (
    a.status === b.status &&
    a.score === b.score &&
    a.bestScore === b.bestScore &&
    a.hp === b.hp &&
    a.combo === b.combo &&
    a.multiplier === b.multiplier &&
    a.punchCooldown === b.punchCooldown &&
    a.muted === b.muted &&
    a.isNewBest === b.isNewBest &&
    a.savedNickname === b.savedNickname &&
    a.officeArrived === b.officeArrived &&
    a.zone === b.zone &&
    a.rankings === b.rankings
  );
}

export function useGameLoop(canvasRef: RefObject<HTMLCanvasElement | null>) {
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const settingsRef = useRef<GameSettings>(settings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsOpenRef = useRef(false);

  const soundRef = useRef<MagpieSoundEngine>(
    new MagpieSoundEngine(loadMutedPreference(), settings.volume)
  );
  const simRef = useRef<SimulationState>(createInitialSimulation("READY"));
  const globalRankingsRef = useRef<RankingEntry[] | null>(null);
  const autoSubmittedRef = useRef(false);
  const inputRef = useRef<InputState>({ left: false, right: false });
  const pointerStartRef = useRef<{ x: number; y: number; punched: boolean } | null>(null);
  const hudRef = useRef<HudSnapshot>(
    toHudSnapshot(simRef.current, soundRef.current.isMuted())
  );

  const [hud, setHud] = useState<HudSnapshot>(hudRef.current);

  const flushSoundsAndHud = useCallback(() => {
    const sim = simRef.current;
    if (sim.pendingSounds.length > 0) {
      const events = sim.pendingSounds.splice(0, sim.pendingSounds.length);
      for (const ev of events) {
        soundRef.current.play(ev, sim.combo);
      }
    }

    const next = toHudSnapshot(sim, soundRef.current.isMuted());
    if (!isSameHud(hudRef.current, next)) {
      hudRef.current = next;
      setHud(next);
    }
  }, []);

  const syncSettingsOpen = useCallback((open: boolean) => {
    settingsOpenRef.current = open;
    setSettingsOpen(open);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      setSettings((prev) => {
        const next: GameSettings = { ...prev, ...patch };
        settingsRef.current = next;
        saveGameSettings(next);
        if (typeof patch.volume === "number") {
          soundRef.current.setVolume(next.volume);
        }
        return next;
      });
      flushSoundsAndHud();
    },
    [flushSoundsAndHud]
  );

  const startOrRestart = useCallback(() => {
    soundRef.current.unlock();
    const nextSim = createInitialSimulation("PLAYING");
    if (globalRankingsRef.current) {
      nextSim.rankings = globalRankingsRef.current;
      const globalTop = globalRankingsRef.current[0]?.score ?? 0;
      nextSim.bestScore = Math.max(nextSim.bestScore, globalTop);
    }
    simRef.current = nextSim;
    autoSubmittedRef.current = false;
    inputRef.current = { left: false, right: false };
    syncSettingsOpen(false);
    flushSoundsAndHud();
  }, [flushSoundsAndHud, syncSettingsOpen]);

  const goToTitle = useCallback(() => {
    const nextSim = createInitialSimulation("READY");
    if (globalRankingsRef.current) {
      nextSim.rankings = globalRankingsRef.current;
      const globalTop = globalRankingsRef.current[0]?.score ?? 0;
      nextSim.bestScore = Math.max(nextSim.bestScore, globalTop);
    }
    simRef.current = nextSim;
    autoSubmittedRef.current = false;
    inputRef.current = { left: false, right: false };
    syncSettingsOpen(false);
    flushSoundsAndHud();
  }, [flushSoundsAndHud, syncSettingsOpen]);

  const pauseGame = useCallback(() => {
    if (simRef.current.status !== "PLAYING") return;
    pauseSimulation(simRef.current);
    inputRef.current = { left: false, right: false };
    pointerStartRef.current = null;
    flushSoundsAndHud();
  }, [flushSoundsAndHud]);

  const resumeGame = useCallback(() => {
    if (simRef.current.status !== "PAUSED") return;
    soundRef.current.unlock();
    syncSettingsOpen(false);
    resumeSimulation(simRef.current);
    inputRef.current = { left: false, right: false };
    flushSoundsAndHud();
  }, [flushSoundsAndHud, syncSettingsOpen]);

  const togglePause = useCallback(() => {
    if (settingsOpenRef.current) {
      syncSettingsOpen(false);
      return;
    }
    if (simRef.current.status === "PLAYING") {
      pauseGame();
    } else if (simRef.current.status === "PAUSED") {
      resumeGame();
    }
  }, [pauseGame, resumeGame, syncSettingsOpen]);

  const openSettings = useCallback(() => {
    if (simRef.current.status === "PLAYING") {
      pauseSimulation(simRef.current);
      inputRef.current = { left: false, right: false };
      pointerStartRef.current = null;
      flushSoundsAndHud();
    }
    syncSettingsOpen(true);
  }, [flushSoundsAndHud, syncSettingsOpen]);

  const closeSettings = useCallback(() => {
    syncSettingsOpen(false);
  }, [syncSettingsOpen]);

  const resumeEndless = useCallback(() => {
    soundRef.current.unlock();
    continueAfterArrival(simRef.current);
    autoSubmittedRef.current = false;
    inputRef.current = { left: false, right: false };
    syncSettingsOpen(false);
    flushSoundsAndHud();
  }, [flushSoundsAndHud, syncSettingsOpen]);

  const toggleMute = useCallback(() => {
    const nextMuted = soundRef.current.toggleMute();
    if (!nextMuted) {
      soundRef.current.unlock();
      if (settingsRef.current.volume === 0) {
        const next: GameSettings = { ...settingsRef.current, volume: 80 };
        settingsRef.current = next;
        setSettings(next);
        saveGameSettings(next);
        soundRef.current.setVolume(80);
      }
    }
    flushSoundsAndHud();
  }, [flushSoundsAndHud]);

  const submitNickname = useCallback(
    async (nickname: string): Promise<{ ok: true } | { ok: false; error: string }> => {
      const validation = validateNickname(nickname);
      if (!validation.valid) {
        return { ok: false, error: validation.error ?? "올바른 닉네임을 입력해주세요." };
      }

      const finalScore = Math.floor(simRef.current.score);
      const res = await submitGlobalRanking(validation.normalized, finalScore);

      if (res.ok) {
        saveSavedNickname(validation.normalized);
        simRef.current.savedNickname = validation.normalized;
        globalRankingsRef.current = res.data.rankings;
        simRef.current.rankings = res.data.rankings;
        const globalTop = res.data.rankings[0]?.score ?? 0;
        simRef.current.bestScore = Math.max(simRef.current.bestScore, globalTop);
        flushSoundsAndHud();
        return { ok: true };
      }

      if (!res.fallbackLocal) {
        return { ok: false, error: res.error };
      }

      submitRecordNickname(simRef.current, validation.normalized);
      flushSoundsAndHud();
      return { ok: true };
    },
    [flushSoundsAndHud]
  );

  const updateSavedNickname = useCallback(
    (nickname: string): { ok: true; nickname: string } | { ok: false; error: string } => {
      const validation = validateNickname(nickname);
      if (!validation.valid) {
        return { ok: false, error: validation.error ?? "올바른 닉네임을 입력해주세요." };
      }
      saveSavedNickname(validation.normalized);
      simRef.current.savedNickname = validation.normalized;
      flushSoundsAndHud();
      return { ok: true, nickname: validation.normalized };
    },
    [flushSoundsAndHud]
  );

  const setMoveLeft = useCallback((pressed: boolean) => {
    if (simRef.current.status !== "PLAYING") {
      inputRef.current.left = false;
      return;
    }
    soundRef.current.unlock();
    inputRef.current.left = pressed;
    if (pressed) inputRef.current.right = false;
  }, []);

  const setMoveRight = useCallback((pressed: boolean) => {
    if (simRef.current.status !== "PLAYING") {
      inputRef.current.right = false;
      return;
    }
    soundRef.current.unlock();
    inputRef.current.right = pressed;
    if (pressed) inputRef.current.left = false;
  }, []);

  const triggerPunchAction = useCallback(() => {
    if (simRef.current.status !== "PLAYING") return;
    soundRef.current.unlock();
    triggerPunch(simRef.current);
    flushSoundsAndHud();
  }, [flushSoundsAndHud]);

  const handleCanvasPointerDown = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      soundRef.current.unlock();
      if (settingsOpenRef.current) return;
      if (simRef.current.status === "ARRIVED" || simRef.current.status === "PAUSED") {
        return;
      }
      if (simRef.current.status !== "PLAYING") {
        startOrRestart();
        return;
      }

      if (settingsRef.current.mobileControl === "buttons") {
        return;
      }

      pointerStartRef.current = { x: e.clientX, y: e.clientY, punched: false };

      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      if (clickX < rect.width / 2) {
        inputRef.current.left = true;
        inputRef.current.right = false;
      } else {
        inputRef.current.right = true;
        inputRef.current.left = false;
      }
    },
    [startOrRestart]
  );

  const handleCanvasPointerMove = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      if (settingsRef.current.mobileControl === "buttons") {
        return;
      }
      const start = pointerStartRef.current;
      if (!start || start.punched || simRef.current.status !== "PLAYING") {
        return;
      }

      const dy = e.clientY - start.y;
      if (Math.abs(dy) >= 28) {
        start.punched = true;
        triggerPunch(simRef.current);
        flushSoundsAndHud();
      }
    },
    [flushSoundsAndHud]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        if (e.code === "Escape" && settingsOpenRef.current) {
          syncSettingsOpen(false);
        }
        return;
      }

      if (e.code === "Escape" || e.code === "KeyP") {
        if (
          settingsOpenRef.current ||
          simRef.current.status === "PLAYING" ||
          simRef.current.status === "PAUSED"
        ) {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (settingsOpenRef.current || simRef.current.status === "PAUSED") {
        return;
      }

      soundRef.current.unlock();
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        inputRef.current.left = true;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        inputRef.current.right = true;
      } else if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        triggerPunch(simRef.current);
      } else if (e.code === "KeyM") {
        toggleMute();
      } else if (e.code === "Space") {
        e.preventDefault();
        if (simRef.current.status === "ARRIVED") {
          return;
        }
        if (simRef.current.status !== "PLAYING") {
          startOrRestart();
        } else {
          triggerPunch(simRef.current);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        inputRef.current.left = false;
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        inputRef.current.right = false;
      }
    };

    const onPointerUp = () => {
      pointerStartRef.current = null;
      inputRef.current.left = false;
      inputRef.current.right = false;
    };

    const onVisibilityChange = () => {
      if (document.hidden && simRef.current.status === "PLAYING") {
        pauseGame();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pauseGame, startOrRestart, syncSettingsOpen, toggleMute, togglePause]);

  useEffect(() => {
    let cancelled = false;
    fetchGlobalRankings().then((res) => {
      if (cancelled || !res || !res.configured) return;
      globalRankingsRef.current = res.rankings;
      simRef.current.rankings = res.rankings;
      const globalTop = res.rankings[0]?.score ?? 0;
      simRef.current.bestScore = Math.max(simRef.current.bestScore, globalTop);
      flushSoundsAndHud();
    });
    return () => {
      cancelled = true;
    };
  }, [flushSoundsAndHud]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      stepSimulation(simRef.current, inputRef.current, dt);

      const sim = simRef.current;
      if (
        (sim.status === "GAMEOVER" || sim.status === "ARRIVED") &&
        !autoSubmittedRef.current &&
        sim.savedNickname
      ) {
        autoSubmittedRef.current = true;
        const finalScore = Math.floor(sim.score);
        const lowestTopScore =
          sim.rankings.length >= GAME_CONFIG.maxRankings
            ? sim.rankings[sim.rankings.length - 1].score
            : 0;
        if (finalScore > 0 && (sim.isNewBest || finalScore > lowestTopScore)) {
          void submitNickname(sim.savedNickname);
        }
      }

      flushSoundsAndHud();

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx) {
        renderSimulation(ctx, simRef.current, {
          screenShake: settingsRef.current.screenShake,
        });
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [canvasRef, flushSoundsAndHud, submitNickname]);

  return {
    hud,
    settings,
    settingsOpen,
    updateSettings,
    openSettings,
    closeSettings,
    startOrRestart,
    goToTitle,
    pauseGame,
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
  };
}
