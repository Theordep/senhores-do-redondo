// Picanha e Cervejinha: constantes e tipos

export const W = 960;
export const H = 320;
export const GROUND = 272;
export const GRAVITY = 2500;
export const JUMP_V = 860;
export const PLAYER_X = 90;
export const START_SPEED = 400;
export const MAX_SPEED = 1000;

/** segundos do power-up "Faz o L" */
export const L_TIME = 5;
/** pontos por fase (quintal → açougue → Brasília → ato → repete) */
export const STAGE_LEN = 700;

/** quanto a picanha se aproxima por cervejinha / por obstáculo pulado (distância vai de 0 a 1) */
export const GAP_BEER = 0.13;
export const GAP_DODGE = 0.035;
/** quanto ela se afasta sozinha por segundo */
export const GAP_DRIFT = 0.01;
/** abaixo disso ela tenta fugir (se ainda tiver fugas) */
export const GAP_FLEE = 0.28;

export type Phase = "menu" | "playing" | "over";
export type Kind = "boleto" | "imposto" | "leao" | "pacote" | "cerveja" | "fazol" | "fantasma";
export type DeathBy = "boleto" | "imposto" | "leao" | "pacote";
export type RevealKind = "acem" | "ovo" | "papel" | "osso" | "nota";

export interface Obstacle {
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  baseY: number;
  seed: number;
  extraVx: number;
  text: string;
  gone: boolean;
  passed: boolean;
  /** rebatido pelo "Faz o L": sai voando girando */
  knocked: boolean;
  kvx: number;
  kvy: number;
  rot: number;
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
  /** desenha como estrelinha em vez de quadradinho */
  star?: boolean;
}

export interface Popup {
  text: string;
  /** px/s que ele sobe */
  rise: number;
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
  y: number;
  vy: number;
  ground: boolean;
  duck: boolean;
  runT: number;
}

export interface Promessa {
  /** 0 = colada no Raul, 1 = lá na frente */
  gap: number;
  /** posição na tela (vai suavizando até o alvo) */
  x: number;
  /** quantas vezes ainda vai fugir antes de deixar ser pega */
  flees: number;
  state: "chase" | "flee" | "reveal" | "leave";
  t: number;
  /** nome da promessa atual (PICANHA, PICANHA 2.0...) */
  label: string;
  /** o que ela virou quando foi pega */
  reveal: number;
}

export interface World {
  player: Player;
  obstacles: Obstacle[];
  particles: Particle[];
  popups: Popup[];
  toasts: Toast[];
  promessa: Promessa;
  speed: number;
  score: number;
  nextSpawn: number;
  scroll: number;
  time: number;
  runTime: number;
  // contadores da partida
  cervejas: number;
  boletos: number;
  rebatidos: number;
  fascismos: number;
  alcancadas: number;
  ultimaRevelacao: number;
  // estado
  lastMilestone: number;
  deadT: number;
  holdJump: boolean;
  holdDuck: boolean;
  shake: number;
  flash: number;
  scoreBlink: number;
  inv: number;
  stage: number;
  prevStage: number;
  stageT: number;
  maxStage: number;
}

export function newPromessa(alcancadas: number, label: string): Promessa {
  return {
    gap: 1,
    x: W + 60,
    flees: Math.min(4, 1 + alcancadas),
    state: "chase",
    t: 0,
    label,
    reveal: -1,
  };
}

export function newWorld(): World {
  return {
    player: { y: GROUND, vy: 0, ground: true, duck: false, runT: 0 },
    obstacles: [],
    particles: [],
    popups: [],
    toasts: [],
    promessa: { ...newPromessa(0, "PICANHA"), gap: 0.85 },
    speed: START_SPEED,
    score: 0,
    nextSpawn: 500,
    scroll: 0,
    time: 0,
    runTime: 0,
    cervejas: 0,
    boletos: 0,
    rebatidos: 0,
    fascismos: 0,
    alcancadas: 0,
    ultimaRevelacao: -1,
    lastMilestone: 0,
    deadT: 0,
    holdJump: false,
    holdDuck: false,
    shake: 0,
    flash: 0,
    scoreBlink: 0,
    inv: 0,
    stage: 0,
    prevStage: 0,
    stageT: 1,
    maxStage: 0,
  };
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const isPickup = (k: Kind) => k === "cerveja" || k === "fazol" || k === "fantasma";
