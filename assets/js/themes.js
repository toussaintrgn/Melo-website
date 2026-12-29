/* Les 18 thèmes, repris de AppSkin.swift et SignatureThemes.swift (mode d'origine de chaque thème).
   Chargé dans <head> pour appliquer le thème avant le premier affichage. */
(function () {
  const F = {
    sans: '"Inter", system-ui, sans-serif',
    wide: '"Archivo", "Arial Narrow", system-ui, sans-serif',
    serif: '"Roboto Serif", Georgia, serif',
    serifWide: '"Roboto Serif Width", Georgia, serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
    round: '"Nunito", ui-rounded, system-ui, sans-serif'
  };

  // c : fond, surface, relief, opaque, texte secondaire, accent, remplissage, texte sur remplissage, seconde couleur, contour
  const t = (id, name, tag, light, c, type, shape, scrub, extra) => ({
    id, name, tag, light,
    bg: c[0], surface: c[1], elevated: c[2], solid: c[3], text2: c[4],
    accent: c[5], fill: c[6], onFill: c[7], second: c[8], outline: c[9],
    font: type[0], hfont: type[1], weight: type[2], stretch: type[3] || 100, caps: !!type[4], scale: type[5] || 1, tstretch: type[6] || 100,
    panel: shape[0], tile: shape[1], control: shape[2], play: shape[3], art: shape[4], line: shape[5], cut: !!shape[6],
    scrub, signature: false, ...extra
  });

  const THEMES = [
    t('vinyl', 'Vinyle', 'Platine et bois chaud', false,
      ['#1A120D', '#281C14', '#3A2A1F', '#33251B', '#C2AC96', '#E9A23B', '#E9A23B', '#2A1703', '#E07B57', 'rgba(199,155,107,.35)'],
      [F.serif, F.serif, 700, 100, false, .92], [12, 8, 10, 999, .05, 1], 'groove'),
    t('poster', 'Affiche', 'Encre et papier', true,
      ['#F4F1E8', '#FFFFFF', '#FFD93B', '#FFFFFF', '#4A4A4A', '#C41D0C', '#FF5A40', '#000000', '#1F44D6', '#111111'],
      [F.wide, F.wide, 900, 75, true, 1.12, 88], [0, 0, 0, 0, 0, 2.5], 'ink', { hard: true }),
    t('arcade', 'Arcade', 'Néons et pixels', false,
      ['#08061A', '#130F30', '#221A4E', '#1A1440', '#B0A8E0', '#FF5CC8', '#FF5CC8', '#1F0018', '#35F0E0', 'rgba(53,240,224,.55)'],
      [F.mono, F.mono, 700, 100, false, .8], [14, 9, 9, 14, .1, 1.5, true], 'meter'),
    t('aurora', 'Aurore', 'Verre et lumière', false,
      ['#0A1224', 'rgba(255,255,255,.08)', 'rgba(255,255,255,.13)', '#1B2740', '#AFC0D6', '#8FF0D0', '#8FF0D0', '#04241C', '#B7A4FF', 'rgba(255,255,255,.16)'],
      [F.sans, F.sans, 300, 100, false, 1], [28, 18, 999, 999, .18, 1], 'wave'),
    t('hardtekk', 'Hardtekk', 'Marbre noir et lettres géantes', false,
      ['#0A0A0A', '#161616', '#292929', '#1B1B1B', '#ADADAD', '#FF4545', '#D91C26', '#FFFFFF', '#C9C9C9', 'rgba(255,255,255,.2)'],
      [F.wide, F.wide, 900, 62, true, 1.36, 80], [0, 0, 0, 0, 0, 1], 'halftone'),
    t('whitegirl', 'White Girl Music', 'CD, strass et gloss des années 2000', true,
      ['#FFE3F1', '#FFFFFF', '#FFC4E2', '#FFF7FB', '#8A2C5E', '#B80064', '#FF3DA5', '#300019', '#7A4FB5', 'rgba(255,61,165,.5)'],
      [F.round, F.round, 800, 100, false, .98], [24, 18, 999, 999, .14, 1.5], 'gloss'),
    t('disco', 'Disco', 'Boule à facettes et or', false,
      ['#170A24', '#25123A', '#381D55', '#2F184A', '#C9B3DC', '#FFD166', '#FFD166', '#2B1700', '#FF7AE0', 'rgba(255,209,102,.4)'],
      [F.serif, F.serif, 800, 100, false, .92], [18, 14, 999, 999, .1, 1], 'lights'),
    t('lofi', 'Lo-fi', 'Cassette et soir de pluie', false,
      ['#1A211E', '#242D29', '#33403A', '#2C3732', '#AEBDB2', '#A9D6B4', '#A9D6B4', '#10281A', '#F0A88C', 'rgba(169,214,180,.35)'],
      [F.mono, F.mono, 600, 100, false, .8], [10, 8, 8, 14, .06, 1.5], 'tape'),

    t('acid', 'Acid', 'Smiley fluo et ondes liquides', false,
      ['#0B0D02', '#181C06', '#2B330A', '#1E2307', '#C5CF93', '#E4FF1A', '#E4FF1A', '#101400', '#FF4FB8', 'rgba(228,255,26,.35)'],
      [F.round, F.round, 900, 100, true, .92], [26, 20, 40, 40, .12, 2], 'wave', { signature: true, cover: .58, word: 'ACID' }),
    t('drift', 'Drift', 'Phonk, feux arrière et nuit violette', false,
      ['#07060D', '#14111F', '#261F3B', '#191527', '#B7AED0', '#B98CFF', '#8F45FF', '#FFFFFF', '#FF2E4D', 'rgba(154,107,255,.35)'],
      [F.wide, F.wide, 900, 125, true, .74, 82], [16, 10, 10, 18, .08, 1, true], 'meter', { signature: true, cover: .6, word: 'DRIFT' }),
    t('warehouse', 'Entrepôt', 'Lasers et bandes de chantier', false,
      ['#0E0F10', '#1A1C1E', '#2D3033', '#202224', '#B5BABF', '#FFC400', '#FFC400', '#141000', '#39FF88', 'rgba(255,196,0,.35)'],
      [F.mono, F.mono, 800, 100, true, .74], [2, 2, 2, 2, 0, 1.5], 'ink', { signature: true, cover: .6, word: 'RAVE' }),
    t('vapor', 'Vaporwave', 'Soleil rétro et grille infinie', false,
      ['#1A0B3B', '#2A1557', '#432279', '#321962', '#D3BDF2', '#FF8AD8', '#FF71CE', '#2B0020', '#2DE2FF', 'rgba(45,226,255,.35)'],
      [F.serif, F.serifWide, 700, 125, false, .78], [6, 6, 6, 40, .02, 1.5], 'lights', { signature: true, cover: .5, word: 'VAPOR' }),
    t('metal', 'Métal', 'Chrome, pointes et braises', false,
      ['#080808', '#151414', '#2A2626', '#1B1919', '#B4ACA8', '#FF6A3D', '#D43A12', '#FFFFFF', '#C8CDD2', 'rgba(154,159,165,.35)'],
      [F.serif, F.serifWide, 900, 50, true, 1.12], [12, 8, 8, 22, 0, 1.5, true], 'halftone', { signature: true, cover: .54, word: 'METAL' }),
    t('glitch', 'Glitch', 'Signal cassé jaune et cyan', false,
      ['#050507', '#121218', '#242430', '#17171F', '#AEB0C0', '#FCEE0A', '#FCEE0A', '#111100', '#00F0FF', 'rgba(0,240,255,.35)'],
      [F.mono, F.mono, 800, 100, true, .74], [20, 12, 10, 20, .08, 1, true], 'meter', { signature: true, cover: .62, word: 'GLITCH' }),
    t('manga', 'Manga', 'Encre noire et lignes de vitesse', true,
      ['#FFFFFF', '#F6F6F6', '#E4E4E4', '#F1F1F1', '#444444', '#C4001A', '#E60023', '#FFFFFF', '#111111', '#111111'],
      [F.wide, F.wide, 900, 62, true, 1.36, 82], [0, 0, 0, 40, 0, 3], 'ink', { signature: true, cover: .58, word: 'MANGA', hard: true }),
    t('jazz', 'Jazz 60', 'Pochette bleue des années 60', false,
      ['#061A33', '#0C2748', '#163B66', '#0F2D51', '#A9C2DC', '#FF9F45', '#FF7A1A', '#1E0C00', '#F3E9D2', 'rgba(243,233,210,.35)'],
      [F.wide, F.wide, 800, 75, false, 1.12], [0, 0, 0, 40, 0, 0], 'groove', { signature: true, cover: .6, word: 'JAZZ' }),
    t('cathedral', 'Cathédrale', 'Vitraux, or et arc gothique', false,
      ['#0D0714', '#1B1028', '#312046', '#221531', '#C4B2D6', '#E9C46A', '#E0B04A', '#221500', '#5FA8FF', 'rgba(224,176,74,.35)'],
      [F.serif, F.serifWide, 700, 75, false, 1.04], [20, 16, 20, 40, .1, 1], 'lights', { signature: true, cover: .6, word: 'REQUIEM' }),
    t('woodblock', 'Estampe', 'Vagues japonaises et soleil rouge', true,
      ['#F3E8D0', '#FBF4E2', '#E3D3B0', '#F4EAD0', '#59503F', '#A92A1B', '#C73A26', '#FFFFFF', '#1D3F72', 'rgba(29,43,68,.35)'],
      [F.serif, F.serif, 700, 100, false, .92], [3, 3, 3, 40, 0, 1], 'wave', { signature: true, cover: .52, word: 'EDO' })
  ];

  function applyVars(theme, el) {
    const px = v => v + 'px';
    const vars = {
      bg: theme.bg, surface: theme.surface, elevated: theme.elevated, solid: theme.solid,
      text: theme.light ? '#111111' : '#FFFFFF', text2: theme.text2, accent: theme.accent, fill: theme.fill,
      'on-fill': theme.onFill, second: theme.second, outline: theme.outline,
      font: theme.font, hfont: theme.hfont, hweight: theme.weight, hstretch: theme.stretch + '%', tstretch: theme.tstretch + '%',
      hcase: theme.caps ? 'uppercase' : 'none', hscale: theme.scale,
      'r-panel': px(theme.panel), 'r-tile': px(theme.tile), 'r-control': px(theme.control), 'r-play': px(theme.play),
      line: px(theme.line), hard: theme.hard ? '6px 6px 0 ' + theme.outline : 'none'
    };
    for (const key in vars) el.style.setProperty('--' + key, vars[key]);
    el.dataset.theme = theme.id;
    el.toggleAttribute('data-cut', theme.cut);
    el.style.colorScheme = theme.light ? 'light' : 'dark';
  }

  const byId = id => THEMES.find(x => x.id === id);
  let saved = null;
  try { saved = localStorage.getItem('melo-theme'); } catch (e) { /* stockage bloqué */ }
  const first = byId(new URLSearchParams(location.search).get('theme')) || byId(saved) || byId('aurora');

  document.documentElement.classList.add('js');
  applyVars(first, document.documentElement);
  window.Melo = { THEMES, byId, applyVars, first };
})();
