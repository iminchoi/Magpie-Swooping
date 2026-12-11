import { useCallback, useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { MagpieSoundEngine } from "../audio/soundEngine";
import { GAME_CONFIG } from "../constants/game";
import { renderSimulation } from "../engine/renderer";
import {
  continueAfterArrival,
  createInitialSimulation,
  saveSavedNickname,
  stepSimulation,
  submitRecordNickname,
  toHudSnapshot,
  triggerPunch,
} from "../engine/simulation";
import { fetchGlobalRankings, submitGlobalRanking } from "../services/rankingApi";
import type { HudSnapshot, InputState, RankingEntry, SimulationState } from "../types/game";
import { validateNickname } from "../utils/nicknameFilter";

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
  const soundRef = useRef<MagpieSoundEngine>(new MagpieSoundEngine());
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
    flushSoundsAndHud();
  }, [flushSoundsAndHud]);

  const resumeEndless = useCallback(() => {
    soundRef.current.unlock();
    continueAfterArrival(simRef.current);
    autoSubmittedRef.current = false;
    inputRef.current = { left: false, right: false };
    flushSoundsAndHud();
  }, [flushSoundsAndHud]);

  const toggleMute = useCallback(() => {
    const nextMuted = soundRef.current.toggleMute();
    if (!nextMuted) {
      soundRef.current.unlock();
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

  const handleCanvasPointerDown = useCallback(
    (e: PointerEvent<HTMLCanvasElement>) => {
      soundRef.current.unlock();
      if (simRef.current.status === "ARRIVED") {
        return;
      }
      if (simRef.current.status !== "PLAYING") {
        startOrRestart();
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

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [startOrRestart, toggleMute]);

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
        renderSimulation(ctx, simRef.current);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [canvasRef, flushSoundsAndHud, submitNickname]);

  return {
    hud,
    startOrRestart,
    resumeEndless,
    toggleMute,
    submitNickname,
    handleCanvasPointerDown,
    handleCanvasPointerMove,
  };
}
