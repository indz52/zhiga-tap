// === ШЕСТЁРКА В СУГРОБЕ ===
const ZONES = [
  { id: 'z1', left: 60, top: 38, w: 28, h: 34 },
  { id: 'z2', left: 48, top: 34, w: 12, h: 22 },
  { id: 'z3', left: 34, top: 35, w: 15, h: 15 },
  { id: 'z4', left: 3,  top: 35, w: 52, h: 32 }
];

const scene = document.getElementById('scene');
const bubbles = document.getElementById('bubbles');
const splashes = document.getElementById('splashes');
const smoke = document.getElementById('smoke');
const lights = document.getElementById('lights');
const tapCountEl = document.getElementById('tapCount');
const driftStatusEl = document.getElementById('driftStatus');
const carAttemptsEl = document.getElementById('carAttempts');

let taps = 0, attempts = 0, soundOn = true, busy = { 1: false, 2: false, 3: false, 4: false };
let busyIdx = { z1: false, z2: false, z3: false, z4: false };

// ---------- Web Audio ----------
let actx = null;
function ac() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freq, dur, type = 'square', vol = 0.15, slideTo = null, delay = 0) {
  if (!soundOn) return;
  const ctx = ac(), t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, delay = 0) {
  if (!soundOn) return;
  const ctx = ac(), t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(g).connect(ctx.destination); s.start(t);
}
const sfx = {
  whistle: () => { tone(1400, 0.9, 'sine', 0.12, 200); noise(0.3, 0.05); },                     // свист катапульты
  stealth: () => { noise(0.5, 0.12); tone(300, 0.4, 'sine', 0.08, 80); },                        // пффф
  boing:   () => { tone(150, 0.35, 'sine', 0.25, 700); tone(700, 0.3, 'sine', 0.15, 120, 0.25); }, // батут
  horn:    () => { tone(110, 0.9, 'sawtooth', 0.22, 85); tone(220, 0.9, 'sawtooth', 0.12, 170); noise(0.8, 0.1, 0.1); }, // рык карба
  back:    () => { tone(200, 0.2, 'sine', 0.1, 400); }
};

// ---------- Реплики ----------
const PHRASES = {
  1: ['НУ ЧЕ ПАЦАНЫ ПРИЕХАЛИ', 'ВСЕВООООООЛОД ТАЩИ ВТОРУЮ ШАРОВУЮ', 'ШАХИРИЗАДА НУ КАК ТАК'],
  2: ['ВЛАД ПОЧИНИ ШАХУ А НЕ МУЗОН СТАВЬ', 'ВСЕВОЛОООД ЗАВТРА НА ЭТОМ ЖЕ МЕСТЕ', 'ДА Я КАРКУША ЧТО ВТОРАЯ ОТЛЕТИТ'],
  3: ['Я ВЛАД Я ЕМ БУРГЕРЫ', 'ЗАТО С КАЙФОМ ПОДРИФТИЛИ', 'ГЛАВНОЕ ЧТОБЫ ВЛАДЕЛЕЦ ТРАССЫ БЫЛ НОРМАЛЬНЫЙ']
};
const CAR_STATUSES = ['Закопались 😵', 'Враскачку! 💪', 'Сцепление горит 🔥', 'Вызываем Ниву 🚙'];
const DRIFT_LEVELS = ['НЕ ПРОДАВЛЕН', 'ПОДТАЯЛ 😰', 'ТРЕЩИТ 💥', 'НА ПОЛОВИНУ', 'ПОБЕЖДЁН! 🏆'];

function bubble(text, xPct, yPct) {
  const b = document.createElement('div');
  b.className = 'bubble';
  b.textContent = text;
  b.style.left = Math.min(Math.max(xPct, 5), 60) + '%';
  b.style.top = Math.min(Math.max(yPct, 10), 75) + '%';
  bubbles.appendChild(b);
  setTimeout(() => b.remove(), 2500);
}

function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// Кратковременный FX-класс на зоне
function fx(zone, cls, dur = 800) {
  zone.classList.remove('fx-glow', 'fx-boing', 'fx-smoke', 'fx-shock');
  void zone.offsetWidth;
  zone.classList.add(cls);
  setTimeout(() => zone.classList.remove(cls), dur);
}

function particles(container, x, y, emojis, count) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = container === splashes ? 'splash' : 'puff';
    p.textContent = rnd(emojis);
    p.style.left = x + '%'; p.style.top = y + '%';
    p.style.setProperty('--dx', (Math.random() * 240 - 120) + 'px');
    p.style.setProperty('--dy', (-40 - Math.random() * 180) + 'px');
    p.style.animationDelay = (Math.random() * 0.15) + 's';
    container.appendChild(p);
    setTimeout(() => p.remove(), 1400);
  }
}

// ---------- Реакции ----------
const Z = id => ZONES.find(z => z.id === id);

// Зона 1: «катапульта» — вспышка, свист, звёзды и табличка
function hitZone1() {
  const zone = document.getElementById('z1'), z = Z('z1');
  sfx.whistle();
  fx(zone, 'fx-glow', 1200);
  fx(zone, 'fx-shock', 500);
  particles(splashes, z.left + z.w / 2, z.top + z.h / 3, ['💥', '⭐', '✨', '🔥'], 10);
  bubble(rnd(PHRASES[1]), 62, 30);
}

// Зона 2: стелс — дым, размытие и ниндзя
function hitZone2() {
  const zone = document.getElementById('z2'), z = Z('z2');
  sfx.stealth();
  fx(zone, 'fx-smoke', 800);
  particles(smoke, z.left + z.w / 2, z.top + z.h / 2, ['💨', '🥷', '🌫️'], 10);
  bubble(rnd(PHRASES[2]), 50, 28);
}

// Зона 3: батут — пружинит сама зона
function hitZone3() {
  const zone = document.getElementById('z3'), z = Z('z3');
  sfx.boing();
  fx(zone, 'fx-boing', 700);
  fx(zone, 'fx-glow', 1200);
  particles(splashes, z.left + z.w / 2, z.top + z.h, ['🌀', '⬆️', '✨'], 6);
  bubble(rnd(PHRASES[3]), 38, 26);
}

// Зона 4: машина
const CAR_PHRASES = ['Дави! Дави! 🐺', 'Бензина не жалко!', 'Трёт! Трёт! 😂', 'Щас поедем... щас...'];
function hitZone4() {
  if (busyIdx.z4) return; busyIdx.z4 = true;
  attempts++;
  carAttemptsEl.textContent = attempts;
  sfx.horn();
  scene.classList.add('car-shake');
  lights.classList.add('flash');
  const z = Z('z4');
  particles(splashes, z.left + 15, z.top + z.h - 2, ['🟤', '❄️', '💨', '🌀'], 14);
  setTimeout(() => { scene.classList.remove('car-shake'); lights.classList.remove('flash'); }, 1300);
  const st = CAR_STATUSES[(attempts - 1) % CAR_STATUSES.length];
  carAttemptsEl.title = st;
  bubble(st + ' — ' + rnd(CAR_PHRASES), 30, 20);
  driftStatusEl.textContent = DRIFT_LEVELS[Math.min(Math.floor(attempts / 3), 4)];
  driftStatusEl.classList.remove('status-flash');
  void driftStatusEl.offsetWidth;
  driftStatusEl.classList.add('status-flash');
  if (attempts % 3 === 0) noise(0.6, 0.15); // хруст снега
  setTimeout(() => { busyIdx.z4 = false; }, 900);
}

// ---------- Инициализация ----------
const handlers = { z1: hitZone1, z2: hitZone2, z3: hitZone3, z4: hitZone4 };
ZONES.forEach(z => {
  const el = document.getElementById(z.id);
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    taps++;
    tapCountEl.textContent = taps;
    handlers[z.id]();
  });
});

document.getElementById('soundBtn').addEventListener('click', function () {
  soundOn = !soundOn;
  this.textContent = soundOn ? '🔊 Звук: ВКЛ' : '🔇 Звук: ВЫКЛ';
  if (soundOn) sfx.back();
});
document.getElementById('hitboxBtn').addEventListener('click', () => {
  document.body.classList.toggle('show-hitboxes');
});

// Мобилки: запретить контекстное меню при долгом тапе и случайный двойной тап-зум
scene.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
