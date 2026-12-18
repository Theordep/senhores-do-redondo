# Senhores do Redondo 🎮

Minigames do grupo **Senhores do Redondo**. A página inicial (`/`) é um menu com um cartão por senhor.

| Jogo | Endereço | A zoeira |
| --- | --- | --- |
| **Tupe Run** 🍅 | `/tupe` | O Tupe pula sachês de ketchup fechados e corre atrás de um Mundial que some quando ele chega perto. |
| **Picanha e Cervejinha** 🥩 | `/raul` | O Raul corre atrás da picanha prometida. Quando alcança, ela vira acém, depois ovo, depois "programa em estudo"... |

## Tupe Run

- **Obstáculos:** sachês de ketchup, mostarda e maionese (no chão e voando), garrafa lacrada, placas e a conta do restaurante.
- **Taça imaginária do Mundial:** some quando você chega perto. Mundiais: sempre 0.
- **Power-up do garçom:** por 6 segundos o garçom abre tudo que aparecer na frente.
- **Fases:** restaurante → estádio vazio → sala de troféus vazia.
- **Sachê Chefão** a cada 1000 pontos e **12 conquistas**.

## Picanha e Cervejinha

- **A picanha prometida** flutua lá na frente. Cervejinhas e obstáculos pulados aproximam; ela foge algumas vezes
  ("Ano que vem!", "Tá em estudo!") e, quando finalmente é alcançada, vira outra coisa: acém → ovo → programa em estudo
  → grupo de trabalho → osso → imposto. Depois vem a próxima promessa. Picanhas comidas: sempre 0.
- **Obstáculos:** boletos (no chão), placas de imposto novo, o Leão da Receita voando e pacotes taxados.
- **Power-up FAZ O L:** por 5 segundos tudo que encostar é rebatido ("É FAKE NEWS!", "CULPA DO GOVERNO ANTERIOR!"),
  com rastro de estrelinhas vermelhas.
- **Fascismo hipotético:** um fantasma tracejado e meio transparente. Encostar nele "salva a democracia" (+50) e logo
  embaixo aparece a verdade: "(era um poste)", "(não tinha ninguém)"... Ele nunca machuca, porque não existe.
- **Fases:** churrasco sem picanha → açougue → Brasília → ato contra o fascismo hipotético (multidão de vermelho,
  carro de som, bandeiras com estrela e muito mais fantasma).
- **Estrela do partido** espalhada por tudo: camisa do Raul, bandeiras nos telhados, menu e as estrelas que ele vê
  quando morre.
- **12 conquistas.**

## Rodar local

```bash
npm install
npm run dev
```

Abre http://localhost:3000

**Controles (nos dois jogos):** Espaço / ↑ / toque pula (segurar = pulo mais alto); ↓ / deslizar pra baixo / botão ⬇ abaixa.

## Subir na Vercel

Já está configurado (`vercel.json`). Todo push na `main` publica sozinho.

## Rostos

Os rostos ficam em `public/<nome>-head.png` e são recortados das fotos por:

```bash
node scripts/crop-face.mjs <foto> <nome> <left> <top> <largura> <altura>
```

Exemplos:

```bash
node scripts/crop-face.mjs fotos/imagem_do_tupe.jpeg tupe 270 370 840 960
node scripts/crop-face.mjs fotos/raul-foto1.jpeg raul 360 1030 660 1030
```

Se o arquivo de um rosto não existir, o jogo usa um rosto desenhado. A pasta `fotos/` não vai pro git, só os recortes.

## Onde mexer

| O quê | Tupe Run | Picanha e Cervejinha |
| --- | --- | --- |
| Textos da zoeira | `components/tupe/texts.ts` | `components/raul/texts.ts` |
| Conquistas | `components/tupe/achievements.ts` | `components/raul/achievements.ts` |
| Dificuldade e números | `components/tupe/config.ts` | `components/raul/config.ts` |
| Obstáculos e regras | `components/tupe/engine.ts` | `components/raul/engine.ts` |
| Desenhos | `components/tupe/draw.ts` | `components/raul/draw.ts` |
| Tela e painéis | `components/tupe/TupeGame.tsx` | `components/raul/RaulGame.tsx` |

O que os dois usam junto (sons, palco, teclado, painel de conquistas) fica em `components/shared/`.
O menu é `app/page.tsx`; pra adicionar um jogo novo, crie `app/<nome>/page.tsx` e um cartão lá.
