import type { EngineInfo, Side } from "@/lib/chess/types";

/**
 * The bar always takes its column: evaluating or not, so analysis switching on
 * can never steal width from the board and pull a resize out of mid-game.
 * `active` false paints an empty pill and hides the reading entirely.
 */
export function EvalBar({
  info,
  stm,
  flipped,
  active = true,
}: {
  info: EngineInfo | null;
  stm: Side;
  flipped: boolean;
  /** Whether a reading may show; the pill reserves space either way. */
  active?: boolean;
}) {
  let pct = 50;
  const reading = active && info;
  if (reading && info) {
    if (info.mate != null) {
      const mateForWhite = stm === "w" ? info.mate > 0 : info.mate < 0;
      pct = mateForWhite ? 100 : 0;
    } else if (info.cp != null) {
      const cpWhite = stm === "w" ? info.cp : -info.cp;
      pct = 100 / (1 + Math.exp(-0.004 * cpWhite));
    }
  }
  const whitePct = flipped ? 100 - pct : pct;
  return (
    <div
      className="relative w-2.5 shrink-0 self-stretch overflow-hidden rounded-full border border-line bg-surface"
      title={reading && info ? info.score : undefined}
      aria-hidden={!reading}
      aria-label={reading ? "Evaluation bar" : undefined}
    >
      {reading && <div className="absolute inset-x-0 top-0 bg-ivory" style={{ height: `${whitePct}%` }} />}
    </div>
  );
}
