// Conquistas bobas + estatísticas acumuladas (salvas no navegador de cada um)

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  desc: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "nem-esquentou", icon: "⏱️", title: "Nem esquentou", desc: "Morreu nos primeiros 3 segundos." },
  { id: "maos-de-alface", icon: "🥬", title: "Mãos de alface", desc: "Pulou 50 sachês numa partida sem abrir nenhum." },
  { id: "colecionador-de-nada", icon: "🫥", title: "Colecionador de nada", desc: "Viu 10 taças do Mundial sumirem." },
  { id: "quase-mundial", icon: "🤏", title: "Quase Mundial", desc: "Pulou pra pegar a taça. Ela não existe." },
  { id: "chama-o-garcom", icon: "🙋", title: "Chama o garçom", desc: "Pegou o power-up do garçom." },
  { id: "fregues", icon: "🤵", title: "Freguês da casa", desc: "Chamou o garçom 10 vezes." },
  { id: "finalmente-aberto", icon: "🍅", title: "Finalmente aberto", desc: "25 sachês abertos (pelo garçom, claro)." },
  { id: "chefao", icon: "👑", title: "Derrubou o chefão", desc: "Sobreviveu ao Sachê Chefão." },
  { id: "estadio", icon: "🏟️", title: "Estádio vazio", desc: "Chegou na fase do estádio." },
  { id: "sala-vazia", icon: "🏛️", title: "Sala de troféus vazia", desc: "Chegou na sala de troféus. Tá vazia, claro." },
  { id: "mil", icon: "💯", title: "Mil pontos, zero Mundiais", desc: "Fez 1000 pontos numa partida." },
  { id: "insistente", icon: "🔁", title: "Insistente", desc: "Jogou 20 partidas. O sachê continua fechado." },
];

export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a])) as Record<string, Achievement>;

export interface Stats {
  runs: number;
  tacas: number;
  garcons: number;
  abertos: number;
  chefoes: number;
}

export type StatEvent = "taca" | "garcom" | "aberto" | "chefao";

const STATS_KEY = "tupe-run-stats";
const ACH_KEY = "tupe-run-ach";

export function loadStats(): Stats {
  const base: Stats = { runs: 0, tacas: 0, garcons: 0, abertos: 0, chefoes: 0 };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(STATS_KEY) || "{}") };
  } catch {
    return base;
  }
}

export function saveStats(s: Stats) {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(s));
  } catch {
    /* sem storage */
  }
}

export function loadUnlocked(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(ACH_KEY) || "[]");
    return Array.isArray(v) ? v.filter((id) => typeof id === "string" && id in ACH_BY_ID) : [];
  } catch {
    return [];
  }
}

export function saveUnlocked(ids: string[]) {
  try {
    localStorage.setItem(ACH_KEY, JSON.stringify(ids));
  } catch {
    /* sem storage */
  }
}

/** conquistas que dependem de estatísticas acumuladas */
export function cumulativeUnlocks(s: Stats): string[] {
  const ids: string[] = [];
  if (s.tacas >= 10) ids.push("colecionador-de-nada");
  if (s.garcons >= 10) ids.push("fregues");
  if (s.abertos >= 25) ids.push("finalmente-aberto");
  if (s.runs >= 20) ids.push("insistente");
  return ids;
}
