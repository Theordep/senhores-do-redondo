// Monta cada frame do Taxa das Blusinhas
import { CARD_LIMIT, GY, H, START_LIVES, W, brl, rand, type Phase, type World } from "./config";
import { drawBackground, drawBomb, drawDrop, drawHeart, drawLion, drawPkg, drawShot } from "./draw";
import { OVER_TITLES } from "./texts";
import { drawLeao, drawRaul, starPath } from "../raul/draw";
import { GROUND as RUNNER_GROUND, PLAYER_X } from "../raul/config";
import { RAUL_SCALE } from "./config";
import { glow, outlinedText } from "../shared/canvas";

export interface Assets {
  head: HTMLImageElement | null;
  font: string;
  best: number;
}

const pad5 = (n: number) => String(Math.floor(n)).padStart(5, "0");

function raul(ctx: CanvasRenderingContext2D, w: World, a: Assets, phase: Phase) {
  const r = w.raul;
  const dead = phase === "over";
  if (!dead && r.hurt > 0 && Math.floor(r.hurt * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(r.x, GY);
  ctx.scale(RAUL_SCALE * r.facing, RAUL_SCALE);
  // o drawRaul desenha ele em (PLAYER_X + 30, GROUND) do outro jogo
  ctx.translate(-(PLAYER_X + 30), -RUNNER_GROUND);
  drawRaul(
    ctx,
    { y: RUNNER_GROUND, vy: 0, ground: true, duck: false, runT: r.moving || phase === "menu" ? r.runT : 0 },
    a.head,
    dead,
    w.deadT,
    dead ? 0 : w.lTime,
    w.time
  );
  ctx.restore();
}

export function render(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, w: World, phase: Phase, a: Assets) {
  const FONT = a.font;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== W * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const sx = w.shake ? rand(-w.shake, w.shake) : 0;
  const sy = w.shake ? rand(-w.shake, w.shake) : 0;
  ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);

  drawBackground(ctx, w.time, FONT);

  if (phase === "menu") {
    raul(ctx, w, a, phase);
    ctx.fillStyle = "rgba(0,0,0,.45)";
    ctx.fillRect(0, 0, W, H);
    outlinedText(ctx, "TAXA DAS BLUSINHAS", W / 2, 82, 26, "#f2c14e", FONT);
    outlinedText(ctx, "Defenda as blusinhas do Leão da Receita.", W / 2, 120, 10, "#f3ead6", FONT);
    ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
    outlinedText(ctx, "ESPAÇO ou TOQUE pra começar", W / 2, 156, 12, "#ffffff", FONT);
    ctx.globalAlpha = 1;
    // um leão de olho num pacote
    ctx.save();
    ctx.translate(W / 2 - 150, 238 + Math.sin(w.time * 3) * 5);
    ctx.scale(1.4, 1.4);
    drawLeao(ctx, -20, -18, 40, 36, w.time, FONT);
    ctx.restore();
    drawPkg(
      ctx,
      { x: W / 2 + 150, y: 250 + Math.sin(w.time * 2) * 4, vy: 0, item: 0, seed: 1, taxed: false, targeted: false, gone: false },
      w.time,
      FONT
    );
    outlinedText(ctx, "←  →  andar   ·   ESPAÇO  atirar", W / 2, 188, 8, "#a9bcae", FONT);
    return;
  }

  for (const p of w.pkgs) drawPkg(ctx, p, w.time, FONT);
  for (const d of w.drops) drawDrop(ctx, d, w.time, FONT);
  for (const l of w.lions) drawLion(ctx, l, w.time, FONT);
  for (const b of w.bombs) drawBomb(ctx, b, FONT);
  for (const s of w.shots) drawShot(ctx, s.x, s.y, w.time);
  raul(ctx, w, a, phase);

  for (const pt of w.particles) {
    ctx.globalAlpha = 1 - pt.life / pt.max;
    ctx.fillStyle = pt.color;
    if (pt.star) {
      starPath(ctx, pt.x, pt.y, pt.size, pt.life * 6);
      ctx.fill();
    } else ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  for (const pp of w.popups) {
    ctx.globalAlpha = Math.min(1, (1 - pp.life / pp.max) * 2);
    ctx.font = `${pp.size}px ${FONT}`;
    const half = ctx.measureText(pp.text).width / 2 + 12;
    outlinedText(ctx, pp.text, Math.min(Math.max(pp.x, half), W - half), pp.y, pp.size, pp.color, FONT);
  }
  ctx.globalAlpha = 1;

  // HUD (com um fundinho, que os pacotes passam por trás)
  ctx.fillStyle = "rgba(10,10,25,.45)";
  ctx.beginPath();
  ctx.roundRect(6, 6, 290, w.lTime > 0 ? 66 : 50, 8);
  ctx.fill();
  const boss = w.lions.find((l) => l.boss);
  if (boss) {
    const bw = 220;
    outlinedText(ctx, "LEÃOZÃO · IMPOSTO SELETIVO", W / 2, 52, 8, "#ffe066", FONT);
    ctx.fillStyle = "rgba(0,0,0,.6)";
    ctx.fillRect(W / 2 - bw / 2 - 2, 60, bw + 4, 10);
    ctx.fillStyle = "#e0352a";
    ctx.fillRect(W / 2 - bw / 2, 62, bw * (boss.hp / boss.maxHp), 6);
  }
  for (let i = 0; i < START_LIVES; i++) drawHeart(ctx, 24 + i * 24, 20, 8, i < w.lives);
  outlinedText(ctx, `ONDA ${Math.max(1, w.wave)}`, 100, 22, 9, "#f3ead6", FONT, "left");
  const frac = Math.max(0, w.limite / CARD_LIMIT);
  ctx.fillStyle = "rgba(0,0,0,.5)";
  ctx.fillRect(14, 36, 154, 12);
  ctx.fillStyle = frac > 0.5 ? "#7ee07e" : frac > 0.25 ? "#f2c14e" : "#e0352a";
  ctx.fillRect(16, 38, 150 * frac, 8);
  outlinedText(ctx, `LIMITE ${brl(w.limite)}`, 176, 42, 7, "#f3ead6", FONT, "left");
  if (w.lTime > 0) {
    outlinedText(ctx, "FAZ O L", 16, 62, 7, "#ff6b5e", FONT, "left");
    ctx.fillStyle = "#e0352a";
    ctx.fillRect(76, 59, 80 * (w.lTime / 6), 6);
  }
  outlinedText(ctx, `HI ${pad5(a.best)}`, W - 150, 24, 12, "#a9bcae", FONT, "right");
  outlinedText(ctx, pad5(w.score), W - 16, 24, 12, "#f3ead6", FONT, "right");

  if (w.banner) {
    const t = w.banner.t;
    ctx.globalAlpha = Math.min(1, t * 4, (2.6 - t) * 3);
    outlinedText(ctx, w.banner.title, W / 2, 150, 16, "#ffe066", FONT);
    outlinedText(ctx, w.banner.sub, W / 2, 174, 9, "#ffffff", FONT);
    ctx.globalAlpha = 1;
  }

  // conquistas
  w.toasts.slice(0, 2).forEach((t, i) => {
    const slide = Math.min(1, t.life * 5, (3 - t.life) * 5);
    const y = 60 + i * 30;
    const text = `${t.icon} ${t.title}`;
    ctx.font = `9px ${FONT}`;
    const tw = ctx.measureText(text).width + 34;
    const x = W - 12 - tw * slide;
    ctx.globalAlpha = slide;
    ctx.fillStyle = "rgba(10,20,14,.9)";
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y - 12, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f2c14e";
    ctx.fillText("🏅", x + 6, y + 1);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, x + 26, y + 1);
    ctx.globalAlpha = 1;
  });

  if (phase === "over") {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.45, w.deadT)})`;
    ctx.fillRect(0, 0, W, H);
    outlinedText(ctx, "FIM DE JOGO", W / 2, 120, 22, "#e0352a", FONT);
    if (w.reason) outlinedText(ctx, OVER_TITLES[w.reason], W / 2, 152, 12, "#ffe066", FONT);
    if (w.deadT > 1) {
      glow(ctx, W / 2, 190, 60, "rgba(230,50,40,A)", 0.3);
      outlinedText(ctx, "a conta chegou ↓", W / 2, 188, 10, "#ffffff", FONT);
      ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
      outlinedText(ctx, "espaço / toque: comprar mais blusinha", W / 2, 214, 9, "#ffffff", FONT);
      ctx.globalAlpha = 1;
    }
  }

  if (w.flash > 0) {
    ctx.fillStyle = `rgba(224,53,42,${w.flash * 0.5})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
}
