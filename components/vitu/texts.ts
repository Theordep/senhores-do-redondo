// Textos do AWP do Vovô
import type { EnemyKind } from "./config";

/** nome no killfeed e etiqueta em cima da cabeça */
export const NAMES: Record<EnemyKind, string> = {
  drop: "Pidão",
  call: "Call Errada",
  pedro: "Pedro",
  raul: "Raul",
  mina: "A Melhor do Time",
  sarsicha: "SARSICHA",
};

export const POINTS: Record<EnemyKind, number> = {
  drop: 100,
  call: 150,
  pedro: 200,
  raul: 250,
  mina: -300,
  sarsicha: 2000,
};

/** o Vitu reclamando a cada abate */
export const KILL_COMPLAINTS = [
  "no meu tempo isso era headshot",
  "cadê o cover, porra",
  "no 1.6 isso não acontecia",
  "joga direito, moleque",
  "abaixa esse som aí",
  "eu tenho idade pra isso?",
  "um tiro. aprendam.",
  "depois vou pro supino",
  "time de criança",
  "ninguém dá info nesse time",
];

export const MISS_COMPLAINTS = [
  "essa AWP tá bugada",
  "lagou",
  "o servidor é horrível",
  "foi o tickrate",
  "meu óculos embaçou",
];

export const BACK_LINES = ["AI, MINHAS COSTAS", "A LOMBAR!", "CHAMA A FISIOTERAPEUTA"];

export const SAY: Record<EnemyKind, string[]> = {
  drop: ["DROPA UMA ARMA AÍ", "DROPA A AWP, VITU", "TÔ SEM DINHEIRO", "DÁ UMA AÍ, PAI", "PAGA UMA PRA MIM"],
  call: ["TÃO TUDO NO B!!", "UM NO A, CERTEZA", "RUSH MID!!", "TÁ BAIXO, TÁ BAIXO", "ELE TÁ ATRÁS DE VOCÊ"],
  pedro: ["TROLLEI", "SAI DA FRENTE NÃO", "VITU NOOB", "KKKKKKK", "ESTOU NA SUA MIRA"],
  raul: ["FLASH SAINDO!", "CONFIA NA FLASH", "ESSA É BOA", "VAI QUE VAI"],
  mina: ["PEGUEI MAIS UM", "ACE VINDO", "SEGURA AÍ, VÔ", "DEIXA COMIGO"],
  sarsicha: ["SARSICHA!", "SARSICHAAA!", "SAR-SI-CHA!"],
};

/** o que o Raul fala depois de cegar o Vitu */
export const RAUL_SORRY = ["FOI MAL, ESCORREGOU", "ERA PRO OUTRO LADO", "FLASH BOA, NÉ?", "CEGOU ELES TAMBÉM, CONFIA"];

export const CALL_LINES = ["TÃO TUDO NO B!!", "RUSH A, RUSH A!", "TÁ NO MID, CERTEZA", "VOLTA, VOLTA!", "ELES TÃO DE ECO"];

/** o Vitu quando a melhor do time faz mais um */
export const MINA_GRUMBLE = ["sorte", "eu tinha deixado baixo", "esse era meu", "tá roubando kill"];

export const WAVE_SUBS = [
  "Partida de domingo, todo mundo no Discord",
  "O Raul comprou flash de novo",
  "O Pedro entrou na call",
  "Ninguém comprou kit",
  "O time adversário é de criança",
  "Alguém tá com o microfone aberto",
];

export const BOSS_SUB = "Alguém entrou com soundboard";

export const OVER_QUOTES = [
  "O Vitu saiu do Discord. Foi pro supino.",
  "Rage quit às 22h. Cedo, pra idade dele.",
  "\"Eu tenho mais o que fazer.\" Não tinha.",
  "Desligou o PC no botão. O Raul jogou flash na tela de carregamento.",
];

/** o que o Vitu fala quando o Raul cega ele (fala real) */
export const BLIND_LINE = "AH, RAUL, TÁ TIRANDO, TIOZÃO";
/** a mesma frase quebrada em duas linhas, pra caber na tela branca */
export const BLIND_LINES = ["AH, RAUL,", "TÁ TIRANDO, TIOZÃO"];

export const SMOKE_LINES = ["pausa pro cigarro", "só um cigarrinho", "deixa eu fumar um aqui", "segura aí que eu vou fumar"];
export const SMOKE_DONE = ["agora sim", "voltei", "agora eu jogo", "melhorou"];

export const BRISA_LINES = ["tô tranquilão...", "que AWP bonita", "o Raul até que é gente boa", "relaxa, time", "que mapa lindo"];
