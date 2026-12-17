// Tudo que é desenhado no canvas
import { ADS } from "./texts";
import { GROUND, H, PLAYER_X, W, type Boss, type Flavor, type Player } from "./config";

type Ctx = CanvasRenderingContext2D;

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
export function outlinedText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  font: string,
  align: CanvasTextAlign = "center"
) {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 4);
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineJoin = "round";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(alpha)));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function smallCup(ctx: Ctx, cx: number, bottom: number, s: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(cx - 7 * s, bottom - 5 * s, 14 * s, 5 * s);
  ctx.fillRect(cx - 2 * s, bottom - 13 * s, 4 * s, 8 * s);
  ctx.beginPath();
  ctx.moveTo(cx - 10 * s, bottom - 28 * s);
  ctx.quadraticCurveTo(cx - 10 * s, bottom - 13 * s, cx, bottom - 13 * s);
  ctx.quadraticCurveTo(cx + 10 * s, bottom - 13 * s, cx + 10 * s, bottom - 28 * s);
  ctx.closePath();
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Cenários
// ---------------------------------------------------------------------------
function woodFloor(ctx: Ctx, scroll: number) {
  ctx.fillStyle = "#5b3b22";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(0, GROUND, W, 3);
  ctx.fillStyle = "#4a2f1a";
  ctx.fillRect(0, GROUND + 22, W, 2);
  const plank = 70;
  const off = scroll % plank;
  for (let i = -1; i < W / plank + 2; i++) {
    const x = i * plank - off;
    ctx.fillRect(x, GROUND + 3, 2, 19);
    ctx.fillRect(x + plank / 2, GROUND + 24, 2, H - GROUND - 24);
  }
}

export function drawRestaurant(ctx: Ctx, scroll: number, time: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, "#07130d");
  sky.addColorStop(1, "#163a27");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND);

  // varal de luzinhas
  const span = 240;
  const off = (scroll * 0.15) % span;
  for (let i = -1; i < W / span + 2; i++) {
    const x0 = i * span - off;
    const p0 = { x: x0, y: 30 };
    const p1 = { x: x0 + span / 2, y: 78 };
    const p2 = { x: x0 + span, y: 30 };
    ctx.strokeStyle = "#2c2a22";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
    ctx.stroke();
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      const bx = (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x;
      const by = (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y + 5;
      const flick = 0.75 + Math.sin(time * 3 + i * 7 + k * 3) * 0.15;
      glow(ctx, bx, by, 18, "rgba(255,205,120,A)", 0.45 * flick);
      ctx.fillStyle = `rgba(255,226,160,${flick})`;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // plantas
  const pspan = 170;
  const poff = (scroll * 0.3) % pspan;
  ctx.fillStyle = "#10301f";
  for (let i = -1; i < W / pspan + 2; i++) {
    const x = i * pspan - poff;
    ctx.beginPath();
    ctx.arc(x + 30, GROUND - 40, 38, 0, Math.PI * 2);
    ctx.arc(x + 80, GROUND - 58, 46, 0, Math.PI * 2);
    ctx.arc(x + 130, GROUND - 36, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // mesas e cadeiras (apagadinhas pra não confundir com obstáculo)
  ctx.globalAlpha = 0.55;
  const tspan = 420;
  const toff = (scroll * 0.55) % tspan;
  for (let i = -1; i < W / tspan + 2; i++) {
    const x = i * tspan - toff + 120;
    ctx.fillStyle = "#2a1c12";
    ctx.fillRect(x, GROUND - 46, 90, 7);
    ctx.fillRect(x + 8, GROUND - 40, 6, 40);
    ctx.fillRect(x + 76, GROUND - 40, 6, 40);
    ctx.fillRect(x + 104, GROUND - 28, 30, 5);
    ctx.fillRect(x + 128, GROUND - 62, 5, 62);
    ctx.fillRect(x + 106, GROUND - 24, 4, 24);
    ctx.fillStyle = "#5a1712";
    ctx.fillRect(x + 40, GROUND - 60, 9, 14);
    ctx.fillRect(x + 42, GROUND - 64, 5, 4);
  }
  ctx.globalAlpha = 1;

  woodFloor(ctx, scroll);
}

export function drawStadium(ctx: Ctx, scroll: number, time: number, font: string) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, "#070b1c");
  sky.addColorStop(1, "#1b2650");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND);

  // refletores
  const lspan = 480;
  const loff = (scroll * 0.08) % lspan;
  for (let i = -1; i < W / lspan + 2; i++) {
    const x = i * lspan - loff + 80;
    ctx.fillStyle = "rgba(255,255,230,.05)";
    ctx.beginPath();
    ctx.moveTo(x - 16, 46);
    ctx.lineTo(x + 16, 46);
    ctx.lineTo(x + 180, GROUND);
    ctx.lineTo(x - 120, GROUND);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#11162a";
    ctx.fillRect(x - 2, 46, 4, 62);
    ctx.fillStyle = "#2a3150";
    ctx.fillRect(x - 18, 34, 36, 12);
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = "#fffbe0";
      ctx.fillRect(x - 16 + k * 8, 36, 6, 8);
    }
    glow(ctx, x, 40, 36, "rgba(255,250,210,A)", 0.35);
  }

  // arquibancada vazia
  const soff = (scroll * 0.25) % 12;
  ctx.fillStyle = "#1c2238";
  ctx.fillRect(0, 108, W, GROUND - 150);
  for (let row = 0; row < 6; row++) {
    const y = 116 + row * 16;
    ctx.fillStyle = "#151a2c";
    ctx.fillRect(0, y + 8, W, 3);
    for (let x = -soff - 12; x < W + 12; x += 12) {
      ctx.fillStyle = (Math.floor((x + scroll * 0.25) / 12) + row) % 7 === 0 ? "#e8e8e8" : "#1f7a43";
      ctx.fillRect(x, y, 8, 7);
    }
  }

  // placas de propaganda
  const aspan = 260;
  const aoff = (scroll * 0.6) % aspan;
  const baseIdx = Math.floor((scroll * 0.6) / aspan);
  for (let i = -1; i < W / aspan + 2; i++) {
    const x = i * aspan - aoff;
    const idx = (((baseIdx + i) % ADS.length) + ADS.length) % ADS.length;
    ctx.fillStyle = idx % 2 === 0 ? "#0f5132" : "#7a1712";
    ctx.fillRect(x, GROUND - 40, aspan - 6, 24);
    ctx.fillStyle = "#fff";
    ctx.font = `8px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ADS[idx], x + (aspan - 6) / 2, GROUND - 28);
  }
  ctx.fillStyle = "#0d1020";
  ctx.fillRect(0, GROUND - 16, W, 16);

  // gramado
  const stripe = 60;
  const goff = scroll % (stripe * 2);
  for (let x = -goff - stripe * 2; x < W + stripe * 2; x += stripe) {
    ctx.fillStyle = Math.floor((x + scroll) / stripe) % 2 === 0 ? "#2f8a3e" : "#287a36";
    ctx.fillRect(x, GROUND, stripe, H - GROUND);
  }
  ctx.fillStyle = "#e9f5e9";
  ctx.fillRect(0, GROUND, W, 3);
  void time;
}

export function drawTrophyRoom(ctx: Ctx, scroll: number, time: number, font: string) {
  const wall = ctx.createLinearGradient(0, 0, 0, GROUND);
  wall.addColorStop(0, "#1e0d10");
  wall.addColorStop(1, "#3a1a20");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, GROUND);

  // papel de parede listrado
  const woff = (scroll * 0.2) % 40;
  ctx.fillStyle = "rgba(255,255,255,.025)";
  for (let x = -woff; x < W; x += 40) ctx.fillRect(x, 0, 18, GROUND);

  // prateleiras com troféus genéricos e o espaço vazio do Mundial
  const sspan = 300;
  const soff = (scroll * 0.4) % sspan;
  for (let i = -1; i < W / sspan + 2; i++) {
    const x = i * sspan - soff;
    for (const sy of [104, 170]) {
      ctx.fillStyle = "#5a3520";
      ctx.fillRect(x + 10, sy, 260, 7);
      ctx.fillStyle = "#3b2214";
      ctx.fillRect(x + 10, sy + 7, 260, 3);
      smallCup(ctx, x + 50, sy, 1, "#9aa3ad");
      smallCup(ctx, x + 110, sy, 0.8, "#b08d57");
      smallCup(ctx, x + 230, sy, 0.9, "#9aa3ad");
      // espaço vazio
      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,.35)";
      ctx.setLineDash([3, 3]);
      ctx.strokeRect(x + 150, sy - 34, 46, 34);
      ctx.restore();
      ctx.fillStyle = "#c9a227";
      ctx.fillRect(x + 152, sy + 1, 42, 6);
      ctx.fillStyle = "#3b2214";
      ctx.font = `4px ${font}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("MUNDIAL", x + 173, sy + 4);
    }
  }

  // pedestal com holofote e... nada em cima
  const pspan = 520;
  const poff = (scroll * 0.6) % pspan;
  for (let i = -1; i < W / pspan + 2; i++) {
    const x = i * pspan - poff + 260;
    ctx.fillStyle = "rgba(255,240,190,.08)";
    ctx.beginPath();
    ctx.moveTo(x - 10, 0);
    ctx.lineTo(x + 10, 0);
    ctx.lineTo(x + 50, GROUND - 60);
    ctx.lineTo(x - 50, GROUND - 60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#d9d4c7";
    ctx.fillRect(x - 24, GROUND - 60, 48, 60);
    ctx.fillStyle = "#bdb6a6";
    ctx.fillRect(x - 28, GROUND - 64, 56, 6);
    ctx.fillStyle = "#c9a227";
    ctx.fillRect(x - 18, GROUND - 40, 36, 12);
    ctx.fillStyle = "#3b2214";
    ctx.font = `5px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MUNDIAL", x, GROUND - 34);
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.font = `12px ${font}`;
    ctx.fillText("?", x, GROUND - 84 + Math.sin(time * 3 + i) * 3);
  }

  // piso de mármore com tapete vermelho
  const sq = 36;
  const foff = scroll % (sq * 2);
  for (let x = -foff - sq * 2; x < W + sq; x += sq) {
    for (let r = 0; r < 2; r++) {
      ctx.fillStyle = (Math.floor((x + scroll) / sq) + r) % 2 === 0 ? "#d8d2c4" : "#a9a294";
      ctx.fillRect(x, GROUND + r * 24, sq, 24);
    }
  }
  ctx.fillStyle = "#8b1a1a";
  ctx.fillRect(0, GROUND + 4, W, 22);
  ctx.fillStyle = "#c9a227";
  ctx.fillRect(0, GROUND + 4, W, 2);
  ctx.fillRect(0, GROUND + 24, W, 2);
}

export function drawStage(ctx: Ctx, stage: number, scroll: number, time: number, font: string) {
  if (stage === 1) drawStadium(ctx, scroll, time, font);
  else if (stage === 2) drawTrophyRoom(ctx, scroll, time, font);
  else drawRestaurant(ctx, scroll, time);
}

// ---------------------------------------------------------------------------
// Sachês
// ---------------------------------------------------------------------------
const FLAVORS: Record<Flavor, { body: string; crimp: string; label: string; text: string; l1: string; l2: string; small: string }> = {
  ketchup: { body: "#d42a1f", crimp: "#b91f15", label: "#fff6e6", text: "#b91f15", l1: "KET", l2: "CHUP", small: "KTCHP" },
  mostarda: { body: "#e3b021", crimp: "#c4930f", label: "#fff6e6", text: "#8a5d00", l1: "MOS", l2: "TARDA", small: "MSTRD" },
  maionese: { body: "#efe6c8", crimp: "#d6caa4", label: "#dfeaf5", text: "#2c4a7a", l1: "MAIO", l2: "NESE", small: "MAIO" },
};

export const FLAVOR_SPLAT: Record<Flavor, string> = { ketchup: "#d42a1f", mostarda: "#e3b021", maionese: "#f5efd9" };

function crimp(ctx: Ctx, x: number, y: number, w: number, z: number, top: boolean) {
  const teeth = Math.max(3, Math.round(w / 7));
  const tw = w / teeth;
  const d = top ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(x, y + d * z * 2);
  ctx.lineTo(x, y + d * z);
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(x + (i + 0.5) * tw, y);
    ctx.lineTo(x + (i + 1) * tw, y + d * z);
  }
  ctx.lineTo(x + w, y + d * z * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.18)";
  ctx.lineWidth = 1;
  for (let i = 1; i < teeth; i++) {
    const lx = x + i * tw;
    ctx.beginPath();
    ctx.moveTo(lx, y + d * z);
    ctx.lineTo(lx, y + d * z * 2);
    ctx.stroke();
  }
}

function angryFace(ctx: Ctx, fx: number, fy: number, er: number, gap: number, mouth: boolean) {
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(fx + s * gap, fy, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(fx + s * gap - er * 0.4, fy + er * 0.15, er * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3a0703";
    ctx.lineWidth = Math.max(2, er * 0.35);
    ctx.beginPath();
    ctx.moveTo(fx + s * gap - er, fy - er * 1.4 - (s > 0 ? 2 : -1));
    ctx.lineTo(fx + s * gap + er, fy - er * 1.4 + (s > 0 ? 1 : -2));
    ctx.stroke();
  }
  if (mouth) {
    ctx.strokeStyle = "#3a0703";
    ctx.lineWidth = Math.max(2, er * 0.35);
    ctx.beginPath();
    ctx.moveTo(fx - gap * 0.6, fy + er * 1.9);
    ctx.quadraticCurveTo(fx, fy + er * 2.6, fx + gap * 0.9, fy + er * 1.4);
    ctx.stroke();
  }
}

export function drawSache(ctx: Ctx, x: number, y: number, w: number, h: number, font: string, flavor: Flavor = "ketchup") {
  const f = FLAVORS[flavor];
  const vertical = h >= w;
  const z = Math.max(4, Math.min(w, h) * 0.1);

  ctx.fillStyle = f.body;
  ctx.beginPath();
  if (vertical) ctx.roundRect(x, y + z, w, h - z * 2, 4);
  else ctx.roundRect(x + z, y, w - z * 2, h, 4);
  ctx.fill();

  ctx.fillStyle = f.crimp;
  if (vertical) {
    crimp(ctx, x, y, w, z, true);
    crimp(ctx, x, y + h, w, z, false);
  } else {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(Math.PI / 2);
    crimp(ctx, -h / 2, -w / 2, h, z, true);
    crimp(ctx, -h / 2, w / 2, h, z, false);
    ctx.restore();
  }

  ctx.fillStyle = "rgba(255,255,255,.22)";
  if (vertical) ctx.fillRect(x + 4, y + z * 2 + 2, Math.max(3, w * 0.14), h - z * 4 - 4);
  else ctx.fillRect(x + z * 2, y + 3, w - z * 4, Math.max(2, h * 0.12));

  // "abra aqui" (spoiler: não abre)
  ctx.save();
  ctx.strokeStyle = flavor === "maionese" ? "rgba(60,60,60,.6)" : "rgba(255,255,255,.8)";
  ctx.setLineDash([2, 2]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (vertical) {
    ctx.moveTo(x + w - 12, y + z * 2);
    ctx.lineTo(x + w, y + z * 2 + 9);
  } else {
    ctx.moveTo(x + w - z * 2, y + h - 10);
    ctx.lineTo(x + w - z * 2 - 8, y + h);
  }
  ctx.stroke();
  ctx.restore();

  if (vertical) {
    const lx = x + w * 0.12;
    const ly = y + h * 0.52;
    const lw = w * 0.76;
    const lh = h * 0.3;
    ctx.fillStyle = f.label;
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, lh, 3);
    ctx.fill();
    ctx.fillStyle = f.text;
    const longest = Math.max(f.l1.length, f.l2.length);
    const fs = Math.max(4, Math.min(lw / (longest + 0.6), lh / 2.6));
    ctx.font = `${fs}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(f.l1, lx + lw / 2, ly + lh * 0.3);
    ctx.fillText(f.l2, lx + lw / 2, ly + lh * 0.72);
    angryFace(ctx, x + w / 2, y + z * 2 + (h * 0.52 - z * 2) * 0.45, Math.max(3, w * 0.1), w * 0.2, true);
  } else {
    const lw = w * 0.56;
    const lh = h * 0.46;
    const lx = x + w / 2 - lw / 2 + 4;
    const ly = y + h / 2 - lh / 2;
    ctx.fillStyle = f.label;
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, lh, 3);
    ctx.fill();
    ctx.fillStyle = f.text;
    ctx.font = `${Math.max(4, lh * 0.5)}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(f.small, lx + lw / 2, ly + lh / 2 + 1);
    const er = Math.max(3, h * 0.14);
    angryFace(ctx, x + w * 0.2, y + h * 0.5, er, er * 1.3, false);
  }
}

export function drawWings(ctx: Ctx, x: number, y: number, w: number, t: number) {
  const flap = Math.sin(t * 22) * 8;
  ctx.fillStyle = "rgba(255,255,255,.9)";
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 1;
  for (const wx of [x + w * 0.35, x + w * 0.65]) {
    ctx.beginPath();
    ctx.moveTo(wx - 7, y + 2);
    ctx.quadraticCurveTo(wx, y - 14 - flap, wx + 9, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

// ---------------------------------------------------------------------------
// Obstáculos temáticos
// ---------------------------------------------------------------------------
/** garrafa de ketchup de ponta-cabeça, lacrada */
export function drawGarrafa(ctx: Ctx, x: number, y: number, w: number, h: number, font: string) {
  const capH = 16;
  const body = h - capH;
  ctx.fillStyle = "#c9231a";
  ctx.beginPath();
  ctx.roundRect(x, y, w, body, [10, 10, 6, 6]);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.25)";
  ctx.fillRect(x + 4, y + 6, 4, body - 14);
  // tampa
  ctx.fillStyle = "#f2f2f2";
  ctx.beginPath();
  ctx.roundRect(x + 3, y + body - 2, w - 6, capH + 2, 3);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.15)";
  ctx.lineWidth = 1;
  for (let lx = x + 7; lx < x + w - 5; lx += 4) {
    ctx.beginPath();
    ctx.moveTo(lx, y + body + 1);
    ctx.lineTo(lx, y + h - 2);
    ctx.stroke();
  }
  // cadeado
  const px = x + w / 2;
  const py = y + body + 7;
  ctx.strokeStyle = "#555";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py - 1, 3.5, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#e0b020";
  ctx.fillRect(px - 5, py - 1, 10, 7);
  // rótulo
  ctx.fillStyle = "#fff6e6";
  ctx.beginPath();
  ctx.roundRect(x + 3, y + body * 0.5, w - 6, body * 0.32, 3);
  ctx.fill();
  ctx.fillStyle = "#b91f15";
  ctx.font = `5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LACRA", x + w / 2, y + body * 0.6);
  ctx.fillText("DO", x + w / 2, y + body * 0.74);
  angryFace(ctx, x + w / 2, y + body * 0.28, 3.5, 7, false);
}

/** placa no caminho */
export function drawPlaca(ctx: Ctx, x: number, y: number, w: number, h: number, text: string, font: string) {
  const boardH = h * 0.58;
  ctx.fillStyle = "#4a2f1a";
  ctx.fillRect(x + w / 2 - 4, y + boardH - 4, 8, h - boardH + 4);
  ctx.fillStyle = "#c8934f";
  ctx.beginPath();
  ctx.roundRect(x, y, w, boardH, 4);
  ctx.fill();
  ctx.strokeStyle = "#6b4423";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,.1)";
  ctx.fillRect(x + 2, y + boardH / 2, w - 4, 1);
  const [l1, l2 = ""] = text.split("|");
  ctx.fillStyle = "#2a1608";
  const longest = Math.max(l1.length, l2.length);
  ctx.font = `${Math.min(7, (w - 8) / longest)}px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(l1, x + w / 2, y + boardH * 0.33);
  ctx.fillText(l2, x + w / 2, y + boardH * 0.7);
}

/** a conta do restaurante voando */
export function drawConta(ctx: Ctx, x: number, y: number, w: number, h: number, font: string) {
  ctx.fillStyle = "#fbf7ea";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - 4);
  const teeth = 6;
  for (let i = teeth; i >= 0; i--) ctx.lineTo(x + (i / teeth) * w, y + h - (i % 2 === 0 ? 4 : 0));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#222";
  ctx.font = `5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CONTA", x + w / 2, y + 6);
  ctx.fillStyle = "rgba(0,0,0,.3)";
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 5, y + 12 + i * 4, w - 10 - (i % 2) * 8, 1.5);
  ctx.fillStyle = "#b91f15";
  ctx.font = `4px ${font}`;
  ctx.fillText("R$ 999", x + w / 2, y + h - 9);
}

// ---------------------------------------------------------------------------
// Taça imaginária do Mundial
// ---------------------------------------------------------------------------
export function drawTaca(ctx: Ctx, cx: number, bottom: number, t: number, font: string) {
  ctx.fillStyle = "#1d5b36";
  ctx.beginPath();
  ctx.roundRect(cx - 18, bottom - 13, 36, 13, 3);
  ctx.fill();
  ctx.fillStyle = "#f2c14e";
  ctx.font = `5px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MUNDIAL", cx, bottom - 6);

  const gold = ctx.createLinearGradient(cx - 22, 0, cx + 22, 0);
  gold.addColorStop(0, "#b8860b");
  gold.addColorStop(0.4, "#ffe27a");
  gold.addColorStop(1, "#c8961c");

  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(cx - 8, bottom - 13);
  ctx.lineTo(cx + 8, bottom - 13);
  ctx.lineTo(cx + 4, bottom - 30);
  ctx.lineTo(cx - 4, bottom - 30);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#e0b040";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx - 21, bottom - 55, 9, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 21, bottom - 55, 9, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(cx - 22, bottom - 68);
  ctx.quadraticCurveTo(cx - 22, bottom - 30, cx, bottom - 30);
  ctx.quadraticCurveTo(cx + 22, bottom - 30, cx + 22, bottom - 68);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a87808";
  ctx.beginPath();
  ctx.ellipse(cx, bottom - 68, 22, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.lineDashOffset = -t * 20;
  ctx.beginPath();
  ctx.roundRect(cx - 34, bottom - 80, 68, 84, 8);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 13, bottom - 62);
  ctx.quadraticCurveTo(cx - 13, bottom - 42, cx - 4, bottom - 37);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.font = `12px ${font}`;
  ctx.fillText("?", cx + 26, bottom - 86 + Math.sin(t * 4) * 3);
}

// ---------------------------------------------------------------------------
// Power-up do garçom
// ---------------------------------------------------------------------------
export function drawGarcomPowerup(ctx: Ctx, cx: number, cy: number, t: number, font: string) {
  glow(ctx, cx, cy, 34, "rgba(255,226,122,A)", 0.55 + Math.sin(t * 6) * 0.2);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#f2c14e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // rostinho do garçom
  ctx.fillStyle = "#e6b48e";
  ctx.beginPath();
  ctx.arc(cx, cy - 2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#222";
  ctx.beginPath();
  ctx.arc(cx, cy - 5, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(cx - 5, cy - 4, 2, 2);
  ctx.fillRect(cx + 2, cy - 4, 2, 2);
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + 2);
  ctx.quadraticCurveTo(cx, cy - 1, cx + 6, cy + 2);
  ctx.quadraticCurveTo(cx, cy + 1, cx - 6, cy + 2);
  ctx.fill();
  // gravata borboleta
  ctx.fillStyle = "#c0201a";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx - 6, cy + 9);
  ctx.lineTo(cx - 6, cy + 15);
  ctx.closePath();
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx + 6, cy + 9);
  ctx.lineTo(cx + 6, cy + 15);
  ctx.closePath();
  ctx.fill();
  outlinedText(ctx, "GARÇOM", cx, cy + 30, 6, "#f2c14e", font);
}

// ---------------------------------------------------------------------------
// Sachê Chefão
// ---------------------------------------------------------------------------
export const BOSS_W = 100;
export const BOSS_H = 130;

export function drawBoss(ctx: Ctx, b: Boss, t: number, font: string) {
  const bottom = GROUND + b.hop;
  const x = b.x;
  const y = bottom - BOSS_H;
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath();
  ctx.ellipse(x + BOSS_W / 2, GROUND + 3, BOSS_W / 1.7, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (b.burst) {
    const s = 1 + b.burstT * 1.5;
    ctx.globalAlpha = Math.max(0, 1 - b.burstT * 1.6);
    ctx.translate(x + BOSS_W / 2, bottom - BOSS_H / 2);
    ctx.scale(s, s);
    ctx.translate(-(x + BOSS_W / 2), -(bottom - BOSS_H / 2));
  } else {
    const squash = 1 + Math.sin(t * 7) * 0.03;
    ctx.translate(x + BOSS_W / 2, bottom);
    ctx.scale(1 / squash, squash);
    ctx.translate(-(x + BOSS_W / 2), -bottom);
  }
  drawSache(ctx, x, y, BOSS_W, BOSS_H, font, "ketchup");

  // coroa
  ctx.fillStyle = "#f2c14e";
  ctx.strokeStyle = "#8a6a10";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 6);
  ctx.lineTo(x + 22, y - 18);
  ctx.lineTo(x + 36, y - 6);
  ctx.lineTo(x + 50, y - 26);
  ctx.lineTo(x + 64, y - 6);
  ctx.lineTo(x + 78, y - 18);
  ctx.lineTo(x + 78, y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (const [gx, gc] of [
    [36, "#2fa55a"],
    [50, "#e0352a"],
    [64, "#2f6fd6"],
  ] as const) {
    ctx.fillStyle = gc;
    ctx.beginPath();
    ctx.arc(x + gx, y - 1, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (b.hitT > 0) {
    ctx.globalAlpha = b.hitT * 3;
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, BOSS_W, BOSS_H);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Tupe
// ---------------------------------------------------------------------------
export function drawPlayer(
  ctx: Ctx,
  p: Player,
  head: HTMLImageElement | null,
  dead: boolean,
  deadT: number,
  aura: number,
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
  ctx.ellipse(cx, GROUND + 2, 24 * shadowS, 4 * shadowS, 0, 0, Math.PI * 2);
  ctx.fill();

  // aura dourada da invencibilidade (pisca quando tá acabando)
  if (aura > 0 && (aura > 1.5 || Math.floor(time * 10) % 2 === 0)) {
    glow(ctx, cx + (ducking ? 12 : 0), by - (ducking ? 30 : 60), 70, "rgba(255,215,90,A)", 0.5);
  }

  ctx.save();
  if (dead) {
    ctx.translate(cx, by);
    ctx.rotate(Math.min(deadT * 4, 1) * -0.25);
    ctx.translate(-cx, -by);
  }

  const leg = (hipX: number, hipY: number, a: number) => {
    const fx = hipX + Math.sin(a) * 24;
    const fy = hipY + Math.cos(a) * 24;
    ctx.strokeStyle = "#2b3a55";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.fillStyle = "#f4f4f4";
    ctx.beginPath();
    ctx.roundRect(fx - 4, fy - 3, 13, 6, 3);
    ctx.fill();
  };

  const arm = (sx: number, sy: number, a: number, len = 22) => {
    const hx = sx + Math.sin(a) * len;
    const hy = sy + Math.cos(a) * len;
    ctx.strokeStyle = "#151515";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.sin(a) * 8, sy + Math.cos(a) * 8);
    ctx.stroke();
    ctx.strokeStyle = "#efc4a2";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx + Math.sin(a) * 8, sy + Math.cos(a) * 8);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    ctx.strokeStyle = "rgba(70,70,70,.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx + Math.sin(a) * 13, sy + Math.cos(a) * 13);
    ctx.lineTo(hx, hy);
    ctx.stroke();
  };

  let headX: number;
  let headY: number;
  let headR: number;

  if (ducking) {
    const hipY = by - 22;
    leg(cx - 8, hipY, swing * 0.7);
    leg(cx - 8, hipY, -swing * 0.7);
    ctx.fillStyle = "#151515";
    ctx.beginPath();
    ctx.roundRect(cx - 14, by - 46, 40, 26, 8);
    ctx.fill();
    arm(cx + 18, by - 36, 0.9 - swing * 0.4, 20);
    headX = cx + 30;
    headY = by - 40;
    headR = 25;
  } else {
    const hipY = by - 26;
    leg(cx, hipY, swing * 0.7);
    leg(cx, hipY, -swing * 0.7);
    arm(cx, by - 54 - bob, -swing * 0.8);
    ctx.fillStyle = "#151515";
    ctx.beginPath();
    ctx.roundRect(cx - 16, by - 62 - bob, 32, 38, 8);
    ctx.fill();
    ctx.strokeStyle = "#d9d9d9";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 9, by - 61 - bob);
    ctx.quadraticCurveTo(cx, by - 40 - bob, cx + 9, by - 61 - bob);
    ctx.stroke();
    ctx.fillStyle = "#d9d9d9";
    ctx.fillRect(cx - 0.75, by - 47 - bob, 1.5, 8);
    ctx.fillRect(cx - 3, by - 45 - bob, 6, 1.5);
    arm(cx, by - 54 - bob, swing * 0.8 + (p.ground ? 0 : 2.2));
    headX = cx + 2;
    headY = by - 90 - bob;
    headR = 30;
  }

  if (dead) {
    ctx.fillStyle = "#c81e14";
    ctx.beginPath();
    ctx.arc(cx - 4, by - 44, 6, 0, Math.PI * 2);
    ctx.arc(cx + 6, by - 50, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = "#efc4a2";
  ctx.fill();
  if (head && head.complete && head.naturalWidth > 0) {
    ctx.clip();
    ctx.drawImage(head, headX - headR, headY - headR, headR * 2, headR * 2);
  }
  ctx.restore();
  ctx.strokeStyle = aura > 0 ? "#f2c14e" : "#0b0b0b";
  ctx.lineWidth = aura > 0 ? 3 : 2;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  if (dead) {
    for (let i = 0; i < 3; i++) {
      const a = deadT * 5 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = "#ffe066";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★", headX + Math.cos(a) * 28, headY - headR - 6 + Math.sin(a) * 6);
    }
  }
}

// ---------------------------------------------------------------------------
// Garçom
// ---------------------------------------------------------------------------
export function drawWaiter(ctx: Ctx, x: number, bottom: number, t: number, walking: boolean, scale = 1, flip = false) {
  ctx.save();
  ctx.translate(x, bottom);
  ctx.scale(flip ? -scale : scale, scale);
  const swing = walking ? Math.sin(t * 14) * 0.5 : 0;
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  for (const s of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(Math.sin(swing * s) * 26, -2);
    ctx.stroke();
  }
  ctx.fillStyle = "#f5f5f5";
  ctx.beginPath();
  ctx.roundRect(-16, -70, 32, 44, 7);
  ctx.fill();
  ctx.fillStyle = "#1b1b1b";
  ctx.fillRect(-16, -62, 10, 36);
  ctx.fillRect(6, -62, 10, 36);
  ctx.fillStyle = "#c0201a";
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.lineTo(-7, -70);
  ctx.lineTo(-7, -62);
  ctx.closePath();
  ctx.moveTo(0, -66);
  ctx.lineTo(7, -70);
  ctx.lineTo(7, -62);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#f5f5f5";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-10, -60);
  ctx.lineTo(-30, -52);
  ctx.stroke();
  ctx.fillStyle = "#e6b48e";
  ctx.beginPath();
  ctx.arc(-33, -51, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.fillRect(14, -58, 7, 20);
  ctx.fillStyle = "#e6b48e";
  ctx.beginPath();
  ctx.arc(0, -86, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#222";
  ctx.beginPath();
  ctx.arc(0, -90, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -88, 3, 3);
  ctx.fillRect(1, -88, 3, 3);
  ctx.beginPath();
  ctx.moveTo(-10, -80);
  ctx.quadraticCurveTo(-3, -85, 4, -80);
  ctx.quadraticCurveTo(-3, -82, -10, -80);
  ctx.fill();
  ctx.restore();
}

export function drawBubble(ctx: Ctx, x: number, y: number, lines: string[], font: string, tailX: number) {
  ctx.font = `10px ${font}`;
  const pad = 10;
  const lh = 16;
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
  const height = lines.length * lh + pad * 2 - 4;
  const bx = Math.min(Math.max(8, x - width / 2), W - width - 8);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, y, width, height, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tailX - 8, y + height - 1);
  ctx.lineTo(tailX + 4, y + height + 14);
  ctx.lineTo(tailX + 8, y + height - 1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tailX - 8, y + height);
  ctx.lineTo(tailX + 4, y + height + 14);
  ctx.lineTo(tailX + 8, y + height);
  ctx.stroke();
  ctx.fillStyle = "#111";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, bx + pad, y + pad + i * lh));
}
