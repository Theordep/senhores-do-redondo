# Tupe Run 🍅

Endless runner do grupo **Senhores do Redondo**. O Tupe corre pulando sachês gigantes de ketchup (fechados, claro)
e passa por taças imaginárias do Mundial que somem toda vez que ele chega perto.

## Rodar local

```bash
npm install
npm run dev
```

Abre http://localhost:3000

## Controles

- **Espaço / ↑ / toque**: pular (segurar = pulo mais alto)
- **↓ / deslizar pra baixo / botão ⬇**: abaixar (no ar, cai mais rápido)

## Subir na Vercel

Opção 1 – pelo GitHub:
1. Cria um repositório no GitHub e sobe esta pasta.
2. Em vercel.com → "Add New Project" → importa o repositório → Deploy. Não precisa configurar nada.

Opção 2 – pela linha de comando:
```bash
npx vercel        # preview
npx vercel --prod # produção
```

## Arquivos

- `components/Game.tsx` – o jogo inteiro (canvas, física, desenhos, sons, textos da zoeira)
- `public/tupe-head.png` – rosto do Tupe recortado de `fotos/imagem_do_tupe.jpeg`
- `scripts/crop-face.mjs` – script que gera o recorte (`node scripts/crop-face.mjs`)

Os textos da zoeira ficam no topo de `components/Game.tsx` (`TACA_TEXTS`, `MILESTONE_TEXTS`, `DEATH_QUOTES`, `FLYING_QUOTES`).
