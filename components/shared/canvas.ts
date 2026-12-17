// Utilidades de desenho usadas por todos os jogos
type Ctx = CanvasRenderingContext2D;

/** largura lógica dos canvas dos jogos (todos usam 960x320) */
const W = 960;

export function outlinedText(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  font: string,
  align: CanvasTextAlign = "center"
) {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.lineWidth = Math.max(3, size / 4);
  ctx.strokeStyle = "#0a0a0a";
  ctx.lineJoin = "round";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** brilho radial; `color` usa "A" no lugar do alpha, ex: "rgba(255,215,90,A)" */
export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace("A", String(alpha)));
  g.addColorStop(1, color.replace("A", "0"));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function drawBubble(ctx: Ctx, x: number, y: number, lines: string[], font: string, tailX: number) {
  ctx.font = `10px ${font}`;
  const pad = 10;
  const lh = 16;
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
  const height = lines.length * lh + pad * 2 - 4;
  const bx = Math.min(Math.max(8, x - width / 2), W - width - 8);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, y, width, height, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tailX - 8, y + height - 1);
  ctx.lineTo(tailX + 4, y + height + 14);
  ctx.lineTo(tailX + 8, y + height - 1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tailX - 8, y + height);
  ctx.lineTo(tailX + 4, y + height + 14);
  ctx.lineTo(tailX + 8, y + height);
  ctx.stroke();
  ctx.fillStyle = "#111";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  lines.forEach((l, i) => ctx.fillText(l, bx + pad, y + pad + i * lh));
}
