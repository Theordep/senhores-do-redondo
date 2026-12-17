// Constantes e tipos do jogo

export const W = 960;
export const H = 320;
export const GROUND = 272;
export const GRAVITY = 2500;
export const JUMP_V = 860;
export const PLAYER_X = 90;
export const START_SPEED = 400;
export const MAX_SPEED = 1050;

/** segundos de invencibilidade do power-up do garçom */
export const INV_TIME = 6;
/** pontos por fase (restaurante → estádio → sala de troféus → repete) */
export const STAGE_LEN = 700;
/** a cada quantos pontos aparece o Sachê Chefão */
export const BOSS_EVERY = 1000;

export type Phase = "menu" | "playing" | "over";
export type Kind = "sache" | "voador" | "taca" | "garcom" | "garrafa" | "placa" | "conta";
export type Flavor = "ketchup" | "mostarda" | "maionese";
export type Vanish = "poof" | "fuga" | "pisca";
export type DeathBy = Exclude<Kind, "taca" | "garcom"> | "chefao";

export interface Obstacle {
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  baseY: number;
  seed: number;
  flavor: Flavor;
  /** velocidade extra pra esquerda (projéteis do chefão, voadores) */
  extraVx: number;
  fromBoss: boolean;
  rolling: boolean;
  text: string;
  vanish?: Vanish;
  vt: number;
  gone: boolean;
  passed: boolean;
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
}

export interface Popup {
  text: string;
  x: number;
  y: number;
  life: number;
  max: number;
  color: string;
  size: number;
}

export interface Toast {
  icon: string;
  title: string;
  life: number;
}

export interface Player {
  y: number; // y dos pés
  vy: number;
  ground: boolean;
  duck: boolean;
  runT: number;
}

export interface Boss {
  x: number;
  /** deslocamento vertical do pulinho (negativo = no ar) */
  hop: number;
  vy: number;
  hp: number;
  maxHp: number;
  shotsLeft: number;
  fireT: number;
  hitT: number;
  level: number;
  state: "enter" | "fight" | "defeated";
  burst: boolean;
  burstT: number;
}

export interface World {
  player: Player;
  obstacles: Obstacle[];
  particles: Particle[];
  popups: Popup[];
  toasts: Toast[];
  speed: number;
  score: number;
  nextSpawn: number;
  scroll: number;
  time: number;
  runTime: number;
  // contadores da partida
  tacas: number;
  sachesPulados: number;
  abertos: number;
  garcons: number;
  bossesBeaten: number;
  // estado
  lastMilestone: number;
  deadT: number;
  holdJump: boolean;
  holdDuck: boolean;
  shake: number;
  flash: number;
  waiterX: number;
  scoreBlink: number;
  inv: number;
  stage: number;
  prevStage: number;
  stageT: number;
  maxStage: number;
  boss: Boss | null;
  bossPending: boolean;
  nextBossAt: number;
  bossWaiterX: number;
}

export function newWorld(): World {
  return {
    player: { y: GROUND, vy: 0, ground: true, duck: false, runT: 0 },
    obstacles: [],
    particles: [],
    popups: [],
    toasts: [],
    speed: START_SPEED,
    score: 0,
    nextSpawn: 500,
    scroll: 0,
    time: 0,
    runTime: 0,
    tacas: 0,
    sachesPulados: 0,
    abertos: 0,
    garcons: 0,
    bossesBeaten: 0,
    lastMilestone: 0,
    deadT: 0,
    holdJump: false,
    holdDuck: false,
    shake: 0,
    flash: 0,
    waiterX: W + 80,
    scoreBlink: 0,
    inv: 0,
    stage: 0,
    prevStage: 0,
    stageT: 1,
    maxStage: 0,
    boss: null,
    bossPending: false,
    nextBossAt: BOSS_EVERY,
    bossWaiterX: -80,
  };
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const isDeadly = (o: Obstacle) => o.kind !== "taca" && o.kind !== "garcom";
