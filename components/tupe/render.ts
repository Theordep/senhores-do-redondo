// Monta cada frame
import { GROUND, H, INV_TIME, PLAYER_X, W, rand, type Phase, type World } from "./config";
import {
  drawBoss,
  drawConta,
  drawGarcomPowerup,
  drawGarrafa,
  drawPlaca,
  drawPlayer,
  drawSache,
  drawStage,
  drawTaca,
  drawWaiter,
  drawWings,
} from "./draw";
import { drawBubble, outlinedText } from "../shared/canvas";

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

  // cenário (com transição entre fases)
  if (w.stageT < 1) {
    drawStage(ctx, w.prevStage, w.scroll, w.time, FONT);
    ctx.globalAlpha = w.stageT;
  }
  drawStage(ctx, w.stage, w.scroll, w.time, FONT);
  ctx.globalAlpha = 1;

  if (w.boss) drawBoss(ctx, w.boss, w.time, FONT);

  // obstáculos
  for (const o of w.obstacles) {
    const cx = o.x + o.w / 2;
    if (o.kind === "taca") {
      let alpha = 0.92 + Math.sin(w.time * 6) * 0.08;
      let scale = 1;
      if (o.vanish === "poof") {
        alpha *= 1 - o.vt;
        scale = 1 + o.vt * 0.7;
      } else if (o.vanish === "pisca") {
        alpha *= (Math.sin(o.vt * 50) > 0 ? 1 : 0.08) * (1 - o.vt * 0.6);
      } else if (o.vanish === "fuga") {
        alpha *= 1 - o.vt * 0.5;
      }
      const bottom = o.y + o.h;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(cx, bottom - o.h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -(bottom - o.h / 2));
      if (o.vanish === "fuga") {
        ctx.strokeStyle = "rgba(255,255,255,.6)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(cx - 40 - i * 8, bottom - 20 - i * 18);
          ctx.lineTo(cx - 70 - i * 8, bottom - 20 - i * 18);
          ctx.stroke();
        }
      }
      drawTaca(ctx, cx, bottom, w.time, FONT);
      ctx.restore();
    } else if (o.kind === "garcom") {
      drawGarcomPowerup(ctx, cx, o.y + o.h / 2, w.time, FONT);
    } else if (o.kind === "voador" || o.kind === "conta") {
      groundShadow(ctx, cx, o.w / 2.5, 0.18);
      const cy = o.y + o.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(w.time * 8 + o.seed) * (o.kind === "conta" ? 0.3 : 0.12));
      ctx.translate(-cx, -cy);
      if (o.kind === "voador") {
        drawWings(ctx, o.x, o.y, o.w, w.time + o.seed);
        drawSache(ctx, o.x, o.y, o.w, o.h, FONT, o.flavor);
      } else {
        drawConta(ctx, o.x, o.y, o.w, o.h, FONT);
      }
      ctx.restore();
    } else {
      groundShadow(ctx, cx, o.w / 1.8);
      ctx.save();
      if (o.rolling) {
        const cy = o.y + o.h / 2;
        ctx.translate(cx, cy);
        ctx.rotate(-w.time * 9);
        ctx.translate(-cx, -cy);
      } else if (o.kind === "sache") {
        const squash = 1 + Math.sin(w.time * 5 + o.seed) * 0.03;
        ctx.translate(cx, GROUND);
        ctx.scale(1 / squash, squash);
        ctx.translate(-cx, -GROUND);
      }
      if (o.kind === "sache") drawSache(ctx, o.x, o.y, o.w, o.h, FONT, o.flavor);
      else if (o.kind === "garrafa") drawGarrafa(ctx, o.x, o.y, o.w, o.h, FONT);
      else if (o.kind === "placa") drawPlaca(ctx, o.x, o.y, o.w, o.h, o.text, FONT);
      ctx.restore();
    }
  }

  const dead = phase === "over";

  // garçom ajudante durante a invencibilidade
  if (w.inv > 0 && !dead) {
    drawWaiter(ctx, PLAYER_X - 18, GROUND, w.time, true, 0.72, true);
  }

  drawPlayer(ctx, w.player, a.head, dead, w.deadT, dead ? 0 : w.inv, w.time);

  // garçom que vem abrir o chefão
  if (w.boss?.state === "defeated" && w.bossWaiterX < W + 60) {
    drawWaiter(ctx, w.bossWaiterX, GROUND, w.time, true, 1, true);
  }

  // garçom do fim de jogo
  if (dead && w.deadT > 0.5) {
    const target = PLAYER_X + 175;
    const walking = w.waiterX > target + 1;
    drawWaiter(ctx, w.waiterX, GROUND, w.time, walking);
    if (!walking) drawBubble(ctx, w.waiterX + 20, 92, ["Precisa de ajuda", "pra abrir, senhor?"], FONT, w.waiterX - 4);
  }

  for (const pt of w.particles) {
    ctx.globalAlpha = 1 - pt.life / pt.max;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  for (const pp of w.popups) {
    ctx.globalAlpha = Math.min(1, (1 - pp.life / pp.max) * 2);
    outlinedText(ctx, pp.text, Math.min(Math.max(pp.x, 170), W - 170), pp.y, pp.size, pp.color, FONT);
  }
  ctx.globalAlpha = 1;

  // HUD
  if (phase !== "menu") {
    const blinkOn = w.scoreBlink > 0 && Math.floor(w.scoreBlink * 8) % 2 === 0;
    outlinedText(ctx, `HI ${pad5(a.best)}`, W - 150, 24, 12, "#a9bcae", FONT, "right");
    if (!blinkOn) outlinedText(ctx, pad5(w.score), W - 16, 24, 12, "#f3ead6", FONT, "right");
    outlinedText(ctx, "🏆 Mundiais: 0", 16, 24, 11, "#f2c14e", FONT, "left");
    let hy = 44;
    if (w.tacas > 0) {
      outlinedText(ctx, `Taças que sumiram: ${w.tacas}`, 16, hy, 8, "#a9bcae", FONT, "left");
      hy += 18;
    }
    if (w.inv > 0 && !dead) {
      outlinedText(ctx, "GARÇOM", 16, hy, 8, "#f2c14e", FONT, "left");
      ctx.fillStyle = "rgba(0,0,0,.5)";
      ctx.fillRect(76, hy - 5, 104, 10);
      ctx.fillStyle = "#f2c14e";
      ctx.fillRect(78, hy - 3, 100 * (w.inv / INV_TIME), 6);
    }

    if (w.boss && w.boss.state !== "defeated" && !dead) {
      const b = w.boss;
      outlinedText(ctx, "SACHÊ CHEFÃO", W / 2, 54, 10, "#e0352a", FONT);
      const pipW = 18;
      const total = b.maxHp * pipW;
      const x0 = W / 2 - total / 2;
      for (let i = 0; i < b.maxHp; i++) {
        ctx.fillStyle = "rgba(0,0,0,.55)";
        ctx.fillRect(x0 + i * pipW, 64, pipW - 3, 9);
        if (i < b.hp) {
          ctx.fillStyle = "#e0352a";
          ctx.fillRect(x0 + i * pipW + 1, 65, pipW - 5, 7);
        }
      }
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
    ctx.fillStyle = "#f2c14e";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("🏅", x + 6, y + 1);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, x + 26, y + 1);
    ctx.globalAlpha = 1;
  });

  if (phase === "menu") {
    ctx.fillStyle = "rgba(0,0,0,.35)";
    ctx.fillRect(0, 0, W, H);
    outlinedText(ctx, "TUPE RUN", W / 2, 96, 34, "#f2c14e", FONT);
    outlinedText(ctx, "Pule os sachês. Ignore a taça: ela não existe.", W / 2, 148, 10, "#f3ead6", FONT);
    ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
    outlinedText(ctx, "ESPAÇO ou TOQUE pra começar", W / 2, 190, 12, "#ffffff", FONT);
    ctx.globalAlpha = 1;
  }

  if (dead) {
    outlinedText(ctx, "FIM DE JOGO", W / 2, 70, 22, "#e0352a", FONT);
    if (w.deadT > 0.8) {
      ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
      outlinedText(ctx, "espaço / toque: tentar abrir de novo", W / 2, 300, 9, "#ffffff", FONT);
      ctx.globalAlpha = 1;
    }
  }

  if (w.flash > 0) {
    ctx.fillStyle = `rgba(224,53,42,${w.flash * 0.5})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
}
