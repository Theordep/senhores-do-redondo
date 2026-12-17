import Game from "@/components/Game";

export default function Home() {
  return (
    <main className="page">
      <header className="header">
        <p className="kicker">Senhores do Redondo apresenta</p>
        <h1>
          TUPE RUN <span>🍅</span>
        </h1>
        <p className="sub">A saga do ketchup que não abre e do Mundial que não existe</p>
      </header>
      <Game />
      <footer className="footer">feito pra zoar o Tupe · nenhum sachê foi aberto durante a produção</footer>
    </main>
  );
}
