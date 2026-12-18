// Lógica do Taxa das Blusinhas
import {
  GY,
  H,
  L_TIME,
  RAUL_SPEED,
  START_LIVES,
  W,
  brl,
  pick,
  rand,
  taxOf,
  type Lion,
  type OverReason,
  type Phase,
  type Pkg,
  type World,
} from "./config";
import type { Sfx } from "../shared/sfx";
import {
  BITE_TEXTS,
  BOSS_KILL,
  BOSS_NAME,
  BOSS_SUB,
  DELIVER_TEXTS,
  HIT_TEXTS,
  ITEMS,
  KILL_TEXTS,
  WAVE_NAMES,
} from "./texts";

export interface Hooks {
  sfx: Sfx;
  over(reason: OverReason): void;
  unlock(id: string): void;
  /** leão derrubado (conta pras conquistas somadas) */
  leao(): void;
}

/** caixa de colisão do Raul (encolhido) */
export function raulBox(w: World) {
  return { x: w.raul.x - 16, y: GY - 74, w: 32, h: 74 };
}

const BOSS_R = 42;
const LION_R = 20;
const SLOT_DX = 72;
const SLOT_DY = 42;
const SLOT_TOP = 48;

function burst(w: World, x: number, y: number, color: string, n: number, power = 1, star = false) {
  for (let i = 0; i < n; i++) {
    w.particles.push({
      x,
      y,
      vx: rand(-240, 240) * power,
      vy: rand(-320, 80) * power,
      life: 0,
      max: rand(0.4, 0.9),
      color: Math.random() < 0.75 ? color : "#ffffff",
      size: star ? rand(4, 7) : rand(2, 5),
      star,
    });
  }
}

function popup(w: World, text: string, x: number, y: number, color = "#ffe066", size = 10, max = 1.2, rise = 30) {
  w.popups.push({ text, x, y, life: 0, max, color, size, rise });
}

function slotPos(w: World, l: Lion) {
  return {
    x: w.formX + (l.col - (w.cols - 1) / 2) * SLOT_DX,
    y: SLOT_TOP + l.row * SLOT_DY + Math.sin(w.time * 2.4 + l.seed) * 3,
  };
}

function newLion(col: number, row: number, extra: Partial<Lion> = {}): Lion {
  return {
    col,
    row,
    x: W / 2,
    y: -40,
    hp: 1,
    maxHp: 1,
    state: "enter",
    target: null,
    seed: Math.random() * 100,
    boss: false,
    minion: false,
    flash: 0,
    ate: false,
    ...extra,
  };
}

function startWave(w: World, h: Hooks) {
  w.wave++;
  const n = w.wave;
  if (n % 4 === 0) {
    const hp = 22 + n * 3;
    w.lions.push(newLion(0, 0, { boss: true, hp, maxHp: hp, x: W / 2, y: -90 }));
    w.cols = 1;
    w.banner = { title: `ONDA ${n} · CHEFÃO`, sub: `${BOSS_NAME}: ${BOSS_SUB}`, t: 0 };
    h.sfx.boss();
  } else {
    const count = Math.min(4 + n * 2, 18);
    const cols = Math.min(6, count);
    w.cols = cols;
    w.formX = W / 2;
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      w.lions.push(newLion(col, row, { x: W / 2 + (col - (cols - 1) / 2) * SLOT_DX, y: -40 - row * 40 - col * 8 }));
    }
    const name = WAVE_NAMES[(n - 1 - Math.floor(n / 4)) % WAVE_NAMES.length];
    w.banner = { title: `ONDA ${n}`, sub: `NOVA TAXA APROVADA: ${name}`, t: 0 };
    h.sfx.stage();
  }
  if (n >= 6) h.unlock("onda-6");
}

function shoot(w: World, h: Hooks) {
  const r = w.raul;
  const x = r.x + r.facing * 4;
  const y = GY - 84;
  const triple = w.lTime > 0;
  const spread = triple ? [-150, 0, 150] : [0];
  for (const vx of spread) w.shots.push({ x, y, vx, vy: -640, gone: false });
  r.cool = triple ? 0.2 : 0.3;
  h.sfx.pew();
}

function bite(w: World, l: Lion, p: Pkg, h: Hooks) {
  p.taxed = true;
  p.targeted = false;
  l.ate = true;
  l.target = null;
  l.state = "back";
  const tax = taxOf(ITEMS[p.item].price);
  const t = w.tally;
  t.mordidos++;
  t.ii += tax.ii;
  t.icms += tax.icms;
  t.despacho += tax.despacho;
  t.streak = 0;
  w.limite -= tax.total;
  w.shake = 4;
  burst(w, p.x, p.y, "#c99a5b", 10, 0.6);
  popup(w, pick(BITE_TEXTS), p.x, p.y - 34, "#ff6b5e", 11, 1.1);
  popup(w, `-${brl(tax.total)}`, p.x, p.y - 20, "#ffffff", 8, 1.3, 20);
  h.sfx.chomp();
  h.unlock("primeira-mordida");
  if (t.ii + t.icms + t.despacho > 200) h.unlock("contribuinte-vip");
  if (w.limite <= 0) {
    w.limite = 0;
    h.unlock("cartao-estourado");
    h.over("cartao");
  }
}

function killLion(w: World, l: Lion, h: Hooks) {
  l.hp = 0;
  if (l.target) l.target.targeted = false;
  l.target = null;
  w.tally.leoes++;
  h.leao();
  if (l.boss) {
    w.score += 1000;
    w.tally.bossKilled = true;
    w.shake = 14;
    burst(w, l.x, l.y, "#f0b443", 50, 1.4);
    burst(w, l.x, l.y, "#e0352a", 24, 1.2, true);
    popup(w, BOSS_KILL, W / 2, 130, "#ffe066", 11, 2.6, 6);
    h.sfx.powerup();
    h.unlock("leaozao");
    // os filhotes fogem junto
    for (const m of w.lions) if (m.minion) m.state = "back";
    return;
  }
  const diving = l.state === "dive";
  const pts = diving ? 100 : 50;
  w.score += pts;
  burst(w, l.x, l.y, "#f0b443", 14, 0.8);
  burst(w, l.x, l.y, "#e0352a", 6, 0.6, true);
  popup(w, `+${pts}`, l.x, l.y - 18, "#ffffff", 9, 0.9);
  if (Math.random() < 0.3) popup(w, pick(KILL_TEXTS), W / 2, 150, "#ffd54a", 10, 1.6, 10);
  h.sfx.bonk();
}

export function update(w: World, dt: number, phase: Phase, h: Hooks) {
  w.time += dt;

  if (phase === "menu") {
    w.raul.runT += dt * 0.4;
    return;
  }

  if (phase === "over") {
    w.deadT += dt;
    // os leões vão embora satisfeitos, com o dinheiro
    for (const l of w.lions) l.y -= (l.boss ? 90 : 160) * dt;
    effects(w, dt);
    return;
  }

  const r = w.raul;
  const inp = w.input;
  w.runTime += dt;
  w.lTime = Math.max(0, w.lTime - dt);
  r.hurt = Math.max(0, r.hurt - dt);
  r.cool -= dt;

  // ----- Raul -----
  let dir = 0;
  if (inp.aimX !== null) {
    const dx = inp.aimX - r.x;
    if (Math.abs(dx) > 8) dir = Math.sign(dx);
  } else dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  r.moving = dir !== 0;
  if (dir !== 0) {
    r.facing = dir > 0 ? 1 : -1;
    const step = RAUL_SPEED * dt;
    r.x += inp.aimX !== null ? Math.sign(inp.aimX - r.x) * Math.min(step, Math.abs(inp.aimX - r.x)) : dir * step;
    r.runT += dt * 1.1;
  }
  r.x = Math.max(28, Math.min(W - 28, r.x));
  if ((inp.fire || inp.aimX !== null) && r.cool <= 0) shoot(w, h);

  // ----- ondas -----
  if (w.banner) {
    w.banner.t += dt;
    if (w.banner.t > 2.6) w.banner = null;
  }
  const alive = w.lions.filter((l) => l.hp > 0 && !l.minion);
  if (alive.length === 0) {
    w.nextWaveT -= dt;
    if (w.nextWaveT <= 0) {
      startWave(w, h);
      w.nextWaveT = 1.6;
    }
  }
  const n = Math.max(1, w.wave);

  // formação balançando de um lado pro outro
  const range = Math.max(0, W / 2 - 70 - ((w.cols - 1) * SLOT_DX) / 2);
  w.formX += w.formDir * (40 + n * 6) * dt;
  if (w.formX > W / 2 + range) {
    w.formX = W / 2 + range;
    w.formDir = -1;
  } else if (w.formX < W / 2 - range) {
    w.formX = W / 2 - range;
    w.formDir = 1;
  }

  // ----- pacotes caindo -----
  w.nextPkg -= dt;
  if (w.nextPkg <= 0) {
    w.pkgs.push({
      x: rand(60, W - 60),
      y: -30,
      vy: rand(36, 50) + n * 1.5,
      item: Math.floor(Math.random() * ITEMS.length),
      seed: Math.random() * 100,
      taxed: false,
      targeted: false,
      gone: false,
    });
    w.nextPkg = rand(1.2, 2.1) / (1 + n * 0.05);
  }
  for (const p of w.pkgs) {
    p.y += p.vy * dt;
    p.x += Math.sin(w.time * 1.4 + p.seed) * 12 * dt;
    if (p.y >= GY - 12) {
      p.gone = true;
      const t = w.tally;
      t.compras += ITEMS[p.item].price;
      if (p.taxed) {
        popup(w, "CHEGOU TAXADO", p.x, GY - 30, "#c9c3b5", 7, 1.1);
      } else {
        t.chegaram++;
        t.streak++;
        w.score += 100;
        popup(w, pick(DELIVER_TEXTS), p.x, GY - 40, "#7ee07e", 9, 1.1);
        popup(w, "+100", p.x, GY - 26, "#ffffff", 7, 1.1);
        h.sfx.ching();
        if (t.streak >= 15) h.unlock("remessa-conforme");
      }
      burst(w, p.x, GY - 6, "#c99a5b", 6, 0.4);
    }
  }

  // ----- leões -----
  const boss = w.lions.find((l) => l.boss && l.hp > 0);
  const divers = w.lions.filter((l) => l.hp > 0 && l.state === "dive").length;
  w.nextDive -= dt;
  if (w.nextDive <= 0) {
    w.nextDive = rand(2.2, 3.6) / (1 + n * 0.15);
    const maxDivers = Math.min(4, 1 + Math.floor(n / 2));
    const free = w.lions.filter((l) => l.hp > 0 && l.state === "form" && !l.boss);
    const prey = w.pkgs.filter((p) => !p.gone && !p.taxed && !p.targeted && p.y > 0 && p.y < GY - 110);
    if (divers < maxDivers && free.length && prey.length) {
      const l = pick(free);
      const p = prey.reduce((a, b) => (Math.abs(b.x - l.x) < Math.abs(a.x - l.x) ? b : a));
      l.state = "dive";
      l.target = p;
      p.targeted = true;
    }
  }
  // o Leãozão solta filhotes que vão direto nos pacotes
  if (boss && boss.state === "form") {
    w.nextMinion -= dt;
    if (w.nextMinion <= 0) {
      w.nextMinion = rand(3.2, 4.6);
      const prey = w.pkgs.filter((p) => !p.gone && !p.taxed && !p.targeted && p.y > 0 && p.y < GY - 100);
      for (const p of prey.slice(0, 2)) {
        p.targeted = true;
        w.lions.push(newLion(0, 0, { minion: true, state: "dive", target: p, x: boss.x, y: boss.y + 20 }));
      }
    }
  }

  const diveSpeed = Math.min(320, 125 + n * 15);
  for (const l of w.lions) {
    if (l.hp <= 0) continue;
    l.flash = Math.max(0, l.flash - dt);
    if (l.boss) {
      const tx = W / 2 + Math.sin(w.time * 0.55) * (W / 2 - 130);
      const ty = 118 + Math.sin(w.time * 1.3) * 8;
      l.x += (tx - l.x) * Math.min(1, dt * 2);
      l.y += (ty - l.y) * Math.min(1, dt * (l.state === "enter" ? 1.5 : 3));
      if (l.state === "enter" && Math.abs(ty - l.y) < 6) l.state = "form";
      continue;
    }
    if (l.state === "enter" || l.state === "back") {
      if (l.minion && l.state === "back") {
        l.y -= 260 * dt;
        if (l.y < -50) l.hp = 0;
        continue;
      }
      const s = slotPos(w, l);
      const dx = s.x - l.x;
      const dy = s.y - l.y;
      const d = Math.hypot(dx, dy);
      const sp = (l.state === "enter" ? 320 : 240) * dt;
      if (d <= sp + 1) {
        l.x = s.x;
        l.y = s.y;
        l.state = "form";
        l.ate = false;
      } else {
        l.x += (dx / d) * sp;
        l.y += (dy / d) * sp;
      }
    } else if (l.state === "form") {
      const s = slotPos(w, l);
      l.x = s.x;
      l.y = s.y;
    } else if (l.state === "dive") {
      const p = l.target;
      if (!p || p.gone || p.taxed) {
        if (p) p.targeted = false;
        l.target = null;
        l.state = "back";
        continue;
      }
      // mira um pouco à frente de onde o pacote vai estar
      const tx = p.x;
      const ty = p.y + p.vy * 0.3 - 6;
      const dx = tx - l.x;
      const dy = ty - l.y;
      const d = Math.hypot(dx, dy);
      if (d < 20) bite(w, l, p, h);
      else {
        l.x += (dx / d) * diveSpeed * dt;
        l.y += (dy / d) * diveSpeed * dt;
      }
    }
  }
  if (phaseOver(w)) return;

  // ----- boletos jogados pelos leões -----
  w.nextBomb -= dt;
  if (w.nextBomb <= 0) {
    w.nextBomb = rand(1.3, 2.3) / (1 + n * 0.12);
    const shooters = w.lions.filter((l) => l.hp > 0 && (l.state === "form" || l.boss) && !l.minion);
    if (shooters.length) {
      const l = pick(shooters);
      const vy = 150 + n * 8;
      if (l.boss) {
        for (const vx of [-90, 0, 90]) w.bombs.push({ x: l.x, y: l.y + 34, vx, vy, rot: 0, gone: false });
      } else {
        // às vezes mira no Raul
        const vx = Math.random() < 0.5 ? Math.max(-80, Math.min(80, (r.x - l.x) * 0.4)) : 0;
        w.bombs.push({ x: l.x, y: l.y + 16, vx, vy, rot: 0, gone: false });
      }
    }
  }
  const box = raulBox(w);
  for (const b of w.bombs) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.rot += dt * 5;
    if (b.y > GY) {
      b.gone = true;
      burst(w, b.x, GY - 4, "#f3ead6", 4, 0.3);
      continue;
    }
    const hit = b.x > box.x - 6 && b.x < box.x + box.w + 6 && b.y > box.y && b.y < box.y + box.h;
    if (hit && r.hurt <= 0) {
      b.gone = true;
      w.lives--;
      r.hurt = 1.6;
      w.shake = 9;
      w.flash = 0.5;
      popup(w, pick(HIT_TEXTS), r.x, GY - 100, "#ff6b5e", 11, 1.3);
      burst(w, r.x, GY - 50, "#f3ead6", 14);
      h.sfx.splat();
      if (w.lives <= 0) {
        h.over("boleto");
        return;
      }
    }
  }

  // ----- power-ups caindo: Faz o L e 13º -----
  w.nextDrop -= dt;
  if (w.nextDrop <= 0) {
    w.nextDrop = rand(13, 20);
    const kind = w.lives < START_LIVES && Math.random() < 0.4 ? "decimo" : "fazol";
    w.drops.push({ kind, x: rand(80, W - 80), y: -30, vy: 75, gone: false });
  }
  for (const d of w.drops) {
    d.y += d.vy * dt;
    if (d.y > GY - 10) {
      d.gone = true;
      continue;
    }
    if (d.x > box.x - 20 && d.x < box.x + box.w + 20 && d.y > box.y - 10 && d.y < box.y + box.h) {
      d.gone = true;
      if (d.kind === "fazol") {
        w.lTime = L_TIME;
        popup(w, "FAZ O L! TIRO TRIPLO", W / 2, 150, "#ff6b5e", 12, 1.6);
        burst(w, d.x, d.y, "#e0352a", 18, 0.8, true);
        h.sfx.powerup();
      } else {
        w.lives = Math.min(START_LIVES, w.lives + 1);
        popup(w, "CAIU O 13º! +1 PACIÊNCIA", W / 2, 150, "#7ee07e", 12, 1.6);
        burst(w, d.x, d.y, "#7ee07e", 18, 0.8);
        h.sfx.achievement();
        h.unlock("decimo-terceiro");
      }
    }
  }

  // ----- estrelinhas do Raul -----
  for (const s of w.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.y < -20 || s.x < -20 || s.x > W + 20) {
      s.gone = true;
      continue;
    }
    for (const b of w.bombs) {
      if (b.gone || Math.abs(b.x - s.x) > 14 || Math.abs(b.y - s.y) > 16) continue;
      b.gone = true;
      s.gone = true;
      w.tally.boletosPagos++;
      w.score += 10;
      popup(w, "PAGO!", b.x, b.y - 10, "#7ee07e", 7, 0.8);
      burst(w, b.x, b.y, "#f3ead6", 6, 0.4);
      break;
    }
    if (s.gone) continue;
    for (const l of w.lions) {
      if (l.hp <= 0) continue;
      const hitR = l.boss ? BOSS_R : LION_R;
      if (Math.hypot(l.x - s.x, (l.y - s.y) * (l.boss ? 1.1 : 1)) > hitR) continue;
      s.gone = true;
      l.hp--;
      l.flash = 0.1;
      if (l.hp <= 0) killLion(w, l, h);
      else {
        w.score += 5;
        h.sfx.bonk();
      }
      break;
    }
  }

  w.pkgs = w.pkgs.filter((p) => !p.gone);
  w.shots = w.shots.filter((s) => !s.gone);
  w.bombs = w.bombs.filter((b) => !b.gone);
  w.drops = w.drops.filter((d) => !d.gone);
  w.lions = w.lions.filter((l) => l.hp > 0);
  effects(w, dt);
}

/** a mordida que estourou o cartão para tudo na hora */
function phaseOver(w: World) {
  return w.limite <= 0 && w.reason !== null;
}

function effects(w: World, dt: number) {
  for (const pt of w.particles) {
    pt.life += dt;
    pt.vy += 600 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
  w.particles = w.particles.filter((pt) => pt.life < pt.max && pt.y < H + 20);
  for (const pp of w.popups) {
    pp.life += dt;
    pp.y -= pp.rise * dt;
  }
  w.popups = w.popups.filter((pp) => pp.life < pp.max);
  for (const t of w.toasts) t.life += dt;
  w.toasts = w.toasts.filter((t) => t.life < 3);
  w.shake = Math.max(0, w.shake - dt * 40);
  w.flash = Math.max(0, w.flash - dt * 1.5);
}
