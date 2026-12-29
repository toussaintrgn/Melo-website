/* Comportement de la page : thème, lecteur, démos, installation. */
(function () {
  const M = window.Melo, { THEMES, TRACKS } = M;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  /* Captures réelles de l'app. Ajouter une ligne par fichier de assets/screenshots/ :
     { file: 'iphone-lecteur-aurore.png', alt: 'Lecteur, thème Aurore, sur iPhone' }
     La section « Dans l'app » apparaît dès que la liste n'est plus vide. */
  const SCREENSHOTS = [];

  let theme = M.first, track = 0, playing = !calm.matches, progress = .32, dragging = false;
  let clock = 0, boosted = false, fontsReady = 0;
  const gains = [4, 2, 0, 1, 3];

  /* ---------- Canvas : une seule boucle, seulement pour ce qui est visible ---------- */

  const surfaces = [];
  function surface(canvas, draw, { ratio = 2, live = true } = {}) {
    const s = { canvas, draw, live, visible: false, w: 0, h: 0, k: 1 };
    s.fit = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) { s.w = 0; return; }
      s.k = Math.min(devicePixelRatio || 1, ratio); s.w = w; s.h = h;
      canvas.width = Math.round(w * s.k); canvas.height = Math.round(h * s.k);
    };
    s.paint = () => {
      if (!s.w) s.fit();
      if (!s.w) return;
      const g = canvas.getContext('2d'); g.setTransform(s.k, 0, 0, s.k, 0, 0); draw(g, s.w, s.h);
    };
    new IntersectionObserver(e => { s.visible = e[e.length - 1].isIntersecting; if (s.visible) s.paint(); }, { rootMargin: '80px' }).observe(canvas);
    new ResizeObserver(() => { if (canvas.clientWidth !== s.w || canvas.clientHeight !== s.h) { s.fit(); s.paint(); } }).observe(canvas);
    surfaces.push(s);
    return s;
  }
  const paintAll = () => surfaces.forEach(s => { if (s.visible) s.paint(); });

  // Battement lent et arrondi (moins de 2 par seconde) : jamais de flash.
  const kick = () => playing && !calm.matches ? Math.pow(.5 + .5 * Math.sin(clock * 9.4), 3) * (boosted ? 1 : .55) : 0;
  function levels() {
    return Array.from({ length: 16 }, (_, i) => {
      const band = i / 15 * 4, a = Math.floor(band), gain = gains[a] + ((gains[a + 1] ?? gains[a]) - gains[a]) * (band - a);
      const wave = .5 + .22 * Math.sin(clock * 2.3 + i * .9) + .16 * Math.sin(clock * 3.7 - i * 1.7);
      const low = Math.max(0, 1 - i / 5);
      return Math.max(.05, Math.min(1, wave * (.62 - i * .012) + low * kick() * .3 + gain * .028 + (boosted ? .06 + low * .14 : 0)));
    });
  }
  const state = () => ({ track, t: clock, spin: clock, playing, progress, kick: kick(), boosted });

  surface($('#backdrop'), (g, w, h) => M.backdrop(g, w, h, theme, clock, fontsReady), { ratio: 1.5 });
  surface($('#stage'), (g, w) => M.stage(g, w, theme, state()));
  const scrub = surface($('#scrub'), (g, w, h) => M.scrubber(g, w, h, theme, progress, dragging));
  surface($('#viz'), (g, w, h) => M.visualizer(g, w, h, theme, levels()));
  surface($('#dial'), (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const shift = clock * 6 % 60;
    for (let x = -shift, i = Math.floor(clock * 6 / 60) * 5; x < w; x += 12, i++) { g.fillStyle = i % 5 ? theme.text2 : theme.accent; g.globalAlpha = i % 5 ? .5 : 1; const b = i % 5 ? 16 : 34; g.fillRect(x, h / 2 - b / 2, 2, b); }
    g.globalAlpha = 1; g.fillStyle = theme.fill; g.fillRect(w / 2 - 2, 0, 4, h);
  });
  const raveView = surface($('#rave-canvas'), (g, w, h) => {
    M.backdrop(g, w, h, theme, clock, fontsReady);
    M.giantWord(g, theme.word || theme.name.split(' ')[0].toUpperCase(), w / 2, h * .36, w * .86, h * .42, theme.accent, kick(), clock);
    g.save(); g.translate(w * .07, h * .62);
    const c = raveView.buffer ||= document.createElement('canvas'), bw = Math.round(w * .86), bh = Math.round(h * .24);
    if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
    M.visualizer(c.getContext('2d'), bw, bh, theme, levels()); g.drawImage(c, 0, 0); g.restore();
  }, { ratio: 1.5 });

  let last = 0, slow = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 31) return;
    const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!playing || document.hidden) return;
    clock += dt;
    if (!dragging) { progress += dt / TRACKS[track].length; if (progress >= 1) { changeTrack(1); return; } }
    surfaces.forEach(s => { if (s.visible && s.live) s.paint(); });
    slow += dt; if (slow > .25) { slow = 0; times(); lyricTick(); }
  }

  /* ---------- Thème ---------- */

  function loadFonts(th) {
    // Le mot géant utilise Archivo dans les scènes et les fonds.
    const wanted = [`${th.weight} 20px ${th.hfont.split(',')[0]}`];
    if (th.signature || th.id === 'hardtekk') wanted.push('900 extra-condensed 20px "Archivo"', '700 12px "Inter"');
    Promise.all(wanted.map(f => document.fonts.load(f))).then(() => { fontsReady++; paintAll(); }).catch(() => {});
  }
  const spent = new Map();
  let melonTurn = 0;

  function commit(th) {
    theme = th; M.applyVars(th, root);
    $$('[data-theme-name]').forEach(e => e.textContent = th.name);
    $$('[data-theme-tag]').forEach(e => e.textContent = th.tag);
    $$('input[name=theme], input[name=theme-picker]').forEach(i => i.checked = i.value === th.id);
    const index = THEMES.indexOf(th), target = -index * 20;
    melonTurn += ((target - melonTurn) % 360 + 540) % 360 - 180; // par le plus court chemin
    $('#seeds').style.transform = `rotate(${melonTurn}deg)`;
    $$('.seed').forEach((s, i) => s.classList.toggle('on', i === index));
    if (!spent.has(th.id)) spent.set(th.id, 0);
    paintAll();
  }

  let point = null, running = null;
  addEventListener('pointerdown', e => { point = { x: e.clientX, y: e.clientY, at: Date.now() }; }, true);

  function setTheme(th, origin) {
    if (th === theme) return;
    try { localStorage.setItem('melo-theme', th.id); } catch (e) { /* stockage bloqué */ }
    loadFonts(th);
    if (running) running.skipTransition();
    if (!document.startViewTransition || calm.matches) { commit(th); return; }
    // Au clavier, le cercle part de l'élément utilisé.
    let p = point && Date.now() - point.at < 1000 ? point : null;
    if (!p && origin) { const r = origin.getBoundingClientRect(); p = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    const x = p ? p.x : innerWidth / 2, y = p ? p.y : innerHeight / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = running = document.startViewTransition(() => commit(th));
    vt.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 550, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.catch(() => {}).finally(() => { if (running === vt) running = null; });
  }

  function themeOption(th, name) {
    const label = document.createElement('label'), input = document.createElement('input'), seed = document.createElement('i');
    input.type = 'radio'; input.name = name; input.value = th.id;
    seed.style.setProperty('--a', th.fill); seed.style.setProperty('--b', th.second);
    label.append(input, seed, th.name);
    input.addEventListener('change', () => setTheme(th, label));
    return label;
  }
  THEMES.forEach((th, i) => {
    $(`[data-group=${th.signature ? 'signature' : 'base'}]`).append(themeOption(th, 'theme'));
    $('#picker-list').append(themeOption(th, 'theme-picker'));
    const seed = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    seed.setAttribute('class', 'seed'); seed.setAttribute('transform', `rotate(${i * 20}) translate(0 -129)`);
    seed.innerHTML = `<path class="hit" d="M-23 -38H23L16 34H-16Z"/><path class="pip" d="M0 -25C9 -8 12 3 12 11A12 13 0 0 1 -12 11C-12 3 -9 -8 0 -25Z"/><ellipse class="dot" cy="9" rx="5" ry="6.500" fill="${th.fill}"/>`;
    seed.addEventListener('click', () => setTheme(th, seed));
    $('#seeds').append(seed);
  });
  $$('[data-step]').forEach(b => b.addEventListener('click', () => {
    setTheme(THEMES[(THEMES.indexOf(theme) + +b.dataset.step + THEMES.length) % THEMES.length], b);
  }));

  /* ---------- Lecteur ---------- */

  const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  function times() {
    const l = TRACKS[track].length;
    $('#now').textContent = clockText(progress * l); $('#total').textContent = clockText(l);
    $('#seek').setAttribute('aria-valuetext', `${clockText(progress * l)} sur ${clockText(l)}`);
    if (!dragging) $('#seek').value = Math.round(progress * 1000);
    $('[data-meter]').style.transform = `scaleX(${progress})`;
  }
  function showTrack() {
    $$('[data-title]').forEach(e => e.textContent = TRACKS[track].title);
    $$('[data-artist]').forEach(e => e.textContent = TRACKS[track].artist);
    $$('canvas[data-cover]').forEach(c => M.plainCover(c, c.dataset.cover ? +c.dataset.cover : track));
    times(); paintAll();
  }
  function changeTrack(step) { track = (track + step + TRACKS.length) % TRACKS.length; progress = 0; showTrack(); }
  function setPlaying(on) {
    playing = on; root.classList.toggle('paused', !on);
    $$('[data-play]').forEach(b => b.setAttribute('aria-label', on ? 'Pause (arrête aussi les animations)' : 'Lecture'));
    paintAll();
  }
  $$('[data-play]').forEach(b => b.addEventListener('click', () => setPlaying(!playing)));
  $$('[data-track]').forEach(b => b.addEventListener('click', () => changeTrack(+b.dataset.track)));
  const seek = $('#seek');
  seek.addEventListener('input', () => { progress = Math.min(.999, seek.value / 1000); times(); paintAll(); });
  seek.addEventListener('pointerdown', () => { dragging = true; scrub.paint(); });
  for (const e of ['pointerup', 'pointercancel', 'blur']) seek.addEventListener(e, () => { dragging = false; scrub.paint(); });

  new IntersectionObserver(([e]) => {
    const show = !e.isIntersecting && e.boundingClientRect.top < 0;
    $('#dock').classList.toggle('show', show); $('#dock').inert = !show;
  }).observe($('.player'));

  /* ---------- Fenêtres ---------- */

  $$('[data-open-picker]').forEach(b => b.addEventListener('click', () => { $('#picker').showModal(); $('#picker :checked')?.focus(); }));
  $$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
  $('#rave-open').addEventListener('click', () => { $('#rave').showModal(); raveView.fit(); raveView.visible = true; raveView.paint(); });
  $('#rave').addEventListener('close', () => { raveView.visible = false; });

  /* ---------- Éditeur ---------- */

  // Couleurs et formes des fichiers du dossier themes/ de Melo.
  const GALLERY = [
    { name: 'Abysses', bg: '#04141F', accent: '#5FE0F5', radius: 24, scrub: 'wave' },
    { name: 'Cerisier', bg: '#FDF3F4', accent: '#A32649', radius: 14, scrub: 'line' },
    { name: 'Sous-bois', bg: '#12190F', accent: '#B5DB82', radius: 12, scrub: 'groove' },
    { name: 'Braise', bg: '#140A08', accent: '#FF9A6B', radius: 14, scrub: 'meter' }
  ];
  const ed = { name: 'Abysses' };
  const lum = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].reduce((s, v, i) => { v /= 255; return s + (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i]; }, 0); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const edBar = surface($('#ed-bar'), (g, w, h) => {
    const bg = $('#ed-bg').value, accent = $('#ed-accent').value;
    M.scrubber(g, w, h, { accent, onFill: bg, light: lum(bg) > .3 }, .55, false, $('#ed-scrub').value);
  }, { live: false });
  function edit() {
    const bg = $('#ed-bg').value, accent = $('#ed-accent').value, p = $('#preview'), r = ratio(bg, accent);
    p.style.background = bg; p.style.color = lum(bg) > .18 ? '#111' : '#fff'; p.style.borderRadius = $('#ed-radius').value + 'px';
    $('#ed-name').textContent = ed.name;
    $('#ed-ratio').textContent = r < 3 ? 'Accent peu lisible : l\'app corrige les couleurs trop proches.' : 'Accent bien lisible sur ce fond.';
    edBar.paint();
  }
  $$('.fields input, .fields select').forEach(i => i.addEventListener('input', () => { ed.name = 'Mon thème'; edit(); }));
  $$('[data-gallery]').forEach(b => b.addEventListener('click', () => {
    const t = GALLERY[b.dataset.gallery]; ed.name = t.name;
    $('#ed-bg').value = t.bg.toLowerCase(); $('#ed-accent').value = t.accent.toLowerCase(); $('#ed-radius').value = t.radius; $('#ed-scrub').value = t.scrub; edit();
  }));

  /* ---------- Paroles ---------- */

  const LINES = ['On a coupé le soleil en deux', 'La moitié pour toi, l\'autre pour la route', 'Les pépins roulent sous les feux', 'La nuit tourne et personne n\'en doute', 'Encore un tour, encore un peu', 'Jusqu\'à la dernière goutte'];
  let lyricOffset = 0, lyricAt = -1;
  LINES.forEach((text, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.addEventListener('click', () => { lyricOffset = i * 3.4 - clock; lyricTick(); });
    li.append(b); $('#lyrics').append(li);
  });
  function lyricTick() {
    const n = LINES.length, i = ((Math.floor((clock + lyricOffset) / 3.4 + 1e-6) % n) + n) % n;
    if (i === lyricAt) return; lyricAt = i;
    $$('#lyrics button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  }

  /* ---------- Son ---------- */

  ['60 Hz', '230 Hz', '910 Hz', '3,6 kHz', '14 kHz'].forEach((name, i) => {
    const label = document.createElement('label'), out = document.createElement('output'), input = document.createElement('input');
    Object.assign(input, { type: 'range', min: -12, max: 12, step: 1, value: gains[i] });
    const show = () => { gains[i] = +input.value; out.textContent = (gains[i] > 0 ? '+' : '') + gains[i]; paintAll(); };
    input.addEventListener('input', show); label.append(out, input, name); $('#eq').append(label);
    out.textContent = (gains[i] > 0 ? '+' : '') + gains[i];
  });
  $('#boost').addEventListener('click', e => { boosted = !boosted; e.currentTarget.setAttribute('aria-pressed', boosted); paintAll(); });

  /* ---------- Import et recherche ---------- */

  function count() {
    const all = $$('#import-list input'), n = all.filter(i => i.checked).length;
    $('#import-count').textContent = all.length ? `${n} titre${n > 1 ? 's' : ''} à importer` : 'Écris un premier titre';
  }
  function parse() {
    const list = $('#import-list'); list.textContent = '';
    $('#import-text').value.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 12).forEach(line => {
      const cut = line.search(/\s[-–]\s/), li = document.createElement('li'), label = document.createElement('label'), box = document.createElement('input'), text = document.createElement('span'), small = document.createElement('small');
      box.type = 'checkbox'; box.checked = true; box.addEventListener('change', count);
      text.append(cut > 0 ? line.slice(cut + 3) : line, document.createElement('br')); small.textContent = cut > 0 ? line.slice(0, cut) : 'Artiste non précisé'; text.append(small);
      label.append(box, text); li.append(label); list.append(li);
    });
    count();
  }
  $('#import-text').addEventListener('input', parse);

  const CATALOG = [
    ...TRACKS.map(t => ['Titres', t.title, t.artist]), ['Titres', 'Minuit au club', 'Écorce'],
    ['Vidéos', 'Nuit liquide (clip)', 'Écorce'], ['Vidéos', 'Dernier métro (live)', 'Quai Nord'],
    ...TRACKS.map(t => ['Artistes', t.artist, 'Artiste']),
    ['Albums', 'Pleine nuit', 'Quai Nord'], ['Albums', 'Chair orange', 'Les Pépins'],
    ['Playlists', 'Route de nuit', 'Playlist'], ['Playlists', 'Club du dimanche', 'Playlist']
  ];
  let filter = 'Tout';
  const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  function search() {
    const q = plain($('#q').value.trim()), list = $('#results'); list.textContent = '';
    const found = CATALOG.filter(([k, a, b]) => (filter === 'Tout' || k === filter) && plain(a + ' ' + b).includes(q)).slice(0, 5);
    found.forEach(([kind, a, b]) => {
      const li = document.createElement('li'), name = document.createElement('span'), small = document.createElement('small');
      name.textContent = a; small.textContent = kind === 'Artistes' || kind === 'Playlists' ? b : `${kind.slice(0, -1)} · ${b}`; li.append(name, small); list.append(li);
    });
    if (!found.length) { const li = document.createElement('li'); li.textContent = 'Rien dans ce petit catalogue. Essaie « nuit ».'; list.append(li); }
  }
  ['Tout', 'Titres', 'Vidéos', 'Artistes', 'Albums', 'Playlists'].forEach(name => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', name === filter);
    b.addEventListener('click', () => { filter = name; $$('#filters button').forEach(x => x.setAttribute('aria-pressed', x === b)); search(); });
    $('#filters').append(b);
  });
  $('#q').addEventListener('input', search);

  /* ---------- Blind test ---------- */

  let answer = null;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const quizView = surface($('#quiz-art'), (g, w) => {
    if (answer) M.stage(g, w, answer, { track: 1, t: 3, spin: .4, playing: true, progress: .4, kick: 0, boosted: false, emblem: true });
  }, { live: false });
  function ask() {
    const pool = shuffle(THEMES.filter(t => t !== answer && t !== theme)); answer = pool[0];
    const box = $('#answers'); box.textContent = ''; $('#quiz-result').textContent = '';
    shuffle(pool.slice(0, 4)).forEach(t => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t.name; b.dataset.id = t.id;
      b.addEventListener('click', () => {
        if (box.dataset.done) return; box.dataset.done = '1';
        const good = t === answer; b.classList.add(good ? 'good' : 'bad');
        $(`[data-id=${answer.id}]`, box).classList.add('good');
        $('#quiz-result').textContent = good ? `Bien vu, c'est ${answer.name}.` : `Raté, c'était ${answer.name}.`;
      });
      box.append(b);
    });
    delete box.dataset.done;
    quizView.paint();
    if (answer.signature || answer.id === 'hardtekk') document.fonts.load('900 extra-condensed 20px "Archivo"').then(quizView.paint).catch(() => {});
  }
  $('#quiz-next').addEventListener('click', ask);

  /* ---------- Récap de la visite ---------- */

  function recap() {
    const n = spent.size; $('#recap-count').textContent = n; $('#recap-label').textContent = `thème${n > 1 ? 's essayés' : ' essayé'} sur ${THEMES.length}`;
    const top = [...spent].sort((a, b) => b[1] - a[1]).slice(0, 5), most = Math.max(1, top[0][1]), list = $('#recap-bars'); list.textContent = '';
    top.forEach(([id, s]) => {
      const li = document.createElement('li'), name = document.createElement('span'), b = document.createElement('i'), time = document.createElement('span');
      name.textContent = M.byId(id).name; b.style.transform = `scaleX(${Math.max(.02, s / most)})`; time.textContent = clockText(s); li.append(name, b, time); list.append(li);
    });
  }
  setInterval(() => { if (!document.hidden) { spent.set(theme.id, (spent.get(theme.id) || 0) + 1); recap(); } }, 1000);

  /* ---------- Installation ---------- */

  const tabs = $$('[role=tab]');
  function platform(id, focus) {
    tabs.forEach(t => {
      const on = t.id === 'tab-' + id; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on; if (on && focus) t.focus();
    });
  }
  tabs.forEach(t => {
    t.addEventListener('click', () => platform(t.id.slice(4)));
    t.addEventListener('keydown', e => { if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); platform(e.key === 'Home' ? 'iphone' : e.key === 'End' ? 'android' : t.id === 'tab-iphone' ? 'android' : 'iphone', true); } });
  });
  const isAndroid = /android/i.test(navigator.userAgent);
  platform(isAndroid ? 'android' : 'iphone');
  $$('[data-platform]').forEach(a => {
    a.classList.toggle('primary', a.dataset.platform === (isAndroid ? 'android' : 'iphone'));
    a.addEventListener('click', () => platform(a.dataset.platform));
  });

  $('#copy').addEventListener('click', async () => {
    const status = $('#copy-status');
    try { await navigator.clipboard.writeText($('#source-url').textContent); status.textContent = 'Adresse copiée. Colle-la dans Sources, puis +.'; }
    catch (e) { getSelection().selectAllChildren($('#source-url')); status.textContent = 'Copie bloquée par le navigateur : l\'adresse est sélectionnée, copie-la à la main.'; }
  });

  /* Les tags v* (iPhone) et android-v* (Android) sont lus séparément : « latest » peut être l'un ou l'autre.
     Les liens écrits dans index.html servent de secours. */
  async function releases() {
    const wanted = { ios: [/^v(\d[\w.]*)$/, 'Melo.ipa'], android: [/^android-v(\d[\w.]*)$/, 'Melo.apk'] };
    let found = null;
    try { found = JSON.parse(sessionStorage.getItem('melo-releases')); } catch (e) { /* rien en cache */ }
    if (!found) {
      const r = await fetch('https://api.github.com/repos/toussaintrgn/Melo/releases?per_page=100', { headers: { Accept: 'application/vnd.github+json' } });
      if (!r.ok) return;
      const list = await r.json(); found = {};
      for (const key in wanted) {
 const [tag, file] = wanted[key];
 const ok = list.filter(x => !x.draft && tag.test(x.tag_name) && x.assets.some(a => a.name === file));
        const pick = ok.find(x => !x.prerelease) || ok[0];
        if (pick) found[key] = { version: pick.tag_name.match(tag)[1], url: pick.assets.find(a => a.name === file).browser_download_url };
      }
      try { sessionStorage.setItem('melo-releases', JSON.stringify(found)); } catch (e) { /* stockage bloqué */ }
    }
    for (const key in found) {
      $$(`[data-version=${key}]`).forEach(e => e.textContent = found[key].version);
      $$(`[data-download=${key}]`).forEach(e => e.href = found[key].url);
    }
  }
  releases().catch(() => {});

  /* ---------- Démarrage ---------- */

  SCREENSHOTS.forEach(s => {
    const f = document.createElement('figure'), i = new Image(); i.loading = 'lazy'; i.alt = s.alt; i.src = 'assets/screenshots/' + s.file; f.append(i); $('#shots').append(f);
  });
  $('#captures').hidden = !SCREENSHOTS.length;

  if (!calm.matches) {
    const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .08 });
    $$('.section-head, .melon, .theme-lists, .editor > *, .lyrics, .aside-stack article, .desk, .import, .find-grid > *, .play-grid > *, .steps-panel, .compare-grid > *').forEach(e => { e.classList.add('reveal'); seen.observe(e); });
  }
  calm.addEventListener('change', () => { if (calm.matches) setPlaying(false); });

  loadFonts(theme); commit(theme); showTrack(); setPlaying(playing); edit(); lyricTick(); parse(); search(); ask(); recap();
  requestAnimationFrame(frame);
})();
