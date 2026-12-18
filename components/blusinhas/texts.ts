// Textos do Taxa das Blusinhas
import type { OverReason } from "./config";

/** o que vem dentro dos pacotes da gringa (tudo abaixo dos 50 dólares, claro) */
export const ITEMS: { name: string; price: number }[] = [
  { name: "BLUSINHA", price: 29.9 },
  { name: "CAPINHA", price: 12.9 },
  { name: "FONE", price: 49.9 },
  { name: "12 PARES DE MEIA", price: 39.9 },
  { name: "TÊNIS NAIQUE", price: 89.9 },
  { name: "CARREGADOR", price: 24.9 },
  { name: "LUMINÁRIA DE LUA", price: 45.9 },
  { name: "PRESENTE DAS CRIANÇAS", price: 59.9 },
  { name: "BLUSINHA DA PATROA", price: 34.9 },
  { name: "CAMISA VERMELHA", price: 27.9 },
];

/** nome de cada onda: a taxa nova da vez */
export const WAVE_NAMES = [
  "TAXA DAS BLUSINHAS",
  "IMPOSTO DO PECADO",
  "TAXA DA TAXA",
  "IOF DE NOVO",
  "CONTRIBUIÇÃO TEMPORÁRIA (PRA SEMPRE)",
  "TAXA DO PIX (É FAKE NEWS)",
  "REFORMA TRIBUTÁRIA FASE 37",
];

export const BOSS_NAME = "LEÃOZÃO DA RECEITA";
export const BOSS_SUB = "IMPOSTO SELETIVO";

export const BITE_TEXTS = ["NHAC!", "MORDIDA!", "TAXADO!", "É PELA DEMOCRACIA!", "TÁ DECLARADO?"];

export const HIT_TEXTS = ["BOLETO VENCIDO!", "JUROS!", "NOME NO SERASA!", "CHEQUE ESPECIAL!", "MULTA E JUROS!"];

export const DELIVER_TEXTS = ["CHEGOU!", "SEM TAXA!", "LIBERADO!", "PASSOU!"];

/** o Raul se justificando por atirar no Leão do governo dele */
export const KILL_TEXTS = [
  "ESSE LEÃO É DO GOVERNO ANTERIOR!",
  "ESSE NÃO É O NOSSO LEÃO!",
  "LEÃO GOLPISTA!",
  "ESSE AÍ É INFILTRADO!",
  "LEÃO BOLSONARISTA!",
];

export const BOSS_KILL = "DERRUBEI O IMPOSTO SELETIVO! (ele volta semana que vem)";

export const OVER_TITLES: Record<OverReason, string> = {
  cartao: "O CARTÃO ESTOUROU",
  boleto: "SOTERRADO DE BOLETO",
};

export const OVER_QUOTES: Record<OverReason, string[]> = {
  cartao: [
    "Comprou uma blusinha de 29,90 e pagou uma de 60.",
    "O limite acabou. O imposto não.",
    "O cartão estourou, mas a arrecadação bateu recorde.",
  ],
  boleto: [
    "Morreu de boleto antes da blusinha chegar.",
    "O Leão nem precisou morder. O boleto resolveu.",
    "Três boletos e o Raul foi pro Serasa.",
  ],
};

export function overQuote(r: OverReason) {
  const list = OVER_QUOTES[r];
  return list[Math.floor(Math.random() * list.length)];
}
