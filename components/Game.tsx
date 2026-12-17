"use client";

import { useEffect, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// Configuração
// ---------------------------------------------------------------------------
const W = 960;
const H = 320;
const GROUND = 272;
const GRAVITY = 2500;
const JUMP_V = 860;
const PLAYER_X = 90;
const START_SPEED = 400;
const MAX_SPEED = 1050;

type Phase = "menu" | "playing" | "over";
type Kind = "sache" | "voador" | "taca";
type Vanish = "poof" | "fuga" | "pisca";

interface Obstacle {
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
  baseY: number;
  vanish?: Vanish;
  vt: number;
  gone: boolean;
  passed: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

interface Popup {
  text: string;
  x: number;
  y: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

interface Player {
  y: number; // y dos pés
  vy: number;
  ground: boolean;
  duck: boolean;
  runT: number;
}

interface World {
  player: Player;
  obstacles: Obstacle[];
  particles: Particle[];
  popups: Popup[];
  speed: number;
  score: number;
  nextSpawn: number;
  scroll: number;
  time: number;
  tacas: number;
  sachesPulados: number;
  lastMilestone: number;
  deadT: number;
  deathBy: Kind | null;
  holdJump: boolean;
  holdDuck: boolean;
  shake: number;
  flash: number;
  waiterX: number;
  scoreBlink: number;
}

interface Result {
  score: number;
  best: number;
  tacas: number;
  saches: number;
  quote: string;
  isRecord: boolean;
}

// ---------------------------------------------------------------------------
// Textos da zoeira
// ---------------------------------------------------------------------------
const TACA_TEXTS = [
  "SEM MUNDIAL",
  "Era imaginária 🤡",
  "Cadê a taça?",
  "Palmeiras não tem Mundial",
  "Copa Rio não conta",
  "Quase... só que não",
  "Sumiu, igual sempre",
];

const MILESTONE_TEXTS = [
  "O garçom tá de olho 👀",
  "Ainda sem Mundial...",
  "Quer ajuda, senhor?",
  "Abre com o dente!",
  "Segura com as duas mãos",
  "Nem o ketchup te respeita",
  "Rasga no picotinho!",
];

const DEATH_QUOTES = [
  "Precisa de ajuda pra abrir, senhor? — o garçom",
  "Perdeu pro sachê. De novo.",
  "Nem o ketchup, nem o Mundial.",
  "O sachê segue fechado até hoje.",
  "Abre com o dente, Tupe!",
  "Ketchup 1 x 0 Tupe.",
  "Tem que rasgar no picotinho, ó.",
  "Até o garçom ficou com pena.",
];

const FLYING_QUOTES = [
  "Tomou uma sachêzada na cara.",
  "O sachê aprendeu a voar. O Tupe ainda não aprendeu a abrir.",
  "Sachê voador: 1 · Tupe: 0.",
];

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

// ---------------------------------------------------------------------------
// Sons (WebAudio, sem arquivos)
// ---------------------------------------------------------------------------
class Sfx {
  ctx: AudioContext | null = null;
  muted = false;

  ensure() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
  }

  tone(freq: number, dur: number, type: OscillatorType = "square", vol = 0.05, slideTo?: number, delay = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  jump() {
    this.tone(480, 0.13, "square", 0.04, 900);
  }
  die() {
    this.tone(320, 0.55, "sawtooth", 0.06, 50);
    this.tone(160, 0.6, "square", 0.03, 40, 0.05);
  }
  poof() {
    this.tone(1400, 0.3, "triangle", 0.05, 220);
  }
  point() {
    this.tone(880, 0.07, "square", 0.03);
    this.tone(1320, 0.1, "square", 0.03, undefined, 0.07);
  }
}

// ---------------------------------------------------------------------------
// Mundo
// ---------------------------------------------------------------------------
function newWorld(): World {
  return {
    player: { y: GROUND, vy: 0, ground: true, duck: false, runT: 0 },
    obstacles: [],
    particles: [],
    popups: [],
    speed: START_SPEED,
    score: 0,
    nextSpawn: 500,
    scroll: 0,
    time: 0,
    tacas: 0,
    sachesPulados: 0,
    lastMilestone: 0,
    deadT: 0,
    deathBy: null,
    holdJump: false,
    holdDuck: false,
    shake: 0,
    flash: 0,
    waiterX: W + 80,
    scoreBlink: 0,
  };
}

function playerBox(p: Player) {
  if (p.duck && p.ground) return { x: PLAYER_X + 6, y: GROUND - 54, w: 56, h: 54 };
  return { x: PLAYER_X + 14, y: p.y - 92, w: 32, h: 88 };
}

function makeObstacle(kind: Kind, x: number, y: number, w: number, h: number): Obstacle {
  return { kind, x, y, w, h, baseY: y, seed: Math.random() * 100, vt: 0, gone: false, passed: false };
}

function spawn(w: World) {
  const r = Math.random();
  const x = W + 30;

  if (w.score > 40 && r < 0.17) {
    // Taça imaginária do Mundial: no chão ou flutuando
    const floating = Math.random() < 0.5;
    const h = 72;
    const y = floating ? GROUND - 120 - h : GROUND - h;
    w.obstacles.push(makeObstacle("taca", x, y, 48, h));
    return 0;
  }

  if (w.score > 220 && r < 0.38) {
    // Sachê voador: baixo (tem que abaixar ou pular alto) ou alto (só não pula)
    const low = Math.random() < 0.6;
    const bottom = low ? GROUND - rand(62, 70) : GROUND - 120;
    const h = 30;
    w.obstacles.push(makeObstacle("voador", x, bottom - h, 50, h));
    return 0;
  }

  // Sachês gigantes no chão
  let count = 1;
  if (w.score > 150 && Math.random() < 0.3) count = 2;
  if (w.score > 500 && Math.random() < 0.12) count = 3;
  const giant = count === 1 && w.score > 100 && Math.random() < 0.2;

  let cx = x;
  for (let i = 0; i < count; i++) {
    const sw = giant ? 68 : rand(36, 48);
    const sh = giant ? 90 : rand(48, 70);
    w.obstacles.push(makeObstacle("sache", cx, GROUND - sh, sw, sh));
    cx += sw + 6;
  }
  return cx - x;
}

// ---------------------------------------------------------------------------
// Desenho
// ---------------------------------------------------------------------------
function drawBackground(ctx: CanvasRenderingContext2D, w: World) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, "#07130d");
  sky.addColorStop(1, "#163a27");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND);

  // Varal de luzinhas do restaurante
  const span = 240;
  const off = (w.scroll * 0.15) % span;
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
      const flick = 0.75 + Math.sin(w.time * 3 + i * 7 + k * 3) * 0.15;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, 18);
      g.addColorStop(0, `rgba(255,205,120,${0.45 * flick})`);
      g.addColorStop(1, "rgba(255,205,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(bx - 18, by - 18, 36, 36);
      ctx.fillStyle = `rgba(255,226,160,${flick})`;
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Plantas ao fundo
  const pspan = 170;
  const poff = (w.scroll * 0.3) % pspan;
  ctx.fillStyle = "#10301f";
  for (let i = -1; i < W / pspan + 2; i++) {
    const x = i * pspan - poff;
    ctx.beginPath();
    ctx.arc(x + 30, GROUND - 40, 38, 0, Math.PI * 2);
    ctx.arc(x + 80, GROUND - 58, 46, 0, Math.PI * 2);
    ctx.arc(x + 130, GROUND - 36, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mesas e cadeiras
  ctx.globalAlpha = 0.55;
  const tspan = 420;
  const toff = (w.scroll * 0.55) % tspan;
  for (let i = -1; i < W / tspan + 2; i++) {
    const x = i * tspan - toff + 120;
    ctx.fillStyle = "#2a1c12";
    ctx.fillRect(x, GROUND - 46, 90, 7); // tampo
    ctx.fillRect(x + 8, GROUND - 40, 6, 40);
    ctx.fillRect(x + 76, GROUND - 40, 6, 40);
    // cadeira
    ctx.fillRect(x + 104, GROUND - 28, 30, 5);
    ctx.fillRect(x + 128, GROUND - 62, 5, 62);
    ctx.fillRect(x + 106, GROUND - 24, 4, 24);
    // garrafinha de ketchup na mesa, claro
    ctx.fillStyle = "#5a1712";
    ctx.fillRect(x + 40, GROUND - 60, 9, 14);
    ctx.fillRect(x + 42, GROUND - 64, 5, 4);
  }
  ctx.globalAlpha = 1;

  // Chão de madeira
  ctx.fillStyle = "#5b3b22";
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(0, GROUND, W, 3);
  ctx.fillStyle = "#4a2f1a";
  ctx.fillRect(0, GROUND + 22, W, 2);
  const plank = 70;
  const goff = w.scroll % plank;
  for (let i = -1; i < W / plank + 2; i++) {
    const x = i * plank - goff;
    ctx.fillRect(x, GROUND + 3, 2, 19);
    ctx.fillRect(x + plank / 2, GROUND + 24, 2, H - GROUND - 24);
  }
}

function crimp(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, z: number, top: boolean) {
  const teeth = Math.max(3, Math.round(w / 7));
  const tw = w / teeth;
  ctx.beginPath();
  if (top) {
    ctx.moveTo(x, y + z * 2);
    ctx.lineTo(x, y + z);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(x + (i + 0.5) * tw, y);
      ctx.lineTo(x + (i + 1) * tw, y + z);
    }
    ctx.lineTo(x + w, y + z * 2);
  } else {
    ctx.moveTo(x, y - z * 2);
    ctx.lineTo(x, y - z);
    for (let i = 0; i < teeth; i++) {
      ctx.lineTo(x + (i + 0.5) * tw, y);
      ctx.lineTo(x + (i + 1) * tw, y - z);
    }
    ctx.lineTo(x + w, y - z * 2);
  }
  ctx.closePath();
  ctx.fill();
  // risquinhos da selagem
  ctx.strokeStyle = "rgba(0,0,0,.18)";
  ctx.lineWidth = 1;
  for (let i = 1; i < teeth; i++) {
    const lx = x + i * tw;
    ctx.beginPath();
    ctx.moveTo(lx, top ? y + z : y - z);
    ctx.lineTo(lx, top ? y + z * 2 : y - z * 2);
    ctx.stroke();
  }
}

function drawSache(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  font: string,
  face: boolean
) {
  const vertical = h >= w;
  const z = Math.max(4, Math.min(w, h) * 0.1);

  // corpo
  ctx.fillStyle = "#d42a1f";
  ctx.beginPath();
  if (vertical) ctx.roundRect(x, y + z, w, h - z * 2, 4);
  else ctx.roundRect(x + z, y, w - z * 2, h, 4);
  ctx.fill();

  // bordas seladas
  ctx.fillStyle = "#b91f15";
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

  // brilho
  ctx.fillStyle = "rgba(255,255,255,.22)";
  if (vertical) ctx.fillRect(x + 4, y + z * 2 + 2, Math.max(3, w * 0.14), h - z * 4 - 4);
  else ctx.fillRect(x + z * 2, y + 3, w - z * 4, Math.max(2, h * 0.12));

  // "abra aqui" — tracejado no cantinho (spoiler: não abre)
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.8)";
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

  // rótulo
  if (vertical) {
    const lx = x + w * 0.12;
    const ly = y + h * 0.52;
    const lw = w * 0.76;
    const lh = h * 0.3;
    ctx.fillStyle = "#fff6e6";
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, lh, 3);
    ctx.fill();
    ctx.fillStyle = "#b91f15";
    const fs = Math.max(5, Math.min(lw / 4.4, lh / 2.6));
    ctx.font = `${fs}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("KET", lx + lw / 2, ly + lh * 0.3);
    ctx.fillText("CHUP", lx + lw / 2, ly + lh * 0.72);
  } else {
    const lw = w * 0.56;
    const lh = h * 0.46;
    const lx = x + w / 2 - lw / 2 + 4;
    const ly = y + h / 2 - lh / 2;
    ctx.fillStyle = "#fff6e6";
    ctx.beginPath();
    ctx.roundRect(lx, ly, lw, lh, 3);
    ctx.fill();
    ctx.fillStyle = "#b91f15";
    ctx.font = `${Math.max(4, lh * 0.5)}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("KTCHP", lx + lw / 2, ly + lh / 2 + 1);
  }

  // carinha debochada olhando pro Tupe
  if (face) {
    const fy = vertical ? y + z * 2 + (h * 0.52 - z * 2) * 0.45 : y + h * 0.5;
    const fx = vertical ? x + w / 2 : x + w * 0.2;
    const er = Math.max(3, Math.min(w, h) * (vertical ? 0.1 : 0.14));
    const gap = vertical ? w * 0.2 : er * 1.3;
    for (const s of [-1, 1]) {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(fx + s * gap, fy, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111";
      ctx.beginPath();
      ctx.arc(fx + s * gap - er * 0.4, fy + er * 0.15, er * 0.5, 0, Math.PI * 2);
      ctx.fill();
      // sobrancelha brava
      ctx.strokeStyle = "#3a0703";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx + s * gap - er, fy - er * 1.4 - (s > 0 ? 2 : -1));
      ctx.lineTo(fx + s * gap + er, fy - er * 1.4 + (s > 0 ? 1 : -2));
      ctx.stroke();
    }
    if (vertical) {
      ctx.strokeStyle = "#3a0703";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - gap * 0.6, fy + er * 1.9);
      ctx.quadraticCurveTo(fx, fy + er * 2.6, fx + gap * 0.9, fy + er * 1.4);
      ctx.stroke();
    }
  }
}

function drawWings(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, t: number) {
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

function drawTaca(ctx: CanvasRenderingContext2D, cx: number, bottom: number, t: number, font: string) {
  // base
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

  // haste
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.moveTo(cx - 8, bottom - 13);
  ctx.lineTo(cx + 8, bottom - 13);
  ctx.lineTo(cx + 4, bottom - 30);
  ctx.lineTo(cx - 4, bottom - 30);
  ctx.closePath();
  ctx.fill();

  // alças
  ctx.strokeStyle = "#e0b040";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx - 21, bottom - 55, 9, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 21, bottom - 55, 9, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  // copa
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

  // contorno tracejado = imaginária
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,.75)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 3]);
  ctx.lineDashOffset = -t * 20;
  ctx.beginPath();
  ctx.roundRect(cx - 34, bottom - 80, 68, 84, 8);
  ctx.stroke();
  ctx.restore();

  // brilho
  ctx.strokeStyle = "rgba(255,255,255,.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 13, bottom - 62);
  ctx.quadraticCurveTo(cx - 13, bottom - 42, cx - 4, bottom - 37);
  ctx.stroke();

  // interrogação flutuante
  ctx.fillStyle = "#fff";
  ctx.font = `12px ${font}`;
  ctx.fillText("?", cx + 26, bottom - 86 + Math.sin(t * 4) * 3);
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  p: Player,
  head: HTMLImageElement | null,
  dead: boolean,
  deadT: number
) {
  const by = p.y;
  const cx = PLAYER_X + 30;
  const ducking = p.duck && p.ground && !dead;
  const swing = dead ? 0 : p.ground ? Math.sin(p.runT * 16) : 0.6;
  const bob = p.ground && !dead ? Math.abs(Math.sin(p.runT * 16)) * 2 : 0;

  // sombra
  ctx.fillStyle = "rgba(0,0,0,.3)";
  const shadowS = Math.max(0.4, 1 - (GROUND - by) / 200);
  ctx.beginPath();
  ctx.ellipse(cx, GROUND + 2, 24 * shadowS, 4 * shadowS, 0, 0, Math.PI * 2);
  ctx.fill();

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
    // tatuagem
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
    // tronco deitado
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
    // tronco
    ctx.fillStyle = "#151515";
    ctx.beginPath();
    ctx.roundRect(cx - 16, by - 62 - bob, 32, 38, 8);
    ctx.fill();
    // corrente com crucifixo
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
    // ketchup na camiseta (do sachê que ele NÃO abriu, vai entender)
    ctx.fillStyle = "#c81e14";
    ctx.beginPath();
    ctx.arc(cx - 4, by - 44, 6, 0, Math.PI * 2);
    ctx.arc(cx + 6, by - 50, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // cabeça (foto)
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
  ctx.strokeStyle = "#0b0b0b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();

  if (dead) {
    // estrelinhas girando
    for (let i = 0; i < 3; i++) {
      const a = deadT * 5 + (i * Math.PI * 2) / 3;
      const sx = headX + Math.cos(a) * 28;
      const sy = headY - headR - 6 + Math.sin(a) * 6;
      ctx.fillStyle = "#ffe066";
      ctx.font = "14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("★", sx, sy);
    }
  }
}

function drawWaiter(ctx: CanvasRenderingContext2D, x: number, bottom: number, t: number, walking: boolean) {
  const swing = walking ? Math.sin(t * 12) * 0.5 : 0;
  // pernas
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  for (const s of [1, -1]) {
    ctx.beginPath();
    ctx.moveTo(x, bottom - 28);
    ctx.lineTo(x + Math.sin(swing * s) * 26, bottom - 2);
    ctx.stroke();
  }
  // camisa
  ctx.fillStyle = "#f5f5f5";
  ctx.beginPath();
  ctx.roundRect(x - 16, bottom - 70, 32, 44, 7);
  ctx.fill();
  // colete
  ctx.fillStyle = "#1b1b1b";
  ctx.fillRect(x - 16, bottom - 62, 10, 36);
  ctx.fillRect(x + 6, bottom - 62, 10, 36);
  // gravata borboleta
  ctx.fillStyle = "#c0201a";
  ctx.beginPath();
  ctx.moveTo(x, bottom - 66);
  ctx.lineTo(x - 7, bottom - 70);
  ctx.lineTo(x - 7, bottom - 62);
  ctx.closePath();
  ctx.moveTo(x, bottom - 66);
  ctx.lineTo(x + 7, bottom - 70);
  ctx.lineTo(x + 7, bottom - 62);
  ctx.closePath();
  ctx.fill();
  // braço estendido oferecendo ajuda
  ctx.strokeStyle = "#f5f5f5";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 10, bottom - 60);
  ctx.lineTo(x - 30, bottom - 52);
  ctx.stroke();
  ctx.fillStyle = "#e6b48e";
  ctx.beginPath();
  ctx.arc(x - 33, bottom - 51, 4, 0, Math.PI * 2);
  ctx.fill();
  // pano no braço
  ctx.fillStyle = "#fff";
  ctx.fillRect(x + 14, bottom - 58, 7, 20);
  // cabeça
  ctx.fillStyle = "#e6b48e";
  ctx.beginPath();
  ctx.arc(x, bottom - 86, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#222";
  ctx.beginPath();
  ctx.arc(x, bottom - 90, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  // olhos e bigode
  ctx.fillRect(x - 8, bottom - 88, 3, 3);
  ctx.fillRect(x + 1, bottom - 88, 3, 3);
  ctx.beginPath();
  ctx.moveTo(x - 10, bottom - 80);
  ctx.quadraticCurveTo(x - 3, bottom - 85, x + 4, bottom - 80);
  ctx.quadraticCurveTo(x - 3, bottom - 82, x - 10, bottom - 80);
  ctx.fill();
}

function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, lines: string[], font: string, tailX: number) {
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

function outlinedText(
  ctx: CanvasRenderingContext2D,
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

const pad5 = (n: number) => String(Math.floor(n)).padStart(5, "0");

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------
export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);

  const sfxRef = useRef<Sfx | null>(null);
  const actionsRef = useRef({
    press: () => {},
    release: () => {},
    duck: (_on: boolean) => {},
    start: () => {},
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sfx = new Sfx();
    sfxRef.current = sfx;

    const head = new Image();
    head.src = "/tupe-head.png";

    const fontVar = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
    const FONT = fontVar ? `${fontVar}, monospace` : "monospace";

    let bestScore = 0;
    try {
      bestScore = Number(localStorage.getItem("tupe-run-best") || 0) || 0;
    } catch {
      /* sem storage, segue o jogo */
    }
    setBest(bestScore);

    let world = newWorld();
    let phaseNow: Phase = "menu";

    const setPhaseBoth = (p: Phase) => {
      phaseNow = p;
      setPhase(p);
    };

    const start = () => {
      sfx.ensure();
      world = newWorld();
      setResult(null);
      setCopied(false);
      setPhaseBoth("playing");
    };

    const die = (by: Kind) => {
      world.deathBy = by;
      world.deadT = 0;
      world.shake = 12;
      world.flash = 0.6;
      world.player.duck = false;
      sfx.die();
      for (let i = 0; i < 18; i++) {
        world.particles.push({
          x: PLAYER_X + 40,
          y: world.player.y - 60,
          vx: rand(-260, 260),
          vy: rand(-380, 40),
          life: 0,
          max: rand(0.4, 0.8),
          color: Math.random() < 0.5 ? "#e0352a" : "#ffe066",
          size: rand(2, 5),
        });
      }
      const score = Math.floor(world.score);
      const isRecord = score > bestScore;
      if (isRecord) {
        bestScore = score;
        try {
          localStorage.setItem("tupe-run-best", String(score));
        } catch {
          /* ignore */
        }
        setBest(score);
      }
      setResult({
        score,
        best: bestScore,
        tacas: world.tacas,
        saches: world.sachesPulados,
        quote: by === "voador" ? pick(FLYING_QUOTES) : pick(DEATH_QUOTES),
        isRecord,
      });
      setPhaseBoth("over");
    };

    const press = () => {
      sfx.ensure();
      if (phaseNow === "menu") return start();
      if (phaseNow === "over") {
        if (world.deadT > 0.8) start();
        return;
      }
      const p = world.player;
      world.holdJump = true;
      if (p.ground) {
        p.vy = -JUMP_V;
        p.ground = false;
        p.duck = false;
        sfx.jump();
      }
    };

    const release = () => {
      world.holdJump = false;
      if (phaseNow === "playing" && world.player.vy < -380) world.player.vy = -380;
    };

    const duck = (on: boolean) => {
      world.holdDuck = on;
    };

    actionsRef.current = { press, release, duck, start };
    if (process.env.NODE_ENV !== "production") {
      // atalho de debug só no `npm run dev`
      (window as unknown as { __tupe: unknown }).__tupe = { world: () => world };
    }

    // --- update ---------------------------------------------------------
    const update = (dt: number) => {
      const w = world;
      w.time += dt;
      const p = w.player;

      if (phaseNow === "menu") {
        w.scroll += 180 * dt;
        p.runT += dt * 0.6;
        return;
      }

      if (phaseNow === "over") {
        w.deadT += dt;
        // cai no chão se morreu no ar
        if (!p.ground) {
          p.vy += GRAVITY * dt;
          p.y += p.vy * dt;
          if (p.y >= GROUND) {
            p.y = GROUND;
            p.ground = true;
          }
        }
        if (w.deadT > 0.5) {
          const target = PLAYER_X + 175;
          w.waiterX = Math.max(target, w.waiterX - 320 * dt);
        }
      } else {
        // velocidade e pontos
        w.speed = Math.min(MAX_SPEED, START_SPEED + w.score * 0.55);
        w.score += (dt * w.speed) / 40;
        w.scroll += w.speed * dt;
        p.runT += dt * (w.speed / START_SPEED) * 0.9;

        const m = Math.floor(w.score / 100);
        if (m > w.lastMilestone) {
          w.lastMilestone = m;
          w.scoreBlink = 1;
          sfx.point();
          if (m % 3 === 0) {
            w.popups.push({ text: pick(MILESTONE_TEXTS), x: W / 2, y: 110, life: 0, max: 1.8, color: "#ffe066", size: 13 });
          }
        }

        // jogador
        p.duck = w.holdDuck && p.ground;
        if (!p.ground) {
          const fastFall = w.holdDuck ? 2.2 : 1;
          p.vy += GRAVITY * fastFall * dt;
          p.y += p.vy * dt;
          if (p.y >= GROUND) {
            p.y = GROUND;
            p.vy = 0;
            p.ground = true;
          }
        }

        // spawn
        w.nextSpawn -= w.speed * dt;
        if (w.nextSpawn <= 0) {
          const extra = spawn(w);
          const minGap = 280 + w.speed * 0.45;
          w.nextSpawn = rand(minGap, minGap * 1.9) + extra;
        }

        // obstáculos
        const box = playerBox(p);
        for (const o of w.obstacles) {
          o.x -= w.speed * dt;
          if (o.kind === "voador") {
            o.x -= 70 * dt;
            o.y = o.baseY + Math.sin(w.time * 6 + o.seed) * 4;
          }

          if (o.kind === "taca") {
            const dist = o.x - (PLAYER_X + 50);
            if (!o.vanish && dist < 140 + w.speed * 0.12) {
              o.vanish = pick<Vanish>(["poof", "fuga", "pisca"]);
              o.vt = 0;
              sfx.poof();
              w.popups.push({ text: pick(TACA_TEXTS), x: o.x + o.w / 2, y: o.y - 22, life: 0, max: 1.4, color: "#f2c14e", size: 11 });
              if (o.vanish !== "fuga") {
                for (let i = 0; i < 16; i++) {
                  w.particles.push({
                    x: o.x + o.w / 2,
                    y: o.y + o.h / 2,
                    vx: rand(-180, 180),
                    vy: rand(-220, 120),
                    life: 0,
                    max: rand(0.4, 0.9),
                    color: Math.random() < 0.6 ? "#ffe27a" : "#ffffff",
                    size: rand(1.5, 3.5),
                  });
                }
              }
            }
            if (o.vanish) {
              o.vt += dt * (o.vanish === "pisca" ? 2.2 : 3);
              if (o.vanish === "fuga") {
                o.x += w.speed * dt * 2.4; // sai correndo pra frente
                o.y -= 260 * dt;
              }
              if (o.vt >= 1) {
                o.gone = true;
                w.tacas++;
              }
            }
            continue; // a taça é imaginária: não dá pra encostar nela
          }

          if (!o.passed && o.x + o.w < PLAYER_X) {
            o.passed = true;
            w.sachesPulados++;
          }

          const inset = 5;
          if (
            box.x < o.x + o.w - inset &&
            box.x + box.w > o.x + inset &&
            box.y < o.y + o.h - inset &&
            box.y + box.h > o.y + inset
          ) {
            die(o.kind);
            break;
          }
        }
        w.obstacles = w.obstacles.filter((o) => !o.gone && o.x + o.w > -80);
      }

      // partículas e popups
      for (const pt of w.particles) {
        pt.life += dt;
        pt.vy += 700 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
      w.particles = w.particles.filter((pt) => pt.life < pt.max);
      for (const pp of w.popups) {
        pp.life += dt;
        pp.y -= 30 * dt;
      }
      w.popups = w.popups.filter((pp) => pp.life < pp.max);
      w.shake = Math.max(0, w.shake - dt * 40);
      w.flash = Math.max(0, w.flash - dt * 1.5);
      w.scoreBlink = Math.max(0, w.scoreBlink - dt * 1.5);
    };

    // --- render ---------------------------------------------------------
    const render = () => {
      const w = world;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      const sx = w.shake ? rand(-w.shake, w.shake) : 0;
      const sy = w.shake ? rand(-w.shake, w.shake) : 0;
      ctx.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);

      drawBackground(ctx, w);

      // obstáculos
      for (const o of w.obstacles) {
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
          const cx = o.x + o.w / 2;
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
        } else if (o.kind === "voador") {
          ctx.fillStyle = "rgba(0,0,0,.18)";
          ctx.beginPath();
          ctx.ellipse(o.x + o.w / 2, GROUND + 2, o.w / 2.5, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          const cx = o.x + o.w / 2;
          const cy = o.y + o.h / 2;
          ctx.translate(cx, cy);
          ctx.rotate(Math.sin(w.time * 8 + o.seed) * 0.12);
          ctx.translate(-cx, -cy);
          drawWings(ctx, o.x, o.y, o.w, w.time + o.seed);
          drawSache(ctx, o.x, o.y, o.w, o.h, FONT, true);
          ctx.restore();
        } else {
          ctx.fillStyle = "rgba(0,0,0,.3)";
          ctx.beginPath();
          ctx.ellipse(o.x + o.w / 2, GROUND + 2, o.w / 1.8, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          // leve respiração (deboche)
          const squash = 1 + Math.sin(w.time * 5 + o.seed) * 0.03;
          ctx.save();
          ctx.translate(o.x + o.w / 2, GROUND);
          ctx.scale(1 / squash, squash);
          ctx.translate(-(o.x + o.w / 2), -GROUND);
          drawSache(ctx, o.x, o.y, o.w, o.h, FONT, true);
          ctx.restore();
        }
      }

      const dead = phaseNow === "over";
      drawPlayer(ctx, w.player, head, dead, w.deadT);

      // garçom
      if (dead && w.deadT > 0.5) {
        const target = PLAYER_X + 175;
        const walking = w.waiterX > target + 1;
        drawWaiter(ctx, w.waiterX, GROUND, w.time, walking);
        if (!walking) {
          drawBubble(ctx, w.waiterX + 20, 92, ["Precisa de ajuda", "pra abrir, senhor?"], FONT, w.waiterX - 4);
        }
      }

      // partículas
      for (const pt of w.particles) {
        ctx.globalAlpha = 1 - pt.life / pt.max;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;

      // popups
      for (const pp of w.popups) {
        ctx.globalAlpha = Math.min(1, (1 - pp.life / pp.max) * 2);
        outlinedText(ctx, pp.text, Math.min(Math.max(pp.x, 150), W - 150), pp.y, pp.size, pp.color, FONT);
      }
      ctx.globalAlpha = 1;

      // HUD
      if (phaseNow !== "menu") {
        const blinkOn = w.scoreBlink > 0 && Math.floor(w.scoreBlink * 8) % 2 === 0;
        outlinedText(ctx, `HI ${pad5(Math.max(bestScore, 0))}`, W - 150, 24, 12, "#a9bcae", FONT, "right");
        if (!blinkOn) outlinedText(ctx, pad5(w.score), W - 16, 24, 12, "#f3ead6", FONT, "right");
        outlinedText(ctx, "🏆 Mundiais: 0", 16, 24, 11, "#f2c14e", FONT, "left");
        if (w.tacas > 0) outlinedText(ctx, `Taças que sumiram: ${w.tacas}`, 16, 44, 8, "#a9bcae", FONT, "left");
      }

      if (phaseNow === "menu") {
        ctx.fillStyle = "rgba(0,0,0,.35)";
        ctx.fillRect(0, 0, W, H);
        outlinedText(ctx, "TUPE RUN", W / 2, 96, 34, "#f2c14e", FONT);
        outlinedText(ctx, "Pule os sachês. Ignore a taça: ela não existe.", W / 2, 148, 10, "#f3ead6", FONT);
        const pulse = 0.6 + Math.sin(w.time * 4) * 0.4;
        ctx.globalAlpha = pulse;
        outlinedText(ctx, "ESPAÇO ou TOQUE pra começar", W / 2, 190, 12, "#ffffff", FONT);
        ctx.globalAlpha = 1;
      }

      if (dead) {
        outlinedText(ctx, "FIM DE JOGO", W / 2, 70, 22, "#e0352a", FONT);
        if (w.deadT > 0.8) {
          const pulse = 0.6 + Math.sin(w.time * 4) * 0.4;
          ctx.globalAlpha = pulse;
          outlinedText(ctx, "espaço / toque: tentar abrir de novo", W / 2, 300, 9, "#ffffff", FONT);
          ctx.globalAlpha = 1;
        }
      }

      if (w.flash > 0) {
        ctx.fillStyle = `rgba(224,53,42,${w.flash * 0.5})`;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }
    };

    // --- loop -----------------------------------------------------------
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      update(dt);
      render();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // --- teclado --------------------------------------------------------
    const isJumpKey = (k: string) => k === "Space" || k === "ArrowUp" || k === "KeyW";
    const isDuckKey = (k: string) => k === "ArrowDown" || k === "KeyS";
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "BUTTON" || target.tagName === "INPUT") && e.code !== "ArrowUp" && e.code !== "ArrowDown") {
        if (e.code === "Space" || e.code === "Enter") return; // deixa o botão funcionar
      }
      if (isJumpKey(e.code)) {
        e.preventDefault();
        if (!e.repeat) press();
      } else if (isDuckKey(e.code)) {
        e.preventDefault();
        duck(true);
      } else if (e.code === "Enter" && phaseNow !== "playing") {
        press();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (isJumpKey(e.code)) release();
      else if (isDuckKey(e.code)) duck(false);
    };
    const onBlur = () => {
      world.holdDuck = false;
      world.holdJump = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // --- toque / mouse no palco --------------------------------------------
  const touchStartY = useRef<number | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    touchStartY.current = e.clientY;
    actionsRef.current.press();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (touchStartY.current !== null && e.clientY - touchStartY.current > 30) {
      actionsRef.current.duck(true);
    }
  };
  const onPointerUp = () => {
    if (touchStartY.current !== null) {
      actionsRef.current.release();
      actionsRef.current.duck(false);
    }
    touchStartY.current = null;
  };

  const toggleMute = () => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  };

  const share = async () => {
    if (!result) return;
    const text = `Fiz ${result.score} pontos no TUPE RUN 🍅 e o sachê continua fechado. Mundiais: 0. Joga aí:`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Tupe Run", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      /* usuário cancelou */
    }
  };

  return (
    <section>
      <p className="rotate-hint">📱 Vira o celular de lado pra jogar melhor</p>
      <div
        className="stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvasRef} width={W} height={H} aria-label="Jogo Tupe Run" />
        <button className="mute" onClick={toggleMute} aria-label={muted ? "Ligar som" : "Desligar som"}>
          {muted ? "🔇" : "🔊"}
        </button>
        <button
          className="duck-btn"
          aria-label="Abaixar"
          onPointerDown={(e) => {
            e.stopPropagation();
            actionsRef.current.duck(true);
          }}
          onPointerUp={() => actionsRef.current.duck(false)}
          onPointerLeave={() => actionsRef.current.duck(false)}
          onPointerCancel={() => actionsRef.current.duck(false)}
        >
          ⬇
        </button>
      </div>

      {phase === "over" && result ? (
        <div className="panel" aria-live="polite">
          <h2>O GARÇOM TEVE QUE AJUDAR</h2>
          <p className="quote">“{result.quote}”</p>
          {result.isRecord && <p className="record">Novo recorde! Ainda assim, o sachê venceu.</p>}
          <div className="stats">
            <div className="stat">
              <small>Pontos</small>
              <b>{result.score}</b>
            </div>
            <div className="stat">
              <small>Recorde</small>
              <b>{result.best}</b>
            </div>
            <div className="stat">
              <small>Mundiais conquistados</small>
              <b>0</b>
            </div>
            <div className="stat">
              <small>Taças que sumiram</small>
              <b>{result.tacas}</b>
            </div>
            <div className="stat">
              <small>Sachês que ele não abriu</small>
              <b>{result.saches}</b>
            </div>
          </div>
          <div className="actions">
            <button className="btn" onClick={() => actionsRef.current.start()}>
              Tentar abrir de novo
            </button>
            <button className="btn secondary" onClick={share}>
              {copied ? "Copiado! Cola no grupo" : "Mandar no grupo"}
            </button>
          </div>
        </div>
      ) : (
        <div className="panel">
          <h2>COMO JOGAR</h2>
          <ul className="controls">
            <li>
              <kbd>Espaço</kbd> / <kbd>↑</kbd> ou toque na tela: pular (segura pra pular mais alto)
            </li>
            <li>
              <kbd>↓</kbd> ou deslize pra baixo / botão ⬇: abaixar (no ar, cai mais rápido)
            </li>
            <li>🍅 Sachês gigantes de ketchup, fechados. Igual o do restaurante. Pule.</li>
            <li>🪽 Depois de um tempo eles começam a voar. Abaixe.</li>
            <li>🏆 A taça do Mundial some quando você chega perto. Ela é imaginária.</li>
          </ul>
          {best > 0 && (
            <p style={{ marginTop: 12 }}>
              Seu recorde: <b>{best}</b>
            </p>
          )}
        </div>
      )}
    </section>
  );
}
