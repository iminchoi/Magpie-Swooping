import { GAME_CONFIG } from "../constants/game";
import type { MagpieEntity, SimulationState } from "../types/game";

interface SkyStop {
  t: number;
  top: [number, number, number];
  bottom: [number, number, number];
  groundTop: [number, number, number];
  groundBottom: [number, number, number];
  cloudTint: [number, number, number];
  starAlpha: number;
}

const SKY_STOPS: SkyStop[] = [
  {
    t: 0.0, // 맑은 아침/낮
    top: [2, 132, 199],
    bottom: [186, 230, 253],
    groundTop: [77, 124, 15],
    groundBottom: [54, 83, 20],
    cloudTint: [255, 255, 255],
    starAlpha: 0,
  },
  {
    t: 0.24, // 노랗게 물드는 오후
    top: [14, 165, 233],
    bottom: [254, 240, 138],
    groundTop: [101, 163, 13],
    groundBottom: [63, 98, 18],
    cloudTint: [254, 249, 195],
    starAlpha: 0,
  },
  {
    t: 0.42, // 붉게 타는 저녁 노을
    top: [124, 45, 18],
    bottom: [244, 63, 94],
    groundTop: [63, 98, 18],
    groundBottom: [28, 45, 16],
    cloudTint: [253, 186, 116],
    starAlpha: 0.15,
  },
  {
    t: 0.54, // 황혼
    top: [30, 27, 75],
    bottom: [157, 23, 77],
    groundTop: [36, 58, 22],
    groundBottom: [18, 30, 14],
    cloudTint: [203, 213, 225],
    starAlpha: 0.55,
  },
  {
    t: 0.65, // 깊은 밤
    top: [2, 6, 23],
    bottom: [15, 23, 42],
    groundTop: [22, 42, 18],
    groundBottom: [10, 22, 12],
    cloudTint: [100, 116, 139],
    starAlpha: 1,
  },
  {
    t: 0.8, // 밤 후반
    top: [3, 10, 32],
    bottom: [30, 41, 59],
    groundTop: [24, 46, 20],
    groundBottom: [12, 24, 12],
    cloudTint: [148, 163, 184],
    starAlpha: 0.9,
  },
  {
    t: 0.91, // 새벽 동틀 무렵
    top: [30, 58, 138],
    bottom: [253, 186, 116],
    groundTop: [63, 98, 18],
    groundBottom: [36, 60, 18],
    cloudTint: [254, 215, 170],
    starAlpha: 0.2,
  },
  {
    t: 1.0, // 다시 아침
    top: [2, 132, 199],
    bottom: [186, 230, 253],
    groundTop: [77, 124, 15],
    groundBottom: [54, 83, 20],
    cloudTint: [255, 255, 255],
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

function sampleSky(cycle: number) {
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
    starAlpha: lerp(prev.starAlpha, next.starAlpha, localT),
  };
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

  // 움직이는 구름
  for (const c of sim.clouds) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.fillStyle = sky.cloudColor(c.opacity);
    ctx.beginPath();
    ctx.arc(-20, 4, 16, 0, Math.PI * 2);
    ctx.arc(0, -4, 22, 0, Math.PI * 2);
    ctx.arc(22, 2, 17, 0, Math.PI * 2);
    ctx.arc(38, 6, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 잔디 바닥 (하늘 밝기에 맞춰 자연스럽게 어두워짐)
  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, GAME_CONFIG.height);
  groundGrad.addColorStop(0, sky.groundTop);
  groundGrad.addColorStop(1, sky.groundBottom);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, GAME_CONFIG.width, GAME_CONFIG.height - horizonY);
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
