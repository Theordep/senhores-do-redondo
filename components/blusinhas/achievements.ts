// Conquistas do Taxa das Blusinhas
import type { AchievementDef } from "../shared/AchievementsPanel";
import { loadJSON, loadList, save } from "../shared/storage";

export const BEST_KEY = "blusinhas-best";
const STATS_KEY = "blusinhas-stats";
const ACH_KEY = "blusinhas-ach";

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "primeira-mordida", icon: "🦁", title: "Primeira Mordida", desc: "O Leão mordeu a primeira blusinha." },
  { id: "remessa-conforme", icon: "📦", title: "Remessa Conforme", desc: "15 pacotes seguidos chegaram sem mordida." },
  { id: "governo-anterior", icon: "🎯", title: "Era do Governo Anterior", desc: "Derrubou 100 leões, somando tudo." },
  { id: "leaozao", icon: "👑", title: "Imposto Seletivo", desc: "Derrubou o Leãozão da Receita." },
  { id: "contribuinte-vip", icon: "💸", title: "Contribuinte VIP", desc: "Pagou mais de R$ 200 de imposto numa partida." },
  { id: "cartao-estourado", icon: "💳", title: "Cartão Estourado", desc: "Perdeu porque o limite acabou." },
  { id: "decimo-terceiro", icon: "✉️", title: "Caiu o 13º", desc: "Pegou o 13º salário no ar." },
  { id: "onda-6", icon: "🌊", title: "Reforma Tributária", desc: "Chegou na onda 6." },
];

export const ACH_BY_ID: Record<string, AchievementDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export interface Stats {
  runs: number;
  leoes: number;
}

export const loadStats = () => loadJSON<Stats>(STATS_KEY, { runs: 0, leoes: 0 });
export const saveStats = (s: Stats) => save(STATS_KEY, s);
export const loadUnlocked = () => loadList(ACH_KEY);
export const saveUnlocked = (ids: string[]) => save(ACH_KEY, ids);

export function cumulativeUnlocks(s: Stats): string[] {
  return s.leoes >= 100 ? ["governo-anterior"] : [];
}
