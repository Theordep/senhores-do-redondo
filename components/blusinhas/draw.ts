// Desenhos do Taxa das Blusinhas (o Raul, o Leão e a estrela vêm do Picanha e Cervejinha)
import { GY, H, W, type Bomb, type Drop, type Lion, type Pkg } from "./config";
import { ITEMS } from "./texts";
import { drawFazL, drawLeao, starPath } from "../raul/draw";
import { glow, outlinedText } from "../shared/canvas";

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Cenário: a rua do Raul no fim da tarde, esperando o carteiro
// ---------------------------------------------------------------------------
export function drawBackground(ctx: Ctx, time: number, font: string) {
  const g = ctx.createLinearGradient(0, 0, 0, GY);
  g.addColorStop(0, "#23264a");
  g.addColorStop(0.6, "#7a4a6e");
  g.addColorStop(1, "#e59a62");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GY);

  // estrelinhas do céu (as de verdade)
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 40; i++) {
    const x = (i * 241) % W;
    const y = (i * 97) % 150;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time * 1.5 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // lua
  glow(ctx, 860, 60, 50, "rgba(255,240,200,A)", 0.4);
  ctx.fillStyle = "#f6edd0";
  ctx.beginPath();
  ctx.arc(860, 60, 20, 0, Math.PI * 2);
  ctx.fill();

  // casas
  const houses = [
    { x: 0, w: 150, h: 70, c: "#4b3a5a" },
    { x: 160, w: 120, h: 90, c: "#553f63" },
    { x: 300, w: 180, h: 64, c: "#4a3956" },
    { x: 500, w: 140, h: 84, c: "#57425f" },
    { x: 660, w: 150, h: 72, c: "#4b3a5a" },
    { x: 830, w: 130, h: 94, c: "#553f63" },
  ];
  for (const [k, hs] of houses.entries()) {
    const top = GY - 30 - hs.h;
    ctx.fillStyle = hs.c;
    ctx.fillRect(hs.x, top, hs.w, hs.h + 30);
    ctx.beginPath();
    ctx.moveTo(hs.x - 6, top + 2);
    ctx.lineTo(hs.x + hs.w / 2, top - 26);
    ctx.lineTo(hs.x + hs.w + 6, top + 2);
    ctx.closePath();
    ctx.fill();
    // janelas acesas
    ctx.fillStyle = "#ffd98a";
    for (let j = 0; j < Math.floor(hs.w / 50); j++) {
      ctx.globalAlpha = (k + j) % 3 === 0 ? 0.35 : 0.85;
      ctx.fillRect(hs.x + 16 + j * 50, top + 18, 18, 16);
    }
    ctx.globalAlpha = 1;
    // bandeira vermelha em casa sim, casa não
    if (k % 2 === 1) {
      ctx.fillStyle = "#2a2030";
      ctx.fillRect(hs.x + hs.w / 2, top - 48, 2, 24);
      ctx.fillStyle = "#c8261d";
      const wave = Math.sin(time * 3 + k) * 2;
      ctx.fillRect(hs.x + hs.w / 2 + 2, top - 48 + wave / 2, 22, 14);
      ctx.fillStyle = "#fff";
      starPath(ctx, hs.x + hs.w / 2 + 13, top - 41 + wave / 2, 4.5);
      ctx.fill();
    }
  }

  // muro e caixa de correio
  ctx.fillStyle = "#3a2f40";
  ctx.fillRect(0, GY - 30, W, 30);
  ctx.fillStyle = "#463a4d";
  for (let x = 0; x < W; x += 60) ctx.fillRect(x, GY - 30, 2, 30);
  ctx.fillStyle = "#c8261d";
  ctx.fillRect(70, GY - 54, 30, 22);
  ctx.fillRect(83, GY - 32, 4, 32);
  ctx.fillStyle = "#fff";
  ctx.font = `4px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CORREIO", 85, GY - 43);

  // calçada
  ctx.fillStyle = "#6b6370";
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = "#857c8a";
  ctx.fillRect(0, GY, W, 3);
  ctx.fillStyle = "#5a525f";
  for (let x = 0; x < W; x += 48) ctx.fillRect(x, GY + 3, 2, H - GY);
}

// ---------------------------------------------------------------------------
// Pacote da gringa, de paraquedas
// ---------------------------------------------------------------------------
export function drawPkg(ctx: Ctx, p: Pkg, time: number, font: string) {
  const sway = Math.sin(time * 1.4 + p.seed) * 0.12;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(sway);

  // paraquedas
  const cw = 46;
  ctx.fillStyle = p.taxed ? "#8d8a86" : "#f2f0ea";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -36, cw / 2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = p.taxed ? "#6d6a66" : "#ee6c2c";
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.arc(0, -36, cw / 2, Math.PI + (k * 2 + 0.5) * (Math.PI / 6), Math.PI + (k * 2 + 1.5) * (Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(30,30,30,.6)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-cw / 2, -36);
  ctx.lineTo(-11, -11);
  ctx.moveTo(cw / 2, -36);
  ctx.lineTo(11, -11);
  ctx.moveTo(0, -36);
  ctx.lineTo(0, -11);
  ctx.stroke();

  // caixa
  ctx.fillStyle = "#c99a5b";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.fillRect(-13, -11, 26, 22);
  ctx.strokeRect(-13, -11, 26, 22);
  ctx.fillStyle = "#e8d6a8";
  ctx.fillRect(-3, -11, 6, 22);
  // etiqueta da gringa
  ctx.fillStyle = "#fff";
  ctx.fillRect(-11, 1, 10, 7);
  ctx.fillStyle = "#222";
  ctx.fillRect(-10, 3, 8, 1);
  ctx.fillRect(-10, 5, 6, 1);

  if (p.taxed) {
    // mordida no canto
    ctx.fillStyle = "#3a2a20";
    ctx.beginPath();
    ctx.arc(13, -11, 8, Math.PI / 2, Math.PI);
    ctx.lineTo(13, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff";
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      const a = Math.PI / 2 + (k + 0.5) * (Math.PI / 6);
      ctx.moveTo(13 + Math.cos(a) * 8, -11 + Math.sin(a) * 8);
      ctx.lineTo(13 + Math.cos(a) * 4.5, -11 + Math.sin(a) * 4.5);
      ctx.lineTo(13 + Math.cos(a + 0.25) * 8, -11 + Math.sin(a + 0.25) * 8);
      ctx.fill();
    }
    // carimbo
    ctx.save();
    ctx.rotate(-0.25);
    ctx.fillStyle = "#d0302a";
    ctx.fillRect(-18, -4, 36, 10);
    ctx.fillStyle = "#fff";
    ctx.font = `5px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TAXADO", 0, 1.5);
    ctx.restore();
  }
  ctx.restore();

  // o que tem dentro
  outlinedText(ctx, ITEMS[p.item].name, p.x, p.y + 20, 5, p.taxed ? "#c9c3b5" : "#ffe9b0", font);
}

// ---------------------------------------------------------------------------
// Leões
// ---------------------------------------------------------------------------
export function drawLion(ctx: Ctx, l: Lion, time: number, font: string) {
  const t = time + l.seed;
  if (l.boss) {
    // Leãozão: o mesmo leão, só que 2x mais caro
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.scale(2, 2);
    drawLeao(ctx, -20, -18, 40, 36, t, font);
    ctx.restore();
    // coroa
    ctx.fillStyle = "#f2c14e";
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const cy = l.y - 44;
    ctx.moveTo(l.x - 22, cy + 12);
    ctx.lineTo(l.x - 22, cy - 4);
    ctx.lineTo(l.x - 11, cy + 4);
    ctx.lineTo(l.x, cy - 8);
    ctx.lineTo(l.x + 11, cy + 4);
    ctx.lineTo(l.x + 22, cy - 4);
    ctx.lineTo(l.x + 22, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const s = l.minion ? 0.75 : 1;
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.scale(s, s);
    if (l.state === "dive") ctx.rotate(Math.sin(t * 10) * 0.15);
    drawLeao(ctx, -20, -18, 40, 36, t, font);
    ctx.restore();
    if (l.ate) {
      // voltando com um pedaço de papelão na boca
      ctx.fillStyle = "#c99a5b";
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 1;
      ctx.fillRect(l.x - 5, l.y + 6, 10, 7);
      ctx.strokeRect(l.x - 5, l.y + 6, 10, 7);
    }
  }
  if (l.flash > 0) {
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.boss ? 40 : 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// Boletos, tiros e power-ups
// ---------------------------------------------------------------------------
export function drawBomb(ctx: Ctx, b: Bomb, font: string) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.sin(b.rot) * 0.4);
  ctx.fillStyle = "#f6f1e3";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.fillRect(-9, -12, 18, 24);
  ctx.strokeRect(-9, -12, 18, 24);
  ctx.fillStyle = "#222";
  for (let k = 0; k < 4; k++) ctx.fillRect(-6, -7 + k * 2, 2, 1.2 + (k % 2) * 0.5);
  ctx.fillStyle = "#d0302a";
  ctx.font = `5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("R$", 2, -6);
  ctx.fillStyle = "#222";
  for (let k = 0; k < 7; k++) ctx.fillRect(-7 + k * 2, 5, k % 3 ? 1 : 1.6, 5);
  ctx.restore();
}

export function drawShot(ctx: Ctx, x: number, y: number, t: number) {
  glow(ctx, x, y, 12, "rgba(255,80,60,A)", 0.5);
  ctx.fillStyle = "#e0352a";
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.5;
  starPath(ctx, x, y, 7, t * 8);
  ctx.fill();
  ctx.stroke();
}

export function drawDrop(ctx: Ctx, d: Drop, t: number, font: string) {
  // paraquedinha vermelho
  ctx.fillStyle = "#c8261d";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(d.x, d.y - 40, 20, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  starPath(ctx, d.x, d.y - 48, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(30,30,30,.6)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(d.x - 20, d.y - 40);
  ctx.lineTo(d.x - 6, d.y - 14);
  ctx.moveTo(d.x + 20, d.y - 40);
  ctx.lineTo(d.x + 6, d.y - 14);
  ctx.stroke();
  if (d.kind === "fazol") {
    drawFazL(ctx, d.x, d.y, t, font);
    return;
  }
  // envelope do 13º
  glow(ctx, d.x, d.y, 30, "rgba(120,230,120,A)", 0.45);
  ctx.fillStyle = "#e9f5e1";
  ctx.strokeStyle = "#1f5f2a";
  ctx.lineWidth = 2;
  ctx.fillRect(d.x - 18, d.y - 12, 36, 24);
  ctx.strokeRect(d.x - 18, d.y - 12, 36, 24);
  ctx.beginPath();
  ctx.moveTo(d.x - 18, d.y - 12);
  ctx.lineTo(d.x, d.y + 2);
  ctx.lineTo(d.x + 18, d.y - 12);
  ctx.stroke();
  outlinedText(ctx, "13º", d.x, d.y + 4, 8, "#7ee07e", font);
  outlinedText(ctx, "SALÁRIO", d.x, d.y + 22, 5, "#7ee07e", font);
}

/** coraçãozinho da paciência do Raul */
export function drawHeart(ctx: Ctx, x: number, y: number, s: number, full: boolean) {
  ctx.fillStyle = full ? "#e0352a" : "rgba(255,255,255,.15)";
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 0.9, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 0.9, x + s * 1.4, y, x, y + s * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
