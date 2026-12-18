import type { Metadata } from "next";
import Link from "next/link";
import VituGame from "@/components/vitu/VituGame";
import { publicAsset, raulHead } from "@/components/hub/heads";

export const metadata: Metadata = {
  title: "AWP do Vovô",
  description: "O Vitu, a AWP e o Raul jogando a flash errada. Um tiro, uma reclamação.",
};

export default function VituPage() {
  return (
    <main className="page">
      <header className="header">
        <Link href="/" className="back">
          ← Senhores do Redondo
        </Link>
        <h1>
          AWP DO VOVÔ <span>🎯</span>
        </h1>
        <p className="sub">Um tiro, uma reclamação. E o Raul jogando a flash errada.</p>
      </header>
      <VituGame
        raulSrc={raulHead()}
        vituSrc={publicAsset("vitu-head.png")}
        pedroSrc={publicAsset("pedro-head.png")}
        sarsichaSrc={publicAsset("sarsicha.mp3") ?? publicAsset("para-com-isso-salsicha-meme-made-with-Voicemod.mp3")}
      />
      <footer className="footer">feito pra zoar o Vitu · nenhuma coluna foi poupada durante a produção</footer>
    </main>
  );
}
