'use strict';

(() => {
  const INK = '#252743';
  const CREAM = '#fff2c9';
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

  // Start downloading while the player is choosing a mode. The hub demo skips these.
  const pictures = new Map();
  function picture(name) {
    if (!pictures.has(name)) {
      const image = new Image();
      image.decoding = 'async';
      if (name.startsWith('lakefront')) image.fetchPriority = 'high';
      image.src = 'img/intro-' + name + '.webp';
      pictures.set(name, image);
    }
    const image = pictures.get(name);
    return image.complete && image.naturalWidth ? image : null;
  }

  function sceneSuffix(w, h) { return w > h * 1.12 ? '-wide' : ''; }

  if (!BGMODE) {
    const size = sceneSuffix(innerWidth, innerHeight);
    const first = 'lakefront' + size;
    picture(first);
    const loadRemaining = () => {
      if (pictures.has(first)) ['train', 'desk', 'block' + size, 'wagon', 'truck'].forEach(picture);
    };
    const city = pictures.get(first);
    if (city.complete) loadRemaining();
    else {
      city.addEventListener('load', loadRemaining, { once: true });
      city.addEventListener('error', loadRemaining, { once: true });
    }
  }

  // Cover the viewport without stretching buildings; anchor the crop on the subject.
  function cover(c, image, w, h, anchorX, anchorY) {
    const k = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const iw = k * image.naturalWidth, ih = k * image.naturalHeight;
    c.drawImage(image, (w - iw) * anchorX, (h - ih) * anchorY, iw, ih);
  }

  function paintedBackdrop(w, h, name, anchorX, anchorY, fallback, backdrop) {
    const image = picture(name);
    return backdrop(name + (image ? '-ready' : '-loading'), art => {
      if (image) cover(art, image, w, h, anchorX, anchorY);
      else fallback(art, w, h);
    });
  }

  function citySilhouette(c, w, h) {
    gradient(c, w, h, [[0, '#7c719f'], [.55, '#fbb885'], [.56, '#6d9caa'], [1, '#304c6c']]);
    for (let i = 0; i < 27; i++) {
      const x = i * w / 26, height = h * (.04 + .15 * Math.abs(Math.sin(i * 14)));
      c.fillStyle = '#515472';
      c.fillRect(x, h * .57 - height, w / 24, height);
    }
  }

  function skyline(c, w, h, t, backdrop) {
    const city = paintedBackdrop(w, h, 'lakefront' + sceneSuffix(w, h), .44, .35, citySilhouette, backdrop);
    const move = ease(between(t, 0, PERMIT));
    const push = lerp(1.012, 1.095, move);
    c.drawImage(city, (w - w * push) * lerp(.22, .49, move), (h - h * push) * .025, w * push, h * push);
    const s = Math.min(w / 390, h / 655);
    elevatedTrain(c, w, h * .97, s, between(t, 1.88, 3.25));
    c.save();
    c.globalAlpha = (1 - ease(between(t, 2.66, 3.16))) * ease(between(t, 0, .38));
    const size = Math.min(w * .16, h * .112, 94);
    const titleY = h * .724;
    c.shadowColor = '#272a4766';
    c.shadowOffsetY = size * .075;
    c.shadowBlur = size * .13;
    headline(c, 'CHICAGO', w / 2, titleY, size, CREAM);
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    headline(c, 'BLOCK PARTY', w / 2, titleY + size * .77, size * .60, '#b7e7f4');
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
    // Look along the near girder: the train drops slightly towards the camera.
    c.transform(1, -.037, 0, 1, 0, 0);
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
    if (progress === 0) { c.restore(); return; }
    const train = picture('train');
    const length = 208;
    const height = train ? length * train.naturalHeight / train.naturalWidth : 44;
    c.translate(lerp(width + 25, -3 * (length + 2), progress), -height);
    for (let i = 0; i < 3; i++) {
      const x = i * (length + 2);
      if (train) c.drawImage(train, x, 0, length, height);
      else {
        round(c, x, 0, length, height, 6, '#ddc9b6', INK);
        round(c, x + 5, 6, length - 10, 17, 4, '#658798');
        c.fillStyle = '#bd5868';
        c.fillRect(x, height - 12, length, 4);
      }
    }
    c.restore();
  }

  function desk(c, w, h) {
    gradient(c, w, h, [[0, '#3c315b'], [.47, '#6f4c68'], [1, '#4a3a62']]);
    const lamp = c.createRadialGradient(w * .51, h * .55, 0, w * .51, h * .55, Math.max(w, h) * .63);
    lamp.addColorStop(0, 'rgba(255,172,107,.56)');
    lamp.addColorStop(1, 'rgba(255,172,107,0)');
    c.fillStyle = lamp;
    c.fillRect(0, 0, w, h);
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

  function emptyStreet(c, w, h) {
    gradient(c, w, h, [[0, '#95d5ed'], [.44, '#ffdcab'], [.45, '#7e9b71'], [1, '#405d51']]);
    shape(c, [[w * .49, h * .45], [w * .51, h * .45], [w * 1.45, h], [-w * .45, h]], '#8d8185');
  }

  function vehicle(c, name, x, ground, width, bounce) {
    const image = picture(name);
    const height = width * (image ? image.naturalHeight / image.naturalWidth : .48);
    c.save();
    c.translate(x, ground);
    oval(c, width * .015, -height * .045, width * .44, height * .063, '#28223c52');
    c.scale(1, 1 - bounce * .032);
    if (image) {
      c.drawImage(image, -width / 2, -height, width, height);
    } else {
      const paint = name === 'truck' ? '#70b8d5' : '#ec7569';
      const facing = name === 'truck' ? -1 : 1;
      c.scale(width / 150 * facing, width / 150);
      round(c, -69, -44, 102, 38, 12, paint, INK);
      shape(c, [[-55,-40],[-46,-57],[10,-59],[29,-39]], '#a6d5e5', INK);
      round(c, -70, -35, 142, 26, 9, paint, INK);
      for (const x of [-44, 46]) {
        oval(c, x,-12,12,12,INK);
        oval(c, x,-12,6,6,'#dacdbc');
      }
    }
    c.restore();
  }

  function pennants(c, w, h, t, reduced) {
    const dip = Math.min(w * .13, h * .09);
    const count = Math.round(Math.max(12, w / 42));
    const y = u => h * .205 + dip * 4 * u * (1 - u) + u * h * .025;
    const colors = ['#f16354', '#ffcf69', '#88ccdf', '#fff1cf'];
    c.beginPath();
    c.moveTo(0, y(0));
    c.quadraticCurveTo(w / 2, y(.5) + dip, w, y(1));
    c.strokeStyle = '#534747';
    c.lineWidth = Math.max(1, dip * .046);
    c.stroke();
    for (let i = 0; i < count; i++) {
      const u = (i + .15) / count, v = (i + .83) / count;
      const flutter = reduced ? 0 : Math.sin(t * 2.8 + i * .78);
      const point = [(u + v) * w / 2 + (2 + flutter) * dip * .057, y((u + v) / 2) + dip * .37];
      shape(c, [[u * w, y(u)], [v * w, y(v)], point], colors[i % colors.length], '#594c4466', 1);
      shape(c, [[u * w, y(u)], [(u + v) * w / 2, y((u + v) / 2)], point], '#70434d23');
    }
  }

  // The posts, board edges and contact shadow share a baseline on the road.
  function barricade(c, x, ground, s, opacity) {
    c.save();
    c.globalAlpha = opacity;
    c.translate(x, ground + (1 - opacity) * 8 * s);
    c.scale(s, s);
    oval(c, 6, 2, 88, 6, 'rgba(39,32,46,.3)');
    for (const leg of [-63, 63]) {
      shape(c, [[leg,-37],[leg+6,-37],[leg+15,-2],[leg+9,-2]], '#885d47', INK, 1.5);
      shape(c, [[leg-2,-37],[leg+4,-37],[leg+1,0],[leg-7,0]], '#f4c078', INK, 1.5);
    }
    round(c,-81,-47,164,32,4,'#b48c66',INK,2);
    round(c,-83,-50,164,32,4,'#ffecc0',INK,2);
    for (const offset of [-77, 64]) {
      shape(c, [[offset,-45],[offset+9,-45],[offset+4,-37],[offset-1,-37]], '#ef743d');
      shape(c, [[offset,-33],[offset+9,-33],[offset+4,-25],[offset-1,-25]], '#ef743d');
    }
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = '18px "Lilita One", sans-serif';
    c.fillStyle = INK;
    c.fillText('STREET CLOSED!', -1,-33);
    c.restore();
  }

  function street(c, w, h, t, reduced, reveal, backdrop) {
    const road = paintedBackdrop(w, h, 'block' + sceneSuffix(w, h), .5, .42, emptyStreet, backdrop);
    const push = reduced ? 1 : 1 + .034 * ease(between(t, 0, 2.4)) + .05 * reveal;
    c.drawImage(road, (w - w * push) * .5, (h - h * push) * .42, w * push, h * push);

    pennants(c, w, h, t, reduced);
    const lane = Math.min(w, h * .69);
    const far = reduced ? 1 : ease(between(t, .02, 1.28));
    const near = reduced ? 1 : ease(between(t, .31, 1.65));
    const farWidth = lane * lerp(.30, .54, far);
    const nearWidth = lane * lerp(.51, .82, near);
    vehicle(c, 'wagon', lerp(-farWidth * .55, w / 2 + lane * .092, far),
      h * lerp(.505, .57, far), farWidth, reduced ? 0 : Math.sin(Math.PI * between(t, 1.2, 1.49)));
    vehicle(c, 'truck', lerp(w + nearWidth * .55, w / 2 - lane * .068, near),
      h * lerp(.66, .815, near), nearWidth, reduced ? 0 : Math.sin(Math.PI * between(t, 1.55, 1.86)));

    const closed = reduced ? 1 : ease(between(t, 1.46, 1.87));
    if (closed) barricade(c, w / 2 + lane * .12, h * .918, Math.min(w / 355, h / 610, 1.5), closed);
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
        pictures.clear();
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
      const onDesk = t >= PERMIT && t < STREET;
      const deskImage = onDesk ? picture('desk') : null;
      const deskKey = deskImage ? 'desk-art' : 'desk-fallback';
      const stillDesk = onDesk && transition === 0 && backdropName === deskKey;
      if (!stillDesk) c.clearRect(0, 0, canvas.width / pixelRatio, canvas.height / pixelRatio);
      if (t < PERMIT) {
        skyline(c, width, height, reduced ? 1.1 : t, backdrop);
        if (!trainHeard && t >= 1.96) { trainHeard = true; noise(.82, .13, 360, 0, .6); }
      } else if (t < STREET) {
        if (!stillDesk) {
          if (deskImage) cover(c, deskImage, width, height, .5, .5);
          else desk(c, width, height);
          backdropName = transition === 0 ? deskKey : '';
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
