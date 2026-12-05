import { GAME_CONFIG } from "../constants/game";
import type { MagpieEntity, SimulationState } from "../types/game";

function drawBackground(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.beginPath();
  ctx.arc(105, 110, 26, 0, Math.PI * 2);
  ctx.arc(130, 115, 20, 0, Math.PI * 2);
  ctx.arc(365, 140, 28, 0, Math.PI * 2);
  ctx.fill();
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
  drawBackground(ctx);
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
