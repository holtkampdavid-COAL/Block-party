'use strict';
/* Chicago Block Party: a phone-first block puzzle. No build step. */
const N = 8;
const $ = id => document.getElementById(id);
const cv = $('cv'); let ctx = cv.getContext('2d');

// ---------- colors ----------
function mix(a, b, t) {
  const p = x => [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16));
  const A = p(a), B = p(b);
  return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
}
const PAL = ['#ff4d5e', '#ff9f1c', '#ffd23f', '#3ddc84', '#22c7d6', '#3a86ff', '#8b5cf6', '#ff5fa2']
  .concat(['#8d93ad']).map(c => ({ c, d: mix(c, '#000000', .32), l: mix(c, '#ffffff', .5) }));   // index 8 = gray junk (Block Battle)
const THEMES = {
  night: { board: 'rgba(8,10,40,.55)', cell: 'rgba(255,255,255,.07)' },
  candy: { board: 'rgba(70,20,110,.45)', cell: 'rgba(255,255,255,.13)' },
  ocean: { board: 'rgba(5,30,80,.5)', cell: 'rgba(255,255,255,.1)' },
  jungle: { board: 'rgba(5,40,25,.5)', cell: 'rgba(255,255,255,.1)' },
  sunset: { board: 'rgba(80,20,40,.45)', cell: 'rgba(255,255,255,.12)' },
  space: { board: 'rgba(0,0,0,.6)', cell: 'rgba(160,140,255,.1)' },
  gold: { board: 'rgba(60,40,0,.5)', cell: 'rgba(255,230,150,.14)' },
  flag: { board: 'rgba(20,50,110,.5)', cell: 'rgba(255,255,255,.16)' },
  lake: { board: 'rgba(10,50,90,.45)', cell: 'rgba(255,255,255,.14)' },
};
// Adventure travels the city: every few levels is a new Chicago neighborhood with its own board color.
const HOODS = [
  { name: 'Pilsen', from: 1, board: 'rgba(120,20,60,.5)', icon: '🎨' },
  { name: 'Wrigleyville', from: 8, board: 'rgba(10,40,110,.55)', icon: '⚾' },
  { name: 'Bronzeville', from: 15, board: 'rgba(90,50,20,.5)', icon: '🎷' },
  { name: 'Logan Square', from: 22, board: 'rgba(20,80,70,.5)', icon: '🌳' },
  { name: 'Roscoe Village', from: 29, board: 'rgba(80,30,110,.5)', icon: '🏡' },
  { name: 'Jefferson Park', from: 37, board: 'rgba(30,70,30,.5)', icon: '🚉' },
  { name: 'Norwood Park', from: 45, board: 'rgba(100,60,10,.5)', icon: '🌲' },
  { name: 'Edison Park', from: 53, board: 'rgba(20,30,80,.6)', icon: '🍻' },
];
const hoodOf = n => { let h = HOODS[0]; for (const x of HOODS) if (n >= x.from) h = x; return h; };
// The shop: block styles and board colors, bought with the coins shared with Gobble Town.
const SHOP = [
  { id: 'classic', kind: 'skin', name: 'Classic', price: 0 },
  { id: 'jelly', kind: 'skin', name: 'Jelly', price: 150 },
  { id: 'pixel', kind: 'skin', name: 'Pixel', price: 200 },
  { id: 'neon', kind: 'skin', name: 'Neon', price: 300 },
  { id: 'gem', kind: 'skin', name: 'Jewel', price: 450 },
  { id: 'night', kind: 'theme', name: 'Night', price: 0, bg: ['#2a2f7a', '#14163d'] },
  { id: 'candy', kind: 'theme', name: 'Candy', price: 0, bg: ['#ff8fc4', '#8f5cff'] },
  { id: 'ocean', kind: 'theme', name: 'Ocean', price: 0, bg: ['#25c4e0', '#1747a0'] },
  { id: 'jungle', kind: 'theme', name: 'Jungle', price: 0, bg: ['#4cc36a', '#0f5a3c'] },
  { id: 'sunset', kind: 'theme', name: 'Sunset', price: 120, bg: ['#ffb347', '#d6336c'] },
  { id: 'space', kind: 'theme', name: 'Space', price: 250, bg: ['#3b1d6e', '#05050f'] },
  { id: 'gold', kind: 'theme', name: 'Gold', price: 600, bg: ['#ffe27a', '#a86b00'] },
  { id: 'star', kind: 'skin', name: 'Chi Star', price: 350 },
  { id: 'flag', kind: 'theme', name: 'City Flag', price: 300, bg: ['#b3ddf2', '#ffffff'] },
  { id: 'lake', kind: 'theme', name: 'Lakefront', price: 180, bg: ['#5ec8f2', '#e8d6a8'] },
];
const THEME_ORDER = Object.keys(THEMES);

// ---------- shapes ----------
const BASE = [
  ['X', 3], ['XX', 6], ['XXX', 7], ['XXXX', 6], ['XXXXX', 4],
  ['XX/XX', 7], ['XXX/XXX/XXX', 3], ['XXX/XXX', 5],
  ['X./XX', 7], ['X./X./XX', 6], ['X../X../XXX', 4],
  ['XXX/.X.', 5], ['XX./.XX', 4], ['X./.X', 2],
  // tricky shapes that only show up as the game gets harder (base weight 0, third number = weight at top difficulty)
  ['X.X/XXX', 0, 4], ['X../.X./..X', 0, 3], ['.X./XXX/.X.', 0, 3], ['XX/X./XX', 0, 2], ['XXXX/X...', 0, 3],
];
function parse(s) { const o = []; s.split('/').forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') o.push([r, c]); })); return o; }
function norm(cells) {
  const mr = Math.min(...cells.map(a => a[0])), mc = Math.min(...cells.map(a => a[1]));
  return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
const rot = cells => norm(cells.map(([r, c]) => [c, -r]));
const flip = cells => norm(cells.map(([r, c]) => [r, -c]));
const key = cells => cells.map(a => a.join(',')).join(';');
const SHAPES = BASE.map(([s, w, hw = 0]) => {
  const vars = [], seen = new Set(), base = norm(parse(s));
  for (const m of [base, flip(base)]) { let x = m; for (let i = 0; i < 4; i++) { const k = key(x); if (!seen.has(k)) { seen.add(k); vars.push(x); } x = rot(x); } }
  return { vars, w, hw, size: base.length };
});
function mkPiece(cells, color) {
  return { cells, color, h: Math.max(...cells.map(a => a[0])) + 1, w: Math.max(...cells.map(a => a[1])) + 1 };
}

// ---------- random ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = Math.random;

// ---------- save ----------
const SAVE_KEY = 'blockparty';
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
const DEFAULTS = {
  best: 0, coins: 60, inv: { rotate: 2, bomb: 2, shuffle: 2, undo: 2, line: 1, color: 1, hammer: 2, egg: 1 }, sound: true, theme: 'night',
  adv: [], // stars per level (index 0 = level 1)
  daily: { date: '', best: 0, streak: 0, last: '' }, games: 0, name: '', t: 0, blitzBest: 0, skin: 'classic', owned: [], cb: null,
};
const S = Object.assign(JSON.parse(JSON.stringify(DEFAULTS)), JSON.parse(LS.get(SAVE_KEY) || '{}'));
for (const k in DEFAULTS.inv) if (S.inv[k] == null) S.inv[k] = DEFAULTS.inv[k];
let syncT = 0;
function persist(touch = true) { if (touch) S.t = Date.now(); LS.set(SAVE_KEY, JSON.stringify(S)); if (touch && Cloud.on) { clearTimeout(syncT); syncT = setTimeout(() => Cloud.sync(), 3000); } }
const PRICE = { rotate: 25, bomb: 40, shuffle: 30, undo: 20, line: 45, color: 60, hammer: 15, egg: 35 };
const AIM = { bomb: '🚒 Tap where to pop the fire hydrant', line: '🏰 Tap a square: the bounce house clears its row and column', color: '🔥 Tap a block: the grill flares up every block that color', hammer: '🎯 Toss the beanbag! Hit the lit target for a bonus', egg: '🥚 Tap a column to toss the egg up it' };
const LINE = [0, 10, 30, 60, 100, 150, 210, 280, 360, 450, 550, 660, 780, 910, 1050, 1200, 1360];
const LEVELS = 60, DAILY_SETS = 15, BLITZ_SECS = 90, BLITZ_MAX = 120;

// ---------- game state ----------
let G = null;
const emptyBoard = () => Array.from({ length: N }, () => Array(N).fill(null));
function newGame(mode, level) {
  rnd = Math.random;
  G = { mode, board: emptyBoard(), tray: [], score: 0, combo: 0, since: 0, moves: 0, lines: 0, level: level || 0,
    gemsLeft: 0, gemsTotal: 0, sets: 0, stuck: false, over: false, undo: null, rotFree: -1, coinsEarned: 0, alive: true, start: 0 };
  if (mode === 'adventure') buildLevel(level);
  if (mode === 'daily') { const d = today(); rnd = mulberry(+d.replace(/-/g, '')); prefill(6, 0); }
  if (mode === 'blitz') G.timeLeft = BLITZ_SECS;
  if (mode === 'puzzle') { buildPuzzle(level); G.tray = G.queue.splice(0, 3); while (G.tray.length < 3) G.tray.push(null); G.tray.push(null); }
  else G.tray = genSet().concat([null]);
  G.sets = 1;
  startPlay();
}
function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function prefill(count, gems) {
  let tries = 0, placed = [];
  while (placed.length < count && tries++ < 500) {
    const r = rnd() * N | 0, c = rnd() * N | 0;
    if (G.board[r][c]) continue;
    const rowN = G.board[r].filter(Boolean).length, colN = G.board.filter(row => row[c]).length;
    if (rowN >= N - 2 || colN >= N - 2) continue;
    G.board[r][c] = { k: rnd() * 8 | 0 };
    placed.push([r, c]);
  }
  for (let i = 0; i < gems && placed.length; i++) {
    const j = rnd() * placed.length | 0; const [r, c] = placed.splice(j, 1)[0];
    G.board[r][c].gem = true;
  }
}
function buildLevel(n) {
  rnd = mulberry(n * 7919 + 13);
  const fill = Math.min(8 + n * 0.8, 30) | 0;
  const gems = Math.min(3 + Math.floor(n / 3), 14);
  prefill(fill, gems);
  // later levels bring hazards: ice from level 10, locks from 20, bombs from 30
  if (n >= 10) addHazard('ice', Math.min(1 + (n - 10) / 6 | 0, 6));
  if (n >= 20) addHazard('lock', Math.min(1 + (n - 20) / 8 | 0, 4));
  if (n >= 30) addHazard('tick', Math.min(1 + (n - 30) / 15 | 0, 2), 12);
  G.gemsTotal = G.gemsLeft = countGems();
  G.par = G.gemsTotal * 2 + 6;
  rnd = Math.random;
}
// ---------- hazards ----------
// 🕳️ pothole (ice): the first clear only pulls the block out of the pothole. 🚗 parked car (lock): power-ups can't move it, only a
// full line or the tow truck (after a few moves). 🌧️ rain cloud (tick): counts down every move; at 0 it rains puddles of junk around it.
// 💣 countdown: goes down by one every move; at 0 it blows up and fills the squares around it with gray junk.
const HAZ_TIP = { ice: '🕳️ Pothole! That block needs 2 clears', lock: '🚗 A parked car! Clear its line, or wait for the tow truck', tick: '🌧️ Clear the rain cloud before it rains!' };
function addHazard(kind, n, ticks = 9) {
  const spots = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const b = G.board[y][x]; if (b && b.k !== 8 && !b.ice && !b.lock && !b.tick) spots.push(b); }
  let added = 0;
  for (let i = 0; i < n && spots.length; i++) {
    const b = spots.splice(rnd() * spots.length | 0, 1)[0];
    if (kind === 'ice') b.ice = 1; if (kind === 'lock') b.lock = 8; if (kind === 'tick') b.tick = ticks;
    added++;
  }
  if (added && !(S.seen || {})[kind]) { S.seen = Object.assign({}, S.seen, { [kind]: 1 }); persist(false); setTimeout(() => tip(HAZ_TIP[kind]), 400); }
}
// Classic and Blitz get hazards as the level climbs (ice from level 3, locks from 4, bombs from 5).
function dealHazards() {
  if (G.mode !== 'classic' && G.mode !== 'blitz') return;
  const lv = gameLevel(), bombs = G.board.flat().filter(b => b && b.tick).length;
  if (lv >= 3 && rnd() < Math.min(.55, (lv - 2) * .12)) addHazard('ice', lv >= 7 ? 2 : 1);
  if (lv >= 4 && rnd() < Math.min(.35, (lv - 3) * .09)) addHazard('lock', 1);
  if (lv >= 5 && bombs < 2 && rnd() < Math.min(.3, (lv - 4) * .07)) addHazard('tick', 1, lv >= 9 ? 7 : 9);
}
function tickBombs() {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const b = G.board[y][x]; if (!b) continue;
    const cx = bx + (x + .5) * cell, cy = by + (y + .5) * cell;
    if (b.egg && --b.egg <= 0) { G.board[y][x] = null; burst(cx, cy, '#ffe680', 8); continue; }      // egg splats dry up
    if (b.lock && --b.lock <= 0) { G.board[y][x] = null; burst(cx, cy, PAL[b.k].c, 10); floatText('🚚 Towed!', cx, cy, '#ffd23f', 26, 1); if (window.SND && SND.tow) SND.tow(); continue; }
    if (!b.tick) continue;
    if (--b.tick > 0) { if (b.tick <= 3) tone(300 + b.tick * 80, .08, 'square', .06); continue; }
    delete b.tick; b.k = 8;
    for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (yy >= 0 && xx >= 0 && yy < N && xx < N && !G.board[yy][xx]) { G.board[yy][xx] = { k: 8 }; fx.pops.push({ r: yy, c: xx, t: 0 }); }
    burst(cx, cy, '#6fb1e3', 26, 1.4); fx.shake = 16; (SND.rain || SND.bomb)(); buzz([60, 30, 60]);
    floatText('☔ RAIN!', cx, cy, '#8fd3fe', 38, 1.2);
  }
}
function hazard(x, y, s, b) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (b.roadwork) {
    ctx.fillStyle = '#ffb34d';
    ctx.fillRect(x + s * .12, y + s * .35, s * .76, s * .28);
    ctx.fillStyle = '#483c44';
    for (const offset of [.17, .46]) {
      ctx.beginPath(); ctx.moveTo(x + s * offset, y + s * .63);
      ctx.lineTo(x + s * (offset + .13), y + s * .35);
      ctx.lineTo(x + s * (offset + .28), y + s * .35);
      ctx.lineTo(x + s * (offset + .15), y + s * .63); ctx.fill();
    }
  }
  if (b.ice) { // a pothole: dark broken asphalt around the block
    ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = s * .14; rr(x + s * .07, y + s * .07, s * .86, s * .86, s * .2); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,20,25,.85)'; ctx.lineWidth = Math.max(1.5, s * .05); ctx.beginPath();
    ctx.moveTo(x + s * .2, y + s * .2); ctx.lineTo(x + s * .36, y + s * .4); ctx.lineTo(x + s * .3, y + s * .58); ctx.moveTo(x + s * .8, y + s * .74); ctx.lineTo(x + s * .62, y + s * .62); ctx.lineTo(x + s * .66, y + s * .44); ctx.stroke();
  }
  if (b.lock) { // a parked car; the number is how many moves until the tow truck comes
    ctx.font = `${s * .56}px system-ui`; ctx.fillText('🚗', x + s / 2, y + s * .48);
    if (b.lock <= 9) { ctx.fillStyle = '#1d2450'; ctx.beginPath(); ctx.arc(x + s * .8, y + s * .2, s * .17, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `900 ${s * .22}px Nunito, system-ui`; ctx.fillText(b.lock, x + s * .8, y + s * .21); }
  }
  if (b.egg) { ctx.font = `${s * .6}px system-ui`; ctx.fillText('🍳', x + s / 2, y + s * .5); }
  if (b.tick) { // a rain cloud counting down
    const hot = b.tick <= 3, cx = x + s / 2, cy = y + s * .5, wob = hot ? Math.sin(last / 90) * s * .02 : 0;
    ctx.fillStyle = hot ? '#5b6687' : '#eef3ff'; ctx.beginPath();
    ctx.arc(cx - s * .17, cy + s * .03 + wob, s * .16, 0, Math.PI * 2); ctx.arc(cx + s * .02, cy - s * .08 + wob, s * .21, 0, Math.PI * 2); ctx.arc(cx + s * .2, cy + s * .04 + wob, s * .15, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - s * .3, cy + s * .03 + wob, s * .6, s * .15);
    ctx.fillStyle = hot ? '#fff' : '#1d2450'; ctx.font = `900 ${s * .34}px Nunito, system-ui`; ctx.fillText(b.tick, cx, cy + s * .05 + wob);
  }
}
// ---------- puzzle levels ----------
// Built backwards so every puzzle can be solved: pick some lines, cut them into blocks, hand the player some of those
// blocks (turned around) and leave the rest on the board with a gem in every line. Placing the hand clears them all.
const PUZZLES = 40;
let puzAttempt = 1;
function buildPuzzle(n) {
  rnd = mulberry(n * 104729 + 77);
  const nLines = n < 6 ? 1 : n < 18 ? 2 : 3, hand = n < 4 ? 2 : n < 12 ? 3 : n < 25 ? 4 : 5;
  for (let attempt = 0; attempt < 400; attempt++) {
    G.board = emptyBoard();
    // the lines all run the same way, so clearing one never takes blocks another one needs
    const lines = [], dir = rnd() < .5 ? 'r' : 'c';
    while (lines.length < nLines) { const l = dir + (rnd() * N | 0); if (!lines.includes(l)) lines.push(l); }
    const inLine = (y, x) => lines.includes('r' + y) || lines.includes('c' + x);
    const U = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (inLine(y, x)) U.push(y * N + x);
    // cut the line cells into blocks of 2 to 5
    const free = new Set(U), pieces = [];
    while (free.size) {
      const startI = [...free][rnd() * free.size | 0], want = 2 + (rnd() * 4 | 0), cells = [startI]; free.delete(startI);
      while (cells.length < want) {
        const nb = []; for (const id of cells) { const y = id / N | 0, x = id % N; for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const yy = y + dy, xx = x + dx, j = yy * N + xx; if (yy >= 0 && xx >= 0 && yy < N && xx < N && free.has(j)) nb.push(j); } }
        if (!nb.length) break; const j = nb[rnd() * nb.length | 0]; free.delete(j); cells.push(j);
      }
      pieces.push(cells);
    }
    const big = pieces.filter(p => p.length >= 2); if (big.length < hand) continue;
    const pick = []; while (pick.length < hand) { const p = big[rnd() * big.length | 0]; if (!pick.includes(p)) pick.push(p); }
    const handCells = new Set(pick.flat());
    // every line needs a block from the hand and a block already on the board (for its gem)
    const ok = lines.every(l => { const ids = U.filter(id => l[0] === 'r' ? (id / N | 0) === +l.slice(1) : id % N === +l.slice(1)); return ids.some(id => handCells.has(id)) && ids.some(id => !handCells.has(id)); });
    if (!ok) continue;
    for (const id of U) if (!handCells.has(id)) G.board[id / N | 0][id % N] = { k: rnd() * 8 | 0 };
    for (const l of lines) { const ids = U.filter(id => !handCells.has(id) && (l[0] === 'r' ? (id / N | 0) === +l.slice(1) : id % N === +l.slice(1))); const g = ids[rnd() * ids.length | 0]; G.board[g / N | 0][g % N].gem = true; }
    // a few extra blocks around them to get in the way
    let extra = Math.min(3 + (n / 2 | 0), 16), t = 0;
    while (extra > 0 && t++ < 300) {
      const y = rnd() * N | 0, x = rnd() * N | 0, id = y * N + x;
      if (G.board[y][x] || handCells.has(id) || inLine(y, x)) continue;
      // never let a stray row or column fill up (counting the hand's blocks), or it could clear blocks a gem line needs
      let rowN = 0, colN = 0; for (let j = 0; j < N; j++) { if (G.board[y][j] || handCells.has(y * N + j)) rowN++; if (G.board[j][x] || handCells.has(j * N + x)) colN++; }
      if (rowN >= N - 2 || colN >= N - 2) continue;
      G.board[y][x] = { k: rnd() * 8 | 0 }; extra--;
    }
    G.queue = pick.map(cells => {
      const y0 = Math.min(...cells.map(id => id / N | 0)), x0 = Math.min(...cells.map(id => id % N));
      let c = cells.map(id => [(id / N | 0) - y0, id % N - x0]);
      for (let k = n >= 6 ? rnd() * 4 | 0 : 0; k > 0; k--) c = rot(c);
      return mkPiece(c, rnd() * 8 | 0);
    });
    for (let i = G.queue.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [G.queue[i], G.queue[j]] = [G.queue[j], G.queue[i]]; }
    break;
  }
  G.gemsTotal = G.gemsLeft = countGems();
  rnd = Math.random;
}
const countGems = () => G.board.flat().filter(b => b && b.gem).length;
const filled = () => G.board.flat().filter(Boolean).length;

function fits(p, r, c, board = G.board) {
  for (const [dr, dc] of p.cells) { const y = r + dr, x = c + dc; if (y < 0 || x < 0 || y >= N || x >= N || board[y][x]) return false; }
  return true;
}
function canFitAny(p, board = G.board) {
  for (let r = 0; r <= N - p.h; r++) for (let c = 0; c <= N - p.w; c++) if (fits(p, r, c, board)) return true;
  return false;
}
// Classic goals are 3, 4, 5 ... cleared lines. Derive the stage from the run's
// existing line count so multi-clears, saved games and mulligans agree.
function classicStage(lines) {
  let level = 1, goal = 3;
  while (lines >= goal) { lines -= goal; level++; goal++; }
  return { level, cleared: lines, goal };
}
function gameLevel() {
  if (G?.mode === 'classic') return classicStage(G.lines).level;
  return G?.mode === 'blitz' ? 1 + Math.floor(G.score / 300) : 1;
}
function difficulty() {
  const level = gameLevel();
  if (G?.mode === 'classic') return level / (level + 3);
  return Math.min(1, (level - 1) / 8);
}

function roadworkInterval(level) { return Math.max(3, 10 - level); }

function addRoadwork(level) {
  const count = Math.min(3, 1 + Math.floor((level - 2) / 4));
  const open = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (!G.board[r][c]) open.push([r, c]);
  }
  const pieces = G.tray.filter(Boolean);
  let added = 0;
  while (added < count && open.length) {
    const [r, c] = open.splice(Math.floor(rnd() * open.length), 1)[0];
    G.board[r][c] = { k: 8, roadwork: true };
    // A barricade can't finish a line for free or take away the last legal play.
    if (G.board[r].every(Boolean) || G.board.every(row => row[c]) ||
        !(pieces.some(p => canFitAny(p)) || pieces.some(fitsTurned))) {
      G.board[r][c] = null;
      continue;
    }
    fx.pops.push({ r, c, t: 0 });
    added++;
  }
  if (added) floatText('🚧 Roadwork!', W / 2, by + bs * .32, '#ffcd73', 32, 1.1);
}
function randPiece(fill) {
  let tot = 0; const d = difficulty();
  const ws = SHAPES.map(s => {
    let w = s.w * (1 + (s.size >= 5 ? 1.6 : s.size === 4 ? .6 : 0) * d) * (s.size <= 2 ? 1 - .7 * d : s.size === 3 ? 1 - .35 * d : 1) + s.hw * d;
    const mercy = 1 - .8 * d;   // less help when the board fills up, the harder it gets
    if (fill > .45 && s.size >= 5) w *= 1 - .65 * mercy; if (fill > .45 && s.size <= 3) w *= 1 + .8 * mercy;
    tot += w; return w;
  });
  let x = rnd() * tot, i = 0; while (x > ws[i]) { x -= ws[i]; i++; }
  const sh = SHAPES[i];
  return mkPiece(sh.vars[rnd() * sh.vars.length | 0], rnd() * 8 | 0);
}
// Fairer than the classics: try hard to deal a set where every piece fits somewhere.
function genSet() {
  const fill = filled() / 64; let best = null;
  const tries = G.mode === 'classic' ? Math.max(2, Math.ceil(14 / gameLevel())) : Math.max(2, Math.round(30 * (1 - .9 * difficulty())));
  for (let t = 0; t < tries; t++) {
    const set = [0, 1, 2].map(() => randPiece(fill));
    const n = set.filter(p => canFitAny(p)).length;
    if (!best || n > best.n) best = { set, n };
    if (n === 3) break;
  }
  return best.set;
}

// ---------- layout ----------
let W, H, dpr, bs, cell, bx, by, trayY, trayH, ts, miniY = 0;
function layout() {
  dpr = Math.min(window.devicePixelRatio || 1, 3); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const minis = G && G.mode === 'battle' ? 64 : 0;
  miniY = $('goalbar').getBoundingClientRect().bottom + 2;
  const top = miniY + minis + 8;
  const bottom = $('powers').getBoundingClientRect().top - 6;
  const avail = bottom - top;
  bs = Math.min(W - 20, avail / 1.42, 560);
  cell = bs / N; bx = (W - bs) / 2;
  trayH = cell * 3.1;
  const used = bs + cell * .35 + trayH;
  by = top + Math.max(0, (avail - used) * .35);
  trayY = by + bs + cell * .35;
  ts = Math.min(cell * .5, (W / 4 - 12) / 5);
}

// ---------- drawing ----------
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function block(x, y, s, k, alpha = 1, gem = false, skin = S.skin) {
  const P = PAL[k]; ctx.globalAlpha = alpha;
  const i = s * .045; x += i; y += i; s -= i * 2; const r = s * .2;
  if (skin === 'jelly') {
    ctx.fillStyle = P.d; rr(x, y, s, s, s * .36); ctx.fill();
    ctx.fillStyle = P.c; rr(x + s * .04, y + s * .02, s * .92, s * .86, s * .34); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = alpha * .55; ctx.beginPath(); ctx.ellipse(x + s * .34, y + s * .28, s * .17, s * .1, -.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha * .8; ctx.beginPath(); ctx.arc(x + s * .66, y + s * .24, s * .05, 0, Math.PI * 2); ctx.fill();
  } else if (skin === 'pixel') {
    const b = s * .14;
    ctx.fillStyle = P.c; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = P.l; ctx.fillRect(x, y, s, b); ctx.fillRect(x, y, b, s);
    ctx.fillStyle = P.d; ctx.fillRect(x, y + s - b, s, b); ctx.fillRect(x + s - b, y, b, s);
    ctx.fillStyle = '#fff'; ctx.globalAlpha = alpha * .7; ctx.fillRect(x + b, y + b, b, b);
  } else if (skin === 'neon') {
    ctx.fillStyle = 'rgba(10,10,30,.85)'; rr(x, y, s, s, r); ctx.fill();
    ctx.strokeStyle = P.c; ctx.globalAlpha = alpha * .35; ctx.lineWidth = s * .2; rr(x + s * .1, y + s * .1, s * .8, s * .8, r * .8); ctx.stroke();
    ctx.globalAlpha = alpha; ctx.lineWidth = Math.max(2, s * .07); ctx.strokeStyle = P.l; rr(x + s * .1, y + s * .1, s * .8, s * .8, r * .8); ctx.stroke();
  } else if (skin === 'gem') {
    const m = s * .24, cx = x + s / 2, cy = y + s / 2;
    ctx.fillStyle = P.c; rr(x, y, s, s, s * .12); ctx.fill();
    const tri = (a, b, c, col, al) => { ctx.fillStyle = col; ctx.globalAlpha = alpha * al; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath(); ctx.fill(); };
    tri([x, y], [x + s, y], [cx, cy], P.l, .75); tri([x, y + s], [x + s, y + s], [cx, cy], P.d, .8);
    tri([x, y], [x, y + s], [cx, cy], P.l, .3);
    ctx.globalAlpha = alpha; ctx.fillStyle = P.c; ctx.fillRect(x + m, y + m, s - m * 2, s - m * 2);
    ctx.fillStyle = '#fff'; ctx.globalAlpha = alpha * .6; ctx.fillRect(x + m, y + m, (s - m * 2) * .45, s * .07);
  } else {
    ctx.fillStyle = P.d; rr(x, y, s, s, r); ctx.fill();
    ctx.fillStyle = P.c; rr(x, y, s, s * .88, r); ctx.fill();
    ctx.fillStyle = P.l; ctx.globalAlpha = alpha * .7; rr(x + s * .14, y + s * .09, s * .72, s * .17, s * .09); ctx.fill();
    if (skin === 'star') { // the six-pointed star from the city flag
      const cx = x + s / 2, cy = y + s * .5, R = s * .28, r2 = R * .5; ctx.globalAlpha = alpha * .95; ctx.fillStyle = k === 0 ? '#fff' : '#ff3b4e';
      ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 6, rr2 = i % 2 ? r2 : R; ctx.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = alpha;
  if (gem) {
    const cx = x + s / 2, cy = y + s * .47, g = s * .26;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx, cy - g); ctx.lineTo(cx + g, cy); ctx.lineTo(cx, cy + g); ctx.lineTo(cx - g, cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.d; const h = g * .5; ctx.beginPath(); ctx.moveTo(cx, cy - h); ctx.lineTo(cx + h, cy); ctx.lineTo(cx, cy + h); ctx.lineTo(cx - h, cy); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawPiece(p, x, y, s, alpha = 1) { for (const [r, c] of p.cells) block(x + c * s, y + r * s, s, p.color, alpha); }

const fx = { pops: [], clears: [], parts: [], texts: [], shake: 0 };
let drag = null, powerMode = null, last = 0;

function snapOf(d) {
  const p = G.tray[d.i];
  const lift = d.touch ? cell * 1.0 : 0;
  const cx = d.x - p.w * cell / 2, cy = d.y - lift - p.h * cell / 2 - (d.touch ? p.h * cell / 2 : 0);
  const c = Math.round((cx - bx) / cell), r = Math.round((cy - by) / cell);
  return { px: cx, py: cy, r, c, ok: fits(p, r, c) };
}
function wouldClear(p, r, c) {
  const b = G.board.map(row => row.slice());
  for (const [dr, dc] of p.cells) b[r + dr][c + dc] = { k: p.color };
  const rows = [], cols = [];
  for (let y = 0; y < N; y++) if (b[y].every(Boolean)) rows.push(y);
  for (let x = 0; x < N; x++) if (b.every(row => row[x])) cols.push(x);
  return { rows, cols };
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  if (!G) return;
  const th = G.mode === 'adventure' ? Object.assign({}, THEMES[S.theme], { board: hoodOf(G.level).board }) : THEMES[S.theme];
  ctx.save();
  if (fx.shake > 0) ctx.translate((Math.random() - .5) * fx.shake, (Math.random() - .5) * fx.shake);
  ctx.fillStyle = th.board; rr(bx - 7, by - 7, bs + 14, bs + 14, 16); ctx.fill();
  if (AIM[powerMode]) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.globalAlpha = .6 + .4 * Math.sin(last / 120); rr(bx - 7, by - 7, bs + 14, bs + 14, 16); ctx.stroke(); ctx.globalAlpha = 1; }
  // preview
  let snap = null, hl = null;
  if (drag && !drag.maybeTap) { snap = snapOf(drag); if (snap.ok) { const w = wouldClear(G.tray[drag.i], snap.r, snap.c); hl = new Set(); w.rows.forEach(y => { for (let x = 0; x < N; x++) hl.add(y * N + x); }); w.cols.forEach(x => { for (let y = 0; y < N; y++) hl.add(y * N + x); }); } }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const x = bx + c * cell, y = by + r * cell, b = G.board[r][c];
    ctx.fillStyle = th.cell; rr(x + cell * .05, y + cell * .05, cell * .9, cell * .9, cell * .18); ctx.fill();
    if (b) {
      let s = cell, o = 0;
      const pop = fx.pops.find(p => p.r === r && p.c === c);
      if (pop) { const k = 1 + .18 * Math.sin(Math.min(pop.t / .22, 1) * Math.PI); s = cell * k; o = (cell - s) / 2; }
      block(x + o, y + o, s, hl && hl.has(r * N + c) ? G.tray[drag.i].color : b.k, 1, b.gem);
      if (b.ice || b.lock || b.tick || b.egg || b.roadwork) hazard(x + o, y + o, s, b);
    }
  }
  if (powerMode === 'hammer' && G.target >= 0) { // the lit cornhole target
    const tx = bx + (G.target % N + .5) * cell, ty = by + ((G.target / N | 0) + .5) * cell, pr = .5 + .5 * Math.sin(last / 110);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.globalAlpha = .6 + .4 * pr;
    ctx.beginPath(); ctx.arc(tx, ty, cell * (.42 + .08 * pr), 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(tx, ty, cell * .16, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (snap && snap.ok) {
    const p = G.tray[drag.i];
    for (const [dr, dc] of p.cells) {
      const id = (snap.r + dr) * N + snap.c + dc;
      block(bx + (snap.c + dc) * cell, by + (snap.r + dr) * cell, cell, p.color, hl && hl.has(id) ? .95 : .42);
    }
  }
  for (const f of fx.clears) {
    const t = Math.max(0, f.t - f.delay) / .3; if (t >= 1) continue;
    const s = cell * (1 - t * .9), o = (cell - s) / 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    block(bx + f.c * cell + o, by + f.r * cell + o, s, f.k, 1 - t * .6, f.gem); ctx.restore();
  }
  ctx.restore();
  // tray
  { // HOLD box
    const cx = slotX(3), cy = trayY + trayH / 2, hw = W / SLOTS - 12, hot = drag && !drag.maybeTap && drag.i !== 3 && trayIndexAt(drag.x, drag.y) === 3;
    ctx.save(); ctx.strokeStyle = hot ? '#ffd23f' : 'rgba(255,255,255,.35)'; ctx.lineWidth = hot ? 3 : 2; ctx.setLineDash([6, 5]);
    ctx.fillStyle = hot ? 'rgba(255,210,63,.15)' : 'rgba(0,0,0,.12)';
    rr(cx - hw / 2, trayY + 6, hw, trayH - 12, 14); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '900 11px Nunito,ui-rounded,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('🪑 DIBS', cx, trayY + 12);
  }
  for (let i = 0; i < SLOTS; i++) {
    const p = G.tray[i]; if (!p || (drag && drag.i === i && !drag.maybeTap)) continue;
    const s = ts, cx = slotX(i), cy = trayY + trayH / 2 + (i === 3 ? 6 : 0);
    const ok = canFitAny(p) ? 1 : fitsTurned(p) ? .65 : .3;
    const sp = spins[i], k = sp ? Math.min(1, (performance.now() - sp) / 160) : 1;
    ctx.save(); ctx.translate(cx, cy);
    if (k < 1) { ctx.rotate(-(1 - k) * (1 - k) * Math.PI / 2); const z = 1 + .12 * Math.sin(k * Math.PI); ctx.scale(z, z); }
    drawPiece(p, -p.w * s / 2, -p.h * s / 2, s, ok);
    ctx.restore();
  }
  if (drag && !drag.maybeTap) { const p = G.tray[drag.i]; drawPiece(p, snap.px, snap.py, cell * .96); }
  // particles
  for (const q of fx.parts) { ctx.globalAlpha = Math.max(0, 1 - q.t / q.life); ctx.fillStyle = q.col; ctx.fillRect(q.x - q.s / 2, q.y - q.s / 2, q.s, q.s); }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const t of fx.texts) {
    const k = t.t / t.life; ctx.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3;
    const sc = k < .15 ? .6 + k / .15 * .4 : 1;
    ctx.font = `900 ${t.size * sc}px ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif`;
    ctx.lineWidth = t.size / 6; ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.strokeText(t.text, t.x, t.y - k * 40); ctx.fillStyle = t.col; ctx.fillText(t.text, t.x, t.y - k * 40);
  }
  ctx.globalAlpha = 1;
  drawAnim();
  if (G.mode === 'battle') drawBattle();
}
function tick(ts2) {
  const dt = Math.min(.05, (ts2 - last) / 1000 || 0); last = ts2;
  fx.pops.forEach(p => p.t += dt); fx.pops = fx.pops.filter(p => p.t < .25);
  fx.clears.forEach(p => p.t += dt); fx.clears = fx.clears.filter(p => p.t < p.delay + .3);
  fx.parts.forEach(q => { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 900 * dt; }); fx.parts = fx.parts.filter(q => q.t < q.life);
  fx.texts.forEach(t => t.t += dt); fx.texts = fx.texts.filter(t => t.t < t.life);
  fx.shake = Math.max(0, fx.shake - dt * 40);
  if (G && G.mode === 'battle') battleTick();
  animTick(dt);
  const intro = $('intro').classList;
  if (G && G.mode === 'blitz' && !G.over && !G.stuck && !document.querySelector('.screen.show') && !intro.contains('show')) {
    const before = Math.ceil(G.timeLeft); G.timeLeft -= dt;
    if (Math.ceil(G.timeLeft) !== before) { refresh(); if (G.timeLeft <= 5 && G.timeLeft > 0) tone(880, .06, 'square', .05); }
    if (G.timeLeft <= 0) { G.timeUp = true; finish(false); }
  }
  if (BGMODE || document.body.classList.contains('home')) { demoTick(dt); drawDemo(); }
  else if (!intro.contains('show') || intro.contains('revealing') || intro.contains('out')) draw();
  requestAnimationFrame(tick);
}
function burst(x, y, col, n = 5, power = 1) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 260) * power; fx.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, t: 0, life: .5 + Math.random() * .4, s: 4 + Math.random() * 6, col }); }
  if (fx.parts.length > 600) fx.parts.splice(0, fx.parts.length - 600);
}
function floatText(text, x, y, col = '#fff', size = 30, life = 1) { const m = Math.min(W / 2, text.length * size * .3 + 10); x = Math.max(m, Math.min(W - m, x)); fx.texts.push({ text, x, y, col, size, t: 0, life }); }


// ---------- home screen background: a big board that plays itself while the camera drifts ----------
const BGMODE = /[?&]bg=1/.test(location.search);
const DN = 10;
const dfits = (p, r, c) => p.cells.every(([dr, dc]) => r + dr < DN && c + dc < DN && !demo.b[r + dr][c + dc]);
const demo = { b: Array.from({ length: DN }, () => Array(DN).fill(null)), drop: null, wait: .6, clears: [], parts: [], t: Math.random() * 100, wipe: 0 };
(function seedDemo() { for (let i = 0; i < 30; i++) { const r = Math.random() * DN | 0, c = Math.random() * DN | 0; if (!demo.b[r][c] && demo.b[r].filter(Boolean).length < DN - 2) demo.b[r][c] = { k: Math.random() * 8 | 0 }; } })();
function demoPick() {
  const fill = demo.b.flat().filter(Boolean).length / (DN * DN);
  let best = null;
  for (let k = 0; k < 6; k++) {
    const p = randPiece(fill);
    for (let r = 0; r <= DN - p.h; r++) for (let c = 0; c <= DN - p.w; c++) {
      if (!dfits(p, r, c)) continue;
      const b = demo.b.map(row => row.slice()); for (const [dr, dc] of p.cells) b[r + dr][c + dc] = 1;
      let lines = 0; for (let i = 0; i < DN; i++) { if (b[i].every(Boolean)) lines++; if (b.every(row => row[i])) lines++; }
      let touch = 0; for (const [dr, dc] of p.cells) for (const [y, x] of [[r + dr + 1, c + dc], [r + dr - 1, c + dc], [r + dr, c + dc + 1], [r + dr, c + dc - 1]]) if (y < 0 || x < 0 || y >= DN || x >= DN || demo.b[y][x]) touch++;
      const score = lines * 50 + touch + Math.random() * 6;
      if (!best || score > best.score) best = { p, r, c, score };
    }
  }
  return best;
}
function demoTick(dt) {
  demo.t += dt;
  demo.clears.forEach(f => f.t += dt); demo.clears = demo.clears.filter(f => f.t < f.delay + .35);
  demo.parts.forEach(q => { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 9 * dt; }); demo.parts = demo.parts.filter(q => q.t < q.life);
  if (demo.drop) {
    demo.drop.t += dt;
    if (demo.drop.t >= .32) {
      const { p, r, c } = demo.drop; demo.drop = null;
      for (const [dr, dc] of p.cells) demo.b[r + dr][c + dc] = { k: p.color };
      const ids = new Set();
      for (let i = 0; i < DN; i++) { if (demo.b[i].every(Boolean)) for (let x = 0; x < DN; x++) ids.add(i * DN + x); if (demo.b.every(row => row[i])) for (let y = 0; y < DN; y++) ids.add(y * DN + i); }
      demoClear(ids, r + p.h / 2, c + p.w / 2);
    }
  } else if ((demo.wait -= dt) <= 0) {
    const m = demoPick();
    if (!m || demo.b.flat().filter(Boolean).length > 62) {
      const ids = new Set(); for (let i = 0; i < DN * DN; i++) ids.add(i); demoClear(ids, 3.5, 3.5); demo.wait = 1.2;
    } else { demo.drop = Object.assign(m, { t: 0 }); demo.wait = .45; }
  }
}
function demoClear(ids, oy, ox) {
  ids.forEach(id => {
    const y = id / DN | 0, x = id % DN, b = demo.b[y][x]; if (!b) return;
    demo.clears.push({ r: y, c: x, k: b.k, t: 0, delay: Math.hypot(x + .5 - ox, y + .5 - oy) * .04 });
    for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 2.5; demo.parts.push({ x: x + .5, y: y + .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, t: 0, life: .6 + Math.random() * .5, s: .08 + Math.random() * .1, col: PAL[b.k].c }); }
    demo.b[y][x] = null;
  });
}
function drawDemo() {
  ctx.clearRect(0, 0, W, H);
  const t = demo.t, th = THEMES[S.theme];
  const span = Math.hypot(W, H) * (1.0 + .05 * Math.sin(t * .11)), cs = span / DN;
  ctx.save();
  ctx.translate(W / 2 + Math.sin(t * .09) * cs * .9, H / 2 + Math.cos(t * .07) * cs * .7);
  ctx.rotate(-.2 + Math.sin(t * .05) * .07);
  ctx.translate(-span / 2, -span / 2);
  ctx.fillStyle = th.board; rr(-cs * .2, -cs * .2, span + cs * .4, span + cs * .4, cs * .4); ctx.fill();
  for (let r = 0; r < DN; r++) for (let c = 0; c < DN; c++) {
    ctx.fillStyle = th.cell; rr(c * cs + cs * .05, r * cs + cs * .05, cs * .9, cs * .9, cs * .18); ctx.fill();
    const b = demo.b[r][c]; if (b) block(c * cs, r * cs, cs, b.k);
  }
  if (demo.drop) {
    const { p, r, c } = demo.drop, k = Math.min(1, demo.drop.t / .32), e = 1 - (1 - k) * (1 - k);
    for (const [dr, dc] of p.cells) block((c + dc) * cs, (r + dr) * cs - (1 - e) * cs * 2.2, cs, p.color, .35 + .65 * e);
  }
  for (const f of demo.clears) {
    const k = Math.max(0, f.t - f.delay) / .35; if (k >= 1) continue;
    const s = cs * (1 + k * .3), o = (cs - s) / 2; block(f.c * cs + o, f.r * cs + o, s, f.k, 1 - k);
  }
  for (const q of demo.parts) { ctx.globalAlpha = Math.max(0, 1 - q.t / q.life); ctx.fillStyle = q.col; const s = q.s * cs; ctx.fillRect(q.x * cs - s / 2, q.y * cs - s / 2, s, s); }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// ---------- sound ----------
let AC = null;
function tone(f, d, type = 'sine', v = .12, when = 0, slide = 0) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) { /* no audio */ }
}
const SND = {
  pick: () => tone(520, .06, 'triangle', .08),
  place: () => { tone(180, .09, 'square', .07); tone(120, .12, 'sine', .15); },
  clear: (n, combo) => { const base = 440 * Math.pow(2, Math.min(combo, 10) / 12); [0, 4, 7, 12, 16].slice(0, 2 + n).forEach((s, i) => tone(base * Math.pow(2, s / 12), .18, 'triangle', .12, i * .06)); },
  bad: () => tone(160, .15, 'sawtooth', .05, 0, .7),
  bomb: () => { tone(90, .4, 'sawtooth', .18, 0, .3); tone(60, .5, 'sine', .25); },
  win: () => [0, 4, 7, 12].forEach((s, i) => tone(523 * Math.pow(2, s / 12), .25, 'triangle', .14, i * .1)),
  over: () => [0, -3, -7].forEach((s, i) => tone(330 * Math.pow(2, s / 12), .3, 'triangle', .1, i * .15)),
  coin: () => { tone(988, .08, 'square', .05); tone(1319, .15, 'square', .05, .07); },
};
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };

// ---------- moves ----------
function snapshot() { return JSON.stringify({ board: G.board, tray: G.tray, score: G.score, combo: G.combo, since: G.since, moves: G.moves, lines: G.lines, gemsLeft: G.gemsLeft, sets: G.sets }); }
function place(i, r, c) {
  const p = G.tray[i];
  G.undo = snapshot();
  for (const [dr, dc] of p.cells) { G.board[r + dr][c + dc] = { k: p.color }; fx.pops.push({ r: r + dr, c: c + dc, t: 0 }); }
  G.tray[i] = null; if (G.rotFree === i) G.rotFree = -1;
  let pts = p.cells.length;
  const rows = [], cols = [];
  for (let y = 0; y < N; y++) if (G.board[y].every(Boolean)) rows.push(y);
  for (let x = 0; x < N; x++) if (G.board.every(row => row[x])) cols.push(x);
  const L = rows.length + cols.length;
  const midX = bx + (c + p.w / 2) * cell, midY = by + (r + p.h / 2) * cell;
  // a full line that is all one color is worth extra
  let same = 0;
  for (const y of rows) if (G.board[y].every(b => b.k === G.board[y][0].k)) same++;
  for (const x of cols) if (G.board.every(row => row[x].k === G.board[0][x].k)) same++;
  const lvlBefore = gameLevel();
  if (L) {
    const ids = new Set();
    rows.forEach(y => { for (let x = 0; x < N; x++) ids.add(y * N + x); });
    cols.forEach(x => { for (let y = 0; y < N; y++) ids.add(y * N + x); });
    const gems = clearCells(ids, midX, midY, p.color, true);
    G.combo++; G.since = 0;
    const gain = LINE[Math.min(L, LINE.length - 1)] * G.combo;
    pts += gain; G.lines += L;
    chal('lines', L); chal('combo', G.combo); if (L >= 2) chal('multi');
    const words = ['', '', 'Nice!', 'Great!', 'Amazing!', 'Unreal!', 'LEGENDARY!'];
    if (L >= 2) floatText(words[Math.min(L, 6)], W / 2, by + bs * .38, '#ffd23f', 46, 1.2);
    if (G.combo >= 2) floatText('Combo ' + G.combo, W / 2, by + bs * .52, '#ff8fc4', 34, 1.1);
    fx.shake = Math.min(18, 4 + L * 3);
    SND.clear(L, G.combo); buzz(L > 1 ? [20, 30, 20] : 20);
    if (window.cheer) cheer(G.combo, L);
    addCoins(L, false);
    if (gems) { G.gemsLeft -= gems; }
    if (G.mode === 'battle') battleAttack(L);
    if (same) chal('same');
    if (same) { const b = 100 * same * G.combo; pts += b; floatText('🌈 Same color! +' + b, W / 2, by + bs * .24, '#ff8fc4', 32, 1.4); addCoins(3 * same, false); }
    if (G.mode === 'blitz') { const add = L * 2 + (L >= 3 ? 3 : 0); G.timeLeft = Math.min(BLITZ_MAX, G.timeLeft + add); floatText('⏱ +' + add + 's', W / 2, by + bs * .9, '#22c7d6', 28, 1); }
    if (!filled()) { chal('allclear'); pts += 300; floatText('ALL CLEAR! +300', W / 2, by + bs * .66, '#3ddc84', 36, 1.5); addCoins(10, false); }
  } else {
    G.since++; if (G.since >= 3 && G.combo) { G.combo = 0; }
    SND.place(); buzz(8);
  }
  G.score += pts; G.moves++;
  chal('place');
  if (G.mode === 'classic') chal('classic', G.score);
  if (G.mode === 'blitz') chal('blitz', G.score);
  tickBombs();
  floatText('+' + pts, midX, midY, '#fff', L ? 30 : 22, .8);
  const level = gameLevel();
  if (level > lvlBefore) {
    floatText('⚡ Level ' + level + '!', W / 2, by + bs * .16, '#ffd23f', 44, 1.6);
    tip(G.mode === 'classic' ? 'Clear ' + classicStage(G.lines).goal + ' lines for the next level' : 'Level ' + level + ': trickier blocks!');
    SND.win();
  }
  if (G.tray.slice(0, 3).every(x => !x)) {
    if (G.mode === 'daily' && G.sets >= DAILY_SETS) { refresh(); save(); return setTimeout(() => finish(false), 700); }
    if (G.mode === 'puzzle') { const nx = G.queue.splice(0, 3); G.tray = [0, 1, 2].map(i => nx[i] || null).concat([G.tray[3] || null]); }
    else { G.tray = genSet().concat([G.tray[3] || null]); G.sets++; dealHazards(); }
  }
  if (G.mode === 'classic' && level >= 2 && G.since > 0 && G.since % roadworkInterval(level) === 0) addRoadwork(level);
  refresh(); afterMove();
}
function clearCells(ids, ox, oy, k, byLine = false) {
  let gems = 0;
  ids.forEach(id => {
    const y = id / N | 0, x = id % N, b = G.board[y][x]; if (!b) return;
    if (b.lock && !byLine) return;
    if (b.ice) { b.ice = 0; burst(bx + (x + .5) * cell, by + (y + .5) * cell, '#cdefff', 8); fx.pops.push({ r: y, c: x, t: 0 }); return; }
    if (b.tick) { chal('saved'); G.score += 50; floatText('☀️ Cleared! +50', bx + (x + .5) * cell, by + (y + .5) * cell, '#3ddc84', 26, 1); addCoins(2, false); }
    if (b.gem) gems++;
    const d = Math.hypot(x - (ox - bx) / cell, y - (oy - by) / cell);
    fx.clears.push({ r: y, c: x, k: b.k, gem: b.gem, t: 0, delay: d * .025 });
    burst(bx + (x + .5) * cell, by + (y + .5) * cell, PAL[b.k].c, b.gem ? 10 : 4);
    G.board[y][x] = null;
  });
  return gems;
}
function afterMove() {
  if ((G.mode === 'adventure' || G.mode === 'puzzle') && G.gemsLeft <= 0) { save(); return setTimeout(() => finish(true), 700); }
  checkStuck(); save();
}
function checkStuck() {
  const any = G.tray.some(p => p && (canFitAny(p) || fitsTurned(p)));
  G.stuck = !any;
  if (!G.stuck) { $('stuck').classList.remove('show'); return; }
  if (G.mode === 'battle') return battleOut();
  if (G.mode === 'puzzle') return setTimeout(() => finish(false), 700);
  const canHelp = ['bomb', 'hammer', 'undo'].some(k => (S.inv[k] > 0 || S.coins >= PRICE[k]) && (k !== 'undo' || G.undo));
  if (canHelp) setTimeout(() => { if (G && G.stuck && !G.over) $('stuck').classList.add('show'); }, 450);
  else setTimeout(() => finish(false), 800);
}
function addCoins(n, sound = true) { S.coins += n; G.coinsEarned += n; persist(); if (sound) SND.coin(); refresh(); }

// ---------- power-ups ----------
function usePower(k) {
  if (!G || G.over || fx.anim) return;
  if (powerMode === k) { powerMode = null; tip(''); refresh(); return; }
  if (k === 'undo' && !G.undo) return tip('No move to take back yet');
  if (!S.inv[k]) {
    if (S.coins < PRICE[k]) { SND.bad(); return tip(`Need 🪙${PRICE[k]} to buy`); }
    S.coins -= PRICE[k]; S.inv[k]++; persist(); SND.coin(); tip(`Bought ${({ bomb: 'a fire hydrant', hammer: 'a cornhole bag', undo: 'a mulligan' })[k] || k} for 🪙${PRICE[k]}`);
  }
  if (AIM[k]) { powerMode = k; tip(AIM[k]); $('stuck').classList.remove('show'); if (k === 'hammer') { const f = []; G.board.forEach((row, y) => row.forEach((b, x) => { if (b && !b.lock) f.push(y * N + x); })); G.target = f.length ? f[Math.random() * f.length | 0] : -1; } }
  if (k === 'shuffle') {
    S.inv.shuffle--; chal('power'); G.undo = null; if (SND.jingle) SND.jingle(); floatText('🍦 Ice cream truck!', W / 2, by + bs * .45, '#ff8fc4', 32, 1.2);
    const keep = G.tray.slice(0, 3).map(p => !!p), fresh = genSet(), hold = G.tray[3] || null;
    G.tray = keep.map((k, i) => k ? fresh[i] : null).concat([hold]);
    if (G.tray.slice(0, 3).every(x => !x)) G.tray = fresh.concat([hold]);
    G.rotFree = -1; SND.coin(); afterMove();
  }
  if (k === 'undo') {
    S.inv.undo--; chal('power'); floatText('⛳ Mulligan!', W / 2, by + bs * .45, '#3ddc84', 34, 1); Object.assign(G, JSON.parse(G.undo)); G.undo = null; G.rotFree = -1; SND.pick(); afterMove();
  }
  persist(); refresh();
}
// Drop a block on HOLD to keep it for later; if something is there already, they swap.
function holdPiece(i) {
  [G.tray[i], G.tray[3]] = [G.tray[3] || null, G.tray[i]];
  spins[i] = spins[3] = 0; tone(520, .07, 'triangle', .08); buzz(8);
  if (G.tray.slice(0, 3).every(x => !x)) {
    G.tray = genSet().concat([G.tray[3]]);
    G.sets++;
    if (G.mode === 'classic') dealHazards();
  }
  refresh(); checkStuck(); save();
}
// Tap a block in the tray to turn it a quarter turn clockwise, as many times as you like.
const spins = [0, 0, 0, 0];
function rotatePiece(i) {
  const p = G.tray[i]; if (!p) return;
  G.tray[i] = mkPiece(rot(p.cells), p.color);
  spins[i] = performance.now();
  tone(660, .05, 'triangle', .07); tone(880, .06, 'triangle', .05, .04); buzz(6);
  if (!S.turned) { S.turned = 1; persist(); }
  refresh(); checkStuck(); save();
}
const fitsTurned = p => { let c = p.cells; for (let k = 0; k < 3; k++) { c = rot(c); if (canFitAny(mkPiece(c, p.color))) return true; } return false; };
// Board-aimed power-ups: Bomb (3x3), Line Blaster (row + column), Color Bomb (one color), Hammer (one block).
function aimAt(r, c) {
  const k = powerMode, ids = new Set(), here = G.board[r][c];
  if ((k === 'color' || k === 'hammer') && !here) { SND.bad(); return tip('Tap a block, not an empty square'); }
  if (k === 'bomb') for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) { if (y >= 0 && x >= 0 && y < N && x < N) ids.add(y * N + x); }
  if (k === 'line') for (let j = 0; j < N; j++) { ids.add(r * N + j); ids.add(j * N + c); }
  if (k === 'color') for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const b = G.board[y][x]; if (b && b.k === here.k) ids.add(y * N + x); }
  let hit = false;
  if (k === 'hammer') { ids.add(r * N + c); hit = G.target === r * N + c; if (hit) for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const y = r + dy, x = c + dx; if (y >= 0 && x >= 0 && y < N && x < N) ids.add(y * N + x); } }
  // egg toss: flies up the column from the bottom and takes out the first 3 blocks it hits; if it hits nothing it splats and sticks
  if (k === 'egg') { for (let y = N - 1; y >= 0 && ids.size < 3; y--) { const b = G.board[y][c]; if (b && !b.lock) ids.add(y * N + c); } }
  if (k === 'egg' && !ids.size) {
    let y = N - 1; while (y >= 0 && G.board[y][c]) y--;
    if (y < 0) { SND.bad(); return tip('That column is full of cars!'); }
    S.inv.egg--; chal('power'); persist(); powerMode = null; G.undo = null;
    G.board[y][c] = { k: 8, egg: 3 }; fx.pops.push({ r: y, c, t: 0 }); if (SND.splat) SND.splat(); tip('🍳 Missed! The egg sticks for 3 moves');
    refresh(); return afterMove();
  }
  if (![...ids].some(id => { const b = G.board[id / N | 0][id % N]; return b && !b.lock; })) { SND.bad(); return tip(here && here.lock ? HAZ_TIP.lock : 'Nothing to clear there'); }
  S.inv[k]--; chal('power'); persist(); powerMode = null; tip('');
  G.undo = null;
  if (k === 'bomb' || k === 'hammer') { fx.anim = { k, r, c, ids, hit, t: 0, fired: false, col: here ? here.k : 0 }; refresh(); return; }
  aimClear(k, r, c, ids, hit);
}
// The moment the water or the beanbag lands: the blocks go away.
function aimClear(k, r, c, ids, hit) {
  const cx = bx + (c + .5) * cell, cy = by + (r + .5) * cell;
  const gems = clearCells(ids, cx, cy, 0); G.gemsLeft -= gems;
  if (k === 'bomb') { for (let i = 0; i < 4; i++) burst(cx, cy, i % 2 ? '#8fd3fe' : '#3a86ff', 14, 1.8); fx.shake = 14; buzz([40, 30, 60]); }
  if (k === 'line') { for (let j = 0; j < N; j++) { burst(bx + (j + .5) * cell, cy, '#ff5fa2', 3, 1.4); burst(cx, by + (j + .5) * cell, '#ffd23f', 3, 1.4); } fx.shake = 16; (SND.boing || SND.bomb)(); buzz([30, 20, 30]); floatText('🏰 Boing!', cx, cy, '#ff8fc4', 34, 1.1); }
  if (k === 'color') { for (const id of ids) burst(bx + (id % N + .5) * cell, by + ((id / N | 0) + .5) * cell, '#ff7a1c', 4, 1.1); floatText('🔥 Flare-up! ' + ids.size + ' gone!', W / 2, by + bs * .4, '#ff9f1c', 34, 1.2); fx.shake = 14; (SND.sizzle || SND.bomb)(); buzz([20, 20, 40]); }
  if (k === 'hammer') { burst(cx, cy, hit ? '#ffd23f' : '#c9a36b', hit ? 26 : 12, 1.1); fx.shake = hit ? 14 : 6; buzz(25); if (hit) { floatText('🎯 CORNHOLE! +3🪙', cx, cy, '#ffd23f', 32, 1.3); addCoins(3, false); if (SND.cheer) SND.cheer(2); } else floatText('In the hole!', cx, cy, '#ffd23f', 28, 1); }
  if (k === 'egg') { for (let y = N - 1; y >= 0; y--) burst(bx + (c + .5) * cell, by + (y + .5) * cell, '#fff3c4', 2, .8); (SND.splat || SND.place)(); fx.shake = 8; buzz(20); floatText('🥚 Egg toss!', cx, by + bs * .85, '#fff3c4', 30, 1); }
  refresh(); afterMove();
}
// ---------- power-up animations ----------
// Fire hydrant: it slides in beside the board, "POP THE FIRE HYDRANT!", the cap pops and water sprays the blocks away.
// Cornhole: a hand tosses a beanbag, the block turns into a cornhole board, and the bag slides into the hole.
const ANIM_LEN = { bomb: 1.75, hammer: 1.7 }, ANIM_HIT = { bomb: .95, hammer: 1.3 };
function animTick(dt) {
  const a = fx.anim; if (!a) return;
  a.t += dt;
  if (a.k === 'bomb' && !a.popped && a.t > .5) { a.popped = true; (SND.splash || SND.bomb)(); tone(520, .08, 'square', .07); }
  if (a.k === 'bomb' && a.t > .55) { // spray
    const [hx, hy] = hydrantXY(a), tx = bx + (a.c + .5) * cell, ty = by + (a.r + .5) * cell;
    for (let i = 0; i < 3; i++) { const u = Math.random(), x = hx + (tx - hx) * u, y = hy + (ty - hy) * u - Math.sin(u * Math.PI) * cell * 1.6; fx.parts.push({ x, y, vx: (Math.random() - .5) * 60, vy: -40 + Math.random() * 60, t: 0, life: .35, s: 4 + Math.random() * 5, col: Math.random() < .5 ? '#8fd3fe' : '#d9f2ff' }); }
  }
  if (a.k === 'hammer' && !a.thrown && a.t > .45) { a.thrown = true; tone(300, .12, 'triangle', .06, 0, 1.6); }
  if (a.k === 'hammer' && !a.landed && a.t > .95) { a.landed = true; (SND.thud || SND.place)(); }
  if (!a.fired && a.t >= ANIM_HIT[a.k]) { a.fired = true; aimClear(a.k, a.r, a.c, a.ids, a.hit); }
  if (a.t >= ANIM_LEN[a.k]) fx.anim = null;
}
function hydrantXY(a) { const fromLeft = a.c >= N / 2 ? true : false, ey = by + (a.r + .5) * cell; return [fromLeft ? Math.max(cell * .7, bx - cell * .1) : Math.min(W - cell * .7, bx + bs + cell * .1), ey]; }
function drawHydrant(x, y, s, flip, capOff) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -1 : 1, 1); ctx.lineWidth = s * .06; ctx.strokeStyle = '#1d2450'; ctx.lineJoin = 'round';
  const R = (x0, y0, w, h, col) => { ctx.fillStyle = col; rr(x0, y0, w, h, s * .06); ctx.fill(); ctx.stroke(); };
  R(-s * .32, s * .5, s * .64, s * .14, '#b5001f');           // base
  R(-s * .24, -s * .2, s * .48, s * .72, '#e4002b');          // body
  R(s * .2, -s * .08, s * .22, s * .2, '#e4002b');            // nozzle toward the board
  R(-s * .4, s * .02, s * .18, s * .18, '#e4002b');
  ctx.fillStyle = '#ff4b5c'; ctx.beginPath(); ctx.ellipse(0, -s * .2, s * .3, s * .2, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!capOff) R(-s * .07, -s * .5, s * .14, s * .12, '#e4002b');
  ctx.fillStyle = '#ff8a96'; rr(-s * .17, -s * .14, s * .08, s * .58, s * .04); ctx.fill();
  ctx.restore();
}
function drawBag(x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.fillStyle = '#e4002b'; ctx.strokeStyle = '#1d2450'; ctx.lineWidth = s * .08;
  rr(-s / 2, -s / 2, s, s, s * .25); ctx.fill(); ctx.stroke();
  ctx.setLineDash([s * .1, s * .08]); ctx.strokeStyle = '#ffd6dc'; ctx.lineWidth = s * .05; rr(-s * .34, -s * .34, s * .68, s * .68, s * .16); ctx.stroke(); ctx.restore();
}
function drawBoardBox(x, y, s, k) { // a little cornhole board where the block was
  ctx.save(); ctx.translate(x + s / 2, y + s / 2); ctx.scale(k, k);
  ctx.fillStyle = '#c98a4b'; ctx.strokeStyle = '#1d2450'; ctx.lineWidth = s * .06;
  ctx.beginPath(); ctx.moveTo(-s * .34, -s * .44); ctx.lineTo(s * .34, -s * .44); ctx.lineTo(s * .46, s * .44); ctx.lineTo(-s * .46, s * .44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b3ddf2'; ctx.fillRect(-s * .4, s * .12, s * .8, s * .1);                // flag stripe
  ctx.fillStyle = '#e4002b'; ctx.font = `${s * .18}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✶', 0, s * .3);
  ctx.fillStyle = '#2a1608'; ctx.beginPath(); ctx.arc(0, -s * .2, s * .13, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawAnim() {
  const a = fx.anim; if (!a) return;
  const t = a.t, tx = bx + (a.c + .5) * cell, ty = by + (a.r + .5) * cell, s = cell * 1.7;
  ctx.save();
  if (a.k === 'bomb') {
    const [hx, hy] = hydrantXY(a), fromLeft = hx < tx, inK = Math.min(1, t / .4), outK = Math.max(0, (t - 1.4) / .35);
    const off = (fromLeft ? -1 : 1) * (1 - inK * inK * (3 - 2 * inK) + outK) * (cell * 3);
    if (t > .55 && t < 1.45) { // the water stream
      const sx = hx + (fromLeft ? s * .3 : -s * .3), sy = hy - s * .02;
      ctx.strokeStyle = 'rgba(143,211,254,.85)'; ctx.lineCap = 'round'; ctx.lineWidth = cell * .32;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + tx) / 2, Math.min(sy, ty) - cell * 1.6, tx, ty); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = cell * .1; ctx.setLineDash([cell * .2, cell * .25]); ctx.lineDashOffset = -t * cell * 6; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(143,211,254,.55)'; ctx.beginPath(); ctx.arc(tx, ty, cell * (1.2 + .2 * Math.sin(t * 30)), 0, Math.PI * 2); ctx.fill();
    }
    drawHydrant(hx + off, hy, s, !fromLeft, t > .5);
    if (t > .5 && t < 1) { const k2 = (t - .5) / .5; ctx.fillStyle = '#e4002b'; ctx.strokeStyle = '#1d2450'; ctx.lineWidth = 3; rr(hx + off - s * .07 + k2 * cell * (fromLeft ? -1 : 1), hy - s * .5 - k2 * cell * 2.4 + k2 * k2 * cell * 2, s * .14, s * .12, 4); ctx.fill(); ctx.stroke(); }
    banner('POP THE FIRE HYDRANT!', t, 1.75, '#ff4b5c');
  }
  if (a.k === 'hammer') {
    const hx0 = W / 2, hy0 = trayY + trayH * .7, up = Math.min(1, t / .35), throwK = Math.max(0, Math.min(1, (t - .45) / .5));
    const handY = hy0 + (1 - up) * cell * 2 + (t > .45 ? Math.min(1, (t - .45) / .15) * -cell * .6 : 0) + Math.max(0, t - .8) * cell * 4;
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - .9) * 3);
    ctx.save(); ctx.translate(hx0, handY); ctx.rotate(t < .45 ? .4 : -.3); ctx.font = `${cell * 1.4}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✋', 0, 0); ctx.restore();
    ctx.globalAlpha = 1;
    if (t > .55) drawBoardBox(tx - cell / 2, ty - cell / 2, cell, 1.5 * Math.min(1, (t - .55) / .2) * (t > 1.3 ? Math.max(0, 1 - (t - 1.3) / .25) : 1));
    if (t < .45) drawBag(hx0, handY - cell * .5, cell * .62, 0);
    else if (t < .95) { const u = throwK, x = hx0 + (tx - hx0) * u, y = (hy0 - cell * .5) + (ty + cell * .2 - hy0 + cell * .5) * u - Math.sin(u * Math.PI) * cell * 3; drawBag(x, y, cell * .62 * (1 - u * .2), u * 9); }
    else if (t < 1.3) { const u = (t - .95) / .35; drawBag(tx, ty + cell * .25 - u * cell * .55, cell * .5 * (1 - u * .85), 0); } // slides into the hole
    banner(a.hit ? 'CORNHOLE TOSS! 🎯' : 'CORNHOLE TOSS!', t, 1.7, '#ffd23f');
  }
  ctx.restore();
}
function banner(txt, t, len, col) {
  const k = Math.min(1, t / .25), out = Math.max(0, (t - (len - .3)) / .3), y = by - cell * .2 + (1 - k) * -cell;
  ctx.save(); ctx.globalAlpha = (1 - out); ctx.font = `${Math.min(34, W * .085)}px "Lilita One", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#1d2450'; ctx.strokeText(txt, W / 2, y); ctx.fillStyle = col; ctx.fillText(txt, W / 2, y); ctx.restore();
}
let tipT = 0;
function tip(t) { const el = $('tip'); el.textContent = t; el.classList.toggle('show', !!t); clearTimeout(tipT); if (t) tipT = setTimeout(() => el.classList.remove('show'), 2200); }

// ---------- input ----------
// The tray row: the HOLD box on the left, then the 3 blocks. Index 3 in G.tray is the held block.
const SLOTS = 4;
const slotX = i => W * ((i === 3 ? 0 : i + 1) + .5) / SLOTS;
function trayIndexAt(x, y) {
  if (y < trayY - cell * .3 || y > trayY + trayH + cell * .6) return -1;
  const col = Math.max(0, Math.min(SLOTS - 1, Math.floor(x / (W / SLOTS))));
  return col === 0 ? 3 : col - 1;
}
cv.addEventListener('pointerdown', e => {
  if (!G || G.over || fx.anim) return;
  if (G.mode === 'battle' && (performance.now() < G.start || !G.alive)) return;
  if (AC && AC.state === 'suspended') AC.resume();
  const x = e.clientX, y = e.clientY;
  if (AIM[powerMode]) {
    const c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell);
    if (r >= 0 && c >= 0 && r < N && c < N) aimAt(r, c);
    else { powerMode = null; tip(''); refresh(); }
    return;
  }
  const i = trayIndexAt(x, y);
  if (i < 0 || !G.tray[i]) { if (powerMode) { powerMode = null; tip(''); refresh(); } return; }
  drag = { i, x, y, sx: x, sy: y, touch: e.pointerType !== 'mouse', id: e.pointerId, maybeTap: true, at: performance.now() };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.maybeTap && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 10) { drag.maybeTap = false; SND.pick(); }
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (d.maybeTap) { if (performance.now() - d.at < 500) rotatePiece(d.i); return; }
  if (d.i !== 3 && trayIndexAt(d.x, d.y) === 3) return holdPiece(d.i);
  const s = snapOf(d);
  if (s.ok) place(d.i, s.r, s.c);
  else if (d.y < trayY - cell) SND.bad();
};
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) drag = null; });


// ---------- players, saves and leaderboards ----------
// On davidsbrainrotgames.com the game talks to the shared player server (the same one Gobble Town uses), so a
// name + PIN is the same player in every game. Anywhere else (a preview) it just keeps a name on this phone.
const Cloud = {
  on: false, player: null, ready: null,
  async call(method, path, body) {
    const r = await fetch('api/' + path, { method, cache: 'no-store', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'The game server had a problem. Try again.'); e.status = r.status; e.data = j; throw e; }
    return j;
  },
  start() {
    return this.ready = (async () => {
      try {
        const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 4000);
        const r = await fetch('api/health', { cache: 'no-store', signal: ctl.signal }); clearTimeout(tm);
        const j = r.ok ? await r.json() : null; if (!j || j.server !== 'gobbletown') return;
        this.player = await this.call('POST', 'hello', {}); this.on = true;
        await this.sync();
      } catch (e) { this.on = false; }
      menuText();
    })();
  },
  async sync() {
    if (!this.on) return;
    try {
      const sent = S.coins, j = await this.call('POST', 'bp/sync', { save: S });
      const keep = { sound: S.sound, theme: S.theme, name: S.name }, extra = S.coins - sent;
      Object.assign(S, j.save, keep);
      if (typeof j.save.coins === 'number') { S.cb = j.save.coins; S.coins = j.save.coins + extra; }
      persist(false);
      if (j.player) this.player = Object.assign(this.player || {}, j.player);
      menuText(); if (G) refresh();
    } catch (e) { }
  },
  score(s) { if (this.on) return this.call('POST', 'bp/score', s).then(() => this.call('GET', 'bp/top?day=' + today())).catch(() => null); return Promise.resolve(null); },
};
const myName = () => Cloud.on ? (Cloud.player && Cloud.player.claimed) || '' : S.name || '';
const needName = () => !myName();
let afterWho = null;
function openWho(then) {
  afterWho = then || null;
  $('whoName').value = myName(); $('whoPin').value = ''; $('whoMsg').textContent = ''; $('whoMsg').className = 'msg';
  $('whoBack').style.display = '';
  pinMode('', null);
  if (myName()) checkWho();
  show('who'); setTimeout(() => { try { $('whoName').focus(); } catch (e) { } }, 50);
}
const cleanName = v => String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
// As the name is typed, say whether this is a new player (make up a PIN) or a name that already plays (type your PIN).
let whoT = 0, whoSeq = 0;
function pinMode(name, kind) {
  const L = $('whoPinL'), h = $('whoHint'), p = $('whoPin');
  h.className = 'pinhint' + (kind === 'new' ? ' new' : '');
  if (kind === 'new') { L.textContent = 'Make up a 4-number PIN'; h.textContent = `New player! Make up any 4 numbers and remember them. That's your passcode to be ${name} on any phone and in every game.`; p.type = 'tel'; }
  else if (kind === 'taken') { L.textContent = 'Your PIN'; h.textContent = `${name} already plays here. If that's you, type the PIN you made. If not, pick another name.`; p.type = 'password'; }
  else if (kind === 'mine') { L.textContent = 'Your PIN'; h.textContent = `That's you on this phone. Type your PIN if you have one.`; p.type = 'password'; }
  else { L.textContent = "PIN (make one up if you're new)"; h.textContent = ''; p.type = 'tel'; }
}
async function checkWho() {
  const name = cleanName($('whoName').value), seq = ++whoSeq;
  if (name.length < 2 || !Cloud.on) return pinMode(name, Cloud.on ? null : 'new');
  try { const r = await Cloud.call('POST', 'name', { name, check: true }); if (seq === whoSeq) pinMode(name, r.status === 'mine' ? 'mine' : 'new'); }
  catch (err) { if (seq === whoSeq) pinMode(name, err.status === 409 && err.data && err.data.taken ? 'taken' : null); }
}
$('whoName').addEventListener('input', () => { clearTimeout(whoT); whoT = setTimeout(checkWho, 450); });
function whoMsg(t, ok) { $('whoMsg').textContent = t; $('whoMsg').className = 'msg' + (ok ? ' ok' : ''); }
function freshSave() { const keep = { sound: S.sound, theme: S.theme }; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, JSON.parse(JSON.stringify(DEFAULTS)), keep, { t: 1 }); LS.del(SAVE_KEY + '_classic'); persist(false); }
$('whoForm').onsubmit = async e => {
  e.preventDefault();
  const name = cleanName($('whoName').value), pin = $('whoPin').value.trim();
  if (name.length < 2) return whoMsg('Type your name (at least 2 letters).');
  if (!Cloud.on) { S.name = name; persist(); return whoDone(); }
  const btn = $('whoGo'); btn.disabled = true; whoMsg('…', true);
  try {
    const cur = Cloud.player && Cloud.player.claimed;
    let r = null;
    try { r = await Cloud.call('POST', 'name', { name, check: true }); }
    catch (err) {
      if (err.status !== 409 || !err.data.taken) throw err;
      if (!err.data.hasPin) return whoMsg(err.message);
      if (!/^\d{4}$/.test(pin)) { pinMode(err.data.name, 'taken'); return whoMsg(err.data.name + ' already plays here. If that’s you, type your PIN.'); }
      await Cloud.call('POST', 'restore', { name, pin, profile: {} });      // the same player as in Gobble Town
      freshSave();
      Cloud.player = await Cloud.call('POST', 'hello', {}); await Cloud.sync();
      return whoDone('Welcome back, ' + err.data.name + '!');
    }
    if (r.status === 'mine' && r.mineHasPin) return whoDone();
    if (!/^\d{4}$/.test(pin)) { pinMode(name, 'new'); return whoMsg('Make up 4 numbers for your PIN and remember them.'); }
    if (cur && cur.toLowerCase() !== name.toLowerCase()) {   // someone else on this phone: a new player for them
      freshSave(); Cloud.player = await Cloud.call('POST', 'hello', { fresh: true });
    }
    await Cloud.call('POST', 'name', { name, pin });
    Cloud.player = await Cloud.call('POST', 'hello', {}); await Cloud.sync();
    whoDone();
  } catch (err) { whoMsg(err.message || 'Something went wrong. Try again.'); }
  finally { btn.disabled = false; }
};
function whoDone(hello) {
  menuText();
  if (hello) tip(hello);
  const then = afterWho; afterWho = null;
  if (then) then(); else show('menu');
}
$('whoBack').onclick = () => { afterWho = null; show('menu'); };
$('meBtn').onclick = () => openWho();

// leaderboard
let leadTab = 'classic', leadData = null;
async function openLead() {
  show('lead'); renderLead();
  if (!Cloud.on) return;
  try { leadData = await Cloud.call('GET', 'bp/top?day=' + today()); renderLead(); } catch (e) { $('leadList').innerHTML = '<div class="empty">Couldn’t load the leaderboard. Try again in a bit.</div>'; }
}
function renderLead() {
  document.querySelectorAll('#leadTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === leadTab));
  const el = $('leadList'), you = $('leadYou');
  if (!Cloud.on) { el.innerHTML = '<div class="empty">The leaderboard is on<br><b>blockparty.davidsbrainrotgames.com</b></div>'; you.textContent = ''; return; }
  if (!leadData) { el.innerHTML = '<div class="empty">Loading…</div>'; you.textContent = ''; return; }
  const b = leadData[leadTab] || { list: [], you: null }, unit = leadTab === 'stars' ? ' ⭐' : '';
  const medal = i => ['🥇', '🥈', '🥉'][i] || (i + 1);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  el.innerHTML = b.list.length ? b.list.map((r, i) => `<div class="r${r.you ? ' you' : ''}"><i>${medal(i)}</i><b>${esc(r.name)}</b><span>${r.score.toLocaleString()}${unit}</span></div>`).join('')
    : `<div class="empty">${leadTab === 'daily' ? 'Nobody has played today’s puzzle yet.<br>Be the first!' : 'No scores yet. Be the first!'}</div>`;
  you.textContent = b.you ? `You're #${b.you.rank} with ${b.you.score.toLocaleString()}${unit}` : (myName() ? 'Play to get on the board!' : '');
}
document.querySelectorAll('#leadTabs button').forEach(b => b.onclick = () => { leadTab = b.dataset.t; renderLead(); });


// ---------- Block Battle (multiplayer) ----------
// Each phone plays its own board. Lines you clear drop gray junk on a rival's board 2.5 s later, unless they
// clear lines first to block it. Last one with room wins; when the 3 minutes run out, the best score wins.
const MP = { id: null, timer: 0, phase: null, view: null, out: 0, incoming: [], busy: false, hits: {} };
const mpId = () => MP.id || (MP.id = (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Math.random().toString(36).slice(2) + Date.now().toString(36)));
async function mpCall(action, body) {
  const r = await fetch('api/bb/' + action, { method: 'POST', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ id: mpId() }, body || {})) });
  if (!r.ok) throw new Error('server'); return r.json();
}
function mpStop() { clearInterval(MP.timer); MP.timer = 0; MP.phase = null; MP.view = null; MP.out = 0; MP.incoming = []; }
async function openBattle() {
  if (!Cloud.on) { show('menu'); return tip('Multiplayer works on davidsbrainrotgames.com'); }
  mpStop(); G = null; show('mp'); renderLobby(null);
  try { onMp(await mpCall('join', { name: myName() })); } catch (e) { $('mpMsg').textContent = 'Couldn’t reach the game server. Try again.'; return; }
  MP.timer = setInterval(mpPoll, 450);
}
$('mpCancel').onclick = () => { mpCall('leave').catch(() => { }); mpStop(); show('menu'); };
async function mpPoll() {
  if (MP.busy) return; MP.busy = true;
  try {
    const body = {}, inGame = G && G.mode === 'battle' && MP.phase === 'play';
    if (inGame) Object.assign(body, { b: BPCore.pack(G.board), score: G.score, attack: MP.out, dead: !G.alive });
    const v = await mpCall('poll', body);
    if (inGame) MP.out -= body.attack;
    onMp(v);
  } catch (e) { }
  MP.busy = false;
}
function onMp(v) {
  if (!v || v.phase === 'gone') { const wasLobby = $('mp').classList.contains('show'); mpStop(); if (wasLobby) { show('menu'); tip('The lobby closed. Try again!'); } return; }
  MP.view = v;
  if (v.phase === 'lobby') return renderLobby(v);
  if (!MP.phase) startBattle(v);
  if (v.junk) { MP.incoming.push({ n: v.junk, at: performance.now() + 2500 }); SND.bad(); buzz(30); }
  for (const p of v.players) { const was = MP.hits[p.name] || 0; if (p.hits > was && !p.you) p.flash = performance.now(); MP.hits[p.name] = p.hits; }
  if (v.phase === 'over') battleOver(v); else MP.phase = 'play';
  refresh();
}
function renderLobby(v) {
  const list = v ? v.players : [], max = v ? v.max : 4, esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  $('mpList').innerHTML = Array.from({ length: max }, (_, i) => list[i]
    ? `<div class="r${list[i].you ? ' you' : ''}"><i>${i + 1}</i><b>${esc(list[i].name)}</b><span>${list[i].you ? 'You' : 'Ready'}</span></div>`
    : `<div class="r wait"><i>${i + 1}</i><b>Waiting…</b><span>🤖 if empty</span></div>`).join('');
  $('mpMsg').textContent = !v ? 'Finding players…' : `Starting in ${Math.ceil(v.startIn / 1000)}… computer players fill empty spots`;
}
function startBattle(v) {
  newGame('battle');
  G.start = performance.now() + v.startIn; MP.phase = 'play'; MP.hits = {};
  layout(); refresh();
}
function battleAttack(L) {
  let atk = BPCore.attackFor(L, G.combo);
  if (!atk) return;
  let blocked = 0;
  while (atk > 0 && MP.incoming.length) { const j = MP.incoming[0], k = Math.min(j.n, atk); j.n -= k; atk -= k; blocked += k; if (!j.n) MP.incoming.shift(); }
  if (blocked) floatText('🛡️ Blocked ' + blocked, W / 2, by + bs * .25, '#22c7d6', 30, 1.1);
  if (atk) { MP.out += atk; floatText('⚔️ ' + atk + ' junk sent!', W / 2, by + bs * .8, '#ff9f1c', 32, 1.2); }
}
function battleTick() {
  if (!G.alive || G.over) return;
  const t = performance.now();
  while (MP.incoming.length && MP.incoming[0].at <= t) {
    const j = MP.incoming.shift(), cells = BPCore.addJunk(G.board, j.n, Math.random);
    for (const [r, c] of cells) { fx.pops.push({ r, c, t: 0 }); burst(bx + (c + .5) * cell, by + (r + .5) * cell, '#8d93ad', 3); }
    fx.shake = 14; SND.bomb(); buzz([30, 20, 30]);
    floatText('💥 ' + j.n + ' junk!', W / 2, by + bs * .45, '#ff4d5e', 38, 1.1);
    checkStuck(); refresh();
  }
}
function battleOut() {
  if (!G.alive) return;
  G.alive = false; SND.over(); buzz(200);
  $('stuck').querySelector('h3').textContent = 'You’re out!';
  $('stuck').querySelector('p').textContent = 'No room left. Watching the others…';
  $('giveUp').style.display = 'none'; $('stuck').classList.add('show');
  mpPoll();
}
function battleGoal() {
  const v = MP.view, inc = MP.incoming.reduce((a, j) => a + j.n, 0);
  let tl = v ? Math.ceil(v.timeLeft / 1000) : 180;
  const clock = `⏱ ${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}`;
  return clock + (inc ? ` <span style="color:#ff6b7d">⚠️ ${inc} junk coming!</span>` : '');
}
function drawBattle() {
  const v = MP.view, t = performance.now();
  if (v) {
    const rivals = v.players.filter(p => !p.you), n = rivals.length, w = W / Math.max(3, n);
    rivals.forEach((p, i) => {
      const bsz = 46, cs = bsz / 8, x0 = w * i + 10, y0 = miniY + 6;
      ctx.globalAlpha = p.alive ? 1 : .45;
      ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(x0 - 3, y0 - 3, bsz + 6, bsz + 6, 7); ctx.fill();
      if (p.flash && t - p.flash < 600) { ctx.strokeStyle = '#ff9f1c'; ctx.lineWidth = 3; rr(x0 - 4, y0 - 4, bsz + 8, bsz + 8, 8); ctx.stroke(); }
      for (let k = 0; k < 64; k++) { const ch = p.b[k]; if (ch === '.') continue; ctx.fillStyle = PAL[ch === 'x' ? 8 : +ch].c; ctx.fillRect(x0 + (k % 8) * cs + .5, y0 + (k >> 3) * cs + .5, cs - 1, cs - 1); }
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff';
      ctx.font = '900 13px Nunito,ui-rounded,system-ui,sans-serif';
      ctx.fillText(p.name.length > 9 ? p.name.slice(0, 8) + '…' : p.name, x0 + bsz + 7, y0 + 4, w - bsz - 20);
      ctx.font = '400 17px "Lilita One","Arial Rounded MT Bold",sans-serif';
      ctx.fillText(p.alive ? String(p.score) : '❌ out', x0 + bsz + 7, y0 + 22, w - bsz - 20);
      ctx.globalAlpha = 1;
    });
  }
  if (G.start && t < G.start + 700) {
    const left = (G.start - t) / 1000, txt = left > 0 ? String(Math.ceil(left)) : 'GO!';
    ctx.fillStyle = 'rgba(10,12,40,.45)'; ctx.fillRect(bx, by, bs, bs);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 ${Math.round(bs * .32)}px "Lilita One","Arial Rounded MT Bold",sans-serif`;
    ctx.lineWidth = 12; ctx.strokeStyle = '#1d2450'; ctx.strokeText(txt, W / 2, by + bs / 2);
    ctx.fillStyle = left > 0 ? '#ffd23f' : '#3ddc84'; ctx.fillText(txt, W / 2, by + bs / 2);
  }
}
function battleOver(v) {
  if (MP.phase === 'over') return;
  MP.phase = 'over'; clearInterval(MP.timer); MP.timer = 0;
  chal('battle');
  G.over = true; G.alive = false; $('stuck').classList.remove('show');
  const me = v.players.find(p => p.you) || {}, place = me.place || v.players.length;
  const prize = [0, 30, 15, 8, 3][place] || 0; if (prize) addCoins(prize, false);
  const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const rank = v.players.slice().sort((a, b) => (a.place || 9) - (b.place || 9));
  $('oTitle').innerHTML = place === 1 ? '🏆 You win!' : `#${place} of ${v.players.length}`;
  $('oStars').textContent = '';
  $('oScore').textContent = G.score;
  $('oInfo').innerHTML = rank.map(p => `${['🥇', '🥈', '🥉'][p.place - 1] || '#' + p.place} ${p.you ? '<b>' + esc(p.name) + '</b>' : esc(p.name)} · ${p.score}`).join('<br>') + `<br>🪙 +${prize} coins`;
  $('oMain').textContent = 'Play again';
  if (place === 1) { confetti(); SND.win(); } else SND.over();
  setTimeout(() => show('over'), 900); refresh();
}
function leaveBattle() { if (MP.timer || MP.phase) { mpCall('leave').catch(() => { }); mpStop(); } $('giveUp').style.display = ''; $('stuck').querySelector('h3').textContent = 'No room!'; $('stuck').querySelector('p').textContent = 'Use a power-up to keep going.'; }

// ---------- daily challenges + login streak ----------
// Three new challenges every day (the same three for everyone), each paying coins or power-ups when claimed.
const CHALS = [
  { id: 'lines', ev: 'lines', goal: 25, txt: 'Clear 25 lines', pay: { coins: 40 } },
  { id: 'lines2', ev: 'lines', goal: 60, txt: 'Clear 60 lines', pay: { coins: 80 } },
  { id: 'combo', ev: 'combo', max: 1, goal: 4, txt: 'Reach a 4x combo', pay: { coins: 50 } },
  { id: 'multi', ev: 'multi', goal: 3, txt: 'Clear 2+ lines at once, 3 times', pay: { bomb: 1 } },
  { id: 'same', ev: 'same', goal: 1, txt: 'Clear a line all one color 🌈', pay: { bomb: 1 } },
  { id: 'c1500', ev: 'classic', max: 1, goal: 1500, txt: 'Score 1,500 in one Classic game', pay: { coins: 60 } },
  { id: 'c3000', ev: 'classic', max: 1, goal: 3000, txt: 'Score 3,000 in one Classic game', pay: { coins: 100 } },
  { id: 'blitz', ev: 'blitz', max: 1, goal: 800, txt: 'Score 800 beating the Streetlights', pay: { hammer: 2 } },
  { id: 'adv', ev: 'adv', goal: 2, txt: 'Beat 2 Adventure levels', pay: { coins: 50 } },
  { id: 'daily', ev: 'daily', goal: 1, txt: "Play today's Daily puzzle", pay: { undo: 2 } },
  { id: 'powers', ev: 'power', goal: 3, txt: 'Use 3 power-ups', pay: { coins: 40 } },
  { id: 'bombs', ev: 'saved', goal: 2, txt: 'Clear 2 rain clouds 🌧️', pay: { hammer: 2 } },
  { id: 'battle', ev: 'battle', goal: 1, txt: 'Play a Block Battle', pay: { coins: 60 } },
  { id: 'place', ev: 'place', goal: 80, txt: 'Place 80 blocks', pay: { undo: 2 } },
  { id: 'clear', ev: 'allclear', goal: 1, txt: 'Clear the whole board', pay: { coins: 120 } },
];
const LOGIN_PAY = [{ coins: 20 }, { coins: 30 }, { hammer: 2 }, { coins: 50 }, { bomb: 1, undo: 1 }, { coins: 80 }, { coins: 150, bomb: 1 }];
const payText = pay => Object.entries(pay).map(([k, n]) => k === 'coins' ? '🪙' + n : n + ' ' + ({ bomb: '🚒', shuffle: '🍦', undo: '⛳', hammer: '🎯', line: '🏰', color: '🔥', egg: '🥚' })[k]).join(' + ');
function givePay(pay) { for (const [k, n] of Object.entries(pay)) { if (k === 'coins') S.coins += n; else S.inv[k] = (S.inv[k] || 0) + n; } persist(); menuText(); refresh(); }
function dayStr(off = 0) { const d = new Date(); d.setDate(d.getDate() + off); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function todayChals() {
  const d = today();
  if (!S.ch || S.ch.date !== d) {
    const r = mulberry(+d.replace(/-/g, '') * 31 + 7), pool = CHALS.map(c => c.id), pick = [];
    while (pick.length < 3) { const id = pool.splice(r() * pool.length | 0, 1)[0]; if (id === 'lines2' && pick.includes('lines') || id === 'lines' && pick.includes('lines2') || id === 'c3000' && pick.includes('c1500') || id === 'c1500' && pick.includes('c3000')) continue; pick.push(id); }
    S.ch = { date: d, list: pick.map(id => ({ id, n: 0, got: 0 })) }; persist(false);
  }
  return S.ch.list.map(x => Object.assign({}, CHALS.find(c => c.id === x.id), x));
}
function chal(ev, n = 1) {
  if (!G || BGMODE) return;
  todayChals();
  let done = false;
  for (const x of S.ch.list) {
    const c = CHALS.find(c => c.id === x.id); if (!c || c.ev !== ev || x.n >= c.goal) continue;
    x.n = Math.min(c.goal, c.max ? Math.max(x.n, n) : x.n + n);
    if (x.n >= c.goal) { done = true; setTimeout(() => tip('⭐ Challenge done: ' + c.txt + '!'), 600); }
  }
  persist(false); if (done) { tone(880, .1, 'triangle', .1); tone(1175, .14, 'triangle', .1, .1); menuText(); }
}
const chalsReady = () => todayChals().filter(c => c.n >= c.goal && !c.got).length;
function openChals() {
  const L = todayChals();
  $('chalList').innerHTML = L.map((c, i) => `<div class="ch${c.got ? ' got' : ''}"><div class="t"><b>${c.txt}</b><span class="bar"><i style="width:${Math.round(100 * Math.min(1, c.n / c.goal))}%"></i></span><small>${c.got ? 'Claimed ✓' : Math.min(c.n, c.goal).toLocaleString() + ' / ' + c.goal.toLocaleString()}</small></div>` +
    `<button class="claim" data-i="${i}" ${c.n >= c.goal && !c.got ? '' : 'disabled'}>${payText(c.pay)}</button></div>`).join('');
  $('chalList').querySelectorAll('.claim').forEach(b => b.onclick = () => {
    const x = S.ch.list[+b.dataset.i], c = CHALS.find(c => c.id === x.id); if (x.got || x.n < c.goal) return;
    x.got = 1; givePay(c.pay); SND.coin(); openChals();
  });
  const st = (S.login || {}).streak || 0;
  $('chalLogin').innerHTML = `🔥 ${st} day login streak · new challenges at midnight`;
  show('chal');
}
// The first visit each day pays a reward that grows over a 7-day streak.
function checkLogin() {
  if (BGMODE) return;
  const d = today(), L = S.login || { last: '', streak: 0 };
  if (L.last === d) return;
  L.streak = L.last === dayStr(-1) ? L.streak + 1 : 1; L.last = d; S.login = L;
  const day = (L.streak - 1) % 7, pay = LOGIN_PAY[day];
  givePay(pay);
  $('loginDays').innerHTML = LOGIN_PAY.map((p, i) => `<div class="${i < day ? 'past' : i === day ? 'now' : ''}"><small>Day ${i + 1}</small>${payText(p)}</div>`).join('');
  $('loginTitle').textContent = L.streak > 1 ? `🔥 ${L.streak} days in a row!` : 'Welcome back!';
  $('loginGot').textContent = 'You got ' + payText(pay);
  setTimeout(() => { if ($('menu').classList.contains('show')) show('login'); }, 700);
}

// ---------- UI ----------
function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === id)); document.body.classList.toggle('home', HOME.includes(id)); }
const HOME = ['menu', 'levels', 'help', 'who', 'lead', 'mp', 'chal', 'login', 'shop'];
function refresh() {
  $('coinN').textContent = S.coins;
  if (!G) return;
  $('score').textContent = G.score;
  const best = G.mode === 'classic' ? S.best : G.mode === 'blitz' ? S.blitzBest || 0 : G.mode === 'daily' ? (S.daily.date === today() ? S.daily.best : 0) : 0;
  $('best').textContent = G.mode === 'battle' ? '⚔️ Block Battle' : G.mode === 'adventure' ? `${hoodOf(G.level).icon} ${hoodOf(G.level).name} · ${G.level}` : G.mode === 'puzzle' ? `🧩 Puzzle ${G.level}` : `👑 ${Math.max(best, G.score)}`;
  const tl = Math.max(0, Math.ceil(G.timeLeft || 0));
  if (G.mode === 'classic') {
    const { level, cleared, goal } = classicStage(G.lines);
    $('goal').innerHTML = `<b>Level ${level}</b><span>${cleared}/${goal} lines</span>`;
    $('goal').style.setProperty('--progress', (100 * cleared / goal) + '%');
    const interval = roadworkInterval(level), left = interval - (G.since % interval);
    const pressure = $('roadwork');
    pressure.textContent = level === 1 ? 'Clear lines to level up' : `🚧 Clear a line in ${left} ${left === 1 ? 'move' : 'moves'} to avoid roadwork`;
    pressure.classList.toggle('urgent', level >= 2 && left <= 2);
  } else $('goal').innerHTML = G.mode === 'blitz' ? `<span style="color:${tl <= 10 ? '#ff6b7d' : '#fff'}">⏱ ${Math.floor(tl / 60)}:${String(tl % 60).padStart(2, '0')}</span> · ⚡ ${gameLevel()}` : G.mode === 'battle' ? battleGoal() : G.mode === 'adventure' ? `💎 ${Math.max(0, G.gemsLeft)} left` : G.mode === 'puzzle' ? `💎 ${Math.max(0, G.gemsLeft)} · 🧱 ${G.tray.filter(Boolean).length + G.queue.length} blocks` : G.mode === 'daily' ? `📅 Set ${G.sets}/${DAILY_SETS}` : '';
  $('combo').innerHTML = G.combo ? `🔥 Combo ${G.combo} <span class="dots">${[0, 1, 2].map(j => `<i class="${j < 3 - G.since ? '' : 'off'}"></i>`).join('')}</span>` : '';
  document.querySelectorAll('#powers button').forEach(b => {
    const k = b.dataset.p, n = S.inv[k], badge = b.querySelector('b');
    badge.textContent = n > 0 ? n : '🪙' + PRICE[k]; badge.className = n > 0 ? '' : 'buy';
    b.classList.toggle('on', powerMode === k);
    b.disabled = k === 'undo' && !G.undo;
  });
}
function save() {
  if (!G) return;
  if (G.mode === 'classic' && !G.over) LS.set(SAVE_KEY + '_classic', JSON.stringify(Object.assign({}, G, { undo: null })));
}
function startPlay() {
  powerMode = null; drag = null; fx.clears = []; fx.parts = []; fx.texts = []; fx.pops = []; fx.anim = null;
  show(null); $('stuck').classList.remove('show');
  document.body.classList.add('playing');
  document.body.classList.toggle('classic', G.mode === 'classic');
  document.body.classList.toggle('battle', G.mode === 'battle');
  document.body.classList.toggle('puzzle', G.mode === 'puzzle');
  layout(); refresh(); checkStuck(); save();
  if (G.mode !== 'battle' && window.playIntro) playIntro(() => { if (!S.turned) setTimeout(() => tip('Tip: tap a block to turn it ↻'), 900); });
  else if (!S.turned) setTimeout(() => tip('Tip: tap a block to turn it ↻'), 900);
}
function finish(win) {
  if (!G || G.over) return;
  G.over = true; G.stuck = false; $('stuck').classList.remove('show'); powerMode = null;
  let title = 'Game Over', info = '', main = 'Play again', stars = '';
  if (G.mode === 'classic') {
    LS.del(SAVE_KEY + '_classic');
    const newBest = G.score > S.best; if (newBest) S.best = G.score;
    const bonus = Math.floor(G.score / 100); if (bonus) addCoins(bonus, false);
    title = newBest && G.score > 0 ? '🎉 New Best!' : 'Game Over';
    info = `Level ${gameLevel()} · ${G.lines} lines · Best ${S.best}<br>🪙 +${G.coinsEarned} coins`;
    if (newBest && G.score > 0) confetti();
  } else if (G.mode === 'blitz') {
    const newBest = G.score > (S.blitzBest || 0); if (newBest) S.blitzBest = G.score;
    const bonus = Math.floor(G.score / 100); if (bonus) addCoins(bonus, false);
    title = G.timeUp ? (newBest && G.score > 0 ? '🌃 Lights on! New best!' : '🌃 Streetlights are on!') : 'Out of room!';
    info = `Streetlights best ${S.blitzBest} · level ${gameLevel()}<br>🪙 +${G.coinsEarned} coins`;
    if (newBest && G.score > 0) confetti();
  } else if (G.mode === 'puzzle') {
    if (win) {
      const st = Math.max(1, 4 - puzAttempt);
      S.puz = S.puz || []; S.puz[G.level - 1] = Math.max(S.puz[G.level - 1] || 0, st);
      addCoins(8 + G.level, false);
      title = `🧩 Puzzle ${G.level} solved!`; stars = '⭐'.repeat(st) + '☆'.repeat(3 - st);
      info = `${puzAttempt === 1 ? 'First try!' : 'Solved on try ' + puzAttempt} · 🪙 +${G.coinsEarned} coins`; main = G.level < PUZZLES ? 'Next puzzle' : 'Play again';
      confetti(); SND.win();
    } else { title = '🧩 Not quite!'; info = `💎 ${G.gemsLeft} gem${G.gemsLeft === 1 ? '' : 's'} left. Every block fits somewhere: try turning them.`; main = 'Try again'; }
  } else if (G.mode === 'adventure') {
    if (win) {
      const st = G.moves <= G.par ? 3 : G.moves <= G.par * 1.5 ? 2 : 1;
      S.adv[G.level - 1] = Math.max(S.adv[G.level - 1] || 0, st);
      addCoins(10 + G.level, false); chal('adv');
      title = `Level ${G.level} done!`; stars = '⭐'.repeat(st) + '☆'.repeat(3 - st);
      info = `${G.moves} moves · 🪙 +${G.coinsEarned} coins`; main = G.level < LEVELS ? 'Next level' : 'Play again';
      confetti(); SND.win();
    } else { title = 'Out of room!'; info = `💎 ${G.gemsLeft} gems were left`; main = 'Try again'; }
  } else {
    const d = today(), first = S.daily.date !== d;
    if (first) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      const yd = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
      S.daily.streak = S.daily.last === yd ? S.daily.streak + 1 : 1; S.daily.last = d; S.daily.date = d; S.daily.best = 0;
      addCoins(15, false);
    }
    chal('daily');
    const nb = G.score > S.daily.best; if (nb) S.daily.best = G.score;
    title = G.sets >= DAILY_SETS && G.tray.slice(0, 3).every(x => !x) ? '📅 Puzzle done!' : '📅 Out of room!';
    info = `Today's best ${S.daily.best} · 🔥 ${S.daily.streak} day streak<br>Come back tomorrow for a new puzzle`;
    main = 'Try again';
    if (nb) confetti();
  }
  S.games++; persist();
  const sent = G.mode === 'classic' || G.mode === 'blitz' ? { mode: G.mode, score: G.score } : G.mode === 'daily' ? { mode: 'daily', score: G.score, day: today() } : win ? { mode: 'adventure', score: G.score, level: G.level } : null;
  if (sent) Cloud.score(sent).then(top => setTimeout(() => {
    const b = top && top[sent.mode === 'adventure' ? 'stars' : sent.mode];
    if (b && b.you && $('over').classList.contains('show')) $('oInfo').innerHTML += `<br>🏆 You're <b>#${b.you.rank}</b> on the ${sent.mode === 'daily' ? 'today' : sent.mode === 'adventure' ? 'stars' : sent.mode === 'blitz' ? 'Streetlights' : 'Classic'} leaderboard`;
  }, 1000));
  if (!win) SND.over();
  $('oTitle').innerHTML = title; $('oScore').textContent = G.score; $('oInfo').innerHTML = info; $('oMain').textContent = main; $('oStars').textContent = stars;
  setTimeout(() => show('over'), win ? 900 : 300);
  refresh(); menuText();
}
function confetti() { for (let i = 0; i < 6; i++) setTimeout(() => burst(W * (.2 + Math.random() * .6), H * .3, PAL[i % 8].c, 25, 1.4), i * 120); }
$('oMain').onclick = () => {
  if (G.mode === 'battle') return go('battle');
  if (G.mode === 'adventure' && G.gemsLeft <= 0 && G.level < LEVELS) newGame('adventure', G.level + 1);
  else if (G.mode === 'puzzle') { const won = G.gemsLeft <= 0; puzAttempt = won ? 1 : puzAttempt + 1; newGame('puzzle', won && G.level < PUZZLES ? G.level + 1 : G.level); }
  else newGame(G.mode, G.level);
};
$('pauseBtn').onclick = () => { if (G && !G.over) show('pause'); };
$('resume').onclick = () => show(null);
$('restart').onclick = () => { if (G.mode === 'battle') return; if (G.mode === 'puzzle') puzAttempt++; if (G.mode === 'classic') LS.del(SAVE_KEY + '_classic'); newGame(G.mode, G.level); };
$('giveUp').onclick = () => finish(false);
document.querySelectorAll('#powers button').forEach(b => b.onclick = () => usePower(b.dataset.p));
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
async function go(where) {
  if (where === 'home') { leaveBattle(); document.body.classList.remove('battle'); menuText(); show('menu'); return; }
  if (where === 'lead') return openLead();
  if (where === 'chal') return openChals();
  if (['classic', 'adventure', 'daily', 'battle', 'blitz'].includes(where)) {
    if (Cloud.ready) await Cloud.ready;
    if (needName()) return openWho(() => go(where));
  }
  if (where === 'classic') {
    const s = LS.get(SAVE_KEY + '_classic');
    if (s) { try { G = JSON.parse(s); G.undo = null; return startPlay(); } catch (e) { } }
    return newGame('classic');
  }
  if (where === 'adventure') { buildLevelGrid(); show('levels'); return; }
  if (where === 'daily') return newGame('daily');
  if (where === 'battle') return openBattle();
  if (where === 'blitz') return newGame('blitz');
}
function nextLevel(L = S.adv, max = LEVELS) { let i = 0; while ((L || [])[i]) i++; return Math.min(i + 1, max); }
let lvKind = 'adventure';
document.querySelectorAll('#lvTabs button').forEach(b => b.onclick = () => { lvKind = b.dataset.k; buildLevelGrid(); });
function buildLevelGrid() {
  const puz = lvKind === 'puzzle', L = puz ? S.puz || [] : S.adv, max = puz ? PUZZLES : LEVELS;
  document.querySelectorAll('#lvTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === lvKind));
  $('lvWhy').textContent = puz ? 'Use exactly the blocks you get to clear every 💎 line. Tap blocks to turn them!' : 'Party across 8 Chicago neighborhoods! Clear the lines with 💎 gems to collect them all.';
  const nx = nextLevel(L, max), g = $('lvGrid'); g.innerHTML = '';
  for (let n = 1; n <= max; n++) {
    const hd = !puz && HOODS.find(h => h.from === n);
    if (hd) { const t = document.createElement('div'); t.className = 'hood'; t.textContent = hd.icon + ' ' + hd.name; g.appendChild(t); }
    const b = document.createElement('button'); const st = L[n - 1] || 0;
    b.className = 'lv' + (n > nx ? ' lock' : n === nx ? ' next' : '');
    b.innerHTML = n > nx ? '🔒' : `${n}<small>${'★'.repeat(st)}</small>`;
    if (n <= nx) b.onclick = () => { if (puz) puzAttempt = 1; newGame(lvKind, n); };
    g.appendChild(b);
  }
  setTimeout(() => { const el = g.querySelector('.next'); if (el) el.scrollIntoView({ block: 'center' }); }, 0);
}
function menuText() {
  const cont = LS.get(SAVE_KEY + '_classic');
  $('mClassic').textContent = (cont ? 'Continue · ' : '') + 'Best ' + S.best;
  $('mAdv').textContent = hoodOf(nextLevel()).name + ' · ' + S.adv.reduce((a, b) => a + (b || 0), 0) + '★';
  $('mDaily').textContent = S.daily.date === today() ? `Best ${S.daily.best} · 🔥${S.daily.streak}` : (S.daily.streak ? `New! 🔥${S.daily.streak}` : 'New today!');
  $('soundBtn').textContent = S.sound ? '🔊' : '🔇';
  $('mName').textContent = myName() || 'Your name';
  $('mBlitz').textContent = S.blitzBest ? 'Best ' + S.blitzBest : 'Beat them!';
  const rd = chalsReady(); $('chalBtn').classList.toggle('ready', rd > 0); $('chalN').textContent = rd || '';
  $('mCoins').textContent = S.coins;
  $('coinN').textContent = S.coins; $('mCoins').textContent = S.coins;
}
$('soundBtn').onclick = () => { S.sound = !S.sound; persist(); menuText(); };
$('themeBtn').onclick = () => openShop();
$('coinPill').onclick = () => openShop();
const owns = it => !it.price || (S.owned || []).includes(it.id);
function openShop() {
  const using = it => it.kind === 'skin' ? (S.skin || 'classic') === it.id : S.theme === it.id;
  for (const kind of ['skin', 'theme']) {
    const box = $(kind === 'skin' ? 'shopSkins' : 'shopThemes'); box.innerHTML = '';
    for (const it of SHOP.filter(x => x.kind === kind)) {
      const el = document.createElement('button'); el.className = 'it' + (using(it) ? ' on' : '');
      el.innerHTML = `<canvas width="120" height="84"></canvas><b>${it.name}</b><span>${using(it) ? '✓ Using' : owns(it) ? 'Use' : '🪙 ' + it.price}</span>`;
      if (it.bg) el.querySelector('canvas').style.background = `linear-gradient(160deg,${it.bg[0]},${it.bg[1]})`;
      previewItem(el.querySelector('canvas'), it);
      el.onclick = () => buyItem(it);
      box.appendChild(el);
    }
  }
  $('shopCoins').textContent = S.coins;
  show('shop');
}
function previewItem(cv2, it) {
  const c2 = cv2.getContext('2d'), keep = ctx; ctx = c2;
  const s = 30, ox = (120 - s * 3) / 2, oy = (84 - s * 2) / 2;
  [[0, 0, 0], [0, 1, 2], [0, 2, 3], [1, 0, 5], [1, 1, 6], [1, 2, 7]].forEach(([r, c, k]) => {
    if (it.kind === 'theme') { c2.fillStyle = THEMES[it.id].cell; rr(ox + c * s + 2, oy + r * s + 2, s - 4, s - 4, 6); c2.fill(); if ((r + c) % 2) block(ox + c * s, oy + r * s, s, k); }
    else block(ox + c * s, oy + r * s, s, k, 1, false, it.id);
  });
  ctx = keep;
}
function buyItem(it) {
  if (!owns(it)) {
    if (S.coins < it.price) { SND.bad(); return tip(`Need 🪙${it.price - S.coins} more`); }
    S.coins -= it.price; S.owned = (S.owned || []).concat(it.id); SND.coin(); confetti();
  }
  if (it.kind === 'skin') S.skin = it.id; else { S.theme = it.id; applyTheme(); }
  persist(); menuText(); openShop();
}
$('helpBtn').onclick = () => show('help');
function applyTheme() { for (const t of THEME_ORDER) document.body.classList.toggle('t-' + t, t === S.theme); }
(function logo() {
  const cols = ['#e4002b', '#ffffff', '#e4002b', '#ffffff', '#e4002b'];   // Chicago flag red and white
  $('l2').innerHTML = [...'PARTY'].map((ch, i) => `<span style="color:${cols[i]};animation-delay:${i * .12}s">${ch}</span>`).join('');
})();
addEventListener('resize', () => { layout(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

applyTheme(); menuText(); layout(); show('menu'); if (!BGMODE) Cloud.start(); Promise.resolve(Cloud.ready).catch(() => { }).then(checkLogin); if (BGMODE) document.body.classList.add('bgmode'); requestAnimationFrame(tick);
window.BP = { get G() { return G; }, place, newGame, fits, layout: () => ({ bx, by, cell, trayY, trayH, W }) };
