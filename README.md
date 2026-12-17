# Tupe Run 🍅

Endless runner do grupo **Senhores do Redondo**. O Tupe corre pulando sachês gigantes de ketchup (fechados, claro)
e passa por taças imaginárias do Mundial que somem toda vez que ele chega perto.

## O que tem no jogo

- **Obstáculos:** sachês de ketchup, mostarda e maionese (no chão e voando), garrafa de ketchup lacrada,
  placas ("MUNDIAL 0", "COPA RIO NÃO CONTA"...) e a conta do restaurante voando.
- **Taça imaginária do Mundial:** some quando você chega perto. Mundiais: sempre 0.
- **Power-up do garçom:** pega no ar e, por 6 segundos, o garçom abre tudo que aparecer na frente.
- **Fases:** restaurante → estádio vazio → sala de troféus vazia (a cada 700 pontos, e depois repete).
- **Sachê Chefão:** a cada 1000 pontos. Desvie de tudo que ele jogar até o garçom vir abrir ele.
- **Conquistas bobas:** 12 no total, salvas no navegador de cada um.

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

Já está configurado (`vercel.json`). Todo push na `main` publica sozinho.

## Onde mexer

| O quê | Arquivo |
| --- | --- |
| Textos da zoeira (frases, placas, propagandas, frases de morte) | `components/game/texts.ts` |
| Conquistas | `components/game/achievements.ts` |
| Dificuldade, tempo do power-up, pontos por fase/chefão | `components/game/config.ts` |
| Quais obstáculos aparecem e quando | `components/game/engine.ts` (função `spawn`) |
| Desenhos (cenários, sachês, garçom, chefão) | `components/game/draw.ts` |
| Tela, botões, painéis | `components/Game.tsx` |

O rosto do Tupe é `public/tupe-head.png`, recortado da foto original por `scripts/crop-face.mjs`.
