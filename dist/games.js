import { Mines, Mahjong, Solitaire, SUITS, rankName, suitName } from './games-core.mjs?v=4cf03702';

const $ = (selector, root = document) => root.querySelector(selector);
function redraw(board, html) {
  const focused = board.contains(document.activeElement) ? document.activeElement.id : null;
  board.innerHTML = html;
  applyVars(board);
  if (focused) {
    const replacement = document.getElementById(focused);
    (replacement && !replacement.disabled ? replacement : $('button:not(:disabled)', board))?.focus({ preventScroll: true });
  }
}
// Layout values travel as data-vars and are applied through the CSSOM, which keeps
// inline style attributes out of the markup so the page's Content Security Policy can stay strict.
function applyVars(root) {
  root.querySelectorAll('[data-vars]').forEach(element => {
    for (const pair of element.dataset.vars.split(';')) {
      const [name, value] = pair.split(':');
      if (name && value) element.style.setProperty(name.trim(), value.trim());
    }
  });
}
const control = (action, label) => `<button type="button" class="game-action" data-action="${action}">${label}</button>`;

function mountMines(root) {
  root.innerHTML = `<div class="game-toolbar">${control('new', 'New game')}<label>Board <select id="mines-difficulty"><option value="9">Beginner · 10 mines</option><option value="16">Intermediate · 40 mines</option></select></label><button class="game-action" data-action="flag" aria-pressed="false" type="button">⚑ Flag mode</button></div><div class="mines-panel"><div class="mines-readout"><span id="mines-count">010</span><small>Mines left</small></div><button type="button" class="mines-face" data-action="new" aria-label="Start a new Mines game">☺</button><div class="mines-readout"><span id="mines-time">000</span><small>Seconds</small></div></div><p class="game-message" id="mines-message" role="status">Reveal the board without hitting a mine.</p><div class="mines-scroll"><div class="mines-board" id="mines-board" role="group" aria-label="Minesweeper board"></div></div><p class="game-help">Click to reveal. Right-click or use Flag mode to mark a mine. Click a revealed number to clear its neighbors when all its mines are flagged. Arrow keys move; F flags.</p>`;
  let game = new Mines(), flagMode = false, focusIndex = 0;
  const board = $('#mines-board', root), message = $('#mines-message', root);
  function render() {
    board.style.setProperty('--mines-columns', game.size);
    const over = ['won', 'lost'].includes(game.status);
    redraw(board, game.cells.map((cell, i) => {
      const showMine = cell.mine && over, wrong = over && cell.flag && !cell.mine;
      const value = wrong ? '×' : showMine ? '✹' : cell.flag ? '⚑' : cell.open && cell.number ? cell.number : '';
      const state = wrong ? 'incorrect flag' : showMine ? 'mine' : cell.flag ? 'flagged' : cell.open ? `${cell.number} adjacent mines` : 'covered';
      return `<button type="button" id="mine-${i}" data-cell="${i}" class="mine-cell ${cell.open ? 'revealed' : ''} ${showMine ? 'mine' : ''} ${game.exploded === i ? 'exploded' : ''}" data-number="${cell.number}" aria-label="Row ${Math.floor(i / game.size) + 1}, column ${i % game.size + 1}: ${state}" tabindex="${i === focusIndex ? 0 : -1}">${value}</button>`;
    }).join(''));
    $('#mines-count', root).textContent = String(game.mineCount - game.flags).padStart(3, '0');
    $('#mines-time', root).textContent = String(game.seconds).padStart(3, '0');
    $('.mines-face', root).textContent = game.status === 'lost' ? '☹' : game.status === 'won' ? '★' : '☺';
    message.textContent = game.status === 'won' ? 'You won! Every safe square is clear.' : game.status === 'lost' ? 'That was a mine. Start a new game to try again.' : flagMode ? 'Flag mode: select a covered square to place or remove a flag.' : 'Reveal mode: click a square. Your first reveal is safe.';
    message.classList.toggle('game-won', game.status === 'won');
  }
  root.addEventListener('click', event => {
    const cell = event.target.closest('[data-cell]');
    if (cell) { focusIndex = Number(cell.dataset.cell); flagMode ? game.flag(focusIndex) : game.reveal(focusIndex); render(); }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'new') {
      const size = Number($('#mines-difficulty', root).value); game = new Mines(size, size === 9 ? 10 : 40); focusIndex = 0; render();
    }
    if (action === 'flag') { flagMode = !flagMode; $('[data-action="flag"]', root).setAttribute('aria-pressed', String(flagMode)); render(); }
  });
  $('#mines-difficulty', root).addEventListener('change', () => $('[data-action="new"]', root).click());
  board.addEventListener('contextmenu', event => { const cell = event.target.closest('[data-cell]'); if (cell) { event.preventDefault(); focusIndex = Number(cell.dataset.cell); game.flag(focusIndex); render(); } });
  board.addEventListener('keydown', event => {
    const cell = event.target.closest('[data-cell]'); if (!cell) return;
    let index = Number(cell.dataset.cell);
    if (event.key.toLowerCase() === 'f') { event.preventDefault(); game.flag(index); render(); return; }
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -game.size, ArrowDown: game.size };
    if (!(event.key in offsets)) return;
    event.preventDefault(); index = Math.max(0, Math.min(game.cells.length - 1, index + offsets[event.key]));
    cell.tabIndex = -1; focusIndex = index;
    const next = document.getElementById(`mine-${index}`); next.tabIndex = 0; next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  setInterval(() => { if (!root.closest('.portfolio-app').inert && game.status === 'playing') $('#mines-time', root).textContent = String(game.seconds).padStart(3, '0'); }, 1000);
  render();
}

const faceInfo = face => ({ rank: face % 6 + 1, symbol: ['●', '竹', '萬'][Math.floor(face / 6)], suit: ['circles', 'bamboo', 'characters'][Math.floor(face / 6)] });
function mountMahjong(root) {
  root.innerHTML = `<div class="game-toolbar">${control('new', 'New game')}${control('hint', 'Hint')}${control('undo', 'Undo')}${control('shuffle', 'Shuffle')}<span class="game-tally" id="mahjong-tally"></span></div><p class="game-message" id="mahjong-message" role="status"></p><div class="mahjong-scroll"><div class="mahjong-board" id="mahjong-board" role="group" aria-label="Mahjongg tile layout"></div></div><p class="game-help">Match identical tiles. A tile is free when nothing covers it and its left or right side is open. Clear all 72 tiles to win. Shuffle gives the remaining tiles a solvable arrangement.</p>`;
  let game = new Mahjong(), selected = null, hint = [], note = '';
  const board = $('#mahjong-board', root), message = $('#mahjong-message', root);
  function render() {
    const pairs = game.pairs();
    redraw(board, game.tiles.filter(tile => !tile.removed).map(tile => {
      const face = faceInfo(tile.face), free = game.free(tile.id);
      return `<button type="button" id="mahjong-${tile.id}" data-tile="${tile.id}" class="mahjong-tile ${free ? 'free' : 'blocked'} ${tile.id === selected ? 'selected' : ''} ${hint.includes(tile.id) ? 'hinted' : ''}" data-vars="--tile-x:${tile.x};--tile-y:${tile.y};--tile-z:${tile.z}" data-suit="${face.suit}" aria-label="${face.rank} ${face.suit}, layer ${tile.z + 1}${free ? ', free' : ', blocked'}" aria-pressed="${tile.id === selected}" ${free ? '' : 'disabled'}><span data-glyph="${face.rank}"></span><strong data-glyph="${face.symbol}"></strong></button>`;
    }).join(''));
    $('#mahjong-tally', root).textContent = `${game.remaining} tiles · ${pairs.length} pairs available`;
    $('[data-action="undo"]', root).disabled = !game.history.length;
    $('[data-action="hint"]', root).disabled = !pairs.length;
    $('[data-action="shuffle"]', root).disabled = game.won;
    message.textContent = game.won ? 'You won! All 36 pairs are cleared.' : note || (!pairs.length ? 'No matching pairs are free. Undo your last match or shuffle to continue.' : selected == null ? 'Choose two matching, free tiles.' : 'Choose a matching tile with an open side.');
    message.classList.toggle('game-won', game.won);
  }
  root.addEventListener('click', event => {
    const tile = event.target.closest('[data-tile]');
    if (tile) {
      const id = Number(tile.dataset.tile); note = ''; hint = [];
      if (id === selected) selected = null;
      else if (selected != null && game.match(selected, id)) selected = null;
      else { if (selected != null) note = 'Those tiles do not match. Select an identical free tile.'; selected = id; }
      render();
    }
    const action = event.target.closest('[data-action]')?.dataset.action; if (!action) return;
    note = ''; selected = null; hint = [];
    if (action === 'new') game = new Mahjong();
    if (action === 'undo') game.undo();
    if (action === 'hint') { hint = game.pairs()[0] || []; note = hint.length ? 'The outlined tiles are a matching free pair.' : 'No pairs are free. Try Shuffle.'; }
    if (action === 'shuffle') { try { game.arrange(); note = 'Tiles shuffled. A complete solution is available from this arrangement.'; } catch (error) { note = error.message; } }
    render();
  });
  render();
}

const sourceKey = source => source.kind === 'waste' ? 'w' : source.kind === 'foundation' ? `f-${source.index}` : `t-${source.index}-${source.card}`;
function parseSource(key) { const [kind, index, card] = key.split('-'); return kind === 'w' ? { kind: 'waste' } : { kind: kind === 'f' ? 'foundation' : 'tableau', index: Number(index), card: Number(card) }; }
function parseDest(key) { const [kind, index] = key.split('-'); return { kind: kind === 'f' ? 'foundation' : 'tableau', index: Number(index) }; }
// Ranks and suits are drawn by CSS from data-glyph; each button's label already says what the card is.
const cornerMarkup = (rank, suit, extra = '') => `<span class="card-corner${extra}"><span data-glyph="${rankName(rank)}"></span><i data-glyph="${SUITS[suit]}"></i></span>`;
const cardLabel = card => `${rankName(card.rank)} of ${suitName(card.suit)}`;
function cardMarkup(card, source, selected, position = 0) {
  const key = sourceKey(source), label = card.up ? cardLabel(card) : 'Face-down card';
  return `<button type="button" id="sol-card-${key}" class="playing-card ${card.up ? 'face-up' : 'card-back'} ${card.suit % 2 ? 'red-card' : ''} ${selected ? 'selected-card' : ''}" data-source="${key}" data-vars="--card-position:${position}" draggable="${card.up}" aria-label="${label}${source.kind === 'tableau' ? `, column ${source.index + 1}` : `, ${source.kind}`}" aria-pressed="${selected}" ${card.up ? '' : 'disabled'}>${card.up ? `${cornerMarkup(card.rank, card.suit)}<span class="card-suit" data-glyph="${SUITS[card.suit]}"></span>${cornerMarkup(card.rank, card.suit, ' card-corner-bottom')}` : ''}</button>`;
}
function mountSolitaire(root) {
  root.innerHTML = `<div class="game-toolbar">${control('new', 'New deal')}${control('undo', 'Undo')}${control('hint', 'Hint')}${control('foundation', 'To foundation')}${control('finish', 'Auto finish')}<span class="game-tally" id="solitaire-tally"></span></div><p class="game-message" id="solitaire-message" role="status"></p><div class="solitaire-scroll"><div class="solitaire-table" id="solitaire-table" role="group" aria-label="Klondike solitaire table"></div></div><p class="game-help">Draw one card from the stock. Build columns downward in alternating colors; only Kings fill empty columns. Build each foundation from Ace to King by suit. Tap a card, then its destination—or drag it. Double-click a top card to send it to a foundation.</p>`;
  let game = new Solitaire(), selected = null, hintDestination = null, note = '', dragSource = null, lastCardClick = null;
  const board = $('#solitaire-table', root), message = $('#solitaire-message', root);
  function render() {
    const chosen = source => Boolean(selected && selected.kind === source.kind && selected.index === source.index && (source.kind !== 'tableau' || source.card >= selected.card));
    const waste = game.waste.at(-1);
    const top = `<div class="solitaire-top"><div class="sol-slot"><button type="button" id="sol-stock" class="playing-card stock-card ${game.stock.length ? 'card-back' : 'empty-card'}" data-action="draw" aria-label="${game.stock.length ? `Draw a card, ${game.stock.length} remaining` : 'Recycle waste into stock'}" ${game.stock.length || game.waste.length ? '' : 'disabled'}>${game.stock.length ? '' : '↻'}</button><span class="sol-pile-label">Stock ${game.stock.length}</span></div><div class="sol-slot">${waste ? cardMarkup(waste, { kind: 'waste' }, chosen({ kind: 'waste' })) : '<div class="sol-empty" aria-hidden="true"></div>'}<span class="sol-pile-label">Waste</span></div><div class="sol-spacer"></div>${game.foundations.map((pile, index) => `<div class="sol-slot" data-dest="f-${index}"><button type="button" class="playing-card ${pile.length ? 'face-up' : 'empty-card'} ${index % 2 ? 'red-card' : ''} ${selected?.kind === 'foundation' && selected.index === index ? 'selected-card' : ''} ${hintDestination?.kind === 'foundation' && hintDestination.index === index ? 'hint-dest' : ''}" id="sol-foundation-${index}" data-foundation="${index}" aria-label="${suitName(index)} foundation, ${pile.length ? rankName(pile.length) : 'empty'}">${pile.length ? cornerMarkup(pile.length, index) : ''}<span class="card-suit" data-glyph="${SUITS[index]}"></span></button><span class="sol-pile-label">${SUITS[index]}</span></div>`).join('')}</div>`;
    const columns = `<div class="solitaire-columns">${game.tableau.map((pile, index) => `<div class="sol-column ${hintDestination?.kind === 'tableau' && hintDestination.index === index ? 'hint-dest' : ''}" data-dest="t-${index}" data-vars="--pile-length:${Math.max(1, pile.length)}"><button type="button" id="sol-empty-${index}" class="sol-empty" data-empty="${index}" aria-label="Move selected cards to column ${index + 1}" ${pile.length ? 'tabindex="-1" aria-hidden="true"' : ''}></button>${pile.map((card, position) => cardMarkup(card, { kind: 'tableau', index, card: position }, chosen({ kind: 'tableau', index, card: position }), position)).join('')}</div>`).join('')}</div>`;
    redraw(board, top + columns);
    $('#solitaire-tally', root).textContent = `Score ${game.score} · ${game.moves} moves`;
    $('[data-action="undo"]', root).disabled = !game.history.length;
    $('[data-action="finish"]', root).disabled = !game.canFinish;
    $('[data-action="foundation"]', root).disabled = game.won;
    $('[data-action="hint"]', root).disabled = game.won;
    message.textContent = game.won ? 'You won! All four suits are complete.' : note || (selected ? `${cardLabel(game.cards(selected)[0])} selected. Choose a column or foundation.` : 'Draw a card, or select a face-up card to move.');
    message.classList.toggle('game-won', game.won);
  }
  function move(source, destination) {
    if (!game.move(source, destination)) return false;
    selected = null; hintDestination = null; lastCardClick = null; note = ''; render(); return true;
  }
  function toFoundation(source) {
    const card = game.cards(source || {})[0];
    return card ? move(source, { kind: 'foundation', index: card.suit }) : false;
  }
  root.addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action) {
      note = ''; hintDestination = null; lastCardClick = null;
      if (action === 'new') { game = new Solitaire(); selected = null; }
      if (action === 'undo') { game.undo(); selected = null; }
      if (action === 'draw') { game.draw(); selected = null; }
      if (action === 'finish') { game.finish(); selected = null; }
      if (action === 'foundation') {
        const source = selected || game.sources().find(source => { const card = game.cards(source)[0]; return card && game.canMove(source, { kind: 'foundation', index: card.suit }); });
        if (source && toFoundation(source)) return;
        note = 'No selected card can move to a foundation yet. Start each suit with an Ace.';
      }
      if (action === 'hint') {
        const hint = game.hint();
        if (hint?.draw) { selected = null; note = game.stock.length ? 'Draw the next card from the stock.' : 'Recycle the waste to go through the stock again.'; }
        else if (hint) { selected = hint.source; hintDestination = hint.destination; note = `Move ${cardLabel(game.cards(selected)[0])} to ${hint.destination.kind === 'tableau' ? `column ${hint.destination.index + 1}` : `the ${suitName(hint.destination.index)} foundation`}.`; }
        else { selected = null; note = 'No moves are available. Undo a move or deal again.'; }
      }
      render(); return;
    }
    if (game.won) return;
    const foundation = event.target.closest('[data-foundation]');
    if (foundation) {
      const index = Number(foundation.dataset.foundation);
      if (selected && move(selected, { kind: 'foundation', index })) return;
      if (!selected && game.foundations[index].length) selected = { kind: 'foundation', index };
      else note = 'Foundations build up by suit, starting with an Ace.';
      render(); return;
    }
    const card = event.target.closest('[data-source]');
    if (card && !card.disabled) {
      const source = parseSource(card.dataset.source);
      // Rendering replaces card nodes, so track the two clicks by source rather
      // than relying on a native dblclick targeting the same DOM element.
      const now = Date.now(), key = card.dataset.source;
      const doubleClick = event.detail > 0 && lastCardClick?.key === key && now - lastCardClick.time < 450;
      lastCardClick = event.detail > 0 && !doubleClick ? { key, time: now } : null;
      if (doubleClick && toFoundation(source)) return;
      if (selected && source.kind === 'tableau' && sourceKey(selected) !== sourceKey(source) && move(selected, { kind: 'tableau', index: source.index })) return;
      selected = selected && sourceKey(selected) === sourceKey(source) ? null : source;
      note = ''; hintDestination = null; render(); return;
    }
    const destination = event.target.closest('[data-dest]');
    if (selected && destination && !move(selected, parseDest(destination.dataset.dest))) { note = 'Use alternating colors in descending order. An empty column needs a King.'; render(); }
  });
  board.addEventListener('dragstart', event => {
    const card = event.target.closest('[data-source]');
    if (!card || card.disabled || !event.dataTransfer) { event.preventDefault(); return; }
    lastCardClick = null; dragSource = parseSource(card.dataset.source); event.dataTransfer.setData('text/plain', card.dataset.source); event.dataTransfer.effectAllowed = 'move';
  });
  board.addEventListener('dragover', event => { if (dragSource && event.target.closest('[data-dest]')) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } });
  board.addEventListener('drop', event => {
    const destination = event.target.closest('[data-dest]'); if (!dragSource || !destination) return;
    event.preventDefault(); const source = dragSource; dragSource = null;
    if (!move(source, parseDest(destination.dataset.dest))) { note = 'That move does not fit. Check the rank, suit, and color.'; render(); }
  });
  board.addEventListener('dragend', () => { dragSource = null; });
  render();
}

const mounts = { mines: mountMines, mahjongg: mountMahjong, solitaire: mountSolitaire };
function start(appId) {
  const name = appId.replace('-app', ''), root = document.getElementById(`${name}-game`);
  if (!root || root.dataset.ready || !mounts[name]) return;
  try { mounts[name](root); root.dataset.ready = 'true'; }
  catch (error) { root.textContent = 'The game could not start. Close and reopen the window to retry.'; }
}
document.addEventListener('desktop:opened', event => start(event.detail.app));
Object.keys(mounts).forEach(name => { if (!document.getElementById(`${name}-app`).inert) start(`${name}-app`); });
