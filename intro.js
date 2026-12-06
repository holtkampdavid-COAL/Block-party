'use strict';

(() => {
  const INK = '#252743';
  const CREAM = '#fff2c9';
  const FLAGS = ['#ff696b', '#ffc450', '#80d3f4', '#a6d873'];
  const PERMIT = 3.2, SIGN = 3.95, STAMP = 4.85, STREET = 7.2, END = 10.45;
  let introDone = false;

  const clamp = n => Math.max(0, Math.min(1, n));
  const between = (t, start, end) => clamp((t - start) / (end - start));
  const ease = n => n * n * (3 - 2 * n);
  const lerp = (a, b, n) => a + (b - a) * n;

  function shape(c, points, fill, outline = null, width = 2) {
    c.beginPath();
    c.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) c.lineTo(x, y);
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    if (outline) { c.strokeStyle = outline; c.lineWidth = width; c.stroke(); }
  }

  function round(c, x, y, w, h, radius, fill, outline = null, width = 2) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, radius);
    else c.rect(x, y, w, h);
    c.fillStyle = fill;
    c.fill();
    if (outline) { c.lineWidth = width; c.strokeStyle = outline; c.stroke(); }
  }

  function oval(c, x, y, rx, ry, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }

  function gradient(c, w, h, stops) {
    const g = c.createLinearGradient(0, 0, 0, h);
    stops.forEach(([position, color]) => g.addColorStop(position, color));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }

  const random = mulberry(1871);
  const buildings = Array.from({ length: 39 }, (_, i) => ({
    x: (i % 20 - 10) * 40 + random() * 13,
    w: 30 + random() * 21, h: 34 + random() * (i < 20 ? 73 : 104),
    color: i < 20 ? '#736186' : ['#48516f', '#765874', '#586382', '#925d6c'][i % 4],
  }));
  const flecks = Array.from({ length: 140 }, () => [random(), random(), random()]);

  function windows(c, x, w, h, color) {
    for (let row = -h + 9, j = 0; row < -9; row += 12, j++) {
      c.fillStyle = color;
      for (let i = 8; i < w - 7; i += 9) {
        if ((i + j * 13 + Math.floor(x)) % 17 < 11) c.fillRect(x + i, row, 4, 5);
      }
    }
  }

  function lakefront(c, w, h, s) {
    const horizon = h * .68;
    gradient(c, w, h, [[0, '#362f65'], [.35, '#9377a8'], [.67, '#ffad84'], [.83, '#ffd68e']]);
    oval(c, w * .67, horizon - 65 * s, 98 * s, 98 * s, 'rgba(255,226,160,.18)');
    oval(c, w * .67, horizon - 65 * s, 74 * s, 74 * s, '#ffda94');
    for (let i = 0; i < 5; i++) {
      const x = w * ((i * .31 + .12) % 1);
      const y = h * (.27 + (i * .071) % .29);
      oval(c, x, y, (35 + i * 12) * s, 5 * s, 'rgba(255,217,188,.39)');
      oval(c, x + 26 * s, y + 9 * s, (35 + i * 5) * s, 2 * s, 'rgba(255,217,188,.3)');
    }

    c.save();
    c.translate(w / 2, horizon);
    c.scale(s, s);
    for (const { x, w: bw, h: bh, color } of buildings) {
      c.fillStyle = color;
      c.fillRect(x, -bh, bw, bh);
      c.fillStyle = 'rgba(41,34,67,.25)';
      c.fillRect(x + bw - 7, -bh, 7, bh);
      windows(c, x, bw, bh, '#eab68a');
    }
    // Setbacks and twin aerials give Willis Tower its silhouette.
    shape(c, [[-151, 0], [-151, -157], [-134, -157], [-134, -204],
      [-117, -204], [-117, -267], [-76, -267], [-76, -212], [-59, -212],
      [-59, -150], [-43, -150], [-43, 0]], '#2f384f', INK, 3);
    shape(c, [[-114, 0], [-114, -266], [-102, -266], [-102, 0]], '#495270');
    shape(c, [[-75, 0], [-75, -211], [-59, -211], [-59, 0]], '#242b45');
    for (const x of [-108, -84]) {
      shape(c, [[x, -267], [x, -299]], null, INK, 3);
      oval(c, x, -299, 2.1, 2.1, '#ff696b');
    }
    windows(c, -110, 34, 265, '#ffcd80');
    windows(c, -149, 31, 155, '#d48e7d');
    windows(c, -78, 35, 145, '#eca579');
    // The Hancock's sloping sides and exterior X bracing.
    shape(c, [[55, 0], [65, -194], [104, -194], [115, 0]], '#43536a', INK, 3);
    windows(c, 66, 38, 188, '#ffc38a');
    for (let y = -184; y < -22; y += 41) {
      shape(c, [[65, y], [107, y + 41]], null, '#252f47', 3);
      shape(c, [[105, y], [62, y + 41]], null, '#252f47', 3);
    }
    for (const x of [73, 98]) {
      shape(c, [[x, -193], [x, -224]], null, INK, 2.5);
      oval(c, x, -224, 1.7, 1.7, '#ffd295');
    }
    // Pale terracotta crown and clock above a lower row of buildings.
    shape(c, [[-25, 0], [-25, -112], [-14, -112], [-14, -135], [5, -153],
      [23, -135], [23, -112], [34, -112], [34, 0]], '#ab7b76', INK);
    oval(c, 5, -131, 6, 6, '#ffe9ac');
    shape(c, [[5, -135], [5, -129], [8, -129]], null, '#60445d', 1.4);
    windows(c, -20, 47, 103, '#ffe0a3');
    c.fillStyle = '#3c5259';
    c.fillRect(-w / s, -18, 2 * w / s, 24);
    c.fillStyle = '#95827d';
    c.fillRect(-w / s, -6, 2 * w / s, 10);
    for (let x = -400; x <= 400; x += 31) {
      oval(c, x, -18, 10, 12, '#364d58');
      oval(c, x - 4, -22, 6, 7, '#517071');
    }
    c.restore();

    c.save();
    c.translate(0, horizon + 3);
    gradient(c, w, h - horizon, [[0, '#447a99'], [.5, '#395d82'], [1, '#293d67']]);
    for (const [x, y, a] of flecks) {
      c.fillStyle = a > .6 ? 'rgba(255,208,150,.35)' : 'rgba(157,219,229,.26)';
      c.fillRect(x * w, y * (h - horizon), (5 + a * a * 32) * s, Math.max(1, s * 1.6));
    }
    c.restore();

    // Lakefront stones anchor the foreground track above the near shore.
    const shore = h * .915;
    shape(c, [[0, shore], [w * .35, shore - 4 * s], [w, shore - 18 * s],
      [w, h], [0, h]], '#31475c', INK, 2);
    for (let x = 0; x < w + 20 * s; x += 25 * s) {
      const y = shore - (x / w) * 18 * s;
      oval(c, x, y, 17 * s, 6 * s, '#6b7085');
      oval(c, x - 4 * s, y - 2 * s, 9 * s, 2 * s, '#9290a2');
    }
  }

  function skyline(c, w, h, t, backdrop) {
    const s = Math.min(w / 390, h / 655);
    const push = lerp(1, 1.12, ease(between(t, 0, 3)));
    const left = (w - w * push) * .66;
    c.drawImage(backdrop, left, (h - h * push) * .68, w * push, h * push);
    elevatedTrain(c, w, h * .785, s, between(t, 1.9, 3.45));
    c.save();
    c.globalAlpha = (1 - ease(between(t, 2.65, 3.16))) * ease(between(t, 0, .38));
    const size = Math.min(w * .145, h * .105, 96);
    headline(c, 'CHICAGO', w / 2, h * .151, size, CREAM);
    headline(c, 'BLOCK PARTY', w / 2, h * .151 + size * .72, size * .59, '#99def9');
    c.restore();
  }

  function headline(c, text, x, y, size, color) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `${size}px "Lilita One", sans-serif`;
    c.lineJoin = 'round';
    c.lineWidth = Math.max(3, size * .115);
    c.strokeStyle = INK;
    c.strokeText(text, x, y + 3);
    c.strokeText(text, x, y);
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  function elevatedTrain(c, w, y, s, progress) {
    c.save();
    c.translate(0, y);
    c.scale(s, s);
    const width = w / s;
    for (let x = 21; x < width + 40; x += 107) {
      shape(c, [[x, 9], [x + 48, 9], [x + 29, 29], [x + 29, 92],
        [x + 19, 92], [x + 19, 29]], '#3b4063', INK, 3);
      shape(c, [[x + 5, 12], [x + 23, 29], [x + 41, 12]], null, '#817490');
    }
    c.fillStyle = INK;
    c.fillRect(0, 0, width, 11);
    c.fillStyle = '#696482';
    c.fillRect(0, 0, width, 3);
    for (let x = 0; x < width; x += 12) {
      shape(c, [[x, 1], [x + 7, 8]], null, '#82758c', 1.1);
    }
    c.translate(lerp(width + 45, -426, progress), -27);
    for (let i = 0; i < 3; i++) {
      const x = i * 126;
      round(c, x, 0, 122, 27, 6, '#ebe1cf', INK, 2.8);
      round(c, x + 6, 5, 110, 11, 4, '#537c9b');
      c.fillStyle = '#c34e66';
      c.fillRect(x + 1, 19, 120, 3);
      for (let j = 1; j < 6; j++) {
        c.fillStyle = j % 2 ? '#b7e3e8' : '#557e9b';
        c.fillRect(x + 7 + j * 15, 6, 11, 9);
      }
      oval(c, x + 17, 26, 5, 3, INK);
      oval(c, x + 102, 26, 5, 3, INK);
    }
    oval(c, 4, 19, 2.8, 2.8, '#ffe8a8');
    c.restore();
  }

  function desk(c, w, h) {
    gradient(c, w, h, [[0, '#3c315b'], [.47, '#6f4c68'], [1, '#4a3a62']]);
    const lamp = c.createRadialGradient(w * .51, h * .55, 0, w * .51, h * .55, Math.max(w, h) * .63);
    lamp.addColorStop(0, 'rgba(255,172,107,.56)');
    lamp.addColorStop(1, 'rgba(255,172,107,0)');
    c.fillStyle = lamp;
    c.fillRect(0, 0, w, h);
    for (const [x, y, a] of flecks) {
      oval(c, w * x, h * y, 7 + a * 28, .55 + a * .5, 'rgba(255,208,171,.1)');
    }
    const s = Math.min(w / 390, h / 600);
    c.save();
    c.translate(w * .12, h * .19);
    c.rotate(-.22);
    c.scale(s, s);
    round(c, -119, -42, 207, 117, 12, '#326a77', INK, 3);
    round(c, -113, -39, 196, 107, 7, '#92bdaf', '#2a555d', 2);
    for (let x = -110; x < 85; x += 16) shape(c, [[x, -38], [x, 66]], null, '#61928b', 1);
    for (let y = -35; y < 69; y += 16) shape(c, [[-111, y], [82, y]], null, '#61928b', 1);
    shape(c, [[-89, 22], [-26, 22], [-26, -13], [15, -13], [15, 38], [66, 38]], null, CREAM, 4);
    c.restore();
    c.save();
    c.translate(w * .84, h * .82);
    c.scale(s, s);
    oval(c, 4, 9, 50, 44, '#3b2947');
    oval(c, 0, 0, 49, 45, '#78b4c1');
    oval(c, 0, 0, 44, 40, '#aed2c8');
    round(c, 17, -12, 24, 23, 7, '#f0c58e', INK);
    oval(c, -2, -1, 30, 29, '#f5c991');
    oval(c, -2, -2, 24, 23, '#693e43');
    oval(c, -6, -10, 13, 5, '#a36556');
    c.restore();
  }

  function bungalow(c, x, y, s, side, color, roof) {
    c.save();
    c.translate(x, y);
    c.scale(s * side, s);
    round(c, -39, -40, 89, 81, 15, '#426c65');
    round(c, -45, -45, 84, 80, 11, '#72967d');
    shape(c, [[13, -9], [52, -9], [52, 9], [13, 9]], '#c7aa91');
    for (let xx = 26; xx < 47; xx += 6) shape(c, [[xx, -8], [xx, 8]], null, '#9b8075', 1);
    round(c, -32, -32, 67, 69, 6, 'rgba(30,42,60,.22)');
    shape(c, [[-36, -31], [15, -31], [32, -16], [32, 22],
      [15, 33], [-36, 33]], color, INK);
    for (let y = -22; y < 30; y += 7) shape(c, [[-35, y], [23, y]], null, 'rgba(86,37,47,.22)', 1);
    shape(c, [[-42, -33], [14, -34], [30, -19], [18, 1], [30, 22],
      [14, 34], [-42, 33], [-24, 0]], roof, INK, 2.7);
    shape(c, [[-42, -33], [14, -34], [18, 1], [-24, 0]], 'rgba(255,228,199,.18)', INK, 1.3);
    shape(c, [[-24, 0], [18, 1], [14, 34], [-42, 33]], 'rgba(40,37,57,.17)');
    for (const y of [-21, 16]) {
      round(c, 21, y, 8, 11, 2, '#fee8a4', '#60434c', 1);
      shape(c, [[25, y + 1], [25, y + 10]], null, '#bd906a', 1);
    }
    round(c, 28, -5, 7, 10, 1, '#495667', INK, 1);
    round(c, -25, -26, 8, 12, 1, '#aa7165', INK, 1.5);
    for (const [tx, ty] of [[36, -28], [35, 22], [-35, 33]]) {
      oval(c, tx + 2, ty + 3, 9, 8, '#4a6f61');
      oval(c, tx, ty, 8, 8, '#739f76');
      oval(c, tx - 2, ty - 2, 4, 4, '#9db982');
    }
    c.restore();
  }

  function car(c, x, y, length, angle, color, shadowColor, lit) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(length / 118, length / 118);
    round(c, -56, -16, 117, 41, 17, 'rgba(27,29,55,.32)');
    for (const xx of [-37, 29]) {
      round(c, xx, -23, 16, 10, 4, INK);
      round(c, xx, 13, 16, 10, 4, INK);
    }
    round(c, -59, -18, 118, 36, 13, color, INK, 2.8);
    round(c, -45, -16, 84, 32, 12, shadowColor);
    shape(c, [[-41, -13], [24, -13], [40, -8], [40, 8],
      [24, 13], [-41, 13], [-46, 7], [-46, -7]], '#b5deea', INK, 1.8);
    round(c, -21, -13, 43, 26, 6, color, INK, 1.8);
    shape(c, [[-18, -9], [15, -9]], null, '#fff1d1', 1.5);
    shape(c, [[29, -10], [36, -6], [36, 1]], null, '#f9fdff', 2);
    shape(c, [[-40, -9], [-33, -9], [-38, 2]], null, '#f9fdff', 2);
    for (const yy of [-10, 10]) {
      round(c, 49, yy - 4, 8, 7, 3, '#fff2bd');
      if (lit) oval(c, -55, yy, 10, 7, 'rgba(255,107,87,.52)');
      round(c, -58, yy - 3, 6, 6, 2, lit ? '#fff0b9' : '#fe6582');
    }
    c.restore();
  }

  function bunting(c, a, b, y, s, p, t) {
    const n = 12;
    const flagY = x => y + Math.sin(Math.PI * x) * 18 * s;
    shape(c, Array.from({ length: n + 1 }, (_, i) => [lerp(a, b, i / n), flagY(i / n)]), null, CREAM, 1.6 * s);
    for (let i = 0; i < n; i++) {
      const x = lerp(a, b, (i + .2) / n), right = lerp(a, b, (i + .84) / n);
      const y0 = flagY((i + .2) / n), y1 = flagY((i + .84) / n);
      shape(c, [[x, y0], [right, y1], [(x + right) / 2 + Math.sin(t * 4 + i) * s,
        (y0 + y1) / 2 + p * (12 + i % 3) * s]], FLAGS[i % FLAGS.length], INK, 1.1 * s);
    }
  }

  function cornerTree(c, x, y, s) {
    oval(c, x + 6 * s, y + 8 * s, 17 * s, 15 * s, '#38596166');
    oval(c, x, y, 17 * s, 15 * s, '#405f64');
    oval(c, x - 4 * s, y - 4 * s, 12 * s, 11 * s, '#618c73');
    oval(c, x - 7 * s, y - 6 * s, 5 * s, 6 * s, '#91ab77');
  }

  function neighborhood(c, w, h, s, road, top, bottom, cross) {
    const left = (w - road) / 2, right = left + road;
    const curb = 10 * s;
    gradient(c, w, h, [[0, '#557b74'], [.55, '#88a688'], [1, '#567980']]);
    c.fillStyle = '#c9b4a1';
    c.fillRect(left - curb, 0, road + 2 * curb, h);
    c.fillRect(0, top - cross - curb, w, 2 * (cross + curb));
    c.fillRect(0, bottom - cross - curb, w, 2 * (cross + curb));
    c.fillStyle = '#56586e';
    c.fillRect(left, 0, road, h);
    c.fillRect(0, top - cross, w, cross * 2);
    c.fillRect(0, bottom - cross, w, cross * 2);
    for (const [x, y, a] of flecks) {
      c.fillStyle = a < .5 ? '#fff2bd20' : '#26274125';
      c.fillRect(w * x, h * y, 3 * s, 1.8 * s);
    }
    for (const x of [left, right]) {
      shape(c, [[x, 0], [x, top - cross]], null, '#e5c9ad', 2 * s);
      shape(c, [[x, top + cross], [x, bottom - cross]], null, '#e5c9ad', 2 * s);
      shape(c, [[x, bottom + cross], [x, h]], null, '#e5c9ad', 2 * s);
    }
    for (const x of [left - curb, right]) {
      for (let y = top + cross + 9 * s; y < bottom - cross - 5 * s; y += 19 * s) {
        shape(c, [[x, y], [x + curb, y]], null, '#a99289', .9 * s);
      }
    }
    for (const x of [left - 32 * s, right + 32 * s]) {
      cornerTree(c, x, top - cross - 26 * s, s);
      cornerTree(c, x, bottom + cross + 26 * s, s);
    }
    c.fillStyle = '#ecd9c2';
    for (const y of [top + cross - 10 * s, bottom - cross]) {
      for (let i = 1; i <= 9; i++) {
        c.fillRect(left + i * road / 10 - 4 * s, y, 8 * s, 12 * s);
      }
    }
    c.fillStyle = '#cfb280';
    for (let y = top + cross + 24 * s; y < bottom - cross - 23 * s; y += 37 * s) {
      c.fillRect(w / 2 - s, y, 2 * s, 16 * s);
    }

    const houses = ['#bc7a70', '#cea785', '#c1826e', '#dbad82'];
    const roofs = ['#795675', '#697b78', '#91616d', '#69758c'];
    for (let i = 0, y = top + cross + 48 * s; y + 34 * s < bottom - cross + 15 * s; i++, y += 89 * s) {
      bungalow(c, left - 52 * s, y, s, 1, houses[i % 4], roofs[i % 4]);
      bungalow(c, right + 52 * s, y + 4 * s, s, -1, houses[(i + 2) % 4], roofs[(i + 1) % 4]);
      for (let x = left - 155 * s; x > -46 * s; x -= 105 * s) {
        bungalow(c, x, y, s, 1, houses[(i + 1) % 4], roofs[(i + 2) % 4]);
        bungalow(c, w - x, y, s, -1, houses[(i + 3) % 4], roofs[i % 4]);
      }
    }
  }

  function street(c, w, h, t, reduced, reveal, backdrop) {
    const s = Math.max(.38, Math.min(w / 395, h / 720, 1.55));
    const streetWidth = Math.min(w * .57, 360 * s);
    const length = Math.min(streetWidth * .69, 171 * s);
    const road = lerp(streetWidth, Math.max(streetWidth, bs + 14), reduced ? 0 : reveal);
    const left = (w - road) / 2, right = left + road;
    const top = Math.max(42 * s, Math.min(h * .175, by - 11 - length * .21));
    const bottom = Math.min(h - 34 * s, Math.max(h * .82, by + bs + 11 + length * .21));
    const cross = 49 * s;
    const background = backdrop('street', art => neighborhood(art, w, h, s, streetWidth, top, bottom, cross));
    const widened = w * (road / streetWidth);
    c.drawImage(background, (w - widened) / 2, 0, widened, h);
    const parked = reduced ? 1 : ease(between(t, .08, 1.37));
    const second = reduced ? 1 : ease(between(t, .28, 1.57));
    car(c, lerp(-length * .62, w / 2, parked), top - Math.sin(parked * Math.PI) * cross * .68,
      length, lerp(.4, 0, parked), '#ef6670', '#bd485f', parked > .83 && t < 2.1);
    car(c, lerp(w + length * .62, w / 2, second), bottom + Math.sin(second * Math.PI) * cross * .68,
      length, Math.PI + lerp(.4, 0, second), '#73bed7', '#397c9f', second > .83 && t < 2.2);
    const closed = reduced ? 1 : ease(between(t, 1.46, 1.89));
    if (closed > 0) {
      c.save();
      c.globalAlpha = closed;
      for (const y of [top, bottom]) {
        for (const x of [left + 12 * s, right - 12 * s]) {
          round(c, x - 6 * s, y + 4 * s, 12 * s, 5 * s, s, '#d38d6f', INK, s);
          shape(c, [[x - 4 * s, y + 5 * s], [x + 4 * s, y + 5 * s], [x + 2 * s, y - 7 * s],
            [x - 2 * s, y - 7 * s]], '#ff9a52', INK, s);
          shape(c, [[x - 3 * s, y], [x + 3 * s, y]], null, CREAM, 2 * s);
        }
      }
      bunting(c, left - 12 * s, right + 12 * s, top + cross + 16 * s, s, closed, reduced ? 0 : t);
      bunting(c, left - 12 * s, right + 12 * s, bottom - cross - 19 * s, s, closed, reduced ? 0 : t);

      const titleOpacity = 1 - ease(between(t, 2.27, 2.66));
      c.globalAlpha = closed * titleOpacity;
      const signWidth = Math.min(road + 10 * s, 230 * s);
      round(c, (w - signWidth) / 2, h * .5 - 20 * s, signWidth, 43 * s, 9 * s, INK);
      round(c, (w - signWidth) / 2, h * .5 - 24 * s, signWidth, 40 * s, 9 * s, '#ffce74', INK, 2.7 * s);
      headline(c, 'STREET CLOSED!', w / 2, h * .5 - 2 * s, 21 * s, CREAM);
      c.restore();
    }
  }

  function revealBoard(c, amount) {
    if (amount <= 0 || bs <= 0) return;
    // Punch through to the game canvas at its real board bounds, including the rim.
    const size = (bs + 14) * lerp(.53, 1, amount);
    const left = bx + (bs - size) / 2;
    const top = by + (bs - size) / 2;
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.globalAlpha = ease(between(amount, 0, .65));
    round(c, left, top, size, size, lerp(8, 16, amount), '#000');
    c.restore();
  }

  window.playIntro = then => {
    if (introDone || BGMODE) return then?.();
    introDone = true;
    const box = $('intro'), canvas = $('introCv'), c = canvas.getContext('2d');
    const skip = box.querySelector('.skip');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ward = Math.floor(Math.random() * ALDERS.length);
    $('permWard').textContent = 'Ward ' + (ward + 1);
    $('permAld').textContent = 'Ald. ' + ALDERS[ward];
    $('permDate').textContent = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    let frameId = 0, done = false, trainHeard = false, stamped = false, parked = false;
    let width = 0, height = 0, pixelRatio = 1, backdropName = '';
    const scenery = document.createElement('canvas');
    function backdrop(name, paint) {
      if (backdropName !== name) {
        const art = scenery.getContext('2d', { alpha: false });
        art.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        art.lineCap = 'round';
        art.lineJoin = 'round';
        paint(art);
        backdropName = name;
      }
      return scenery;
    }
    const started = performance.now();
    box.className = 'show';
    skip.focus({ preventScroll: true });

    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(frameId);
      box.classList.add('out');
      setTimeout(() => {
        box.className = '';
        canvas.width = scenery.width = 0;
        canvas.height = scenery.height = 0;
      }, reduced ? 160 : 430);
      then?.();
    }

    box.onclick = finish;
    box.onkeydown = e => { if (e.key === 'Escape') finish(); };

    function frame(now) {
      const t = Math.max(0, (now - started) / 1000);
      if (width !== innerWidth || height !== innerHeight) {
        width = innerWidth;
        height = innerHeight;
        const budget = Math.sqrt(1_100_000 / (width * height));
        pixelRatio = Math.min(devicePixelRatio || 1, 2, Math.max(1, budget));
        canvas.width = scenery.width = Math.ceil(width * pixelRatio);
        canvas.height = scenery.height = Math.ceil(height * pixelRatio);
        backdropName = '';
        c.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        c.lineJoin = 'round';
        c.lineCap = 'round';
      }
      const transition = reduced ? 0 :
        Math.max(0, 1 - Math.min(Math.abs(t - PERMIT), Math.abs(t - STREET)) / .19);
      const stillDesk = t >= PERMIT && t < STREET && transition === 0 && backdropName === 'desk-still';
      if (!stillDesk) c.clearRect(0, 0, canvas.width / pixelRatio, canvas.height / pixelRatio);
      if (t < PERMIT) {
        const city = backdrop('city', art => lakefront(art, width, height, Math.min(width / 390, height / 655)));
        skyline(c, width, height, reduced ? 1.1 : t, city);
        if (!trainHeard && t >= 1.96) { trainHeard = true; noise(.82, .13, 360, 0, .6); }
      } else if (t < STREET) {
        if (!stillDesk) {
          desk(c, width, height);
          backdropName = transition === 0 ? 'desk-still' : '';
        }
        if (!stamped && t >= STAMP) { stamped = true; SND.stamp(); buzz(40); }
      } else {
        const streetTime = t - STREET;
        const reveal = ease(between(t, STREET + 2.42, END - .08));
        box.classList.toggle('revealing', reveal > 0);
        street(c, width, height, streetTime, reduced, reveal, backdrop);
        if (!parked && streetTime >= 1.55) { parked = true; SND.honk(); }
        revealBoard(c, reveal);
      }

      if (transition > 0) {
        c.fillStyle = 'rgba(37,39,67,' + transition + ')';
        c.fillRect(0, 0, width, height);
      }
      box.classList.toggle('perm', t >= PERMIT && t < STREET - .15);
      box.classList.toggle('sign', t >= SIGN && t < STREET);
      box.classList.toggle('press', t >= STAMP - .38 && t < STREET);
      box.classList.toggle('stamp', t >= STAMP && t < STREET);
      if (t >= END) finish();
      else frameId = requestAnimationFrame(frame);
    }
    frame(started);
  };
})();
