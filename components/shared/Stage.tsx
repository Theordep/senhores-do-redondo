"use client";

import { useRef, type RefObject } from "react";
import type { RunnerActions } from "./keyboard";

interface Props {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  actionsRef: RefObject<RunnerActions>;
  label: string;
  width: number;
  height: number;
  muted: boolean;
  onToggleMute(): void;
}

/** Palco do jogo: canvas + toque (tocar pula, deslizar pra baixo abaixa) + botões de som e abaixar */
export default function Stage({ canvasRef, actionsRef, label, width, height, muted, onToggleMute }: Props) {
  const touchStartY = useRef<number | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    touchStartY.current = e.clientY;
    actionsRef.current.press();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (touchStartY.current !== null && e.clientY - touchStartY.current > 30) actionsRef.current.duck(true);
  };
  const onPointerUp = () => {
    if (touchStartY.current !== null) {
      actionsRef.current.release();
      actionsRef.current.duck(false);
    }
    touchStartY.current = null;
  };

  return (
    <>
      <p className="rotate-hint">📱 Vira o celular de lado pra jogar melhor</p>
      <div
        className="stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvasRef} width={width} height={height} aria-label={label} />
        <button className="mute" onClick={onToggleMute} aria-label={muted ? "Ligar som" : "Desligar som"}>
          {muted ? "🔇" : "🔊"}
        </button>
        <button
          className="duck-btn"
          aria-label="Abaixar"
          onPointerDown={(e) => {
            e.stopPropagation();
            actionsRef.current.duck(true);
          }}
          onPointerUp={() => actionsRef.current.duck(false)}
          onPointerLeave={() => actionsRef.current.duck(false)}
          onPointerCancel={() => actionsRef.current.duck(false)}
        >
          ⬇
        </button>
      </div>
    </>
  );
}
