import { GAME_CONFIG } from "../constants/game";
import type {
  CloudEntity,
  CommuteZone,
  HudSnapshot,
  InputState,
  MagpieEntity,
  MagpiePattern,
  RankingEntry,
  SimulationState,
  SoundEvent,
} from "../types/game";

export function getCommuteZone(score: number): CommuteZone {
  if (score >= GAME_CONFIG.zoneThresholds.endless) return "ENDLESS";
  if (score >= GAME_CONFIG.zoneThresholds.downtown) return "DOWNTOWN";
  if (score >= GAME_CONFIG.zoneThresholds.eucalyptus) return "EUCALYPTUS";
  if (score >= GAME_CONFIG.zoneThresholds.park) return "PARK";
  return "SUBURB";
}

const ZONE_ENTER_TOAST: Record<CommuteZone, string> = {
  SUBURB: "",
  PARK: "공원 자전거길 진입!",
  EUCALYPTUS: "유칼립투스 숲길 진입!",
  DOWNTOWN: "도심 출근길 진입! 회사 코앞!",
  ENDLESS: "",
};

const MAX_NICKNAME_LENGTH = 12;

function sanitizeScore(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.floor(num);
}

function sanitizeNickname(value: string): string {
  return value.trim().slice(0, MAX_NICKNAME_LENGTH);
}

export function loadBestScore(): number {
  try {
    return sanitizeScore(localStorage.getItem(GAME_CONFIG.bestScoreStorageKey));
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(GAME_CONFIG.bestScoreStorageKey, String(sanitizeScore(score)));
  } catch {
    // 스토리지 접근 불가 환경 무시
  }
}

export function loadRankings(): RankingEntry[] {
  try {
    const raw = localStorage.getItem(GAME_CONFIG.rankingStorageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const byName = new Map<string, number>();
    for (const item of parsed) {
      if (typeof item?.nickname === "string" && typeof item?.score === "number") {
        const name = sanitizeNickname(item.nickname);
        const safeScore = sanitizeScore(item.score);
        if (!name || safeScore <= 0) continue;
        const prev = byName.get(name) ?? -1;
        if (safeScore > prev) byName.set(name, safeScore);
      }
    }
    return Array.from(byName.entries())
      .map(([nickname, score]) => ({ nickname, score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, GAME_CONFIG.maxRankings);
  } catch {
    return [];
  }
}

export function upsertRankingScore(
  currentRankings: RankingEntry[],
  rawNickname: string,
  finalScore: number
): RankingEntry[] {
  const safeScore = sanitizeScore(finalScore);
  if (safeScore <= 0) return currentRankings;
  const nickname = sanitizeNickname(rawNickname) || "익명";
  const byName = new Map<string, number>();
  for (const r of currentRankings) {
    byName.set(r.nickname, Math.max(byName.get(r.nickname) ?? -1, sanitizeScore(r.score)));
  }
  byName.set(nickname, Math.max(byName.get(nickname) ?? -1, safeScore));

  const next = Array.from(byName.entries())
    .map(([name, score]) => ({ nickname: name, score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, GAME_CONFIG.maxRankings);

  try {
    localStorage.setItem(GAME_CONFIG.rankingStorageKey, JSON.stringify(next));
  } catch {
    // 스토리지 접근 불가 환경 무시
  }
  return next;
}

function createInitialClouds(): CloudEntity[] {
  return [
    { x: 65, y: 74, scale: 0.95, speed: 12, opacity: 0.85 },
    { x: 185, y: 122, scale: 0.72, speed: 8, opacity: 0.7 },
    { x: 295, y: 62, scale: 1.12, speed: 15, opacity: 0.88 },
    { x: 390, y: 145, scale: 0.82, speed: 10, opacity: 0.74 },
    { x: 470, y: 95, scale: 0.9, speed: 13, opacity: 0.8 },
    { x: 125, y: 162, scale: 0.65, speed: 7, opacity: 0.65 },
  ];
}

export function computeMultiplier(combo: number): number {
  const raw = 1 + Math.floor(combo / 2) * 0.5;
  return Math.min(GAME_CONFIG.maxMultiplier, Number(raw.toFixed(1)));
}

export function createInitialSimulation(
  status: SimulationState["status"] = "READY"
): SimulationState {
  return {
    status,
    score: 0,
    bestScore: loadBestScore(),
    hp: GAME_CONFIG.initialHp,
    combo: 0,
    multiplier: 1,
    elapsed: 0,
    skyTime: 0,
    roadScroll: 0,
    shake: 0,
    toastText: "",
    toastTimer: 0,
    spawnTimer: 0.6,
    nextMagpieId: 1,
    isNewBest: false,
    officeArrived: false,
    zone: "SUBURB",
    player: {
      x: GAME_CONFIG.width / 2,
      y: GAME_CONFIG.playerY,
      vx: 0,
      radius: GAME_CONFIG.playerRadius,
      invuln: 0,
      weaveAngle: 0,
      // 타이틀(READY)에서는 뒤돌아 선글라스 정면으로 반겨주고, 시작하면 부드럽게 앞을 보며 출발
      lookBack: 1,
      lookBackHold: status === "PLAYING" ? 0.06 : 0,
      mouthOpen: 0,
    },
    punch: {
      activeTimer: 0,
      duration: GAME_CONFIG.punchDuration,
      cooldown: 0,
      maxCooldown: GAME_CONFIG.punchCooldown,
    },
    clouds: createInitialClouds(),
    magpies: [],
    rankings: loadRankings(),
    pendingSounds: [],
  };
}

export function triggerPunch(sim: SimulationState): void {
  if (sim.status !== "PLAYING") return;
  if (sim.punch.cooldown > 0 || sim.punch.activeTimer > 0) return;
  sim.punch.activeTimer = sim.punch.duration;
  sim.punch.cooldown = sim.punch.maxCooldown;
  // 펀치 지속시간 + 자연스러운 팔로우스루 홀드 동안 고개를 돌려 정면(o 입모양)을 보여줌
  sim.player.lookBackHold = sim.punch.duration + 0.16;
  emitSound(sim, "PUNCH");
}

export function submitRecordNickname(sim: SimulationState, nickname: string): void {
  if (!sim.isNewBest) return;
  const finalScore = Math.floor(sim.score);
  sim.rankings = upsertRankingScore(sim.rankings, nickname, finalScore);
  sim.isNewBest = false;
}

export function continueAfterArrival(sim: SimulationState): void {
  if (sim.status !== "ARRIVED") return;
  sim.status = "PLAYING";
  sim.magpies = [];
  sim.spawnTimer = 0.8;
  sim.player.invuln = 1.0;
  setToast(sim, "퇴근길 무한 주행 시작!", 1.4);
}

export function toHudSnapshot(sim: SimulationState, muted: boolean): HudSnapshot {
  return {
    status: sim.status,
    score: Math.floor(sim.score),
    bestScore: sim.bestScore,
    hp: sim.hp,
    combo: sim.combo,
    multiplier: sim.multiplier,
    punchCooldown: Number(sim.punch.cooldown.toFixed(1)),
    muted,
    isNewBest: sim.isNewBest,
    officeArrived: sim.officeArrived,
    zone: sim.zone,
    rankings: sim.rankings,
  };
}

function emitSound(sim: SimulationState, event: SoundEvent): void {
  sim.pendingSounds.push(event);
}

function setToast(sim: SimulationState, message: string, duration = 0.9): void {
  sim.toastText = message;
  sim.toastTimer = duration;
}

function clampTargetX(rawX: number): number {
  return Math.max(72, Math.min(GAME_CONFIG.width - 72, rawX));
}

interface DifficultyParams {
  speedMult: number;
  spawnInterval: number;
  warnTimer: number;
  singleChance: number;
  feintChance: number;
}

function getDifficultyParams(score: number): DifficultyParams {
  const { park, eucalyptus, downtown, endless } = GAME_CONFIG.zoneThresholds;

  if (score < park) {
    // 0 ~ 1,500점: 집 앞 주택가 (여유로운 워밍업)
    const t = score / park;
    return {
      speedMult: 0.85 + t * 0.13,
      spawnInterval: 1.62 - t * 0.18,
      warnTimer: 0.88 - t * 0.06,
      singleChance: 0.9,
      feintChance: 0.1,
    };
  }
  if (score < eucalyptus) {
    // 1,500 ~ 4,000점: 호주 공원 (부담 없이 리듬 익히는 구간)
    const t = (score - park) / (eucalyptus - park);
    return {
      speedMult: 1.0 + t * 0.18,
      spawnInterval: 1.38 - t * 0.18,
      warnTimer: 0.8 - t * 0.08,
      singleChance: 0.65,
      feintChance: 0.28,
    };
  }
  if (score < downtown) {
    // 4,000 ~ 7,000점: 유칼립투스 숲길 (본격 스우핑 구간)
    const t = (score - eucalyptus) / (downtown - eucalyptus);
    return {
      speedMult: 1.24 + t * 0.28,
      spawnInterval: 1.12 - t * 0.18,
      warnTimer: 0.68 - t * 0.08,
      singleChance: 0.36,
      feintChance: 0.36,
    };
  }
  if (score < endless) {
    // 7,000 ~ 10,000점: 도심 출근길 (최종 관문)
    const t = (score - downtown) / (endless - downtown);
    return {
      speedMult: 1.54 + t * 0.32,
      spawnInterval: 0.88 - t * 0.14,
      warnTimer: 0.58 - t * 0.06,
      singleChance: 0.26,
      feintChance: 0.36,
    };
  }

  // 10,000점 이후 퇴근길 무한 주행 (점수에 따라 완만하게 상한까지 상승)
  const extraT = Math.min(1, (score - endless) / 10000);
  return {
    speedMult: 1.95 + extraT * 0.35,
    spawnInterval: 0.66 - extraT * 0.12,
    warnTimer: 0.5 - extraT * 0.05,
    singleChance: 0.2,
    feintChance: 0.38,
  };
}

function pickPattern(params: DifficultyParams): MagpiePattern {
  const roll = Math.random();
  if (roll < params.singleChance) return "SINGLE";
  if (roll < params.singleChance + params.feintChance) return "FEINT";
  return "DOUBLE_SWOOP";
}

function configureSwoopLeg(
  m: MagpieEntity,
  fromX: number,
  fromY: number,
  targetX: number,
  targetY: number,
  arcLift = 65
): void {
  m.startX = fromX;
  m.startY = fromY;
  m.targetX = targetX;
  m.targetY = targetY;
  m.ctrlX = (fromX + targetX) * 0.5;
  m.ctrlY = Math.min(fromY, targetY) - arcLift;
  m.swoopProgress = 0;
  m.hitDone = false;
  m.nearMissChecked = false;
}

function spawnMagpie(sim: SimulationState, params: DifficultyParams): void {
  const pattern = pickPattern(params);
  const fromLeft = Math.random() < 0.5;
  const startX = fromLeft ? -30 : GAME_CONFIG.width + 30;
  const startY = 85 + Math.random() * 85;

  const offsetRange = pattern === "FEINT" ? 120 : 85;
  const targetX = clampTargetX(sim.player.x + (Math.random() - 0.5) * offsetRange);
  const targetY = sim.player.y - 8;

  const magpie: MagpieEntity = {
    id: sim.nextMagpieId++,
    pattern,
    phase: "WARN",
    swoopIndex: 1,
    x: startX,
    y: startY,
    startX,
    startY,
    targetX,
    targetY,
    ctrlX: (startX + targetX) * 0.5,
    ctrlY: Math.min(startY, targetY) - 65,
    feintPointX: startX,
    feintPointY: startY,
    warnTimer: params.warnTimer,
    coilTimer: 0,
    swoopProgress: 0,
    swoopSpeed: (pattern === "DOUBLE_SWOOP" ? 1.62 : 1.52) * params.speedMult,
    hitDone: false,
    nearMissChecked: false,
    wingPhase: Math.random() * Math.PI * 2,
  };

  configureSwoopLeg(magpie, startX, startY, targetX, targetY);
  sim.magpies.push(magpie);
  emitSound(sim, "WARN");
  if (Math.random() < 0.45) {
    emitSound(sim, "CAW");
  }
}

function sampleQuadraticBezier(
  t: number,
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * p0x + 2 * inv * t * cx + t * t * p1x,
    y: inv * inv * p0y + 2 * inv * t * cy + t * t * p1y,
  };
}

function checkHitAndApplyDamage(sim: SimulationState, m: MagpieEntity, dist: number): void {
  if (m.hitDone || sim.player.invuln > 0) return;

  if (dist < sim.player.radius + GAME_CONFIG.hitRadiusPadding) {
    m.hitDone = true;
    sim.hp -= 1;
    sim.combo = 0;
    sim.multiplier = 1;
    sim.player.invuln = GAME_CONFIG.invulnDuration;
    sim.shake = 12;
    emitSound(sim, "HIT");

    if (m.pattern === "DOUBLE_SWOOP" && m.swoopIndex === 2) {
      setToast(sim, "2연속 스우핑!");
    } else {
      setToast(sim, "앗! 머리를 쪼였습니다!");
    }

    if (sim.hp <= 0) {
      sim.hp = 0;
      sim.status = "GAMEOVER";
      emitSound(sim, "GAME_OVER");
      const finalScore = Math.floor(sim.score);
      const prevBest = loadBestScore();
      if (finalScore > prevBest) {
        sim.bestScore = finalScore;
        sim.isNewBest = true;
        saveBestScore(finalScore);
      }
    }
  }
}

function awardNearMiss(sim: SimulationState, m: MagpieEntity, dist: number): void {
  if (m.hitDone || m.nearMissChecked) return;
  m.nearMissChecked = true;

  if (dist < sim.player.radius + GAME_CONFIG.nearMissExtraRadius) {
    sim.combo += 1;
    sim.multiplier = computeMultiplier(sim.combo);

    const baseBonus =
      m.pattern === "DOUBLE_SWOOP" && m.swoopIndex === 2
        ? GAME_CONFIG.doubleSwoopBonus
        : m.pattern === "FEINT"
          ? GAME_CONFIG.feintDodgeBonus
          : GAME_CONFIG.nearMissBonus;

    const gained = Math.round(baseBonus * sim.multiplier);
    sim.score += gained;
    emitSound(sim, "DODGE_COMBO");

    const label =
      m.pattern === "DOUBLE_SWOOP" && m.swoopIndex === 2
        ? "2연속 회피"
        : m.pattern === "FEINT"
          ? "페이크 간파"
          : "위빙 성공";

    setToast(sim, `${label} ${sim.combo}콤보 (${sim.multiplier.toFixed(1)}x)! +${gained}`);
  }
}

export function stepSimulation(sim: SimulationState, input: InputState, dt: number): void {
  // 구름은 대기/게임오버 상태에서도 자연스럽게 흘러감
  for (const cloud of sim.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > GAME_CONFIG.width + 85) {
      cloud.x = -85;
    }
  }

  if (sim.toastTimer > 0) {
    sim.toastTimer = Math.max(0, sim.toastTimer - dt);
  }
  if (sim.shake > 0) {
    sim.shake = Math.max(0, sim.shake - dt * 28);
  }

  if (sim.status !== "PLAYING") {
    // 대기(READY) 및 회사 도착(ARRIVED) 시 부드럽게 뒤돌아 카메라를 바라봄
    const targetLook = sim.status === "READY" || sim.status === "ARRIVED" ? 1 : 0;
    sim.player.lookBack += (targetLook - sim.player.lookBack) * (1 - Math.exp(-9 * dt));
    sim.player.mouthOpen += (0 - sim.player.mouthOpen) * (1 - Math.exp(-12 * dt));
    return;
  }

  sim.elapsed += dt;
  sim.skyTime += dt;
  sim.roadScroll += dt * GAME_CONFIG.roadScrollSpeed;
  sim.score += dt * GAME_CONFIG.pointsPerSecond * sim.multiplier;

  if (sim.player.invuln > 0) {
    sim.player.invuln = Math.max(0, sim.player.invuln - dt);
  }
  if (sim.punch.activeTimer > 0) {
    sim.punch.activeTimer = Math.max(0, sim.punch.activeTimer - dt);
  }
  if (sim.punch.cooldown > 0) {
    sim.punch.cooldown = Math.max(0, sim.punch.cooldown - dt);
  }
  if (sim.player.lookBackHold > 0) {
    sim.player.lookBackHold = Math.max(0, sim.player.lookBackHold - dt);
  }

  // 사람처럼 자연스러운 고개·상체 회전 보간 (펀치 시 빠르게 뒤돌고, 끝난 뒤 부드럽게 정면 복귀)
  const wantLookBack = sim.punch.activeTimer > 0 || sim.player.lookBackHold > 0;
  const turnSpeed = wantLookBack ? 26 : 8.5;
  sim.player.lookBack += ((wantLookBack ? 1 : 0) - sim.player.lookBack) * (1 - Math.exp(-turnSpeed * dt));

  const wantMouthOpen = sim.punch.activeTimer > 0 || sim.player.lookBackHold > 0.06;
  const mouthSpeed = wantMouthOpen ? 24 : 11;
  sim.player.mouthOpen += ((wantMouthOpen ? 1 : 0) - sim.player.mouthOpen) * (1 - Math.exp(-mouthSpeed * dt));

  // 좌우 위빙 가속 및 감속
  if (input.left && !input.right) {
    sim.player.vx -= GAME_CONFIG.playerAccel * dt;
  } else if (input.right && !input.left) {
    sim.player.vx += GAME_CONFIG.playerAccel * dt;
  } else {
    sim.player.vx *= Math.pow(GAME_CONFIG.playerDampingPerSec, dt);
    if (Math.abs(sim.player.vx) < 8) {
      sim.player.vx = 0;
    }
  }

  sim.player.vx = Math.max(
    -GAME_CONFIG.playerMaxSpeed,
    Math.min(GAME_CONFIG.playerMaxSpeed, sim.player.vx)
  );
  sim.player.x += sim.player.vx * dt;

  if (sim.player.x < GAME_CONFIG.playerMarginX) {
    sim.player.x = GAME_CONFIG.playerMarginX;
    sim.player.vx = 0;
  } else if (sim.player.x > GAME_CONFIG.width - GAME_CONFIG.playerMarginX) {
    sim.player.x = GAME_CONFIG.width - GAME_CONFIG.playerMarginX;
    sim.player.vx = 0;
  }

  sim.player.weaveAngle = (sim.player.vx / GAME_CONFIG.playerMaxSpeed) * 0.28;

  // 점수 구간별 출근 존 업데이트 & 구간 진입 안내
  const nextZone = getCommuteZone(sim.score);
  if (nextZone !== sim.zone) {
    sim.zone = nextZone;
    const zoneMsg = ZONE_ENTER_TOAST[nextZone];
    if (zoneMsg) {
      setToast(sim, zoneMsg, 1.3);
    }
  }

  // 스폰 스케줄링 (점수 구간별 난이도)
  sim.spawnTimer -= dt;
  if (sim.spawnTimer <= 0) {
    const diffParams = getDifficultyParams(sim.score);
    spawnMagpie(sim, diffParams);
    const patternExtraDelay =
      sim.magpies[sim.magpies.length - 1]?.pattern === "DOUBLE_SWOOP" ? 0.22 : 0;
    const baseInterval = diffParams.spawnInterval + patternExtraDelay;
    sim.spawnTimer = baseInterval * (0.82 + Math.random() * 0.36);
  }

  // 맥파이 상태 머신 업데이트
  for (let i = sim.magpies.length - 1; i >= 0; i--) {
    const m = sim.magpies[i];
    m.wingPhase += dt * (m.phase === "FEINT_PULLBACK" ? 34 : 26);

    if (m.phase === "WARN") {
      m.warnTimer -= dt;
      m.x += (m.startX < GAME_CONFIG.width / 2 ? 45 : -45) * dt;
      if (m.warnTimer <= 0) {
        m.phase = "SWOOP";
        m.swoopProgress = 0;
      }
    } else if (m.phase === "SWOOP") {
      m.swoopProgress += dt * m.swoopSpeed;
      const t = Math.min(1, m.swoopProgress);

      const pos = sampleQuadraticBezier(
        t,
        m.startX,
        m.startY,
        m.ctrlX,
        m.ctrlY,
        m.targetX,
        m.targetY
      );
      m.x = pos.x;
      m.y = pos.y;

      if (
        m.pattern === "FEINT" &&
        m.swoopIndex === 1 &&
        t >= GAME_CONFIG.feintTriggerProgress
      ) {
        const pullDir = m.x < sim.player.x ? -1 : 1;
        m.feintPointX = clampTargetX(m.x + pullDir * 115);
        m.feintPointY = Math.max(135, m.y - 110);
        m.phase = "FEINT_PULLBACK";
        m.swoopProgress = 0;
        emitSound(sim, "FEINT");
        emitSound(sim, "CAW");
        setToast(sim, "페이크! 허공으로 꺾었습니다!");
        continue;
      }

      // 위쪽 펀치 판정
      if (sim.punch.activeTimer > 0 && !m.hitDone) {
        const punchX = sim.player.x;
        const punchY = sim.player.y - GAME_CONFIG.punchOffsetY;
        const punchDist = Math.hypot(m.x - punchX, m.y - punchY);
        if (punchDist < GAME_CONFIG.punchHitRadius) {
          m.hitDone = true;
          m.phase = "RETREAT";
          const gained = Math.round(GAME_CONFIG.punchBonus * sim.multiplier);
          sim.score += gained;
          sim.shake = 6;
          emitSound(sim, "PUNCH_HIT");
          setToast(sim, `카운터 펀치! +${gained}`);
          continue;
        }
      }

      const dist = Math.hypot(m.x - sim.player.x, m.y - sim.player.y);
      checkHitAndApplyDamage(sim, m, dist);

      if (t >= 1) {
        awardNearMiss(sim, m, dist);

        if (m.pattern === "DOUBLE_SWOOP" && m.swoopIndex === 1) {
          m.phase = "COIL_BETWEEN";
          m.coilTimer = GAME_CONFIG.doubleSwoopCoilDuration;
          emitSound(sim, "DOUBLE_SWOOP");
          setToast(sim, "연속 스우핑 주의!");
        } else {
          m.phase = "RETREAT";
        }
      }
    } else if (m.phase === "FEINT_PULLBACK") {
      m.swoopProgress += dt * (m.swoopSpeed * 1.25);
      const t = Math.min(1, m.swoopProgress);

      const nextTargetX = clampTargetX(sim.player.x + (Math.random() - 0.5) * 48);
      const nextTargetY = sim.player.y - 8;

      m.x += (m.feintPointX - m.x) * Math.min(1, dt * 7);
      m.y += (m.feintPointY - m.y) * Math.min(1, dt * 7);

      if (t >= 1) {
        m.swoopIndex = 2;
        m.phase = "SWOOP";
        configureSwoopLeg(m, m.x, m.y, nextTargetX, nextTargetY, 50);
      }
    } else if (m.phase === "COIL_BETWEEN") {
      m.coilTimer -= dt;
      const reboundDir = m.x < GAME_CONFIG.width / 2 ? 1 : -1;
      m.x = clampTargetX(m.x + reboundDir * 165 * dt);
      m.y = Math.max(150, m.y - 190 * dt);

      if (m.coilTimer <= 0) {
        m.swoopIndex = 2;
        m.phase = "SWOOP";
        const secondTargetX = clampTargetX(sim.player.x + (Math.random() - 0.5) * 60);
        const secondTargetY = sim.player.y - 8;
        configureSwoopLeg(m, m.x, m.y, secondTargetX, secondTargetY, 55);
      }
    } else if (m.phase === "RETREAT") {
      const dirX = m.x < sim.player.x ? -1 : 1;
      m.x += dirX * 260 * dt;
      m.y -= 310 * dt;

      if (m.y < -60 || m.x < -80 || m.x > GAME_CONFIG.width + 80) {
        sim.magpies.splice(i, 1);
      }
    }
  }

  const currentFloor = Math.floor(sim.score);
  if (currentFloor > sim.bestScore) {
    sim.bestScore = currentFloor;
  }

  // 10,000점 최초 달성 시 회사 도착 이벤트
  if (!sim.officeArrived && currentFloor >= GAME_CONFIG.officeGoalScore) {
    sim.officeArrived = true;
    sim.status = "ARRIVED";
    sim.magpies = [];
    emitSound(sim, "ARRIVED");

    const prevBest = loadBestScore();
    if (currentFloor > prevBest) {
      saveBestScore(currentFloor);
    }
    const lowestTopScore =
      sim.rankings.length >= GAME_CONFIG.maxRankings
        ? sim.rankings[sim.rankings.length - 1].score
        : 0;
    if (currentFloor > prevBest || currentFloor > lowestTopScore) {
      sim.isNewBest = true;
    }
  }
}
