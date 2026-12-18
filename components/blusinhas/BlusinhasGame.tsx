"use client";

import { useEffect, useRef, useState } from "react";
import { H, W, brl, newWorld, type OverReason, type Phase, type Tally } from "./config";
import { update, type Hooks } from "./engine";
import { render } from "./render";
import { OVER_TITLES, overQuote } from "./texts";
import {
  ACHIEVEMENTS,
  ACH_BY_ID,
  BEST_KEY,
  cumulativeUnlocks,
  loadStats,
  loadUnlocked,
  saveStats,
  saveUnlocked,
} from "./achievements";
import { Sfx } from "../shared/sfx";
import Stage, { type PointerControls } from "../shared/Stage";
import AchievementsPanel from "../shared/AchievementsPanel";
import { loadNum, save } from "../shared/storage";

interface Result {
  score: number;
  best: number;
  wave: number;
  reason: OverReason;
  quote: string;
  tally: Tally;
  isRecord: boolean;
  newAch: string[];
}

interface Actions {
  start(): void;
  pointer: PointerControls;
}

export default function BlusinhasGame({ headSrc }: { headSrc: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);

  const sfxRef = useRef<Sfx | null>(null);
  const actionsRef = useRef<Actions>({ start() {}, pointer: { down() {}, move() {}, up() {} } });
  // o Stage recebe um objeto fixo que repassa pro atual
  const pointer = useRef<PointerControls>({
    down: (x) => actionsRef.current.pointer.down(x),
    move: (x) => actionsRef.current.pointer.move(x),
    up: () => actionsRef.current.pointer.up(),
  }).current;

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

    const leao = () => {
      stats.leoes++;
      saveStats(stats);
      cumulativeUnlocks(stats).forEach(unlock);
    };

    const start = () => {
      sfx.ensure();
      const input = world.input;
      world = newWorld();
      // mantém o que está apertado (quem começou segurando o dedo já sai atirando)
      world.input = { ...input };
      runNew = [];
      setResult(null);
      setCopied(false);
      setPhaseBoth("playing");
    };

    const over = (reason: OverReason) => {
      if (phaseNow !== "playing") return;
      world.reason = reason;
      world.deadT = 0;
      world.shake = 12;
      world.flash = 0.6;
      sfx.die();
      setTimeout(() => sfx.sad(), 500);

      stats.runs++;
      saveStats(stats);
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
        wave: world.wave,
        reason,
        quote: overQuote(reason),
        tally: { ...world.tally },
        isRecord,
        newAch: [...runNew],
      });
      setPhaseBoth("over");
    };

    const hooks: Hooks = { sfx, over, unlock, leao };

    /** tocar/apertar fora da partida começa (no fim de jogo, espera a conta aparecer) */
    const tryStart = () => {
      sfx.ensure();
      if (phaseNow === "menu") start();
      else if (phaseNow === "over" && world.deadT > 1) start();
    };

    actionsRef.current = {
      start,
      pointer: {
        down(x) {
          world.input.aimX = x;
          tryStart();
        },
        move(x) {
          world.input.aimX = x;
        },
        up() {
          world.input.aimX = null;
        },
      },
    };
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __blusinhas: unknown }).__blusinhas = { world: () => world };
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

    const isLeft = (c: string) => c === "ArrowLeft" || c === "KeyA";
    const isRight = (c: string) => c === "ArrowRight" || c === "KeyD";
    const isFire = (c: string) => c === "Space" || c === "ArrowUp" || c === "KeyW";
    const onKeyDown = (e: KeyboardEvent) => {
      const onControl = e.target instanceof Element && e.target.closest("button, summary, input, a");
      if (onControl && (e.code === "Space" || e.code === "Enter")) return;
      const c = e.code;
      if (isLeft(c) || isRight(c) || isFire(c)) e.preventDefault();
      if (isLeft(c)) world.input.left = true;
      else if (isRight(c)) world.input.right = true;
      else if (isFire(c)) {
        world.input.fire = true;
        if (!e.repeat) tryStart();
      } else if (c === "Enter") tryStart();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (isLeft(e.code)) world.input.left = false;
      else if (isRight(e.code)) world.input.right = false;
      else if (isFire(e.code)) world.input.fire = false;
    };
    const onBlur = () => {
      world.input = { left: false, right: false, fire: false, aimX: null };
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [headSrc]);

  const toggleMute = () => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  };

  const t = result?.tally;
  const imposto = t ? t.ii + t.icms + t.despacho : 0;
  const pct = t && t.compras > 0 ? Math.round((imposto / t.compras) * 100) : 0;

  const share = async () => {
    if (!result || !t) return;
    const text = `Fiz ${result.score} pontos no TAXA DAS BLUSINHAS 📦🦁 e paguei ${brl(imposto)} de imposto em ${
      t.mordidos
    } pacote${t.mordidos === 1 ? "" : "s"}. Valeu a pena pela democracia. Joga aí:`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Taxa das Blusinhas", text, url });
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
        pointer={pointer}
        label="Jogo Taxa das Blusinhas"
        width={W}
        height={H}
        muted={muted}
        onToggleMute={toggleMute}
      />

      {phase === "over" && result && t ? (
        <div className="panel" aria-live="polite">
          <h2>{OVER_TITLES[result.reason]}</h2>
          <p className="quote">“{result.quote}”</p>
          {result.isRecord && <p className="record">Novo recorde! O Leão também bateu o dele.</p>}
          {result.newAch.length > 0 && (
            <p className="record">
              🏅 Nova{result.newAch.length > 1 ? "s" : ""} conquista{result.newAch.length > 1 ? "s" : ""}:{" "}
              {result.newAch.map((id) => `${ACH_BY_ID[id].icon} ${ACH_BY_ID[id].title}`).join(" · ")}
            </p>
          )}

          <div className="receipt" aria-label="A conta">
            <p className="receipt-head">
              CUPOM FISCAL DA DEMOCRACIA
              <br />
              <small>consumidor: RAUL · CPF na nota: sim, sempre</small>
            </p>
            <dl>
              <div>
                <dt>Pacotes que chegaram inteiros</dt>
                <dd>{t.chegaram}</dd>
              </div>
              <div>
                <dt>Pacotes mordidos pelo Leão</dt>
                <dd>{t.mordidos}</dd>
              </div>
              <div>
                <dt>Valor das compras</dt>
                <dd>{brl(t.compras)}</dd>
              </div>
              <div className="sep" />
              <div>
                <dt>Imposto de importação (20%)</dt>
                <dd>{brl(t.ii)}</dd>
              </div>
              <div>
                <dt>ICMS (17%, por dentro)</dt>
                <dd>{brl(t.icms)}</dd>
              </div>
              <div>
                <dt>Despacho dos Correios</dt>
                <dd>{brl(t.despacho)}</dd>
              </div>
              <div className="sep" />
              <div className="total">
                <dt>TOTAL (IMPOSTO + TAXA)</dt>
                <dd>{brl(imposto)}</dd>
              </div>
              {pct > 0 && (
                <div>
                  <dt>Isso é quanto do que ele comprou</dt>
                  <dd>{pct}%</dd>
                </div>
              )}
            </dl>
            <p className="receipt-sign">Valeu a pena pela democracia.</p>
            <p className="receipt-foot">— Raul, contribuinte orgulhoso</p>
          </div>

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
              <small>Onda</small>
              <b>{result.wave}</b>
            </div>
            <div className="stat">
              <small>Leões derrubados</small>
              <b>{t.leoes}</b>
            </div>
            <div className="stat">
              <small>Boletos pagos no tiro</small>
              <b>{t.boletosPagos}</b>
            </div>
          </div>
          <div className="actions">
            <button className="btn" onClick={() => actionsRef.current.start()}>
              Comprar mais blusinha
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
              <kbd>←</kbd> <kbd>→</kbd> (ou <kbd>A</kbd> <kbd>D</kbd>): andar · <kbd>Espaço</kbd> (segura): atirar
              estrelinha
            </li>
            <li>📱 No celular: segura o dedo na tela. O Raul vai até o dedo e atira sozinho.</li>
            <li>📦 Os pacotes da gringa caem de paraquedas. Se chegarem inteiros, é ponto.</li>
            <li>🦁 Os Leões da Receita mergulham pra morder os pacotes. Cada mordida cobra imposto do seu cartão.</li>
            <li>🧾 Desvie dos boletos que eles jogam (ou acerte com a estrela pra pagar). Três boletos e acabou.</li>
            <li>🤟 FAZ O L dá tiro triplo · ✉️ o 13º devolve um coração.</li>
            <li>👑 A cada 4 ondas vem o Leãozão do Imposto Seletivo.</li>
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
