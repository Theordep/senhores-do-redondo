// Taxa das Blusinhas: constantes e tipos

export const W = 960;
export const H = 320;
/** chão (onde o Raul pisa e os pacotes pousam) */
export const GY = 298;

export const RAUL_SPEED = 430;
/** o Raul do outro jogo, encolhido pra caber */
export const RAUL_SCALE = 0.62;
export const START_LIVES = 3;
/** limite do cartão: cada mordida do Leão sai daqui */
export const CARD_LIMIT = 400;
/** segundos de tiro triplo do "Faz o L" */
export const L_TIME = 6;

// a conta (números de verdade, mais ou menos)
export const II_RATE = 0.2;
export const ICMS_RATE = 0.17;
export const DESPACHO = 15;

/** imposto de importação + ICMS "por dentro" + despacho dos Correios */
export function taxOf(price: number) {
  const ii = price * II_RATE;
  const icms = ((price + ii) / (1 - ICMS_RATE)) * ICMS_RATE;
  return { ii, icms, despacho: DESPACHO, total: ii + icms + DESPACHO };
}

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export type Phase = "menu" | "playing" | "over";
export type OverReason = "cartao" | "boleto";

export interface Pkg {
  x: number;
  y: number;
  vy: number;
  item: number;
  seed: number;
  taxed: boolean;
  /** algum leão já está indo atrás dele */
  targeted: boolean;
  gone: boolean;
}

export interface Lion {
  /** posição na formação */
  col: number;
  row: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: "enter" | "form" | "dive" | "back";
  target: Pkg | null;
  seed: number;
  boss: boolean;
  /** filhote do Leãozão: depois de morder, foge pra cima e some */
  minion: boolean;
  flash: number;
  /** já mordeu nesse mergulho (volta com a boca cheia) */
  ate: boolean;
}

export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gone: boolean;
}

export interface Bomb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  gone: boolean;
}

export interface Drop {
  kind: "fazol" | "decimo";
  x: number;
  y: number;
  vy: number;
  gone: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  star?: boolean;
}

export interface Popup {
  text: string;
  x: number;
  y: number;
  life: number;
  max: number;
  color: string;
  size: number;
  rise: number;
}

export interface Toast {
  icon: string;
  title: string;
  life: number;
}

export interface Input {
  left: boolean;
  right: boolean;
  fire: boolean;
  /** dedo na tela: o Raul anda até aqui e atira sozinho */
  aimX: number | null;
}

export interface Raul {
  x: number;
  facing: 1 | -1;
  moving: boolean;
  runT: number;
  cool: number;
  /** piscando depois de levar boleto */
  hurt: number;
}

export interface Tally {
  chegaram: number;
  mordidos: number;
  compras: number;
  ii: number;
  icms: number;
  despacho: number;
  leoes: number;
  boletosPagos: number;
  streak: number;
  bossKilled: boolean;
}

export interface World {
  raul: Raul;
  input: Input;
  lives: number;
  limite: number;
  pkgs: Pkg[];
  lions: Lion[];
  shots: Shot[];
  bombs: Bomb[];
  drops: Drop[];
  particles: Particle[];
  popups: Popup[];
  toasts: Toast[];
  wave: number;
  cols: number;
  formX: number;
  formDir: number;
  banner: { title: string; sub: string; t: number } | null;
  nextWaveT: number;
  nextPkg: number;
  nextBomb: number;
  nextDive: number;
  nextDrop: number;
  nextMinion: number;
  score: number;
  time: number;
  runTime: number;
  deadT: number;
  lTime: number;
  shake: number;
  flash: number;
  tally: Tally;
  reason: OverReason | null;
}

export function newWorld(): World {
  return {
    raul: { x: W / 2, facing: 1, moving: false, runT: 0, cool: 0, hurt: 0 },
    input: { left: false, right: false, fire: false, aimX: null },
    lives: START_LIVES,
    limite: CARD_LIMIT,
    pkgs: [],
    lions: [],
    shots: [],
    bombs: [],
    drops: [],
    particles: [],
    popups: [],
    toasts: [],
    wave: 0,
    cols: 1,
    formX: W / 2,
    formDir: 1,
    banner: null,
    nextWaveT: 0.6,
    nextPkg: 0.8,
    nextBomb: 3.5,
    nextDive: 3.5,
    nextDrop: 14,
    nextMinion: 3,
    score: 0,
    time: 0,
    runTime: 0,
    deadT: 0,
    lTime: 0,
    shake: 0,
    flash: 0,
    tally: {
      chegaram: 0,
      mordidos: 0,
      compras: 0,
      ii: 0,
      icms: 0,
      despacho: 0,
      leoes: 0,
      boletosPagos: 0,
      streak: 0,
      bossKilled: false,
    },
    reason: null,
  };
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
