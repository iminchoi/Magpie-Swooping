export type GameStatus = "READY" | "PLAYING" | "PAUSED" | "ARRIVED" | "GAMEOVER";

export type DisplayScaleMode = "auto" | "compact" | "large";

export type MobileControlMode = "touch" | "buttons";

export interface GameSettings {
  volume: number; // 0 ~ 100
  displayScale: DisplayScaleMode;
  mobileControl: MobileControlMode;
  screenShake: boolean;
}

export type CommuteZone = "SUBURB" | "PARK" | "EUCALYPTUS" | "DOWNTOWN" | "ENDLESS";

export type MagpiePattern = "SINGLE" | "FEINT" | "DOUBLE_SWOOP";

export type MagpiePhase =
  | "WARN"
  | "SWOOP"
  | "FEINT_PULLBACK"
  | "COIL_BETWEEN"
  | "RETREAT";

export type SoundEvent =
  | "WARN"
  | "FEINT"
  | "DOUBLE_SWOOP"
  | "DODGE_COMBO"
  | "PUNCH"
  | "PUNCH_HIT"
  | "HIT"
  | "GAME_OVER"
  | "ARRIVED"
  | "CAW";

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  radius: number;
  invuln: number;
  weaveAngle: number;
}

export interface PunchState {
  activeTimer: number;
  duration: number;
  cooldown: number;
  maxCooldown: number;
}

export interface MagpieEntity {
  id: number;
  pattern: MagpiePattern;
  phase: MagpiePhase;
  swoopIndex: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  ctrlX: number;
  ctrlY: number;
  feintPointX: number;
  feintPointY: number;
  warnTimer: number;
  coilTimer: number;
  swoopProgress: number;
  swoopSpeed: number;
  hitDone: boolean;
  nearMissChecked: boolean;
  wingPhase: number;
}

export interface CloudEntity {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
}

export interface RankingEntry {
  nickname: string;
  score: number;
}

export interface HudSnapshot {
  status: GameStatus;
  score: number;
  bestScore: number;
  hp: number;
  combo: number;
  multiplier: number;
  punchCooldown: number;
  muted: boolean;
  isNewBest: boolean;
  savedNickname: string | null;
  officeArrived: boolean;
  zone: CommuteZone;
  rankings: RankingEntry[];
}

export interface SimulationState {
  status: GameStatus;
  score: number;
  bestScore: number;
  hp: number;
  combo: number;
  multiplier: number;
  elapsed: number;
  skyTime: number;
  roadScroll: number;
  shake: number;
  toastText: string;
  toastTimer: number;
  spawnTimer: number;
  nextMagpieId: number;
  isNewBest: boolean;
  savedNickname: string | null;
  officeArrived: boolean;
  zone: CommuteZone;
  player: PlayerState;
  punch: PunchState;
  clouds: CloudEntity[];
  magpies: MagpieEntity[];
  rankings: RankingEntry[];
  pendingSounds: SoundEvent[];
}

export interface InputState {
  left: boolean;
  right: boolean;
}
