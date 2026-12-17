"use client";

import { useEffect, useState } from "react";
import { loadNum } from "../shared/storage";

/** recorde salvo neste aparelho (só aparece depois de jogar) */
export default function BestBadge({ storageKey }: { storageKey: string }) {
  const [best, setBest] = useState(0);
  useEffect(() => setBest(loadNum(storageKey)), [storageKey]);
  if (!best) return null;
  return <span className="card-best">Seu recorde: {best}</span>;
}
