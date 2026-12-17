import test from "node:test";
import assert from "node:assert/strict";
import { pixblixGames, pixblixEnginePrototype } from "../lib/games/catalog.mjs";

test("the requested ten games are present exactly once", () => {
  assert.equal(pixblixGames.length, 10);
  assert.equal(new Set(pixblixGames.map((game) => game.id)).size, 10);
});

test("every game has an explicit, supported delivery status", () => {
  for (const game of pixblixGames) {
    assert.ok(game.id && game.name && game.genre);
    assert.ok(["planned", "prototype", "production"].includes(game.status));
    if (game.status !== "production") {
      assert.equal(game.lanMultiplayer, false, "unfinished games must not claim LAN support");
    }
  }
});

test("the current WebGL demo is identified as a prototype, not a production game", () => {
  assert.equal(pixblixEnginePrototype.status, "prototype");
  assert.equal(pixblixEnginePrototype.threeD, true);
  assert.equal(pixblixEnginePrototype.lanMultiplayer, false);
});
