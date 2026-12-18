"use client";

import { useEffect, useRef, useState } from "react";
import { H, W, newWorld, type DeathBy, type Phase } from "./config";
import { deathBurst, jump, releaseJump, update, type Hooks } from "./engine";
import { render } from "./render";
import { REVEALS, deathQuote } from "./texts";
import {
  ACHIEVEMENTS,
  ACH_BY_ID,
  BEST_KEY,
  cumulativeUnlocks,
  loadStats,
  loadUnlocked,
  saveStats,
  saveUnlocked,
  type StatEvent,
} from "./achievements";
import { Sfx } from "../shared/sfx";
import Stage from "../shared/Stage";
import AchievementsPanel from "../shared/AchievementsPanel";
import { bindRunnerKeys, type RunnerActions } from "../shared/keyboard";
import { loadNum, save } from "../shared/storage";

interface Result {
  score: number;
  best: number;
  alcancadas: number;
  ultima: string | null;
  cervejas: number;
  boletos: number;
  rebatidos: number;
  fascismos: number;
  quote: string;
  isRecord: boolean;
  newAch: string[];
}

export default function RaulGame({ headSrc }: { headSrc: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);

  const sfxRef = useRef<Sfx | null>(null);
  const actionsRef = useRef<RunnerActions>({ press() {}, release() {}, duck() {}, start() {} });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sfx = new Sfx();
    sfxRef.current = sfx;

    let head: HTMLImageElement | null = null;
    if (headSrc) {
      head = new Image();
      head.src = headSrc;
    }

    const fontVar = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
    const FONT = fontVar ? `${fontVar}, monospace` : "monospace";

    let bestScore = loadNum(BEST_KEY);
    setBest(bestScore);

    const stats = loadStats();
    const unlockedSet = new Set(loadUnlocked());
    setUnlocked([...unlockedSet]);
    let runNew: string[] = [];

    let world = newWorld();
    let phaseNow: Phase = "menu";
    const setPhaseBoth = (p: Phase) => {
      phaseNow = p;
      setPhase(p);
    };

    const unlock = (id: string) => {
      if (unlockedSet.has(id) || !ACH_BY_ID[id]) return;
      unlockedSet.add(id);
      saveUnlocked([...unlockedSet]);
      setUnlocked([...unlockedSet]);
      runNew.push(id);
      world.toasts.push({ icon: ACH_BY_ID[id].icon, title: ACH_BY_ID[id].title, life: 0 });
      sfx.achievement();
    };

    const event = (e: StatEvent) => {
      if (e === "cerveja") stats.cervejas++;
      else stats.rebatidos++;
      saveStats(stats);
      cumulativeUnlocks(stats).forEach(unlock);
    };

    const start = () => {
      sfx.ensure();
      world = newWorld();
      runNew = [];
      setResult(null);
      setCopied(false);
      setPhaseBoth("playing");
    };

    const die = (by: DeathBy) => {
      world.deadT = 0;
      world.shake = 12;
      world.flash = 0.6;
      world.player.duck = false;
      sfx.die();
      deathBurst(world);

      stats.runs++;
      saveStats(stats);
      if (world.runTime < 3) unlock("nem-saiu-de-casa");
      cumulativeUnlocks(stats).forEach(unlock);

      const score = Math.floor(world.score);
      const isRecord = score > bestScore;
      if (isRecord) {
        bestScore = score;
        save(BEST_KEY, String(score));
        setBest(score);
      }
      setResult({
        score,
        best: bestScore,
        alcancadas: world.alcancadas,
        ultima: world.ultimaRevelacao >= 0 ? REVEALS[world.ultimaRevelacao].label : null,
        cervejas: world.cervejas,
        boletos: world.boletos,
        rebatidos: world.rebatidos,
        fascismos: world.fascismos,
        quote: deathQuote(by),
        isRecord,
        newAch: [...runNew],
      });
      setPhaseBoth("over");
    };

    const hooks: Hooks = { sfx, die, unlock, event };

    const press = () => {
      sfx.ensure();
      if (phaseNow === "menu") return start();
      if (phaseNow === "over") {
        if (world.deadT > 0.8) start();
        return;
      }
      jump(world, sfx);
    };
    const release = () => {
      if (phaseNow === "playing") releaseJump(world);
      else world.holdJump = false;
    };
    const duck = (on: boolean) => {
      world.holdDuck = on;
    };

    actionsRef.current = { press, release, duck, start };
    if (process.env.NODE_ENV !== "production") {
      // atalho de debug só no `npm run dev`
      (window as unknown as { __raul: unknown }).__raul = { world: () => world };
    }

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      update(world, dt, phaseNow, hooks);
      render(ctx, canvas, world, phaseNow, { head, font: FONT, best: bestScore });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const unbindKeys = bindRunnerKeys(
      actionsRef.current,
      () => phaseNow === "playing",
      () => {
        world.holdDuck = false;
        world.holdJump = false;
      }
    );

    return () => {
      cancelAnimationFrame(raf);
      unbindKeys();
    };
  }, [headSrc]);

  const toggleMute = () => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  };

  const share = async () => {
    if (!result) return;
    const text = `Fiz ${result.score} pontos no PICANHA E CERVEJINHA 🥩🍺 e a picanha virou ${
      result.ultima ? result.ultima.toLowerCase() : "promessa"
    }${
      result.fascismos > 0 ? `, mas derrotei ${result.fascismos} fascismo${result.fascismos > 1 ? "s" : ""} hipotético${result.fascismos > 1 ? "s" : ""}` : ""
    }. Picanhas comidas: 0. Joga aí:`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Picanha e Cervejinha", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      /* cancelou */
    }
  };

  return (
    <section>
      <Stage
        canvasRef={canvasRef}
        actionsRef={actionsRef}
        label="Jogo Picanha e Cervejinha"
        width={W}
        height={H}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {phase === "over" && result ? (
        <div className="panel" aria-live="polite">
          <h2>A PICANHA FICOU PRO PRÓXIMO MANDATO</h2>
          <p className="quote">“{result.quote}”</p>
          {result.isRecord && <p className="record">Novo recorde! A picanha continua em estudo.</p>}
          {result.newAch.length > 0 && (
            <p className="record">
              🏅 Nova{result.newAch.length > 1 ? "s" : ""} conquista{result.newAch.length > 1 ? "s" : ""}:{" "}
              {result.newAch.map((id) => `${ACH_BY_ID[id].icon} ${ACH_BY_ID[id].title}`).join(" · ")}
            </p>
          )}
          <div className="stats">
            <div className="stat">
              <small>Pontos</small>
              <b>{result.score}</b>
            </div>
            <div className="stat">
              <small>Recorde</small>
              <b>{result.best}</b>
            </div>
            <div className="stat">
              <small>Picanhas comidas</small>
              <b>0</b>
            </div>
            <div className="stat">
              <small>Promessas alcançadas</small>
              <b>{result.alcancadas}</b>
            </div>
            {result.ultima && (
              <div className="stat">
                <small>O que veio no lugar</small>
                <b>{result.ultima}</b>
              </div>
            )}
            <div className="stat">
              <small>Cervejinhas</small>
              <b>{result.cervejas}</b>
            </div>
            <div className="stat">
              <small>Boletos pulados</small>
              <b>{result.boletos}</b>
            </div>
            {result.fascismos > 0 && (
              <div className="stat">
                <small>Fascismos hipotéticos derrotados</small>
                <b>{result.fascismos}</b>
              </div>
            )}
            {result.rebatidos > 0 && (
              <div className="stat">
                <small>&quot;É fake news!&quot; gritados</small>
                <b>{result.rebatidos}</b>
              </div>
            )}
          </div>
          <div className="actions">
            <button className="btn" onClick={() => actionsRef.current.start()}>
              Correr atrás de novo
            </button>
            <button className="btn secondary" onClick={share}>
              {copied ? "Copiado! Cola no grupo" : "Mandar no grupo"}
            </button>
          </div>
        </div>
      ) : (
        <div className="panel">
          <h2>COMO JOGAR</h2>
          <ul className="controls">
            <li>
              <kbd>Espaço</kbd> / <kbd>↑</kbd> ou toque na tela: pular (segura pra pular mais alto)
            </li>
            <li>
              <kbd>↓</kbd> ou deslize pra baixo / botão ⬇: abaixar (no ar, cai mais rápido)
            </li>
            <li>🥩 A picanha prometida flutua lá na frente. Pegue cervejinhas e desvie das coisas pra chegar perto.</li>
            <li>💨 Quando você chega perto, ela foge. Uma hora ela deixa... e vira outra coisa.</li>
            <li>🧾 Pule os boletos e os impostos novos. Abaixe pro Leão da Receita e pros pacotes taxados.</li>
            <li>🤟 Pegue o FAZ O L no ar: por alguns segundos tudo que encostar é fake news.</li>
            <li>👻 Encoste no FASCISMO HIPOTÉTICO pra salvar a democracia. Ele nunca machuca ninguém (porque não existe).</li>
            <li>🏛️ O cenário muda: churrasco sem picanha → açougue → Brasília → ato contra o fascismo hipotético.</li>
          </ul>
          {best > 0 && (
            <p style={{ marginTop: 12 }}>
              Seu recorde: <b>{best}</b>
            </p>
          )}
        </div>
      )}

      <AchievementsPanel list={ACHIEVEMENTS} unlocked={unlocked} />
    </section>
  );
}
