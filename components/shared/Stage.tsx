"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import type { RunnerActions } from "./keyboard";

/** controle por toque dos jogos de mira: recebe o x lógico (0..width) do dedo */
export interface PointerControls {
  down(x: number): void;
  move(x: number): void;
  up(): void;
}

interface Props {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** runners: tocar pula, deslizar pra baixo abaixa (e mostra o botão ⬇) */
  actionsRef?: RefObject<RunnerActions>;
  /** jogos de mira: segurar o dedo move e atira */
  pointer?: PointerControls;
  label: string;
  width: number;
  height: number;
  muted: boolean;
  onToggleMute(): void;
  /** classe extra no palco (ex.: "fps") */
  className?: string;
  /** botões próprios do jogo, por cima do canvas */
  children?: ReactNode;
}

/** Palco do jogo: canvas + controles de toque + botão de som (e de abaixar, nos runners) */
export default function Stage({
  canvasRef,
  actionsRef,
  pointer,
  label,
  width,
  height,
  muted,
  onToggleMute,
  className,
  children,
}: Props) {
  const touchStartY = useRef<number | null>(null);
  const held = useRef(false);

  const logicalX = (e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return width / 2;
    return ((e.clientX - rect.left) / rect.width) * width;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    if (pointer) {
      held.current = true;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      pointer.down(logicalX(e));
      return;
    }
    touchStartY.current = e.clientY;
    actionsRef?.current.press();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (pointer) {
      if (held.current) pointer.move(logicalX(e));
      return;
    }
    if (touchStartY.current !== null && e.clientY - touchStartY.current > 30) actionsRef?.current.duck(true);
  };
  const onPointerUp = () => {
    if (pointer) {
      if (held.current) pointer.up();
      held.current = false;
      return;
    }
    if (touchStartY.current !== null) {
      actionsRef?.current.release();
      actionsRef?.current.duck(false);
    }
    touchStartY.current = null;
  };

  return (
    <>
      <p className="rotate-hint">📱 Vira o celular de lado pra jogar melhor</p>
      <div
        className={className ? `stage ${className}` : "stage"}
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
        {!pointer && actionsRef && (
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
        )}
        {children}
      </div>
    </>
  );
}
