// Lógica do Picanha e Cervejinha
import {
  GAP_BEER,
  GAP_DODGE,
  GAP_DRIFT,
  GAP_FLEE,
  GRAVITY,
  GROUND,
  H,
  JUMP_V,
  L_TIME,
  MAX_SPEED,
  PLAYER_X,
  STAGE_LEN,
  START_SPEED,
  W,
  isPickup,
  newPromessa,
  pick,
  rand,
  type DeathBy,
  type Kind,
  type Obstacle,
  type Phase,
  type Player,
  type World,
} from "./config";
import type { Sfx } from "../shared/sfx";
import type { StatEvent } from "./achievements";
import {
  BEER_TEXTS,
  BOLETO_TEXTS,
  FASCISMO_TEXTS,
  FLEE_TEXTS,
  HIPOTETICO_TEXTS,
  IMPOSTO_TEXTS,
  L_TEXTS,
  MILESTONE_TEXTS,
  PROMESSA_LABELS,
  REBATE_TEXTS,
  REVEALS,
  STAGE_NAMES,
} from "./texts";

export interface Hooks {
  sfx: Sfx;
  die(by: DeathBy): void;
  unlock(id: string): void;
  event(e: StatEvent): void;
}

/** onde a promessa fica na tela quando a distância é 0 e quando é 1 */
export const PROM_MIN_X = PLAYER_X + 100;
export const PROM_MAX_X = W - 90;
/** altura em que a promessa flutua */
export const PROM_Y = GROUND - 138;
/** onde a picanha para pra falar na tela de fim de jogo */
export const TALK_X = PLAYER_X + 230;

export function playerBox(p: Player) {
  if (p.duck && p.ground) return { x: PLAYER_X + 6, y: GROUND - 54, w: 58, h: 54 };
  return { x: PLAYER_X + 14, y: p.y - 92, w: 34, h: 88 };
}

function make(kind: Kind, x: number, y: number, w: number, h: number, extra: Partial<Obstacle> = {}): Obstacle {
  return {
    kind,
    x,
    y,
    w,
    h,
    baseY: y,
    seed: Math.random() * 100,
    extraVx: 0,
    text: "",
    gone: false,
    passed: false,
    knocked: false,
    kvx: 0,
    kvy: 0,
    rot: 0,
    ...extra,
  };
}

function burst(w: World, x: number, y: number, color: string, n: number, power = 1, star = false) {
  for (let i = 0; i < n; i++) {
    w.particles.push({
      star,
      x,
      y,
      vx: rand(-260, 260) * power,
      vy: rand(-380, 60) * power,
      life: 0,
      max: rand(0.4, 0.9),
      color: Math.random() < 0.75 ? color : "#ffffff",
      size: star ? rand(4, 7) : rand(2, 5),
    });
  }
}

function popup(w: World, text: string, x: number, y: number, color = "#ffe066", size = 11, max = 1.4, rise = 30) {
  w.popups.push({ text, x, y, life: 0, max, color, size, rise });
}

/** devolve a largura extra ocupada (pra espaçar o próximo spawn) */
function spawn(w: World): number {
  const s = w.score;
  const x = W + 30;

  // Faz o L (precisa pular pra pegar)
  if (s > 150 && w.inv <= 0 && Math.random() < 0.06) {
    w.obstacles.push(make("fazol", x, GROUND - 132, 40, 40));
    return 0;
  }

  // fascismo hipotético (no ato aparece muito mais, claro)
  if (s > 100 && Math.random() < (w.stage === 3 ? 0.24 : 0.08)) {
    w.obstacles.push(make("fantasma", x, GROUND - 114, 44, 52, { extraVx: -90 }));
    return 30;
  }

  const r = Math.random();

  // cervejinhas: fileira no chão ou arco no ar
  if (r < 0.22) {
    const air = s > 60 && Math.random() < 0.5;
    for (let i = 0; i < 3; i++) {
      const cy = air ? GROUND - (i === 1 ? 138 : 116) : GROUND - 34;
      w.obstacles.push(make("cerveja", x + i * 42, cy - 15, 20, 30));
    }
    return 84;
  }

  if (s > 200 && r < 0.42) {
    const low = Math.random() < 0.6;
    const bottom = low ? GROUND - rand(62, 70) : GROUND - 120;
    if (s > 350 && Math.random() < 0.3) {
      w.obstacles.push(make("pacote", x, bottom - 30, 36, 30, { extraVx: 40 }));
    } else {
      w.obstacles.push(make("leao", x, bottom - 44, 48, 44, { extraVx: 70 }));
    }
    return 0;
  }

  if (s > 250 && r < 0.52) {
    w.obstacles.push(make("imposto", x, GROUND - 82, 70, 82, { text: pick(IMPOSTO_TEXTS) }));
    return 0;
  }

  let count = 1;
  if (s > 150 && Math.random() < 0.3) count = 2;
  if (s > 500 && Math.random() < 0.12) count = 3;
  const giant = count === 1 && s > 100 && Math.random() < 0.2;
  let cx = x;
  for (let i = 0; i < count; i++) {
    const bw = giant ? 62 : rand(36, 44);
    const bh = giant ? 86 : rand(46, 66);
    w.obstacles.push(make("boleto", cx, GROUND - bh, bw, bh, { text: giant ? "BOLETÃO" : pick(BOLETO_TEXTS) }));
    cx += bw + 6;
  }
  return cx - x;
}

export function jump(w: World, sfx: Sfx) {
  const p = w.player;
  w.holdJump = true;
  if (p.ground) {
    p.vy = -JUMP_V;
    p.ground = false;
    p.duck = false;
    sfx.jump();
  }
}

export function releaseJump(w: World) {
  w.holdJump = false;
  if (w.player.vy < -380) w.player.vy = -380;
}

function updatePromessa(w: World, dt: number, h: Hooks) {
  const pr = w.promessa;
  pr.t += dt;

  if (pr.state === "chase") {
    pr.gap = Math.min(1, pr.gap + GAP_DRIFT * dt);
    if (pr.gap < GAP_FLEE && pr.flees > 0) {
      pr.state = "flee";
      pr.t = 0;
      pr.flees--;
      pr.gap = rand(0.7, 0.9);
      popup(w, pick(FLEE_TEXTS), pr.x, PROM_Y - 44, "#ffffff", 10);
      h.sfx.whoosh();
    } else if (pr.gap <= 0.02) {
      pr.state = "reveal";
      pr.t = 0;
      pr.gap = 0;
      pr.reveal = w.alcancadas % REVEALS.length;
      w.ultimaRevelacao = pr.reveal;
      w.alcancadas++;
      w.score += 100;
      w.shake = 5;
      popup(w, REVEALS[pr.reveal].line, W / 2, 104, "#ffe066", 12, 2.6, 6);
      popup(w, "+100", pr.x, PROM_Y - 40, "#ffffff", 10);
      h.unlock("acem-premium");
      if (w.alcancadas >= 3) h.unlock("em-estudo");
    }
  } else if (pr.state === "flee") {
    if (pr.t > 0.7) {
      pr.state = "chase";
      pr.t = 0;
    }
  } else if (pr.state === "reveal") {
    // treme, faz "puf", vira outra coisa, trombone triste
    if (pr.t - dt < 0.45 && pr.t >= 0.45) {
      burst(w, pr.x, PROM_Y, "#f6e6bd", 22, 0.8);
      h.sfx.sad();
    }
    if (pr.t > 2.6) {
      pr.state = "leave";
      pr.t = 0;
    }
  } else if (pr.state === "leave" && pr.t > 0.9) {
    const label = PROMESSA_LABELS[w.alcancadas % PROMESSA_LABELS.length];
    w.promessa = newPromessa(w.alcancadas, label);
    popup(w, `NOVA PROMESSA: ${label}`, W / 2, 112, "#ffffff", 10, 2.2, 8);
    h.sfx.stage();
    return;
  }

  const target = PROM_MIN_X + Math.max(0, pr.gap) * (PROM_MAX_X - PROM_MIN_X);
  if (pr.state === "leave") {
    pr.x += 700 * dt;
  } else {
    pr.x += (target - pr.x) * Math.min(1, dt * (pr.state === "flee" ? 7 : 3));
  }
}

export function update(w: World, dt: number, phase: Phase, h: Hooks) {
  w.time += dt;
  const p = w.player;
  const pr = w.promessa;

  if (phase === "menu") {
    w.scroll += 180 * dt;
    p.runT += dt * 0.6;
    pr.x += (PROM_MIN_X + 0.6 * (PROM_MAX_X - PROM_MIN_X) - pr.x) * Math.min(1, dt * 2);
    return;
  }

  if (phase === "over") {
    w.deadT += dt;
    if (!p.ground) {
      p.vy += GRAVITY * dt;
      p.y += p.vy * dt;
      if (p.y >= GROUND) {
        p.y = GROUND;
        p.ground = true;
      }
    }
    // a picanha volta pra consolar (e prometer de novo)
    if (pr.state !== "chase") {
      pr.state = "chase";
      pr.reveal = -1;
    }
    if (w.deadT > 0.5) pr.x += (TALK_X - pr.x) * Math.min(1, dt * 3);
    for (const o of w.obstacles) if (o.knocked) knockedStep(o, w, dt);
  } else {
    w.runTime += dt;
    w.speed = Math.min(MAX_SPEED, START_SPEED + w.score * 0.5);
    w.score += (dt * w.speed) / 40;
    w.scroll += w.speed * dt;
    p.runT += dt * (w.speed / START_SPEED) * 0.9;
    w.inv = Math.max(0, w.inv - dt);

    const m = Math.floor(w.score / 100);
    if (m > w.lastMilestone) {
      w.lastMilestone = m;
      w.scoreBlink = 1;
      h.sfx.point();
      if (m % 3 === 0 && pr.state === "chase") popup(w, pick(MILESTONE_TEXTS), W / 2, 112, "#ffe066", 12, 1.8);
    }
    if (w.score >= 1000) h.unlock("mil");

    // fases
    const absStage = Math.floor(w.score / STAGE_LEN);
    if (absStage > w.maxStage) {
      w.maxStage = absStage;
      w.prevStage = w.stage;
      w.stage = absStage % STAGE_NAMES.length;
      w.stageT = 0;
      popup(w, `FASE ${absStage + 1} · ${STAGE_NAMES[w.stage]}`, W / 2, 170, "#ffe066", 14, 2.4);
      h.sfx.stage();
      if (absStage >= 2) h.unlock("brasilia");
      if (absStage >= 3) h.unlock("ato");
    }

    // jogador
    p.duck = w.holdDuck && p.ground;
    if (!p.ground) {
      p.vy += GRAVITY * (w.holdDuck ? 2.2 : 1) * dt;
      p.y += p.vy * dt;
      if (p.y >= GROUND) {
        p.y = GROUND;
        p.vy = 0;
        p.ground = true;
      }
    }

    updatePromessa(w, dt, h);

    // rastro de estrelinhas no "Faz o L"
    if (w.inv > 0 && Math.random() < dt * 18) {
      w.particles.push({
        star: true,
        x: PLAYER_X + rand(0, 30),
        y: p.y - rand(30, 80),
        vx: -w.speed * rand(0.3, 0.6),
        vy: rand(-220, -80),
        life: 0,
        max: rand(0.4, 0.7),
        color: Math.random() < 0.7 ? "#e0352a" : "#ffffff",
        size: rand(4, 6),
      });
    }

    w.nextSpawn -= w.speed * dt;
    if (w.nextSpawn <= 0) {
      const extra = spawn(w);
      const minGap = 280 + w.speed * 0.45;
      w.nextSpawn = rand(minGap, minGap * 1.9) + extra;
    }

    const box = playerBox(p);
    const overlaps = (o: Obstacle, inset: number) =>
      box.x < o.x + o.w - inset && box.x + box.w > o.x + inset && box.y < o.y + o.h - inset && box.y + box.h > o.y + inset;
    const closer = (amount: number) => {
      if (w.promessa.state === "chase") w.promessa.gap = Math.max(-0.05, w.promessa.gap - amount);
    };

    for (const o of w.obstacles) {
      if (o.knocked) {
        knockedStep(o, w, dt);
        continue;
      }
      o.x -= (w.speed + o.extraVx) * dt;
      if (o.kind === "leao" || o.kind === "pacote") o.y = o.baseY + Math.sin(w.time * 6 + o.seed) * 4;
      if (o.kind === "fazol") o.y = o.baseY + Math.sin(w.time * 4 + o.seed) * 6;
      if (o.kind === "fantasma") o.y = o.baseY + Math.sin(w.time * 3 + o.seed) * 8;

      if (isPickup(o.kind)) {
        if (!overlaps(o, -4)) continue;
        o.gone = true;
        if (o.kind === "cerveja") {
          w.cervejas++;
          closer(GAP_BEER);
          burst(w, o.x + o.w / 2, o.y + o.h / 2, "#ffd54a", 8, 0.5);
          if (w.cervejas % 4 === 1) popup(w, pick(BEER_TEXTS), o.x + o.w / 2, o.y - 24, "#ffd54a", 9, 1);
          h.sfx.gulp();
          h.event("cerveja");
        } else if (o.kind === "fantasma") {
          // vitória heroica contra algo que não estava lá
          w.fascismos++;
          w.score += 50;
          w.shake = 4;
          burst(w, o.x + o.w / 2, o.y + o.h / 2, "#e0352a", 16, 0.8, true);
          popup(w, pick(FASCISMO_TEXTS), W / 2, 112, "#ff6b5e", 13, 1.6);
          popup(w, pick(HIPOTETICO_TEXTS), o.x + o.w / 2, o.y - 6, "#d7dbe8", 8, 1.6, 20);
          h.sfx.whoosh();
          h.sfx.point();
          if (w.fascismos >= 10) h.unlock("antifa-hipotetico");
        } else {
          w.inv = L_TIME;
          popup(w, pick(L_TEXTS), W / 2, 112, "#ff6b5e", 13, 1.8);
          burst(w, o.x + o.w / 2, o.y + o.h / 2, "#e0352a", 20, 0.8);
          h.sfx.powerup();
          h.unlock("faz-o-l");
        }
        continue;
      }

      if (!o.passed && o.x + o.w < PLAYER_X) {
        o.passed = true;
        closer(GAP_DODGE);
        if (o.kind === "boleto") {
          w.boletos++;
          if (w.boletos >= 40) h.unlock("contribuinte");
        }
      }

      if (!o.passed && overlaps(o, 5)) {
        if (w.inv > 0) {
          // "É FAKE NEWS!" e o obstáculo sai voando
          o.knocked = true;
          o.passed = true;
          o.kvx = rand(250, 450);
          o.kvy = -rand(420, 620);
          w.rebatidos++;
          closer(GAP_DODGE);
          popup(w, pick(REBATE_TEXTS), o.x + o.w / 2, o.y - 34, "#ffd54a", 10);
          h.sfx.bonk();
          h.event("rebatido");
          continue;
        }
        h.die(o.kind as DeathBy);
        break;
      }
    }
    w.obstacles = w.obstacles.filter((o) => !o.gone && o.x + o.w > -80 && o.y < H + 80);
  }

  // efeitos
  w.stageT = Math.min(1, w.stageT + dt / 1.2);
  for (const pt of w.particles) {
    pt.life += dt;
    pt.vy += 700 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  w.particles = w.particles.filter((pt) => pt.life < pt.max);
  for (const pp of w.popups) {
    pp.life += dt;
    pp.y -= pp.rise * dt;
  }
  w.popups = w.popups.filter((pp) => pp.life < pp.max);
  for (const t of w.toasts) t.life += dt;
  w.toasts = w.toasts.filter((t) => t.life < 3);
  w.shake = Math.max(0, w.shake - dt * 40);
  w.flash = Math.max(0, w.flash - dt * 1.5);
  w.scoreBlink = Math.max(0, w.scoreBlink - dt * 1.5);
}

function knockedStep(o: Obstacle, w: World, dt: number) {
  o.x += (o.kvx - w.speed * 0.3) * dt;
  o.y += o.kvy * dt;
  o.kvy += GRAVITY * dt;
  o.rot += 12 * dt;
}

export function deathBurst(w: World) {
  burst(w, PLAYER_X + 40, w.player.y - 60, "#e0352a", 18);
}
