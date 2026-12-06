/* Block Party rules shared by the phone and the Mac's match server (Block Battle multiplayer).
   Works in the browser (window.BPCore) and in Node (require). */
(function (root) {
  'use strict';
  const N = 8, COLORS = 8, JUNK = 8;          // colors 0-7 are blocks, 8 is gray junk
  const BASE = [
    ['X', 3], ['XX', 6], ['XXX', 7], ['XXXX', 6], ['XXXXX', 4],
    ['XX/XX', 7], ['XXX/XXX/XXX', 3], ['XXX/XXX', 5],
    ['X./XX', 7], ['X./X./XX', 6], ['X../X../XXX', 4],
    ['XXX/.X.', 5], ['XX./.XX', 4], ['X./.X', 2],
  ];
  const parse = s => { const o = []; s.split('/').forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 'X') o.push([r, c]); })); return o; };
  const norm = cells => { const mr = Math.min(...cells.map(a => a[0])), mc = Math.min(...cells.map(a => a[1])); return cells.map(([r, c]) => [r - mr, c - mc]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
  const rot = cells => norm(cells.map(([r, c]) => [c, -r]));
  const flip = cells => norm(cells.map(([r, c]) => [r, -c]));
  const key = cells => cells.map(a => a.join(',')).join(';');
  const SHAPES = BASE.map(([s, w]) => {
    const vars = [], seen = new Set(), base = norm(parse(s));
    for (const m of [base, flip(base)]) { let x = m; for (let i = 0; i < 4; i++) { const k = key(x); if (!seen.has(k)) { seen.add(k); vars.push(x); } x = rot(x); } }
    return { vars, w, size: base.length };
  });
  const mkPiece = (cells, color) => ({ cells, color, h: Math.max(...cells.map(a => a[0])) + 1, w: Math.max(...cells.map(a => a[1])) + 1 });
  const empty = () => Array.from({ length: N }, () => Array(N).fill(null));
  const filled = b => b.flat().filter(Boolean).length;
  function fits(b, p, r, c) { for (const [dr, dc] of p.cells) { const y = r + dr, x = c + dc; if (y < 0 || x < 0 || y >= N || x >= N || b[y][x]) return false; } return true; }
  function canFitAny(b, p) { for (let r = 0; r <= N - p.h; r++) for (let c = 0; c <= N - p.w; c++) if (fits(b, p, r, c)) return true; return false; }
  function randPiece(rnd, fill) {
    let tot = 0; const ws = SHAPES.map(s => { let w = s.w; if (fill > .45 && s.size >= 5) w *= .35; if (fill > .45 && s.size <= 3) w *= 1.8; tot += w; return w; });
    let x = rnd() * tot, i = 0; while (x > ws[i]) { x -= ws[i]; i++; }
    const sh = SHAPES[i]; return mkPiece(sh.vars[rnd() * sh.vars.length | 0], rnd() * COLORS | 0);
  }
  function genSet(b, rnd) {
    const fill = filled(b) / 64; let best = null;
    for (let t = 0; t < 30; t++) { const set = [0, 1, 2].map(() => randPiece(rnd, fill)); const n = set.filter(p => canFitAny(b, p)).length; if (!best || n > best.n) best = { set, n }; if (n === 3) break; }
    return best.set;
  }
  // Puts a piece down and clears full lines. Returns the lines cleared.
  function place(b, p, r, c) {
    for (const [dr, dc] of p.cells) b[r + dr][c + dc] = { k: p.color };
    const rows = [], cols = [];
    for (let y = 0; y < N; y++) if (b[y].every(Boolean)) rows.push(y);
    for (let x = 0; x < N; x++) if (b.every(row => row[x])) cols.push(x);
    for (const y of rows) for (let x = 0; x < N; x++) b[y][x] = null;
    for (const x of cols) for (let y = 0; y < N; y++) b[y][x] = null;
    return rows.length + cols.length;
  }
  // Junk sent to rivals for clearing L lines at once on a combo streak.
  const ATTACK = [0, 1, 3, 5, 8, 10, 12];
  const attackFor = (L, combo) => L ? ATTACK[Math.min(L, 6)] + (combo >= 3 ? 1 : 0) + (combo >= 5 ? 1 : 0) : 0;
  // Gray junk lands on empty cells, never finishing a line by itself. Returns the cells it landed on.
  function addJunk(b, n, rnd) {
    const spots = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!b[y][x]) spots.push([y, x]);
    for (let i = spots.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [spots[i], spots[j]] = [spots[j], spots[i]]; }
    const out = [];
    for (const [y, x] of spots) {
      if (out.length >= n) break;
      if (b[y].filter(Boolean).length >= N - 1 || b.filter(row => row[x]).length >= N - 1) continue;
      b[y][x] = { k: JUNK }; out.push([y, x]);
    }
    return out;
  }
  // A computer player's move: the spot that clears the most and fits snugly.
  function bestMove(b, tray, rnd, skill) {
    let best = null;
    tray.forEach((p, i) => {
      if (!p) return;
      for (let r = 0; r <= N - p.h; r++) for (let c = 0; c <= N - p.w; c++) {
        if (!fits(b, p, r, c)) continue;
        const t = b.map(row => row.slice()); const L = place(t, p, r, c);
        let touch = 0;
        for (const [dr, dc] of p.cells) for (const [y, x] of [[r + dr + 1, c + dc], [r + dr - 1, c + dc], [r + dr, c + dc + 1], [r + dr, c + dc - 1]]) if (y < 0 || x < 0 || y >= N || x >= N || b[y][x]) touch++;
        const score = L * 40 * skill + touch * skill - filled(t) * .5 * skill + rnd() * 12;
        if (!best || score > best.score) best = { i, r, c, score };
      }
    });
    return best;
  }
  const CH = '01234567x';
  const pack = b => b.map(row => row.map(v => v ? CH[v.k] || 'x' : '.').join('')).join('');
  const unpack = s => { const b = empty(); for (let i = 0; i < 64 && i < s.length; i++) { const k = CH.indexOf(s[i]); if (k >= 0) b[i / N | 0][i % N] = { k }; } return b; };
  const api = { N, COLORS, JUNK, SHAPES, mkPiece, rot, empty, filled, fits, canFitAny, randPiece, genSet, place, attackFor, addJunk, bestMove, pack, unpack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BPCore = api;
})(typeof self !== 'undefined' ? self : globalThis);
