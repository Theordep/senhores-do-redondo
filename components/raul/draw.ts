// Tudo que é desenhado no Picanha e Cervejinha
import { GROUND, H, PLAYER_X, W, type Player, type RevealKind } from "./config";
import { glow, outlinedText } from "../shared/canvas";

type Ctx = CanvasRenderingContext2D;

/** repete um desenho ao longo da tela com parallax */
function tiled(scroll: number, factor: number, period: number, fn: (x: number, i: number) => void) {
  const off = (scroll * factor) % period;
  const base = Math.floor((scroll * factor) / period);
  for (let i = -1; i < W / period + 2; i++) fn(i * period - off, base + i);
}

function skyGradient(ctx: Ctx, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, c] of stops) g.addColorStop(at, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND);
}

/** estrela de 5 pontas (a do partido) */
export function starPath(ctx: Ctx, x: number, y: number, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.44 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** bandeira vermelha com a estrela branca, presa num mastro à esquerda */
function starFlag(ctx: Ctx, x: number, y: number, w: number, h: number, wave: number) {
  ctx.fillStyle = "#c8261d";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w / 2, y + wave, x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.quadraticCurveTo(x + w / 2, y + h + wave, x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff";
  starPath(ctx, x + w / 2, y + h / 2 + wave / 2, h * 0.32);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Fase 1: churrasco no quintal (só tem linguiça)
// ---------------------------------------------------------------------------
function drawQuintal(ctx: Ctx, scroll: number, time: number, font: string) {
  skyGradient(ctx, [
    [0, "#7fbfe6"],
    [0.75, "#f4d9a6"],
  ]);

  // casas ao fundo
  tiled(scroll, 0.15, 230, (x, i) => {
    const h = 60 + ((i * 37) % 40);
    const colors = ["#e9b872", "#d98e73", "#9fc5a8", "#c7a2c9"];
    ctx.fillStyle = colors[Math.abs(i) % colors.length];
    ctx.fillRect(x, 150 - h + 40, 150, h);
    ctx.fillStyle = "#a4553f";
    ctx.beginPath();
    ctx.moveTo(x - 8, 150 - h + 42);
    ctx.lineTo(x + 75, 150 - h + 6);
    ctx.lineTo(x + 158, 150 - h + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(40,60,80,.55)";
    ctx.fillRect(x + 22, 150 - h + 60, 22, 20);
    ctx.fillRect(x + 100, 150 - h + 60, 22, 20);
    // bandeira no telhado (toda casa da rua tem uma)
    if (i % 2 === 0) {
      ctx.fillStyle = "#5a4636";
      ctx.fillRect(x + 74, 150 - h - 22, 2, 30);
      starFlag(ctx, x + 76, 150 - h - 22, 24, 16, Math.sin(time * 3 + i) * 2);
    }
  });

  // muro
  tiled(scroll, 0.4, 120, (x, i) => {
    ctx.fillStyle = "#e3d5b8";
    ctx.fillRect(x, 150, 120, GROUND - 150);
    ctx.fillStyle = "#c9b994";
    ctx.fillRect(x, 146, 120, 8);
    ctx.fillStyle = "rgba(0,0,0,.08)";
    ctx.fillRect(x + 118, 154, 2, GROUND - 154);
    if (i % 3 === 0) {
      // cobogó
      ctx.fillStyle = "rgba(90,70,40,.35)";
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) ctx.fillRect(x + 20 + c * 22, 172 + r * 20, 14, 12);
    }
  });

  // varal
  tiled(scroll, 0.4, 900, (x) => {
    const x0 = x + 520;
    ctx.fillStyle = "#6b5a45";
    ctx.fillRect(x0, 120, 4, GROUND - 120);
    ctx.fillRect(x0 + 200, 120, 4, GROUND - 120);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + 2, 124);
    ctx.quadraticCurveTo(x0 + 102, 140, x0 + 202, 124);
    ctx.stroke();
    const clothes = ["#d33", "#36c", "#fff", "#e9b"];
    clothes.forEach((c, k) => {
      const cx = x0 + 30 + k * 44;
      const sway = Math.sin(time * 2 + k) * 2;
      ctx.fillStyle = c;
      ctx.fillRect(cx + sway, 130, 26, k % 2 ? 30 : 22);
      ctx.fillRect(cx - 5 + sway, 130, 36, 8);
      if (k === 0) {
        // a camisa de domingo
        ctx.fillStyle = "#fff";
        starPath(ctx, cx + 13 + sway, 142, 6);
        ctx.fill();
      }
    });
  });

  // churrasqueira de tijolo
  tiled(scroll, 0.4, 900, (x) => {
    const x0 = x + 120;
    ctx.fillStyle = "#a9472f";
    ctx.fillRect(x0, 168, 110, GROUND - 168);
    ctx.fillRect(x0 + 30, 96, 50, 72);
    ctx.fillStyle = "rgba(0,0,0,.18)";
    for (let r = 0; r < 9; r++) {
      ctx.fillRect(x0, 172 + r * 11, 110, 1.5);
      ctx.fillRect(x0 + 30, 100 + r * 8, 50, 1.2);
    }
    ctx.fillStyle = "#2a1a14";
    ctx.fillRect(x0 + 10, 184, 90, 30);
    ctx.fillStyle = "#ff8a2a";
    ctx.fillRect(x0 + 14, 206, 82, 5);
    // linguiças (picanha não tem)
    ctx.fillStyle = "#9c3b24";
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.roundRect(x0 + 16 + k * 21, 192, 17, 7, 3);
      ctx.fill();
    }
    // fumaça
    for (let k = 0; k < 3; k++) {
      const ph = (time * 0.6 + k / 3) % 1;
      ctx.fillStyle = `rgba(230,230,230,${0.45 * (1 - ph)})`;
      ctx.beginPath();
      ctx.arc(x0 + 55 + Math.sin(ph * 6 + k) * 8, 92 - ph * 60, 8 + ph * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fff8e1";
    ctx.fillRect(x0 + 8, 230, 94, 22);
    ctx.fillStyle = "#b2301e";
    ctx.font = `6px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SÓ LINGUIÇA", x0 + 55, 241);
  });

  // chão: grama + terra
  ctx.fillStyle = "#8a6a45";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "#5fa046";
  ctx.fillRect(0, GROUND, W, 7);
  ctx.fillStyle = "#4b8538";
  tiled(scroll, 1, 26, (x) => {
    ctx.fillRect(x, GROUND + 4, 3, 6);
    ctx.fillRect(x + 12, GROUND + 3, 2, 5);
  });
  ctx.fillStyle = "#6f5436";
  tiled(scroll, 1, 90, (x, i) => {
    ctx.fillRect(x + (i % 3) * 20, GROUND + 22 + (i % 2) * 14, 8, 4);
  });
}

// ---------------------------------------------------------------------------
// Fase 2: açougue (picanha acabou)
// ---------------------------------------------------------------------------
function drawAcougue(ctx: Ctx, scroll: number, time: number, font: string) {
  ctx.fillStyle = "#eef2ef";
  ctx.fillRect(0, 0, W, GROUND);
  // azulejo
  ctx.fillStyle = "#cfd9d4";
  tiled(scroll, 0.4, 26, (x) => ctx.fillRect(x, 0, 1.5, GROUND));
  for (let y = 0; y < GROUND; y += 26) ctx.fillRect(0, y, W, 1.5);
  ctx.fillStyle = "#2e7d4f";
  ctx.fillRect(0, 52, W, 10);

  // trilho de ganchos vazios
  ctx.fillStyle = "#8d9799";
  ctx.fillRect(0, 74, W, 5);
  tiled(scroll, 0.4, 70, (x, i) => {
    ctx.strokeStyle = "#7a8486";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 30, 79);
    ctx.lineTo(x + 30, 96);
    ctx.arc(x + 25, 96, 5, 0, Math.PI);
    ctx.stroke();
    if (i % 5 === 0) {
      ctx.fillStyle = "#f4e04d";
      ctx.fillRect(x + 14, 104, 34, 14);
      ctx.fillStyle = "#222";
      ctx.font = `5px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ACABOU", x + 31, 111);
    }
  });

  // quadro de preços
  tiled(scroll, 0.4, 1000, (x) => {
    const bx = x + 300;
    ctx.fillStyle = "#6b4a2b";
    ctx.fillRect(bx - 6, 124, 252, 92);
    ctx.fillStyle = "#1f2a24";
    ctx.fillRect(bx, 130, 240, 80);
    ctx.fillStyle = "#f3f0e0";
    ctx.font = `8px ${font}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("PICANHA ... 1 RIM", bx + 12, 148);
    ctx.fillText("ACÉM .... MEIO RIM", bx + 12, 168);
    ctx.fillText("OVO .... 13X S/JUROS", bx + 12, 188);
    ctx.fillStyle = "#f2c14e";
    ctx.font = `6px ${font}`;
    ctx.fillText("* preço sujeito a imposto novo", bx + 12, 203);
  });

  // balcão (atrás de tudo, meio apagado)
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#b9c4c6";
  ctx.fillRect(0, 226, W, GROUND - 226);
  ctx.fillStyle = "rgba(160,215,235,.7)";
  ctx.fillRect(0, 218, W, 12);
  ctx.globalAlpha = 1;

  // piso xadrez
  const t = 24;
  const off = scroll % (t * 2);
  for (let r = 0; r < 2; r++) {
    for (let i = -2; i < W / t + 2; i++) {
      ctx.fillStyle = (i + r) % 2 === 0 ? "#b8322a" : "#efe6d8";
      ctx.fillRect(i * t - off, GROUND + r * t, t, t);
    }
  }
  ctx.fillStyle = "#7c1f19";
  ctx.fillRect(0, GROUND, W, 3);
  void time;
}

// ---------------------------------------------------------------------------
// Fase 3: Brasília ao pôr do sol
// ---------------------------------------------------------------------------
function drawBrasilia(ctx: Ctx, scroll: number, time: number, font: string) {
  skyGradient(ctx, [
    [0, "#2b1f50"],
    [0.55, "#c4573c"],
    [1, "#f3a85c"],
  ]);
  glow(ctx, 700, 190, 120, "rgba(255,210,120,A)", 0.6);
  ctx.fillStyle = "#ffd27a";
  ctx.beginPath();
  ctx.arc(700, 190, 34, 0, Math.PI * 2);
  ctx.fill();

  // silhueta modernista genérica: plataforma, duas torres, cuia pra cima e cúpula
  tiled(scroll, 0.12, 1300, (x) => {
    ctx.fillStyle = "#3b2846";
    const b = 214;
    ctx.fillRect(x + 100, b, 560, 10);
    ctx.fillRect(x + 360, b - 120, 26, 120);
    ctx.fillRect(x + 392, b - 120, 26, 120);
    ctx.fillRect(x + 355, b - 70, 68, 6);
    ctx.beginPath();
    ctx.moveTo(x + 180, b - 40);
    ctx.quadraticCurveTo(x + 240, b + 10, x + 300, b - 40);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 520, b, 50, 32, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    // prédios iguaizinhos
    for (let k = 0; k < 6; k++) ctx.fillRect(x + 720 + k * 70, b - 50, 40, 60);
  });

  // cerrado
  ctx.fillStyle = "#c7a24f";
  ctx.fillRect(0, 224, W, GROUND - 224);
  ctx.fillStyle = "#b08b3d";
  tiled(scroll, 0.5, 40, (x, i) => ctx.fillRect(x, 232 + (i % 3) * 12, 18, 2));
  tiled(scroll, 0.5, 520, (x) => {
    const tx = x + 90;
    ctx.strokeStyle = "#4a3326";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tx, 250);
    ctx.quadraticCurveTo(tx + 12, 220, tx - 6, 196);
    ctx.moveTo(tx + 4, 222);
    ctx.quadraticCurveTo(tx + 24, 210, tx + 30, 192);
    ctx.stroke();
    ctx.fillStyle = "#6f7b3a";
    ctx.beginPath();
    ctx.arc(tx - 8, 190, 14, 0, Math.PI * 2);
    ctx.arc(tx + 30, 186, 12, 0, Math.PI * 2);
    ctx.fill();
  });

  // faixa
  tiled(scroll, 0.5, 1500, (x) => {
    const fx = x + 600;
    ctx.fillStyle = "#5a4636";
    ctx.fillRect(fx, 150, 4, 100);
    ctx.fillRect(fx + 270, 150, 4, 100);
    const wave = Math.sin(time * 2) * 2;
    ctx.fillStyle = "#f4efe2";
    ctx.fillRect(fx + 4, 154 + wave, 266, 34);
    ctx.fillStyle = "#b8322a";
    ctx.font = `8px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PROGRAMA PICANHA", fx + 137, 165 + wave);
    ctx.fillText("EM ESTUDO", fx + 137, 179 + wave);
    // bandeirinhas no topo dos mastros
    ctx.fillStyle = "#5a4636";
    ctx.fillRect(fx, 122, 3, 30);
    ctx.fillRect(fx + 270, 122, 3, 30);
    starFlag(ctx, fx + 3, 122, 26, 18, Math.sin(time * 3) * 3);
    starFlag(ctx, fx + 273, 122, 26, 18, Math.sin(time * 3 + 1) * 3);
  });

  // chão de terra vermelha
  ctx.fillStyle = "#9a4e2c";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "#b8653a";
  ctx.fillRect(0, GROUND, W, 4);
  ctx.fillStyle = "#7f3f22";
  tiled(scroll, 1, 70, (x, i) => ctx.fillRect(x + (i % 4) * 9, GROUND + 14 + (i % 3) * 10, 10, 3));
}

// ---------------------------------------------------------------------------
// Fase 4: ato contra o fascismo hipotético
// ---------------------------------------------------------------------------
const PLACAS = [
  "FORA|FASCISMO",
  "(HIPOTÉTICO)",
  "NÃO|PASSARÁ",
  "(NUNCA VEIO)",
  "SALVEI A|DEMOCRACIA",
  "DE NOVO",
  "O AMOR|VENCEU",
  "CADÊ A|PICANHA?",
];

function drawAto(ctx: Ctx, scroll: number, time: number, font: string) {
  skyGradient(ctx, [
    [0, "#8fa6bd"],
    [1, "#d9dde0"],
  ]);

  // prédios
  tiled(scroll, 0.12, 160, (x, i) => {
    const h = 90 + ((i * 53) % 70);
    ctx.fillStyle = i % 2 ? "#9aa3ab" : "#838d96";
    ctx.fillRect(x, 200 - h, 120, h + 30);
    ctx.fillStyle = "rgba(40,55,70,.35)";
    for (let r = 0; r < h / 22 - 1; r++)
      for (let c = 0; c < 4; c++) ctx.fillRect(x + 12 + c * 27, 212 - h + r * 22, 14, 12);
  });

  // carro de som
  tiled(scroll, 0.3, 1100, (x) => {
    const tx = x + 420;
    ctx.fillStyle = "#e9e4d6";
    ctx.fillRect(tx, 140, 230, 78);
    ctx.fillStyle = "#b8322a";
    ctx.fillRect(tx + 230, 168, 54, 50);
    ctx.fillStyle = "rgba(160,215,235,.9)";
    ctx.fillRect(tx + 248, 174, 30, 18);
    ctx.fillStyle = "#222";
    for (const k of [40, 190, 258]) {
      ctx.beginPath();
      ctx.arc(tx + k, 220, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    // caixas de som
    ctx.fillStyle = "#2a2a2a";
    ctx.fillRect(tx + 10, 108, 34, 32);
    ctx.fillRect(tx + 186, 108, 34, 32);
    ctx.fillStyle = "#555";
    const thump = 1 + Math.abs(Math.sin(time * 9)) * 0.15;
    for (const k of [27, 203]) {
      ctx.beginPath();
      ctx.arc(tx + k, 124, 10 * thump, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#b8322a";
    ctx.font = `8px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ATO CONTRA O", tx + 115, 160);
    ctx.fillText("FASCISMO", tx + 115, 176);
    ctx.font = `6px ${font}`;
    ctx.fillStyle = "#555";
    ctx.fillText("(hipotético)", tx + 115, 192);
    ctx.fillStyle = "#c8261d";
    starPath(ctx, tx + 115, 206, 7);
    ctx.fill();
  });

  // multidão de camisa vermelha, com bandeiras e plaquinhas
  // (mais apagada, pra não sumir com os obstáculos)
  ctx.globalAlpha = 0.7;
  tiled(scroll, 0.45, 44, (x, i) => {
    const jump = Math.abs(Math.sin(time * 5 + i * 1.7)) * 3;
    const by = 240 - jump + (i % 2) * 4;
    ctx.fillStyle = ["#a8453d", "#8f3a33", "#b5514a"][Math.abs(i) % 3];
    ctx.beginPath();
    ctx.roundRect(x + 6, by, 22, 40, 7);
    ctx.fill();
    ctx.fillStyle = ["#e2ae86", "#b98361", "#8a5a3c", "#f0c8a4"][Math.abs(i * 7) % 4];
    ctx.beginPath();
    ctx.arc(x + 17, by - 7, 8, 0, Math.PI * 2);
    ctx.fill();
    if (i % 4 === 0) {
      ctx.fillStyle = "#5a4636";
      ctx.fillRect(x + 26, by - 56, 2, 56);
      starFlag(ctx, x + 28, by - 56, 30, 20, Math.sin(time * 4 + i) * 3);
    } else if (i % 4 === 2) {
      const [l1, l2] = PLACAS[Math.abs(i >> 1) % PLACAS.length].split("|");
      ctx.fillStyle = "#5a4636";
      ctx.fillRect(x + 16, by - 30, 2, 30);
      ctx.fillStyle = "#fbf7ea";
      ctx.fillRect(x - 16, by - 52, 66, 24);
      ctx.fillStyle = "#b8322a";
      ctx.font = `5px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (l2) {
        ctx.fillText(l1, x + 17, by - 44);
        ctx.fillText(l2, x + 17, by - 36);
      } else ctx.fillText(l1, x + 17, by - 40);
    }
  });
  ctx.globalAlpha = 1;

  // asfalto
  ctx.fillStyle = "#4a4d52";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "#6a6e74";
  ctx.fillRect(0, GROUND, W, 4);
  ctx.fillStyle = "#e9c84a";
  tiled(scroll, 1, 80, (x) => ctx.fillRect(x, GROUND + 22, 40, 4));
}

export function drawStage(ctx: Ctx, stage: number, scroll: number, time: number, font: string) {
  if (stage === 1) drawAcougue(ctx, scroll, time, font);
  else if (stage === 2) drawBrasilia(ctx, scroll, time, font);
  else if (stage === 3) drawAto(ctx, scroll, time, font);
  else drawQuintal(ctx, scroll, time, font);
}

// ---------------------------------------------------------------------------
// Obstáculos
// ---------------------------------------------------------------------------
function angryEyes(ctx: Ctx, cx: number, cy: number, gap: number) {
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(cx - gap, cy, 2.6, 0, Math.PI * 2);
  ctx.arc(cx + gap, cy, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - gap - 5, cy - 6);
  ctx.lineTo(cx - gap + 3, cy - 3);
  ctx.moveTo(cx + gap + 5, cy - 6);
  ctx.lineTo(cx + gap - 3, cy - 3);
  ctx.stroke();
}

export function drawBoleto(ctx: Ctx, x: number, y: number, w: number, h: number, text: string, font: string) {
  ctx.fillStyle = "#faf6e8";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#2c5aa0";
  ctx.fillRect(x + 2, y + 2, w - 4, 10);
  ctx.fillStyle = "#fff";
  ctx.font = `5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BOLETO", x + w / 2, y + 7.5);
  ctx.fillStyle = "#222";
  ctx.font = `6px ${font}`;
  ctx.fillText(text, x + w / 2, y + 20);
  angryEyes(ctx, x + w / 2, y + h * 0.5, w * 0.18);
  // código de barras
  ctx.fillStyle = "#222";
  for (let i = 0; i < w - 10; i += 3) {
    ctx.fillRect(x + 5 + i, y + h - 13, i % 6 === 0 ? 2 : 1, 9);
  }
  // carimbo
  ctx.save();
  ctx.translate(x + w / 2, y + h * 0.68);
  ctx.rotate(-0.25);
  ctx.strokeStyle = "#d0302a";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-w * 0.42, -5, w * 0.84, 10);
  ctx.fillStyle = "#d0302a";
  ctx.font = `4px ${font}`;
  ctx.fillText("VENCE HOJE", 0, 0.5);
  ctx.restore();
}

export function drawImposto(ctx: Ctx, x: number, y: number, w: number, h: number, text: string, font: string) {
  const boardH = h * 0.62;
  ctx.fillStyle = "#555";
  ctx.fillRect(x + w * 0.22, y + boardH - 4, 5, h - boardH + 4);
  ctx.fillRect(x + w * 0.72, y + boardH - 4, 5, h - boardH + 4);
  ctx.fillStyle = "#c8261d";
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, boardH, 6);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 1.5, y - 1.5, w + 3, boardH + 3, 7);
  ctx.stroke();
  const [l1, l2] = text.split("|");
  ctx.fillStyle = "#fff";
  ctx.font = `6px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(l1, x + w / 2, y + 12);
  ctx.fillText(l2 ?? "", x + w / 2, y + 23);
  ctx.fillStyle = "#ffd54a";
  ctx.font = `14px ${font}`;
  ctx.fillText("%", x + w / 2, y + boardH - 13);
}

export function drawWings(ctx: Ctx, x: number, y: number, w: number, t: number) {
  const flap = Math.sin(t * 22) * 0.7;
  ctx.fillStyle = "rgba(255,255,255,.92)";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    const ax = side < 0 ? x + 6 : x + w - 6;
    ctx.save();
    ctx.translate(ax, y + 6);
    ctx.rotate(side * (0.5 + flap));
    ctx.beginPath();
    ctx.ellipse(side * 14, -6, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawLeao(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, font: string) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.min(w, h) / 2;
  drawWings(ctx, x, y + 4, w, t);
  // juba
  ctx.fillStyle = "#a8561c";
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + t * 0.5;
    const rr = i % 2 ? r : r * 0.8;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // cara
  ctx.fillStyle = "#f0b443";
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  angryEyes(ctx, cx, cy - 3, r * 0.24);
  ctx.fillStyle = "#5a2a14";
  ctx.beginPath();
  ctx.moveTo(cx - 3, cy + 2);
  ctx.lineTo(cx + 3, cy + 2);
  ctx.lineTo(cx, cy + 5);
  ctx.closePath();
  ctx.fill();
  // boca aberta
  ctx.fillStyle = "#7a1a12";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 9, 5, 3 + Math.abs(Math.sin(t * 6)) * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // crachá
  ctx.fillStyle = "#fff";
  ctx.fillRect(cx - 17, y + h - 4, 34, 9);
  ctx.strokeRect(cx - 17, y + h - 4, 34, 9);
  ctx.fillStyle = "#1a4f9c";
  ctx.font = `4px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RECEITA", cx, y + h + 0.5);
}

export function drawPacote(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, font: string) {
  drawWings(ctx, x, y + 2, w, t);
  ctx.fillStyle = "#c99a5b";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#e8d6a8";
  ctx.fillRect(x + w / 2 - 4, y, 8, h);
  ctx.fillStyle = "#d0302a";
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.2);
  ctx.fillRect(-w * 0.5, -6, w, 12);
  ctx.fillStyle = "#fff";
  ctx.font = `5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TAXADO", 0, 0.5);
  ctx.restore();
}

export function drawCerveja(ctx: Ctx, cx: number, cy: number, t: number) {
  const bob = Math.sin(t * 5 + cx * 0.05) * 2;
  const y = cy + bob;
  glow(ctx, cx, y, 22, "rgba(255,220,90,A)", 0.35);
  ctx.fillStyle = "#cfd3d6";
  ctx.fillRect(cx - 9, y - 16, 18, 4);
  ctx.fillStyle = "#e9b524";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - 10, y - 13, 20, 28, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b8322a";
  ctx.fillRect(cx - 10, y - 2, 20, 8);
  ctx.fillStyle = "rgba(255,255,255,.55)";
  ctx.fillRect(cx - 7, y - 11, 3, 22);
  // gotinhas geladas
  ctx.fillStyle = "rgba(255,255,255,.8)";
  ctx.fillRect(cx + 4, y - 8, 2, 3);
  ctx.fillRect(cx + 2, y + 9, 2, 3);
}

/** mão fazendo o L (ângulo 0 = indicador pra cima) */
function lHand(ctx: Ctx, x: number, y: number, s = 1) {
  ctx.fillStyle = "#e9b48c";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 5 * s, y - 4 * s, 10 * s, 9 * s, 3 * s);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x - 4 * s, y - 20 * s, 5 * s, 18 * s, 2 * s);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 3 * s, y - 3 * s, 11 * s, 5 * s, 2 * s);
  ctx.fill();
  ctx.stroke();
}

export function drawFazL(ctx: Ctx, cx: number, cy: number, t: number, font: string) {
  const pulse = 1 + Math.sin(t * 6) * 0.06;
  glow(ctx, cx, cy, 40, "rgba(230,50,40,A)", 0.5);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#d0261c";
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  lHand(ctx, -3, 8, 0.85);
  ctx.restore();
  outlinedText(ctx, "FAZ O L", cx, cy + 30, 6, "#ffd54a", font);
}

/** o fascismo hipotético: um lençol tracejado, meio transparente, que nunca fez nada com ninguém */
export function drawFantasma(ctx: Ctx, x: number, y: number, w: number, h: number, t: number, font: string) {
  const cx = x + w / 2;
  const flicker = 0.45 + Math.sin(t * 7) * 0.15 + Math.sin(t * 2.3) * 0.1;
  ctx.save();
  ctx.globalAlpha = flicker;
  ctx.fillStyle = "#e6e9f2";
  ctx.strokeStyle = "#3a3f55";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + w / 2);
  ctx.arc(cx, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  // barra ondulada do lençol
  const waves = 4;
  for (let k = 0; k < waves; k++) {
    const x1 = x + w - (k + 0.5) * (w / waves);
    const x2 = x + w - (k + 1) * (w / waves);
    ctx.quadraticCurveTo(x1, y + h - 8 + Math.sin(t * 6 + k) * 3, x2, y + h);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // olhos de "?"
  ctx.fillStyle = "#3a3f55";
  ctx.font = `10px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("?", cx - 8, y + w / 2);
  ctx.fillText("?", cx + 8, y + w / 2);
  ctx.beginPath();
  ctx.ellipse(cx, y + w / 2 + 12, 4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  outlinedText(ctx, "FASCISMO", cx, y - 18, 6, "#d7dbe8", font);
  outlinedText(ctx, "HIPOTÉTICO", cx, y - 8, 6, "#d7dbe8", font);
}

// ---------------------------------------------------------------------------
// A promessa e o que ela vira
// ---------------------------------------------------------------------------
function face(ctx: Ctx, cx: number, cy: number, s: number, happy: boolean) {
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(cx - 8 * s, cy, 2.4 * s, 0, Math.PI * 2);
  ctx.arc(cx + 8 * s, cy, 2.4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  if (happy) ctx.arc(cx, cy + 3 * s, 6 * s, 0.15 * Math.PI, 0.85 * Math.PI);
  else {
    ctx.moveTo(cx - 5 * s, cy + 8 * s);
    ctx.lineTo(cx + 5 * s, cy + 8 * s);
  }
  ctx.stroke();
}

export function drawPicanha(ctx: Ctx, cx: number, cy: number, s: number, withFace: boolean) {
  // fatia em arco: capa de gordura por fora, carne por dentro
  const slice = (inset: number) => {
    ctx.beginPath();
    ctx.moveTo(cx - (38 - inset) * s, cy + 14 * s);
    ctx.quadraticCurveTo(cx - (34 - inset) * s, cy - (22 - inset) * s, cx, cy - (24 - inset) * s);
    ctx.quadraticCurveTo(cx + (34 - inset) * s, cy - (22 - inset) * s, cx + (38 - inset) * s, cy + 14 * s);
    ctx.closePath();
  };
  ctx.strokeStyle = "#2a0f0a";
  ctx.lineWidth = 2;
  ctx.fillStyle = "#f7e7bf";
  slice(0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#c2362c";
  slice(8);
  ctx.fill();
  // marmoreio e marca de grelha
  ctx.fillStyle = "rgba(255,230,210,.65)";
  ctx.fillRect(cx - 18 * s, cy + 4 * s, 7 * s, 2 * s);
  ctx.fillRect(cx + 8 * s, cy - 4 * s, 8 * s, 2 * s);
  ctx.save();
  slice(8);
  ctx.clip();
  ctx.strokeStyle = "rgba(60,15,10,.55)";
  ctx.lineWidth = 3 * s;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 15 * s - 8 * s, cy - 14 * s);
    ctx.lineTo(cx + i * 15 * s + 8 * s, cy + 14 * s);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "#2a0f0a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 38 * s, cy + 14 * s);
  ctx.lineTo(cx + 38 * s, cy + 14 * s);
  ctx.stroke();
  if (withFace) face(ctx, cx, cy - 2 * s, s, true);
}

function drawAcem(ctx: Ctx, cx: number, cy: number, s: number) {
  ctx.fillStyle = "#7f3b2c";
  ctx.strokeStyle = "#2a0f0a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 30 * s, cy);
  ctx.quadraticCurveTo(cx - 24 * s, cy - 16 * s, cx - 4 * s, cy - 12 * s);
  ctx.quadraticCurveTo(cx + 18 * s, cy - 20 * s, cx + 30 * s, cy - 2 * s);
  ctx.quadraticCurveTo(cx + 26 * s, cy + 16 * s, cx, cy + 12 * s);
  ctx.quadraticCurveTo(cx - 22 * s, cy + 18 * s, cx - 30 * s, cy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,230,210,.8)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 20 * s, cy - 2 * s);
  ctx.bezierCurveTo(cx - 10 * s, cy - 8 * s, cx, cy + 6 * s, cx + 18 * s, cy - 4 * s);
  ctx.moveTo(cx - 12 * s, cy + 8 * s);
  ctx.bezierCurveTo(cx - 4 * s, cy + 2 * s, cx + 6 * s, cy + 10 * s, cx + 14 * s, cy + 6 * s);
  ctx.stroke();
}

function drawOvo(ctx: Ctx, cx: number, cy: number, s: number) {
  ctx.fillStyle = "#fbfbf6";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 26 * s, cy);
  ctx.bezierCurveTo(cx - 30 * s, cy - 18 * s, cx - 4 * s, cy - 20 * s, cx + 6 * s, cy - 14 * s);
  ctx.bezierCurveTo(cx + 30 * s, cy - 16 * s, cx + 32 * s, cy + 8 * s, cx + 16 * s, cy + 14 * s);
  ctx.bezierCurveTo(cx, cy + 20 * s, cx - 22 * s, cy + 16 * s, cx - 26 * s, cy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f6b624";
  ctx.beginPath();
  ctx.arc(cx + 2 * s, cy - 1 * s, 9 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.7)";
  ctx.beginPath();
  ctx.arc(cx - 1 * s, cy - 4 * s, 2.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawPapel(ctx: Ctx, cx: number, cy: number, s: number, stamp: string, font: string) {
  const w = 44 * s;
  const h = 54 * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.06);
  ctx.fillStyle = "#fbf8ee";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = "#9aa3a8";
  for (let i = 0; i < 6; i++) ctx.fillRect(-w / 2 + 6 * s, -h / 2 + 8 * s + i * 7 * s, w - 12 * s - (i % 2) * 8 * s, 2 * s);
  ctx.rotate(-0.35);
  ctx.strokeStyle = "#d0302a";
  ctx.lineWidth = 2;
  const sw = stamp.length > 4 ? 46 * s : 28 * s;
  ctx.strokeRect(-sw / 2, -8 * s, sw, 16 * s);
  ctx.fillStyle = "#d0302a";
  ctx.font = `${Math.round((stamp.length > 4 ? 5 : 9) * s)}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(stamp, 0, 1);
  ctx.restore();
}

function drawOsso(ctx: Ctx, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.2);
  ctx.fillStyle = "#f1ead4";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22 * s, -5 * s, 44 * s, 10 * s, 4 * s);
  for (const sx of [-1, 1]) {
    ctx.moveTo(sx * 24 * s + 7 * s, -6 * s);
    ctx.arc(sx * 24 * s, -6 * s, 7 * s, 0, Math.PI * 2);
    ctx.moveTo(sx * 24 * s + 7 * s, 6 * s);
    ctx.arc(sx * 24 * s, 6 * s, 7 * s, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f1ead4";
  ctx.fillRect(-21 * s, -4 * s, 42 * s, 8 * s);
  ctx.restore();
}

function drawNota(ctx: Ctx, cx: number, cy: number, s: number, font: string) {
  const w = 40 * s;
  const h = 58 * s;
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.fillStyle = "#fffdf6";
  ctx.strokeStyle = "#222";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  for (let i = 0; i < 6; i++) ctx.lineTo(x + w - (i + 0.5) * (w / 6), y + h + (i % 2 ? 0 : -5 * s));
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#222";
  ctx.font = `${Math.round(5 * s)}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("IMPOSTO", cx, y + 10 * s);
  ctx.fillStyle = "#9aa3a8";
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 5 * s, y + 18 * s + i * 7 * s, w - 10 * s, 2 * s);
  ctx.fillStyle = "#d0302a";
  ctx.font = `${Math.round(6 * s)}px ${font}`;
  ctx.fillText("R$ ∞", cx, y + h - 10 * s);
}

export function drawRevealed(ctx: Ctx, kind: RevealKind, cx: number, cy: number, s: number, paper: string, font: string) {
  if (kind === "acem") drawAcem(ctx, cx, cy, s);
  else if (kind === "ovo") drawOvo(ctx, cx, cy, s);
  else if (kind === "papel") drawPapel(ctx, cx, cy, s, paper, font);
  else if (kind === "osso") drawOsso(ctx, cx, cy, s);
  else drawNota(ctx, cx, cy, s, font);
}

// ---------------------------------------------------------------------------
// Raul: camisa vermelha, barriguinha de pai de família, bermuda e chinelo
// ---------------------------------------------------------------------------
const SKIN = "#e2ae86";

function fallbackHead(ctx: Ctx, x: number, y: number, r: number) {
  // cabelo
  ctx.fillStyle = "#2b1d14";
  ctx.beginPath();
  ctx.arc(x, y - r * 0.15, r, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  // barba por fazer
  ctx.fillStyle = "rgba(60,40,30,.35)";
  ctx.beginPath();
  ctx.arc(x, y + r * 0.2, r * 0.78, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.fill();
  // olhos e sobrancelhas
  ctx.fillStyle = "#111";
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.08, r * 0.08, 0, Math.PI * 2);
  ctx.arc(x + r * 0.3, y - r * 0.08, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - r * 0.45, y - r * 0.32, r * 0.3, r * 0.07);
  ctx.fillRect(x + r * 0.15, y - r * 0.32, r * 0.3, r * 0.07);
  // bigode e sorriso
  ctx.fillStyle = "#2b1d14";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.3, r * 0.32, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5a2a1a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.32, r * 0.22, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

export function drawRaul(
  ctx: Ctx,
  p: Player,
  head: HTMLImageElement | null,
  dead: boolean,
  deadT: number,
  lMode: number,
  time: number
) {
  const by = p.y;
  const cx = PLAYER_X + 30;
  const ducking = p.duck && p.ground && !dead;
  const swing = dead ? 0 : p.ground ? Math.sin(p.runT * 16) : 0.6;
  const bob = p.ground && !dead ? Math.abs(Math.sin(p.runT * 16)) * 2 : 0;

  ctx.fillStyle = "rgba(0,0,0,.3)";
  const shadowS = Math.max(0.4, 1 - (GROUND - by) / 200);
  ctx.beginPath();
  ctx.ellipse(cx, GROUND + 2, 26 * shadowS, 4 * shadowS, 0, 0, Math.PI * 2);
  ctx.fill();

  if (lMode > 0 && (lMode > 1.2 || Math.floor(time * 10) % 2 === 0)) {
    glow(ctx, cx + (ducking ? 12 : 0), by - (ducking ? 30 : 60), 72, "rgba(230,50,40,A)", 0.45);
  }

  ctx.save();
  if (dead) {
    ctx.translate(cx, by);
    ctx.rotate(Math.min(deadT * 4, 1) * -0.25);
    ctx.translate(-cx, -by);
  }

  const leg = (hipX: number, hipY: number, a: number) => {
    const kx = hipX + Math.sin(a) * 12;
    const ky = hipY + Math.cos(a) * 12;
    const fx = hipX + Math.sin(a) * 25;
    const fy = hipY + Math.cos(a) * 25;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#c4a46a"; // bermuda
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kx, ky);
    ctx.stroke();
    ctx.strokeStyle = SKIN;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    // chinelo
    ctx.fillStyle = "#1f6fd1";
    ctx.beginPath();
    ctx.roundRect(fx - 4, fy, 14, 4, 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(fx + 1, fy - 2, 2, 3);
  };

  const arm = (sx: number, sy: number, a: number, len = 22) => {
    const hx = sx + Math.sin(a) * len;
    const hy = sy + Math.cos(a) * len;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#c8261d";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.sin(a) * 8, sy + Math.cos(a) * 8);
    ctx.stroke();
    ctx.strokeStyle = SKIN;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx + Math.sin(a) * 8, sy + Math.cos(a) * 8);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  };

  const shirt = (x: number, y: number, w: number, h: number, belly: number) => {
    ctx.fillStyle = "#c8261d";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();
    // barriguinha
    ctx.beginPath();
    ctx.ellipse(x + w - 4, y + h * 0.62, belly, h * 0.36, 0, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    // estrelinha
    const sx = x + w * 0.55;
    const sy = y + h * 0.34;
    ctx.fillStyle = "#fff";
    starPath(ctx, sx, sy, 5.5);
    ctx.fill();
  };

  let headX: number;
  let headY: number;
  let headR: number;

  if (ducking) {
    const hipY = by - 22;
    leg(cx - 8, hipY, swing * 0.7);
    leg(cx - 8, hipY, -swing * 0.7);
    shirt(cx - 16, by - 48, 42, 28, 8);
    if (lMode > 0) {
      arm(cx + 18, by - 40, Math.PI, 30);
      lHand(ctx, cx + 28, by - 74, 0.8);
    } else arm(cx + 18, by - 36, 0.9 - swing * 0.4, 20);
    headX = cx + 30;
    headY = by - 42;
    headR = 25;
  } else {
    const hipY = by - 26;
    leg(cx, hipY, swing * 0.7);
    leg(cx, hipY, -swing * 0.7);
    arm(cx, by - 54 - bob, -swing * 0.8);
    shirt(cx - 17, by - 64 - bob, 33, 40, 10);
    if (lMode > 0) {
      // braço esticado pro lado, mão fazendo o L fora da cabeça
      arm(cx + 4, by - 56 - bob, 1.8, 34);
      lHand(ctx, cx + 40, by - 62 - bob, 0.9);
    } else arm(cx, by - 54 - bob, swing * 0.8 + (p.ground ? 0 : 2.2));
    headX = cx + 2;
    headY = by - 92 - bob;
    headR = 30;
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = SKIN;
  ctx.fill();
  if (head && head.complete && head.naturalWidth > 0) {
    ctx.clip();
    ctx.drawImage(head, headX - headR, headY - headR, headR * 2, headR * 2);
  } else {
    fallbackHead(ctx, headX, headY, headR);
  }
  ctx.restore();
  ctx.strokeStyle = lMode > 0 ? "#e0352a" : "#0b0b0b";
  ctx.lineWidth = lMode > 0 ? 3 : 2;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  if (dead) {
    // viu estrelas (do partido, claro)
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.fillStyle = "#e0352a";
    for (let i = 0; i < 3; i++) {
      const a = deadT * 5 + (i * Math.PI * 2) / 3;
      starPath(ctx, headX + Math.cos(a) * 28, headY - headR - 6 + Math.sin(a) * 6, 7, deadT * 3);
      ctx.fill();
      ctx.stroke();
    }
  }
}
