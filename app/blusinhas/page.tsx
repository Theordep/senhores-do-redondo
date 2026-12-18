import type { Metadata } from "next";
import Link from "next/link";
import BlusinhasGame from "@/components/blusinhas/BlusinhasGame";
import { raulHead } from "@/components/hub/heads";

export const metadata: Metadata = {
  title: "Taxa das Blusinhas",
  description: "O Raul defendendo as blusinhas do Leão da Receita. Valeu a pena pela democracia.",
};

export default function BlusinhasPage() {
  return (
    <main className="page">
      <header className="header">
        <Link href="/" className="back">
          ← Senhores do Redondo
        </Link>
        <h1>
          TAXA DAS BLUSINHAS <span>📦</span>
        </h1>
        <p className="sub">O Raul defendendo as blusinhas do Leão da Receita.</p>
      </header>
      <BlusinhasGame headSrc={raulHead()} />
      <footer className="footer">feito pra zoar o Raul · nenhuma blusinha foi taxada durante a produção (mentira)</footer>
    </main>
  );
}
