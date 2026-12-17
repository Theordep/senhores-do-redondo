// Lógica do jogo (física, spawn, power-up, fases, chefão)
import {
  BOSS_EVERY,
  GRAVITY,
  GROUND,
  INV_TIME,
  JUMP_V,
  MAX_SPEED,
  PLAYER_X,
  STAGE_LEN,
  START_SPEED,
  W,
  isDeadly,
  pick,
  rand,
  type DeathBy,
  type Flavor,
  type Kind,
  type Obstacle,
  type Phase,
  type Player,
  type Vanish,
  type World,
} from "./config";
import { BOSS_W, FLAVOR_SPLAT } from "./draw";
import type { StatEvent } from "./achievements";
import type { Sfx } from "../shared/sfx";
import {
  ABERTO_TEXTS,
  BOSS_DEFEAT,
  BOSS_INTRO,
  MILESTONE_TEXTS,
  PLACA_TEXTS,
  POWERUP_TEXTS,
  STAGE_NAMES,
  TACA_TEXTS,
} from "./texts";

export interface Hooks {
  sfx: Sfx;
  die(by: DeathBy, flavor: Flavor): void;
  unlock(id: string): void;
  event(e: StatEvent): void;
}

export function playerBox(p: Player) {
  if (p.duck && p.ground) return { x: PLAYER_X + 6, y: GROUND - 54, w: 56, h: 54 };
  return { x: PLAYER_X + 14, y: p.y - 92, w: 32, h: 88 };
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
    flavor: "ketchup",
    extraVx: 0,
    fromBoss: false,
    rolling: false,
    text: "",
    vt: 0,
    gone: false,
    passed: false,
    ...extra,
  };
}

function randomFlavor(score: number): Flavor {
  if (score < 300) return "ketchup";
  const r = Math.random();
  if (r < 0.25) return "mostarda";
  if (r < 0.42) return "maionese";
  return "ketchup";
}

function burst(w: World, x: number, y: number, color: string, n: number, power = 1) {
  for (let i = 0; i < n; i++) {
    w.particles.push({
      x,
      y,
      vx: rand(-260, 260) * power,
      vy: rand(-380, 60) * power,
      life: 0,
      max: rand(0.4, 0.9),
      color: Math.random() < 0.75 ? color : "#ffffff",
      size: rand(2, 5) * (power > 1 ? 1.4 : 1),
    });
  }
}

function popup(w: World, text: string, x: number, y: number, color = "#ffe066", size = 11, max = 1.4) {
  w.popups.push({ text, x, y, life: 0, max, color, size });
}

/** devolve a largura extra ocupada (pra espaçar o próximo spawn) */
function spawn(w: World): number {
  const s = w.score;
  const x = W + 30;

  // power-up do garçom (precisa pular pra pegar)
  if (s > 150 && w.inv <= 0 && Math.random() < 0.07) {
    w.obstacles.push(make("garcom", x, GROUND - 132, 40, 40));
    return 0;
  }

  const r = Math.random();

  if (s > 40 && r < 0.15) {
    const floating = Math.random() < 0.5;
    const h = 72;
    w.obstacles.push(make("taca", x, floating ? GROUND - 120 - h : GROUND - h, 48, h));
    return 0;
  }

  if (s > 220 && r < 0.36) {
    const low = Math.random() < 0.6;
    const bottom = low ? GROUND - rand(62, 70) : GROUND - 120;
    if (s > 350 && Math.random() < 0.3) {
      w.obstacles.push(make("conta", x, bottom - 34, 34, 34, { extraVx: 40 }));
    } else {
      w.obstacles.push(make("voador", x, bottom - 30, 50, 30, { extraVx: 70, flavor: randomFlavor(s) }));
    }
    return 0;
  }

  if (s > 200 && r < 0.46) {
    w.obstacles.push(make("garrafa", x, GROUND - 80, 36, 80));
    return 0;
  }

  if (s > 400 && r < 0.53) {
    w.obstacles.push(make("placa", x, GROUND - 76, 66, 76, { text: pick(PLACA_TEXTS) }));
    return 0;
  }

  let count = 1;
  if (s > 150 && Math.random() < 0.3) count = 2;
  if (s > 500 && Math.random() < 0.12) count = 3;
  const giant = count === 1 && s > 100 && Math.random() < 0.2;
  let cx = x;
  for (let i = 0; i < count; i++) {
    const sw = giant ? 68 : rand(36, 48);
    const sh = giant ? 90 : rand(48, 70);
    w.obstacles.push(make("sache", cx, GROUND - sh, sw, sh, { flavor: randomFlavor(s) }));
    cx += sw + 6;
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

function updateBoss(w: World, dt: number, h: Hooks) {
  const b = w.boss;
  if (!b) return;
  b.hitT = Math.max(0, b.hitT - dt);

  if (b.hop < 0 || b.vy !== 0) {
    b.vy += 2200 * dt;
    b.hop += b.vy * dt;
    if (b.hop >= 0) {
      b.hop = 0;
      b.vy = 0;
    }
  }

  const homeX = W - BOSS_W - 70;

  if (b.state === "enter") {
    b.x -= 260 * dt;
    if (b.x <= homeX) {
      b.x = homeX;
      b.state = "fight";
      b.fireT = 0.9;
    }
    return;
  }

  if (b.state === "fight") {
    b.fireT -= dt;
    if (b.fireT <= 0 && b.shotsLeft > 0) {
      b.shotsLeft--;
      b.vy = -520;
      h.sfx.shoot();
      if (Math.random() < 0.35) {
        w.obstacles.push(
          make("voador", b.x - 30, GROUND - 66 - 28, 46, 28, { extraVx: 80, fromBoss: true, flavor: randomFlavor(1000) })
        );
      } else {
        w.obstacles.push(
          make("sache", b.x - 40, GROUND - 44, 34, 44, { extraVx: 130, fromBoss: true, rolling: true, flavor: randomFlavor(1000) })
        );
      }
      b.fireT = Math.max(0.75, 1.3 - b.level * 0.1) + rand(0, 0.35);
    }
    if (b.hp <= 0) {
      b.state = "defeated";
      w.bossWaiterX = -60;
    }
    return;
  }

  // derrotado: o garçom vem correndo e abre o chefão
  w.bossWaiterX += 900 * dt;
  if (!b.burst && w.bossWaiterX >= b.x - 40) {
    b.burst = true;
    burst(w, b.x + BOSS_W / 2, GROUND - 70, FLAVOR_SPLAT.ketchup, 60, 1.8);
    popup(w, pick(BOSS_DEFEAT), W / 2, 120, "#ffe066", 13, 2);
    popup(w, "+150", b.x + BOSS_W / 2, GROUND - 150, "#2fa55a", 14, 1.5);
    w.score += 150;
    w.shake = 10;
    w.bossesBeaten++;
    h.sfx.bigSplat();
    h.event("chefao");
    h.unlock("chefao");
  }
  if (b.burst) {
    b.burstT += dt;
    if (b.burstT > 1.2) {
      w.boss = null;
      w.nextBossAt = (Math.floor(w.score / BOSS_EVERY) + 1) * BOSS_EVERY;
      w.nextSpawn = 450;
    }
  }
}

export function update(w: World, dt: number, phase: Phase, h: Hooks) {
  w.time += dt;
  const p = w.player;

  if (phase === "menu") {
    w.scroll += 180 * dt;
    p.runT += dt * 0.6;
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
    if (w.deadT > 0.5) w.waiterX = Math.max(PLAYER_X + 175, w.waiterX - 320 * dt);
  } else {
    w.runTime += dt;
    w.speed = Math.min(MAX_SPEED, START_SPEED + w.score * 0.55);
    w.score += (dt * w.speed) / 40;
    w.scroll += w.speed * dt;
    p.runT += dt * (w.speed / START_SPEED) * 0.9;
    w.inv = Math.max(0, w.inv - dt);

    // marcos de pontuação
    const m = Math.floor(w.score / 100);
    if (m > w.lastMilestone) {
      w.lastMilestone = m;
      w.scoreBlink = 1;
      h.sfx.point();
      if (m % 3 === 0 && !w.boss) popup(w, pick(MILESTONE_TEXTS), W / 2, 110, "#ffe066", 13, 1.8);
    }
    if (w.score >= 1000) h.unlock("mil");
    if (w.sachesPulados >= 50 && w.abertos === 0) h.unlock("maos-de-alface");

    // fases
    const absStage = Math.floor(w.score / STAGE_LEN);
    if (absStage > w.maxStage) {
      w.maxStage = absStage;
      w.prevStage = w.stage;
      w.stage = absStage % STAGE_NAMES.length;
      w.stageT = 0;
      popup(w, `FASE ${absStage + 1} · ${STAGE_NAMES[w.stage]}`, W / 2, 165, "#ffe066", 14, 2.4);
      h.sfx.stage();
      if (absStage >= 1) h.unlock("estadio");
      if (absStage >= 2) h.unlock("sala-vazia");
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

    // chefão
    if (!w.boss && !w.bossPending && w.score >= w.nextBossAt) w.bossPending = true;
    if (w.bossPending && !w.boss && !w.obstacles.some((o) => isDeadly(o) && o.x + o.w > PLAYER_X - 20)) {
      const level = w.bossesBeaten + 1;
      const hp = Math.min(10, 6 + (level - 1) * 2);
      w.boss = {
        x: W + 40,
        hop: 0,
        vy: 0,
        hp,
        maxHp: hp,
        shotsLeft: hp,
        fireT: 1,
        hitT: 0,
        level,
        state: "enter",
        burst: false,
        burstT: 0,
      };
      w.bossPending = false;
      w.shake = 6;
      popup(w, pick(BOSS_INTRO), W / 2, 120, "#e0352a", 16, 2);
      h.sfx.boss();
    }
    updateBoss(w, dt, h);

    // spawn normal (pausa durante o chefão)
    if (!w.bossPending && !w.boss) {
      w.nextSpawn -= w.speed * dt;
      if (w.nextSpawn <= 0) {
        const extra = spawn(w);
        const minGap = 280 + w.speed * 0.45;
        w.nextSpawn = rand(minGap, minGap * 1.9) + extra;
      }
    }

    // obstáculos
    const box = playerBox(p);
    const overlaps = (o: Obstacle, inset: number) =>
      box.x < o.x + o.w - inset && box.x + box.w > o.x + inset && box.y < o.y + o.h - inset && box.y + box.h > o.y + inset;

    for (const o of w.obstacles) {
      o.x -= (w.speed + o.extraVx) * dt;
      if (o.kind === "voador" || o.kind === "conta") o.y = o.baseY + Math.sin(w.time * 6 + o.seed) * 4;
      if (o.kind === "garcom") o.y = o.baseY + Math.sin(w.time * 4 + o.seed) * 6;

      if (o.kind === "taca") {
        const dist = o.x - (PLAYER_X + 50);
        if (!o.vanish && dist < 140 + w.speed * 0.12) {
          o.vanish = pick<Vanish>(["poof", "fuga", "pisca"]);
          o.vt = 0;
          h.sfx.poof();
          popup(w, pick(TACA_TEXTS), o.x + o.w / 2, o.y - 22, "#f2c14e");
          if (!p.ground) h.unlock("quase-mundial");
          if (o.vanish !== "fuga") burst(w, o.x + o.w / 2, o.y + o.h / 2, "#ffe27a", 16, 0.7);
        }
        if (o.vanish) {
          o.vt += dt * (o.vanish === "pisca" ? 2.2 : 3);
          if (o.vanish === "fuga") {
            o.x += w.speed * dt * 2.4;
            o.y -= 260 * dt;
          }
          if (o.vt >= 1) {
            o.gone = true;
            w.tacas++;
            h.event("taca");
          }
        }
        continue; // imaginária: não dá pra encostar
      }

      if (o.kind === "garcom") {
        if (overlaps(o, 0)) {
          o.gone = true;
          w.inv = INV_TIME;
          w.garcons++;
          popup(w, pick(POWERUP_TEXTS), W / 2, 110, "#f2c14e", 13, 1.8);
          burst(w, o.x + o.w / 2, o.y + o.h / 2, "#ffe27a", 20, 0.8);
          h.sfx.powerup();
          h.event("garcom");
          h.unlock("chama-o-garcom");
        }
        continue;
      }

      if (!o.passed && o.x + o.w < PLAYER_X) {
        o.passed = true;
        if (o.kind === "sache" || o.kind === "voador") w.sachesPulados++;
        if (o.fromBoss && w.boss) {
          w.boss.hp--;
          w.boss.hitT = 0.25;
        }
      }

      if (!o.passed && overlaps(o, 5)) {
        if (w.inv > 0) {
          // o garçom abre pra você
          o.gone = true;
          w.abertos++;
          burst(w, o.x + o.w / 2, o.y + o.h / 2, o.kind === "placa" ? "#c8934f" : o.kind === "conta" ? "#fbf7ea" : FLAVOR_SPLAT[o.flavor], 22);
          popup(w, pick(ABERTO_TEXTS), o.x + o.w / 2, o.y - 40, "#ffffff", 10);
          h.sfx.splat();
          h.event("aberto");
          if (o.fromBoss && w.boss) {
            w.boss.hp--;
            w.boss.hitT = 0.25;
          }
          continue;
        }
        const by: DeathBy = o.fromBoss ? "chefao" : (o.kind as DeathBy);
        h.die(by, o.flavor);
        break;
      }
    }
    w.obstacles = w.obstacles.filter((o) => !o.gone && o.x + o.w > -80);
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
    pp.y -= 30 * dt;
  }
  w.popups = w.popups.filter((pp) => pp.life < pp.max);
  for (const t of w.toasts) t.life += dt;
  w.toasts = w.toasts.filter((t) => t.life < 3);
  w.shake = Math.max(0, w.shake - dt * 40);
  w.flash = Math.max(0, w.flash - dt * 1.5);
  w.scoreBlink = Math.max(0, w.scoreBlink - dt * 1.5);
}

export function deathBurst(w: World) {
  burst(w, PLAYER_X + 40, w.player.y - 60, "#e0352a", 18);
}
