import { matchState } from './score.mjs';

const $ = (id) => document.getElementById(id);
const KEY = 'ping-pong';
const DEFAULT_NAMES = ['Jucător 1', 'Jucător 2'];
// Rosul initial, apoi culori din logo: verde radar, albastru, bleu, bleumarin, lemnul paletei.
const PALETTE = [['Roșu', '#bd2630'], ['Verde', '#7ede66'], ['Albastru', '#1272c6'], ['Bleu', '#7ecaff'], ['Bleumarin', '#061e4e'], ['Lemn', '#d9964f']];
const state = { target: 11, firstServer: 0, names: ['', ''], points: [], sets: [], colors: [PALETTE[0][1], PALETTE[1][1]] };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch { /* fara date salvate */ }

// Seturile se numara separat: schimbarea modului nu strica scorul meciului.
const setsMode = () => state.target === 'sets';
const history = () => (setsMode() ? state.sets : state.points);
const current = () => matchState({ ...state, points: history() });

const nameOf = (i) => state.names[i].trim() || DEFAULT_NAMES[i];

// Cifre albe sau inchise, dupa cum se citesc mai bine pe culoarea aleasa.
function inkFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#12161d' : '#ffffff';
}

// O culoare folosita deja de celalalt jucator se schimba intre cei doi.
function setColor(i, color) {
  if (state.colors[1 - i] === color) state.colors[1 - i] = state.colors[i];
  state.colors[i] = color;
  render();
}

for (const i of [0, 1]) {
  const swatch = (label, input) => {
    const el = document.createElement('label');
    input.setAttribute('aria-label', label);
    el.append(input, document.createElement('span'));
    $('swatches' + i).append(el);
    return el;
  };
  for (const [label, color] of PALETTE) {
    const radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'color' + i, value: color });
    radio.onchange = () => setColor(i, color);
    swatch(label, radio).style.setProperty('--c', color);
  }
  const picker = Object.assign(document.createElement('input'), { type: 'color', id: 'custom' + i });
  picker.oninput = () => { state.colors[i] = picker.value; render(); };
  swatch('Altă culoare', picker).className = 'custom';
}

function render() {
  const { score, winner, server } = current();
  const sets = setsMode();
  $('board').classList.toggle('sets', sets);
  $('firstBox').hidden = sets;
  $('undo').setAttribute('aria-label', sets ? 'Anulează ultimul set' : 'Anulează ultimul punct');
  for (const i of [0, 1]) {
    const half = $('half' + i);
    const serving = winner === null && server === i;
    const color = state.colors[i];
    half.style.setProperty('--bg', color);
    half.style.setProperty('--fg', inkFor(color));
    for (const r of document.getElementsByName('color' + i)) r.checked = r.value === color;
    const custom = $('custom' + i);
    custom.value = color;
    custom.parentElement.classList.toggle('on', !PALETTE.some((p) => p[1] === color));
    custom.parentElement.style.setProperty('--c', color);
    half.classList.toggle('serving', serving);
    half.querySelector('.name').textContent = nameOf(i);
    half.querySelector('.points').textContent = score[i];
    const unit = score[i] === 1 ? 'set' : 'seturi';
    half.querySelector('.unit').textContent = unit;
    half.setAttribute('aria-label', `${nameOf(i)}: ${score[i]}${sets ? ' ' + unit : ''}${serving ? ', servește' : ''}. Adaugă un ${sets ? 'set' : 'punct'}`);
    $('first' + i).textContent = nameOf(i);
  }
  $('undo').disabled = !history().length;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stocare indisponibila */ }

  if (winner !== null) {
    $('winTitle').textContent = `${nameOf(winner)} a câștigat!`;
    $('winScore').textContent = `${score[0]} – ${score[1]}`;
    if (!$('win').open && !$('settings').open) $('win').showModal();
  } else if ($('win').open) $('win').close();
}

function addPoint(i) {
  if (current().winner === null) history().push(i);
  render();
}
function undo() { history().pop(); render(); }
function newMatch() { history().length = 0; $('settings').close(); render(); }

$('half0').onclick = () => addPoint(0);
$('half1').onclick = () => addPoint(1);
$('undo').onclick = $('winUndo').onclick = undo;
$('reset').onclick = $('again').onclick = newMatch;

$('menu').onclick = () => {
  document.querySelector(`[name=target][value="${state.target}"]`).checked = true;
  document.querySelector(`[name=first][value="${state.firstServer}"]`).checked = true;
  for (const i of [0, 1]) { $('name' + i).value = state.names[i]; $('name' + i).placeholder = DEFAULT_NAMES[i]; }
  $('settings').showModal();
};
$('settings').onclose = render;
document.querySelectorAll('[name=target]').forEach((r) => { r.onchange = () => { state.target = r.value === 'sets' ? 'sets' : +r.value; render(); }; });
document.querySelectorAll('[name=first]').forEach((r) => { r.onchange = () => { state.firstServer = +r.value; render(); }; });
for (const i of [0, 1]) $('name' + i).oninput = (e) => { state.names[i] = e.target.value; render(); };

// iPhone nu are Fullscreen API pentru pagini: acolo aratam indicatia de instalare.
const installed = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
if (!installed) {
  if (document.fullscreenEnabled) $('fullscreen').hidden = false;
  else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) $('iosHint').hidden = false;
}
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch { /* refuzat de browser */ }
  $('settings').close();
};
document.onfullscreenchange = () => { $('fullscreen').textContent = document.fullscreenElement ? 'Ieși din ecran complet' : 'Ecran complet'; };

// Ecranul ramane aprins in timpul meciului; unele browsere cer intai o atingere.
let lock;
async function keepAwake() {
  if (document.visibilityState !== 'visible' || (lock && !lock.released)) return;
  try { lock = await navigator.wakeLock.request('screen'); } catch { /* nesuportat sau refuzat */ }
}
document.addEventListener('visibilitychange', keepAwake);
document.addEventListener('click', keepAwake);
keepAwake();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
render();
