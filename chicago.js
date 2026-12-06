/* Chicago Block Party: the opening (permit + street closed), the neighbors who cheer your combos, and Chicago sounds.
   Loaded after game.js, so it can use its shared helpers (S, tone, $, ...). */
'use strict';

// The 50 ward alderpersons (City Council as of Nov 2026). One is picked at random for the block party permit.
const ALDERS = ['Daniel La Spata', 'Brian Hopkins', 'Pat Dowell', 'Lamont Robinson', 'Desmon Yancy', 'William Hall', 'Greg Mitchell',
  'Michelle Harris', 'Anthony Beale', 'Peter Chico', 'Nicole Lee', 'Julia Ramirez', 'Marty Quinn', 'Jeylú Gutiérrez', 'Ray Lopez',
  'Stephanie Coleman', 'David Moore', 'Derrick Curtis', "Matt O'Shea", 'Jeanette Taylor', 'Ronnie Mosley', 'Mike Rodriguez',
  'Silvana Tabares', 'Monique Scott', 'Byron Sigcho-Lopez', 'Jessie Fuentes', 'Walter Burnett', 'Jason Ervin', 'Chris Taliaferro',
  'Ruth Cruz', 'Felix Cardona', 'Scott Waguespack', 'Rossana Rodríguez', 'Bill Conway', 'Anthony Quezada', 'Gil Villegas',
  'Emma Mitts', 'Nick Sposato', 'Sam Nugent', 'Andre Vasquez', 'Anthony Napolitano', 'Brendan Reilly', 'Timmy Knudsen',
  'Bennett Lawson', 'Jim Gardiner', 'Angela Clay', 'Matt Martin', 'Leni Manaa-Hoppenworth', 'Maria Hadden', 'Debra Silverstein'];

// ---------- sounds ----------
function noise(d, v = .2, freq = 1200, when = 0, q = .8) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + when, len = Math.ceil(AC.sampleRate * d), buf = AC.createBuffer(1, len, AC.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + d * .25); g.gain.exponentialRampToValueAtTime(.001, t + d);
    src.connect(f); f.connect(g); g.connect(AC.destination); src.start(t); src.stop(t + d + .02);
  } catch (e) { }
}
Object.assign(SND, {
  cheer: n => { noise(.9 + n * .15, .16 + n * .03, 1500, 0, .5); noise(.7, .1, 2600, .1, .7); [0, 1, 2].forEach(i => tone(700 + Math.random() * 500, .12, 'triangle', .03, .1 + i * .13, 1.3)); },
  horn: () => [0, .14, .28].forEach(w => { tone(415, .12, 'sawtooth', .07, w); tone(622, .12, 'sawtooth', .05, w); }),
  honk: () => { tone(330, .18, 'square', .06); tone(392, .18, 'square', .05); tone(330, .2, 'square', .06, .25); tone(392, .2, 'square', .05, .25); },
  stamp: () => { tone(70, .25, 'sine', .3); noise(.15, .25, 400); },
  splash: () => { noise(.6, .2, 900, 0, .4); noise(.4, .12, 3000, .05, .6); },
  boing: () => tone(220, .35, 'sine', .14, 0, 2.2),
  sizzle: () => { noise(.8, .14, 4500, 0, .6); tone(120, .3, 'sawtooth', .05); },
  thud: () => { tone(110, .12, 'sine', .25); noise(.1, .15, 600); },
  splat: () => { noise(.2, .2, 700, 0, .9); tone(260, .12, 'sine', .08, 0, .4); },
  jingle: () => [0, 4, 7, 4, 0, 7, 12].forEach((s, i) => tone(784 * Math.pow(2, s / 12), .12, 'sine', .07, i * .11)),
  rain: () => noise(1.2, .12, 5000, 0, .3),
  tow: () => { tone(160, .5, 'sawtooth', .05, 0, 1.6); tone(880, .1, 'square', .03, .1); tone(880, .1, 'square', .03, .4); },
});

// ---------- neighbors cheering + the DJ ----------
const CROWD = ['🙋‍♀️', '🙌', '🧑‍🍳', '👵', '🕺', '💃', '🙋‍♂️', '🧒', '👴', '🐕'];
const DJ = ['DJ: Turn it up!', 'DJ: That’s a combo!', 'DJ: The whole block is dancing!', 'DJ: Somebody call the alderman!', 'DJ: Chicago, make some noise!', 'DJ: Encore!'];
function cheer(combo, L) {
  if (!G || BGMODE) return;
  const big = combo >= 3 || L >= 3;
  if (combo < 2 && L < 2) return;
  const el = $('crowd');
  el.innerHTML = CROWD.map((c, i) => `<span style="animation-delay:${(i * .07).toFixed(2)}s">${c}</span>`).join('') + (big ? `<b>${DJ[Math.min(DJ.length - 1, Math.max(0, combo - 2 + (L >= 4 ? 1 : 0)))]}</b>` : '');
  el.classList.remove('cheering'); void el.offsetWidth; el.classList.add('cheering');
  SND.cheer(Math.min(4, combo)); if (big) SND.horn();
}

// ---------- the opening ----------
// About 10 seconds: fly over the skyline, the alder approves the permit, two cars close the street, the board appears.
// Tap anywhere to skip. It plays before the first game of each visit.
let introDone = false;
function playIntro(then) {
  if (introDone || BGMODE) return then && then();
  introDone = true;
  const box = $('intro'), cv2 = $('introCv'), c = cv2.getContext('2d');
  const ward = 1 + (Math.random() * 50 | 0), name = ALDERS[ward - 1];
  $('permWard').textContent = 'Ward ' + ward;
  $('permAld').textContent = 'Ald. ' + name;
  $('permDate').textContent = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  box.className = 'show'; let t0 = performance.now(), raf = 0, stamped = false, honked = false, over = false;
  const D = 10.2, PERM = 3.2, STAMP = 4, STREET = 7.6;   // the approved permit stays up about 3.5 s so it can be read
  const fit = () => { const d = Math.min(2, devicePixelRatio || 1); cv2.width = innerWidth * d; cv2.height = innerHeight * d; c.setTransform(d, 0, 0, d, 0, 0); };
  fit();
  // a made-up skyline with a couple of very Chicago towers
  const towers = []; let x = -40; const rnd2 = mulberry(1871);
  while (x < 1600) { const w = 26 + rnd2() * 44, h = 60 + rnd2() * 160; towers.push({ x, w, h, k: rnd2() }); x += w + 4 + rnd2() * 10; }
  towers.push({ x: 520, w: 58, h: 330, k: 2 }, { x: 760, w: 46, h: 300, k: 3 }, { x: 980, w: 52, h: 250, k: 4 });
  towers.sort((a, b) => a.h - b.h);
  function finish() {
    if (over) return; over = true; cancelAnimationFrame(raf); box.className = 'show out';
    setTimeout(() => { box.className = ''; }, 450); then && then();
  }
  box.onclick = finish;
  function frame(now) {
    const t = (now - t0) / 1000, W2 = innerWidth, H2 = innerHeight;
    c.clearRect(0, 0, W2, H2);
    if (t < 3.2) { // fly along the lakefront at dusk
      const p = t / 3.2, sky = c.createLinearGradient(0, 0, 0, H2);
      sky.addColorStop(0, '#1b1f5e'); sky.addColorStop(.55, '#ff7a59'); sky.addColorStop(.75, '#ffc46b');
      c.fillStyle = sky; c.fillRect(0, 0, W2, H2);
      const zoom = 1 + p * .9, base = H2 * .72, pan = -p * 520;
      c.save(); c.translate(W2 / 2, base); c.scale(zoom, zoom); c.translate(-W2 / 2 + pan, 0);
      for (const tw of towers) {
        const tx = tw.x - 200, th = tw.h;
        c.fillStyle = tw.k >= 2 ? '#141634' : `hsl(235,30%,${14 + tw.k * 12}%)`;
        if (tw.k === 2) { c.fillRect(tx, -th, tw.w, th); c.fillRect(tx + 8, -th - 50, 3, 50); c.fillRect(tx + tw.w - 11, -th - 50, 3, 50); }        // two antennas
        else if (tw.k === 3) { c.beginPath(); c.moveTo(tx, 0); c.lineTo(tx + 6, -th); c.lineTo(tx + tw.w - 6, -th); c.lineTo(tx + tw.w, 0); c.fill(); c.fillRect(tx + tw.w / 2 - 2, -th - 40, 4, 40); }
        else if (tw.k === 4) { c.fillRect(tx, -th, tw.w, th); c.fillRect(tx + 8, -th - 22, tw.w - 16, 22); }
        else c.fillRect(tx, -th, tw.w, th);
        c.fillStyle = 'rgba(255,220,120,.55)';
        for (let wy = -th + 8; wy < -6; wy += 12) for (let wx = tx + 5; wx < tx + tw.w - 6; wx += 9) if ((wx * 7 + wy * 13) % 5 < 2) c.fillRect(wx, wy, 4, 5);
      }
      c.restore();
      c.fillStyle = '#2a7bd6'; c.fillRect(0, base, W2, H2 - base);   // the lake
      c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 14; i++) c.fillRect((i * 97 + t * 60) % W2, base + 10 + (i % 5) * 18, 30, 2);
      title(c, W2, H2 * .14, 'CHICAGO', Math.min(1, t * 1.5));
    } else if (t < STREET) { // the permit
      c.fillStyle = '#1d2450'; c.fillRect(0, 0, W2, H2);
      if (!stamped && t > STAMP) { stamped = true; SND.stamp(); buzz(40); }
    } else { // top-down street: houses on both sides, two cars park across it
      const p = Math.min(1, (t - STREET) / 1.4);
      street(c, W2, H2, p, t);
      if (!honked && t > STREET + .7) { honked = true; SND.honk(); }
      if (t > STREET + 1.4) title(c, W2, H2 * .5, 'STREET CLOSED!', Math.min(1, (t - STREET - 1.4) * 3), '#ffd23f');
    }
    box.classList.toggle('perm', t >= PERM && t < STREET);
    box.classList.toggle('stamp', t >= STAMP && t < STREET);
    if (t >= D) return finish();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
}
function title(c, W2, y, txt, a, col = '#8fd3fe') {
  c.save(); c.globalAlpha = a; c.font = `${Math.min(64, W2 * .14)}px "Lilita One", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#1d2450'; c.strokeText(txt, W2 / 2, y); c.fillStyle = col; c.fillText(txt, W2 / 2, y); c.restore();
}
function street(c, W2, H2, p, t) {
  const roadW = Math.min(W2 * .62, 300), rx = (W2 - roadW) / 2;
  c.fillStyle = '#5fae5a'; c.fillRect(0, 0, W2, H2);                       // lawns
  c.fillStyle = '#cfc8bb'; c.fillRect(rx - 22, 0, roadW + 44, H2);         // sidewalks
  c.fillStyle = '#3b3f4a'; c.fillRect(rx, 0, roadW, H2);                   // the street
  c.fillStyle = '#ffd23f'; for (let y = (t * 40) % 40 - 40; y < H2; y += 40) c.fillRect(W2 / 2 - 2, y, 4, 22);
  const cols = ['#e86a4a', '#f2c14e', '#6fb1e3', '#b07ad9', '#7fcf8a'];
  for (let i = 0; i < 9; i++) { // bungalows
    const y = i * (H2 / 8) - 20, hc = cols[i % 5];
    for (const side of [0, 1]) {
      const hx = side ? rx + roadW + 34 : 6, hw = Math.max(20, rx - 46);
      c.fillStyle = '#8b4a32'; c.fillRect(hx, y + 8, hw, H2 / 8 - 24);
      c.fillStyle = hc; c.fillRect(hx + 4, y + 12, hw - 8, H2 / 8 - 32);
    }
  }
  // two cars slide in from the sides and park across the street at both ends
  const ease = 1 - Math.pow(1 - p, 3), carW = roadW * .9, carH = 46;
  car(c, -carW + (rx + roadW * .05 + carW) * ease, H2 * .16, carW, carH, '#ff4d5e');
  car(c, W2 - (W2 - rx - roadW * .05) * ease, H2 * .8, carW, carH, '#3a86ff');
  c.fillStyle = 'rgba(29,36,80,' + (.6 * p) + ')';  // the board's spot
  const bw = roadW * .82; c.fillRect((W2 - bw) / 2, H2 * .28, bw, H2 * .44);
}
function car(c, x, y, w, h, col) {
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 4, y + 6, w, h);
  c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 14) : c.rect(x, y, w, h); c.fill();
  c.fillStyle = '#bfe6ff'; c.fillRect(x + w * .25, y + 7, w * .18, h - 14); c.fillRect(x + w * .58, y + 7, w * .14, h - 14);
  c.fillStyle = '#1d2450'; [[.15, -5], [.75, -5], [.15, h - 3], [.75, h - 3]].forEach(([a, b]) => c.fillRect(x + w * a, y + b, 16, 8));
}
window.addEventListener('resize', () => { const cv2 = $('introCv'); if (cv2 && $('intro').classList.contains('show')) { const d = Math.min(2, devicePixelRatio || 1); cv2.width = innerWidth * d; cv2.height = innerHeight * d; cv2.getContext('2d').setTransform(d, 0, 0, d, 0, 0); } });
