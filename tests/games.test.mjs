import test from 'node:test';
import assert from 'node:assert/strict';
import { Mines, Mahjong, Solitaire } from '../games-core.mjs';
const random = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const allCards = game => [...game.stock, ...game.waste, ...game.tableau.flat(), ...game.foundations.flat()];
const card = (rank, suit, up = true) => ({ id: suit * 13 + rank - 1, rank, suit, up });

test('Mines first clicks and neighbors are safe, with exact mine counts', () => {
  for (const size of [9, 16]) for (const index of [0, size - 1, size * size - 1, Math.floor(size * size / 2)]) {
    const game = new Mines(size, size === 9 ? 10 : 40, random(index + 1)); game.reveal(index);
    assert.equal(game.cells.filter(cell => cell.mine).length, game.mineCount);
    for (const i of [index, ...game.neighbors(index)]) assert(!game.cells[i].mine);
    assert.equal(game.cells[index].number, 0);
    game.cells.forEach((cell, i) => assert.equal(cell.number, game.neighbors(i).filter(n => game.cells[n].mine).length));
  }
});

test('Mines honors flags, detects wins and losses, and freezes finished games', () => {
  const game = new Mines(9, 10, random(2));
  game.flag(0); assert.equal(game.reveal(0), false); assert.equal(game.status, 'ready');
  game.flag(0); game.reveal(0);
  game.cells.forEach((cell, i) => { if (!cell.mine) game.reveal(i); });
  assert.equal(game.status, 'won'); assert.equal(game.flags, 10);
  const frozen = JSON.stringify(game.cells); game.reveal(1); game.flag(2); assert.equal(JSON.stringify(game.cells), frozen);
  const lost = new Mines(9, 10, random(3)); lost.reveal(40);
  const mine = lost.cells.findIndex(cell => cell.mine); lost.reveal(mine);
  assert.equal(lost.status, 'lost'); assert.equal(lost.exploded, mine); assert(lost.endedAt);
});

test('Mines chords reveal safe neighbors and wrong flags can lose the game', () => {
  const setup = () => {
    const game = new Mines(3, 1); game.status = 'playing'; game.startedAt = Date.now();
    game.cells[0].mine = true;
    game.cells.forEach((cell, i) => { cell.number = game.neighbors(i).filter(n => game.cells[n].mine).length; });
    game.cells[4].open = true; return game;
  };
  const right = setup(); right.flag(0); right.reveal(4); assert.equal(right.status, 'won');
  const wrong = setup(); wrong.flag(1); wrong.reveal(4); assert.equal(wrong.status, 'lost');
});

test('Mahjongg generated deals each have 72 tiles and a legal complete solution', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const game = new Mahjong(random(seed));
    assert.equal(game.remaining, 72);
    for (let face = 0; face < 18; face++) assert.equal(game.tiles.filter(t => t.face === face).length, 4);
    for (const [a, b] of game.solution) assert(game.match(a, b), `Solution failed at seed ${seed}, pair ${a}/${b}`);
    assert(game.won); assert.equal(game.moves, 36);
  }
});

test('Mahjongg rejects blocked tiles, supports undo, and reshuffles remaining pairs', () => {
  const game = new Mahjong(random(99));
  const blocked = game.tiles.find(t => !game.free(t.id)); assert(!game.match(blocked.id, blocked.id));
  const [a, b] = game.pairs()[0]; assert(game.match(a, b)); assert.equal(game.remaining, 70);
  assert(!game.match(a, b)); assert(game.undo()); assert.equal(game.remaining, 72);
  assert(game.match(a, b));
  const before = game.tiles.filter(t => !t.removed).map(t => t.face).sort((a, b) => a - b);
  game.arrange();
  assert.deepEqual(game.tiles.filter(t => !t.removed).map(t => t.face).sort((a, b) => a - b), before);
  assert.equal(game.history.length, 0);
  for (const pair of game.solution) assert(game.match(...pair));
  assert(game.won);
});

test('Solitaire deals all 52 cards correctly and stock recycling preserves order', () => {
  const game = new Solitaire(random(4));
  assert.equal(game.stock.length, 24); assert.equal(new Set(allCards(game).map(c => c.id)).size, 52);
  game.tableau.forEach((pile, i) => { assert.equal(pile.length, i + 1); assert.equal(pile.filter(c => c.up).length, 1); assert(pile.at(-1).up); });
  const drawn = []; for (let i = 0; i < 24; i++) { game.draw(); drawn.push(game.waste.at(-1).id); }
  game.draw(); assert.equal(game.waste.length, 0); assert.equal(game.stock.length, 24);
  for (let i = 0; i < 24; i++) { game.draw(); assert.equal(game.waste.at(-1).id, drawn[i]); }
  assert.equal(new Set(allCards(game).map(c => c.id)).size, 52);
});

test('Solitaire enforces descending alternating runs, kings in empty columns, and suit foundations', () => {
  const game = new Solitaire(); game.stock = []; game.waste = [];
  game.tableau = [[card(10, 0, false), card(7, 1), card(6, 0)], [card(8, 2)], [card(8, 3)], [], [], [], []];
  const source = { kind: 'tableau', index: 0, card: 1 };
  assert(!game.move(source, { kind: 'tableau', index: 2 }));
  assert(!game.move(source, { kind: 'tableau', index: 3 }));
  assert(game.move(source, { kind: 'tableau', index: 1 }));
  assert(game.tableau[0][0].up); assert.equal(game.tableau[1].length, 3);
  game.undo(); assert(!game.tableau[0][0].up); assert.equal(game.tableau[0].length, 3);
  game.waste = [card(13, 0)]; assert(game.move({ kind: 'waste' }, { kind: 'tableau', index: 3 }));
  game.waste = [card(1, 1)]; assert(!game.move({ kind: 'waste' }, { kind: 'foundation', index: 0 }));
  assert(game.move({ kind: 'waste' }, { kind: 'foundation', index: 1 }));
  game.waste = [card(3, 1)]; assert(!game.move({ kind: 'waste' }, { kind: 'foundation', index: 1 }));
});

test('Solitaire auto finish and undo preserve all cards and expose a won state', () => {
  const game = new Solitaire(); game.stock = []; game.waste = [];
  game.foundations = Array.from({ length: 4 }, (_, suit) => Array.from({ length: 12 }, (_, i) => card(i + 1, suit)));
  game.tableau = Array.from({ length: 7 }, (_, i) => i < 4 ? [card(13, i)] : []);
  assert(game.canFinish); assert(game.finish()); assert(game.won); assert.equal(game.score, 520);
  assert.equal(new Set(allCards(game).map(c => c.id)).size, 52);
  assert(game.undo()); assert(!game.won); assert.equal(game.score, 480); assert.equal(game.tableau.flat().length, 4);
});

test('Solitaire hints are legal and drawing, moves and undo conserve the deck', () => {
  for (let seed = 0; seed < 12; seed++) {
    const game = new Solitaire(random(seed));
    for (let step = 0; step < 100; step++) {
      const hint = game.hint(); if (!hint) break;
      if (hint.draw) game.draw(); else assert(game.move(hint.source, hint.destination));
      assert.equal(allCards(game).length, 52); assert.equal(new Set(allCards(game).map(c => c.id)).size, 52);
      if (step % 4 === 0) game.undo();
    }
  }
});
