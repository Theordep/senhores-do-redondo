// AWP do Vovô: constantes, mapa e tipos

/** resolução interna (pixelada de propósito, esticada pelo CSS) */
export const RW = 480;
export const RH = 270;

export const FOV = (66 * Math.PI) / 180;
export const FOV_SCOPED = (18 * Math.PI) / 180;
export const MOVE_SPEED = 2.6;
export const TURN_SPEED = 2.4;
export const PLAYER_R = 0.22;

export const MAG = 10;
export const BOLT_TIME = 1.45;
export const RELOAD_TIME = 3.4;
/** agachado por mais que isso: dor nas costas */
export const BACK_LIMIT = 4;
export const MAX_RANZINZA = 100;

/**
 * de_redondo (mapa original, feito de cabeça)
 * # parede de areia · B tijolo · C caixa · a/b parede pintada com A/B · D portão · . chão · P início
 */
export const MAP = [
  "########################",
  "#....#.......#........b#",
  "#.CC.#.......#..CC.....#",
  "#.C..........#.........#",
  "a....#...CC.....C......B",
  "##.###.......####.###..B",
  "#......#####...........B",
  "#.........C#...#.......#",
  "#..C.......D...#..CC...#",
  "###.####...#...###.#####",
  "#..........#...........#",
  "#.CC.....C.....C.......#",
  "#.......####..####...CC#",
  "#.......#..........#...#",
  "####.####....P.....#.###",
  "#......................#",
  "########################",
];
export const MAP_W = MAP[0].length;
export const MAP_H = MAP.length;

export const isWall = (c: string) => c !== "." && c !== "P";
export function cell(x: number, y: number) {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= MAP_W || cy >= MAP_H) return "#";
  return MAP[cy][cx];
}
export const solidAt = (x: number, y: number) => isWall(cell(x, y));

export type Phase = "menu" | "playing" | "paused" | "over";
export type EnemyKind = "drop" | "call" | "pedro" | "raul" | "mina" | "sarsicha";

export interface Enemy {
  kind: EnemyKind;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  /** cronômetro genérico do comportamento */
  t: number;
  cool: number;
  /** Raul: preparando a flash */
  windup: number;
  /** pulinho (altura na tela, 0..1) */
  hop: number;
  hopV: number;
  seed: number;
  /** falando agora (texto em cima da cabeça) */
  say: string;
  sayT: number;
  dead: boolean;
  /** caiu morto: some depois de um tempo */
  deadT: number;
  /** mira lateral pra não andarem em fila */
  side: number;
  /** Raul: se escondendo depois de jogar a flash */
  hide: number;
  flash: number;
}

export interface Flash {
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
}

export type PickupKind = "whey" | "frango" | "verdinho";

export interface Pickup {
  kind: PickupKind;
  x: number;
  y: number;
  taken: boolean;
  respawn: number;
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

export interface Line {
  who: string;
  text: string;
  color: string;
  life: number;
}

export interface Kill {
  text: string;
  hs: boolean;
  life: number;
}

export interface Toast {
  icon: string;
  title: string;
  life: number;
}

export interface Input {
  fwd: number;
  side: number;
  turn: number;
  /** giro acumulado do mouse/dedo desde o último quadro (radianos) */
  look: number;
  crouch: boolean;
  fire: boolean;
  /** pedido de cigarro (F) */
  smoke: boolean;
}

export interface Tally {
  kills: number;
  headshots: number;
  noscopes: number;
  pedros: number;
  rauls: number;
  flashesTomadas: number;
  cegoSeg: number;
  calls: number;
  drops: number;
  costas: number;
  cigarros: number;
  verdinhos: number;
  tks: number;
  minaKills: number;
  sarsicha: boolean;
  tiros: number;
  acertos: number;
}

export interface World {
  x: number;
  y: number;
  a: number;
  input: Input;
  scoped: boolean;
  /** volta pra luneta quando o ferrolho terminar */
  rescope: boolean;
  /** 0 em pé, 1 agachado (suavizado) */
  crouchT: number;
  crouchHold: number;
  backPain: number;
  ammo: number;
  bolt: number;
  reload: number;
  recoil: number;
  ranzinza: number;
  /** mão firme do frango com batata-doce */
  firm: number;
  blind: number;
  /** a call errada inverte o radar */
  wrongCall: number;
  /** vermelhão na borda da tela quando algo irrita o Vitu */
  hurt: number;
  hurtSound: number;
  /** fumando um (não atira enquanto isso) */
  smoke: number;
  smokeCool: number;
  /** o verdinho batendo */
  brisa: number;
  /** quem ainda vai entrar nesse round */
  spawnQueue: EnemyKind[];
  spawnT: number;
  enemies: Enemy[];
  flashes: Flash[];
  pickups: Pickup[];
  popups: Popup[];
  lines: Line[];
  kills: Kill[];
  toasts: Toast[];
  round: number;
  roundT: number;
  between: number;
  banner: { title: string; sub: string; t: number } | null;
  score: number;
  time: number;
  runTime: number;
  deadT: number;
  shake: number;
  hitMark: number;
  /** mapa de distâncias até o jogador (pros inimigos acharem o caminho) */
  flow: Int16Array;
  flowT: number;
  tally: Tally;
}

export const PICKUP_SPOTS: [number, number, PickupKind][] = [
  [19.5, 7.5, "verdinho"],
  [2.5, 1.5, "whey"],
  [21.5, 2.5, "frango"],
  [9.5, 7.5, "whey"],
  [2.5, 13.5, "frango"],
  [21.5, 13.5, "whey"],
  [13.5, 10.5, "frango"],
];

export function spawnPoint(): { x: number; y: number } {
  for (let y = 0; y < MAP_H; y++) {
    const x = MAP[y].indexOf("P");
    if (x >= 0) return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: 2.5, y: 2.5 };
}

export function newWorld(): World {
  const s = spawnPoint();
  return {
    x: s.x,
    y: s.y,
    a: -Math.PI / 2,
    input: { fwd: 0, side: 0, turn: 0, look: 0, crouch: false, fire: false, smoke: false },
    scoped: false,
    rescope: false,
    crouchT: 0,
    crouchHold: 0,
    backPain: 0,
    ammo: MAG,
    bolt: 0,
    reload: 0,
    recoil: 0,
    ranzinza: 10,
    firm: 0,
    blind: 0,
    wrongCall: 0,
    hurt: 0,
    hurtSound: 0,
    smoke: 0,
    smokeCool: 0,
    brisa: 0,
    spawnQueue: [],
    spawnT: 0,
    enemies: [],
    flashes: [],
    pickups: PICKUP_SPOTS.map(([x, y, kind]) => ({ kind, x, y, taken: false, respawn: 0 })),
    popups: [],
    lines: [],
    kills: [],
    toasts: [],
    round: 0,
    roundT: 0,
    between: 1,
    banner: null,
    score: 0,
    time: 0,
    runTime: 0,
    deadT: 0,
    shake: 0,
    hitMark: 0,
    flow: new Int16Array(MAP_W * MAP_H).fill(-1),
    flowT: 0,
    tally: {
      kills: 0,
      headshots: 0,
      noscopes: 0,
      pedros: 0,
      rauls: 0,
      flashesTomadas: 0,
      cegoSeg: 0,
      calls: 0,
      drops: 0,
      costas: 0,
      cigarros: 0,
      verdinhos: 0,
      tks: 0,
      minaKills: 0,
      sarsicha: false,
      tiros: 0,
      acertos: 0,
    },
  };
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const angDiff = (a: number, b: number) => {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};
