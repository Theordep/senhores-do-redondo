"use client";

import { useEffect, useRef, useState } from "react";
import { RH, RW, newWorld, type Phase, type Tally } from "./config";
import { startReload, toggleScope, update, type Hooks } from "./engine";
import { render } from "./render";
import { makeTextures, type Heads } from "./textures";
import { OVER_QUOTES } from "./texts";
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
import Stage from "../shared/Stage";
import AchievementsPanel from "../shared/AchievementsPanel";
import { loadNum, save } from "../shared/storage";

interface Props {
  raulSrc: string | null;
  vituSrc: string | null;
  pedroSrc: string | null;
  /** áudio do grito do chefão (public/sarsicha.mp3 ou o meme que estiver em public/) */
  sarsichaSrc: string | null;
}

interface Result {
  score: number;
  best: number;
  round: number;
  quote: string;
  tally: Tally;
  isRecord: boolean;
  newAch: string[];
}

interface PadActions {
  fire(): void;
  scope(): void;
  crouch(on: boolean): void;
  smoke(): void;
}

const SENS = 0.0024;

export default function VituGame({ raulSrc, vituSrc, pedroSrc, sarsichaSrc }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("menu");
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(0);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const sfxRef = useRef<Sfx | null>(null);
  const padRef = useRef<PadActions>({ fire() {}, scope() {}, crouch() {}, smoke() {} });
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const sfx = new Sfx();
    sfxRef.current = sfx;
    const touch = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

    const fontVar = getComputedStyle(document.documentElement).getPropertyValue("--font-pixel").trim();
    const FONT = fontVar ? `${fontVar}, monospace` : "monospace";
    const tex = makeTextures();

    let headsVersion = 0;
    const loadHead = (src: string | null) => {
      if (!src) return null;
      const img = new Image();
      img.onload = () => headsVersion++;
      img.src = src;
      return img;
    };
    const heads: Heads = { raul: loadHead(raulSrc), vitu: loadHead(vituSrc), pedro: loadHead(pedroSrc) };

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

    // a voz do chefão: gravação, se tiver; senão a voz do navegador
    let sarsichaAudio: HTMLAudioElement | null = null;
    if (sarsichaSrc) sarsichaAudio = new Audio(sarsichaSrc);
    const sarsicha = () => {
      if (sfx.muted) return;
      try {
        if (sarsichaAudio) {
          // o áudio é longo: só recomeça quando o anterior terminar
          if (!sarsichaAudio.paused && !sarsichaAudio.ended) return;
          sarsichaAudio.currentTime = 0;
          void sarsichaAudio.play().catch(() => {});
          return;
        }
        if (!("speechSynthesis" in window)) return;
        const u = new SpeechSynthesisUtterance("Sarsicha!");
        u.lang = "pt-BR";
        u.pitch = 2;
        u.rate = 1.25;
        u.volume = 0.9;
        const pt = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("pt"));
        if (pt) u.voice = pt;
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } catch {
        /* sem voz, sem problema */
      }
    };

    const over = () => {
      if (phaseNow !== "playing") return;
      world.deadT = 0;
      sfx.die();
      setTimeout(() => sfx.sad(), 400);
      if (document.pointerLockElement) document.exitPointerLock();
      stats.runs++;
      saveStats(stats);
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
        round: world.round,
        quote: OVER_QUOTES[Math.floor(Math.random() * OVER_QUOTES.length)],
        tally: { ...world.tally },
        isRecord,
        newAch: [...runNew],
      });
      setPhaseBoth("over");
    };

    const hooks: Hooks = {
      sfx,
      over,
      unlock,
      sarsicha,
      pedro: () => {
        stats.pedros++;
        saveStats(stats);
        cumulativeUnlocks(stats).forEach(unlock);
      },
    };

    const lock = () => {
      if (touch) return;
      try {
        const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        p?.catch?.(() => {});
      } catch {
        /* navegador sem trava do mouse: dá pra girar com as setas ou arrastando */
      }
    };

    const start = () => {
      sfx.ensure();
      world = newWorld();
      runNew = [];
      setResult(null);
      setCopied(false);
      setPhaseBoth("playing");
      lock();
    };
    startRef.current = start;

    /** clique/toque fora da partida */
    const tryStart = () => {
      sfx.ensure();
      if (phaseNow === "menu") start();
      else if (phaseNow === "over" && world.deadT > 1) start();
      else if (phaseNow === "paused") {
        setPhaseBoth("playing");
        lock();
      }
    };

    padRef.current = {
      fire: () => {
        if (phaseNow === "playing") world.input.fire = true;
        else tryStart();
      },
      scope: () => {
        if (phaseNow === "playing") toggleScope(world, hooks);
      },
      crouch: (on) => {
        touchCrouch = on;
      },
      smoke: () => {
        if (phaseNow === "playing") world.input.smoke = true;
      },
    };

    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __vitu: unknown }).__vitu = { world: () => world, hooks };
    }

    // ---------------- teclado ----------------
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const onControl = e.target instanceof Element && e.target.closest("button, summary, input, a");
      if (onControl && (e.code === "Space" || e.code === "Enter")) return;
      const game = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "KeyC"];
      if (game.includes(e.code) && phaseNow === "playing") e.preventDefault();
      keys.add(e.code);
      if (e.repeat) return;
      if (phaseNow !== "playing") {
        if (e.code === "Enter" || e.code === "Space") {
          e.preventDefault();
          tryStart();
        }
        return;
      }
      if (e.code === "Space") world.input.fire = true;
      else if (e.code === "KeyE") toggleScope(world, hooks);
      else if (e.code === "KeyR") startReload(world, hooks);
      else if (e.code === "KeyF") world.input.smoke = true;
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => {
      keys.clear();
      touchCrouch = false;
      joy = null;
      lookId = null;
    };

    // ---------------- mouse e toque ----------------
    let touchCrouch = false;
    let joy: { id: number; x0: number; y0: number; dx: number; dy: number } | null = null;
    let lookId: number | null = null;
    let lookX = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        e.preventDefault();
        if (phaseNow !== "playing") {
          tryStart();
          return;
        }
        const rect = canvas.getBoundingClientRect();
        if (e.clientX - rect.left < rect.width * 0.45 && !joy) {
          joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
        } else if (lookId === null) {
          lookId = e.pointerId;
          lookX = e.clientX;
        }
        return;
      }
      if (phaseNow !== "playing") {
        tryStart();
        return;
      }
      if (!document.pointerLockElement) {
        lock();
        return;
      }
      if (e.button === 0) world.input.fire = true;
      else if (e.button === 2) toggleScope(world, hooks);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        if (joy && e.pointerId === joy.id) {
          joy.dx = e.clientX - joy.x0;
          joy.dy = e.clientY - joy.y0;
        } else if (e.pointerId === lookId) {
          world.input.look += (e.clientX - lookX) * 0.007 * (world.scoped ? 0.3 : 1);
          lookX = e.clientX;
        }
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (joy && e.pointerId === joy.id) joy = null;
      if (e.pointerId === lookId) lookId = null;
    };
    const onMouseMove = (e: MouseEvent) => {
      if (phaseNow !== "playing") return;
      if (document.pointerLockElement === canvas) {
        world.input.look += e.movementX * SENS * (world.scoped ? 0.28 : 1);
      }
    };
    const onLockChange = () => {
      if (!document.pointerLockElement && phaseNow === "playing" && !touch) setPhaseBoth("paused");
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("pointerlockchange", onLockChange);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    // ---------------- loop ----------------
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const inp = world.input;
      const k = (c: string) => (keys.has(c) ? 1 : 0);
      inp.fwd = k("KeyW") + k("ArrowUp") - k("KeyS") - k("ArrowDown");
      inp.side = k("KeyD") - k("KeyA");
      inp.turn = k("ArrowRight") - k("ArrowLeft");
      inp.crouch = keys.has("KeyC") || touchCrouch;
      if (joy) {
        inp.fwd = Math.max(-1, Math.min(1, -joy.dy / 35));
        inp.side = Math.max(-1, Math.min(1, joy.dx / 35));
        if (Math.abs(inp.fwd) < 0.2) inp.fwd = 0;
        if (Math.abs(inp.side) < 0.2) inp.side = 0;
      }
      update(world, dt, phaseNow, hooks);
      render(ctx, world, phaseNow, { font: FONT, best: bestScore, tex, heads, headsVersion, touch });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onLockChange);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      sarsichaAudio?.pause();
      try {
        speechSynthesis.cancel();
      } catch {
        /* nada */
      }
    };
  }, [raulSrc, vituSrc, pedroSrc, sarsichaSrc]);

  const toggleMute = () => {
    const sfx = sfxRef.current;
    if (!sfx) return;
    sfx.muted = !sfx.muted;
    setMuted(sfx.muted);
  };

  const t = result?.tally;
  const precisao = t && t.tiros > 0 ? Math.round((t.acertos / t.tiros) * 100) : 0;

  const share = async () => {
    if (!result || !t) return;
    const text = `Fiz ${result.score} pontos no AWP DO VOVÔ 🎯👴, cheguei no round ${result.round} e tomei ${
      t.flashesTomadas
    } flash${t.flashesTomadas === 1 ? "" : "es"} do Raul. Joga aí:`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "AWP do Vovô", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
    } catch {
      /* cancelou */
    }
  };

  const hold = (on: boolean) => (e: React.PointerEvent) => {
    e.preventDefault();
    padRef.current.crouch(on);
  };

  return (
    <section>
      <Stage
        canvasRef={canvasRef}
        className="fps"
        label="Jogo AWP do Vovô"
        width={RW}
        height={RH}
        muted={muted}
        onToggleMute={toggleMute}
      >
        <div className="fps-pad">
          <button aria-label="Fumar um" onPointerDown={(e) => (e.preventDefault(), padRef.current.smoke())}>
            🚬
          </button>
          <button aria-label="Luneta" onPointerDown={(e) => (e.preventDefault(), padRef.current.scope())}>
            🔭
          </button>
          <button
            aria-label="Agachar"
            onPointerDown={hold(true)}
            onPointerUp={hold(false)}
            onPointerLeave={hold(false)}
            onPointerCancel={hold(false)}
          >
            ⬇
          </button>
          <button className="fire" aria-label="Atirar" onPointerDown={(e) => (e.preventDefault(), padRef.current.fire())}>
            🎯
          </button>
        </div>
      </Stage>

      {phase === "over" && result && t ? (
        <div className="panel" aria-live="polite">
          <h2>VITU QUITOU DO DISCORD</h2>
          <p className="quote">“{result.quote}”</p>
          {result.isRecord && <p className="record">Novo recorde! O Vitu falou que no tempo dele era mais.</p>}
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
              <small>Round</small>
              <b>{result.round}</b>
            </div>
            <div className="stat">
              <small>Abates</small>
              <b>{t.kills}</b>
            </div>
            <div className="stat">
              <small>Headshots</small>
              <b>{t.headshots}</b>
            </div>
            <div className="stat">
              <small>Precisão</small>
              <b>{precisao}%</b>
            </div>
            <div className="stat">
              <small>Flashes do Raul tomadas</small>
              <b>{t.flashesTomadas}</b>
            </div>
            <div className="stat">
              <small>Tempo cego</small>
              <b>{t.cegoSeg.toFixed(1)}s</b>
            </div>
            <div className="stat">
              <small>Pedros derrubados</small>
              <b>{t.pedros}</b>
            </div>
            <div className="stat">
              <small>Calls erradas ouvidas</small>
              <b>{t.calls}</b>
            </div>
            <div className="stat">
              <small>&quot;Dropa uma arma aí&quot;</small>
              <b>{t.drops}</b>
            </div>
            <div className="stat">
              <small>Dores nas costas</small>
              <b>{t.costas}</b>
            </div>
            <div className="stat">
              <small>Cigarros fumados</small>
              <b>{t.cigarros}</b>
            </div>
            {t.verdinhos > 0 && (
              <div className="stat">
                <small>Verdinhos</small>
                <b>{t.verdinhos}</b>
              </div>
            )}
            {t.noscopes > 0 && (
              <div className="stat">
                <small>No scopes</small>
                <b>{t.noscopes}</b>
              </div>
            )}
            {t.minaKills > 0 && (
              <div className="stat">
                <small>Abates da Melhor do Time</small>
                <b>{t.minaKills}</b>
              </div>
            )}
            {t.tks > 0 && (
              <div className="stat">
                <small>TKs</small>
                <b>{t.tks}</b>
              </div>
            )}
          </div>
          <div className="actions">
            <button className="btn" onClick={() => startRef.current()}>
              Chamar o Vitu de volta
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
              <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> anda · mouse mira · <kbd>clique</kbd> atira ·{" "}
              <kbd>botão direito</kbd> (ou <kbd>E</kbd>) luneta · <kbd>R</kbd> recarrega · <kbd>C</kbd> agacha ·{" "}
              <kbd>F</kbd> fuma um · <kbd>Esc</kbd> pausa
            </li>
            <li>📱 No celular: lado esquerdo anda, lado direito olha, botões pra atirar, luneta e agachar.</li>
            <li>🎯 AWP: um tiro e acabou. Na luneta a mira treme, e treme mais quanto mais ranzinza o Vitu estiver.</li>
            <li>🧘 Agachado treme menos, mas segura demais e vem a dor nas costas.</li>
            <li>🥤 Whey e frango com batata-doce acalmam o Vitu. Se o ranzinza chegar em 100%, ele quita.</li>
            <li>
              🚬 <kbd>F</kbd> fuma um cigarrinho: acalma, mas por uns segundos ele não atira. Tem também o verdinho
              escondido no mapa, que dá uma brisa.
            </li>
            <li>
              🔦 O <b>Raul</b> joga flash errada de trás da parede: vire a cara quando aparecer &quot;FLASH SAINDO!&quot;.
            </li>
            <li>🧌 O <b>Pedro</b> chega trollando com faquinha. O <b>Pidão</b> gruda pedindo arma. A <b>Call Errada</b> bagunça o radar.</li>
            <li>🩵 A <b>Melhor do Time</b> está do seu lado e carrega a partida. Não atira nela.</li>
            <li>🐶 A cada 5 rounds: o <b>SARSICHA</b>, que não para de pular e gritar.</li>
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
