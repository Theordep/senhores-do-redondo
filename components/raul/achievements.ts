// Conquistas do Picanha e Cervejinha
import type { AchievementDef } from "../shared/AchievementsPanel";
import { loadJSON, loadList, save } from "../shared/storage";

export const BEST_KEY = "raul-best";
const STATS_KEY = "raul-stats";
const ACH_KEY = "raul-ach";

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "nem-saiu-de-casa", icon: "🛋️", title: "Nem Saiu de Casa", desc: "Morreu nos primeiros 3 segundos." },
  { id: "acem-premium", icon: "🥩", title: "Acém Premium", desc: "Alcançou a picanha pela primeira vez." },
  { id: "em-estudo", icon: "📋", title: "Em Estudo", desc: "Chegou no programa em estudo numa partida só." },
  { id: "faz-o-l", icon: "🤟", title: "Faz o L", desc: "Pegou o power-up do L." },
  { id: "narrativa", icon: "📢", title: "Narrativa", desc: "Rebateu 25 coisas com o L, somando tudo." },
  { id: "contribuinte", icon: "🧾", title: "Contribuinte Exemplar", desc: "Pulou 40 boletos numa partida." },
  { id: "cervejeiro", icon: "🍺", title: "Cervejeiro", desc: "Pegou 100 cervejinhas, somando tudo." },
  { id: "brasilia", icon: "🏛️", title: "Passeio em Brasília", desc: "Chegou na fase de Brasília." },
  { id: "antifa-hipotetico", icon: "👻", title: "Herói da Democracia", desc: "Derrotou 10 fascismos hipotéticos numa partida." },
  { id: "ato", icon: "⭐", title: "Foi no Ato", desc: "Chegou no ato contra o fascismo hipotético." },
  { id: "mil", icon: "💯", title: "Mil e Nenhuma Picanha", desc: "Fez 1000 pontos. Picanhas comidas: 0." },
  { id: "militante", icon: "🚩", title: "Militante", desc: "Jogou 20 partidas. Não desiste nunca." },
];

export const ACH_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export interface Stats {
  runs: number;
  cervejas: number;
  rebatidos: number;
}
export type StatEvent = "cerveja" | "rebatido";

export const loadStats = () => loadJSON<Stats>(STATS_KEY, { runs: 0, cervejas: 0, rebatidos: 0 });
export const saveStats = (s: Stats) => save(STATS_KEY, s);
export const loadUnlocked = () => loadList(ACH_KEY);
export const saveUnlocked = (ids: string[]) => save(ACH_KEY, ids);

export function cumulativeUnlocks(s: Stats): string[] {
  const out: string[] = [];
  if (s.rebatidos >= 25) out.push("narrativa");
  if (s.cervejas >= 100) out.push("cervejeiro");
  if (s.runs >= 20) out.push("militante");
  return out;
}
