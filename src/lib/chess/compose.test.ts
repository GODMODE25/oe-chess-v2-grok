import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFen,
  clampCastling,
  draftFromFen,
  EMPTY_PLACEMENT,
  inspect,
  setPiece,
  swapColors,
} from "./compose.ts";
import { gameToPgn, parsePgn, START_FEN } from "./rules.ts";

describe("placement editing", () => {
  it("round-trips a FEN through the placement map", () => {
    assert.equal(draftFromFen(START_FEN).placement, START_FEN.split(" ")[0]);
    assert.equal(draftFromFen(EMPTY_PLACEMENT).placement, EMPTY_PLACEMENT);
  });

  it("adds, overwrites and deletes without disturbing the rest of the board", () => {
    const one = setPiece(EMPTY_PLACEMENT, "e4", { type: "p", color: "w" });
    assert.equal(one, "8/8/8/8/4P3/8/8/8");
    const moved = setPiece(setPiece(one, "e4", null), "a7", { type: "q", color: "b" });
    assert.equal(moved, "8/q7/8/8/8/8/8/8");
    assert.equal(setPiece(START_FEN.split(" ")[0], "e2", null), "rnbqkbnr/pppppppp/8/8/8/8/PPPP1PPP/RNBQKBNR");
  });
});

describe("building a FEN", () => {
  it("drops a castling right whose rook or king is gone", () => {
    assert.equal(clampCastling("KQkq", "4k3/8/8/8/8/8/8/4K3"), "");
    assert.equal(clampCastling("KQkq", "r3k2r/8/8/8/8/8/8/4K2R"), "Kkq");
    assert.equal(clampCastling("KQkq", "r3k2r/8/8/8/8/8/8/R3K2R"), "KQkq");
  });

  it("resets the counters and the en-passant square a pasted FEN carried", () => {
    const fen = buildFen(draftFromFen("4k3/8/8/8/8/8/8/4K3 w KQkq e3 87 44"));
    assert.equal(fen, "4k3/8/8/8/8/8/8/4K3 w - - 0 1");
  });
});

describe("what makes a position playable", () => {
  it("accepts kings facing each other across an empty board", () => {
    assert.deepEqual(inspect("K7/8/8/8/8/8/8/7k w - - 0 1"), []);
  });

  it("names the missing kings, the doubled kings and an edge-rank pawn", () => {
    assert.match(inspect(EMPTY_PLACEMENT + " w - - 0 1")[0], /white king/i);
    assert.match(inspect("8/8/8/8/8/8/8/KKk5 w - - 0 1")[0], /too many white kings/i);
    assert.match(inspect("P7/8/8/8/8/8/8/K6k w - - 0 1")[0], /edge rows/i);
  });

  it("refuses a position where the side not to move is in check", () => {
    // White's rook attacks the black king while it is White's turn: chess.js loads it, and then
    // the engine declines to search it, so the editor has to be the one to stop it.
    assert.deepEqual(inspect("4k3/8/8/8/8/8/4R3/4K3 w - - 0 1"), ["The side not to move is in check."]);
    assert.deepEqual(inspect("4k3/8/8/8/8/8/4R3/4K3 b - - 0 1"), []);
  });
});

describe("swapping colours", () => {
  it("mirrors ranks, turns pieces and their rights, and flips who moves", () => {
    const swapped = swapColors(draftFromFen("r3k2r/8/8/3P4/8/8/8/R3K2R w KQkq - 0 1"));
    assert.equal(swapped.placement, "r3k2r/8/8/8/3p4/8/8/R3K2R");
    assert.equal(swapped.turn, "b");
    assert.equal(swapped.castling, "KQkq");
  });

  it("is its own inverse", () => {
    const draft = draftFromFen("r3k2r/8/8/3P4/8/8/8/R3K2R w KQkq - 0 1");
    assert.deepEqual(swapColors(swapColors(draft)), draft);
  });

  it("refuses rights the loaded position does not support", () => {
    assert.equal(draftFromFen("4k3/8/8/8/8/8/8/4K3 w KQkq - 0 1").castling, "");
  });
});

describe("a composed game record", () => {
  it("carries its position into the PGN and back out of it", () => {
    // Black opening the game is what the editor can build and a normal preset cannot.
    const startFen = buildFen(draftFromFen("4k3/8/8/8/8/8/1R6/4K3 b - - 87 44"));
    const sans = ["Kd8", "Rc2"];
    const pgn = gameToPgn({ white: "Stockfish", black: "Player", result: "*", event: "Composed", startFen, sans });
    assert.match(pgn, /\[SetUp "1"\]/);
    const back = parsePgn(pgn);
    assert.ok(back.ok);
    assert.equal(back.startFen, startFen);
    assert.deepEqual(back.sans, sans);
  });
});
