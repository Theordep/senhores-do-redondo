"use client";

import { useEffect, useRef, useState } from "react";
import { H, W, newWorld, type DeathBy, type Flavor, type Phase } from "./config";
import { deathBurst, jump, releaseJump, update, type Hooks } from "./engine";
import { render } from "./render";
import { Sfx } from "../shared/sfx";
import Stage from "../shared/Stage";
import AchievementsPanel from "../shared/AchievementsPanel";
import { bindRunnerKeys, type RunnerActions } from "../shared/keyboard";
import { deathQuote } from "./texts";
import {
  ACHIEVEMENTS,
  ACH_BY_ID,
  cumulativeUnlocks,
  loadStats,
  loadUnlocked,
  saveStats,
  saveUnlocked,
  type StatEvent,
  type Stats,
} from "./achievements";

interface Result {
  score: number;
  best: number;
  tacas: number;
  saches: number;
  abertos: number;
  chefoes: number;
  quote: string;
  isRecord: boolean;
  newAch: string[];
}

const STAT_KEY: Record<StatEvent, keyof Stats> = {
  taca: "tacas",
  garcom: "garcons",
  aberto: "abertos",
  chefao: "chefoes",
};

export default function TupeGame() {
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

    const head = new Image();
    head.src = "/tupe-head.png";

    const fontVar = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
    const FONT = fontVar ? `${fontVar}, monospace` : "monospace";

    let bestScore = 0;
    try {
      bestScore = Number(localStorage.getItem("tupe-run-best") || 0) || 0;
    } catch {
      /* sem storage */
    }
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
      stats[STAT_KEY[e]]++;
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

    const die = (by: DeathBy, flavor: Flavor) => {
      world.deadT = 0;
      world.shake = 12;
      world.flash = 0.6;
      world.player.duck = false;
      sfx.die();
      deathBurst(world);

      stats.runs++;
      saveStats(stats);
      if (world.runTime < 3) unlock("nem-esquentou");
      cumulativeUnlocks(stats).forEach(unlock);

      const score = Math.floor(world.score);
      const isRecord = score > bestScore;
      if (isRecord) {
        bestScore = score;
        try {
          localStorage.setItem("tupe-run-best", String(score));
        } catch {
          /* ignore */
        }
        setBest(score);
      }
      setResult({
        score,
        best: bestScore,
        tacas: world.tacas,
        saches: world.sachesPulados,
        abertos: world.abertos,
        chefoes: world.bossesBeaten,
        quote: deathQuote(by, flavor),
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
      (window as unknown as { __tupe: unknown }).__tupe = { world: () => world };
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
  }, []);

  const toggleMute = () => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  };

  const share = async () => {
    if (!result) return;
    const text = `Fiz ${result.score} pontos no TUPE RUN 🍅 e o sachê continua fechado. Mundiais: 0. Joga aí:`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Tupe Run", text, url });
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
        label="Jogo Tupe Run"
        width={W}
        height={H}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {phase === "over" && result ? (
        <div className="panel" aria-live="polite">
          <h2>O GARÇOM TEVE QUE AJUDAR</h2>
          <p className="quote">“{result.quote}”</p>
          {result.isRecord && <p className="record">Novo recorde! Ainda assim, o sachê venceu.</p>}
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
              <small>Mundiais conquistados</small>
              <b>0</b>
            </div>
            <div className="stat">
              <small>Taças que sumiram</small>
              <b>{result.tacas}</b>
            </div>
            <div className="stat">
              <small>Sachês que ele não abriu</small>
              <b>{result.saches}</b>
            </div>
            <div className="stat">
              <small>Abertos pelo garçom</small>
              <b>{result.abertos}</b>
            </div>
            {result.chefoes > 0 && (
              <div className="stat">
                <small>Chefões derrubados</small>
                <b>{result.chefoes}</b>
              </div>
            )}
          </div>
          <div className="actions">
            <button className="btn" onClick={() => actionsRef.current.start()}>
              Tentar abrir de novo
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
            <li>🍅 Sachês gigantes de ketchup (e mostarda, e maionese), fechados. Pule.</li>
            <li>🪽 Depois de um tempo eles voam, e a conta do restaurante também. Abaixe.</li>
            <li>🏆 A taça do Mundial some quando você chega perto. Ela é imaginária.</li>
            <li>🤵 Pegue o garçom no ar: por alguns segundos ele abre tudo pra você.</li>
            <li>👑 A cada 1000 pontos chega o Sachê Chefão. Desvie de tudo que ele jogar.</li>
            <li>🏟️ O cenário muda: restaurante → estádio vazio → sala de troféus vazia.</li>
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
