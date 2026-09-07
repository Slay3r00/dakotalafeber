export function shuffle(values, random = Math.random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export class Mines {
  constructor(size = 9, mineCount = 10, random = Math.random) {
    this.size = size; this.mineCount = mineCount; this.random = random;
    this.cells = Array.from({ length: size * size }, () => ({ mine: false, open: false, flag: false, number: 0 }));
    this.status = 'ready'; this.startedAt = null; this.endedAt = null; this.exploded = -1;
  }
  neighbors(index) {
    const result = [], x = index % this.size, y = Math.floor(index / this.size);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || x + dx < 0 || x + dx >= this.size || y + dy < 0 || y + dy >= this.size) continue;
      result.push((y + dy) * this.size + x + dx);
    }
    return result;
  }
  plant(first) {
    const safe = new Set([first, ...this.neighbors(first)]);
    const spots = shuffle(this.cells.map((_, i) => i).filter(i => !safe.has(i)), this.random);
    spots.slice(0, this.mineCount).forEach(i => { this.cells[i].mine = true; });
    this.cells.forEach((cell, i) => { cell.number = this.neighbors(i).filter(n => this.cells[n].mine).length; });
    this.status = 'playing'; this.startedAt = Date.now();
  }
  flag(index) {
    const cell = this.cells[index];
    if (!cell || cell.open || ['won', 'lost'].includes(this.status)) return false;
    if (!cell.flag && this.flags >= this.mineCount) return false;
    cell.flag = !cell.flag; return true;
  }
  get flags() { return this.cells.filter(cell => cell.flag).length; }
  reveal(index) {
    const cell = this.cells[index];
    if (!cell || cell.flag || ['won', 'lost'].includes(this.status)) return false;
    if (this.status === 'ready') this.plant(index);
    if (cell.open) {
      const neighbors = this.neighbors(index);
      if (!cell.number || neighbors.filter(i => this.cells[i].flag).length !== cell.number) return false;
      for (const i of neighbors) if (!this.cells[i].open && !this.cells[i].flag) this.uncover(i);
    } else this.uncover(index);
    if (this.status === 'playing' && this.cells.every(item => item.mine || item.open)) {
      this.status = 'won'; this.endedAt = Date.now();
      this.cells.forEach(item => { if (item.mine) item.flag = true; });
    }
    return true;
  }
  uncover(index) {
    if (this.status !== 'playing') return;
    if (this.cells[index].mine) {
      this.cells[index].open = true; this.exploded = index; this.status = 'lost'; this.endedAt = Date.now(); return;
    }
    const queue = [index];
    while (queue.length) {
      const current = queue.pop(), cell = this.cells[current];
      if (cell.open || cell.flag || cell.mine) continue;
      cell.open = true;
      if (!cell.number) queue.push(...this.neighbors(current).filter(i => !this.cells[i].open));
    }
  }
  get seconds() { return this.startedAt == null ? 0 : Math.floor(((this.endedAt ?? Date.now()) - this.startedAt) / 1000); }
}

function mahjongLayout() {
  const slots = [];
  const layer = (width, height, left, top, z) => {
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) slots.push({ id: slots.length, x: left + x * 2, y: top + y * 2, z, removed: false, face: 0 });
  };
  layer(8, 6, 0, 0, 0); layer(4, 4, 4, 2, 1); layer(4, 2, 4, 4, 2);
  return slots;
}
const overlaps = (a, b) => a.x < b.x + 2 && a.x + 2 > b.x && a.y < b.y + 2 && a.y + 2 > b.y;

export class Mahjong {
  constructor(random = Math.random) {
    this.random = random; this.tiles = mahjongLayout(); this.history = []; this.moves = 0;
    this.arrange();
  }
  free(id, tiles = this.tiles) {
    const tile = tiles[id];
    if (!tile || tile.removed) return false;
    const others = tiles.filter(t => !t.removed && t.id !== id);
    if (others.some(t => t.z > tile.z && overlaps(tile, t))) return false;
    const row = others.filter(t => t.z === tile.z && t.y < tile.y + 2 && t.y + 2 > tile.y);
    return !row.some(t => t.x + 2 === tile.x) || !row.some(t => tile.x + 2 === t.x);
  }
  arrange() {
    const remaining = this.tiles.filter(t => !t.removed);
    if (!remaining.length) return;
    const counts = new Map();
    if (this.moves === 0 && remaining.length === 72) {
      for (let face = 0; face < 18; face++) counts.set(face, 4);
    } else remaining.forEach(t => counts.set(t.face, (counts.get(t.face) || 0) + 1));
    const faces = shuffle([...counts].flatMap(([face, count]) => Array(count / 2).fill(face)), this.random);
    // Assign faces along an actual legal removal sequence, ensuring a solvable deal.
    let solution = null;
    for (let attempt = 0; attempt < 80 && !solution; attempt++) {
      const copy = this.tiles.map(t => ({ ...t })), pairs = [];
      while (copy.some(t => !t.removed)) {
        const free = shuffle(copy.filter(t => this.free(t.id, copy)), this.random);
        if (free.length < 2) break;
        const pair = free.slice(0, 2).map(t => t.id);
        pair.forEach(id => { copy[id].removed = true; }); pairs.push(pair);
      }
      if (copy.every(t => t.removed)) solution = pairs;
    }
    if (!solution) throw new Error('Could not arrange the tiles. Start a new game.');
    solution.forEach((pair, index) => pair.forEach(id => { this.tiles[id].face = faces[index]; }));
    this.solution = solution; this.history = [];
  }
  pairs() {
    const free = this.tiles.filter(t => this.free(t.id)), pairs = [];
    free.forEach((tile, i) => free.slice(i + 1).forEach(other => { if (tile.face === other.face) pairs.push([tile.id, other.id]); }));
    return pairs;
  }
  match(a, b) {
    if (a === b || !this.free(a) || !this.free(b) || this.tiles[a].face !== this.tiles[b].face) return false;
    this.tiles[a].removed = this.tiles[b].removed = true;
    this.history.push([a, b]); this.moves++; return true;
  }
  undo() {
    const pair = this.history.pop(); if (!pair) return false;
    pair.forEach(id => { this.tiles[id].removed = false; }); this.moves--; return true;
  }
  get remaining() { return this.tiles.filter(t => !t.removed).length; }
  get won() { return this.remaining === 0; }
}

export const SUITS = ['♠', '♥', '♣', '♦'];
export const suitName = suit => ['spades', 'hearts', 'clubs', 'diamonds'][suit];
export const rankName = rank => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[rank] || String(rank);
const red = card => card.suit % 2 === 1;

export class Solitaire {
  constructor(random = Math.random) {
    this.stock = shuffle(Array.from({ length: 52 }, (_, id) => ({ id, suit: Math.floor(id / 13), rank: id % 13 + 1, up: false })), random);
    this.tableau = Array.from({ length: 7 }, () => []); this.waste = []; this.foundations = Array.from({ length: 4 }, () => []); this.moves = 0; this.history = [];
    this.tableau.forEach((column, i) => { for (let n = 0; n <= i; n++) column.push(this.stock.pop()); column.at(-1).up = true; });
  }
  snapshot() { return structuredClone({ stock: this.stock, waste: this.waste, tableau: this.tableau, foundations: this.foundations, moves: this.moves }); }
  save() { this.history.push(this.snapshot()); if (this.history.length > 200) this.history.shift(); }
  undo() { const previous = this.history.pop(); if (!previous) return false; Object.assign(this, previous); return true; }
  draw() {
    if (this.won || (!this.stock.length && !this.waste.length)) return false;
    this.save();
    if (this.stock.length) { const card = this.stock.pop(); card.up = true; this.waste.push(card); }
    else { this.stock = this.waste.reverse(); this.stock.forEach(card => { card.up = false; }); this.waste = []; }
    this.moves++; return true;
  }
  pile(source) {
    if (source?.kind === 'waste') return this.waste;
    if (source?.kind === 'tableau') return this.tableau[source.index];
    if (source?.kind === 'foundation') return this.foundations[source.index];
    return null;
  }
  cards(source) {
    const pile = this.pile(source);
    if (!pile?.length) return [];
    if (source.kind !== 'tableau') return [pile.at(-1)];
    if (!Number.isInteger(source.card) || source.card < 0 || source.card >= pile.length) return [];
    const cards = pile.slice(source.card);
    return cards.every((card, i) => card.up && (!i || (cards[i - 1].rank === card.rank + 1 && red(cards[i - 1]) !== red(card)))) ? cards : [];
  }
  canMove(source, destination) {
    if (this.won) return false;
    const cards = this.cards(source), first = cards[0];
    if (!first || !destination || (source.kind === destination.kind && source.index === destination.index)) return false;
    if (destination.kind === 'foundation') {
      const pile = this.foundations[destination.index];
      return Boolean(pile && cards.length === 1 && first.suit === destination.index && first.rank === pile.length + 1);
    }
    if (destination.kind === 'tableau') {
      const pile = this.tableau[destination.index];
      if (!pile) return false;
      return pile.length ? pile.at(-1).up && pile.at(-1).rank === first.rank + 1 && red(pile.at(-1)) !== red(first) : first.rank === 13;
    }
    return false;
  }
  move(source, destination, record = true) {
    if (!this.canMove(source, destination)) return false;
    if (record) this.save();
    const pile = this.pile(source), cards = this.cards(source);
    pile.splice(pile.length - cards.length);
    this.pile(destination).push(...cards);
    if (source.kind === 'tableau' && pile.length) pile.at(-1).up = true;
    this.moves++; return true;
  }
  sources() {
    return [...(this.waste.length ? [{ kind: 'waste' }] : []), ...this.tableau.flatMap((pile, index) => pile.flatMap((card, n) => card.up ? [{ kind: 'tableau', index, card: n }] : []))];
  }
  hint() {
    const sources = this.sources();
    for (const source of sources) for (let index = 0; index < 4; index++) if (this.canMove(source, { kind: 'foundation', index })) return { source, destination: { kind: 'foundation', index } };
    for (const source of sources) for (let index = 0; index < 7; index++) {
      if (source.kind === 'tableau' && source.card === 0 && !this.tableau[index].length) continue;
      if (this.canMove(source, { kind: 'tableau', index })) return { source, destination: { kind: 'tableau', index } };
    }
    return this.stock.length || this.waste.length ? { draw: true } : null;
  }
  get canFinish() { return !this.won && !this.stock.length && !this.waste.length && this.tableau.every(pile => pile.every(card => card.up)); }
  finish() {
    if (!this.canFinish) return false;
    this.save();
    let changed = true;
    while (changed) {
      changed = false;
      this.tableau.forEach((pile, index) => {
        const card = pile.at(-1);
        if (card && this.move({ kind: 'tableau', index, card: pile.length - 1 }, { kind: 'foundation', index: card.suit }, false)) changed = true;
      });
    }
    return this.won;
  }
  get won() { return this.foundations.every(pile => pile.length === 13); }
  get score() { return this.foundations.reduce((count, pile) => count + pile.length * 10, 0); }
}
