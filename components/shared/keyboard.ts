// Controles de teclado comuns aos runners

export interface RunnerActions {
  press(): void;
  release(): void;
  duck(on: boolean): void;
  start(): void;
}

/**
 * Espaço / ↑ / W pulam, ↓ / S abaixam, Enter recomeça fora da partida.
 * Devolve a função que remove os listeners.
 */
export function bindRunnerKeys(a: RunnerActions, isPlaying: () => boolean, onBlur: () => void) {
  const isJumpKey = (k: string) => k === "Space" || k === "ArrowUp" || k === "KeyW";
  const isDuckKey = (k: string) => k === "ArrowDown" || k === "KeyS";

  const onKeyDown = (e: KeyboardEvent) => {
    const onControl = e.target instanceof Element && e.target.closest("button, summary, input, a");
    if (onControl && (e.code === "Space" || e.code === "Enter")) return;
    if (isJumpKey(e.code)) {
      e.preventDefault();
      if (!e.repeat) a.press();
    } else if (isDuckKey(e.code)) {
      e.preventDefault();
      a.duck(true);
    } else if (e.code === "Enter" && !isPlaying()) {
      a.press();
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (isJumpKey(e.code)) a.release();
    else if (isDuckKey(e.code)) a.duck(false);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  return () => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  };
}
