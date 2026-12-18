// Monta cada frame do Picanha e Cervejinha
import { GROUND, H, L_TIME, W, rand, type Obstacle, type Phase, type World } from "./config";
import {
  drawBoleto,
  drawCerveja,
  drawFantasma,
  drawFazL,
  drawImposto,
  drawLeao,
  drawPacote,
  drawPicanha,
  drawRaul,
  drawRevealed,
  drawStage,
  starPath,
} from "./draw";
import { PROM_Y, TALK_X } from "./engine";
import { REVEALS, TALK_LINES } from "./texts";
import { drawBubble, glow, outlinedText } from "../shared/canvas";

export interface Assets {
  head: HTMLImageElement | null;
  font: string;
  best: number;
}

const pad5 = (n: number) => String(Math.floor(n)).padStart(5, "0");

function groundShadow(ctx: CanvasRenderingContext2D, cx: number, rx: number, alpha = 0.3) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, GROUND + 2, rx, 4, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawObstacle(ctx: CanvasRenderingContext2D, o: Obstacle, t: number, font: string) {
  const cx = o.x + o.w / 2;
  const cy = o.y + o.h / 2;
  if (o.kind === "cerveja") return drawCerveja(ctx, cx, cy, t);
  if (o.kind === "fazol") return drawFazL(ctx, cx, cy, t, font);
  if (o.kind === "fantasma") return drawFantasma(ctx, o.x, o.y, o.w, o.h, t + o.seed, font);

  const flying = o.kind === "leao" || o.kind === "pacote";
  if (!o.knocked) groundShadow(ctx, cx, flying ? o.w / 2.5 : o.w / 1.8, flying ? 0.18 : 0.3);
  ctx.save();
  ctx.translate(cx, cy);
  if (o.knocked) ctx.rotate(o.rot);
  else if (flying) ctx.rotate(Math.sin(t * 8 + o.seed) * 0.12);
  ctx.translate(-cx, -cy);
  if (o.kind === "boleto") drawBoleto(ctx, o.x, o.y, o.w, o.h, o.text, font);
  else if (o.kind === "imposto") drawImposto(ctx, o.x, o.y, o.w, o.h, o.text, font);
  else if (o.kind === "leao") drawLeao(ctx, o.x, o.y, o.w, o.h, t + o.seed, font);
  else drawPacote(ctx, o.x, o.y, o.w, o.h, t + o.seed, font);
  ctx.restore();
}

function drawPromessa(ctx: CanvasRenderingContext2D, w: World, phase: Phase, font: string) {
  const pr = w.promessa;
  const dead = phase === "over";
  const settle = dead ? Math.min(1, Math.max(0, (w.deadT - 0.5) * 2)) : 0;
  const y = PROM_Y + (GROUND - 80 - PROM_Y) * settle + Math.sin(w.time * 3) * 6 * (1 - settle);
  let x = pr.x;

  if (pr.state === "reveal" || pr.state === "leave") {
    const r = REVEALS[pr.reveal];
    if (pr.state === "reveal" && pr.t < 0.45) {
      x += Math.sin(pr.t * 70) * 4;
      drawPicanha(ctx, x, y, 1, false);
      return;
    }
    const pop = pr.state === "reveal" ? Math.min(1, (pr.t - 0.45) * 5) : 1;
    ctx.save();
    if (pr.state === "leave") ctx.globalAlpha = Math.max(0, 1 - pr.t);
    ctx.translate(x, y);
    ctx.scale(0.6 + pop * 0.4, 0.6 + pop * 0.4);
    drawRevealed(ctx, r.kind, 0, 0, 1, r.paper ?? "", font);
    ctx.restore();
    if (pr.state === "reveal") outlinedText(ctx, r.label, x, y - 40, 8, "#ffffff", font);
    return;
  }

  if (!dead) glow(ctx, x, y, 60, "rgba(255,210,110,A)", 0.45);
  if (pr.state === "flee") {
    ctx.strokeStyle = "rgba(255,255,255,.75)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 44 - i * 6, y - 10 + i * 10);
      ctx.lineTo(x - 80 - i * 6, y - 10 + i * 10);
      ctx.stroke();
    }
  }
  drawPicanha(ctx, x, y, 1, dead);

  if (dead) {
    if (w.deadT > 0.5 && Math.abs(x - TALK_X) < 10) {
      const lines = TALK_LINES[Math.floor(w.score) % TALK_LINES.length];
      drawBubble(ctx, x + 50, y - 40 - lines.length * 16 - 16, lines, font, x + 4);
    }
    return;
  }
  outlinedText(ctx, pr.label, x, y - 36, 8, "#f2c14e", font);
  const metros = Math.max(1, Math.round(pr.gap * 80));
  outlinedText(ctx, `faltam ${metros}m`, x, y + 30, 6, "#ffffff", font);
}

export function render(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, w: World, phase: Phase, a: Assets) {
  const { font: FONT } = a;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== W * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }
  const sx = w.shake ? rand(-w.shake, w.shake) : 0;
  const sy = w.shake ? rand(-w.shake, w.shake) : 0;
  ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);

  if (w.stageT < 1) {
    drawStage(ctx, w.prevStage, w.scroll, w.time, FONT);
    ctx.globalAlpha = w.stageT;
  }
  drawStage(ctx, w.stage, w.scroll, w.time, FONT);
  ctx.globalAlpha = 1;

  const dead = phase === "over";
  if (phase !== "menu") drawPromessa(ctx, w, phase, FONT);

  for (const o of w.obstacles) {
    // no fim de jogo o fascismo hipotético some (nunca esteve lá)
    if (dead && o.kind === "fantasma") continue;
    drawObstacle(ctx, o, w.time, FONT);
  }

  drawRaul(ctx, w.player, a.head, dead, w.deadT, dead ? 0 : w.inv, w.time);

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

  // HUD
  if (phase !== "menu") {
    const blinkOn = w.scoreBlink > 0 && Math.floor(w.scoreBlink * 8) % 2 === 0;
    outlinedText(ctx, `HI ${pad5(a.best)}`, W - 150, 24, 12, "#a9bcae", FONT, "right");
    if (!blinkOn) outlinedText(ctx, pad5(w.score), W - 16, 24, 12, "#f3ead6", FONT, "right");
    outlinedText(ctx, "🥩 Picanhas comidas: 0", 16, 24, 11, "#f2c14e", FONT, "left");
    let hy = 44;
    if (w.alcancadas > 0) {
      outlinedText(ctx, `Promessas alcançadas: ${w.alcancadas}`, 16, hy, 8, "#a9bcae", FONT, "left");
      hy += 18;
    }
    if (w.cervejas > 0 || w.fascismos > 0) {
      const parts = [];
      if (w.cervejas > 0) parts.push(`🍺 ${w.cervejas}`);
      if (w.fascismos > 0) parts.push(`👻 ${w.fascismos}`);
      outlinedText(ctx, parts.join("   "), 16, hy, 8, "#ffd54a", FONT, "left");
      hy += 18;
    }
    if (w.inv > 0 && !dead) {
      outlinedText(ctx, "FAZ O L", 16, hy, 8, "#ff6b5e", FONT, "left");
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.fillRect(84, hy - 5, 104, 10);
      ctx.fillStyle = "#e0352a";
      ctx.fillRect(86, hy - 3, 100 * Math.min(1, w.inv / L_TIME), 6);
    }
  }

  // conquistas desbloqueadas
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

  if (phase === "menu") {
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.fillRect(0, 0, W, H);
    outlinedText(ctx, "PICANHA E CERVEJINHA", W / 2, 104, 26, "#f2c14e", FONT);
    // a estrela por trás da picanha prometida
    const my = 236 + Math.sin(w.time * 3) * 4;
    glow(ctx, W / 2, my, 80, "rgba(230,50,40,A)", 0.5);
    ctx.fillStyle = "#c8261d";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    starPath(ctx, W / 2, my, 62, Math.sin(w.time) * 0.08);
    ctx.fill();
    ctx.stroke();
    drawPicanha(ctx, W / 2, my, 0.9, true);
    outlinedText(ctx, "Corra atrás da picanha prometida. Ela tá logo ali.", W / 2, 148, 10, "#f3ead6", FONT);
    ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
    outlinedText(ctx, "ESPAÇO ou TOQUE pra começar", W / 2, 190, 12, "#ffffff", FONT);
    ctx.globalAlpha = 1;
  }

  if (dead) {
    outlinedText(ctx, "FIM DE JOGO", W / 2, 70, 22, "#e0352a", FONT);
    if (w.deadT > 0.8) {
      ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
      outlinedText(ctx, "espaço / toque: correr atrás de novo", W / 2, 300, 9, "#ffffff", FONT);
      ctx.globalAlpha = 1;
    }
  }

  if (w.flash > 0) {
    ctx.fillStyle = `rgba(224,53,42,${w.flash * 0.5})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
}
