import type { Metadata } from "next";
import Link from "next/link";
import TupeGame from "@/components/tupe/TupeGame";

export const metadata: Metadata = {
  title: "Tupe Run",
  description: "A saga do ketchup que não abre e do Mundial que não existe.",
};

export default function TupePage() {
  return (
    <main className="page">
      <header className="header">
        <Link href="/" className="back">
          ← Senhores do Redondo
        </Link>
        <h1>
          TUPE RUN <span>🍅</span>
        </h1>
        <p className="sub">A saga do ketchup que não abre e do Mundial que não existe</p>
      </header>
      <TupeGame />
      <footer className="footer">feito pra zoar o Tupe · nenhum sachê foi aberto durante a produção</footer>
    </main>
  );
}
