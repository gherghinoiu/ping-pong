import { matchState } from './score.mjs';

const $ = (id) => document.getElementById(id);
const KEY = 'ping-pong';
const DEFAULT_NAMES = ['Jucător 1', 'Jucător 2'];
// Rosul initial, apoi culori din logo: verde radar, albastru, bleu, bleumarin, lemnul paletei.
const PALETTE = [['Roșu', '#bd2630'], ['Verde', '#7ede66'], ['Albastru', '#1272c6'], ['Bleu', '#7ecaff'], ['Bleumarin', '#061e4e'], ['Lemn', '#d9964f']];
const state = { target: 11, firstServer: 0, names: ['', ''], points: [], sets: [], colors: [PALETTE[0][1], PALETTE[1][1]], sound: true, clock: true, timer: true, times: { points: {}, sets: {} } };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch { /* fara date salvate */ }

// Seturile se numara separat: schimbarea modului nu strica scorul meciului.
const setsMode = () => state.target === 'sets';
const history = () => (setsMode() ? state.sets : state.points);
const times = () => state.times[setsMode() ? 'sets' : 'points'];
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

// Durata meciului: m:ss, iar dupa o ora 1h05.
function duration() {
  const { start, end } = times();
  const s = start ? Math.max(0, Math.floor(((end ?? Date.now()) - start) / 1000)) : 0;
  const two = (n) => String(n).padStart(2, '0');
  return s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}h${two(Math.floor(s / 60) % 60)}`;
}

function render() {
  const { score, winner, server } = current();
  const sets = setsMode();
  // Cronometrul se opreste la victorie si continua daca punctul decisiv e anulat.
  const time = times();
  if (winner === null) delete time.end;
  else if (time.start) time.end ??= Date.now();
  $('timer').hidden = !state.timer;
  $('timer').disabled = !!time.start;
  $('timer').textContent = duration();
  $('timer').setAttribute('aria-label', time.start ? 'Durata meciului' : 'Pornește timerul');
  $('timerToggle').textContent = `Timer meci: ${state.timer ? 'pornit' : 'oprit'}`;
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
  $('sound').textContent = `Sunet: ${state.sound ? 'pornit' : 'oprit'}`;
  $('clockToggle').textContent = `Ora București: ${state.clock ? 'pornită' : 'oprită'}`;
  $('clock').hidden = !state.clock;
  $('undo').disabled = !history().length;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stocare indisponibila */ }

  if (winner !== null) {
    $('winTitle').textContent = `${nameOf(winner)} a câștigat!`;
    $('winScore').textContent = `${score[0]} – ${score[1]}`;
    $('winTime').textContent = `Durata meciului: ${duration()}`;
    $('winTime').hidden = !state.timer || !time.start;
    if (!$('win').open && !$('settings').open) $('win').showModal();
  } else if ($('win').open) $('win').close();
}

// Efectul de punct: unde de radar si scantei din locul atins, mingea zboara spre cifra, cifra sare.
function celebrate(i, event) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  navigator.vibrate?.(30);
  const half = $('half' + i);
  const digits = half.querySelector('.points');
  const box = half.getBoundingClientRect();
  const d = digits.getBoundingClientRect();
  const target = { x: d.left + d.width / 2 - box.left, y: d.top + d.height / 2 - box.top };
  // La tastatura nu exista loc atins, deci efectul porneste din cifra.
  const from = event.detail ? { x: event.clientX - box.left, y: event.clientY - box.top } : target;

  const layer = document.createElement('span');
  layer.className = 'fx';
  half.append(layer);
  const at = (p, scale = 1) => `translate(${p.x}px, ${p.y}px) scale(${scale})`;
  const add = (cls, frames, options) => {
    const el = document.createElement('i');
    el.className = cls;
    layer.append(el);
    return el.animate(frames, { fill: 'both', easing: 'ease-out', ...options }).finished;
  };

  const all = [add('flash', [{ opacity: 0.45 }, { opacity: 0 }], { duration: 450 })];
  for (const delay of [0, 130, 260]) {
    all.push(add('ring', [{ transform: at(from, 0.1), opacity: 0.9 }, { transform: at(from, 3.4), opacity: 0 }], { duration: 750, delay }));
  }
  for (let n = 0; n < 12; n++) {
    const angle = (n / 12) * 2 * Math.PI;
    const reach = 80 + Math.random() * 70;
    const to = { x: from.x + Math.cos(angle) * reach, y: from.y + Math.sin(angle) * reach };
    all.push(add('spark', [{ transform: at(from), opacity: 1 }, { transform: at(to, 0.2), opacity: 0 }], { duration: 600 }));
  }
  const top = { x: (from.x + target.x) / 2, y: Math.min(from.y, target.y) - 50 };
  all.push(add('ball', [
    { transform: at(from, 0.7), opacity: 1 },
    { transform: at(top, 1.5), opacity: 1, offset: 0.5 },
    { transform: at(target, 0.8), opacity: 1, offset: 0.9 },
    { transform: at(target, 2.2), opacity: 0 },
  ], { duration: 480, easing: 'linear' }));
  digits.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.22) rotate(-4deg)' }, { transform: 'scale(.94) rotate(2deg)' }, { transform: 'scale(1)' }],
    { duration: 480, delay: 120, easing: 'ease-out' },
  );
  Promise.allSettled(all).then(() => layer.remove());
}

// Sunet sintetizat, sincron cu mingea: paleta la atingere, apoi masa si un ping de radar la cifra.
let audio;
function playPoint(i) {
  if (!state.sound) return;
  audio ??= new AudioContext();
  // Browserul porneste sunetul doar dupa o atingere si il poate suspenda in fundal.
  if (audio.state !== 'running') audio.resume().catch(() => {});
  const tone = (delay, freq, volume, length) => {
    const t = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.setValueAtTime(freq * 1.5, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.012);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  };
  const pitch = i ? 1.12 : 1; // fiecare parte se recunoaste dupa ureche
  tone(0, 950 * pitch, 0.6, 0.07);
  tone(0.43, 1350 * pitch, 0.6, 0.06);
  tone(0.43, 1760 * pitch, 0.15, 0.5);
}

function addPoint(i, event) {
  if (current().winner === null) {
    history().push(i);
    times().start ??= Date.now();
    celebrate(i, event);
    playPoint(i);
  }
  render();
}
function undo() { history().pop(); render(); }
function newMatch() { history().length = 0; state.times[setsMode() ? 'sets' : 'points'] = {}; $('settings').close(); render(); }

$('half0').onclick = (e) => addPoint(0, e);
$('half1').onclick = (e) => addPoint(1, e);
$('undo').onclick = $('winUndo').onclick = undo;
$('reset').onclick = $('again').onclick = newMatch;

$('sound').onclick = () => { state.sound = !state.sound; render(); };

$('timerToggle').onclick = () => { state.timer = !state.timer; render(); };
$('timer').onclick = () => { times().start = Date.now(); render(); };
$('clockToggle').onclick = () => { state.clock = !state.clock; render(); };

// Ora Bucurestiului, indiferent de fusul orar al telefonului.
const bucharest = new Intl.DateTimeFormat('ro-RO', { timeZone: 'Europe/Bucharest', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const tick = () => { $('clock').textContent = bucharest.format(new Date()); $('timer').textContent = duration(); };
setInterval(tick, 250);
tick();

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

// Actualizare automata: iPhone tine aplicatia deschisa in fundal zile intregi, deci cautam versiunea
// noua la fiecare revenire in ea si reincarcam cand s-a instalat (scorul e deja salvat).
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  let updating = !!sw.controller; // la prima instalare nu e nimic de reincarcat
  sw.addEventListener('controllerchange', () => { if (updating) location.reload(); updating = true; });
  sw.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  });
}
render();
