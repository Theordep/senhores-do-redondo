// Texturas das paredes e bonecos do AWP do Vovô (tudo desenhado em código, nada baixado)
import type { EnemyKind } from "./config";

export const TEX = 64;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noise(g: CanvasRenderingContext2D, r: () => number, alpha: number, n = 700) {
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${alpha * r()})`;
    g.fillRect(Math.floor(r() * TEX), Math.floor(r() * TEX), 1, 1);
  }
}

function sand(g: CanvasRenderingContext2D, r: () => number) {
  g.fillStyle = "#c9a76b";
  g.fillRect(0, 0, TEX, TEX);
  noise(g, r, 0.18);
  g.fillStyle = "rgba(90,60,30,.35)";
  for (let y = 0; y < TEX; y += 16) {
    g.fillRect(0, y, TEX, 1);
    const off = (y / 16) % 2 ? 0 : 16;
    for (let x = off; x < TEX; x += 32) g.fillRect(x, y, 1, 16);
  }
  g.fillStyle = "rgba(255,240,200,.15)";
  for (let y = 1; y < TEX; y += 16) g.fillRect(0, y, TEX, 1);
}

function letter(g: CanvasRenderingContext2D, ch: string) {
  g.fillStyle = "rgba(170,30,25,.85)";
  g.font = "bold 40px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(ch, TEX / 2, TEX / 2 + 2);
}

export function makeTextures(): Record<string, HTMLCanvasElement> {
  const out: Record<string, HTMLCanvasElement> = {};
  const make = (key: string, seed: number, fn: (g: CanvasRenderingContext2D, r: () => number) => void) => {
    const c = canvas(TEX, TEX);
    fn(c.getContext("2d")!, rng(seed));
    out[key] = c;
  };
  make("#", 1, sand);
  make("a", 2, (g, r) => {
    sand(g, r);
    letter(g, "A");
  });
  make("b", 3, (g, r) => {
    sand(g, r);
    letter(g, "B");
  });
  make("B", 4, (g, r) => {
    g.fillStyle = "#8e4630";
    g.fillRect(0, 0, TEX, TEX);
    for (let y = 0; y < TEX; y += 8) {
      const off = (y / 8) % 2 ? 0 : 8;
      for (let x = -8 + off; x < TEX; x += 16) {
        g.fillStyle = `hsl(${12 + r() * 8},${45 + r() * 15}%,${30 + r() * 10}%)`;
        g.fillRect(x + 1, y + 1, 14, 6);
      }
    }
    noise(g, r, 0.15);
  });
  make("C", 5, (g, r) => {
    g.fillStyle = "#a8743a";
    g.fillRect(0, 0, TEX, TEX);
    g.fillStyle = "rgba(60,35,10,.35)";
    for (let y = 0; y < TEX; y += 8) g.fillRect(0, y, TEX, 1);
    noise(g, r, 0.2);
    g.strokeStyle = "#5e3c18";
    g.lineWidth = 6;
    g.strokeRect(3, 3, TEX - 6, TEX - 6);
    g.beginPath();
    g.moveTo(6, 6);
    g.lineTo(TEX - 6, TEX - 6);
    g.moveTo(TEX - 6, 6);
    g.lineTo(6, TEX - 6);
    g.stroke();
  });
  make("D", 6, (g, r) => {
    g.fillStyle = "#4f6475";
    g.fillRect(0, 0, TEX, TEX);
    g.fillStyle = "rgba(0,0,0,.25)";
    for (let x = 0; x < TEX; x += 8) g.fillRect(x, 0, 1, TEX);
    noise(g, r, 0.15);
    g.fillStyle = "#c9d2d8";
    for (const [x, y] of [
      [4, 4],
      [TEX - 6, 4],
      [4, TEX - 6],
      [TEX - 6, TEX - 6],
    ])
      g.fillRect(x, y, 2, 2);
  });
  return out;
}

// ---------------------------------------------------------------------------
// Bonecos (desenhados de frente, viram "papel recortado" no mundo 3D)
// ---------------------------------------------------------------------------
export const PERSON_W = 48;
export const PERSON_H = 72;
export const DOG_W = 72;
export const DOG_H = 60;

type G = CanvasRenderingContext2D;

function headPhoto(g: G, img: HTMLImageElement | null, cx: number, cy: number, r: number, drawn: (g: G) => void) {
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fillStyle = "#e2ae86";
  g.fill();
  g.clip();
  if (img && img.complete && img.naturalWidth > 0) g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  else drawn(g);
  g.restore();
  g.strokeStyle = "#111";
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.stroke();
}

function headset(g: G, cx: number, cy: number, r: number) {
  g.strokeStyle = "#222";
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(cx, cy, r + 1, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
  g.fillStyle = "#333";
  g.fillRect(cx - r - 3, cy - 3, 4, 8);
  g.fillRect(cx + r - 1, cy - 3, 4, 8);
  g.strokeStyle = "#333";
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(cx - r - 1, cy + 4);
  g.quadraticCurveTo(cx - r + 2, cy + r, cx - 3, cy + r - 2);
  g.stroke();
}

function eyes(g: G, cx: number, cy: number, sad = false) {
  g.fillStyle = "#111";
  g.fillRect(cx - 5, cy - 2, 2, 3);
  g.fillRect(cx + 3, cy - 2, 2, 3);
  g.fillRect(cx - 6, cy - 5 + (sad ? 1 : 0), 4, 1);
  g.fillRect(cx + 2, cy - 5 + (sad ? 1 : 0), 4, 1);
}

interface PersonOpts {
  shirt: string;
  pants: string;
  frame: number;
  head: HTMLImageElement | null;
  face: (g: G) => void;
  /** desenho extra por cima (o que ele segura) */
  prop?: (g: G) => void;
  armsUp?: boolean;
  hair?: (g: G) => void;
}

function person(o: PersonOpts) {
  const c = canvas(PERSON_W, PERSON_H);
  const g = c.getContext("2d")!;
  const cx = PERSON_W / 2;
  const step = o.frame % 2 ? 3 : -3;
  // pernas
  g.fillStyle = o.pants;
  g.fillRect(cx - 8 + step, 48, 7, 20);
  g.fillRect(cx + 1 - step, 48, 7, 20);
  g.fillStyle = "#222";
  g.fillRect(cx - 9 + step, 66, 9, 4);
  g.fillRect(cx - step, 66, 9, 4);
  // braços
  g.fillStyle = o.shirt;
  if (o.armsUp) {
    g.fillRect(cx - 18, 14, 6, 18);
    g.fillRect(cx + 12, 14, 6, 18);
    g.fillStyle = "#e2ae86";
    g.fillRect(cx - 18, 10, 6, 5);
    g.fillRect(cx + 12, 10, 6, 5);
  } else {
    g.fillRect(cx - 17, 27, 6, 18);
    g.fillRect(cx + 11, 27, 6, 18);
    g.fillStyle = "#e2ae86";
    g.fillRect(cx - 17, 44, 6, 5);
    g.fillRect(cx + 11, 44, 6, 5);
  }
  // tronco
  g.fillStyle = o.shirt;
  g.beginPath();
  g.roundRect(cx - 12, 25, 24, 26, 5);
  g.fill();
  g.strokeStyle = "rgba(0,0,0,.35)";
  g.lineWidth = 1;
  g.stroke();
  o.hair?.(g);
  headPhoto(g, o.head, cx, 14, 11, o.face);
  headset(g, cx, 14, 11);
  o.prop?.(g);
  return c;
}

function star(g: G, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.44 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}

export interface Heads {
  raul: HTMLImageElement | null;
  pedro: HTMLImageElement | null;
  vitu: HTMLImageElement | null;
}

/** devolve o boneco de cada tipo; frame alterna a passada, windup = Raul com a flash pra cima */
export function makeSprite(kind: EnemyKind, frame: number, heads: Heads, windup = false): HTMLCanvasElement {
  const cx = PERSON_W / 2;
  switch (kind) {
    case "drop":
      return person({
        shirt: "#8a8f96",
        pants: "#3d4a5c",
        frame,
        head: null,
        armsUp: true,
        face: (g) => {
          eyes(g, cx, 14, true);
          g.fillStyle = "#6a2a1a";
          g.fillRect(cx - 3, 20, 6, 2);
        },
        prop: (g) => {
          g.fillStyle = "#fff";
          g.font = "bold 9px sans-serif";
          g.textAlign = "center";
          g.fillText("R$0", cx, 40);
        },
      });
    case "call":
      return person({
        shirt: "#3e8e4a",
        pants: "#2c3440",
        frame,
        head: null,
        face: (g) => {
          eyes(g, cx, 13);
          g.fillStyle = "#5a1a12";
          g.beginPath();
          g.ellipse(cx, 20, 4, 3, 0, 0, Math.PI * 2);
          g.fill();
        },
        prop: (g) => {
          // megafone
          g.fillStyle = "#f2c14e";
          g.strokeStyle = "#222";
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(cx + 10, 30);
          g.lineTo(cx + 22, 24);
          g.lineTo(cx + 22, 40);
          g.lineTo(cx + 10, 34);
          g.closePath();
          g.fill();
          g.stroke();
        },
      });
    case "pedro":
      return person({
        shirt: "#7a3fa0",
        pants: "#222a36",
        frame,
        head: heads.pedro,
        face: (g) => {
          eyes(g, cx, 13);
          // sorriso de troll
          g.fillStyle = "#fff";
          g.strokeStyle = "#111";
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(cx - 8, 17);
          g.quadraticCurveTo(cx, 25, cx + 8, 17);
          g.closePath();
          g.fill();
          g.stroke();
        },
        prop: (g) => {
          // faca
          g.fillStyle = "#cfd6dc";
          g.fillRect(cx + 13, 34, 3, 12);
          g.fillStyle = "#3a2a1a";
          g.fillRect(cx + 12, 45, 5, 5);
        },
      });
    case "raul":
      return person({
        shirt: "#c8261d",
        pants: "#c4a46a",
        frame,
        head: heads.raul,
        armsUp: windup,
        face: (g) => {
          eyes(g, cx, 13);
          g.fillStyle = "#2b1d14";
          g.fillRect(cx - 5, 18, 10, 2);
        },
        prop: (g) => {
          g.fillStyle = "#fff";
          star(g, cx, 34, 5);
          g.fill();
          // a flash
          const fx = windup ? cx + 15 : cx + 14;
          const fy = windup ? 6 : 44;
          g.fillStyle = "#7b8a6a";
          g.strokeStyle = "#222";
          g.lineWidth = 1;
          g.fillRect(fx - 3, fy - 5, 6, 10);
          g.strokeRect(fx - 3, fy - 5, 6, 10);
          g.fillStyle = "#ddd";
          g.fillRect(fx - 2, fy - 7, 4, 2);
        },
      });
    case "mina":
      return person({
        shirt: "#1f8f8a",
        pants: "#2a2f3a",
        frame,
        head: null,
        hair: (g) => {
          g.fillStyle = "#3a2216";
          g.beginPath();
          g.ellipse(cx + 10, 18, 4, 9, 0.3, 0, Math.PI * 2);
          g.fill();
        },
        face: (g) => {
          g.fillStyle = "#3a2216";
          g.fillRect(cx - 11, 3, 22, 6);
          eyes(g, cx, 14);
          g.fillStyle = "#7a2a1a";
          g.fillRect(cx - 3, 20, 6, 1);
        },
        prop: (g) => {
          // fuzil
          g.fillStyle = "#2a2a2a";
          g.fillRect(cx - 14, 36, 30, 4);
          g.fillRect(cx - 4, 40, 4, 6);
        },
      });
    case "sarsicha":
      return dog(frame);
  }
}

/** vira-lata caramelo com soundboard (personagem original do jogo) */
function dog(frame: number) {
  const c = canvas(DOG_W, DOG_H);
  const g = c.getContext("2d")!;
  const tuck = frame % 2 ? 4 : 0;
  g.strokeStyle = "#3a220e";
  g.lineWidth = 1.5;
  // patas
  g.fillStyle = "#c98a3c";
  for (const x of [14, 26, 42, 54]) {
    g.fillRect(x, 40 - tuck, 7, 16 - tuck);
    g.fillStyle = "#f3e2c0";
    g.fillRect(x, 54 - tuck * 2, 7, 3);
    g.fillStyle = "#c98a3c";
  }
  // corpo
  g.beginPath();
  g.ellipse(36, 36, 26, 13, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  g.fillStyle = "#f3e2c0";
  g.beginPath();
  g.ellipse(36, 42, 14, 6, 0, 0, Math.PI * 2);
  g.fill();
  // rabo abanando
  g.strokeStyle = "#c98a3c";
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(60, 32);
  g.quadraticCurveTo(70, 22 + tuck * 2, 66, 12);
  g.stroke();
  // cabeça
  g.fillStyle = "#c98a3c";
  g.strokeStyle = "#3a220e";
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(22, 20, 15, 14, 0, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  // orelhas caídas
  g.fillStyle = "#9a6326";
  g.beginPath();
  g.ellipse(9, 20, 5, 10, 0.3, 0, Math.PI * 2);
  g.ellipse(35, 20, 5, 10, -0.3, 0, Math.PI * 2);
  g.fill();
  // focinho
  g.fillStyle = "#f3e2c0";
  g.beginPath();
  g.ellipse(22, 27, 8, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#111";
  g.beginPath();
  g.ellipse(22, 23, 3.5, 2.5, 0, 0, Math.PI * 2);
  g.fill();
  // olhos arregalados
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(16, 15, 4, 0, Math.PI * 2);
  g.arc(28, 15, 4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#111";
  g.fillRect(16, 14, 2, 3);
  g.fillRect(28, 14, 2, 3);
  // boca gritando
  g.fillStyle = "#7a1a12";
  g.beginPath();
  g.ellipse(22, 31, 4, 3 + tuck * 0.5, 0, 0, Math.PI * 2);
  g.fill();
  // fone com microfone (o soundboard)
  g.strokeStyle = "#222";
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(22, 18, 15, Math.PI * 1.1, Math.PI * 1.9);
  g.stroke();
  g.fillStyle = "#e0352a";
  g.fillRect(5, 15, 5, 8);
  g.fillRect(34, 15, 5, 8);
  // coleira vermelha
  g.fillStyle = "#c8261d";
  g.fillRect(12, 32, 20, 4);
  return c;
}

/** rosto do Vitu na janelinha do Discord (desenhado, se não tiver foto) */
export function drawVituFace(g: G, x: number, y: number, r: number, img: HTMLImageElement | null) {
  headPhoto(g, img, x, y, r, (h) => {
    // grisalho, sobrancelha franzida, cara de quem vai reclamar
    h.fillStyle = "#9a9a9a";
    h.fillRect(x - r, y - r, r * 2, r * 0.55);
    h.fillStyle = "#111";
    h.fillRect(x - r * 0.5, y - r * 0.1, r * 0.18, r * 0.2);
    h.fillRect(x + r * 0.32, y - r * 0.1, r * 0.18, r * 0.2);
    h.save();
    h.translate(x, y);
    h.fillStyle = "#555";
    h.rotate(0.25);
    h.fillRect(-r * 0.62, -r * 0.42, r * 0.45, r * 0.12);
    h.rotate(-0.5);
    h.fillRect(r * 0.17, -r * 0.22, r * 0.45, r * 0.12);
    h.restore();
    h.strokeStyle = "#5a2a1a";
    h.lineWidth = Math.max(1, r * 0.1);
    h.beginPath();
    h.arc(x, y + r * 0.62, r * 0.3, Math.PI * 1.15, Math.PI * 1.85);
    h.stroke();
  });
}
