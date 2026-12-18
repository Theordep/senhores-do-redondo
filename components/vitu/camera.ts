// Câmera do AWP do Vovô: raios, projeção dos bonecos e a tremedeira da mira
import { FOV, FOV_SCOPED, MAP_H, MAP_W, MAP, RH, RW, isWall, type Enemy, type World } from "./config";
import { DOG_H, DOG_W, PERSON_H, PERSON_W } from "./textures";

export interface Cam {
  dirX: number;
  dirY: number;
  planeX: number;
  planeY: number;
  planeLen: number;
  /** px por unidade de mundo a 1 de distância */
  projK: number;
  /** altura do olho (0..1 da parede) */
  eye: number;
}

export function camera(w: World): Cam {
  const fov = w.scoped ? FOV_SCOPED : FOV;
  const planeLen = Math.tan(fov / 2);
  const dirX = Math.cos(w.a);
  const dirY = Math.sin(w.a);
  return {
    dirX,
    dirY,
    planeX: -dirY * planeLen,
    planeY: dirX * planeLen,
    planeLen,
    projK: RW / 2 / planeLen,
    eye: 0.5 - 0.17 * w.crouchT,
  };
}

export interface Hit {
  dist: number;
  side: 0 | 1;
  tile: string;
  wallX: number;
}

/** DDA: anda de quadradinho em quadradinho até bater numa parede */
export function cast(px: number, py: number, rdx: number, rdy: number): Hit {
  let mx = Math.floor(px);
  let my = Math.floor(py);
  const ddx = rdx === 0 ? 1e30 : Math.abs(1 / rdx);
  const ddy = rdy === 0 ? 1e30 : Math.abs(1 / rdy);
  const sx = rdx < 0 ? -1 : 1;
  const sy = rdy < 0 ? -1 : 1;
  let sdx = rdx < 0 ? (px - mx) * ddx : (mx + 1 - px) * ddx;
  let sdy = rdy < 0 ? (py - my) * ddy : (my + 1 - py) * ddy;
  let side: 0 | 1 = 0;
  let tile = "#";
  for (let i = 0; i < 64; i++) {
    if (sdx < sdy) {
      sdx += ddx;
      mx += sx;
      side = 0;
    } else {
      sdy += ddy;
      my += sy;
      side = 1;
    }
    if (mx < 0 || my < 0 || mx >= MAP_W || my >= MAP_H) break;
    const c = MAP[my][mx];
    if (isWall(c)) {
      tile = c;
      break;
    }
  }
  const dist = side === 0 ? sdx - ddx : sdy - ddy;
  let wallX = side === 0 ? py + dist * rdy : px + dist * rdx;
  wallX -= Math.floor(wallX);
  return { dist: Math.max(0.0001, dist), side, tile, wallX };
}

/** distância da parede na coluna x da tela */
export function wallAtColumn(w: World, cam: Cam, x: number) {
  const camX = (2 * x) / RW - 1;
  return cast(w.x, w.y, cam.dirX + cam.planeX * camX, cam.dirY + cam.planeY * camX).dist;
}

/** linha de visão entre dois pontos (sem parede no meio) */
export function lineOfSight(x0: number, y0: number, x1: number, y1: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.hypot(dx, dy);
  const steps = Math.ceil(d / 0.1);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const cx = Math.floor(x0 + dx * t);
    const cy = Math.floor(y0 + dy * t);
    if (cy < 0 || cy >= MAP_H || cx < 0 || cx >= MAP_W || isWall(MAP[cy][cx])) return false;
  }
  return true;
}

export interface SpriteRect {
  depth: number;
  cx: number;
  l: number;
  r: number;
  t: number;
  b: number;
}

/** onde o boneco aparece na tela (ou null se está atrás da câmera) */
export function project(w: World, cam: Cam, e: Enemy): SpriteRect | null {
  const sx = e.x - w.x;
  const sy = e.y - w.y;
  const depth = cam.dirX * sx + cam.dirY * sy;
  if (depth < 0.15) return null;
  const lateral = (cam.dirX * sy - cam.dirY * sx) / cam.planeLen;
  const cx = (RW / 2) * (1 + lateral / depth);
  const dog = e.kind === "sarsicha";
  const hW = dog ? 0.72 : 0.86;
  const aspect = dog ? DOG_W / DOG_H : PERSON_W / PERSON_H;
  let hpx = (cam.projK * hW) / depth;
  if (e.dead) hpx *= Math.max(0.15, 1 - e.deadT * 2.5);
  const wpx = (cam.projK * hW * aspect) / depth;
  const b = RH / 2 + (cam.projK * cam.eye) / depth - (cam.projK * e.hop * 0.9) / depth;
  return { depth, cx, l: cx - wpx / 2, r: cx + wpx / 2, t: b - hpx, b };
}

/** a tremedeira da mira (px na tela), maior quanto mais ranzinza */
export function sway(w: World) {
  const moving = w.input.fwd !== 0 || w.input.side !== 0;
  let amp = 2.5 + w.ranzinza * 0.13 + (moving ? 9 : 0);
  if (w.crouchT > 0.5) amp *= 0.45;
  if (w.firm > 0) amp *= 0.4;
  if (w.backPain > 0) amp *= 1.6;
  // na brisa a mira passeia devagarinho
  const t = w.brisa > 0 ? w.time * 0.45 : w.time;
  if (w.brisa > 0) amp *= 1.3;
  return {
    x: amp * (Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.7 + 1.3) * 0.4),
    y: amp * 0.75 * (Math.sin(t * 1.7 + 0.5) * 0.6 + Math.sin(t * 3.1) * 0.4),
  };
}
