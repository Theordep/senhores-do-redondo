import Link from "next/link";
import BestBadge from "@/components/hub/BestBadge";
import { publicAsset, raulHead } from "@/components/hub/heads";

interface GameCard {
  href: string;
  title: string;
  who: string;
  tagline: string;
  face: string | null;
  fallback: string;
  bestKey: string;
}

export default function Hub() {
  const games: GameCard[] = [
    {
      href: "/tupe",
      title: "TUPE RUN",
      who: "Tupe",
      tagline: "O ketchup que não abre e o Mundial que não existe.",
      face: "/tupe-head.png",
      fallback: "🍅",
      bestKey: "tupe-run-best",
    },
    {
      href: "/raul",
      title: "PICANHA E CERVEJINHA",
      who: "Raul",
      tagline: "Correndo atrás da picanha prometida. Ela tá logo ali.",
      face: raulHead(),
      fallback: "🥩",
      bestKey: "raul-best",
    },
    {
      href: "/blusinhas",
      title: "TAXA DAS BLUSINHAS",
      who: "Raul",
      tagline: "Defenda as blusinhas do Leão da Receita. Valeu a pena pela democracia.",
      face: raulHead(),
      fallback: "📦",
      bestKey: "blusinhas-best",
    },
    {
      href: "/vitu",
      title: "AWP DO VOVÔ",
      who: "Vitu",
      tagline: "Um tiro, uma reclamação. E o Raul jogando a flash errada.",
      face: publicAsset("vitu-head.png"),
      fallback: "🎯",
      bestKey: "vitu-best",
    },
  ];

  return (
    <main className="page">
      <header className="header">
        <p className="kicker">Minigames oficiais (e nada oficiais)</p>
        <h1>SENHORES DO REDONDO</h1>
        <p className="sub">Escolha qual senhor você quer zoar hoje</p>
      </header>

      <ul className="hub-grid">
        {games.map((g) => (
          <li key={g.href}>
            <Link href={g.href} className="card">
              <span className="card-face">
                {g.face ? <img src={g.face} alt={`Cara do ${g.who}`} width={96} height={96} /> : <span aria-hidden>{g.fallback}</span>}
              </span>
              <span className="card-who">{g.who}</span>
              <span className="card-title">{g.title}</span>
              <span className="card-sub">{g.tagline}</span>
              <BestBadge storageKey={g.bestKey} />
              <span className="card-play">JOGAR ▸</span>
            </Link>
          </li>
        ))}
        <li>
          <div className="card soon" aria-disabled>
            <span className="card-face">
              <span aria-hidden>❓</span>
            </span>
            <span className="card-who">???</span>
            <span className="card-title">EM BREVE</span>
            <span className="card-sub">Próxima vítima em votação no grupo.</span>
          </div>
        </li>
      </ul>

      <footer className="footer">nenhum senhor foi consultado antes da publicação</footer>
    </main>
  );
}
