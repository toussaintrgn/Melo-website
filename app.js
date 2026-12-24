const THEMES = [
  ['vinyl', 'Vinyle', 'Platine et bois chaud', 'Vinyl'],
  ['poster', 'Affiche', 'Encre et papier', 'Poster'],
  ['arcade', 'Arcade', 'Néons et pixels', 'Arcade'],
  ['aurora', 'Aurore', 'Verre et lumière', 'Aurora'],
  ['hardtekk', 'Hardtekk', 'Marbre noir et lettres géantes', 'Hardtekk'],
  ['whitegirl', 'White Girl Music', 'CD, strass et gloss des années 2000', 'Whitegirl'],
  ['disco', 'Disco', 'Boule à facettes et or', 'Disco'],
  ['lofi', 'Lo-fi', 'Cassette et soir de pluie', 'Lofi'],
];
const RAW = 'https://raw.githubusercontent.com/Polycraft1001/Melo/main/';
const root = document.documentElement;
const $ = (id) => document.getElementById(id);

// Choix du thème
for (const [id, name, , asset] of THEMES) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'theme', value: id });
  const img = document.createElement('img');
  Object.assign(img, {
    alt: '', width: 60, height: 60,
    src: `${RAW}Melo/Resources/Assets.xcassets/IconPreview${asset}.imageset/IconPreview${asset}.png`,
  });
  label.append(input, img, name);
  $('choices').append(label);
}

function setTheme(id) {
  const theme = THEMES.find((t) => t[0] === id) || THEMES[0];
  root.dataset.theme = theme[0];
  $('theme-name').textContent = theme[1];
  $('theme-line').textContent = theme[2];
  document.querySelector(`input[value="${theme[0]}"]`).checked = true;
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(root).getPropertyValue('--bg').trim();
  try { localStorage.setItem('melo-theme', theme[0]); } catch { /* stockage bloqué */ }
}

function step(delta) {
  const index = THEMES.findIndex((t) => t[0] === root.dataset.theme);
  setTheme(THEMES[(index + delta + THEMES.length) % THEMES.length][0]);
}

$('choices').addEventListener('change', (event) => setTheme(event.target.value));
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));
setTheme(root.dataset.theme);

// Animation du lecteur (visuelle, sans son)
let progress = 30;
let timer = null;

function setPlaying(on) {
  $('player').classList.toggle('playing', on);
  $('play').setAttribute('aria-label', on ? "Mettre l'animation en pause" : "Lancer l'animation");
  clearInterval(timer);
  if (on) {
    timer = setInterval(() => {
      progress = (progress + 0.25) % 100;
      $('bar').style.setProperty('--p', `${progress}%`);
    }, 250);
  }
}

$('play').addEventListener('click', () => setPlaying(!$('player').classList.contains('playing')));
setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);

// Copie de l'adresse de la source
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('source').textContent);
    $('copy-status').textContent = 'Adresse copiée. Colle-la dans SideStore.';
  } catch {
    getSelection().selectAllChildren($('source'));
    $('copy-status').textContent = "Copie bloquée par le navigateur : l'adresse est sélectionnée, copie-la à la main.";
  }
});

// Numéro de version lu dans la source ; la valeur du HTML reste en cas d'échec
fetch(`${RAW}source.json`)
  .then((response) => (response.ok ? response.json() : Promise.reject()))
  .then((source) => {
    const version = source.apps?.[0]?.versions?.[0]?.version;
    if (version) document.querySelector('[data-version]').textContent = version;
  })
  .catch(() => {});
