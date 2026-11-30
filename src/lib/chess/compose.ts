import { Chess, validateFen } from "chess.js";
import { placementOf, type Placed } from "./rules.ts";
import type { Side } from "./types";

/**
 * A position being composed, held as the three FEN fields that can be edited. Placement is kept as
 * its own string rather than a Chess instance because a board mid-composition is not a legal
 * position — no kings yet, three queens for a moment — and chess.js refuses to load any of it.
 * En passant is absent on purpose: the first move of a game cannot capture a pawn that never
 * advanced two squares, so there is nothing to set.
 */
export type ComposeDraft = { placement: string; turn: Side; castling: string };

export const EMPTY_PLACEMENT = "8/8/8/8/8/8/8/8";

/** Which letter needs which two squares standing behind it. */
const RIGHTS: Array<[letter: string, color: Side, king: string, rook: string]> = [
  ["K", "w", "e1", "h1"],
  ["Q", "w", "e1", "a1"],
  ["k", "b", "e8", "h8"],
  ["q", "b", "e8", "a8"],
];

export function draftFromFen(fen: string): ComposeDraft {
  const fields = fen.trim().split(/\s+/);
  const placement = fields[0] || EMPTY_PLACEMENT;
  return {
    placement,
    turn: fields[1] === "b" ? "b" : "w",
    // Clamped on the way in, so a loaded FEN cannot show a tick nothing supports.
    castling: clampCastling(fields[2] === "-" ? "" : (fields[2] ?? ""), placement),
  };
}

export function setPiece(placement: string, sq: string, piece: Placed | null): string {
  const at = placementOf(placement);
  if (piece) at.set(sq, piece);
  else at.delete(sq);
  return serialize(at);
}

function serialize(at: Map<string, Placed>): string {
  return [8, 7, 6, 5, 4, 3, 2, 1]
    .map((rank) => {
      let row = "";
      let gap = 0;
      for (const file of "abcdefgh") {
        const piece = at.get(`${file}${rank}`);
        if (!piece) {
          gap += 1;
          continue;
        }
        if (gap) row += gap;
        gap = 0;
        row += piece.color === "w" ? piece.type.toUpperCase() : piece.type;
      }
      if (gap) row += gap;
      return row;
    })
    .join("/");
}

/** A right survives only with its king on its home square and its rook beside it; else it is dropped. */
export function clampCastling(castling: string, placement: string): string {
  const at = placementOf(placement);
  const stands = (sq: string, type: string, color: Side) => {
    const piece = at.get(sq);
    return Boolean(piece && piece.type === type && piece.color === color);
  };
  return RIGHTS.filter(([letter, color, king, rook]) => castling.includes(letter) && stands(king, "k", color) && stands(rook, "r", color))
    .map(([letter]) => letter)
    .join("");
}

/**
 * The FEN a draft becomes. Counters are written rather than carried: a pasted "… 87 44" would
 * otherwise let a composed game be two moves from a fifty-move draw it never played toward.
 */
export function buildFen(draft: ComposeDraft): string {
  const rights = clampCastling(draft.castling, draft.placement);
  return `${draft.placement} ${draft.turn} ${rights || "-"} - 0 1`;
}

/**
 * Exchange sides: the board mirrors across the middle rank and every piece changes colour, which
 * leaves files — and so each castling right — on the flank it belongs to.
 */
export function swapColors(draft: ComposeDraft): ComposeDraft {
  const mirrored = placementOf(draft.placement.split("/").reverse().join("/"));
  const swapped = new Map<string, Placed>();
  for (const [sq, piece] of mirrored) {
    swapped.set(sq, { type: piece.type, color: piece.color === "w" ? "b" : "w" });
  }
  const placement = serialize(swapped);
  const castling = draft.castling
    .split("")
    .map((letter) => (letter === letter.toUpperCase() ? letter.toLowerCase() : letter.toUpperCase()))
    .join("");
  return { placement, turn: draft.turn === "w" ? "b" : "w", castling: clampCastling(castling, placement) };
}

/**
 * What stands between a position and a playable game, as text the editor shows as-is.
 * chess.js validates the position itself but loads a board where the side NOT to move is in check,
 * and Stockfish then refuses to search it at all — the game would wait on a computer that never
 * answers. Flipping the turn and asking who is in check is how that case is caught.
 */
export function inspect(fen: string): string[] {
  const validity = validateFen(fen);
  if (!validity.ok) return [polish(validity.error ?? "the position is not valid")];
  const [placement, turn, castling, ep] = fen.split(" ");
  const other = [placement, turn === "w" ? "b" : "w", castling, ep, "0", "1"].join(" ");
  return new Chess(other).inCheck() ? ["The side not to move is in check."] : [];
}

function polish(message: string): string {
  const bare = message.replace(/^Invalid FEN:\s*/i, "");
  return bare.charAt(0).toUpperCase() + bare.slice(1);
}
