// Block Battle: up to 4 phones (computer players fill the rest) each play their own board. Clearing lines
// drops gray junk on a rival's board; the last player with room wins (or the best score when time runs out).
// Everything lives in memory: lobbies, matches and the computer players' boards. Phones check in about
// twice a second with their board and score, and get everyone else's back.
'use strict';
const C = require('../shared/core.js');

const MAX = 4, LOBBY_WAIT = 12000, FULL_WAIT = 3000, STALE = 8000, COUNTDOWN = 3500, LENGTH = 180000, JUNK_DELAY = 2500;
const BOTS = ['Blocky 🤖', 'Cubert 🤖', 'Tetra 🤖', 'Squarez 🤖', 'Bricky 🤖'];
const lobbies = new Map(), matches = new Map(), where = new Map();   // where: player id -> {lobby} or {match}
let seq = 0;
const now = () => Date.now();
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'Player';
const okId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(s);

function lobbyView(L, id) {
  return { phase: 'lobby', lobby: L.id, startIn: Math.max(0, L.startAt - now()), max: MAX,
    players: L.members.map(m => ({ name: m.name, you: m.id === id })) };
}
function pruneLobby(L) {
  L.members = L.members.filter(m => now() - m.seen < STALE);
  if (!L.members.length) { lobbies.delete(L.id); return null; }
  if (L.members.length >= MAX) L.startAt = Math.min(L.startAt, now() + FULL_WAIT);
  return L;
}
function startMatch(L) {
  lobbies.delete(L.id);
  const id = 'M' + (++seq), names = new Set(L.members.map(m => m.name));
  const bots = BOTS.filter(n => !names.has(n)).sort(() => Math.random() - .5);
  const players = L.members.map(m => ({ id: m.id, name: m.name, bot: false, b: '.'.repeat(64), score: 0, alive: true, place: 0, pending: 0, seen: now(), hits: 0 }));
  while (players.length < MAX) {
    const skill = .6 + Math.random() * .5;
    players.push({ id: 'bot' + players.length, name: bots.pop(), bot: true, board: C.empty(), tray: null, combo: 0, since: 0, skill,
      next: now() + COUNTDOWN + 900 + Math.random() * 900, b: '.'.repeat(64), score: 0, alive: true, place: 0, pending: 0, incoming: [], hits: 0 });
  }
  const M = { id, players, start: now() + COUNTDOWN, end: now() + COUNTDOWN + LENGTH, over: false };
  matches.set(id, M);
  for (const p of players) if (!p.bot) where.set(p.id, { match: id });
}
function send(M, from, n) {
  if (n <= 0) return;
  const rivals = M.players.filter(p => p.alive && p !== from);
  if (!rivals.length) return;
  const t = rivals[Math.random() * rivals.length | 0];
  t.hits += n;
  if (t.bot) t.incoming.push({ n, at: now() + JUNK_DELAY }); else t.pending += n;
}
function knockOut(M, p) {
  if (!p.alive) return;
  p.alive = false; p.place = M.players.filter(x => x.alive).length + 1;
  checkOver(M);
}
function checkOver(M) {
  if (M.over) return;
  const alive = M.players.filter(p => p.alive), humans = M.players.filter(p => !p.bot && p.alive);
  if (alive.length <= 1 || now() >= M.end || !humans.length) {
    alive.sort((a, b) => b.score - a.score).forEach((p, i) => { p.place = i + 1; });
    M.over = true; M.overAt = now();
  }
}
function botTurn(M, p) {
  if (!p.alive || now() < p.next) return;
  p.next = now() + (2600 - p.skill * 1200) * (.7 + Math.random() * .6);
  // junk that has waited long enough lands first
  p.incoming = p.incoming.filter(j => { if (j.at <= now()) { C.addJunk(p.board, j.n, Math.random); return false; } return true; });
  if (!p.tray || p.tray.every(x => !x)) p.tray = C.genSet(p.board, Math.random);
  const m = C.bestMove(p.board, p.tray, Math.random, p.skill);
  if (!m) { p.b = C.pack(p.board); return knockOut(M, p); }
  const piece = p.tray[m.i]; p.tray[m.i] = null;
  const L = C.place(p.board, piece, m.r, m.c);
  let pts = piece.cells.length;
  if (L) {
    p.combo++; p.since = 0; pts += [0, 10, 30, 60, 100, 150, 210][Math.min(L, 6)] * p.combo;
    let atk = C.attackFor(L, p.combo);
    while (atk > 0 && p.incoming.length) { const j = p.incoming[0], k = Math.min(j.n, atk); j.n -= k; atk -= k; if (!j.n) p.incoming.shift(); }
    send(M, p, atk);
  } else if (++p.since >= 3) p.combo = 0;
  p.score += pts; p.b = C.pack(p.board);
}
function matchView(M, id) {
  const me = M.players.find(p => p.id === id);
  const junk = me ? me.pending : 0; if (me) me.pending = 0;
  return { phase: M.over ? 'over' : 'play', match: M.id, startIn: Math.max(0, M.start - now()), timeLeft: Math.max(0, M.end - now()), junk,
    players: M.players.map(p => ({ name: p.name, bot: p.bot || undefined, you: p.id === id || undefined, b: p.b, score: p.score, alive: p.alive, place: p.place || undefined, hits: p.hits })) };
}
function tick() {
  for (const L of [...lobbies.values()]) { if (pruneLobby(L) && now() >= L.startAt) startMatch(L); }
  for (const M of [...matches.values()]) {
    if (M.over) { if (now() - M.overAt > 60000) { matches.delete(M.id); for (const p of M.players) if (where.get(p.id)?.match === M.id) where.delete(p.id); } continue; }
    if (now() < M.start) continue;
    for (const p of M.players) {
      if (p.bot) botTurn(M, p);
      else if (p.alive && now() - p.seen > STALE) knockOut(M, p);
    }
    checkOver(M);
  }
}
setInterval(tick, 200).unref();

// POST /api/bb/<action> with a JSON body; returns the JSON answer.
function handle(action, body) {
  const id = body.id;
  if (action === 'status') { let waiting = 0; for (const L of lobbies.values()) waiting += L.members.length; return { waiting }; }
  if (!okId(id)) return { error: 'bad id', status: 400 };
  const at = where.get(id);
  if (action === 'join') {
    if (at && at.lobby && lobbies.has(at.lobby)) { const L = lobbies.get(at.lobby); L.members.find(m => m.id === id).seen = now(); return lobbyView(L, id); }
    let L = null;
    for (const c of lobbies.values()) if (pruneLobby(c) && c.members.length < MAX) { L = c; break; }
    if (!L) { L = { id: 'L' + (++seq), members: [], startAt: now() + LOBBY_WAIT }; lobbies.set(L.id, L); }
    L.members.push({ id, name: cleanName(body.name), seen: now() });
    where.set(id, { lobby: L.id }); pruneLobby(L);
    return lobbyView(L, id);
  }
  if (action === 'leave') {
    if (at && at.lobby) { const L = lobbies.get(at.lobby); if (L) { L.members = L.members.filter(m => m.id !== id); pruneLobby(L); } }
    if (at && at.match) { const M = matches.get(at.match), p = M && M.players.find(x => x.id === id); if (p && !M.over) knockOut(M, p); }
    where.delete(id); return { ok: true };
  }
  if (action === 'poll') {
    if (!at) return { phase: 'gone' };
    if (at.lobby) {
      const L = lobbies.get(at.lobby);
      if (!L) return where.get(id)?.match ? handle('poll', body) : { phase: 'gone' };
      const m = L.members.find(x => x.id === id); if (m) m.seen = now();
      if (now() >= L.startAt) { startMatch(L); return handle('poll', body); }
      return lobbyView(L, id);
    }
    const M = matches.get(at.match); if (!M) return { phase: 'gone' };
    const p = M.players.find(x => x.id === id);
    if (p) {
      p.seen = now();
      if (!M.over && now() >= M.start && p.alive) {
        if (typeof body.b === 'string' && /^[.0-8x]{64}$/.test(body.b)) p.b = body.b;
        if (Number.isFinite(+body.score)) p.score = Math.max(0, Math.min(1e7, Math.round(+body.score)));
        send(M, p, Math.max(0, Math.min(20, Math.round(+body.attack || 0))));
        if (body.dead) knockOut(M, p);
      }
    }
    checkOver(M);
    return matchView(M, id);
  }
  return { error: 'unknown', status: 404 };
}
module.exports = { handle };
