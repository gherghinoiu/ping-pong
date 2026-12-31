import { matchState } from './score.mjs';

const $ = (id) => document.getElementById(id);
const KEY = 'ping-pong';
const DEFAULT_NAMES = ['Jucător 1', 'Jucător 2'];
const state = { target: 11, firstServer: 0, names: ['', ''], points: [], sets: [] };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch { /* fara date salvate */ }

// Seturile se numara separat: schimbarea modului nu strica scorul meciului.
const setsMode = () => state.target === 'sets';
const history = () => (setsMode() ? state.sets : state.points);
const current = () => matchState({ ...state, points: history() });

const nameOf = (i) => state.names[i].trim() || DEFAULT_NAMES[i];

function render() {
  const { score, winner, server } = current();
  const sets = setsMode();
  $('board').classList.toggle('sets', sets);
  $('firstBox').hidden = sets;
  $('undo').setAttribute('aria-label', sets ? 'Anulează ultimul set' : 'Anulează ultimul punct');
  for (const i of [0, 1]) {
    const half = $('half' + i);
    const serving = winner === null && server === i;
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
