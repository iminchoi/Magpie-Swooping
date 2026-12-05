import { GAME_CONFIG } from "../constants/game";
import type { MagpieEntity, SimulationState } from "../types/game";

interface SkyStop {
  t: number;
  top: [number, number, number];
  bottom: [number, number, number];
  groundTop: [number, number, number];
  groundBottom: [number, number, number];
  cloudTint: [number, number, number];
  ambientRgb: [number, number, number];
  ambientStrength: number;
  starAlpha: number;
}

const SKY_STOPS: SkyStop[] = [
  {
    t: 0.0, // 화창한 호주 봄 아침/낮 (8~10월)
    top: [14, 145, 224],
    bottom: [196, 238, 253],
    groundTop: [108, 168, 36],
    groundBottom: [64, 108, 24],
    cloudTint: [255, 255, 255],
    ambientRgb: [255, 250, 230],
    ambientStrength: 0.04,
    starAlpha: 0,
  },
  {
    t: 0.24, // 따스한 봄 햇살 오후
    top: [26, 168, 232],
    bottom: [254, 243, 165],
    groundTop: [124, 178, 32],
    groundBottom: [72, 114, 24],
    cloudTint: [254, 249, 195],
    ambientRgb: [253, 224, 130],
    ambientStrength: 0.14,
    starAlpha: 0,
  },
  {
    t: 0.42, // 붉게 물드는 호주 노을
    top: [124, 45, 18],
    bottom: [244, 63, 94],
    groundTop: [74, 104, 24],
    groundBottom: [34, 52, 18],
    cloudTint: [253, 186, 116],
    ambientRgb: [234, 88, 12],
    ambientStrength: 0.42,
    starAlpha: 0.15,
  },
  {
    t: 0.54, // 황혼
    top: [30, 27, 75],
    bottom: [157, 23, 77],
    groundTop: [36, 58, 22],
    groundBottom: [18, 30, 14],
    cloudTint: [203, 213, 225],
    ambientRgb: [30, 27, 75],
    ambientStrength: 0.62,
    starAlpha: 0.55,
  },
  {
    t: 0.65, // 깊은 밤
    top: [2, 6, 23],
    bottom: [15, 23, 42],
    groundTop: [22, 42, 18],
    groundBottom: [10, 22, 12],
    cloudTint: [100, 116, 139],
    ambientRgb: [10, 18, 38],
    ambientStrength: 0.76,
    starAlpha: 1,
  },
  {
    t: 0.8, // 밤 후반
    top: [3, 10, 32],
    bottom: [30, 41, 59],
    groundTop: [24, 46, 20],
    groundBottom: [12, 24, 12],
    cloudTint: [148, 163, 184],
    ambientRgb: [15, 25, 48],
    ambientStrength: 0.72,
    starAlpha: 0.9,
  },
  {
    t: 0.91, // 새벽 동틀 무렵
    top: [30, 58, 138],
    bottom: [253, 186, 116],
    groundTop: [72, 112, 28],
    groundBottom: [40, 66, 20],
    cloudTint: [254, 215, 170],
    ambientRgb: [251, 146, 60],
    ambientStrength: 0.28,
    starAlpha: 0.2,
  },
  {
    t: 1.0, // 다시 아침
    top: [14, 145, 224],
    bottom: [196, 238, 253],
    groundTop: [108, 168, 36],
    groundBottom: [64, 108, 24],
    cloudTint: [255, 255, 255],
    ambientRgb: [255, 250, 230],
    ambientStrength: 0.04,
    starAlpha: 0,
  },
];

const STARS = [
  { x: 42, y: 36, r: 1.4, phase: 0.2 },
  { x: 96, y: 82, r: 1.8, phase: 1.4 },
  { x: 152, y: 44, r: 1.2, phase: 2.6 },
  { x: 210, y: 98, r: 1.6, phase: 0.8 },
  { x: 268, y: 32, r: 1.9, phase: 3.1 },
  { x: 325, y: 74, r: 1.3, phase: 1.9 },
  { x: 382, y: 42, r: 1.7, phase: 4.2 },
  { x: 438, y: 88, r: 1.5, phase: 2.1 },
  { x: 70, y: 148, r: 1.2, phase: 3.7 },
  { x: 175, y: 162, r: 1.4, phase: 0.5 },
  { x: 302, y: 138, r: 1.5, phase: 2.9 },
  { x: 420, y: 156, r: 1.3, phase: 1.1 },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

interface SampledSky {
  top: string;
  bottom: string;
  groundTop: string;
  groundBottom: string;
  cloudColor: (alpha: number) => string;
  tint: (baseRgb: [number, number, number], alpha?: number) => string;
  starAlpha: number;
}

function sampleSky(cycle: number): SampledSky {
  let prev = SKY_STOPS[0];
  let next = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (cycle >= SKY_STOPS[i].t && cycle <= SKY_STOPS[i + 1].t) {
      prev = SKY_STOPS[i];
      next = SKY_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, next.t - prev.t);
  const localT = (cycle - prev.t) / span;
  const ambientRgb: [number, number, number] = [
    lerp(prev.ambientRgb[0], next.ambientRgb[0], localT),
    lerp(prev.ambientRgb[1], next.ambientRgb[1], localT),
    lerp(prev.ambientRgb[2], next.ambientRgb[2], localT),
  ];
  const ambientStrength = lerp(prev.ambientStrength, next.ambientStrength, localT);

  return {
    top: lerpRgb(prev.top, next.top, localT),
    bottom: lerpRgb(prev.bottom, next.bottom, localT),
    groundTop: lerpRgb(prev.groundTop, next.groundTop, localT),
    groundBottom: lerpRgb(prev.groundBottom, next.groundBottom, localT),
    cloudColor: (alpha: number) => {
      const r = Math.round(lerp(prev.cloudTint[0], next.cloudTint[0], localT));
      const g = Math.round(lerp(prev.cloudTint[1], next.cloudTint[1], localT));
      const b = Math.round(lerp(prev.cloudTint[2], next.cloudTint[2], localT));
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },
    tint: (baseRgb: [number, number, number], alpha = 1) => {
      const r = Math.round(lerp(baseRgb[0], ambientRgb[0], ambientStrength));
      const g = Math.round(lerp(baseRgb[1], ambientRgb[1], ambientStrength));
      const b = Math.round(lerp(baseRgb[2], ambientRgb[2], ambientStrength));
      return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
    },
    starAlpha: lerp(prev.starAlpha, next.starAlpha, localT),
  };
}

function drawDistantHills(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  sky: SampledSky
): void {
  // 지평선 위 은은한 봄 햇살 안개
  const hazeGrad = ctx.createLinearGradient(0, horizonY - 48, 0, horizonY);
  hazeGrad.addColorStop(0, sky.tint([255, 251, 235], 0));
  hazeGrad.addColorStop(1, sky.tint([255, 248, 224], 0.22));
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(0, horizonY - 48, GAME_CONFIG.width, 48);

  // 원경 호주 부시랜드 구릉 (저대비로 차분하게)
  ctx.fillStyle = sky.tint([126, 162, 140]);
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.quadraticCurveTo(105, horizonY - 34, 225, horizonY - 14);
  ctx.quadraticCurveTo(355, horizonY + 2, 480, horizonY - 26);
  ctx.lineTo(GAME_CONFIG.width, horizonY);
  ctx.closePath();
  ctx.fill();

  // 중경 부드러운 녹음 능선
  ctx.fillStyle = sky.tint([92, 134, 78]);
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.quadraticCurveTo(85, horizonY - 18, 185, horizonY - 7);
  ctx.quadraticCurveTo(300, horizonY - 16, 480, horizonY - 12);
  ctx.lineTo(GAME_CONFIG.width, horizonY);
  ctx.closePath();
  ctx.fill();
}

function drawGroundAndPath(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  sky: SampledSky
): void {
  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, GAME_CONFIG.height);
  groundGrad.addColorStop(0, sky.groundTop);
  groundGrad.addColorStop(1, sky.groundBottom);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, GAME_CONFIG.width, GAME_CONFIG.height - horizonY);

  // 호주 공원 사암 산책로 (눈이 편안하도록 부드러운 저대비 톤)
  const cx = GAME_CONFIG.width / 2;
  const pathGrad = ctx.createLinearGradient(0, horizonY, 0, GAME_CONFIG.height);
  pathGrad.addColorStop(0, sky.tint([206, 184, 144], 0.82));
  pathGrad.addColorStop(1, sky.tint([176, 146, 104], 0.88));

  ctx.fillStyle = pathGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 38, horizonY);
  ctx.lineTo(cx + 38, horizonY);
  ctx.quadraticCurveTo(cx + 90, horizonY + 95, cx + 142, GAME_CONFIG.height);
  ctx.lineTo(cx - 142, GAME_CONFIG.height);
  ctx.quadraticCurveTo(cx - 90, horizonY + 95, cx - 38, horizonY);
  ctx.closePath();
  ctx.fill();
}

function drawCanopyBlobs(
  ctx: CanvasRenderingContext2D,
  blobs: Array<{ dx: number; dy: number; rx: number; ry: number; color: [number, number, number] }>,
  sky: SampledSky,
  sway: number
): void {
  for (const b of blobs) {
    ctx.fillStyle = sky.tint(b.color);
    ctx.beginPath();
    ctx.ellipse(b.dx + sway, b.dy, b.rx, b.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEucalyptusTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  withNest: boolean,
  sky: SampledSky,
  sway: number
): void {
  const dir = side === "left" ? 1 : -1;
  const isLeft = side === "left";
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  // 바닥 접지 그림자
  ctx.fillStyle = sky.tint([24, 46, 16], 0.24);
  ctx.beginPath();
  ctx.ellipse(8, 8, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 유칼립투스(검트리) 회백색 기둥 + 뿌리 퍼짐
  const topY = isLeft ? -246 : -230;
  ctx.fillStyle = sky.tint([212, 206, 194]);
  ctx.beginPath();
  ctx.moveTo(-16, 12);
  ctx.quadraticCurveTo(-10, -10, -9, -45);
  ctx.bezierCurveTo(-11, -110, -2, -175, -5 + sway * 0.12, topY);
  ctx.lineTo(12 + sway * 0.12, topY);
  ctx.bezierCurveTo(15, -170, 7, -105, 13, -40);
  ctx.quadraticCurveTo(16, -6, 24, 12);
  ctx.closePath();
  ctx.fill();

  // 기둥 음영면
  ctx.fillStyle = sky.tint([172, 164, 150], 0.48);
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.bezierCurveTo(5, -90, 11, -165, 6 + sway * 0.12, topY);
  ctx.lineTo(12 + sway * 0.12, topY);
  ctx.bezierCurveTo(15, -170, 7, -105, 13, -40);
  ctx.quadraticCurveTo(16, -6, 24, 12);
  ctx.closePath();
  ctx.fill();

  // 벗겨진 껍질 결 디테일
  ctx.strokeStyle = sky.tint([142, 126, 108], 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-1, -22);
  ctx.quadraticCurveTo(-3, -62, 2, -104);
  ctx.moveTo(4, -132);
  ctx.quadraticCurveTo(7, -168, 3, -200);
  ctx.stroke();

  // 안쪽으로 뻗은 가지 (시야를 가리지 않게 절제된 길이)
  ctx.strokeStyle = sky.tint([192, 184, 170]);
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(6, topY + 80);
  ctx.quadraticCurveTo(24, topY + 50, 48 + sway * 0.35, topY + 26);
  ctx.moveTo(4, topY + 32);
  ctx.quadraticCurveTo(20, topY + 4, 38 + sway * 0.4, topY - 22);
  ctx.stroke();

  // 까치 둥지 (왼쪽 위 가지에만 은은한 번식기 포인트)
  if (withNest) {
    const nx = 30 + sway * 0.25;
    const ny = topY + 46;
    ctx.fillStyle = sky.tint([106, 56, 24]);
    ctx.beginPath();
    ctx.ellipse(nx, ny, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sky.tint([72, 38, 16]);
    ctx.beginPath();
    ctx.ellipse(nx, ny - 1.8, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 은록색 유칼립투스 잎 수관 (양옆 프레임 역할만 하도록 컴팩트하게)
  const canopyBlobs: Array<{
    dx: number;
    dy: number;
    rx: number;
    ry: number;
    color: [number, number, number];
  }> = isLeft
    ? [
        { dx: 8, dy: topY - 6, rx: 40, ry: 22, color: [66, 106, 70] },
        { dx: 44, dy: topY + 14, rx: 28, ry: 16, color: [76, 118, 78] },
        { dx: 28, dy: topY - 26, rx: 34, ry: 20, color: [92, 136, 90] },
        { dx: 4, dy: topY - 30, rx: 30, ry: 18, color: [102, 146, 98] },
        { dx: 24, dy: topY - 38, rx: 24, ry: 13, color: [120, 164, 114] },
      ]
    : [
        { dx: 10, dy: topY - 4, rx: 38, ry: 22, color: [64, 104, 68] },
        { dx: 42, dy: topY + 12, rx: 28, ry: 17, color: [76, 118, 78] },
        { dx: 24, dy: topY - 28, rx: 32, ry: 20, color: [94, 138, 92] },
        { dx: 6, dy: topY - 24, rx: 28, ry: 17, color: [108, 152, 104] },
        { dx: 30, dy: topY - 38, rx: 22, ry: 13, color: [122, 166, 116] },
      ];

  drawCanopyBlobs(ctx, canopyBlobs, sky, sway * 0.55);

  ctx.restore();
}

function drawReadyTitleMagpies(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  horizonY: number,
  sky: SampledSky
): void {
  const phase = (sim.clouds[0]?.x ?? 0) * 0.04;

  // 1) 오른쪽 유칼립투스 나무 수관 위에서 내려다보는 맥파이 실루엣
  ctx.save();
  ctx.translate(GAME_CONFIG.width - 42, horizonY - 122);
  ctx.fillStyle = sky.tint([15, 23, 42]);
  // 꼬리
  ctx.beginPath();
  ctx.moveTo(6, 2);
  ctx.lineTo(18, 9);
  ctx.lineTo(14, 11);
  ctx.lineTo(4, 5);
  ctx.closePath();
  ctx.fill();
  // 몸통 & 머리 (왼쪽 아래 플레이어를 응시)
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 5.5, 0.28, 0, Math.PI * 2);
  ctx.arc(-8, -5, 4.4, 0, Math.PI * 2);
  ctx.fill();
  // 부리
  ctx.beginPath();
  ctx.moveTo(-11, -5.5);
  ctx.lineTo(-16.5, -3.5);
  ctx.lineTo(-11, -2.5);
  ctx.closePath();
  ctx.fill();
  // 호주까치 특유의 등쪽 흰 깃털 포인트
  ctx.fillStyle = sky.tint([241, 245, 249], 0.9);
  ctx.beginPath();
  ctx.ellipse(1.5, -2.2, 4.5, 2.0, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2) 먼 중상단 하늘을 천천히 활공하는 맥파이 실루엣
  const glideX = 338 + Math.sin(phase * 0.5) * 14;
  const glideY = 216 + Math.cos(phase * 0.8) * 4;
  const wingLift = Math.sin(phase * 1.4) * 2.2;

  ctx.save();
  ctx.translate(glideX, glideY);
  ctx.fillStyle = sky.tint([15, 23, 42], 0.82);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-9, -6 - wingLift, -18, -2 - wingLift * 0.6);
  ctx.quadraticCurveTo(-8, -1, 0, 2.5);
  ctx.quadraticCurveTo(8, -1, 18, -2 - wingLift * 0.6);
  ctx.quadraticCurveTo(9, -6 - wingLift, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
  const horizonY = Math.floor(GAME_CONFIG.height * 0.68);
  const cycle = (sim.skyTime % GAME_CONFIG.skyCycleSeconds) / GAME_CONFIG.skyCycleSeconds;
  const sky = sampleSky(cycle);

  // 하늘 그라데이션
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, sky.top);
  skyGrad.addColorStop(1, sky.bottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, GAME_CONFIG.width, horizonY);

  // 밤하늘 별 반짝임
  if (sky.starAlpha > 0.02) {
    for (const s of STARS) {
      const twinkle = 0.55 + 0.45 * Math.sin(sim.skyTime * 2.6 + s.phase);
      ctx.fillStyle = `rgba(248, 250, 252, ${sky.starAlpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 태양 (낮 ~ 노을: cycle 0.0 ~ 0.48)
  if (cycle < 0.48) {
    const sunProg = cycle / 0.48;
    const sunX = 70 + sunProg * (GAME_CONFIG.width - 140);
    const sunY = 210 - Math.sin(sunProg * Math.PI) * 145;
    const sunColor = cycle > 0.28 ? "rgba(251, 146, 60, 0.92)" : "rgba(254, 240, 138, 0.92)";
    const haloColor = cycle > 0.28 ? "rgba(244, 63, 94, 0.25)" : "rgba(254, 240, 138, 0.25)";

    ctx.fillStyle = haloColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // 달 (밤 ~ 새벽: cycle 0.52 ~ 0.94)
  if (cycle >= 0.52 && cycle <= 0.94) {
    const moonProg = (cycle - 0.52) / 0.42;
    const moonX = 80 + moonProg * (GAME_CONFIG.width - 160);
    const moonY = 205 - Math.sin(moonProg * Math.PI) * 135;
    const moonAlpha = Math.sin(moonProg * Math.PI);

    ctx.save();
    ctx.globalAlpha = Math.min(1, moonAlpha * 1.4);

    ctx.fillStyle = "rgba(226, 232, 240, 0.2)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 20, 0, Math.PI * 2);
    ctx.fill();

    // 달 분화구 디테일
    ctx.fillStyle = "rgba(202, 138, 4, 0.22)";
    ctx.beginPath();
    ctx.arc(moonX - 6, moonY - 4, 4, 0, Math.PI * 2);
    ctx.arc(moonX + 6, moonY + 5, 3, 0, Math.PI * 2);
    ctx.arc(moonX + 3, moonY - 8, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 움직이는 구름 (타이틀 READY 화면에서는 상단 텍스트와 겹치지 않도록 중간 하늘로 내리고 은은하게 처리)
  const isReady = sim.status === "READY";
  for (const c of sim.clouds) {
    const cloudY = isReady ? 196 + (c.y - 60) * 1.05 : c.y;
    const cloudOpacity = isReady ? c.opacity * 0.55 : c.opacity;
    ctx.save();
    ctx.translate(c.x, cloudY);
    ctx.scale(c.scale, c.scale);
    ctx.fillStyle = sky.cloudColor(cloudOpacity);
    ctx.beginPath();
    ctx.arc(-20, 4, 16, 0, Math.PI * 2);
    ctx.arc(0, -4, 22, 0, Math.PI * 2);
    ctx.arc(22, 2, 17, 0, Math.PI * 2);
    ctx.arc(38, 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 원경 호주 부시랜드 구릉
  drawDistantHills(ctx, horizonY, sky);

  // 잔디 바닥 & 호주 공원 사암 산책로
  drawGroundAndPath(ctx, horizonY, sky);

  // 화면 양쪽 끝을 차분하게 감싸는 유칼립투스 나무 2그루 (왼쪽 위 가지에 까치 둥지)
  const leftSway = Math.sin(sim.skyTime * 1.2) * 1.8;
  const rightSway = Math.sin(sim.skyTime * 1.05 + 1.4) * 1.8;

  drawEucalyptusTree(ctx, 4, horizonY + 114, "left", 0.96, true, sky, leftSway);
  drawEucalyptusTree(
    ctx,
    GAME_CONFIG.width - 4,
    horizonY + 120,
    "right",
    0.94,
    false,
    sky,
    rightSway
  );

  // 타이틀 화면 전용 맥파이 실루엣 (미니멀 시네마틱 톤 유지)
  if (isReady) {
    drawReadyTitleMagpies(ctx, sim, horizonY, sky);
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
  const { player, punch } = sim;
  const isPunching = punch.activeTimer > 0;
  const punchProgress = isPunching ? 1 - punch.activeTimer / punch.duration : 0;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.weaveAngle);

  if (player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // 상체 재킷 (어깨 라인 + 칼라/지퍼 디테일)
  const jacketGrad = ctx.createLinearGradient(0, 18, 0, 115);
  jacketGrad.addColorStop(0, "#334155");
  jacketGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = jacketGrad;
  ctx.beginPath();
  ctx.roundRect(-40, 20, 80, 96, 24);
  ctx.fill();
  ctx.strokeStyle = "#020617";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 목 & 가슴 깃 포인트
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(-14, 21);
  ctx.lineTo(0, 38);
  ctx.lineTo(14, 21);
  ctx.closePath();
  ctx.fill();

  // 중앙 지퍼 라인
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(0, 112);
  ctx.stroke();

  // 왼팔 (가드 자세)
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(-46, 26, 16, 46, 8);
  ctx.fill();
  ctx.fillStyle = "#fed7aa";
  ctx.beginPath();
  ctx.arc(-38, 72, 8, 0, Math.PI * 2);
  ctx.fill();

  // 오른팔 (평소 가드, 펀치 시 위로 뻗음)
  if (!isPunching) {
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.roundRect(30, 26, 16, 46, 8);
    ctx.fill();
    ctx.fillStyle = "#fed7aa";
    ctx.beginPath();
    ctx.arc(38, 72, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 목 그림자
  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.roundRect(-9, 13, 18, 14, 6);
  ctx.fill();

  // 귀 (앞모습 좌우)
  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.arc(-22, 1, 5, 0, Math.PI * 2);
  ctx.arc(22, 1, 5, 0, Math.PI * 2);
  ctx.fill();

  // 얼굴
  ctx.fillStyle = "#fed7aa";
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c2410c";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 입 (결연한 표정)
  ctx.strokeStyle = "#7c2d12";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (isPunching) {
    ctx.arc(0, 12, 4, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-5, 12);
    ctx.lineTo(5, 11);
  }
  ctx.stroke();

  // 흰색 헬멧 (입체 하이라이트 + 통풍구)
  const helmetGrad = ctx.createLinearGradient(-16, -28, 16, 0);
  helmetGrad.addColorStop(0, "#ffffff");
  helmetGrad.addColorStop(0.65, "#f1f5f9");
  helmetGrad.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = helmetGrad;
  ctx.beginPath();
  ctx.ellipse(0, -6, 25, 21, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // 헬멧 통풍구 디테일
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(-10, -23, 5, 9, 2);
  ctx.roundRect(5, -23, 5, 9, 2);
  ctx.fill();

  // 헬멧 광택 하이라이트
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-6, -12, 12, Math.PI * 1.15, Math.PI * 1.55);
  ctx.stroke();

  // 선글라스 (앞모습 스포츠 고글형 + 반사광)
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(-19, -6, 17, 9, 3);
  ctx.roundRect(2, -6, 17, 9, 3);
  ctx.fill();
  ctx.fillRect(-3, -4, 6, 3);

  // 선글라스 렌즈 반사광
  ctx.strokeStyle = "rgba(186, 230, 253, 0.7)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-15, -4);
  ctx.lineTo(-11, 1);
  ctx.moveTo(6, -4);
  ctx.lineTo(10, 1);
  ctx.stroke();

  // 위쪽 펀치 리디자인 (어깨에서 뻗어 나가는 팔 + 복싱 글러브 + 충격파)
  if (isPunching) {
    const ext = Math.sin(punchProgress * Math.PI);
    const fistY = -36 - ext * 44;
    const fistX = 10 - ext * 6;

    // 뻗어 오르는 스피드 라인
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fistX - 16, fistY + 34);
    ctx.lineTo(fistX - 14, fistY + 6);
    ctx.moveTo(fistX + 16, fistY + 34);
    ctx.lineTo(fistX + 14, fistY + 6);
    ctx.stroke();

    // 충격파 초승달 아크 (2겹)
    ctx.strokeStyle = "rgba(250, 204, 21, 0.9)";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(fistX, fistY - 6, 28, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fistX, fistY - 12, 34, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();

    // 뻗은 팔 (소매 + 팔뚝)
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(fistX + 4, fistY + 36);
    ctx.stroke();

    ctx.strokeStyle = "#fed7aa";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(fistX + 4, fistY + 36);
    ctx.lineTo(fistX, fistY + 12);
    ctx.stroke();

    // 손목 테이핑 커프
    ctx.fillStyle = "#f8fafc";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(fistX - 8, fistY + 8, 16, 9, 3);
    ctx.fill();
    ctx.stroke();

    // 빨간 복싱 글러브
    const gloveGrad = ctx.createRadialGradient(fistX - 4, fistY - 4, 2, fistX, fistY, 17);
    gloveGrad.addColorStop(0, "#f87171");
    gloveGrad.addColorStop(0.55, "#ef4444");
    gloveGrad.addColorStop(1, "#991b1b");
    ctx.fillStyle = gloveGrad;
    ctx.beginPath();
    ctx.ellipse(fistX, fistY, 15, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 엄지 부분
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.ellipse(fistX - 11, fistY + 3, 5, 7, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 글러브 광택
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.ellipse(fistX - 4, fistY - 6, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMagpie(ctx: CanvasRenderingContext2D, m: MagpieEntity): void {
  ctx.save();
  ctx.translate(m.x, m.y);

  const flap = Math.sin(m.wingPhase) * 14;

  // 날개
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(-18, flap * 0.5, 18, 7, -0.35, 0, Math.PI * 2);
  ctx.ellipse(18, flap * 0.5, 18, 7, 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(-22, flap * 0.5 - 2, 8, 4);
  ctx.fillRect(14, flap * 0.5 - 2, 8, 4);

  // 몸통
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.ellipse(0, 2, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 부리
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.moveTo(-4, 15);
  ctx.lineTo(4, 15);
  ctx.lineTo(0, 26);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  if (m.phase === "WARN") {
    ctx.save();
    ctx.strokeStyle =
      m.pattern === "DOUBLE_SWOOP"
        ? "rgba(249, 115, 22, 0.7)"
        : m.pattern === "FEINT"
          ? "rgba(168, 85, 247, 0.7)"
          : "rgba(239, 68, 68, 0.55)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.targetX, m.targetY);
    ctx.stroke();

    ctx.fillStyle =
      m.pattern === "DOUBLE_SWOOP"
        ? "#fb923c"
        : m.pattern === "FEINT"
          ? "#c084fc"
          : "#ef4444";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    const badge =
      m.pattern === "DOUBLE_SWOOP" ? "2X !" : m.pattern === "FEINT" ? "FEINT !" : "!";
    ctx.fillText(badge, m.x, m.y - 24);
    ctx.restore();
  }
}

export function renderSimulation(ctx: CanvasRenderingContext2D, sim: SimulationState): void {
  ctx.save();

  if (sim.shake > 0) {
    ctx.translate((Math.random() - 0.5) * sim.shake, (Math.random() - 0.5) * sim.shake);
  }

  ctx.clearRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);
  drawBackground(ctx, sim);
  drawPlayer(ctx, sim);

  for (const magpie of sim.magpies) {
    drawMagpie(ctx, magpie);
  }

  if (sim.toastTimer > 0 && sim.toastText) {
    ctx.fillStyle = "#facc15";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(sim.toastText, GAME_CONFIG.width / 2, 70);
  }

  ctx.restore();
}
