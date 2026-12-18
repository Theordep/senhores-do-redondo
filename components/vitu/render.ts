// Monta cada frame do AWP do Vovô
import {
  MAG,
  MAX_RANZINZA,
  RH,
  RW,
  angDiff,
  rand,
  type Enemy,
  type Phase,
  type PickupKind,
  type World,
} from "./config";
import { camera, cast, project, sway, type Cam } from "./camera";
import { TEX, drawVituFace, makeSprite, type Heads } from "./textures";
import { BLIND_LINES, NAMES } from "./texts";

/** texto com contorno fino (a tela aqui é pequena e pixelada) */
function outlinedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  font: string,
  align: CanvasTextAlign = "center",
) {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = size >= 12 ? 3 : 2;
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineJoin = "round";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export interface Assets {
  font: string;
  best: number;
  tex: Record<string, HTMLCanvasElement>;
  heads: Heads;
  /** muda quando uma foto termina de carregar (refaz os bonecos) */
  headsVersion: number;
  touch: boolean;
}

const zbuf = new Float32Array(RW);
const spriteCache = new Map<string, HTMLCanvasElement>();
let cacheVersion = -1;

function sprite(e: Enemy, a: Assets, time: number) {
  if (cacheVersion !== a.headsVersion) {
    spriteCache.clear();
    cacheVersion = a.headsVersion;
  }
  const frame = Math.floor(time * 6 + e.seed) % 2;
  const windup = e.kind === "raul" && e.windup > 0;
  const key = `${e.kind}:${frame}:${windup}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = makeSprite(e.kind, frame, a.heads, windup);
    spriteCache.set(key, c);
  }
  return c;
}

function drawWorld(
  ctx: CanvasRenderingContext2D,
  w: World,
  cam: Cam,
  a: Assets,
) {
  const horizon = RH / 2;
  // céu e chão
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#5f9fd6");
  sky.addColorStop(1, "#cfe3ee");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, RW, horizon);
  const floor = ctx.createLinearGradient(0, horizon, 0, RH);
  floor.addColorStop(0, "#7d6a48");
  floor.addColorStop(1, "#c4a56d");
  ctx.fillStyle = floor;
  ctx.fillRect(0, horizon, RW, RH - horizon);

  // paredes, coluna por coluna
  for (let x = 0; x < RW; x++) {
    const camX = (2 * x) / RW - 1;
    const rdx = cam.dirX + cam.planeX * camX;
    const rdy = cam.dirY + cam.planeY * camX;
    const hit = cast(w.x, w.y, rdx, rdy);
    zbuf[x] = hit.dist;
    const top = horizon - (cam.projK * (1 - cam.eye)) / hit.dist;
    const h = cam.projK / hit.dist;
    const tex = a.tex[hit.tile] ?? a.tex["#"];
    let tx = Math.floor(hit.wallX * TEX);
    if ((hit.side === 0 && rdx > 0) || (hit.side === 1 && rdy < 0))
      tx = TEX - 1 - tx;
    ctx.drawImage(tex, tx, 0, 1, TEX, x, top, 1, h);
    const shade = (hit.side ? 0.22 : 0) + Math.min(0.55, hit.dist / 22);
    if (shade > 0.01) {
      ctx.fillStyle = `rgba(30,20,10,${shade})`;
      ctx.fillRect(x, top, 1, h);
    }
  }

  // whey e frango no chão
  for (const p of w.pickups) {
    if (p.taken) continue;
    const r = project(w, cam, {
      x: p.x,
      y: p.y,
      kind: "drop",
      hop: -0.05 + Math.sin(w.time * 3 + p.x) * 0.03,
      dead: true,
      deadT: 0.28,
    } as Enemy);
    if (!r) continue;
    const col = Math.round(r.cx);
    if (col < 0 || col >= RW || r.depth > zbuf[col]) continue;
    const s = (cam.projK * 0.25) / r.depth;
    drawPickup(ctx, p.kind, r.cx, r.b - s, s);
  }

  // bonecos, do mais longe pro mais perto
  const list = w.enemies
    .map((e) => ({ e, r: project(w, cam, e) }))
    .filter((o) => o.r !== null)
    .sort((p, q) => q.r!.depth - p.r!.depth);
  for (const { e, r } of list) {
    const rr = r!;
    const img = sprite(e, a, w.time);
    const left = Math.floor(rr.l);
    const right = Math.ceil(rr.r);
    const sw = rr.r - rr.l;
    if (e.dead) ctx.globalAlpha = Math.max(0, 1 - e.deadT);
    for (let x = Math.max(0, left); x < Math.min(RW, right); x++) {
      if (rr.depth >= zbuf[x]) continue;
      const sx = Math.floor(((x - rr.l) / sw) * img.width);
      ctx.drawImage(img, sx, 0, 1, img.height, x, rr.t, 1, rr.b - rr.t);
    }
    ctx.globalAlpha = 1;
    if (e.flash > 0) {
      ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.fillRect(rr.l, rr.t, sw, rr.b - rr.t);
    }
  }

  // etiquetas e falas (só de quem está visível)
  for (const { e, r } of list) {
    const rr = r!;
    if (e.dead) continue;
    const col = Math.max(0, Math.min(RW - 1, Math.round(rr.cx)));
    if (rr.depth >= zbuf[col] || rr.depth > 11) continue;
    const size = rr.depth < 3 ? 6 : 5;
    const color =
      e.kind === "mina" ? "#5fd3c9" : e.kind === "raul" ? "#ff8a7a" : "#f3ead6";
    const label =
      e.kind === "mina" ? "NÃO ATIRA · A MELHOR DO TIME" : NAMES[e.kind];
    outlinedText(ctx, label, rr.cx, rr.t - 6, size, color, a.font);
    if (e.sayT > 0 && e.say)
      outlinedText(ctx, e.say, rr.cx, rr.t - 16, size, "#ffe066", a.font);
    if (e.kind === "sarsicha") {
      const bw = Math.max(30, rr.r - rr.l);
      ctx.fillStyle = "rgba(0,0,0,.6)";
      ctx.fillRect(rr.cx - bw / 2, rr.t - 28, bw, 4);
      ctx.fillStyle = "#e0352a";
      ctx.fillRect(rr.cx - bw / 2, rr.t - 28, (bw * e.hp) / e.maxHp, 4);
    }
  }

  // flashes voando
  for (const f of w.flashes) {
    const k = f.t / f.dur;
    const fx = f.x + (f.tx - f.x) * k;
    const fy = f.y + (f.ty - f.y) * k;
    const r = project(w, cam, {
      x: fx,
      y: fy,
      kind: "drop",
      hop: Math.sin(k * Math.PI) * 0.6,
      dead: true,
      deadT: 0.33,
    } as Enemy);
    if (!r) continue;
    const col = Math.max(0, Math.min(RW - 1, Math.round(r.cx)));
    if (r.depth >= zbuf[col]) continue;
    const s = Math.max(2, (cam.projK * 0.06) / r.depth);
    ctx.fillStyle = "#7b8a6a";
    ctx.fillRect(r.cx - s / 2, r.t, s, s * 1.6);
    ctx.fillStyle = "#fff";
    ctx.fillRect(r.cx - s / 4, r.t - s * 0.3, s / 2, s * 0.3);
  }
}

function drawPickup(
  ctx: CanvasRenderingContext2D,
  kind: PickupKind,
  cx: number,
  cy: number,
  s: number,
) {
  if (kind === "verdinho") {
    // o baseado verdinho, soltando fumaça
    ctx.save();
    ctx.translate(cx, cy + s * 0.1);
    ctx.rotate(-0.25);
    ctx.fillStyle = "#f3efe2";
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, -s * 0.06);
    ctx.lineTo(s * 0.5, -s * 0.13);
    ctx.lineTo(s * 0.5, s * 0.13);
    ctx.lineTo(-s * 0.6, s * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4caf50";
    ctx.fillRect(s * 0.3, -s * 0.12, s * 0.2, s * 0.24);
    ctx.fillStyle = "#ff7a2a";
    ctx.fillRect(s * 0.5, -s * 0.1, s * 0.07, s * 0.2);
    ctx.restore();
    ctx.fillStyle = "rgba(200,230,200,.5)";
    ctx.beginPath();
    ctx.arc(cx + s * 0.5, cy - s * 0.4, s * 0.15, 0, Math.PI * 2);
    ctx.arc(cx + s * 0.6, cy - s * 0.75, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (kind === "whey") {
    // pote de whey
    ctx.fillStyle = "#1c1c1c";
    ctx.fillRect(cx - s * 0.4, cy - s * 0.5, s * 0.8, s);
    ctx.fillStyle = "#e0352a";
    ctx.fillRect(cx - s * 0.4, cy - s * 0.2, s * 0.8, s * 0.35);
    ctx.fillStyle = "#ddd";
    ctx.fillRect(cx - s * 0.42, cy - s * 0.62, s * 0.84, s * 0.15);
  } else {
    // marmita de frango com batata-doce
    ctx.fillStyle = "#e9eef2";
    ctx.fillRect(cx - s * 0.55, cy - s * 0.2, s * 1.1, s * 0.6);
    ctx.fillStyle = "#e8c27a";
    ctx.fillRect(cx - s * 0.45, cy - s * 0.15, s * 0.45, s * 0.4);
    ctx.fillStyle = "#e07a2a";
    ctx.fillRect(cx + s * 0.05, cy - s * 0.15, s * 0.4, s * 0.4);
  }
}

/** o Vitu fumando um (sem arma na mão) */
function drawSmoking(ctx: CanvasRenderingContext2D, w: World) {
  const k = 1 - w.smoke / 2.6;
  const up = Math.sin(Math.min(1, k * 1.2) * Math.PI) * 30;
  const x = RW * 0.62;
  const y = RH - 40 - up;
  // mão
  ctx.fillStyle = "#e2ae86";
  ctx.beginPath();
  ctx.ellipse(x, y + 20, 26, 18, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d39a72";
  ctx.fillRect(x - 30, y + 8, 30, 10);
  // cigarro
  ctx.fillStyle = "#f3efe2";
  ctx.fillRect(x - 64, y + 6, 40, 6);
  ctx.fillStyle = "#d9a441";
  ctx.fillRect(x - 30, y + 6, 8, 6);
  ctx.fillStyle = Math.floor(w.time * 8) % 2 ? "#ff5a1a" : "#ffb03a";
  ctx.fillRect(x - 67, y + 6, 4, 6);
  // fumaça subindo pela tela
  for (let i = 0; i < 7; i++) {
    const p = (w.time * 0.5 + i / 7) % 1;
    ctx.fillStyle = `rgba(220,220,220,${0.35 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(
      x - 66 + Math.sin(p * 6 + i) * 14 - p * 40,
      y + 4 - p * 170,
      6 + p * 26,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

/** a AWP na mão (quando não está na luneta) */
function drawGun(ctx: CanvasRenderingContext2D, w: World) {
  const moving = w.input.fwd !== 0 || w.input.side !== 0;
  const bob = moving ? Math.sin(w.time * 9) * 3 : Math.sin(w.time * 1.5) * 1;
  const kick = w.recoil * 14;
  const reload =
    w.reload > 0
      ? Math.sin(Math.min(1, (3.4 - w.reload) / 3.4) * Math.PI) * 50
      : 0;
  const x = RW * 0.62;
  const y = RH - 70 + bob + kick + reload;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32 - w.recoil * 0.12);
  // coronha e corpo
  ctx.fillStyle = "#4f5b3a";
  ctx.strokeStyle = "#1a1f12";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(40, 34);
  ctx.lineTo(150, 30);
  ctx.lineTo(160, 70);
  ctx.lineTo(70, 64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-60, 20, 110, 18);
  ctx.strokeRect(-60, 20, 110, 18);
  // cano
  ctx.fillStyle = "#2a2a2a";
  ctx.fillRect(-170, 25, 115, 7);
  // luneta
  ctx.fillStyle = "#1c1c1c";
  ctx.fillRect(-40, 4, 80, 13);
  ctx.fillRect(-48, 2, 12, 17);
  ctx.fillRect(36, 2, 12, 17);
  // ferrolho (puxa pra trás depois do tiro)
  const pull =
    w.bolt > 0
      ? Math.sin(Math.min(1, (1.45 - w.bolt) / 0.9) * Math.PI) * 18
      : 0;
  ctx.fillStyle = "#9aa0a6";
  ctx.fillRect(40 + pull, 22, 16, 5);
  ctx.beginPath();
  ctx.arc(58 + pull, 30, 4, 0, Math.PI * 2);
  ctx.fill();
  // mão
  ctx.fillStyle = "#e2ae86";
  ctx.beginPath();
  ctx.ellipse(-20, 42, 16, 10, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScope(ctx: CanvasRenderingContext2D, w: World) {
  const s = sway(w);
  const cx = RW / 2 + s.x;
  const cy = RH / 2 + s.y;
  const r = RH * 0.47;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.rect(-10, -10, RW + 20, RH + 20);
  ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRadar(ctx: CanvasRenderingContext2D, w: World, font: string) {
  const cx = 38;
  const cy = 66;
  const r = 26;
  ctx.fillStyle = "rgba(10,20,14,.65)";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = w.wrongCall > 0 ? "#e0352a" : "rgba(255,255,255,.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(cx - 1, cy - 1, 2, 2);
  const flip = w.wrongCall > 0 ? -1 : 1;
  for (const e of w.enemies) {
    if (e.dead) continue;
    const dx = e.x - w.x;
    const dy = e.y - w.y;
    const d = Math.hypot(dx, dy);
    if (d > 10) continue;
    // "pra frente" é pra cima no radar
    const ang = angDiff(Math.atan2(dy, dx), w.a) * flip;
    const rr = (d / 10) * (r - 3);
    const x = cx + Math.sin(ang) * rr;
    const y = cy - Math.cos(ang) * rr;
    ctx.fillStyle = e.kind === "mina" ? "#5fd3c9" : "#ff4a3a";
    ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  if (w.wrongCall > 0)
    outlinedText(ctx, "CALL ERRADA!", cx, cy + r + 8, 5, "#ff6b5e", font);
}

export function render(
  ctx: CanvasRenderingContext2D,
  w: World,
  phase: Phase,
  a: Assets,
) {
  const FONT = a.font;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (w.shake > 0)
    ctx.translate(rand(-w.shake, w.shake), rand(-w.shake, w.shake));
  if (w.brisa > 0 && phase === "playing") {
    ctx.translate(RW / 2, RH / 2);
    ctx.rotate(Math.sin(w.time * 1.1) * 0.02 * Math.min(1, w.brisa / 2));
    ctx.translate(-RW / 2, -RH / 2);
  }
  const cam = camera(w);
  drawWorld(ctx, w, cam, a);

  if (phase === "menu") {
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(0, 0, RW, RH);
    outlinedText(ctx, "AWP DO VOVÔ", RW / 2, 56, 22, "#f2c14e", FONT);
    outlinedText(
      ctx,
      "Um tiro, uma reclamação.",
      RW / 2,
      86,
      8,
      "#f3ead6",
      FONT,
    );
    ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
    outlinedText(
      ctx,
      a.touch ? "TOQUE pra começar" : "CLIQUE pra começar",
      RW / 2,
      118,
      10,
      "#ffffff",
      FONT,
    );
    ctx.globalAlpha = 1;
    const lines = a.touch
      ? ["esquerda: andar · direita: olhar", "botões: atirar, luneta, agachar"]
      : [
          "WASD andar · mouse mira",
          "clique atira · botão direito: luneta",
          "C agacha (não muito) · R recarrega · F fuma um",
        ];
    lines.forEach((l, i) =>
      outlinedText(ctx, l, RW / 2, 150 + i * 14, 6, "#a9bcae", FONT),
    );
    outlinedText(
      ctx,
      "Não deixa o Vitu chegar em 100% de ranzinza.",
      RW / 2,
      206,
      6,
      "#ff8a7a",
      FONT,
    );
    return;
  }

  if (w.smoke > 0) drawSmoking(ctx, w);
  else if (w.scoped) drawScope(ctx, w);
  else drawGun(ctx, w);

  // brisa: tudo meio verde e mole
  if (w.brisa > 0) {
    const k = Math.min(1, w.brisa / 2);
    ctx.fillStyle = `rgba(70,200,90,${0.14 * k})`;
    ctx.fillRect(-10, -10, RW + 20, RH + 20);
    for (let i = 0; i < 4; i++) {
      const p = (w.time * 0.15 + i / 4) % 1;
      ctx.fillStyle = `rgba(200,240,200,${0.12 * k * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(
        ((i * 137) % RW) + Math.sin(w.time + i) * 30,
        RH - p * RH * 1.2,
        30 + p * 50,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }

  // irritou: borda vermelha
  if (w.hurt > 0.02) {
    const g = ctx.createRadialGradient(
      RW / 2,
      RH / 2,
      RH * 0.35,
      RW / 2,
      RH / 2,
      RW * 0.62,
    );
    g.addColorStop(0, "rgba(200,20,10,0)");
    g.addColorStop(1, `rgba(200,20,10,${Math.min(0.75, w.hurt * 0.8)})`);
    ctx.fillStyle = g;
    ctx.fillRect(-10, -10, RW + 20, RH + 20);
  }

  // marcador de acerto
  if (w.hitMark > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${w.hitMark * 4})`;
    ctx.lineWidth = 1.5;
    const c = { x: RW / 2, y: RH / 2 };
    ctx.beginPath();
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      ctx.moveTo(c.x + dx * 4, c.y + dy * 4);
      ctx.lineTo(c.x + dx * 9, c.y + dy * 9);
    }
    ctx.stroke();
  }

  // cegueira da flash do Raul
  if (w.blind > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, w.blind * 0.85)})`;
    ctx.fillRect(-10, -10, RW + 20, RH + 20);
    if (w.blind > 0.6) {
      outlinedText(
        ctx,
        BLIND_LINES[0],
        RW / 2,
        RH / 2 - 10,
        12,
        "#c8261d",
        FONT,
      );
      outlinedText(
        ctx,
        BLIND_LINES[1],
        RW / 2,
        RH / 2 + 10,
        12,
        "#c8261d",
        FONT,
      );
    }
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  hud(ctx, w, a);

  if (phase === "paused") {
    ctx.fillStyle = "rgba(0,0,0,.6)";
    ctx.fillRect(0, 0, RW, RH);
    outlinedText(ctx, "PAUSADO", RW / 2, RH / 2 - 12, 16, "#f2c14e", FONT);
    outlinedText(
      ctx,
      "o Vitu foi pegar água · clique pra voltar",
      RW / 2,
      RH / 2 + 14,
      7,
      "#f3ead6",
      FONT,
    );
  }
  if (phase === "over") {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(0.65, w.deadT)})`;
    ctx.fillRect(0, 0, RW, RH);
    outlinedText(ctx, "VITU QUITOU", RW / 2, RH / 2 - 26, 20, "#e0352a", FONT);
    outlinedText(
      ctx,
      "saiu do Discord sem falar tchau",
      RW / 2,
      RH / 2,
      8,
      "#ffe066",
      FONT,
    );
    if (w.deadT > 1) {
      ctx.globalAlpha = 0.6 + Math.sin(w.time * 4) * 0.4;
      outlinedText(
        ctx,
        a.touch
          ? "toque pra chamar ele de volta"
          : "clique pra chamar ele de volta",
        RW / 2,
        RH / 2 + 26,
        7,
        "#fff",
        FONT,
      );
      ctx.globalAlpha = 1;
    }
  }
}

function hud(ctx: CanvasRenderingContext2D, w: World, a: Assets) {
  const FONT = a.font;
  // ranzinza
  const frac = w.ranzinza / MAX_RANZINZA;
  ctx.fillStyle = "rgba(10,20,14,.65)";
  ctx.fillRect(6, 6, 124, 26);
  outlinedText(ctx, "RANZINZA", 10, 14, 6, "#f3ead6", FONT, "left");
  outlinedText(
    ctx,
    `${Math.round(w.ranzinza)}%`,
    126,
    14,
    6,
    frac > 0.75 ? "#ff6b5e" : "#f3ead6",
    FONT,
    "right",
  );
  ctx.fillStyle = "rgba(0,0,0,.5)";
  ctx.fillRect(10, 21, 116, 7);
  ctx.fillStyle = frac > 0.75 ? "#e0352a" : frac > 0.45 ? "#f2c14e" : "#7ee07e";
  ctx.fillRect(11, 22, 114 * frac, 5);
  if (frac > 0.75 && Math.floor(w.time * 4) % 2 === 0) {
    ctx.strokeStyle = "#e0352a";
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, 6.5, 123, 25);
  }
  drawRadar(ctx, w, FONT);

  // round e pontos
  outlinedText(
    ctx,
    `ROUND ${Math.max(1, w.round)}`,
    RW - 8,
    12,
    7,
    "#f3ead6",
    FONT,
    "right",
  );
  outlinedText(
    ctx,
    String(Math.floor(w.score)).padStart(5, "0"),
    RW - 8,
    24,
    8,
    "#f2c14e",
    FONT,
    "right",
  );
  outlinedText(
    ctx,
    `HI ${String(a.best).padStart(5, "0")}`,
    RW - 70,
    24,
    6,
    "#a9bcae",
    FONT,
    "right",
  );

  // killfeed
  w.kills.forEach((k, i) => {
    const y = 38 + i * 11;
    const text = `Vitu ▸ ${k.text}${k.hs ? " ✚" : ""}`;
    ctx.font = `5px ${FONT}`;
    const tw = ctx.measureText(text).width + 8;
    ctx.fillStyle = "rgba(0,0,0,.55)";
    ctx.fillRect(RW - 8 - tw, y - 5, tw, 10);
    outlinedText(
      ctx,
      text,
      RW - 12,
      y,
      5,
      k.hs ? "#ffe066" : "#fff",
      FONT,
      "right",
    );
  });

  // janelinha do Discord
  const talking =
    w.lines.length > 0 && w.lines[0].who === "Vitu" && w.lines[0].life < 2;
  const bx = 6;
  const by = RH - 46;
  ctx.fillStyle = "rgba(32,34,40,.85)";
  ctx.fillRect(bx, by, 52, 40);
  drawVituFace(ctx, bx + 26, by + 16, 11, a.heads.vitu);
  ctx.strokeStyle = talking ? "#3ba55d" : "rgba(0,0,0,0)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx + 26, by + 16, 13, 0, Math.PI * 2);
  ctx.stroke();
  outlinedText(ctx, "Vitu", bx + 26, by + 34, 5, "#fff", FONT);
  w.lines.slice(0, 3).forEach((l, i) => {
    const y = RH - 12 - i * 11;
    ctx.globalAlpha =
      Math.max(0, Math.min(1, 6 - l.life)) * (i === 0 ? 1 : 0.75);
    ctx.font = `5px ${FONT}`;
    const text = `${l.who}: ${l.text}`;
    const tw = ctx.measureText(text).width + 8;
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.fillRect(62, y - 5, tw, 10);
    outlinedText(ctx, text, 66, y, 5, l.color, FONT, "left");
    ctx.globalAlpha = 1;
  });

  // munição
  const ammoY = RH - 14;
  const status =
    w.smoke > 0
      ? "FUMANDO..."
      : w.reload > 0
        ? "RECARREGANDO"
        : w.bolt > 0
          ? "..."
          : w.backPain > 0
            ? "AI AS COSTAS"
            : "";
  outlinedText(
    ctx,
    `${w.ammo} / ${MAG}`,
    RW - 8,
    ammoY,
    10,
    w.ammo <= 2 ? "#ff6b5e" : "#f3ead6",
    FONT,
    "right",
  );
  if (status)
    outlinedText(ctx, status, RW - 8, ammoY - 14, 5, "#f2c14e", FONT, "right");
  if (w.crouchT > 0.5) {
    const k = Math.min(1, w.crouchHold / 4);
    ctx.fillStyle = "rgba(0,0,0,.5)";
    ctx.fillRect(RW - 60, ammoY - 30, 52, 5);
    ctx.fillStyle = k > 0.7 ? "#e0352a" : "#f2c14e";
    ctx.fillRect(RW - 60, ammoY - 30, 52 * k, 5);
    outlinedText(
      ctx,
      "COLUNA",
      RW - 62,
      ammoY - 28,
      5,
      "#f3ead6",
      FONT,
      "right",
    );
  }
  if (w.firm > 0)
    outlinedText(ctx, "MÃO FIRME", RW / 2, RH - 10, 6, "#7ee07e", FONT);
  if (w.brisa > 0)
    outlinedText(ctx, "BRISA", RW / 2, RH - 20, 7, "#7ee07e", FONT);
  if (w.smoke <= 0)
    outlinedText(
      ctx,
      w.smokeCool > 0
        ? `CIGARRO EM ${Math.ceil(w.smokeCool)}s`
        : a.touch
          ? "🚬 FUMAR UM"
          : "F: FUMAR UM",
      RW - 8,
      ammoY - 40,
      5,
      w.smokeCool > 0 ? "#8a8a8a" : "#c9c3b5",
      FONT,
      "right",
    );

  // popups e faixa do round
  for (const p of w.popups) {
    ctx.globalAlpha = Math.min(1, (1 - p.life / p.max) * 2);
    outlinedText(ctx, p.text, p.x, p.y, p.size, p.color, FONT);
  }
  ctx.globalAlpha = 1;
  if (w.banner) {
    const t = w.banner.t;
    ctx.globalAlpha = Math.max(0, Math.min(1, t * 4, (2.8 - t) * 3));
    outlinedText(ctx, w.banner.title, RW / 2, 66, 14, "#ffe066", FONT);
    outlinedText(ctx, w.banner.sub, RW / 2, 84, 6, "#ffffff", FONT);
    ctx.globalAlpha = 1;
  }

  // conquistas
  w.toasts.slice(0, 2).forEach((t, i) => {
    const slide = Math.min(1, t.life * 5, (3 - t.life) * 5);
    const y = 100 + i * 18;
    const text = `${t.icon} ${t.title}`;
    ctx.font = `6px ${FONT}`;
    const tw = ctx.measureText(text).width + 14;
    const x = RW - 6 - tw * slide;
    ctx.globalAlpha = slide;
    ctx.fillStyle = "rgba(10,20,14,.9)";
    ctx.fillRect(x, y - 7, tw, 14);
    ctx.strokeStyle = "#f2c14e";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y - 6.5, tw - 1, 13);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 7, y + 1);
    ctx.globalAlpha = 1;
  });
}
