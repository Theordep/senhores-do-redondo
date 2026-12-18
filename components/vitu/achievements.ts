// Conquistas do AWP do Vovô
import type { AchievementDef } from "../shared/AchievementsPanel";
import { loadJSON, loadList, save } from "../shared/storage";

export const BEST_KEY = "vitu-best";
const STATS_KEY = "vitu-stats";
const ACH_KEY = "vitu-ach";

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "headshot", icon: "🎯", title: "No Meu Tempo Era Assim", desc: "Primeiro headshot." },
  { id: "noscope", icon: "😎", title: "No Scope do Vovô", desc: "Matou sem mirar." },
  { id: "flash-cancelada", icon: "🔦", title: "Flash Cancelada", desc: "Derrubou o Raul antes de ele soltar a flash." },
  { id: "cego", icon: "😵", title: "Cego de Flash", desc: "Ficou 10 segundos cego numa partida. Obrigado, Raul." },
  { id: "sarsicha", icon: "🐶", title: "Sarsicha Abatido", desc: "Derrotou o chefão do soundboard." },
  { id: "costas", icon: "🦴", title: "Minhas Costas", desc: "Teve dor nas costas 3 vezes numa partida." },
  { id: "carregado", icon: "🏋️", title: "Foi Carregado", desc: "A melhor do time fez 5 abates numa partida." },
  { id: "round-10", icon: "👴", title: "Veterano do 1.6", desc: "Chegou no round 10." },
  { id: "anti-troll", icon: "🧌", title: "Anti-Troll", desc: "Derrubou 50 Pedros, somando tudo." },
];

export const ACH_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export interface Stats {
  runs: number;
  pedros: number;
}

export const loadStats = () => loadJSON<Stats>(STATS_KEY, { runs: 0, pedros: 0 });
export const saveStats = (s: Stats) => save(STATS_KEY, s);
export const loadUnlocked = () => loadList(ACH_KEY);
export const saveUnlocked = (ids: string[]) => save(ACH_KEY, ids);

export function cumulativeUnlocks(s: Stats): string[] {
  return s.pedros >= 50 ? ["anti-troll"] : [];
}
