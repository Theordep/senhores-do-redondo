// Todos os textos da zoeira ficam aqui — edite à vontade
import type { DeathBy, Flavor } from "./config";

export const TACA_TEXTS = [
  "SEM MUNDIAL",
  "Era imaginária 🤡",
  "Cadê a taça?",
  "Palmeiras não tem Mundial",
  "Copa Rio não conta",
  "Quase... só que não",
  "Sumiu, igual sempre",
];

export const MILESTONE_TEXTS = [
  "O garçom tá de olho 👀",
  "Ainda sem Mundial...",
  "Quer ajuda, senhor?",
  "Abre com o dente!",
  "Segura com as duas mãos",
  "Nem o ketchup te respeita",
  "Rasga no picotinho!",
];

/** quando o Tupe pega o power-up */
export const POWERUP_TEXTS = ["O garçom abre pra você!", "Chamou o garçom 🙋", "Deixa que eu abro, senhor"];

/** quando o garçom abre um obstáculo durante a invencibilidade */
export const ABERTO_TEXTS = ["ABERTO! (não por você)", "Valeu, garçom!", "O garçom abriu 🙄", "Fácil assim, ó", "Tá vendo? Abre!"];

export const STAGE_NAMES = ["RESTAURANTE", "ESTÁDIO VAZIO", "SALA DE TROFÉUS VAZIA"];

/** placas no caminho (linha 1|linha 2) */
export const PLACA_TEXTS = ["MUNDIAL|0", "COPA RIO|NÃO CONTA", "ABRA|AQUI", "SÓ COM|GARÇOM", "SACHÊ|FECHADO"];

/** propagandas na beira do campo, na fase do estádio */
export const ADS = ["MUNDIAL? NÃO TEM", "SACHÊ FÁCIL™", "CHAMA O GARÇOM", "COPA RIO NÃO CONTA", "KETCHUP OFICIAL DO VEXAME"];

export const BOSS_INTRO = ["SACHÊ CHEFÃO!", "O CHEFÃO DO KETCHUP CHEGOU"];
export const BOSS_DEFEAT = ["O GARÇOM ABRIU O CHEFÃO!", "CHEFÃO ABERTO (pelo garçom, claro)"];

const DEATH_QUOTES: Record<DeathBy, string[]> = {
  sache: [
    "Precisa de ajuda pra abrir, senhor? — o garçom",
    "Perdeu pro sachê. De novo.",
    "Nem o ketchup, nem o Mundial.",
    "O sachê segue fechado até hoje.",
    "Abre com o dente, Tupe!",
    "Ketchup 1 x 0 Tupe.",
    "Tem que rasgar no picotinho, ó.",
    "Até o garçom ficou com pena.",
  ],
  voador: [
    "Tomou uma sachêzada na cara.",
    "O sachê aprendeu a voar. O Tupe ainda não aprendeu a abrir.",
    "Sachê voador: 1 · Tupe: 0.",
  ],
  garrafa: ["Nem a garrafa ele conseguiu abrir.", "Lacrada. Igual o sachê.", "A tampa venceu. Chama o garçom."],
  placa: ["Leu a placa tarde demais.", "A placa avisou: MUNDIAL 0.", "Bateu na placa. A placa tava certa."],
  conta: ["A conta chegou. E o ketchup nem foi aberto.", "Atropelado pela conta.", "Dividiu a conta com a cara."],
  chefao: ["O Sachê Chefão manda lembranças.", "Perdeu pro chefe final do ketchup.", "O chefão nem precisou se esforçar."],
};

const FLAVOR_QUOTES: Partial<Record<Flavor, string[]>> = {
  mostarda: ["Agora foi a mostarda. Que fase.", "Nem a mostarda ele abre."],
  maionese: ["Perdeu até pra maionese.", "Maionese 1 x 0 Tupe."],
};

export function deathQuote(by: DeathBy, flavor: Flavor): string {
  const flavorPool = FLAVOR_QUOTES[flavor];
  const pool = flavorPool && Math.random() < 0.6 ? flavorPool : DEATH_QUOTES[by];
  return pool[Math.floor(Math.random() * pool.length)];
}
