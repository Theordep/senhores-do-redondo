// Textos do Picanha e Cervejinha
import type { DeathBy, RevealKind } from "./config";

/** nome da promessa que ele está perseguindo, em ordem */
export const PROMESSA_LABELS = [
  "PICANHA",
  "PICANHA (AGORA VAI)",
  "PICANHA DE VERDADE",
  "PICANHA, PALAVRA DE HONRA",
  "PICANHA 2.0",
  "PICANHA NO PRÓXIMO MANDATO",
];

/** o que a picanha vira quando ele finalmente alcança (em ordem, depois repete) */
export const REVEALS: { kind: RevealKind; label: string; paper?: string; line: string }[] = [
  { kind: "acem", label: "ACÉM", line: "Picanha? É acém, companheiro." },
  { kind: "ovo", label: "OVO", line: "O acém subiu. Toma um ovo." },
  { kind: "papel", label: "PROGRAMA EM ESTUDO", paper: "EM ESTUDO", line: "A picanha virou um programa em estudo." },
  { kind: "papel", label: "GRUPO DE TRABALHO", paper: "GT", line: "Criaram um grupo de trabalho da picanha." },
  { kind: "osso", label: "OSSO", line: "Sobrou o osso. Dá um caldo." },
  { kind: "nota", label: "IMPOSTO", line: "A picanha não veio. O imposto veio." },
];

export const FLEE_TEXTS = [
  "Ano que vem!",
  "Tá em estudo!",
  "Depois da reforma!",
  "Culpa do Congresso!",
  "Falta só aprovar!",
  "Semana que vem, juro!",
  "Primeiro a cervejinha!",
];

export const REBATE_TEXTS = [
  "É FAKE NEWS!",
  "CULPA DO GOVERNO ANTERIOR!",
  "MÍDIA GOLPISTA!",
  "MAS E O OUTRO?",
  "ISSO É NARRATIVA!",
  "FOI O CONGRESSO!",
  "PRINT FORA DE CONTEXTO!",
  "ESSE BOLETO É FASCISTA!",
  "ISSO É ATAQUE À DEMOCRACIA!",
];

export const BEER_TEXTS = ["Cervejinha!", "Gelada!", "Essa foi prometida!", "Pelo menos isso"];

export const MILESTONE_TEXTS = [
  "A picanha tá logo ali",
  "Confia no processo",
  "Faltou pouco, companheiro",
  "O importante é a narrativa",
  "Daqui a pouco chega",
  "Cuidado: fascismo à vista (hipoteticamente)",
  "A estrela brilha, a picanha some",
];

export const L_TEXTS = ["FAZ O L!", "FAZ O L! NADA ME ATINGE", "MODO MILITÂNCIA", "ESTRELA NO PEITO!"];

export const STAGE_NAMES = ["CHURRASCO SEM PICANHA", "AÇOUGUE", "BRASÍLIA", "ATO CONTRA O FASCISMO HIPOTÉTICO"];

/** o grito quando ele "derrota" o fascismo hipotético */
export const FASCISMO_TEXTS = [
  "DERROTEI O FASCISMO!",
  "DEMOCRACIA SALVA!",
  "O AMOR VENCEU!",
  "NÃO PASSARÁ!",
  "MAIS UM PRA CONTA!",
  "SALVEI O BRASIL DE NOVO!",
];

/** e a verdade logo embaixo */
export const HIPOTETICO_TEXTS = [
  "(era hipotético)",
  "(não tinha ninguém)",
  "(era um poste)",
  "(era o vizinho cortando a grama)",
  "(era uma sacola no vento)",
  "(era o sogro pedindo a conta)",
  "(era um lençol no varal)",
];

export const IMPOSTO_TEXTS = [
  "TAXA DAS|BLUSINHAS",
  "IMPOSTO|NOVO",
  "IOF|DE NOVO",
  "TAXA DA|TAXA",
  "IMPOSTO DO|IMPOSTO",
  "IMPOSTO|DO PECADO",
  "TAXA DA|CERVEJINHA",
];

export const BOLETO_TEXTS = ["LUZ", "ÁGUA", "IPVA", "IPTU", "ESCOLA", "CARTÃO", "GÁS"];

/** balão da picanha na tela de fim de jogo */
export const TALK_LINES: string[][] = [
  ["Fica pro próximo", "mandato, companheiro!"],
  ["Calma! Tô em estudo."],
  ["Semana que vem", "eu chego. Confia."],
  ["Pelo menos teve", "a cervejinha, né?"],
  ["Primeiro a gente", "derrota o fascismo!"],
];

export const DEATH_QUOTES: Record<DeathBy, string[]> = {
  boleto: [
    "Vencido pelo boleto. Antes do salário cair, como sempre.",
    "O boleto venceu. O Raul também.",
    "Morreu de boleto. Pai de família entende.",
  ],
  imposto: [
    "Deu de cara com o imposto novo. Sempre tem um novo.",
    "Morreu, mas pela arrecadação. Valeu a pena?",
    "O imposto sobe, o Raul cai.",
  ],
  leao: [
    "O Leão pegou. O Leão sempre pega.",
    "Mordido pelo Leão da Receita. Declara aí.",
    "O Leão comeu a picanha e o Raul.",
  ],
  pacote: [
    "Atropelado pela taxa das blusinhas.",
    "O pacote chegou. A taxa chegou primeiro.",
  ],
};

export function deathQuote(by: DeathBy): string {
  const list = DEATH_QUOTES[by];
  return list[Math.floor(Math.random() * list.length)];
}
