import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Foto do Raul, se já existir em public/raul-head.png (gera com `node scripts/crop-face.mjs`).
 * Roda no build (as páginas são estáticas), então é só subir a foto que ela aparece.
 */
export function raulHead(): string | null {
  return existsSync(join(process.cwd(), "public", "raul-head.png")) ? "/raul-head.png" : null;
}
