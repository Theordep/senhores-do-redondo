# Senhores do Redondo 🎮

Minigames do grupo **Senhores do Redondo**. A página inicial (`/`) é um menu com um cartão por senhor.

| Jogo | Endereço | A zoeira |
| --- | --- | --- |
| **Tupe Run** 🍅 | `/tupe` | O Tupe pula sachês de ketchup fechados e corre atrás de um Mundial que some quando ele chega perto. |
| **Picanha e Cervejinha** 🥩 | `/raul` | O Raul corre atrás da picanha prometida. Quando alcança, ela vira acém, depois ovo, depois "programa em estudo"... |
| **AWP do Vovô** 🎯 | `/vitu` | O Vitu de AWP na mão, ranzinza, enquanto o Pedro trolla e o Raul joga a flash errada. |
| **Taxa das Blusinhas** 📦 | `/blusinhas` | O Raul defende os pacotes da gringa dos Leões da Receita. No fim vem a conta e "valeu a pena pela democracia". |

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

## Taxa das Blusinhas

- **Tiro pra cima:** o Raul anda pela calçada e atira estrelinhas do partido nos Leões da Receita.
- **Pacotes de paraquedas:** blusinha, capinha, "tênis Naique", presente das crianças... Se chegarem inteiros, é ponto.
- **Mordida do Leão:** os leões mergulham pra morder os pacotes. Cada mordida cobra imposto de importação (20%),
  ICMS (17%, por dentro) e o despacho dos Correios (R$ 15) do limite do cartão. Se o limite acabar, fim de jogo.
- **Boletos:** os leões jogam boletos no Raul. Três boletos e acabou (dá pra acertar o boleto com a estrela pra pagar).
- **Power-ups:** FAZ O L (tiro triplo) e o 13º salário (devolve um coração).
- **Ondas** com o nome da taxa nova da vez e, a cada 4, o **Leãozão do Imposto Seletivo**.
- **No fim:** o cupom fiscal com tudo que ele pagou, assinado "Valeu a pena pela democracia."
- **8 conquistas.**
- **Controles:** ← → (ou A D) andam, Espaço (segurando) atira. No celular, segura o dedo na tela: o Raul vai até o
  dedo e atira sozinho.

## AWP do Vovô

- **Primeira pessoa estilo anos 90** (raycasting no canvas, sem biblioteca), num mapa original, o `de_redondo`.
- **Só AWP:** um tiro e acabou. Na luneta a mira treme, e treme mais quanto mais **ranzinza** o Vitu estiver.
  Agachar firma a mão, mas agachado por mais de 4 segundos vem a **dor nas costas**.
- **Ranzinza** sobe com tudo que irrita o Vitu. Chegou em 100%, ele quita do Discord (fim de jogo).
  **Whey** e **frango com batata-doce** acalmam. **F** fuma um cigarrinho (acalma, mas não atira enquanto fuma) e o
  **verdinho** escondido no mapa dá uma brisa (mira passeando devagar, tela meio verde).
- **Quem aparece:** o **Pidão** ("dropa uma arma aí"), a **Call Errada** (bagunça o radar), o **Pedro** trollando
  com faquinha e o **Raul** jogando **flash errada** (vire a cara ou derrube ele antes). A **Melhor do Time** está do
  seu lado e carrega a partida (não atira nela). Os inimigos vão entrando aos poucos durante o round, sempre por
  onde o Vitu não está olhando. Quando o Raul cega: "AH, RAUL, TÁ TIRANDO, TIOZÃO".
- **Chefão a cada 5 rounds:** o **SARSICHA**, um vira-lata caramelo com soundboard que pula e grita sem parar.
  O grito é o áudio `public/para-com-isso-salsicha-meme-made-with-Voicemod.mp3` (ou `public/sarsicha.mp3`, se
  existir); sem nenhum dos dois, a voz sai do sintetizador do navegador.
- **Janelinha do Discord** com as reclamações do Vitu a cada abate ("no meu tempo isso era headshot").
- **9 conquistas.**
- **Controles:** WASD anda, mouse mira, clique atira, botão direito (ou E) luneta, R recarrega, C agacha, F fuma,
  Esc pausa.
  No celular: lado esquerdo anda, lado direito olha e tem botões de atirar, luneta e agachar.
- **Rostos:** `public/vitu-head.png` (Vitu, na janelinha do Discord), `public/raul-head.png` e, se existir,
  `public/pedro-head.png`.

## Rodar local

```bash
npm install
npm run dev
```

Abre http://localhost:3000

**Controles dos jogos de corrida:** Espaço / ↑ / toque pula (segurar = pulo mais alto); ↓ / deslizar pra baixo / botão ⬇ abaixa.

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

| O quê | Tupe Run | Picanha e Cervejinha | Taxa das Blusinhas |
| --- | --- | --- | --- |
| Textos da zoeira | `components/tupe/texts.ts` | `components/raul/texts.ts` | `components/blusinhas/texts.ts` |
| Conquistas | `components/tupe/achievements.ts` | `components/raul/achievements.ts` | `components/blusinhas/achievements.ts` |
| Dificuldade e números | `components/tupe/config.ts` | `components/raul/config.ts` | `components/blusinhas/config.ts` |
| Regras | `components/tupe/engine.ts` | `components/raul/engine.ts` | `components/blusinhas/engine.ts` |
| Desenhos | `components/tupe/draw.ts` | `components/raul/draw.ts` | `components/blusinhas/draw.ts` |
| Tela e painéis | `components/tupe/TupeGame.tsx` | `components/raul/RaulGame.tsx` | `components/blusinhas/BlusinhasGame.tsx` |

O Taxa das Blusinhas reaproveita o Raul, o Leão e a estrela desenhados em `components/raul/draw.ts`.

O AWP do Vovô fica em `components/vitu/`: `config.ts` (números e o mapa), `texts.ts` (falas), `engine.ts` (regras),
`camera.ts` (raios e projeção), `textures.ts` (paredes e bonecos), `render.ts` (tela) e `VituGame.tsx` (controles).

O que os jogos usam junto (sons, palco com controles de toque, teclado, painel de conquistas) fica em `components/shared/`.
O menu é `app/page.tsx`; pra adicionar um jogo novo, crie `app/<nome>/page.tsx` e um cartão lá.
