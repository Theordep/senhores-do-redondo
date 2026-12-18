// Lógica do AWP do Vovô
import {
  BACK_LIMIT,
  BOLT_TIME,
  FOV,
  MAG,
  MAP,
  MAP_H,
  MAP_W,
  MAX_RANZINZA,
  MOVE_SPEED,
  PLAYER_R,
  RELOAD_TIME,
  RH,
  RW,
  TURN_SPEED,
  angDiff,
  isWall,
  pick,
  rand,
  solidAt,
  type Enemy,
  type EnemyKind,
  type Phase,
  type World,
} from "./config";
import { camera, lineOfSight, project, sway, wallAtColumn } from "./camera";
import type { Sfx } from "../shared/sfx";
import {
  BACK_LINES,
  BLIND_LINE,
  BOSS_SUB,
  BRISA_LINES,
  SMOKE_DONE,
  SMOKE_LINES,
  CALL_LINES,
  KILL_COMPLAINTS,
  MINA_GRUMBLE,
  MISS_COMPLAINTS,
  NAMES,
  POINTS,
  RAUL_SORRY,
  SAY,
  WAVE_SUBS,
} from "./texts";

export interface Hooks {
  sfx: Sfx;
  over(): void;
  unlock(id: string): void;
  /** Pedro derrubado (conta pra conquista somada) */
  pedro(): void;
  /** o grito do chefão */
  sarsicha(): void;
}

const VITU = "Vitu";

function line(w: World, who: string, text: string, color = "#f3ead6") {
  w.lines.unshift({ who, text, color, life: 0 });
  w.lines.length = Math.min(w.lines.length, 4);
}

function popup(w: World, text: string, color = "#ffe066", size = 9, y = RH / 2 - 30) {
  w.popups.push({ text, x: RW / 2, y, life: 0, max: 1.3, color, size });
}

function grumpy(w: World, n: number) {
  w.ranzinza = Math.max(0, Math.min(MAX_RANZINZA, w.ranzinza + n));
}

/** algo irritou o Vitu: sobe o ranzinza e a tela sente (borda vermelha, tremida, resmungo) */
function hurt(w: World, n: number, h: Hooks) {
  grumpy(w, n);
  w.hurt = Math.min(1, w.hurt + n / 14);
  w.shake = Math.max(w.shake, Math.min(9, 2 + n * 0.45));
  if (w.hurtSound <= 0) {
    h.sfx.grumble();
    w.hurtSound = 0.45;
  }
}

function say(e: Enemy, text: string, t = 1.8) {
  e.say = text;
  e.sayT = t;
}

// ---------------------------------------------------------------------------
// Caminho até o jogador (busca em largura no mapa)
// ---------------------------------------------------------------------------
function computeFlow(w: World) {
  const f = w.flow;
  f.fill(-1);
  const sx = Math.floor(w.x);
  const sy = Math.floor(w.y);
  const q: number[] = [sy * MAP_W + sx];
  f[q[0]] = 0;
  for (let i = 0; i < q.length; i++) {
    const idx = q[i];
    const x = idx % MAP_W;
    const y = (idx / MAP_W) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H || isWall(MAP[ny][nx])) continue;
      const n = ny * MAP_W + nx;
      if (f[n] !== -1) continue;
      f[n] = f[idx] + 1;
      q.push(n);
    }
  }
}

/** anda um passo pelo mapa de distâncias (away = fugir) */
function stepFlow(w: World, e: Enemy, speed: number, dt: number, away = false) {
  const x = Math.floor(e.x);
  const y = Math.floor(e.y);
  const here = w.flow[y * MAP_W + x];
  let best: [number, number] | null = null;
  let bestV = here;
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
    const v = w.flow[ny * MAP_W + nx];
    if (v < 0) continue;
    if (away ? v > bestV : v < bestV) {
      bestV = v;
      best = [nx, ny];
    }
  }
  let tx: number;
  let ty: number;
  if (best) {
    tx = best[0] + 0.5 + e.side * 0.25;
    ty = best[1] + 0.5 + e.side * 0.25;
  } else if (!away) {
    tx = w.x;
    ty = w.y;
  } else return;
  const dx = tx - e.x;
  const dy = ty - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const nx = e.x + (dx / d) * speed * dt;
  const ny = e.y + (dy / d) * speed * dt;
  if (!solidAt(nx, e.y)) e.x = nx;
  if (!solidAt(e.x, ny)) e.y = ny;
}

// ---------------------------------------------------------------------------
// Rounds
// ---------------------------------------------------------------------------
function newEnemy(kind: EnemyKind, x: number, y: number): Enemy {
  const hp = kind === "sarsicha" ? 6 : 1;
  return {
    kind,
    x,
    y,
    hp,
    maxHp: hp,
    t: 0,
    cool: rand(1.5, 3),
    windup: 0,
    hop: 0,
    hopV: 0,
    seed: Math.random() * 100,
    say: "",
    sayT: 0,
    dead: false,
    deadT: 0,
    side: rand(-1, 1),
    hide: 0,
    flash: 0,
  };
}

function spawnCells(w: World, minDist: number, hidden = false) {
  const cells: [number, number][] = [];
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      const v = w.flow[y * MAP_W + x];
      if (v < minDist) continue;
      if (hidden && lineOfSight(x + 0.5, y + 0.5, w.x, w.y)) continue;
      cells.push([x, y]);
    }
  return cells;
}

/** entra um inimigo da fila, num canto onde o Vitu não está vendo */
function spawnOne(w: World, kind: EnemyKind) {
  let cells = spawnCells(w, 7, true);
  if (!cells.length) cells = spawnCells(w, 5, true);
  if (!cells.length) cells = spawnCells(w, 4);
  if (!cells.length) return;
  const [cx, cy] = pick(cells);
  const e = newEnemy(kind, cx + 0.5, cy + 0.5);
  if (kind === "sarsicha") e.hp = e.maxHp = 6 + Math.floor(w.round / 5) * 2;
  w.enemies.push(e);
}

function startRound(w: World, h: Hooks) {
  w.round++;
  const n = w.round;
  computeFlow(w);
  const near = spawnCells(w, 2).filter(([x, y]) => w.flow[y * MAP_W + x] <= 4);
  const kinds: EnemyKind[] = [];
  const boss = n % 5 === 0;
  if (boss) {
    kinds.push("sarsicha");
    for (let i = 0; i < 2 + n / 5; i++) kinds.push("drop");
    for (let i = 0; i < n / 5; i++) kinds.push("pedro");
  } else {
    for (let i = 0; i < Math.min(6, 3 + Math.floor(n / 2)); i++) kinds.push("drop");
    for (let i = 0; i < Math.min(5, 1 + Math.floor(n / 2)); i++) kinds.push("pedro");
    if (n >= 2) kinds.push("call");
    if (n >= 6) kinds.push("call");
    kinds.push("raul");
    if (n >= 4) kinds.push("raul");
    if (n >= 8) kinds.push("raul");
  }
  // embaralha, mas o chefão entra primeiro
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  if (boss) kinds.sort((a, b) => (a === "sarsicha" ? -1 : b === "sarsicha" ? 1 : 0));
  w.spawnQueue = kinds;
  w.spawnT = 0.3;
  if (n >= 2 && Math.random() < 0.6 && near.length) {
    const [cx, cy] = pick(near);
    w.enemies.push(newEnemy("mina", cx + 0.5, cy + 0.5));
  }
  w.banner = {
    title: boss ? `ROUND ${n} · CHEFÃO` : `ROUND ${n}`,
    sub: boss ? BOSS_SUB : WAVE_SUBS[(n - 1) % WAVE_SUBS.length],
    t: 0,
  };
  if (boss) h.sfx.boss();
  else h.sfx.stage();
  if (n >= 10) h.unlock("round-10");
}

const hostile = (e: Enemy) => !e.dead && e.kind !== "mina";

// ---------------------------------------------------------------------------
// Tiro
// ---------------------------------------------------------------------------
export function toggleScope(w: World, h: Hooks) {
  if (w.reload > 0 || w.smoke > 0) return;
  w.scoped = !w.scoped;
  w.rescope = false;
  h.sfx.zoom();
}

export function startReload(w: World, h: Hooks) {
  if (w.reload > 0 || w.ammo >= MAG) return;
  w.reload = RELOAD_TIME;
  w.scoped = false;
  w.rescope = false;
  h.sfx.reload();
}

function shoot(w: World, h: Hooks) {
  const wasScoped = w.scoped;
  const cam = camera(w);
  const sw = sway(w);
  const px = wasScoped ? RW / 2 + sw.x : RW / 2 + rand(-60, 60);
  const py = wasScoped ? RH / 2 + sw.y : RH / 2 + rand(-40, 40);
  w.ammo--;
  w.bolt = BOLT_TIME;
  w.recoil = 1;
  w.shake = 3;
  w.tally.tiros++;
  h.sfx.awp();
  if (w.ammo > 0) h.sfx.bolt();
  // depois do tiro sai da luneta e volta quando o ferrolho termina (igual no CS)
  w.scoped = false;
  w.rescope = wasScoped;

  const col = Math.max(0, Math.min(RW - 1, Math.round(px)));
  const wall = wallAtColumn(w, cam, col);
  const hits = w.enemies
    .filter((e) => !e.dead)
    .map((e) => ({ e, r: project(w, cam, e) }))
    .filter((o) => o.r && o.r.depth < wall)
    .sort((a, b) => a.r!.depth - b.r!.depth);
  for (const { e, r } of hits) {
    const rr = r!;
    const inset = (rr.r - rr.l) * 0.18;
    if (px < rr.l + inset || px > rr.r - inset || py < rr.t || py > rr.b) continue;
    const hs = py < rr.t + (rr.b - rr.t) * (e.kind === "sarsicha" ? 0.4 : 0.27);
    hitEnemy(w, e, hs, !wasScoped, h);
    return;
  }
  if (Math.random() < 0.35) line(w, VITU, pick(MISS_COMPLAINTS));
  grumpy(w, 2);
  if (w.ammo <= 0) startReload(w, h);
}

function hitEnemy(w: World, e: Enemy, hs: boolean, noscope: boolean, h: Hooks) {
  w.tally.acertos++;
  w.hitMark = 0.25;
  if (e.kind === "mina") {
    e.dead = true;
    w.tally.tks++;
    w.score += POINTS.mina;
    grumpy(w, 20);
    popup(w, "TK NA MELHOR DO TIME  -300", "#ff6b5e", 9);
    line(w, NAMES.mina, "VÔ?! SÉRIO?", "#5fd3c9");
    line(w, VITU, "ela entrou na frente");
    h.sfx.splat();
    return;
  }
  if (e.kind === "sarsicha") {
    e.hp -= hs ? 2 : 1;
    e.flash = 0.15;
    h.sfx.bark();
    if (e.hp > 0) {
      popup(w, hs ? "AU!! (na cabeça)" : "AU!", "#ffd54a", 10);
      say(e, "AUUU!", 0.8);
      w.score += 50;
      if (w.ammo <= 0) startReload(w, h);
      return;
    }
  }
  kill(w, e, hs, noscope, h);
  if (w.ammo <= 0) startReload(w, h);
}

function kill(w: World, e: Enemy, hs: boolean, noscope: boolean, h: Hooks) {
  e.dead = true;
  e.deadT = 0;
  const t = w.tally;
  t.kills++;
  let pts = POINTS[e.kind];
  const tags: string[] = [];
  if (hs) {
    t.headshots++;
    pts += 50;
    tags.push("HEADSHOT");
    h.unlock("headshot");
  }
  if (noscope) {
    t.noscopes++;
    pts += 150;
    tags.push("NO SCOPE");
    h.unlock("noscope");
  }
  if (e.kind === "raul" && e.windup > 0) {
    pts += 100;
    tags.push("FLASH CANCELADA");
    h.unlock("flash-cancelada");
  }
  if (e.kind === "pedro") {
    t.pedros++;
    h.pedro();
  }
  if (e.kind === "raul") t.rauls++;
  w.score += pts;
  grumpy(w, -4);
  w.kills.unshift({ text: NAMES[e.kind], hs, life: 0 });
  w.kills.length = Math.min(w.kills.length, 4);
  popup(w, `+${pts}${tags.length ? "  " + tags.join(" · ") : ""}`, "#ffe066", 9);
  if (e.kind === "sarsicha") {
    t.sarsicha = true;
    w.shake = 10;
    popup(w, "SARSICHA ABATIDO! O SOUNDBOARD CALOU", "#7ee07e", 11, RH / 2 - 50);
    h.sfx.powerup();
    h.unlock("sarsicha");
  } else if (Math.random() < 0.7) {
    line(w, VITU, pick(KILL_COMPLAINTS));
  }
}

// ---------------------------------------------------------------------------
// Atualização
// ---------------------------------------------------------------------------
export function update(w: World, dt: number, phase: Phase, h: Hooks) {
  w.time += dt;
  for (const p of w.popups) {
    p.life += dt;
    p.y -= 14 * dt;
  }
  w.popups = w.popups.filter((p) => p.life < p.max);
  for (const t of w.toasts) t.life += dt;
  w.toasts = w.toasts.filter((t) => t.life < 3);

  if (phase === "menu") {
    w.a += dt * 0.15;
    return;
  }
  if (phase === "paused") return;
  if (phase === "over") {
    w.deadT += dt;
    w.blind = Math.max(0, w.blind - dt);
    return;
  }

  const inp = w.input;
  w.runTime += dt;
  for (const l of w.lines) l.life += dt;
  w.lines = w.lines.filter((l) => l.life < 6);
  for (const k of w.kills) k.life += dt;
  w.kills = w.kills.filter((k) => k.life < 5);
  w.shake = Math.max(0, w.shake - dt * 20);
  w.hitMark = Math.max(0, w.hitMark - dt);
  w.recoil = Math.max(0, w.recoil - dt * 3);
  w.firm = Math.max(0, w.firm - dt);
  w.wrongCall = Math.max(0, w.wrongCall - dt);
  w.hurt = Math.max(0, w.hurt - dt * 1.4);
  w.hurtSound -= dt;
  w.smokeCool = Math.max(0, w.smokeCool - dt);
  if (w.brisa > 0) {
    w.brisa -= dt;
    if (Math.random() < dt * 0.25) line(w, VITU, pick(BRISA_LINES), "#9fe08f");
  }

  // ----- cigarro -----
  if (inp.smoke) {
    inp.smoke = false;
    if (w.smoke <= 0 && w.smokeCool <= 0 && w.reload <= 0) {
      w.smoke = 2.6;
      w.scoped = false;
      w.rescope = false;
      w.tally.cigarros++;
      line(w, VITU, pick(SMOKE_LINES));
    } else if (w.smokeCool > 0 && w.smoke <= 0) {
      popup(w, `ACABOU DE FUMAR (${Math.ceil(w.smokeCool)}s)`, "#c9c3b5", 7, RH / 2 + 40);
    }
  }
  if (w.smoke > 0) {
    w.smoke -= dt;
    if (w.smoke <= 0) {
      w.smokeCool = 14;
      grumpy(w, -20);
      popup(w, "CIGARRINHO  -20 RANZINZA", "#c9c3b5", 9, RH / 2 + 30);
      line(w, VITU, pick(SMOKE_DONE));
    }
  }

  // ----- olhar e andar -----
  w.a += inp.look;
  inp.look = 0;
  w.a += inp.turn * TURN_SPEED * (w.scoped ? 0.3 : 1) * dt;

  // agachar (com prazo de validade)
  w.backPain = Math.max(0, w.backPain - dt);
  const wantCrouch = inp.crouch && w.backPain <= 0;
  w.crouchT += ((wantCrouch ? 1 : 0) - w.crouchT) * Math.min(1, dt * 10);
  if (w.crouchT > 0.5) {
    w.crouchHold += dt;
    if (w.crouchHold > BACK_LIMIT) {
      w.crouchHold = 0;
      w.backPain = 2.4;
      w.tally.costas++;
      hurt(w, 12, h);
      popup(w, pick(BACK_LINES), "#ff6b5e", 11, RH / 2 + 30);
      line(w, VITU, "minhas costas...");
      h.sfx.grumble();
      if (w.tally.costas >= 3) h.unlock("costas");
    }
  } else w.crouchHold = Math.max(0, w.crouchHold - dt * 2);

  const speed = MOVE_SPEED * (w.scoped ? 0.45 : 1) * (w.crouchT > 0.5 ? 0.5 : 1) * (w.backPain > 0 ? 0.5 : 1) * (w.brisa > 0 ? 0.8 : 1);
  const len = Math.hypot(inp.fwd, inp.side);
  if (len > 0) {
    const f = inp.fwd / Math.max(1, len);
    const s = inp.side / Math.max(1, len);
    const dx = (Math.cos(w.a) * f - Math.sin(w.a) * s) * speed * dt;
    const dy = (Math.sin(w.a) * f + Math.cos(w.a) * s) * speed * dt;
    const r = PLAYER_R;
    if (!solidAt(w.x + dx + Math.sign(dx) * r, w.y - r) && !solidAt(w.x + dx + Math.sign(dx) * r, w.y + r)) w.x += dx;
    if (!solidAt(w.x - r, w.y + dy + Math.sign(dy) * r) && !solidAt(w.x + r, w.y + dy + Math.sign(dy) * r)) w.y += dy;
  }

  // ----- arma -----
  if (w.bolt > 0) {
    w.bolt -= dt;
    if (w.bolt <= 0 && w.rescope && w.reload <= 0) {
      w.scoped = true;
      w.rescope = false;
    }
  }
  if (w.reload > 0) {
    w.reload -= dt;
    if (w.reload <= 0) w.ammo = MAG;
  }
  if (inp.fire) {
    inp.fire = false;
    if (w.smoke > 0) popup(w, "TÔ FUMANDO, PERAÍ", "#c9c3b5", 7, RH / 2 + 40);
    else if (w.bolt <= 0 && w.reload <= 0 && w.ammo > 0) shoot(w, h);
  }

  // ----- rounds -----
  if (w.banner) {
    w.banner.t += dt;
    if (w.banner.t > 2.8) w.banner = null;
  }
  const alive = w.enemies.filter(hostile).length;
  if (w.spawnQueue.length) {
    // vão entrando aos poucos, sem deixar a tela vazia
    w.spawnT -= dt;
    const n = w.round;
    const maxAlive = Math.min(7, 3 + Math.floor(n / 2));
    if (alive < maxAlive && (w.spawnT <= 0 || alive < 2)) {
      computeFlow(w);
      spawnOne(w, w.spawnQueue.shift()!);
      w.spawnT = rand(1.3, 2.4) / (1 + n * 0.06);
    }
  } else if (alive === 0) {
    if (w.round > 0 && w.between <= 0) {
      w.between = 2;
      w.score += 300;
      grumpy(w, -10);
      w.banner = { title: `ROUND ${w.round} VENCIDO`, sub: "+300 · o Vitu até sorriu (não sorriu)", t: 0 };
      h.sfx.achievement();
      w.enemies = w.enemies.filter((e) => e.kind !== "mina");
    }
    w.between -= dt;
    if (w.between <= 0 && w.enemies.filter(hostile).length === 0 && !w.spawnQueue.length) {
      startRound(w, h);
      w.between = 0;
    }
  }

  // ----- inimigos -----
  w.flowT -= dt;
  if (w.flowT <= 0) {
    computeFlow(w);
    w.flowT = 0.35;
  }
  for (const e of w.enemies) {
    if (e.dead) {
      e.deadT += dt;
      continue;
    }
    e.t += dt;
    e.cool -= dt;
    e.sayT = Math.max(0, e.sayT - dt);
    e.flash = Math.max(0, e.flash - dt);
    // pulinhos
    if (e.hop > 0 || e.hopV > 0) {
      e.hop += e.hopV * dt;
      e.hopV -= 5 * dt;
      if (e.hop <= 0) {
        e.hop = 0;
        e.hopV = 0;
      }
    }
    const dx = w.x - e.x;
    const dy = w.y - e.y;
    const dist = Math.hypot(dx, dy);
    updateEnemy(w, e, dist, dt, h);
  }
  w.enemies = w.enemies.filter((e) => !e.dead || e.deadT < 1);

  // ----- flashes do Raul -----
  for (const f of w.flashes) {
    f.t += dt;
    if (f.t < f.dur) continue;
    // estourou: quanto mais na frente da cara, pior
    const ang = Math.atan2(f.ty - w.y, f.tx - w.x);
    const diff = Math.abs(angDiff(ang, w.a));
    const seen = lineOfSight(f.tx, f.ty, w.x, w.y);
    const half = (FOV / 2) * 1.15;
    let blind = 0;
    if (seen) {
      if (diff < half) blind = 0.8 + 2.8 * (1 - diff / half);
      else if (diff < Math.PI / 2) blind = 0.5;
      if (Math.hypot(f.tx - w.x, f.ty - w.y) < 1.2) blind = Math.max(blind, 1.6);
    }
    h.sfx.flashbang(blind);
    if (blind > 0) {
      w.blind = Math.max(w.blind, blind);
      if (blind > 1) {
        w.tally.flashesTomadas++;
        hurt(w, blind * 6, h);
        line(w, NAMES.raul, pick(RAUL_SORRY), "#ff8a7a");
        line(w, VITU, BLIND_LINE.toLowerCase());
      }
    } else line(w, VITU, "virei a cara a tempo. aprende, Raul");
  }
  w.flashes = w.flashes.filter((f) => f.t < f.dur);
  if (w.blind > 0) {
    w.blind = Math.max(0, w.blind - dt);
    if (w.blind > 0.5) {
      w.tally.cegoSeg += dt;
      if (w.tally.cegoSeg >= 10) h.unlock("cego");
    }
  }

  // ----- whey e frango -----
  for (const p of w.pickups) {
    if (p.taken) {
      p.respawn -= dt;
      if (p.respawn <= 0) p.taken = false;
      continue;
    }
    if (Math.hypot(p.x - w.x, p.y - w.y) > 0.6) continue;
    p.taken = true;
    p.respawn = p.kind === "verdinho" ? 50 : 25;
    h.sfx.gulp();
    if (p.kind === "verdinho") {
      grumpy(w, -35);
      w.brisa = 12;
      w.tally.verdinhos++;
      popup(w, "O VERDINHO  -35 RANZINZA · BRISA", "#7ee07e", 9, RH / 2 + 30);
      line(w, VITU, "agora sim, tiozão", "#9fe08f");
    } else if (p.kind === "whey") {
      grumpy(w, -25);
      popup(w, "WHEY  -25 RANZINZA", "#7ee07e", 9, RH / 2 + 30);
      line(w, VITU, "agora sim");
    } else {
      grumpy(w, -12);
      w.firm = 10;
      popup(w, "FRANGO COM BATATA-DOCE · MÃO FIRME", "#7ee07e", 9, RH / 2 + 30);
      line(w, VITU, "dieta é tudo");
    }
  }

  // o Vitu fica mais ranzinza só de estar ali
  if (w.brisa <= 0) grumpy(w, 0.5 * dt);
  if (w.ranzinza >= MAX_RANZINZA) h.over();
}

function updateEnemy(w: World, e: Enemy, dist: number, dt: number, h: Hooks) {
  const sees = dist < 14 && lineOfSight(e.x, e.y, w.x, w.y);
  switch (e.kind) {
    case "drop": {
      if (dist > 0.85) stepFlow(w, e, 2.0, dt);
      else {
        // grudou: fica pedindo arma no seu ouvido
        hurt(w, 6 * dt, h);
        if (e.cool <= 0) {
          e.cool = 2;
          w.tally.drops++;
          const s = pick(SAY.drop);
          say(e, s);
          line(w, NAMES.drop, s, "#c9c3b5");
        }
      }
      if (dist > 0.85 && e.cool <= 0 && sees) {
        e.cool = rand(2.5, 4);
        say(e, pick(SAY.drop));
      }
      break;
    }
    case "call": {
      if (dist > 5) stepFlow(w, e, 1.3, dt);
      if (e.cool <= 0) {
        e.cool = rand(6, 8.5);
        const s = pick(CALL_LINES);
        say(e, s, 2.2);
        line(w, NAMES.call, s, "#8fe08f");
        w.wrongCall = 4;
        w.tally.calls++;
        hurt(w, 9, h);
      }
      break;
    }
    case "pedro": {
      e.side = Math.sin(e.t * 3 + e.seed) * 0.9;
      if (dist > 0.9) stepFlow(w, e, 3.0, dt);
      if (e.hop === 0 && Math.random() < dt * 0.8) e.hopV = 2.2;
      if (dist < 1.1 && e.cool <= 0) {
        e.cool = 1.8;
        hurt(w, 13, h);
        say(e, "TROLLEI", 1.2);
        line(w, NAMES.pedro, "faquinha nas costas KKKK", "#c79be0");
        h.sfx.bonk();
      } else if (sees && Math.random() < dt * 0.25) say(e, pick(SAY.pedro));
      break;
    }
    case "raul": {
      if (e.windup > 0) {
        e.windup -= dt;
        if (e.windup <= 0) {
          // joga "no lugar certo" (perto de você, de preferência na sua cara)
          const tx = w.x + rand(-0.8, 0.8);
          const ty = w.y + rand(-0.8, 0.8);
          w.flashes.push({ x: e.x, y: e.y, tx, ty, t: 0, dur: 0.75 });
          e.cool = rand(4, 6);
          e.hide = 2.2;
          h.sfx.ping();
        }
        break;
      }
      // joga a flash de trás da parede (pop flash) e some
      e.hide = Math.max(0, e.hide - dt);
      const path = w.flow[Math.floor(e.y) * MAP_W + Math.floor(e.x)];
      if (e.hide > 0 || (sees && e.cool > 0.6)) stepFlow(w, e, 2.6, dt, true);
      else if (path > 6) stepFlow(w, e, 2.4, dt);
      if (e.cool <= 0 && path >= 0 && path <= 9 && e.hide <= 0) {
        e.windup = 0.5;
        say(e, "FLASH SAINDO!", 1);
        line(w, NAMES.raul, "FLASH SAINDO!", "#ff8a7a");
      }
      break;
    }
    case "mina": {
      // vai atrás dos inimigos e faz o trabalho
      const targets = w.enemies.filter(hostile);
      if (!targets.length) break;
      const t = targets.reduce((a, b) => (Math.hypot(b.x - e.x, b.y - e.y) < Math.hypot(a.x - e.x, a.y - e.y) ? b : a));
      const td = Math.hypot(t.x - e.x, t.y - e.y);
      if (td > 1.4) {
        const dx = t.x - e.x;
        const dy = t.y - e.y;
        const nx = e.x + (dx / td) * 2.2 * dt;
        const ny = e.y + (dy / td) * 2.2 * dt;
        if (!solidAt(nx, e.y)) e.x = nx;
        if (!solidAt(e.x, ny)) e.y = ny;
      }
      if (td < 4 && e.cool <= 0 && lineOfSight(e.x, e.y, t.x, t.y) && t.kind !== "sarsicha") {
        e.cool = rand(4, 6);
        t.dead = true;
        t.deadT = 0;
        w.tally.minaKills++;
        say(e, pick(SAY.mina));
        line(w, NAMES.mina, pick(SAY.mina), "#5fd3c9");
        line(w, VITU, pick(MINA_GRUMBLE));
        w.kills.unshift({ text: `${NAMES[t.kind]} (pela Melhor do Time)`, hs: true, life: 0 });
        grumpy(w, 3);
        if (w.tally.minaKills >= 5) h.unlock("carregado");
      }
      break;
    }
    case "sarsicha": {
      // fica rodeando e pulando sem parar
      if (e.hop === 0) e.hopV = 1.7 + (1 - e.hp / e.maxHp) * 0.6;
      const ang = Math.atan2(e.y - w.y, e.x - w.x) + dt * (0.8 + (1 - e.hp / e.maxHp));
      const r = 3.5;
      const tx = w.x + Math.cos(ang) * r;
      const ty = w.y + Math.sin(ang) * r;
      if (!sees || solidAt(tx, ty)) stepFlow(w, e, 3, dt);
      else {
        const dx = tx - e.x;
        const dy = ty - e.y;
        const d = Math.hypot(dx, dy) || 1;
        const sp = Math.min(d, 3.2 * dt);
        const nx = e.x + (dx / d) * sp;
        const ny = e.y + (dy / d) * sp;
        if (!solidAt(nx, e.y)) e.x = nx;
        if (!solidAt(e.x, ny)) e.y = ny;
      }
      if (e.cool <= 0) {
        e.cool = rand(2.2, 3.2);
        say(e, pick(SAY.sarsicha), 1.2);
        line(w, NAMES.sarsicha, "SARSICHA!", "#ffd54a");
        hurt(w, 7, h);
        h.sarsicha();
      }
      if (dist < 1.2 && e.t > 1.5) {
        e.t = 0;
        hurt(w, 18, h);
        h.sfx.bark();
        popup(w, "MORDIDA NO CALCANHAR", "#ff6b5e", 9, RH / 2 + 30);
      }
      break;
    }
  }
}
