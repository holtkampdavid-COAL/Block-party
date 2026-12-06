/* Chicago Block Party: ward names, the neighbors who cheer your combos, and Chicago sounds.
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
