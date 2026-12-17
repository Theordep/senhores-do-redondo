// Recorta um rosto de uma foto e salva redondo, com fundo transparente, em public/<nome>-head.png
//
// Uso:  node scripts/crop-face.mjs <foto> <nome> <left> <top> <largura> <altura>
// Ex.:  node scripts/crop-face.mjs fotos/imagem_do_tupe.jpeg tupe 270 370 840 960
//       node scripts/crop-face.mjs fotos/raul.jpg raul 100 80 500 560
//
// Os 4 números são o retângulo do rosto na foto original, em pixels.
import sharp from "sharp";

const [file, name, ...box] = process.argv.slice(2);
const [left, top, width, height] = box.map(Number);
if (!file || !name || [left, top, width, height].some((n) => !Number.isFinite(n))) {
  console.error("uso: node scripts/crop-face.mjs <foto> <nome> <left> <top> <largura> <altura>");
  process.exit(1);
}

const SIZE = 256;
const circle = Buffer.from(
  `<svg width="${SIZE}" height="${SIZE}"><ellipse cx="${SIZE / 2}" cy="${SIZE / 2}" rx="${SIZE / 2 - 2}" ry="${SIZE / 2 - 2}" fill="#fff"/></svg>`
);
const out = `public/${name}-head.png`;
await sharp(file)
  .rotate()
  .extract({ left, top, width, height })
  .resize(SIZE, SIZE, { fit: "fill" })
  .composite([{ input: circle, blend: "dest-in" }])
  .png()
  .toFile(out);
console.log(`ok: ${out}`);
