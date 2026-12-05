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
  nightGlow: number;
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
    nightGlow: 0,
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
    nightGlow: 0,
  },
  {
    t: 0.42, // 붉게 물드는 호주 노을
    top: [118, 46, 32],
    bottom: [244, 102, 92],
    groundTop: [76, 98, 32],
    groundBottom: [38, 52, 22],
    cloudTint: [253, 186, 116],
    ambientRgb: [196, 86, 52],
    ambientStrength: 0.34,
    starAlpha: 0.15,
    nightGlow: 0.45,
  },
  {
    t: 0.54, // 황혼
    top: [30, 27, 75],
    bottom: [142, 34, 82],
    groundTop: [36, 54, 26],
    groundBottom: [18, 28, 16],
    cloudTint: [203, 213, 225],
    ambientRgb: [30, 27, 75],
    ambientStrength: 0.58,
    starAlpha: 0.55,
    nightGlow: 0.82,
  },
  {
    t: 0.65, // 깊은 밤
    top: [4, 10, 28],
    bottom: [18, 28, 52],
    groundTop: [22, 40, 22],
    groundBottom: [10, 20, 14],
    cloudTint: [100, 116, 139],
    ambientRgb: [12, 20, 42],
    ambientStrength: 0.72,
    starAlpha: 1,
    nightGlow: 1,
  },
  {
    t: 0.8, // 밤 후반
    top: [6, 14, 36],
    bottom: [30, 41, 59],
    groundTop: [24, 44, 24],
    groundBottom: [12, 24, 14],
    cloudTint: [148, 163, 184],
    ambientRgb: [15, 25, 48],
    ambientStrength: 0.68,
    starAlpha: 0.9,
    nightGlow: 0.95,
  },
  {
    t: 0.91, // 새벽 동틀 무렵
    top: [30, 58, 138],
    bottom: [253, 186, 116],
    groundTop: [72, 112, 28],
    groundBottom: [40, 66, 20],
    cloudTint: [254, 215, 170],
    ambientRgb: [245, 152, 74],
    ambientStrength: 0.25,
    starAlpha: 0.2,
    nightGlow: 0.3,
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
    nightGlow: 0,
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
  nightGlow: number;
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
    nightGlow: lerp(prev.nightGlow, next.nightGlow, localT),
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

function drawOfficeSkyline(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  horizonY: number,
  sky: SampledSky
): void {
  const progress = Math.min(1, sim.score / GAME_CONFIG.officeGoalScore);
  // 20% 이후부터 지평선 너머로 호주 도심/회사 빌딩 스카이라인이 서서히 다가옴
  if (progress < 0.2) return;

  const t = Math.min(1, (progress - 0.2) / 0.8);
  const scale = 0.28 + t * 0.82;
  const alpha = Math.min(1, t * 1.45);
  const cx = GAME_CONFIG.width / 2;

  const buildings: Array<{
    dx: number;
    w: number;
    h: number;
    shade: [number, number, number];
    isMain?: boolean;
    spire?: boolean;
  }> = [
    { dx: -178, w: 30, h: 54, shade: [104, 122, 142] },
    { dx: -144, w: 32, h: 72, shade: [92, 112, 134] },
    { dx: -108, w: 28, h: 58, shade: [112, 130, 148] },
    { dx: -74, w: 34, h: 86, shade: [88, 108, 130] },
    { dx: -38, w: 28, h: 64, shade: [116, 134, 152] },
    { dx: -4, w: 42, h: 106, shade: [78, 98, 122], isMain: true },
    { dx: 40, w: 32, h: 78, shade: [98, 118, 138], spire: true },
    { dx: 76, w: 28, h: 62, shade: [114, 132, 150] },
    { dx: 112, w: 34, h: 82, shade: [90, 110, 132] },
    { dx: 150, w: 30, h: 56, shade: [106, 124, 144] },
  ];

  ctx.save();
  ctx.globalAlpha = alpha;
  for (const b of buildings) {
    const bw = b.w * scale;
    const bh = b.h * scale;
    const bx = cx + b.dx * scale - bw / 2;
    const by = horizonY - bh + 4;

    ctx.fillStyle = sky.tint(b.shade);
    ctx.fillRect(bx, by, bw, bh);

    if (b.spire) {
      ctx.fillStyle = sky.tint([128, 146, 166]);
      ctx.fillRect(bx + bw / 2 - 1.5, by - 16 * scale, 3, 16 * scale);
    }

    // 빌딩 창문 패턴 (노을/밤에는 따뜻한 사무실 불빛)
    const cols = b.isMain ? 4 : 3;
    const rows = Math.max(2, Math.floor(bh / (11 * scale + 3)));
    const winColor =
      sky.nightGlow > 0.25
        ? `rgba(254, 240, 138, ${0.32 + sky.nightGlow * 0.58})`
        : sky.tint([186, 214, 236], 0.45);
    ctx.fillStyle = winColor;

    const padX = Math.max(2, bw * 0.14);
    const gapX = (bw - padX * 2) / cols;
    const winW = Math.max(1.5, gapX * 0.55);
    const winH = Math.max(2, 4.2 * scale);

    for (let r = 0; r < rows; r++) {
      const wy = by + 6 * scale + r * (winH + 3.5 * scale);
      if (wy + winH > horizonY - 2) break;
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(bx + padX + c * gapX, wy, winW, winH);
      }
    }

    // 70% 이상 근접 시 메인 회사 옥상에 OFFICE 간판 표시
    if (b.isMain && t > 0.55) {
      const signAlpha = Math.min(1, (t - 0.55) / 0.25);
      ctx.save();
      ctx.globalAlpha = alpha * signAlpha;
      const signW = 36 * scale;
      const signH = 11 * scale;
      const sx = bx + bw / 2 - signW / 2;
      const sy = by - signH - 2;
      ctx.fillStyle = sky.tint([15, 23, 42]);
      ctx.beginPath();
      ctx.roundRect(sx, sy, signW, signH, 2.5);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.font = `bold ${Math.max(6, Math.round(7.5 * scale))}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OFFICE", bx + bw / 2, sy + signH / 2 + 0.5);
      ctx.restore();
    }
  }

  // 호주 도심 상징: 지평선 우측 하버 쪽에 미니멀한 오페라 하우스 돛 실루엣
  if (t > 0.5) {
    const opScale = scale * 0.9;
    const ox = cx + 72 * scale;
    const oy = horizonY + 2;
    ctx.fillStyle = sky.tint([244, 241, 234]);
    ctx.beginPath();
    ctx.moveTo(ox - 24 * opScale, oy);
    ctx.quadraticCurveTo(ox - 16 * opScale, oy - 24 * opScale, ox - 4 * opScale, oy);
    ctx.moveTo(ox - 10 * opScale, oy);
    ctx.quadraticCurveTo(ox + 2 * opScale, oy - 30 * opScale, ox + 16 * opScale, oy);
    ctx.moveTo(ox + 8 * opScale, oy);
    ctx.quadraticCurveTo(ox + 18 * opScale, oy - 20 * opScale, ox + 28 * opScale, oy);
    ctx.fill();
  }

  ctx.restore();
}

function drawEucalyptusForestBackdrop(
  ctx: CanvasRenderingContext2D,
  horizonY: number,
  sky: SampledSky
): void {
  // 유칼립투스 숲길 전용: 양옆으로 하늘 높이 뻗은 원경 숲 벽 (중앙 시야는 비워둠)
  const drawWallSide = (isLeft: boolean) => {
    const baseX = isLeft ? 0 : GAME_CONFIG.width;
    const dir = isLeft ? 1 : -1;

    // 짙은 숲 안개 수관 벽
    ctx.fillStyle = sky.tint([48, 86, 52], 0.72);
    ctx.beginPath();
    ctx.moveTo(baseX, horizonY + 4);
    ctx.lineTo(baseX, 46);
    ctx.quadraticCurveTo(baseX + dir * 92, 68, baseX + dir * 136, 170);
    ctx.quadraticCurveTo(baseX + dir * 158, 285, baseX + dir * 168, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // 원경 수직 유칼립투스 기둥 실루엣들
    const trunks = [18, 42, 68, 96, 124, 148];
    for (let i = 0; i < trunks.length; i++) {
      const tx = baseX + dir * trunks[i];
      const topY = 72 + i * 24;
      const w = 6.5 - i * 0.6;
      // 상단 회백색 기둥
      ctx.fillStyle = sky.tint([186, 184, 174], 0.42 - i * 0.04);
      ctx.fillRect(tx - w / 2, topY, w, horizonY - topY);
      // 하단 짙은 갈색 껍질
      ctx.fillStyle = sky.tint([92, 66, 46], 0.45 - i * 0.04);
      ctx.fillRect(tx - w / 2, horizonY - 58 + i * 5, w, 58 - i * 5);
    }
  };

  drawWallSide(true);
  drawWallSide(false);
}

function drawGroundAndPath(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  horizonY: number,
  sky: SampledSky
): void {
  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, GAME_CONFIG.height);
  groundGrad.addColorStop(0, sky.groundTop);
  groundGrad.addColorStop(1, sky.groundBottom);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, GAME_CONFIG.width, GAME_CONFIG.height - horizonY);

  // 구간별 지반 차별화
  if (sim.zone === "PARK") {
    // 호주 공원: 화사한 연두빛 잔디 + 왼쪽 공원 연못/호수 (사진 #1, #2 고증)
    ctx.fillStyle = sky.tint([134, 198, 48], 0.28);
    ctx.fillRect(0, horizonY, GAME_CONFIG.width, GAME_CONFIG.height - horizonY);

    // 왼쪽 공원 연못 (부드러운 석축 테두리 + 하늘빛 수면)
    ctx.fillStyle = sky.tint([208, 196, 174]);
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 12);
    ctx.quadraticCurveTo(126, horizonY + 28, 108, horizonY + 72);
    ctx.quadraticCurveTo(92, horizonY + 110, 0, horizonY + 128);
    ctx.closePath();
    ctx.fill();

    const waterGrad = ctx.createLinearGradient(0, horizonY + 14, 0, horizonY + 122);
    waterGrad.addColorStop(0, sky.tint([86, 148, 184]));
    waterGrad.addColorStop(1, sky.tint([58, 108, 138]));
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 15);
    ctx.quadraticCurveTo(118, horizonY + 30, 102, horizonY + 70);
    ctx.quadraticCurveTo(86, horizonY + 106, 0, horizonY + 122);
    ctx.closePath();
    ctx.fill();

    // 수면 잔물결 하이라이트
    ctx.strokeStyle = sky.tint([224, 242, 254], 0.42);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(16, horizonY + 42);
    ctx.lineTo(62, horizonY + 42);
    ctx.moveTo(28, horizonY + 64);
    ctx.lineTo(84, horizonY + 64);
    ctx.moveTo(12, horizonY + 88);
    ctx.lineTo(54, horizonY + 88);
    ctx.stroke();
  } else if (sim.zone === "EUCALYPTUS") {
    // 유칼립투스 숲길: 그늘진 짙은 부시랜드 바닥
    ctx.fillStyle = sky.tint([24, 50, 22], 0.36);
    ctx.fillRect(0, horizonY, GAME_CONFIG.width, GAME_CONFIG.height - horizonY);
  } else if (sim.zone === "DOWNTOWN" || sim.zone === "ENDLESS") {
    // 도심 출근길: 잔디 대신 도심 콘크리트 인도(Sidewalk)
    const sidewalkGrad = ctx.createLinearGradient(0, horizonY, 0, GAME_CONFIG.height);
    sidewalkGrad.addColorStop(0, sky.tint([154, 162, 172]));
    sidewalkGrad.addColorStop(1, sky.tint([116, 124, 136]));
    ctx.fillStyle = sidewalkGrad;
    ctx.fillRect(0, horizonY, GAME_CONFIG.width, GAME_CONFIG.height - horizonY);
  }

  // 구간별 도로 재질/색감
  const cx = GAME_CONFIG.width / 2;
  let roadTopRgb: [number, number, number] = [196, 188, 172];
  let roadBottomRgb: [number, number, number] = [164, 154, 138];
  let dashAlpha = 0.48;
  let edgeAlpha = 0.28;

  if (sim.zone === "PARK") {
    roadTopRgb = [214, 194, 156];
    roadBottomRgb = [184, 158, 118];
  } else if (sim.zone === "EUCALYPTUS") {
    // 사진 #3, #4의 숲속 아스팔트/자갈길
    roadTopRgb = [148, 154, 150];
    roadBottomRgb = [108, 114, 112];
    dashAlpha = 0.62;
    edgeAlpha = 0.4;
  } else if (sim.zone === "DOWNTOWN" || sim.zone === "ENDLESS") {
    roadTopRgb = [98, 108, 122];
    roadBottomRgb = [68, 76, 90];
    dashAlpha = 0.68;
    edgeAlpha = 0.5;
  }

  const pathGrad = ctx.createLinearGradient(0, horizonY, 0, GAME_CONFIG.height);
  pathGrad.addColorStop(0, sky.tint(roadTopRgb, 0.94));
  pathGrad.addColorStop(1, sky.tint(roadBottomRgb, 0.96));

  ctx.fillStyle = pathGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 38, horizonY);
  ctx.lineTo(cx + 38, horizonY);
  ctx.quadraticCurveTo(cx + 90, horizonY + 95, cx + 142, GAME_CONFIG.height);
  ctx.lineTo(cx - 142, GAME_CONFIG.height);
  ctx.quadraticCurveTo(cx - 90, horizonY + 95, cx - 38, horizonY);
  ctx.closePath();
  ctx.fill();

  // 도심 연석(Curb) 경계선
  if (sim.zone === "DOWNTOWN" || sim.zone === "ENDLESS") {
    ctx.strokeStyle = sky.tint([203, 213, 225], 0.55);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - 38, horizonY);
    ctx.quadraticCurveTo(cx - 90, horizonY + 95, cx - 142, GAME_CONFIG.height);
    ctx.moveTo(cx + 38, horizonY);
    ctx.quadraticCurveTo(cx + 90, horizonY + 95, cx + 142, GAME_CONFIG.height);
    ctx.stroke();
  }

  // 자전거 도로 양옆 차선
  ctx.strokeStyle = sky.tint([248, 250, 252], edgeAlpha);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 34, horizonY + 2);
  ctx.quadraticCurveTo(cx - 84, horizonY + 95, cx - 134, GAME_CONFIG.height);
  ctx.moveTo(cx + 34, horizonY + 2);
  ctx.quadraticCurveTo(cx + 84, horizonY + 95, cx + 134, GAME_CONFIG.height);
  ctx.stroke();

  // 앞으로 달리는 속도감을 주는 중앙 도로 점선 (원근 스크롤)
  const roadHeight = GAME_CONFIG.height - horizonY;
  const dashCount = 6;
  const scrollFrac = sim.roadScroll % 1;
  ctx.fillStyle =
    sim.zone === "DOWNTOWN" || sim.zone === "ENDLESS"
      ? sky.tint([250, 204, 21], dashAlpha)
      : sky.tint([254, 249, 232], dashAlpha);

  for (let i = 0; i < dashCount; i++) {
    const t0 = (i + scrollFrac) / dashCount;
    const t1 = Math.min(1, t0 + 0.085);
    const p0 = t0 * t0;
    const p1 = t1 * t1;
    const y0 = horizonY + p0 * roadHeight;
    const y1 = horizonY + p1 * roadHeight;
    if (y1 <= y0 + 1) continue;

    const w0 = 1.4 + p0 * 4.2;
    const w1 = 1.4 + p1 * 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - w0 / 2, y0);
    ctx.lineTo(cx + w0 / 2, y0);
    ctx.lineTo(cx + w1 / 2, y1);
    ctx.lineTo(cx - w1 / 2, y1);
    ctx.closePath();
    ctx.fill();
  }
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

function drawSuburbanHouse(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  variant: number,
  sky: SampledSky
): void {
  const dir = side === "left" ? 1 : -1;
  const v = ((variant % 4) + 4) % 4;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  const winColor =
    sky.nightGlow > 0.2
      ? `rgba(254, 240, 138, ${0.46 + sky.nightGlow * 0.5})`
      : sky.tint([186, 218, 240], 0.88);
  const frameColor = sky.tint([241, 245, 249], 0.9);

  // 바닥 접지 그림자
  ctx.fillStyle = sky.tint([20, 40, 16], 0.24);
  ctx.beginPath();
  ctx.ellipse(-28, 8, 78, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (v === 0) {
    // 1) 호주 클래식 붉은 벽돌 + 테라코타 기와 방갈로 (베란다 포함)
    ctx.fillStyle = sky.tint([188, 126, 98]);
    ctx.fillRect(-92, -104, 118, 106);
    // 벽돌 미세 음영
    ctx.fillStyle = sky.tint([162, 104, 78], 0.45);
    ctx.fillRect(-92, -104, 34, 106);

    // 굴뚝
    ctx.fillStyle = sky.tint([156, 98, 74]);
    ctx.fillRect(-58, -152, 14, 34);

    // 테라코타 박공 지붕 + 처마 흰 트림
    ctx.fillStyle = sky.tint([182, 86, 62]);
    ctx.beginPath();
    ctx.moveTo(-102, -100);
    ctx.lineTo(-34, -158);
    ctx.lineTo(36, -100);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-102, -100);
    ctx.lineTo(-34, -158);
    ctx.lineTo(36, -100);
    ctx.stroke();

    // 앞쪽 베란다 처마 & 기둥
    ctx.fillStyle = sky.tint([154, 72, 52]);
    ctx.fillRect(-46, -54, 80, 10);
    ctx.fillStyle = frameColor;
    ctx.fillRect(-10, -44, 4, 46);
    ctx.fillRect(22, -44, 4, 46);

    // 격자 창문 2개
    for (const wx of [-62, -24]) {
      ctx.fillStyle = frameColor;
      ctx.fillRect(wx - 2, -84, 26, 26);
      ctx.fillStyle = winColor;
      ctx.fillRect(wx, -82, 22, 22);
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wx + 11, -82);
      ctx.lineTo(wx + 11, -60);
      ctx.moveTo(wx, -71);
      ctx.lineTo(wx + 22, -71);
      ctx.stroke();
    }
  } else if (v === 1) {
    // 2) 차콜 양철 지붕(Colorbond) + 크림색 웨더보드 호주 하우스
    ctx.fillStyle = sky.tint([232, 224, 206]);
    ctx.fillRect(-94, -108, 122, 110);
    // 웨더보드 가로 판자 결
    ctx.strokeStyle = sky.tint([194, 184, 166], 0.65);
    ctx.lineWidth = 1.3;
    for (let wy = -96; wy < 0; wy += 12) {
      ctx.beginPath();
      ctx.moveTo(-94, wy);
      ctx.lineTo(28, wy);
      ctx.stroke();
    }

    // 차콜 슬레이트 지붕
    ctx.fillStyle = sky.tint([71, 85, 105]);
    ctx.beginPath();
    ctx.moveTo(-104, -106);
    ctx.lineTo(-42, -156);
    ctx.lineTo(36, -106);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sky.tint([51, 65, 85]);
    ctx.fillRect(-102, -108, 138, 6);

    // 넓은 창문 & 현관문
    ctx.fillStyle = frameColor;
    ctx.fillRect(-66, -84, 42, 28);
    ctx.fillStyle = winColor;
    ctx.fillRect(-63, -81, 36, 22);
    ctx.fillStyle = sky.tint([74, 88, 104]);
    ctx.fillRect(-8, -68, 22, 70);
  } else if (v === 2) {
    // 3) 모던 2층 호주 타운하우스 (편경사 지붕 + 발코니 통창)
    // 1층 (따뜻한 벽돌/우드 톤)
    ctx.fillStyle = sky.tint([164, 136, 114]);
    ctx.fillRect(-90, -76, 116, 78);
    // 2층 (밝은 모던 렌더 그레이)
    ctx.fillStyle = sky.tint([216, 220, 226]);
    ctx.fillRect(-94, -152, 122, 78);

    // 모던 편경사 차콜 지붕
    ctx.fillStyle = sky.tint([51, 65, 85]);
    ctx.beginPath();
    ctx.moveTo(-100, -150);
    ctx.lineTo(34, -168);
    ctx.lineTo(34, -154);
    ctx.lineTo(-100, -142);
    ctx.closePath();
    ctx.fill();

    // 2층 넓은 통창 + 난간
    ctx.fillStyle = sky.tint([30, 41, 59]);
    ctx.fillRect(-52, -134, 64, 38);
    ctx.fillStyle = winColor;
    ctx.fillRect(-49, -131, 58, 32);
    ctx.strokeStyle = sky.tint([100, 116, 139]);
    ctx.lineWidth = 2;
    ctx.strokeRect(-54, -104, 68, 12);

    // 1층 창문
    ctx.fillStyle = winColor;
    ctx.fillRect(-46, -56, 30, 24);
  } else {
    // 4) 헤리티지 올리브그린 양철 지붕 + 샌드스톤 코티지
    ctx.fillStyle = sky.tint([214, 196, 166]);
    ctx.fillRect(-90, -100, 116, 102);

    // 헤리티지 그린 지붕
    ctx.fillStyle = sky.tint([74, 108, 82]);
    ctx.beginPath();
    ctx.moveTo(-100, -98);
    ctx.lineTo(-36, -148);
    ctx.lineTo(36, -98);
    ctx.closePath();
    ctx.fill();

    // 흰색 창틀 & 아치형 현관
    ctx.fillStyle = frameColor;
    ctx.fillRect(-62, -78, 28, 26);
    ctx.fillStyle = winColor;
    ctx.fillRect(-59, -75, 22, 20);
    ctx.fillStyle = sky.tint([94, 124, 96]);
    ctx.beginPath();
    ctx.roundRect(-16, -64, 24, 66, [12, 12, 0, 0]);
    ctx.fill();
  }

  // 노을/밤 창문 주변 은은한 빛 번짐
  if (sky.nightGlow > 0.25) {
    ctx.fillStyle = `rgba(253, 224, 71, ${sky.nightGlow * 0.14})`;
    ctx.beginPath();
    ctx.arc(-32, -72, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // 앞마당 목재 울타리 또는 생울타리 (바리에이션별 차이)
  if (v % 2 === 0) {
    ctx.fillStyle = sky.tint([156, 122, 86]);
    ctx.fillRect(-26, -26, 68, 28);
    ctx.strokeStyle = sky.tint([114, 84, 56], 0.72);
    ctx.lineWidth = 1.6;
    for (let fx = -20; fx <= 36; fx += 10) {
      ctx.beginPath();
      ctx.moveTo(fx, -26);
      ctx.lineTo(fx, 2);
      ctx.stroke();
    }
  } else {
    // 단정한 초록 생울타리
    ctx.fillStyle = sky.tint([66, 112, 54]);
    ctx.beginPath();
    ctx.roundRect(-24, -24, 66, 26, 10);
    ctx.fill();
    ctx.fillStyle = sky.tint([86, 134, 66]);
    ctx.beginPath();
    ctx.roundRect(-20, -24, 58, 11, 8);
    ctx.fill();
  }

  ctx.restore();
}

function drawTreeVariant(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  variant: number,
  withNest: boolean,
  sky: SampledSky,
  sway: number
): void {
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) {
    // 0) 키 큰 유칼립투스 검트리
    drawEucalyptusTree(ctx, x, baseY, side, scale, withNest, sky, sway);
    return;
  }

  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  // 바닥 그림자
  ctx.fillStyle = sky.tint([22, 44, 16], 0.26);
  ctx.beginPath();
  ctx.ellipse(6, 8, 36, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  if (v === 1) {
    // 1) 풍성하게 퍼지는 호주 그늘나무 (짙은 녹음)
    ctx.fillStyle = sky.tint([112, 86, 64]);
    ctx.beginPath();
    ctx.moveTo(-14, 10);
    ctx.quadraticCurveTo(-8, -75, -6 + sway * 0.1, -155);
    ctx.lineTo(12 + sway * 0.1, -155);
    ctx.quadraticCurveTo(10, -75, 18, 10);
    ctx.closePath();
    ctx.fill();

    drawCanopyBlobs(
      ctx,
      [
        { dx: -16, dy: -172, rx: 46, ry: 32, color: [52, 98, 48] },
        { dx: 34, dy: -164, rx: 42, ry: 30, color: [62, 112, 54] },
        { dx: 8, dy: -206, rx: 50, ry: 36, color: [76, 128, 62] },
        { dx: -6, dy: -222, rx: 34, ry: 22, color: [98, 152, 74] },
        { dx: 32, dy: -194, rx: 28, ry: 20, color: [106, 158, 78] },
      ],
      sky,
      sway * 0.55
    );
  } else if (v === 2) {
    // 2) 호주 봄 자카란다 (은은한 보라빛 꽃구름)
    ctx.strokeStyle = sky.tint([96, 74, 58]);
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(-4, -75, 4 + sway * 0.15, -158);
    ctx.moveTo(2, -96);
    ctx.quadraticCurveTo(22, -132, 38 + sway * 0.3, -158);
    ctx.stroke();

    drawCanopyBlobs(
      ctx,
      [
        { dx: -14, dy: -166, rx: 40, ry: 26, color: [118, 92, 192] },
        { dx: 36, dy: -160, rx: 38, ry: 24, color: [132, 100, 214] },
        { dx: 10, dy: -194, rx: 46, ry: 28, color: [158, 128, 238] },
        { dx: 24, dy: -202, rx: 30, ry: 18, color: [186, 168, 248] },
      ],
      sky,
      sway * 0.6
    );
  } else {
    // 3) 연두빛 호주 아카시아/와틀 나무 (은은한 봄 노란 꽃 끝물)
    ctx.strokeStyle = sky.tint([118, 86, 56]);
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.quadraticCurveTo(6, -68, 0 + sway * 0.15, -142);
    ctx.moveTo(2, -78);
    ctx.quadraticCurveTo(24, -108, 36 + sway * 0.3, -134);
    ctx.stroke();

    drawCanopyBlobs(
      ctx,
      [
        { dx: -12, dy: -146, rx: 38, ry: 26, color: [88, 126, 52] },
        { dx: 32, dy: -138, rx: 34, ry: 24, color: [102, 142, 58] },
        { dx: 10, dy: -172, rx: 42, ry: 28, color: [118, 158, 64] },
        { dx: 22, dy: -178, rx: 24, ry: 15, color: [216, 194, 72] },
        { dx: -10, dy: -164, rx: 20, ry: 13, color: [204, 186, 68] },
      ],
      sky,
      sway * 0.6
    );
  }

  ctx.restore();
}

function drawParkLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  sky: SampledSky
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  ctx.fillStyle = sky.tint([20, 38, 16], 0.24);
  ctx.beginPath();
  ctx.ellipse(0, 4, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // 기둥 (사람 대비 현실적인 공원 가로등 높이)
  ctx.fillStyle = sky.tint([56, 68, 82]);
  ctx.fillRect(-3.5, -152, 7, 154);
  ctx.fillRect(-8, -10, 16, 12);

  // 노을/밤 은은한 공원 가로등 불빛
  if (sky.nightGlow > 0.15) {
    const glow = ctx.createRadialGradient(0, -158, 4, 0, -158, 60);
    glow.addColorStop(0, `rgba(254, 240, 138, ${0.46 * sky.nightGlow})`);
    glow.addColorStop(0.5, `rgba(251, 191, 36, ${0.16 * sky.nightGlow})`);
    glow.addColorStop(1, "rgba(251, 191, 36, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -158, 60, 0, Math.PI * 2);
    ctx.fill();
  }

  // 램프 구체
  ctx.fillStyle =
    sky.nightGlow > 0.15
      ? `rgba(254, 249, 195, ${0.72 + sky.nightGlow * 0.28})`
      : sky.tint([226, 232, 240]);
  ctx.beginPath();
  ctx.arc(0, -158, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sky.tint([40, 50, 62]);
  ctx.beginPath();
  ctx.arc(0, -161, 10.5, Math.PI, 0);
  ctx.fill();

  ctx.restore();
}

function drawCityStreetlamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  sky: SampledSky
): void {
  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  // 현대식 도심 가로등 기둥 & 암
  ctx.strokeStyle = sky.tint([74, 86, 102]);
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -182);
  ctx.quadraticCurveTo(0, -196, 26, -196);
  ctx.stroke();

  // 등기구
  ctx.fillStyle = sky.tint([52, 62, 76]);
  ctx.beginPath();
  ctx.roundRect(18, -200, 18, 6, 3);
  ctx.fill();

  // 노을/밤 아래로 떨어지는 부드러운 가로등 빛 원뿔
  if (sky.nightGlow > 0.15) {
    const coneGrad = ctx.createLinearGradient(28, -194, 34, -30);
    coneGrad.addColorStop(0, `rgba(254, 243, 199, ${0.34 * sky.nightGlow})`);
    coneGrad.addColorStop(1, "rgba(254, 243, 199, 0)");
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(22, -194);
    ctx.lineTo(34, -194);
    ctx.lineTo(66, -24);
    ctx.lineTo(-4, -24);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(254, 249, 195, ${0.75 + sky.nightGlow * 0.25})`;
    ctx.beginPath();
    ctx.ellipse(27, -194, 6.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawParkPalmTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  sky: SampledSky,
  sway: number
): void {
  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  // 바닥 그림자
  ctx.fillStyle = sky.tint([24, 52, 16], 0.24);
  ctx.beginPath();
  ctx.ellipse(2, 6, 30, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 카나리아 야자수 기둥 (호주 왕립식물원/공원 상징)
  ctx.fillStyle = sky.tint([118, 96, 74]);
  ctx.beginPath();
  ctx.moveTo(-12, 8);
  ctx.quadraticCurveTo(-8, -80, -6 + sway * 0.2, -162);
  ctx.lineTo(8 + sway * 0.2, -162);
  ctx.quadraticCurveTo(10, -80, 14, 8);
  ctx.closePath();
  ctx.fill();

  // 야자수 마디 결
  ctx.strokeStyle = sky.tint([84, 66, 48], 0.65);
  ctx.lineWidth = 1.6;
  for (let py = -14; py > -154; py -= 14) {
    ctx.beginPath();
    ctx.moveTo(-9, py);
    ctx.lineTo(10, py + 2);
    ctx.stroke();
  }

  // 방사형으로 풍성하게 뻗은 야자수 잎
  const topX = 1 + sway * 0.45;
  const topY = -164;
  const fronds = [
    { angle: -2.75, len: 62, c: [64, 114, 48] as [number, number, number] },
    { angle: -2.25, len: 66, c: [76, 128, 52] as [number, number, number] },
    { angle: -1.75, len: 58, c: [92, 146, 58] as [number, number, number] },
    { angle: -1.25, len: 64, c: [84, 138, 54] as [number, number, number] },
    { angle: -0.75, len: 66, c: [72, 124, 50] as [number, number, number] },
    { angle: -0.35, len: 58, c: [60, 108, 44] as [number, number, number] },
    { angle: 0.15, len: 48, c: [52, 98, 40] as [number, number, number] },
    { angle: 2.95, len: 48, c: [54, 100, 42] as [number, number, number] },
  ];
  for (const f of fronds) {
    const endX = topX + Math.cos(f.angle) * f.len;
    const endY = topY + Math.sin(f.angle) * f.len + 18;
    const midX = topX + Math.cos(f.angle) * (f.len * 0.52);
    const midY = topY + Math.sin(f.angle) * (f.len * 0.52) - 8;
    ctx.strokeStyle = sky.tint(f.c);
    ctx.lineWidth = 8.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParkPicnic(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  sky: SampledSky
): void {
  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  // 피크닉 돗자리 (사람 스케일에 맞게 키움)
  ctx.fillStyle = sky.tint([238, 232, 218]);
  ctx.beginPath();
  ctx.ellipse(6, 4, 48, 15, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sky.tint([225, 112, 85], 0.72);
  ctx.beginPath();
  ctx.ellipse(6, 4, 38, 10.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // 앉아서 쉬는 공원 방문객 2명 (라이더와 자연스러운 인체 비율)
  const people = [
    { px: -10, py: 0, shirt: [56, 189, 248] as [number, number, number] },
    { px: 18, py: 2, shirt: [51, 65, 85] as [number, number, number] },
  ];
  for (const p of people) {
    ctx.fillStyle = sky.tint(p.shirt);
    ctx.beginPath();
    ctx.roundRect(p.px - 9, p.py - 26, 18, 26, 7);
    ctx.fill();
    ctx.fillStyle = sky.tint([244, 198, 158]);
    ctx.beginPath();
    ctx.arc(p.px, p.py - 34, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sky.tint([42, 34, 30]);
    ctx.beginPath();
    ctx.arc(p.px, p.py - 36, 8, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawParkBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  sky: SampledSky
): void {
  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  ctx.fillStyle = sky.tint([20, 44, 16], 0.26);
  ctx.beginPath();
  ctx.ellipse(6, 6, 36, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // 벤치 다리
  ctx.fillStyle = sky.tint([48, 56, 66]);
  ctx.fillRect(-20, -24, 5, 28);
  ctx.fillRect(26, -24, 5, 28);

  // 목재 좌판 & 등받이
  ctx.fillStyle = sky.tint([166, 114, 68]);
  ctx.fillRect(-24, -28, 60, 8);
  ctx.fillStyle = sky.tint([146, 98, 56]);
  ctx.fillRect(-24, -42, 60, 9);

  ctx.restore();
}

function drawTreeFern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  sky: SampledSky
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // 호주 숲길 하부의 울창한 나무고사리(Tree Fern)
  const fronds = [-2.55, -2.1, -1.6, -1.1, -0.6, -0.25];
  for (let i = 0; i < fronds.length; i++) {
    const a = fronds[i];
    const len = 34 + (i % 2) * 8;
    const ex = Math.cos(a) * len;
    const ey = Math.sin(a) * len + 12;
    const mx = Math.cos(a) * (len * 0.52);
    const my = Math.sin(a) * (len * 0.52) - 6;
    ctx.strokeStyle = sky.tint(i % 2 === 0 ? [52, 118, 48] : [74, 142, 58]);
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTallMountainAsh(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  withFern: boolean,
  sky: SampledSky,
  sway: number
): void {
  const dir = side === "left" ? 1 : -1;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  // 그림자
  ctx.fillStyle = sky.tint([18, 36, 14], 0.28);
  ctx.beginPath();
  ctx.ellipse(2, 8, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 하늘 끝까지 곧게 뻗은 호주 마운틴 애쉬(유칼립투스) 거대 기둥 (사진 #3, #4 고증)
  // 상단: 매끄러운 회백색 껍질
  ctx.fillStyle = sky.tint([216, 212, 198]);
  ctx.beginPath();
  ctx.moveTo(-12, 10);
  ctx.lineTo(-9 + sway * 0.12, -370);
  ctx.lineTo(10 + sway * 0.12, -370);
  ctx.lineTo(14, 10);
  ctx.closePath();
  ctx.fill();

  // 기둥 오른쪽 원통 음영
  ctx.fillStyle = sky.tint([166, 160, 146], 0.52);
  ctx.beginPath();
  ctx.moveTo(3, 10);
  ctx.lineTo(4 + sway * 0.12, -370);
  ctx.lineTo(10 + sway * 0.12, -370);
  ctx.lineTo(14, 10);
  ctx.closePath();
  ctx.fill();

  // 하단 35%: 거친 짙은 갈색 껍질 (호주 마운틴 애쉬 핵심 특징!)
  ctx.fillStyle = sky.tint([104, 70, 44]);
  ctx.beginPath();
  ctx.moveTo(-13, 10);
  ctx.lineTo(-11, -118);
  ctx.lineTo(0, -104);
  ctx.lineTo(11, -124);
  ctx.lineTo(15, 10);
  ctx.closePath();
  ctx.fill();

  // 상단 높은 숲 수관
  drawCanopyBlobs(
    ctx,
    [
      { dx: -12, dy: -315, rx: 46, ry: 30, color: [52, 96, 56] },
      { dx: 34, dy: -292, rx: 40, ry: 26, color: [64, 112, 66] },
      { dx: 12, dy: -355, rx: 50, ry: 34, color: [78, 128, 76] },
      { dx: -16, dy: -262, rx: 34, ry: 22, color: [68, 116, 68] },
    ],
    sky,
    sway * 0.55
  );

  // 하부 나무고사리(Tree Fern) 덤불
  if (withFern) {
    drawTreeFern(ctx, 22, 6, 1.05, sky);
  }

  ctx.restore();
}

function drawGuidePost(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  sky: SampledSky
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  ctx.fillStyle = sky.tint([238, 242, 246]);
  ctx.fillRect(-3.5, -34, 7, 36);
  ctx.fillStyle = sky.nightGlow > 0.2 ? "#f87171" : sky.tint([220, 38, 38]);
  ctx.fillRect(-3.5, -28, 7, 6);

  ctx.restore();
}

function drawCityBuilding(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  side: "left" | "right",
  scale: number,
  variant: number,
  sky: SampledSky
): void {
  const dir = side === "left" ? 1 : -1;
  const v = ((variant % 4) + 4) % 4;
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * dir, scale);

  const winLit =
    sky.nightGlow > 0.18
      ? `rgba(254, 240, 138, ${0.42 + sky.nightGlow * 0.54})`
      : sky.tint([176, 210, 236], 0.8);

  // 바닥 그림자
  ctx.fillStyle = sky.tint([24, 30, 40], 0.26);
  ctx.fillRect(-108, 0, 146, 8);

  if (v === 0) {
    // 0) 모던 유리 커튼월 오피스 타워 (시드니 CBD)
    ctx.fillStyle = sky.tint([66, 88, 114]);
    ctx.fillRect(-114, -275, 148, 277);
    // 유리창 격자
    ctx.fillStyle = winLit;
    for (let wy = -258; wy < -52; wy += 24) {
      for (let wx = -102; wx < 22; wx += 22) {
        ctx.fillRect(wx, wy, 15, 16);
      }
    }
    // 1층 유리 로비 & 어닝
    ctx.fillStyle = sky.tint([30, 41, 59]);
    ctx.fillRect(-114, -44, 154, 9);
    ctx.fillStyle =
      sky.nightGlow > 0.2 ? `rgba(254, 243, 199, ${0.5 + sky.nightGlow * 0.4})` : sky.tint([203, 213, 225], 0.7);
    ctx.fillRect(-104, -35, 130, 35);
  } else if (v === 1) {
    // 1) 헤리티지 빅토리아 양식 사암/붉은 벽돌 도심 건물 (시드니 피트 스트리트 사진 #6 고증)
    ctx.fillStyle = sky.tint([178, 118, 92]);
    ctx.fillRect(-114, -238, 146, 240);
    // 크림색 코니스(장식 띠)
    ctx.fillStyle = sky.tint([234, 224, 204]);
    ctx.fillRect(-116, -242, 150, 9);
    ctx.fillRect(-114, -148, 146, 6);
    ctx.fillRect(-114, -64, 146, 6);

    // 아치형 클래식 창문
    for (const wy of [-222, -130]) {
      for (const wx of [-96, -56, -16]) {
        ctx.fillStyle = sky.tint([234, 224, 204]);
        ctx.beginPath();
        ctx.roundRect(wx - 2, wy - 2, 26, 46, [13, 13, 0, 0]);
        ctx.fill();
        ctx.fillStyle = winLit;
        ctx.beginPath();
        ctx.roundRect(wx, wy, 22, 42, [11, 11, 0, 0]);
        ctx.fill();
      }
    }

    // 1층 상가 어닝 & 따뜻한 쇼윈도
    ctx.fillStyle = sky.tint([36, 46, 58]);
    ctx.fillRect(-114, -56, 156, 11);
    ctx.fillStyle = `rgba(254, 240, 138, ${0.42 + sky.nightGlow * 0.5})`;
    ctx.fillRect(-102, -45, 126, 45);
  } else if (v === 2) {
    // 2) 도심 상가/카페 빌딩 (노란/앰버 간판 포인트 — 사진 #6 JB/상가 감성)
    ctx.fillStyle = sky.tint([196, 192, 184]);
    ctx.fillRect(-112, -214, 144, 216);
    ctx.fillStyle = winLit;
    for (const wy of [-194, -124]) {
      ctx.fillRect(-100, wy, 120, 44);
    }
    // 눈에 띄는 상가 간판 & 어닝
    ctx.fillStyle = sky.tint([24, 28, 36]);
    ctx.fillRect(-112, -62, 154, 18);
    ctx.fillStyle = sky.tint([250, 204, 21]);
    ctx.fillRect(-38, -58, 66, 11);
    ctx.fillStyle = `rgba(254, 243, 199, ${0.46 + sky.nightGlow * 0.45})`;
    ctx.fillRect(-102, -44, 124, 44);
  } else {
    // 3) 콘크리트 & 가로 통창 고층 오피스
    ctx.fillStyle = sky.tint([138, 148, 162]);
    ctx.fillRect(-116, -290, 150, 292);
    // 가로 통창 밴드
    for (let wy = -272; wy < -48; wy += 28) {
      ctx.fillStyle = sky.tint([48, 62, 78]);
      ctx.fillRect(-108, wy, 136, 16);
      ctx.fillStyle = winLit;
      ctx.fillRect(-104, wy + 2, 128, 12);
    }
    ctx.fillStyle = sky.tint([30, 41, 59]);
    ctx.fillRect(-116, -42, 156, 8);
  }

  ctx.restore();
}

function drawDowntownPedestrians(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  horizonY: number,
  sky: SampledSky
): void {
  const roadHeight = GAME_CONFIG.height - horizonY;
  // 7,000점(2명) -> 9,800점+(10명)으로 갈수록 출근 인파가 자연스럽게 많아짐
  const progress = Math.max(0, Math.min(1, (sim.score - 7000) / 2800));
  const activeCount = Math.max(2, Math.min(10, Math.round(2 + progress * 8)));

  const palette: Array<[number, number, number]> = [
    [30, 41, 59], // 네이비 정장
    [180, 156, 126], // 베이지 트렌치코트
    [51, 65, 85], // 차콜 자켓
    [127, 29, 29], // 버건디 코트
    [71, 85, 105], // 슬레이트 수트
    [39, 39, 42], // 블랙 코트
  ];

  const items: Array<{ t: number; idx: number; side: "left" | "right"; lane: number }> = [];
  for (let i = 0; i < activeCount; i++) {
    const offset = (i * 0.137 + 0.05) % 1;
    // 보행자는 자전거보다 약간 느리게 스쳐 지나감
    const t = (offset + sim.roadScroll * 0.29) % 1;
    items.push({
      t,
      idx: i,
      side: i % 2 === 0 ? "left" : "right",
      lane: (i % 3) - 1,
    });
  }
  items.sort((a, b) => a.t - b.t);

  for (const pItem of items) {
    const p = pItem.t * pItem.t;
    // 자전거 라이더와 자연스럽게 어울리는 현실적 보행자 스케일
    const scale = 0.44 + p * 1.18;
    const baseY = horizonY + 14 + p * (roadHeight + 22);
    // 도심 인도(Sidewalk) 안쪽에 깔끔하게 배치 (도로와 건물 사이)
    const roadHalfW = lerp(42, 148, p);
    const sidewalkOffset = 20 + p * 36 + pItem.lane * (6 + p * 10);
    const x =
      pItem.side === "left"
        ? GAME_CONFIG.width / 2 - roadHalfW - sidewalkOffset
        : GAME_CONFIG.width / 2 + roadHalfW + sidewalkOffset;

    const fadeIn = Math.min(1, pItem.t / 0.15);
    const fadeOut = pItem.t > 0.9 ? Math.max(0, (1 - pItem.t) / 0.1) : 1;
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.03) continue;

    const bob = Math.abs(Math.sin(sim.roadScroll * 8 + pItem.idx * 2.1)) * 2.4;
    const coat = palette[pItem.idx % palette.length];

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, baseY - bob * scale);
    ctx.scale(scale, scale);

    // 그림자
    ctx.fillStyle = sky.tint([15, 23, 42], 0.28);
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 다리
    ctx.fillStyle = sky.tint([24, 32, 46]);
    ctx.fillRect(-6.5, -24, 5, 24);
    ctx.fillRect(1.5, -24, 5, 24);

    // 출근 코트/재킷 상체
    ctx.fillStyle = sky.tint(coat);
    ctx.beginPath();
    ctx.roundRect(-11, -56, 22, 34, 6);
    ctx.fill();

    // 서류가방/토트백
    ctx.fillStyle = sky.tint([92, 62, 40]);
    ctx.fillRect(9.5, -32, 6.5, 11);

    // 머리 & 머리카락
    ctx.fillStyle = sky.tint([242, 198, 162]);
    ctx.beginPath();
    ctx.arc(0, -65, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sky.tint([36, 30, 28]);
    ctx.beginPath();
    ctx.arc(0, -67, 8, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawScrollingRoadsideProps(
  ctx: CanvasRenderingContext2D,
  sim: SimulationState,
  horizonY: number,
  sky: SampledSky
): void {
  const roadHeight = GAME_CONFIG.height - horizonY;
  const slots = [
    { offset: 0.08, side: "left" as const, kind: "a" as const },
    { offset: 0.25, side: "right" as const, kind: "b" as const },
    { offset: 0.42, side: "left" as const, kind: "b" as const },
    { offset: 0.59, side: "right" as const, kind: "a" as const },
    { offset: 0.76, side: "left" as const, kind: "a" as const },
    { offset: 0.93, side: "right" as const, kind: "b" as const },
  ];

  // 원경 -> 근경(t 오름차순)으로 그려 깊이감을 자연스럽게 유지
  const items = slots
    .map((slot, idx) => {
      const raw = slot.offset + sim.roadScroll * 0.34;
      const cycleIdx = Math.floor(raw);
      const t = raw - cycleIdx;
      return { ...slot, idx, t, variantSeed: cycleIdx * 3 + idx };
    })
    .sort((a, b) => a.t - b.t);

  for (const item of items) {
    const p = item.t * item.t;
    const scale = 0.34 + p * 1.38;
    const baseY = horizonY + 8 + p * (roadHeight + 34);
    const edgeOffset = lerp(146, -24, p);
    const x = item.side === "left" ? edgeOffset : GAME_CONFIG.width - edgeOffset;

    const fadeIn = Math.min(1, item.t / 0.16);
    const fadeOut = item.t > 0.9 ? Math.max(0, (1 - item.t) / 0.1) : 1;
    const alpha = fadeIn * fadeOut;
    if (alpha <= 0.02) continue;

    const sway = Math.sin(sim.skyTime * 1.2 + item.idx * 1.3) * 1.6;
    ctx.save();
    ctx.globalAlpha = alpha;

    if (sim.zone === "SUBURB") {
      if (item.kind === "a") {
        drawSuburbanHouse(ctx, x, baseY, item.side, scale * 0.96, item.variantSeed, sky);
      } else {
        drawTreeVariant(ctx, x, baseY, item.side, scale * 0.94, item.variantSeed, false, sky, sway);
      }
    } else if (sim.zone === "PARK") {
      // 호주 공원: 가로등은 도로변, 벤치/피크닉은 잔디 안쪽으로 분리해 겹침 없이 자연스럽게 배치
      const parkMod = ((item.variantSeed % 4) + 4) % 4;
      const roadEdgeX =
        item.side === "left"
          ? GAME_CONFIG.width / 2 - lerp(46, 154, p)
          : GAME_CONFIG.width / 2 + lerp(46, 154, p);
      if (parkMod === 0) {
        drawParkPalmTree(ctx, x, baseY, item.side, scale * 1.06, sky, sway);
      } else if (parkMod === 1) {
        drawTreeVariant(ctx, x, baseY, item.side, scale * 1.0, 1 + (item.idx % 2), false, sky, sway);
      } else if (parkMod === 2) {
        // 잔디 안쪽에 피크닉(우측) 또는 벤치(좌측)를 두고, 도로변에 큼직한 공원 가로등 분리 배치
        if (item.side === "right") {
          drawParkPicnic(ctx, x + 28 * scale, baseY - 2, item.side, scale * 1.05, sky);
        } else {
          drawParkBench(ctx, x - 6 * scale, baseY + 6, item.side, scale * 0.96, sky);
        }
        drawParkLamp(ctx, roadEdgeX, baseY, scale * 1.1, sky);
      } else {
        drawParkPalmTree(ctx, x, baseY, item.side, scale * 0.96, sky, sway);
      }
    } else if (sim.zone === "EUCALYPTUS") {
      // 유칼립투스 숲길: 하늘까지 뻗은 마운틴 애쉬 거목 + 나무고사리 + 흰 가이드 포스트
      drawTallMountainAsh(
        ctx,
        x,
        baseY,
        item.side,
        scale * 1.02,
        item.idx % 2 === 0,
        sky,
        sway
      );
      const postX =
        item.side === "left"
          ? GAME_CONFIG.width / 2 - lerp(44, 152, p)
          : GAME_CONFIG.width / 2 + lerp(44, 152, p);
      drawGuidePost(ctx, postX, baseY - 4, scale * 0.72, sky);
    } else {
      // DOWNTOWN & ENDLESS: 양옆 빽빽한 호주 도심 빌딩 4종 + 가로등
      const buildingX = item.side === "left" ? edgeOffset - 8 : GAME_CONFIG.width - edgeOffset + 8;
      drawCityBuilding(ctx, buildingX, baseY, item.side, scale * 0.92, item.variantSeed, sky);
      if (item.kind === "a") {
        const lampX =
          item.side === "left"
            ? GAME_CONFIG.width / 2 - lerp(46, 158, p)
            : GAME_CONFIG.width / 2 + lerp(46, 158, p);
        drawCityStreetlamp(ctx, lampX, baseY, item.side, scale * 0.78, sky);
      }
    }

    ctx.restore();
  }
}

function drawBackground(ctx: CanvasRenderingContext2D, sim: SimulationState): SampledSky {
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

  // 원경 호주 도심/회사 스카이라인 (점수가 10,000점에 가까워질수록 커짐)
  drawOfficeSkyline(ctx, sim, horizonY, sky);

  // 원경 호주 부시랜드 구릉
  drawDistantHills(ctx, horizonY, sky);

  // 유칼립투스 숲길 전용: 양옆 높은 원경 숲 벽
  if (!isReady && sim.zone === "EUCALYPTUS") {
    drawEucalyptusForestBackdrop(ctx, horizonY, sky);
  }

  // 잔디/연못/인도 바닥 & 앞으로 흐르는 호주 출근길 자전거 도로
  drawGroundAndPath(ctx, sim, horizonY, sky);

  if (isReady) {
    // 타이틀 화면은 차분하게 양옆 유칼립투스 2그루 + 맥파이 실루엣 유지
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
    drawReadyTitleMagpies(ctx, sim, horizonY, sky);
  } else {
    // 주행 중에는 구간별 호주 출근길 풍경이 스쳐 지나감
    drawScrollingRoadsideProps(ctx, sim, horizonY, sky);

    // 도심 출근길: 점수가 오를수록 인도에 출근 보행자 인파가 점점 늘어남
    if (sim.zone === "DOWNTOWN" || sim.zone === "ENDLESS") {
      drawDowntownPedestrians(ctx, sim, horizonY, sky);
    }
  }

  return sky;
}

function drawPlayer(ctx: CanvasRenderingContext2D, sim: SimulationState, sky: SampledSky): void {
  const { player, punch } = sim;
  const isPunching = punch.activeTimer > 0;
  const punchProgress = isPunching ? 1 - punch.activeTimer / punch.duration : 0;
  const isCycling = sim.status === "PLAYING";
  // 페달링 리듬에 맞춘 미세한 상하 바운스 & 코너링 기울기
  const pedalPhase = sim.roadScroll * Math.PI * 5.2;
  const pedalBob = isCycling ? Math.sin(pedalPhase) * 1.7 : 0;
  const steerShift = player.weaveAngle * 14;

  ctx.save();
  ctx.translate(player.x, player.y + pedalBob);

  // 노을/밤에는 자전거 앞쪽 도로 위로 은은한 전조등 빛 원뿔 투사
  if (sky.nightGlow > 0.15) {
    const beamGrad = ctx.createLinearGradient(0, 20, steerShift * 1.6, -48);
    beamGrad.addColorStop(0, `rgba(254, 249, 195, ${0.28 * sky.nightGlow})`);
    beamGrad.addColorStop(1, "rgba(254, 249, 195, 0)");
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(-10, 26);
    ctx.lineTo(10, 26);
    ctx.lineTo(42 + steerShift * 1.6, -44);
    ctx.lineTo(-42 + steerShift * 1.6, -44);
    ctx.closePath();
    ctx.fill();
  }

  // 자전거 뒷바퀴 바닥 접지 그림자 (기울기 전에 도로 위에 고정)
  ctx.fillStyle = "rgba(15, 23, 42, 0.26)";
  ctx.beginPath();
  ctx.ellipse(steerShift * 0.25, 114 - pedalBob, 24, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(player.weaveAngle);

  if (player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }

  // 1) 앞쪽 핸들바 (뒷모습 기준 어깨 양옆 앞으로 뻗어나옴)
  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 4.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-46 + steerShift * 0.2, 46);
  ctx.lineTo(46 + steerShift * 0.2, 46);
  ctx.stroke();

  // 양쪽 고무 그립
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(-49 + steerShift * 0.2, 46);
  ctx.lineTo(-35 + steerShift * 0.2, 46);
  ctx.moveTo(35 + steerShift * 0.2, 46);
  ctx.lineTo(49 + steerShift * 0.2, 46);
  ctx.stroke();

  // 사람처럼 자연스러운 고개·상체 회전 보간값 (0: 앞을 보고 주행, 1: 오른어깨 너머로 뒤돌아 정면)
  const rawTurn = Math.max(0, Math.min(1, player.lookBack));
  const turn = rawTurn * rawTurn * (3 - 2 * rawTurn); // smoothstep
  const frontVis = Math.max(0, Math.min(1, (turn - 0.36) / 0.64));
  const backVis = Math.max(0, Math.min(1, (0.56 - turn) / 0.56));
  const mouthOpen = Math.max(0, Math.min(1, player.mouthOpen));

  // 2) 양팔 (왼팔은 항상 핸들바 파지, 오른팔은 펀치 후 자연스럽게 핸들바로 복귀)
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-30 - turn * 2, 30);
  ctx.quadraticCurveTo(-40, 38, -40 + steerShift * 0.2, 46);
  ctx.stroke();
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.arc(-40 + steerShift * 0.2, 46, 5.5, 0, Math.PI * 2);
  ctx.fill();

  if (!isPunching) {
    // 펀치 직후 팔로우스루 구간에서는 오른손이 핸들로 자연스럽게 내려옴
    const handReturnY = lerp(46, 36, turn * (sim.status === "PLAYING" ? 0.65 : 0.2));
    const handReturnX = lerp(40 + steerShift * 0.2, 36, turn * 0.35);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(30, 30 - turn * 2);
    ctx.quadraticCurveTo(40, 36, handReturnX, handReturnY);
    ctx.stroke();
    ctx.fillStyle = frontVis > 0.4 ? "#fed7aa" : "#334155";
    ctx.beginPath();
    ctx.arc(handReturnX, handReturnY, 5.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3) 페달링하는 양쪽 다리 (좌우 교차 움직임)
  const leftLegExtend = isCycling ? Math.sin(pedalPhase) * 6 : 0;
  const rightLegExtend = isCycling ? -Math.sin(pedalPhase) * 6 : 0;
  ctx.fillStyle = "#1e293b";
  ctx.beginPath();
  ctx.roundRect(-24, 68, 12, 26 + leftLegExtend, 6);
  ctx.roundRect(12, 68, 12, 26 + rightLegExtend, 6);
  ctx.fill();
  // 운동화 뒤꿈치
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.roundRect(-24, 89 + leftLegExtend, 12, 7, 3);
  ctx.roundRect(12, 89 + rightLegExtend, 12, 7, 3);
  ctx.fill();

  // 4) 자전거 뒷바퀴 + 스카이블루 리어 포크 + 안장 + 빨간 후미등
  const wheelX = -steerShift * 0.12;
  // 타이어
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.roundRect(wheelX - 8, 72, 16, 43, 8);
  ctx.fill();
  // 림 & 회전하는 스포크 하이라이트
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.roundRect(wheelX - 3.2, 76, 6.4, 35, 3);
  ctx.fill();
  const spokeOffset = (sim.roadScroll * 28) % 10;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1.3;
  for (let sy = 79 + spokeOffset * 0.6; sy < 109; sy += 7.5) {
    ctx.beginPath();
    ctx.moveTo(wheelX - 2.8, sy);
    ctx.lineTo(wheelX + 2.8, sy);
    ctx.stroke();
  }

  // 스카이블루 리어 스테이(프레임)
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(wheelX - 8, 96);
  ctx.lineTo(0, 72);
  ctx.lineTo(wheelX + 8, 96);
  ctx.stroke();

  // 안장 뒷모습
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(0, 71, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 빨간 후미등 (노을/밤에는 선명하게 빛나는 안전등)
  const tailGlow = 0.25 + sky.nightGlow * 0.65;
  ctx.fillStyle = `rgba(239, 68, 68, ${tailGlow * 0.45})`;
  ctx.beginPath();
  ctx.arc(0, 75, 9 + sky.nightGlow * 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.roundRect(-4.5, 72.5, 9, 4.5, 2);
  ctx.fill();
  ctx.fillStyle = "#fecaca";
  ctx.beginPath();
  ctx.arc(0, 74.7, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // 5) 상체 재킷 (고개 돌릴 때 어깨·가슴이 오른편으로 살짝 비틀리는 3D 입체감)
  const jacketGrad = ctx.createLinearGradient(0, 18, 0, 76);
  jacketGrad.addColorStop(0, "#334155");
  jacketGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = jacketGrad;
  ctx.beginPath();
  ctx.roundRect(-34, 20, 68, 54, 18);
  ctx.fill();
  ctx.strokeStyle = "#020617";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 상체가 돌아갈 때 오른편에서 스카이블루 칼라 & 지퍼가 자연스럽게 드러남
  if (frontVis > 0.05) {
    ctx.save();
    ctx.globalAlpha *= frontVis;
    const collarX = lerp(22, 6, frontVis);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(collarX - 10 * frontVis, 21);
    ctx.lineTo(collarX, 34);
    ctx.lineTo(collarX + 10 * frontVis, 21);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(collarX, 34);
    ctx.lineTo(collarX, 70);
    ctx.stroke();
    ctx.restore();
  }

  // 6) 출근용 백팩 (몸을 비틀면 왼쪽 어깨 쪽으로 자연스럽게 밀리며 원근 축소됨)
  const packW = lerp(44, 22, turn);
  const packCenterX = -turn * 17;
  const packLeft = packCenterX - packW / 2;
  const packGrad = ctx.createLinearGradient(0, 22, 0, 70);
  packGrad.addColorStop(0, "#1e293b");
  packGrad.addColorStop(1, "#0f172a");
  ctx.fillStyle = packGrad;
  ctx.beginPath();
  ctx.roundRect(packLeft, 23, packW, 46, Math.min(12, packW * 0.4));
  ctx.fill();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (packW > 26) {
    // 백팩 상단 포켓 라인 & 손잡이
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(packLeft + 6, 39);
    ctx.lineTo(packLeft + packW - 6, 39);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(packCenterX, 23, Math.min(6, packW * 0.16), Math.PI, 0);
    ctx.stroke();
  }

  // 백팩 하단 형광 반사띠
  ctx.fillStyle = sky.nightGlow > 0.25 ? "#38bdf8" : "#94a3b8";
  ctx.beginPath();
  ctx.roundRect(packLeft + 5, 57, Math.max(8, packW - 10), 3.8, 2);
  ctx.fill();

  // 7) 목 & 자연스럽게 회전하는 머리 (어깨 너머로 휙 돌아보는 인체 동작)
  ctx.save();
  ctx.translate(turn * 2, -turn * 1.5);
  ctx.rotate(-turn * 0.11);

  // 목
  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.roundRect(-9, 10, 18, 13, 5);
  ctx.fill();

  // 양쪽 귀 (회전에 맞춰 좌우 비대칭 원근 이동)
  ctx.fillStyle = "#fdba74";
  ctx.beginPath();
  ctx.arc(-21 + turn * 2, 1, 4.6, 0, Math.PI * 2);
  ctx.arc(21 - turn * 1, 1, 4.6, 0, Math.PI * 2);
  ctx.fill();

  // 머리 베이스 구체 (뒷모습 머리카락 -> 돌아볼 때 얼굴 피부로 자연스럽게 전환)
  ctx.fillStyle = frontVis > 0.1 ? "#fed7aa" : "#1e293b";
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();

  // 뒷모습 머리카락이 왼쪽으로 스르륵 넘어가며 얼굴이 오른쪽에서 드러남
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.clip();

  // 뒷모습 머리카락이 고개 회전에 맞춰 왼쪽 뒤통수 쪽으로 자연스럽게 물러남
  const hairEdgeX = lerp(24, -23, frontVis);
  if (hairEdgeX > -22) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(-24, -22, hairEdgeX + 24, 46);
  }

  // 정면 얼굴 디테일 (선글라스 + 펀치 시 'o' 입모양 — 오른쪽에서 입체적으로 회전해 들어옴)
  if (frontVis > 0.04) {
    const faceOffsetX = (1 - frontVis) * 20;
    const faceScaleX = 0.28 + frontVis * 0.72;
    ctx.save();
    ctx.translate(faceOffsetX, 0);
    ctx.scale(faceScaleX, 1);

    // 입 (평소 결연한 일자 -> 펀치 시 킥 포인트인 동그란 'o' 입모양으로 부드럽게 벌어짐!)
    if (mouthOpen > 0.14) {
      const rx = 2.6 + mouthOpen * 2.2;
      const ry = 1.8 + mouthOpen * 3.6;
      ctx.fillStyle = "#451a03";
      ctx.beginPath();
      ctx.ellipse(0, 12, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7c2d12";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      ctx.strokeStyle = "#7c2d12";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-5, 12);
      ctx.lineTo(5, 11);
      ctx.stroke();
    }

    // 시그니처 스포츠 선글라스 + 하늘빛 렌즈 반사광
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.roundRect(-19, -6, 17, 9, 3);
    ctx.roundRect(2, -6, 17, 9, 3);
    ctx.fill();
    ctx.fillRect(-3, -4, 6, 3);

    ctx.strokeStyle = "rgba(186, 230, 253, 0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-15, -4);
    ctx.lineTo(-11, 1);
    ctx.moveTo(6, -4);
    ctx.lineTo(10, 1);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();

  // 얼굴 외곽선 (정면 전환 시 선명하게)
  if (frontVis > 0.15) {
    ctx.strokeStyle = `rgba(194, 65, 12, ${frontVis * 0.85})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8) 흰색 자전거 헬멧 (뒷모습 에어로 쉘 <-> 정면 돔 연속 회전)
  const helmetGrad = ctx.createLinearGradient(-16, -28, 16, 10);
  helmetGrad.addColorStop(0, "#ffffff");
  helmetGrad.addColorStop(0.65, "#f1f5f9");
  helmetGrad.addColorStop(1, "#cbd5e1");
  ctx.fillStyle = helmetGrad;
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2.2;

  if (frontVis < 0.5) {
    // 뒷모습~측면 헬멧 외형 (얼굴이 드러나기 전까지 뒤통수를 감쌈)
    const backBottomY = lerp(15, -5, frontVis * 2);
    ctx.beginPath();
    ctx.ellipse(0, -6, 24.5, 20.5, 0, Math.PI, 0);
    ctx.quadraticCurveTo(24.5, backBottomY, 0, backBottomY);
    ctx.quadraticCurveTo(-24.5, backBottomY, -24.5, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // 정면 헬멧 돔 (얼굴·선글라스가 깔끔하게 드러남)
    ctx.beginPath();
    ctx.ellipse(0, -6, 25, 21, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 헬멧 뒷면 디테일 (고개 돌릴 때 왼쪽으로 자연스럽게 회전하며 퇴장)
  if (backVis > 0.04) {
    ctx.save();
    ctx.globalAlpha *= backVis;
    ctx.translate(-turn * 20, 0);
    ctx.scale(Math.max(0.15, backVis), 1);

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(0, 8, 17, 6, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(-2.5, -24, 5, 25, 2.5);
    ctx.fill();

    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-13, -18);
    ctx.quadraticCurveTo(-16, -12, -13, -6);
    ctx.moveTo(13, -18);
    ctx.quadraticCurveTo(16, -12, 13, -6);
    ctx.stroke();

    ctx.fillStyle = sky.nightGlow > 0.2 ? "#f87171" : "#ef4444";
    ctx.beginPath();
    ctx.roundRect(-4.5, 8.5, 9, 3, 1.5);
    ctx.fill();
    ctx.restore();
  }

  // 헬멧 정면 디테일 (통풍구 2개 — 오른쪽에서 회전하며 등장)
  if (frontVis > 0.1) {
    ctx.save();
    ctx.globalAlpha *= frontVis;
    ctx.translate((1 - frontVis) * 16, 0);
    ctx.scale(0.35 + frontVis * 0.65, 1);

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.roundRect(-10, -23, 5, 9, 2);
    ctx.roundRect(5, -23, 5, 9, 2);
    ctx.fill();
    ctx.restore();
  }

  // 헬멧 광택 하이라이트
  ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-6, -11, 12, Math.PI * 1.15, Math.PI * 1.55);
  ctx.stroke();

  ctx.restore(); // 머리 회전 transform 종료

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
  const sky = drawBackground(ctx, sim);
  drawPlayer(ctx, sim, sky);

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
