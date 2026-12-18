import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Devolve "/arquivo" se ele existir em public/ (roda no build, as páginas são estáticas).
 * Serve pros rostos (gerados com `node scripts/crop-face.mjs`) e pros áudios opcionais.
 */
export function publicAsset(file: string): string | null {
  return existsSync(join(process.cwd(), "public", file)) ? `/${file}` : null;
}

/** foto do Raul, se já existir em public/raul-head.png */
export function raulHead(): string | null {
  return publicAsset("raul-head.png");
}
