import type { Metadata } from "next";
import Link from "next/link";
import RaulGame from "@/components/raul/RaulGame";
import { raulHead } from "@/components/hub/heads";

export const metadata: Metadata = {
  title: "Picanha e Cervejinha",
  description: "O Raul correndo atrás da picanha prometida. Ela tá logo ali.",
};

export default function RaulPage() {
  return (
    <main className="page">
      <header className="header">
        <Link href="/" className="back">
          ← Senhores do Redondo
        </Link>
        <h1>
          PICANHA E CERVEJINHA <span>🥩</span>
        </h1>
        <p className="sub">O Raul correndo atrás da picanha prometida. Ela tá logo ali.</p>
      </header>
      <RaulGame headSrc={raulHead()} />
      <footer className="footer">feito pra zoar o Raul · nenhuma picanha foi entregue durante a produção</footer>
    </main>
  );
}
