// Recorta a cabeça do Tupe da foto original e salva em public/tupe-head.png (redondo, fundo transparente)
import sharp from "sharp";
const SIZE = 256;
const circle = Buffer.from(
  `<svg width="${SIZE}" height="${SIZE}"><ellipse cx="${SIZE / 2}" cy="${SIZE / 2}" rx="${SIZE / 2 - 2}" ry="${SIZE / 2 - 2}" fill="#fff"/></svg>`
);
await sharp("fotos/imagem_do_tupe.jpeg")
  .rotate()
  .extract({ left: 270, top: 370, width: 840, height: 960 })
  .resize(SIZE, SIZE, { fit: "fill" })
  .composite([{ input: circle, blend: "dest-in" }])
  .png()
  .toFile("public/tupe-head.png");
console.log("ok");
