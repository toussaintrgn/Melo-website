/* Scènes du lecteur, fonds, barres de lecture et visualiseur, dessinés en canvas.
   Les proportions viennent de PlayerStage.swift, ThemeSignature.swift et SignatureDrawings.swift. */
(function () {
  const TAU = Math.PI * 2;
  const { sin, cos, min, max, floor, hypot, abs, PI } = Math;
  const rad = d => d * PI / 180;

  function rgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`;
  }
  function offscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = max(1, Math.round(w)); c.height = max(1, Math.round(h));
    return c;
  }
  function linear(g, x0, y0, x1, y1, ...stops) {
    const l = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s));
    return l;
  }
  function radial(g, x, y, r0, r1, a, b) {
    const l = g.createRadialGradient(x, y, r0, x, y, r1);
    l.addColorStop(0, a); l.addColorStop(1, b);
    return l;
  }
  function circle(g, x, y, r, color) { g.beginPath(); g.arc(x, y, max(0, r), 0, TAU); g.fillStyle = color; g.fill(); }
  function bar(g, x, y, w, h, r, color) {
    if (w <= 0 || h <= 0) return;
    g.beginPath(); g.roundRect(x, y, w, h, min(r, w / 2, h / 2)); g.fillStyle = color; g.fill();
  }

  /* ---------- Pochettes fictives ---------- */

  const TRACKS = [
    { title: 'Soleil coupé', artist: 'Les Pépins', length: 194 },
    { title: 'Nuit liquide', artist: 'Écorce', length: 227 },
    { title: 'Dernier métro', artist: 'Quai Nord', length: 176 },
    { title: 'Sucre lent', artist: 'Cantaloup Club', length: 251 }
  ];

  const art = [
    g => { // tranche de melon au-dessus de l'horizon
      g.fillStyle = linear(g, 0, 0, 0, 400, '#F7C76B', '#EF6F4C'); g.fillRect(0, 0, 400, 400);
      circle(g, 200, 250, 150, '#3E8F63'); circle(g, 200, 250, 134, '#DDEBBE'); circle(g, 200, 250, 120, '#FF9664');
      g.fillStyle = '#17352A'; g.fillRect(0, 250, 400, 150);
      for (let i = 0; i < 7; i++) {
 const a = PI + (i + .5) / 7 * PI;
 g.save(); g.translate(200 + 84 * cos(a), 250 + 84 * sin(a)); g.rotate(a);
 g.beginPath(); g.ellipse(0, 0, 13, 6, 0, 0, TAU); g.fillStyle = '#2B1206'; g.fill(); g.restore();
      }
      for (let i = 0; i < 6; i++) { g.fillStyle = '#FF9664'; g.fillRect(200 - 110 + i * 16, 272 + i * 20, 220 - i * 32, 5); }
    },
    g => { // ondes de nuit
      g.fillStyle = '#101B4A'; g.fillRect(0, 0, 400, 400);
      circle(g, 285, 105, 52, '#F6E7B4');
      ['#23418F', '#2F74B5', '#48B3C4', '#9CE3CF'].forEach((c, i) => {
 g.beginPath(); g.moveTo(0, 400);
 for (let x = 0; x <= 400; x += 8) g.lineTo(x, 190 + i * 52 + 24 * sin(x / 58 + i * 1.7));
 g.lineTo(400, 400); g.fillStyle = c; g.fill();
      });
    },
    g => { // quai et rails
      g.fillStyle = '#E8E1D3'; g.fillRect(0, 0, 400, 400);
      g.fillStyle = '#1C1B22'; g.beginPath(); g.moveTo(400, 0); g.lineTo(400, 400); g.lineTo(60, 400); g.lineTo(255, 130); g.lineTo(255, 0); g.fill();
      ['#E5432F', '#F2B632', '#2F6FDB'].forEach((c, i) => {
 g.beginPath(); g.moveTo(255, 40 + i * 30); g.lineTo(400, 20 + i * 78); g.lineTo(400, 58 + i * 78); g.lineTo(255, 54 + i * 30);
        g.fillStyle = c; g.fill();
      });
      circle(g, 120, 130, 62, '#E5432F'); g.fillStyle = '#E8E1D3'; g.fillRect(46, 118, 148, 24);
    },
    g => { // sucre
      g.fillStyle = '#F08BA9'; g.fillRect(0, 0, 400, 400);
      const c = ['#FFE3C2', '#D9385E', '#FFB25B', '#7C2348'];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
 g.beginPath(); g.moveTo(x * 100 + 50, y * 100 + 50);
 g.arc(x * 100 + 50, y * 100 + 50, 46, (x + y) % 4 * PI / 2, (x + y) % 4 * PI / 2 + PI * 1.5);
        g.fillStyle = c[(x * 3 + y) % 4]; g.fill();
      }
    }
  ];

  const cache = new Map();
  function memo(key, make) {
    if (!cache.has(key)) {
      if (cache.size > 60) cache.clear();
      cache.set(key, make());
    }
    return cache.get(key);
  }

  function rawCover(i) {
    return memo('raw' + i, () => { const c = offscreen(400, 400); art[i](c.getContext('2d')); return c; });
  }
  /* Safari ne gère pas ctx.filter : les effets sont calculés une seule fois, pixel par pixel. */
  function cover(i, { gray = 0, contrast = 1, tint = null } = {}) {
    if (!gray && contrast === 1 && !tint) return rawCover(i);
    return memo(['c', i, gray, contrast, tint].join(), () => {
      const c = offscreen(400, 400), g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(rawCover(i), 0, 0);
      const image = g.getImageData(0, 0, 400, 400), d = image.data;
      const n = tint ? parseInt(tint.slice(1), 16) : 0xFFFFFF, mul = [n >> 16, n >> 8 & 255, n & 255];
      for (let p = 0; p < d.length; p += 4) {
        const l = .299 * d[p] + .587 * d[p + 1] + .114 * d[p + 2];
        for (let k = 0; k < 3; k++) {
   const v = d[p + k] + (l - d[p + k]) * gray;
   d[p + k] = max(0, min(255, (v - 128) * contrast + 128)) * mul[k] / 255;
        }
      }
      g.putImageData(image, 0, 0);
      return c;
    });
  }
  function halo(i) { // flou obtenu en agrandissant une toute petite image
    return memo('halo' + i, () => {
      const a = offscreen(14, 14), g = a.getContext('2d');
      g.drawImage(rawCover(i), 3, 3, 8, 8);
      const b = offscreen(56, 56), h = b.getContext('2d');
      h.imageSmoothingQuality = 'high'; h.drawImage(a, 0, 0, 56, 56);
      return b;
    });
  }

  /* ---------- Formes ---------- */

  function shape(g, kind, x, y, w, h, r = 0) {
    g.beginPath();
    if (kind === 'circle') g.arc(x + w / 2, y + h / 2, w / 2, 0, TAU);
    else if (kind === 'cut') {
      g.moveTo(x + r, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - r); g.lineTo(x + w - r, y + h); g.lineTo(x, y + h); g.lineTo(x, y + r); g.closePath();
    } else if (kind === 'arch') {
      g.moveTo(x, y + h); g.lineTo(x, y + h * .45); g.quadraticCurveTo(x + w * .04, y + h * .14, x + w / 2, y);
      g.quadraticCurveTo(x + w * .96, y + h * .14, x + w, y + h * .45); g.lineTo(x + w, y + h); g.closePath();
    } else if (r > 0) g.roundRect(x, y, w, h, r);
    else g.rect(x, y, w, h);
  }
  function sparkle(g, x, y, s, color) {
    const r = s / 2;
    g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fillStyle = color; g.fill();
  }
  function spikes(g, cx, cy, w, h, points, inner) {
    g.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = i / (points * 2) * TAU, l = i % 2 === 0 ? (i % 4 === 0 ? 1 : .86) : inner;
      g.lineTo(cx + sin(a) * w / 2 * l, cy - cos(a) * h / 2 * l);
    }
    g.closePath();
  }
  /* Image centrée, avec forme, ombre et contour. */
  function picture(g, img, cx, cy, side, o = {}) {
    const x = cx - side / 2, y = cy - side / 2, kind = o.kind || 'rect';
    if (o.shadow) {
      g.save(); g.shadowColor = o.shadow; g.shadowBlur = o.blur || side * .08; g.shadowOffsetY = o.dy || 0;
      shape(g, kind, x, y, side, side, o.r); g.fillStyle = '#000'; g.fill(); g.restore();
    }
    g.save(); shape(g, kind, x, y, side, side, o.r); g.clip(); g.drawImage(img, x, y, side, side); g.restore();
    if (o.stroke) { shape(g, kind, x, y, side, side, o.r); g.strokeStyle = o.stroke; g.lineWidth = o.width || 1; g.stroke(); }
  }

  /* Mot étiré pour remplir un rectangle. */
  function giantWord(g, word, cx, cy, w, h, color, kick = 0, t = 0) {
    g.save();
    g.translate(cx + 3 * kick * sin(t * 13), cy + 2 * kick * sin(t * 11));
    g.scale(1 + .07 * kick, 1 + .07 * kick);
    g.font = '900 extra-condensed 100px "Archivo", "Arial Narrow", sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const m = g.measureText(word);
    const mw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, mh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    if (mw && mh) {
      g.scale(w / mw, h / mh);
      g.fillStyle = typeof color === 'function' ? color(g, mh) : color;
      g.fillText(word, -mw / 2 + m.actualBoundingBoxLeft, mh / 2 - m.actualBoundingBoxDescent);
    }
    g.restore();
  }
  function headline(track) {
    const words = (track.title + ' ' + track.artist).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return (words.find(x => x.length >= 3) || 'MELO').slice(0, 9).toUpperCase();
  }

  /* ---------- Dessins partagés ---------- */

  function grain(g, W, H, count) {
    for (const [odd, color] of [[0, 'rgba(255,255,255,.13)'], [1, 'rgba(0,0,0,.3)']]) {
      g.fillStyle = color;
      for (let i = odd; i < count; i += 2) g.fillRect((i * 7919 % 10007) / 10007 * W, (i * 6101 % 9973) / 9973 * H, 1.2, 1.2);
    }
  }
  function scanlines(g, W, H, a = .28) { g.fillStyle = `rgba(0,0,0,${a})`; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1.2); }
  function burst(g, cx, cy, side, color) {
    const step = side / 17; g.fillStyle = color; g.beginPath();
    for (let r = -8; r <= 8; r++) for (let c = -8; c <= 8; c++) {
      const d = step * 1.35 * max(0, 1 - hypot(r, c) / 8.5);
      if (d > .3) { g.moveTo(cx + c * step + d / 2, cy + r * step); g.arc(cx + c * step, cy + r * step, d / 2, 0, TAU); }
    }
    g.fill();
  }
  function rings(g, W, H, color, t) {
    const step = min(W, 700) * .085, count = floor(hypot(W, H) / 2 / step) + 1;
    g.strokeStyle = color; g.lineWidth = step * .36;
    for (let r = 1; r <= count; r++) {
      g.beginPath();
      for (let i = 0; i < 72; i++) {
        const a = i / 72 * TAU, k = 1 + .08 * sin(a * 3 + r * .55 + t * .6) + .05 * sin(a * 5 - r * .4 - t * .4);
        g.lineTo(W / 2 + r * step * k * cos(a), H / 2 + r * step * k * sin(a));
      }
      g.closePath(); g.stroke();
    }
  }
  function trails(g, W, H, first, second, t) {
    g.save(); g.lineCap = 'round'; g.globalAlpha *= .75;
    for (let i = 0; i < 16; i++) {
      const p = i / 15;
      g.beginPath(); g.moveTo(-20, H * (.52 + .5 * p)); g.quadraticCurveTo(W * .55, H * (.55 + .42 * p), W * .8, H * .4);
      g.strokeStyle = i % 5 === 0 ? '#fff' : i % 2 === 0 ? second : first;
      g.lineWidth = min(W, 800) * .005 * (1 + i % 3);
      g.setLineDash([W * .62, W * .18]); g.lineDashOffset = -((t * (70 + i * 37 % 60)) % (W * .8));
      g.stroke();
    }
    g.restore();
  }
  function lasers(g, W, H, color, t) {
    const ox = W / 2, oy = -H * .03, len = hypot(W, H);
    for (let i = 0; i < 11; i++) {
      const a = PI * (.08 + .84 * i / 10) + .05 * sin(t * .4 + i);
      const at = s => [ox + len * cos(a + s), oy + len * sin(a + s)];
      g.beginPath(); g.moveTo(ox, oy); g.lineTo(...at(-.012)); g.lineTo(...at(.012)); g.closePath();
      g.fillStyle = linear(g, ox, oy, ...at(0), rgba(color, .85), rgba(color, .12)); g.fill();
    }
  }
  function hazard(g, y, W, h, color) {
    g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); g.fillStyle = color; g.fillRect(0, y, W, h);
    const step = max(h * 1.5, 4); g.fillStyle = '#000'; g.beginPath();
    for (let x = -h; x < W + h; x += step) { g.moveTo(x, y + h); g.lineTo(x + h, y); g.lineTo(x + h + step / 2, y); g.lineTo(x + step / 2, y + h); g.closePath(); }
    g.fill(); g.restore();
  }
  function slicedSun(g, x, y, s, top, bottom) {
    g.save(); g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, TAU); g.clip();
    g.fillStyle = linear(g, 0, y, 0, y + s, top, bottom); g.fillRect(x, y, s, s / 2);
    for (let i = 0; i < 7; i++) g.fillRect(x, y + s / 2 + i * s / 14 + s / 14 * .22, s, s / 14 * (.78 - i * .09));
    g.restore();
  }
  function gridFloor(g, W, H, horizon, color, t) {
    const top = H * horizon, depth = H - top, shift = t * .35 % 1;
    g.save(); g.beginPath(); g.rect(0, top, W, depth); g.clip(); g.beginPath();
    for (let i = -12; i <= 12; i++) { g.moveTo(W / 2 + i * W * .03, top); g.lineTo(W / 2 + i * W * .22, H); }
    for (let i = 0; i < 10; i++) { const p = (i + shift) / 10, y = top + depth * p * p; g.moveTo(0, y); g.lineTo(W, y); }
    g.strokeStyle = color; g.lineWidth = max(1, min(W, 600) * .004); g.stroke(); g.restore();
  }
  function embers(g, W, H, color, t) {
    for (let i = 0; i < 46; i++) {
      const done = ((i * 37 % 89) / 88 * H + t * H * (.05 + (i * 29 % 50) / 600)) % H;
      const x = (i * 61 % 103) / 102 * W + sin(t * .8 + i) * W * .02;
      circle(g, x, H - done, max(1, min(W, 700) * .004 * (1 + i % 4)) / 2, rgba(color, 1 - done / H));
    }
  }
  function tears(g, W, H, first, second) {
    const u = min(W, 700);
    for (let i = 0; i < 16; i++) {
      const w = u * (.06 + (i * 19 % 23) / 100);
      g.fillStyle = i % 3 === 0 ? first : second;
      g.fillRect((i * 73 % 101) / 100 * W - w / 2, (i * 47 % 97) / 96 * H, w, u * (.006 + i % 4 * .005));
    }
  }
  function speedLines(g, W, H, color, hole) {
    const cx = W / 2, cy = H / 2, far = hypot(W, H) / 2 * 1.05, near = min(W, H) / 2 * hole;
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 96; i++) {
      const a = i / 96 * TAU + .02 * sin(i * 7), half = .006 + (i * 31 % 11) / 700, s = near * (1 + (i * 37 % 29) / 60);
      if (s >= far) continue;
      g.moveTo(cx + s * cos(a), cy + s * sin(a)); g.lineTo(cx + far * cos(a - half), cy + far * sin(a - half)); g.lineTo(cx + far * cos(a + half), cy + far * sin(a + half)); g.closePath();
    }
    g.fill();
  }
  function keys(g, W, H, colors) {
    const hs = [.62, .38, .8, .5, .94, .44, .7, .56], step = W / hs.length;
    hs.forEach((h, i) => { g.fillStyle = colors[i % colors.length]; g.fillRect(i * step + step * .08, 0, step * .84, H * h); });
  }
  function sector(g, cx, cy, outer, inner, a, b) { g.beginPath(); g.arc(cx, cy, outer, a, b); g.arc(cx, cy, inner, b, a, true); g.closePath(); }
  function rose(g, cx, cy, R, lead, glass) {
    for (let ring = 0; ring < 4; ring++) {
      const n = 24 - ring * 4, outer = R * (.98 - ring * .21);
      for (let i = 0; i < n; i++) {
 sector(g, cx, cy, outer, outer - R * .18, rad(i * 360 / n + 1.2), rad((i + 1) * 360 / n - 1.2));
        g.fillStyle = rgba(glass[(i + ring * 2) % glass.length], .55 + (i * 7 + ring) % 5 * .1); g.fill();
        g.strokeStyle = lead; g.lineWidth = max(.5, R * .008); g.stroke();
      }
    }
  }
  function seigaiha(g, W, H, top, ink, paper, columns = 9) {
    const r = W / columns, rows = floor(H * (1 - top) / (r * .5)) + 2;
    for (let row = 0; row < rows; row++) {
      const y = H * top + r + row * r * .5;
      for (let c = -1; c <= columns / 2 + 2; c++) for (let k = 0; k < 4; k++)
        circle(g, c * r * 2 + (row % 2 ? r : 0), y, r * (1 - k * .24), k % 2 ? paper : ink);
    }
  }
  const glassOf = th => [th.fill, th.second, '#C2304A', '#3F9E6B', '#7A4FD0'];

  /* ---------- Scènes des thèmes d'origine ---------- */

  const stages = {
    vinyl(g, S, th, s) {
      const D = S * .92, R = D / 2, c = S / 2;
      g.save(); g.translate(c, c); g.rotate(rad(s.spin * 60));
      circle(g, 0, 0, R, '#100D0B');
      for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(0, 0, R - D * (.03 + i * .034), 0, TAU); g.strokeStyle = `rgba(255,255,255,${i % 3 === 0 ? .16 : .07})`; g.lineWidth = 1; g.stroke(); }
      if (g.createConicGradient) {
 const k = g.createConicGradient(0, 0, 0);
        [0, .16, 0, 0, .12, 0].forEach((a, i) => k.addColorStop(i / 5, `rgba(255,255,255,${a})`));
        circle(g, 0, 0, R, k);
      }
      picture(g, s.img(), 0, 0, D * .46, { kind: 'circle' }); circle(g, 0, 0, D * .015, th.bg); g.restore();
      // Bras : garé hors du disque à l'arrêt.
      const top = S * .33 - (S * .5 + 26) / 2;
      g.save(); g.translate(S * .94, top); g.rotate(rad(s.playing ? 14 + 16 * s.progress : 2));
      g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 6; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
      bar(g, -2.5, 0, 5, S * .5, 3, '#D9CBB8'); bar(g, -7, S * .5, 14, 26, 3, th.fill);
      circle(g, 0, 0, 15, '#8C7A66'); g.shadowColor = 'transparent'; circle(g, 0, 0, 6, '#D9CBB8'); g.restore();
    },
    poster(g, S, th, s) {
      const a = S * .86;
      g.save(); g.translate(S / 2, S / 2); g.rotate(rad(s.playing ? -3 : 0));
      const k = S * .036; g.fillStyle = th.fill; g.fillRect(-a / 2 + k, -a / 2 + k, a, a);
      picture(g, s.img(), 0, 0, a, { stroke: th.outline, width: 4 }); g.restore();
    },
    arcade(g, S, th, s) {
      const a = S * .88, x = (S - a) / 2;
      picture(g, s.img(), S / 2, S / 2, a, { kind: 'cut', r: a * .1, shadow: rgba(th.second, .55), blur: 26 });
      g.save(); shape(g, 'cut', x, x, a, a, a * .1); g.clip(); g.translate(x, x); scanlines(g, a, a); g.restore();
      shape(g, 'cut', x, x, a, a, a * .1); g.strokeStyle = th.second; g.lineWidth = 3; g.stroke();
    },
    aurora(g, S, th, s) {
      const k = s.playing ? 1 : .92, a = S * .84 * k, b = a * 1.75 * (1 + .03 * s.kick);
      g.save(); g.globalAlpha = s.playing ? .9 : .3; g.drawImage(halo(s.track), (S - b) / 2, (S - b) / 2, b, b); g.restore();
      picture(g, s.img(), S / 2, S / 2, a, { r: a * .18 });
    },
    hardtekk(g, S, th, s) {
      const o = S * .02, z = S * .96;
      g.save(); g.translate(o, o); g.beginPath(); g.rect(0, 0, z, z); g.clip(); g.fillStyle = '#070707'; g.fillRect(0, 0, z, z);
      giantWord(g, s.word, z / 2, z * .48, z * .92, z * .76, s.boosted ? '#C4141F' : '#8C8C8C', s.kick, s.t);
      const a = z * .7 * (s.playing ? 1 : .94);
      picture(g, s.img({ gray: 1, contrast: 1.25 }), z / 2, z - a / 2, a, { shadow: '#000', blur: 40 });
      g.fillStyle = linear(g, 0, z / 2, 0, z, 'rgba(0,0,0,0)', 'rgba(0,0,0,.65)'); g.fillRect(0, z / 2, z, z / 2);
      g.globalAlpha = s.playing ? 1 : .35; burst(g, z * .85, z * .72, z * .26, s.boosted ? '#FF1020' : '#fff'); g.globalAlpha = 1;
      grain(g, z, z, 900);
      if (!s.emblem) credits(g, z, s, s.boosted ? '#FF1020' : '#FF3B3B', null, true);
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.strokeRect(.5, .5, z - 1, z - 1); g.restore();
    },
    whitegirl(g, S, th, s) {
      const a = S * .68, cx = S * .4, cy = S * .55, x = cx - a / 2, y = cy - a / 2;
      g.save(); g.translate(S * (s.playing ? .64 : .56), S / 2);
      g.shadowColor = 'rgba(240,20,140,.4)'; g.shadowBlur = 24; circle(g, 0, 0, S * .35, '#FFC1E3'); g.shadowColor = 'transparent';
      g.rotate(rad(s.spin * 80));
      if (g.createConicGradient) {
        const k = g.createConicGradient(0, 0, 0);
        ['#FFC1E3', '#E3E8FF', '#C5FFF1', '#FFF7C2', '#FF9FD4', '#D9C7FF', '#FFFFFF', '#FFC1E3'].forEach((c, i) => k.addColorStop(i / 7, c));
        circle(g, 0, 0, S * .35, k);
      }
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = S * .008;
      for (const r of [.346, .266]) { g.beginPath(); g.arc(0, 0, S * r, 0, TAU); g.stroke(); }
      circle(g, 0, 0, S * .105, '#FF3DA5'); circle(g, 0, 0, S * .035, '#fff'); g.restore();
      picture(g, s.img(), cx, cy, a, { r: a * .14, shadow: 'rgba(122,0,69,.35)', blur: 24, dy: 8 });
      const n = 24, stone = a / n * .82, st = (a - stone * .4) / (n - 1);
      const gem = (px, py, i) => { circle(g, px, py, stone / 2, i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#FFB0DC' : '#E4DDF5'); g.strokeStyle = 'rgba(240,20,140,.45)'; g.lineWidth = .7; g.stroke(); };
      for (let i = 0; i < n; i++) { const p = stone * .2 + i * st; gem(x + p, y, i); gem(x + p, y + a, i + 1); gem(x, y + p, i); gem(x + a, y + p, i + 1); }
      bow(g, cx, y - S * .13 + S * .14, S * .36);
    },
    disco(g, S, th, s) {
      const c = S / 2;
      circle(g, c, c, S * .5, radial(g, c, c, S * .3, S * .5, rgba(th.second, s.playing ? .55 : .2), rgba(th.second, 0)));
      g.save(); g.translate(c, c); g.rotate(rad(s.spin * 14));
      const R = S * .48;
      for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 40; i++) {
        const outer = R * (1 - ring * .105), shine = (i * 7 + ring * 11) % 10;
 sector(g, 0, 0, outer, outer - R * .095, rad(i * 9 + .6), rad(i * 9 + 8.4));
        g.fillStyle = rgba(shine === 0 ? '#FFFFFF' : shine % 3 === 0 ? th.second : th.fill, .35 + (10 - shine) * .06); g.fill();
      }
      g.restore();
      picture(g, s.img(), c, c, S * .66, { kind: 'circle', stroke: th.fill, width: 4 });
    },
    lofi(g, S, th, s) {
      const w = S * .86, h = S * .94, x = (S - w) / 2, y = (S - h) / 2;
      g.save(); g.shadowColor = 'rgba(0,0,0,.3)'; g.shadowBlur = 22; g.shadowOffsetY = 8; bar(g, x, y, w, h, 18, th.elevated); g.restore();
      g.beginPath(); g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 17); g.strokeStyle = th.second; g.lineWidth = 3; g.stroke();
      const a = S * .56, side = S * .2, slotH = S * .24, top = (S - a - S * .035 - slotH) / 2;
      picture(g, s.img(), S / 2, top + a / 2, a, { r: a * .06 });
      const sy = top + a + S * .035 + slotH / 2; bar(g, S * .17, sy - slotH / 2, S * .66, slotH, slotH / 2, 'rgba(0,0,0,.45)');
      [[S * .32, 1 - s.progress], [S * .68, s.progress]].forEach(([cx, tape]) => {
 circle(g, cx, sy, side / 2 * (.62 + .38 * tape), '#4A3328');
 g.save(); g.translate(cx, sy); g.rotate(rad(s.spin * 90)); circle(g, 0, 0, side / 4, '#F4EFDF');
        for (let i = 0; i < 3; i++) { bar(g, -side * .035, -side * .21, side * .07, side * .42, side, '#2C3732'); g.rotate(PI / 3); }
        g.restore();
      });
    }
  };

  function bow(g, cx, cy, w) {
    const h = w * .78, x = cx - w / 2, y = cy - h / 2;
    g.beginPath();
    for (const m of [0, 1]) {
      const p = (a, b) => [x + (m ? 1 - a : a) * w, y + b * h];
      g.moveTo(...p(.5, .42)); g.bezierCurveTo(...p(.62, 0), ...p(1, 0), ...p(.98, .36)); g.bezierCurveTo(...p(.98, .72), ...p(.64, .7), ...p(.5, .42));
      g.moveTo(...p(.5, .42)); g.bezierCurveTo(...p(.62, .6), ...p(.7, .8), ...p(.82, 1)); g.lineTo(...p(.68, .92)); g.lineTo(...p(.6, 1)); g.bezierCurveTo(...p(.57, .8), ...p(.53, .6), ...p(.5, .42));
    }
    g.fillStyle = linear(g, 0, y, 0, y + h, '#FF9AD2', '#F0148C'); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = max(1, w * .015); g.stroke();
    g.beginPath(); g.ellipse(cx, cy - h * .08, w * .085, h * .12, 0, 0, TAU); g.fillStyle = '#D6006F'; g.fill();
  }

  function credits(g, S, s, color, strip, top) {
    const h = 20, y = top === true ? 0 : typeof top === 'number' ? top : S - h;
    if (strip) { g.fillStyle = strip; g.fillRect(0, y, S, h); }
    g.fillStyle = color; g.font = '700 11px "Inter", system-ui, sans-serif'; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillText(s.artist.toUpperCase(), S * .035, y + h / 2 + 1);
    g.textAlign = 'right'; g.fillText(s.title.toUpperCase(), S * .965, y + h / 2 + 1);
  }

  /* ---------- Scènes signature : derrière, pochette, devant ---------- */

  const chrome = (g, h) => linear(g, 0, -h / 2, 0, h / 2, '#F7F9FA', '#6E747A', '#E1E5E8', '#3B3F43');
  const signature = {
    acid(g, S, th, s, put, word) {
      rings(g, S, S, rgba(th.fill, .28), s.t); word(th.fill, .52, -.2);
      put(.1, a => { g.rotate(rad(-6)); g.fillStyle = th.second; g.fillRect(-a / 2 + S * .03, -a / 2 + S * .03, a, a); picture(g, s.img(), 0, 0, a, { stroke: '#000', width: S * .012 }); });
      const z = S * .32; g.save(); g.translate(S * .82, S * .8); g.rotate(rad(s.spin * 24)); g.translate(-z / 2, -z / 2);
      circle(g, z / 2, z / 2, z * .46, th.fill); g.strokeStyle = '#000'; g.lineWidth = z * .05; g.stroke();
      for (const x of [.36, .64]) { g.beginPath(); g.ellipse(x * z, z * .37, z * .05, z * .11, 0, 0, TAU); g.fillStyle = '#000'; g.fill(); }
      g.beginPath(); g.moveTo(z * .22, z * .56); g.quadraticCurveTo(z * .5, z * 1.02, z * .78, z * .56); g.lineWidth = z * .06; g.lineCap = 'round'; g.stroke(); g.restore();
    },
    drift(g, S, th, s, put, word) {
      g.fillStyle = linear(g, 0, 0, 0, S, rgba(th.fill, .5), rgba(th.fill, 0)); g.fillRect(0, 0, S, S);
      g.save(); g.transform(1, 0, -.16, 1, S * .08, 0); word(th.fill, .44, -.22); g.restore();
      trails(g, S, S, th.fill, th.second, s.t);
      put(.09, a => picture(g, s.img({ contrast: 1.15 }), 0, 0, a, { stroke: 'rgba(255,255,255,.85)', width: S * .005, shadow: rgba(th.second, .8), blur: S * .1 }));
      g.fillStyle = linear(g, 0, S / 2, 0, S, 'rgba(0,0,0,0)', 'rgba(0,0,0,.7)'); g.fillRect(0, S / 2, S, S / 2);
      g.lineWidth = S * .02; g.lineJoin = 'miter';
      for (let i = 0; i < 4; i++) { const x = S * (.66 + i * .07), y = S * .88; g.beginPath(); g.moveTo(x, y - S * .035); g.lineTo(x + S * .035, y); g.lineTo(x, y + S * .035); g.strokeStyle = rgba(th.second, .4 + i * .2); g.stroke(); }
      grain(g, S, S, 900);
    },
    warehouse(g, S, th, s, put, word) {
      word('#54585C', .6, -.08); g.save(); g.globalCompositeOperation = 'screen'; lasers(g, S, S, th.second, s.t); g.restore();
      put(.08, a => picture(g, s.img({ gray: .85, contrast: 1.25 }), 0, 0, a, { stroke: '#8A9096', width: S * .012, shadow: '#000', blur: S * .1 }));
      hazard(g, 0, S, S * .06, th.fill); hazard(g, S * .94, S, S * .06, th.fill); grain(g, S, S, 900);
    },
    vapor(g, S, th, s, put, word) {
      g.fillStyle = linear(g, 0, 0, 0, S * .7, '#24104F', '#7A2A9E', '#FF7FB6'); g.fillRect(0, 0, S, S);
      slicedSun(g, S * .13, S * .06, S * .74, '#FFE45E', '#FF3D9A'); g.fillStyle = '#1A0B3B'; g.fillRect(0, S * .64, S, S * .36);
      gridFloor(g, S, S, .64, th.second, s.t);
      g.save(); g.translate(S * .012, S * .012); word(th.fill, .2, -.34); g.restore(); word('rgba(255,255,255,.92)', .2, -.34);
      put(.1, a => picture(g, s.img(), 0, 0, a, { stroke: th.second, width: S * .0084, shadow: rgba(th.fill, .9), blur: S * .09 }));
      sparkle(g, S * .77, S * .36, S * .14, '#fff'); sparkle(g, S * .22, S * .78, S * .09, th.second); scanlines(g, S, S, .1);
    },
    metal(g, S, th, s, put, word) {
      g.fillStyle = radial(g, S / 2, S, 0, S * .8, rgba(th.fill, .7), rgba(th.fill, 0)); g.fillRect(0, 0, S, S); word(chrome, .5, -.2);
      g.save(); g.translate(S / 2, S * .6); spikes(g, 0, 0, S * .92, S * .92, 26, .62); g.fillStyle = '#000'; g.fill(); g.strokeStyle = chrome(g, S * .92); g.lineWidth = max(1, S * .006); g.stroke(); g.restore();
      put(.1, a => picture(g, s.img({ gray: .9, contrast: 1.35 }), 0, 0, a, { stroke: '#C8CDD2', width: S * .0084, shadow: th.fill, blur: S * .07 }));
      embers(g, S, S, '#FFB347', s.t); grain(g, S, S, 900);
    },
    glitch(g, S, th, s, put, word) {
      const d = S * (s.boosted ? .035 : .018);
      for (const [c, x] of [[th.second, -d], ['#FF2A6D', d], [th.fill, 0]]) { g.save(); g.translate(x, 0); word(c, .66, -.1); g.restore(); }
      put(.06, a => { picture(g, s.img({ tint: th.second }), -S * .025, S * .01, a); picture(g, s.img({ tint: '#FF2A6D' }), S * .025, -S * .01, a); picture(g, s.img({ contrast: 1.15 }), 0, 0, a); });
      tears(g, S, S, th.fill, th.second); scanlines(g, S, S);
    },
    manga(g, S, th, s, put, word) {
      speedLines(g, S, S, th.second, .72);
      for (const [c, k] of [[th.second, .024], [th.bg, .012], [th.fill, 0]]) { g.save(); g.translate(S * k, S * k); word(c, .4, -.25); g.restore(); }
      put(.09, a => { const m = S * .0145; g.rotate(rad(3)); g.fillStyle = '#fff'; g.fillRect(-a / 2 - m, -a / 2 - m, a + 2 * m, a + 2 * m); picture(g, s.img({ gray: 1, contrast: 1.5 }), 0, 0, a, { stroke: '#000', width: S * .0156 }); });
      burst(g, S * .12, S * .86, S * .34, '#000');
      g.save(); g.translate(S * .82, S * .8); g.rotate(rad(10)); spikes(g, 0, 0, S * .36, S * .3, 14, .66); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#000'; g.lineWidth = max(1, S * .01); g.stroke();
      g.fillStyle = '#000'; g.font = `900 ${S * .085}px "Hiragino Sans", "Noto Sans JP", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ドン!', 0, 0); g.restore();
    },
    jazz(g, S, th, s, put, word) {
      keys(g, S, S, [th.second, th.fill, '#2F7FC4']); word(th.second, .26, .31);
      put(-.08, a => picture(g, s.img({ gray: 1, contrast: 1.25, tint: '#8FC4FF' }), 0, 0, a));
      circle(g, S * .84, S * .17, S * .1, th.fill); g.fillStyle = th.onFill; g.font = `800 ${S * .065}px "Archivo", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('33⅓', S * .84, S * .172);
      grain(g, S, S, 900);
    },
    cathedral(g, S, th, s, put, word) {
      g.save(); g.translate(S / 2, S / 2); g.rotate(rad(s.spin * 5)); rose(g, 0, 0, S * .53, '#120A1A', glassOf(th)); g.restore();
      g.fillStyle = radial(g, S / 2, S / 2, S * .28, S * .72, rgba(th.bg, 0), rgba(th.bg, .85)); g.fillRect(0, 0, S, S);
      g.save(); g.shadowColor = '#000'; g.shadowBlur = S * .04; word(th.fill, .16, -.38, .8); g.restore();
      put(.08, a => picture(g, s.img(), 0, 0, a, { kind: 'arch', stroke: th.fill, width: S * .0144, shadow: 'rgba(0,0,0,.9)', blur: S * .09 }));
      g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = linear(g, S, 0, S / 2, S / 2, rgba(th.fill, .34), rgba(th.fill, 0)); g.fillRect(0, 0, S, S); g.restore();
    },
    woodblock(g, S, th, s, put, word) {
      circle(g, S * .62, S * .38, S * .36, th.fill); word(rgba(th.second, .9), .3, -.28); seigaiha(g, S, S, .66, th.second, th.bg);
      put(.09, a => { const m = S * .017; g.fillStyle = th.surface; g.fillRect(-a / 2 - m, -a / 2 - m, a + 2 * m, a + 2 * m); g.strokeStyle = th.second; g.lineWidth = S * .006; g.strokeRect(-a / 2 - m, -a / 2 - m, a + 2 * m, a + 2 * m); picture(g, s.img(), 0, 0, a); });
      bar(g, S * .84, S * .475, S * .1, S * .17, S * .012, th.fill); g.fillStyle = '#fff'; g.font = `700 ${S * .055}px "Hiragino Mincho ProN", "Noto Serif JP", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('音', S * .89, S * .528); g.fillText('楽', S * .89, S * .592); grain(g, S, S, 450);
    }
  };

  /* État attendu : track (index), t, spin, playing, progress, kick, boosted, emblem. */
  function stage(g, S, th, state) {
    const track = TRACKS[state.track];
    const s = { ...state, title: track.title, artist: track.artist, word: headline(track), img: o => cover(state.track, o) };
    g.clearRect(0, 0, S, S);
    g.save();
    if (!th.signature) stages[th.id](g, S, th, s);
    else {
      g.beginPath(); g.rect(0, 0, S, S); g.clip(); g.fillStyle = th.bg; g.fillRect(0, 0, S, S);
      const put = (dy, draw) => { g.save(); g.translate(S / 2, S / 2 + S * dy); const k = s.playing || s.emblem ? 1 : .94; g.scale(k, k); draw(S * th.cover); g.restore(); };
      const word = (color, h, y, w = .94) => giantWord(g, s.word, S / 2, S / 2 + S * y, S * w, S * h, color, s.kick, s.t);
      signature[th.id](g, S, th, s, put, word);
      if (!s.emblem) credits(g, S, s, th.accent, rgba(th.bg, .86), th.id === 'cathedral' || th.id === 'jazz' ? false : th.id === 'warehouse' ? S * .06 : true);
      const w = s.boosted ? 3 : 1; g.strokeStyle = s.boosted ? th.fill : th.outline; g.lineWidth = w; g.strokeRect(w / 2, w / 2, S - w, S - w);
    }
    g.restore();
  }

  /* ---------- Fond de page ---------- */

  const still = {
    vinyl(g, W, H) {
      for (let i = 0; i < H / 14; i++) {
 const y = i * 14, b = 7 * sin(i * .7);
 g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y + b, W * .65, y - b, W, y + 5);
 g.strokeStyle = 'rgba(199,155,107,.1)'; g.lineWidth = i % 3 ? .6 : 1.5; g.stroke();
      }
    },
    poster(g, W) {
      g.fillStyle = 'rgba(17,17,17,.14)';
      for (let r = 0; r < 26; r++) for (let c = 0; c < 26; c++) { const d = 7 - (r + c) * .27; if (d > .6) { g.beginPath(); g.arc(W - c * 13 - (r % 2 ? 6.5 : 0), r * 13 + d / 2, d / 2, 0, TAU); g.fill(); } }
    },
    arcade(g, W, H, th) {
      g.beginPath(); for (let x = 0; x <= W; x += 32) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 32) { g.moveTo(0, y); g.lineTo(W, y); }
      g.strokeStyle = rgba(th.second, .09); g.lineWidth = 1; g.stroke();
    },
    hardtekk(g, W, H, th) { g.fillStyle = radial(g, W, 0, 0, 460, rgba(th.second, .2), rgba(th.second, 0)); g.fillRect(0, 0, W, H); },
    whitegirl(g, W, H, th) {
      g.fillStyle = linear(g, 0, 0, 0, H, rgba(th.fill, .42), rgba(th.second, .12), rgba(th.second, 0)); g.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) circle(g, (i * 67 % 101) / 100 * W, (i * 43 % 97) / 96 * H, (34 + i * 19 % 70) / 2, i % 2 ? 'rgba(255,255,255,.09)' : rgba(th.fill, .09));
      for (let i = 0; i < 26; i++) sparkle(g, (i * 73 % 101) / 100 * W, (i * 47 % 97) / 96 * H, 8 + i * 5 % 15, i % 3 ? rgba(th.fill, .45) : 'rgba(255,255,255,.45)');
    },
    lofi(g, W, H, th) { g.fillStyle = radial(g, W, 0, 0, 340, rgba(th.second, .24), rgba(th.second, 0)); g.fillRect(0, 0, W, H); },
    drift(g, W, H, th) { g.fillStyle = linear(g, 0, 0, 0, H / 2, rgba(th.fill, .32), rgba(th.fill, 0)); g.fillRect(0, 0, W, H / 2); },
    vapor(g, W, H, th) { g.fillStyle = linear(g, 0, 0, 0, H, 'rgba(122,42,158,.5)', rgba(th.fill, .14), rgba(th.fill, 0)); g.fillRect(0, 0, W, H); },
    metal(g, W, H, th) { g.fillStyle = radial(g, W / 2, H, 0, 520, rgba(th.fill, .32), rgba(th.fill, 0)); g.fillRect(0, 0, W, H); },
    glitch(g, W, H, th) { g.globalAlpha = .16; tears(g, W, H, th.fill, th.second); g.globalAlpha = .5; scanlines(g, W, H); },
    manga(g, W, H, th) { g.globalAlpha = .1; speedLines(g, W, H, th.second, 1.25); },
    jazz(g, W, H, th) { g.globalAlpha = .13; keys(g, W, 300, [th.second, th.fill, '#2F7FC4']); },
    cathedral(g, W, H, th) { g.globalAlpha = .24; rose(g, W / 2, 60, min(W, 900) / 2, th.bg, glassOf(th)); },
    woodblock(g, W, H, th) { circle(g, W / 2 + 90, 190, 130, rgba(th.fill, .16)); g.globalAlpha = .14; seigaiha(g, W, H, .8, th.second, th.bg, max(9, Math.round(W / 60))); }
  };
  const moving = {
    aurora(g, W, H, th, t) {
      const light = (x, y, rx, ry, angle, color, a) => { g.save(); g.translate(x, y); g.rotate(rad(angle)); g.scale(1, ry / rx); circle(g, 0, 0, rx, radial(g, 0, 0, 0, rx, rgba(color, a), rgba(color, 0))); g.restore(); };
      const w = max(W, 420);
      light(W * .25 + 60 * sin(t * .21), 90 + 45 * sin(t * .16), w * .7, 260, -22, th.fill, .4);
      light(W * .9 - 70 * sin(t * .17), 250 + 60 * sin(t * .23), w * .65, 280, 18, th.second, .42);
    },
    disco(g, W, H, th, t) {
      const n = Math.ceil(hypot(W / 2, H) / 74);
      for (let ring = 1; ring <= n; ring++) for (let i = 0, c = 7 + ring * 2; i < c; i++) {
        const a = PI * (i + (ring % 2 ? 0 : .5)) / c + .12 * sin(t * .25), side = 6 + min(ring, 13) * 1.3;
 g.save(); g.translate(W / 2 + ring * 74 * cos(a), -60 + ring * 74 * sin(a)); g.rotate(a); bar(g, -side / 2, -side / 3, side, side * .66, 2, rgba((i + ring) % 3 ? th.fill : th.second, .17)); g.restore();
      }
    },
    lofi(g, W, H, th, t) {
      const h = H + 60; g.strokeStyle = rgba(th.accent, .13); g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath();
      for (let i = 0; i < 70; i++) {
 const y = ((i * 37 % 89) / 88 * h + t * (90 + i * 29 % 80)) % h - 40, x = (i * 61 % 103) / 102 * (W + H * .18) - y * .18, l = 12 + i * 7 % 26;
        g.moveTo(x, y); g.lineTo(x - l * .18, y + l);
      }
      g.stroke();
    },
    acid(g, W, H, th, t) { rings(g, W, H, rgba(th.fill, .07), t); },
    drift(g, W, H, th, t) { g.globalAlpha = .22; trails(g, W, H, th.fill, th.second, t); },
    warehouse(g, W, H, th, t) { g.globalAlpha = .2; lasers(g, W, H, th.second, t); },
    vapor(g, W, H, th, t) { g.globalAlpha = .22; gridFloor(g, W, H, .6, th.second, t); },
    metal(g, W, H, th, t) { g.globalAlpha = .6; embers(g, W, H, th.fill, t); }
  };
  const grainy = ['hardtekk', 'drift', 'warehouse', 'metal', 'jazz', 'woodblock'];
  let layer = null, layerKey = '';

  function backdrop(g, W, H, th, t, fontsReady) {
    const key = [th.id, W, H, fontsReady].join();
    if (key !== layerKey) {
      layer = offscreen(W, H); layerKey = key;
      const l = layer.getContext('2d'); l.fillStyle = th.bg; l.fillRect(0, 0, W, H);
      if (still[th.id]) { l.save(); still[th.id](l, W, H, th); l.restore(); }
      if (th.signature || th.id === 'hardtekk') giantWord(l, th.word || 'HARDTEKK', W / 2, 215, W - 20, 230, rgba(th.second, .07));
      if (grainy.includes(th.id)) grain(l, W, H, min(7000, W * H / 150));
    }
    g.drawImage(layer, 0, 0, W, H);
    if (moving[th.id]) { g.save(); moving[th.id](g, W, H, th, t); g.restore(); }
  }

  /* ---------- Barre de lecture ---------- */

  function scrubber(g, W, H, th, p, drag, kind = th.scrub) {
    const on = th.accent, ink = th.light ? '#111111' : '#FFFFFF', idle = rgba(ink, .25), y = H / 2, x = W * p;
    g.clearRect(0, 0, W, H);
    const clampX = m => min(max(x, m), W - m);
    if (kind === 'line') { bar(g, 0, y - 2.5, W, 5, 3, idle); bar(g, 0, y - 2.5, x, 5, 3, on); circle(g, clampX(7), y, drag ? 11 : 7, on); }
    if (kind === 'groove') { bar(g, 0, y - 2, W, 4, 2, idle); bar(g, 0, y - 2, x, 4, 2, on); const h = drag ? 34 : 26; bar(g, clampX(7) - 7, y - h / 2, 14, h, 4, on); bar(g, clampX(7) - 1, y - h / 4, 2, h / 2, 1, th.onFill); }
    if (kind === 'ink') { const h = drag ? 28 : 20; g.fillStyle = on; g.fillRect(0, y - h / 2, x, h); g.strokeStyle = ink; g.lineWidth = 3; g.strokeRect(1.5, y - h / 2 + 1.5, W - 3, h - 3); }
    if (kind === 'meter') { const s = W / 32; for (let i = 0; i < 32; i++) { const lit = i / 32 < p, h = drag && lit ? 32 : 22; g.fillStyle = lit ? on : idle; g.fillRect(i * s, y - h / 2, s - 3, h); } }
    if (kind === 'wave') {
      const f = q => y + (drag ? 13 : 8) * sin(q / 13) * sin(q / 61 + .6); g.lineCap = 'round';
      for (const [a, b, c, w] of [[x, W, idle, 3], [0, x, on, 4]]) { g.beginPath(); for (let q = a; q <= b; q += 2) g.lineTo(q, f(q)); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
      circle(g, clampX(8), f(clampX(8)), 8, on);
    }
    if (kind === 'halftone') { const n = floor(W / 6); for (let c = 0; c < n; c++) for (let r = -3; r <= 3; r++) { const d = min(6, 6 * (drag ? 1.25 : 1) * (.35 + 1 - c % 9 / 9 - abs(r) * .28)); if (d > .8) circle(g, (c + .5) * 6, y + r * 6, d / 2, c / n < p ? on : idle); } }
    if (kind === 'gloss') { const h = drag ? 20 : 15, k = clampX(11); bar(g, 0, y - h / 2, W, h, h / 2, idle); bar(g, 0, y - h / 2, k, h, h / 2, on); bar(g, 7, y - h / 2 + 3, k - 24, 2.5, 1.2, 'rgba(255,255,255,.65)'); bar(g, k - 11, y - (h + 9) / 2, 22, h + 9, 6, linear(g, k - 11, 0, k + 11, 0, '#FFFFFF', '#D9CDE6', '#FFFFFF')); g.strokeStyle = on; g.lineWidth = 1.5; g.stroke(); }
    if (kind === 'lights') { const n = max(floor(W / 13), 2), s = W / n, cur = min(floor(n * p), n - 1); for (let i = 0; i < n; i++) circle(g, (i + .5) * s, y, (i === cur ? (drag ? 20 : 15) : 7) / 2, i <= cur ? on : idle); }
    if (kind === 'tape') { g.fillStyle = idle; g.fillRect(0, y - 1.5, W, 3); g.fillStyle = on; g.fillRect(0, y - 1.5, x, 3); for (const [c, a] of [[12, 1 - p], [W - 12, p]]) { g.beginPath(); g.arc(c, y, 5 + 6 * a, 0, TAU); g.strokeStyle = on; g.lineWidth = 2; g.stroke(); } const h = drag ? 30 : 20; bar(g, clampX(4) - 4, y - h / 2, 8, h, 3, on); }
  }

  /* ---------- Visualiseur : 16 bandes simulées ---------- */

  function visualizer(g, W, H, th, levels) {
    g.clearRect(0, 0, W, H);
    const n = levels.length, s = W / n, a = th.accent, b = th.second;
    if (th.scrub === 'wave') {
      const l = linear(g, 0, 0, W, 0, a, b);
      for (const m of [1, -1]) {
        g.beginPath(); g.moveTo(0, H / 2);
 for (let i = 0; i < n; i++) { const x = (i + .5) * s, y = H / 2 - m * levels[i] * H * .46, nx = i < n - 1 ? (i + 1) * s : W, ny = i < n - 1 ? H / 2 - m * (levels[i] + levels[i + 1]) / 2 * H * .46 : H / 2; g.quadraticCurveTo(x, y, nx, ny); }
        g.closePath(); g.globalAlpha = m > 0 ? .9 : .45; g.fillStyle = l; g.fill();
      }
      g.globalAlpha = 1; return;
    }
    levels.forEach((v, i) => {
      const x = i * s, h = max(4, v * H);
      if (th.scrub === 'meter') for (let k = 0; k < 14; k++) { g.fillStyle = k / 14 < v ? (k > 9 ? b : a) : rgba(b.startsWith('#') ? b : '#FFFFFF', .1); g.fillRect(x + 2, H - (k + 1) * H / 14 + 2, s - 4, H / 14 - 4); }
      else if (th.scrub === 'halftone') for (let k = 0; k < h / 9; k++) for (let c = 0; c < 3; c++) circle(g, x + (c + .5) * s / 3, H - k * 9 - 5, max(.6, min(s / 6, 4.2) * (1 - k * 9 / H)), a);
      else if (th.scrub === 'lights') for (let k = 0; k < h / 16; k++) circle(g, x + s / 2, H - k * 16 - 7, min(s * .3, 6), k % 3 ? a : b);
      else if (th.scrub === 'ink') { g.fillStyle = i % 3 === 1 ? b : a; g.fillRect(x + 3, H - h, s - 6, h); g.strokeStyle = th.light ? '#111' : th.outline; g.lineWidth = 2; g.strokeRect(x + 3, H - h + 1, s - 6, h); }
      else if (th.scrub === 'gloss') { bar(g, x + s * .15, H - h, s * .7, h, 99, a); bar(g, x + s * .28, H - h + 6, 3, h - 14, 2, 'rgba(255,255,255,.65)'); }
      else if (th.scrub === 'tape') bar(g, x + s * .35, (H - h) / 2, s * .3, h, 2, i % 4 ? a : b);
      else { bar(g, x + s * .4, H - h, s * .2, h, 2, a); bar(g, x + s * .18, H - h, s * .64, 8, 3, b); }
    });
  }

  function plainCover(canvas, track) { canvas.width = canvas.height = 400; canvas.getContext('2d').drawImage(rawCover(track), 0, 0); }

  Object.assign(window.Melo, { TRACKS, stage, backdrop, scrubber, visualizer, plainCover, giantWord, isMoving: id => !!moving[id] });
})();
