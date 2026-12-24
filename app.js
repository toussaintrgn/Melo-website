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
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const iconUrl = (asset) => `${RAW}Melo/Resources/Assets.xcassets/IconPreview${asset}.imageset/IconPreview${asset}.png`;

// Cartes du sélecteur : data-theme leur donne les couleurs de leur propre thème
for (const [id, name, line, asset] of THEMES) {
  const label = document.createElement('label');
  label.dataset.theme = id;
  const input = document.createElement('input');
  Object.assign(input, { type: 'radio', name: 'theme', value: id });
  const img = document.createElement('img');
  Object.assign(img, { alt: '', width: 60, height: 60, src: iconUrl(asset) });
  const text = document.createElement('span');
  const title = document.createElement('b');
  const small = document.createElement('small');
  title.textContent = name;
  small.textContent = line;
  text.append(title, small);
  label.append(input, img, text);
  $('choices').append(label);
}

let current = Math.max(0, THEMES.findIndex((t) => t[0] === root.dataset.theme));

function applyTheme() {
  const [id, name, line] = THEMES[current];
  const next = THEMES[(current + 1) % THEMES.length];
  root.dataset.theme = id;
  $('theme-name').textContent = name;
  $('theme-line').textContent = line;
  $('next-name').textContent = next[1];
  $('next-icon').src = iconUrl(next[3]);
  document.querySelector(`input[name="theme"][value="${id}"]`).checked = true;
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(root).getPropertyValue('--bg').trim();
  try { localStorage.setItem('melo-theme', id); } catch { /* stockage bloqué */ }
}

// Le nouveau thème s'ouvre en cercle depuis l'élément touché, si le navigateur le permet
function goTo(index, origin) {
  current = (index + THEMES.length) % THEMES.length;
  if (!document.startViewTransition || calm.matches) {
    applyTheme();
    return;
  }
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(applyTheme).ready
    .then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 600, easing: 'cubic-bezier(.3, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' },
    ))
    .catch(() => {});
}

$('choices').addEventListener('change', (event) => {
  goTo(THEMES.findIndex((t) => t[0] === event.target.value), event.target.parentElement);
});
$('prev').addEventListener('click', (event) => goTo(current - 1, event.currentTarget));
$('next').addEventListener('click', (event) => goTo(current + 1, event.currentTarget));
$('up-next').addEventListener('click', (event) => goTo(current + 1, event.currentTarget));
applyTheme();

// Paroles : toucher une ligne pour y aller
const lines = [...document.querySelectorAll('#lyrics button')];
let lineIndex = 0;
let ticks = 0;

function showLine(index) {
  lineIndex = index % lines.length;
  ticks = 0;
  lines.forEach((line, i) => line.setAttribute('aria-current', String(i === lineIndex)));
}
lines.forEach((line, i) => line.addEventListener('click', () => showLine(i)));

// Animation du lecteur (visuelle, sans son). La pause arrête aussi les paroles.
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
      ticks += 1;
      if (ticks >= 11) showLine(lineIndex + 1);
    }, 250);
  }
}

$('play').addEventListener('click', () => setPlaying(!$('player').classList.contains('playing')));
setPlaying(!calm.matches);

// Radio : le curseur change de genre
const GENRES = ['Jazz', 'Rock', 'Électro', 'Classique', 'Rap', 'Reggae', 'Pop'];
function tune() {
  const genre = GENRES[$('dial').value];
  $('genre').textContent = genre;
  $('dial').setAttribute('aria-valuetext', genre);
}
$('dial').addEventListener('input', tune);
tune();

// Mini blind test
$('answers').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const good = button.dataset.good !== undefined;
  button.classList.add(good ? 'good' : 'bad');
  $('quiz-status').textContent = good ? 'Bien vu, c\'est Lo-fi.' : 'Raté, essaie encore.';
});

// Couleur d'accent de la démo
$('swatches').addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  $('custom').style.setProperty('--mine', button.style.getPropertyValue('--c'));
  for (const other of $('swatches').children) other.setAttribute('aria-pressed', String(other === button));
});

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
