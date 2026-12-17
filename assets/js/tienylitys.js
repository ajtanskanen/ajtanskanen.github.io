/* Tien yli: a road-crossing game. A pensioner with a rollator tries to get across a busy road
   to the pharmacy and back home. The traffic is economic policy: index cuts, a higher retirement
   age, fiscal consolidation, the net expenditure path and friends. Each crossing is one year,
   and the traffic speeds up every year. */
(function () {
  'use strict';

  var root = document.getElementById('tienylitys');
  if (!root) return;

  // data-land: the phone landscape version. The world is turned a quarter turn so that the lanes run
  // up and down and the pensioner crosses from left (home) to right (pharmacy). The game logic keeps
  // working in lane coordinates; only drawing and input are turned.
  // The mode switches when the shared mobile layer (pelit-mobiili.js) enters or leaves landscape full screen.
  var LAND = false, COLS, ROWS = 13, T = 40, HUD = 44, MID, LW, W, H, BEST_KEY;
  function setMode(land) {
    LAND = land; COLS = LAND ? 8 : 15; MID = Math.floor(COLS / 2);
    LW = COLS * T; // length of a lane in pixels
    W = LAND ? ROWS * T : LW; H = LAND ? HUD + LW : ROWS * T + HUD; // canvas size
    TRACK = COLS + 2 * MARGIN;
    BEST_KEY = LAND ? 'tie-best-vaaka' : 'tie-best';
    try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }
  }
  var STEP = 1 / 120, MOVE_TIME = 0.14, CROSS_TIME = 35, START_YEAR = 2027;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var TOP = 0, ISLAND = 6, BOTTOM = 12;

  var canvas = root.querySelector('canvas.tie-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.tie-start'), soundBtn = root.querySelector('.tie-sound');
  var msgEl = root.querySelector('.tie-msg');
  var yearEl = root.querySelector('.tie-year'), crossEl = root.querySelector('.tie-crossings');
  var livesEl = root.querySelector('.tie-lives'), scoreEl = root.querySelector('.tie-score'), bestEl = root.querySelector('.tie-best');

  // ---------- the traffic ----------
  var KINDS = {
    saasto: { type: 'car', len: 1.6, col: '#ff6b6b', label: 'SÄÄSTÖLISTA', name: 'Säästölista', msg: 'Säästölista ajoi yli. Nimi löytyi listalta.' },
    taite: { type: 'car', len: 1.75, col: '#4dabf7', label: 'TAITETTU INDEKSI', name: 'Taitettu indeksi', msg: 'Taitettu indeksi taittoi rollaattorin.' },
    kela: { type: 'taxi', len: 1.75, col: '#ffd43b', label: 'LÄÄKEKORVAUS −', name: 'Lääkekorvausten leikkaus', msg: 'Lääkekorvausten leikkaus kolhaisi. Omavastuu nousi.' },
    raami: { type: 'van', len: 2.0, col: '#20c997', label: 'RAAMIRIIHI', name: 'Raamiriihi', msg: 'Raamiriihi kurvasi suoraan päälle. Kehykset pitivät, luut eivät.' },
    indeksi: { type: 'truck', len: 2.6, col: '#f03e3e', label: 'INDEKSILEIKKAUS', name: 'Indeksileikkaus', msg: 'Indeksileikkaus jyräsi. Eläke jäi hintojen jalkoihin.' },
    sopeutus: { type: 'roller', len: 2.7, col: '#fd7e14', label: 'SOPEUTUS', name: 'Finanssipoliittinen sopeutus', msg: 'Finanssipoliittinen sopeutus jyräsi. Litteä, mutta tasapainossa.' },
    vaje: { type: 'tanker', len: 3.2, col: '#868e96', label: 'KESTÄVYYSVAJE', name: 'Kestävyysvaje', msg: 'Kestävyysvaje rullasi yli. Se ei katoa itsestään.' },
    elakeika: { type: 'bus', len: 3.3, col: '#fab005', label: 'ELÄKEIÄN NOSTO', name: 'Eläkeiän nosto', msg: 'Eläkeiän nosto kaarsi päälle. Bussi vie takaisin töihin.' },
    netto: { type: 'lorry', len: 4.2, col: '#7950f2', label: 'NETTOMENOPOLKU', name: 'Nettomenopolku', msg: 'Nettomenopolku ei väistä. Se on sovittu Brysselissä.' }
  };
  // row, kinds, direction, speed in tiles per second, gap range in tiles
  var LANES = [
    { row: 11, kinds: ['saasto', 'taite'], dir: -1, speed: 1.3, gap: [3, 5] },
    { row: 10, kinds: ['indeksi'], dir: 1, speed: 1.0, gap: [4, 6] },
    { row: 9, kinds: ['taite', 'kela'], dir: -1, speed: 2.0, gap: [3.5, 6] },
    { row: 8, kinds: ['sopeutus'], dir: 1, speed: 0.6, gap: [3.5, 5] },
    { row: 7, kinds: ['elakeika'], dir: -1, speed: 1.5, gap: [4.5, 7] },
    { row: 5, kinds: ['raami', 'saasto'], dir: 1, speed: 1.8, gap: [3, 5] },
    { row: 4, kinds: ['netto'], dir: -1, speed: 1.1, gap: [5, 7] },
    { row: 3, kinds: ['kela', 'taite'], dir: 1, speed: 2.6, gap: [4, 7] },
    { row: 2, kinds: ['vaje', 'indeksi'], dir: -1, speed: 1.3, gap: [4, 6] },
    { row: 1, kinds: ['saasto', 'raami', 'taite'], dir: 1, speed: 2.2, gap: [3.5, 6] }
  ];
  var MARGIN = 5, TRACK;

  var state = 'idle', lanes, pl, lives, score, crossings, year, timeLeft, goingUp, bestRow, bonus, coffee, bonusT;
  var dieT = 0, overT = 0, frozen = false, killer = null, clock = 0, last = 0, acc = 0, running = false, newBest = false;
  var particles = [], floats = [], toast = null, best = 0, hornT = 0, lastTick = 99;
  // the full-window view may already be open when this deferred script runs (X share pages)
  setMode(root.hasAttribute('data-land') || root.classList.contains('peli-vaaka'));

  // ---------- sound: everything is synthesised with WebAudio ----------
  var AC = null, master = null, soundOn = true, traffic = null;
  try { soundOn = localStorage.getItem('tie-sound') !== '0'; } catch (e) { /* ignore */ }
  function audio() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (C) { try { AC = new C(); master = AC.createDynamicsCompressor(); master.connect(AC.destination); } catch (e) { AC = null; } }
    }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.setValueAtTime(vol || 0.05, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, cutoff, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff || 2000; g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(master); src.start(a.currentTime + (delay || 0));
  }
  // a soft rumble of traffic while the game runs
  function trafficOn() {
    if (!soundOn || traffic) return; var a = audio(); if (!a) return;
    var n = a.sampleRate * 2, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; src.loop = true; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.05, a.currentTime, 0.4);
    src.connect(f); f.connect(g); g.connect(master); src.start();
    traffic = { src: src, g: g };
  }
  function trafficOff() {
    if (!traffic) return; var t = traffic; traffic = null;
    try { t.g.gain.setTargetAtTime(0.0001, AC.currentTime, 0.1); t.src.stop(AC.currentTime + 0.5); } catch (e) { /* ignore */ }
  }
  var stepFlip = false;
  var HORNS = { car: [523, 659], taxi: [587, 740], van: [440, 554], truck: [233, 294], roller: [175, 208], tanker: [196, 247], bus: [262, 330], lorry: [147, 185] };
  var sfx = {
    step: function () { stepFlip = !stepFlip; tone(stepFlip ? 330 : 294, 0.05, 'triangle', 0.035); tone(2100, 0.05, 'sine', 0.008, 2600, 0.02); },
    horn: function (type) { var h = HORNS[type] || HORNS.car; tone(h[0], 0.32, 'square', 0.025); tone(h[1], 0.32, 'square', 0.02); },
    hit: function (type) {
      noise(0.4, 0.55, 1400); tone(150, 0.45, 'sawtooth', 0.06, 45);
      var h = HORNS[type] || HORNS.car; tone(h[0], 0.5, 'square', 0.03, null, 0.05); tone(h[1], 0.5, 'square', 0.025, null, 0.05);
      [523, 440, 349, 262].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.05, null, 0.6 + i * 0.14); });
    },
    cross: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.12, 'square', 0.03, null, i * 0.08); tone(f / 2, 0.12, 'triangle', 0.04, null, i * 0.08); }); tone(1568, 0.5, 'sine', 0.03, null, 0.42); },
    island: function () { tone(659, 0.08, 'triangle', 0.04); tone(880, 0.14, 'triangle', 0.04, null, 0.07); },
    coin: function () { tone(988, 0.06, 'square', 0.03); tone(1319, 0.18, 'triangle', 0.045, null, 0.05); },
    coffee: function () { noise(0.25, 0.12, 900); tone(500, 0.25, 'sine', 0.03, 900, 0.05); tone(784, 0.2, 'triangle', 0.04, null, 0.3); },
    spawn: function () { tone(1400, 0.08, 'sine', 0.02, 2000); },
    tick: function () { tone(1000, 0.05, 'square', 0.025); },
    timeout: function () { [880, 660, 440].forEach(function (f, i) { tone(f, 0.2, 'square', 0.035, null, i * 0.2); }); },
    respawn: function () { tone(523, 0.08, 'triangle', 0.05); tone(784, 0.12, 'triangle', 0.05, null, 0.08); },
    start: function () { [392, 523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.11, 'square', 0.035, null, i * 0.08); }); },
    pause: function () { tone(784, 0.08, 'triangle', 0.05); tone(523, 0.1, 'triangle', 0.05, null, 0.08); },
    over: function () { [[311, 0.3], [294, 0.3], [277, 0.3], [262, 0.9]].forEach(function (n, i) { tone(n[0], n[1], 'sawtooth', 0.045, i === 3 ? 200 : n[0] * 0.97, 0.3 + i * 0.32); }); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('tie-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (!on) trafficOff(); else if (state === 'play') trafficOn();
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  // ---------- helpers ----------
  function fmt(n) { return Math.round(n).toLocaleString('fi-FI'); }
  function say(t) { if (msgEl) msgEl.textContent = t; }
  function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function fitFont(txt, maxW, size, weight) {
    ctx.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    while (size > 6 && ctx.measureText(txt).width > maxW) { size -= 0.5; ctx.font = (weight || 800) + ' ' + size + 'px ' + FONT; }
    return size;
  }
  function rowY(r) { return HUD + r * T; }
  // lane coordinates to canvas coordinates, and the matching canvas transform for the world
  function toScreen(x, y) { return LAND ? [HUD + ROWS * T - y, HUD + x] : [x, y]; }
  function world(fn) { if (!LAND) { fn(); return; } ctx.save(); ctx.transform(0, 1, -1, 0, HUD + ROWS * T, HUD); fn(); ctx.restore(); }
  var FACE_ON_SCREEN = { up: 'right', down: 'left', left: 'up', right: 'down' };
  var DIR_FROM_SCREEN = { right: 'up', left: 'down', up: 'left', down: 'right' };
  function screenFace(f) { return LAND ? FACE_ON_SCREEN[f] : f; }
  function input(d) { tryMove(LAND ? DIR_FROM_SCREEN[d] : d); }
  function mult() { return Math.min(2.4, 1 + 0.12 * crossings); }

  function hud() {
    var idle = state === 'idle';
    if (yearEl) yearEl.textContent = idle ? '–' : String(year);
    if (crossEl) crossEl.textContent = idle ? '–' : String(crossings);
    if (livesEl) livesEl.textContent = idle ? '–' : (lives > 0 ? new Array(lives + 1).join('❤ ').trim() : '0');
    if (scoreEl) scoreEl.textContent = idle ? '–' : fmt(score);
    if (bestEl) bestEl.textContent = best ? fmt(best) : '–';
  }

  // ---------- game flow ----------
  function buildLanes() {
    lanes = LANES.map(function (L) {
      var cars = [], pos = rand(0, L.gap[0]);
      for (var guard = 0; guard < 20; guard++) {
        var k = KINDS[pick(L.kinds)];
        if (pos + k.len + L.gap[0] > TRACK) break;
        cars.push({ x: pos - MARGIN, k: k, honked: 0 });
        pos += k.len + rand(L.gap[0], L.gap[1]);
      }
      return { row: L.row, dir: L.dir, speed: L.speed, cars: cars };
    });
  }
  function placePlayer() {
    var r = goingUp ? BOTTOM : TOP;
    pl = { col: MID, row: r, fx: MID, fy: r, tx: MID, ty: r, t: 0, face: goingUp ? 'up' : 'down', queued: null, bob: 0 };
    bestRow = r; timeLeft = CROSS_TIME; lastTick = 99;
  }
  function newGame() {
    audio();
    lives = 3; score = 0; crossings = 0; year = START_YEAR; goingUp = true; newBest = false;
    particles = []; floats = []; toast = null; killer = null; bonus = null; coffee = null; bonusT = rand(5, 8); dieT = 0; overT = 0;
    buildLanes(); placePlayer();
    state = 'play'; hud(); sfx.start(); trafficOn();
    say('Vie eläkeläinen tien yli apteekkiin ja takaisin kotiin. Jokainen ylitys on yksi vuosi, ja liikenne kiihtyy joka vuosi.');
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }
  function showToast(t, col) { toast = { t: t, life: 3.2, col: col || '#212529' }; }
  function addFloat(txt, x, y, col) { var p = toScreen(x, y); floats.push({ t: txt, x: p[0], y: p[1], life: 1.2, col: col || '#fff' }); }
  function burst(x, y, cols, n, sp) {
    var p = toScreen(x, y); x = p[0]; y = p[1];
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = rand(40, sp || 220);
      particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: rand(0.5, 1.1), max: 1.1, col: pick(cols), r: rand(2, 4.5) });
    }
  }

  function tryMove(d) {
    if (state !== 'play') return;
    if (pl.t > 0) { pl.queued = d; return; }
    var dc = d === 'left' ? -1 : d === 'right' ? 1 : 0, dr = d === 'up' ? -1 : d === 'down' ? 1 : 0;
    var nc = pl.col + dc, nr = pl.row + dr;
    pl.face = d;
    if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return;
    pl.fx = pl.col; pl.fy = pl.row; pl.tx = nc; pl.ty = nr; pl.col = nc; pl.row = nr; pl.t = MOVE_TIME;
    sfx.step();
  }
  function arrived() {
    var r = pl.row;
    // progress points for each new row towards the goal
    if (goingUp ? r < bestRow : r > bestRow) { score += 10 * Math.abs(r - bestRow); bestRow = r; }
    if (r === ISLAND && !pl.onIsland) { pl.onIsland = true; sfx.island(); }
    if (bonus && bonus.col === pl.col && bonus.row === r) {
      score += 50; sfx.coin(); addFloat('+50', pl.col * T + T / 2, rowY(r), '#ffd43b');
      burst(pl.col * T + T / 2, rowY(r) + T / 2, ['#ffd43b', '#fab005', '#fff'], 14, 160);
      showToast('Indeksikorotus säilyi! +50 pistettä', '#e67700'); bonus = null;
    }
    if (coffee && coffee.col === pl.col && coffee.row === r) {
      timeLeft = Math.min(CROSS_TIME, timeLeft + 10); sfx.coffee(); addFloat('+10 s', pl.col * T + T / 2, rowY(r), '#fff');
      showToast('Kahvitauko keskikorokkeen penkillä. Aikaa +10 s.', '#5c3d2e'); coffee = null;
    }
    if ((goingUp && r === TOP) || (!goingUp && r === BOTTOM)) crossed();
    if (pl.queued) { var q = pl.queued; pl.queued = null; tryMove(q); }
  }
  function crossed() {
    var add = 100 + Math.round(timeLeft) * 5;
    score += add; crossings++; year++;
    addFloat('+' + add, pl.col * T + T / 2, rowY(pl.row), '#69db7c');
    burst(pl.col * T + T / 2, rowY(pl.row) + T / 2, ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#cc5de8'], 30, 260);
    sfx.cross();
    showToast(goingUp ? 'Apteekissa! Vuosi ' + year + ' alkaa. Nyt takaisin kotiin.' : 'Kotona! Vuosi ' + year + ' alkaa. Liikenne kiihtyy.', '#2b8a3e');
    goingUp = !goingUp; bestRow = pl.row; timeLeft = CROSS_TIME; lastTick = 99; pl.onIsland = false;
    hud();
  }
  function die(why, kind) {
    state = 'dying'; dieT = 0; var sp = toScreen(px(), py()); killer = { why: why, kind: kind, col: pl.col, x: sp[0], y: sp[1] };
    lives--; trafficOff();
    if (why === 'hit') {
      sfx.hit(kind.type); burst(px(), py(), ['#e64980', '#ced4da', '#ffd8a8', '#495057', '#fff'], 26, 260);
      showToast(kind.msg, kind.col === '#ffd43b' ? '#e67700' : shade(kind.col, -0.35));
      say(kind.name + ': ' + kind.msg);
    } else {
      sfx.timeout(); showToast('Kävelyvalo vaihtui punaiseksi kolme kertaa. Matka keskeytyi.', '#c92a2a');
      say('Aika loppui kesken ylityksen.');
    }
    hud();
  }
  function afterDeath() {
    if (lives <= 0) {
      state = 'over'; overT = 0; sfx.over();
      if (score > best) { best = score; newBest = true; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
      say('Matka päättyi. Ylityksiä ' + crossings + ', pisteitä ' + fmt(score) + '. Uusi peli: välilyönti tai Aloita.');
      hud(); return;
    }
    killer = null; placePlayer(); state = 'play'; sfx.respawn(); trafficOn(); hud();
  }
  function px() { var k = pl.t > 0 ? 1 - pl.t / MOVE_TIME : 1; return (pl.fx + (pl.tx - pl.fx) * k) * T + T / 2; }
  function pyRow() { var k = pl.t > 0 ? 1 - pl.t / MOVE_TIME : 1; return pl.fy + (pl.ty - pl.fy) * k; }
  function py() { return HUD + pyRow() * T + T / 2; }

  function update(dt) {
    clock += dt;
    if (toast) { toast.life -= dt; if (toast.life <= 0) toast = null; }
    particles = particles.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; return p.life > 0; });
    floats = floats.filter(function (f) { f.life -= dt; f.y -= 30 * dt; return f.life > 0; });
    if (state === 'over') { overT += dt; return; }
    if (state !== 'play' && state !== 'dying') return;
    var m = mult();
    if (!frozen) {
      lanes.forEach(function (L) {
        L.cars.forEach(function (c) {
          c.x += L.dir * L.speed * m * dt;
          if (L.dir > 0 && c.x > COLS + MARGIN) c.x -= TRACK;
          if (L.dir < 0 && c.x + c.k.len < -MARGIN) c.x += TRACK;
        });
      });
    }
    if (state === 'dying') { dieT += dt; if (dieT > 1.5) afterDeath(); return; }

    if (pl.t > 0) { pl.t -= dt; pl.bob += dt * 22; if (pl.t <= 0) { pl.t = 0; pl.fx = pl.tx; pl.fy = pl.ty; arrived(); if (state !== 'play') return; } }
    timeLeft -= dt;
    var sec = Math.ceil(timeLeft);
    if (sec <= 8 && sec !== lastTick && sec > 0) { lastTick = sec; sfx.tick(); }
    if (timeLeft <= 0) { die('time'); return; }

    // bonus items: a saved index increase on the road, a cup of coffee on the island
    bonusT -= dt;
    if (bonusT <= 0) {
      bonusT = rand(7, 11);
      if (!bonus && Math.random() < 0.7) { bonus = { col: Math.floor(Math.random() * COLS), row: pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]), life: 8 }; sfx.spawn(); }
      else if (!coffee) { coffee = { col: Math.floor(Math.random() * COLS), row: ISLAND, life: 9 }; sfx.spawn(); }
    }
    if (bonus) { bonus.life -= dt; if (bonus.life <= 0) bonus = null; }
    if (coffee) { coffee.life -= dt; if (coffee.life <= 0) coffee = null; }

    // collisions: the pensioner is a narrow target, the rollator included
    var r = Math.round(pyRow()), cx = px() / T, hw = 0.3;
    hornT -= dt;
    for (var i = 0; i < lanes.length; i++) {
      var L = lanes[i];
      for (var j = 0; j < L.cars.length; j++) {
        var c = L.cars[j];
        if (L.row === r && cx + hw > c.x + 0.08 && cx - hw < c.x + c.k.len - 0.08) { die('hit', c.k); return; }
        // honk when a vehicle is about to run the pensioner over
        if (Math.abs(L.row - r) <= 1 && hornT <= 0 && clock - c.honked > 4) {
          var front = L.dir > 0 ? c.x + c.k.len : c.x, dist = (cx - front) * L.dir;
          if (dist > 0 && dist < 1.6) { c.honked = clock; hornT = 1.6; sfx.horn(c.k.type); }
        }
      }
    }
  }

  // ---------- drawing ----------
  function drawGround() {
    // sidewalks
    [TOP, BOTTOM].forEach(function (r) {
      var y = rowY(r);
      ctx.fillStyle = '#e9e4dc'; ctx.fillRect(0, y, LW, T);
      ctx.strokeStyle = 'rgba(120,100,80,0.18)'; ctx.lineWidth = 1;
      for (var x = 0; x <= LW; x += 20) { ctx.beginPath(); ctx.moveTo(x + 0.5, y); ctx.lineTo(x + 0.5, y + T); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(0, y + T / 2 + 0.5); ctx.lineTo(LW, y + T / 2 + 0.5); ctx.stroke();
    });
    // shop fronts at the top, homes at the bottom
    var shops = LAND ? [{ x: 0.3, w: 4.2, t: 'APTEEKKI', c: '#2f9e44', icon: '✚' }, { x: 4.8, w: 2.9, t: 'KELA', c: '#1971c2' }]
      : [{ x: 0.4, w: 3.6, t: 'APTEEKKI', c: '#2f9e44', icon: '✚' }, { x: 4.6, w: 2.6, t: 'KELA', c: '#1971c2' }, { x: 7.8, w: 3.4, t: 'LÄHIKAUPPA', c: '#e8590c' }, { x: 11.8, w: 2.8, t: 'KIRJASTO', c: '#862e9c' }];
    shops.forEach(function (s) {
      var x = s.x * T, y = rowY(TOP) + 3;
      ctx.fillStyle = s.c; rr(x, y, s.w * T, 15, 4); ctx.fill();
      // striped awning
      for (var i = 0; i < s.w * 4; i++) { ctx.fillStyle = i % 2 ? '#fff' : s.c; ctx.fillRect(x + i * 10, y + 15, 10, 6); }
      ctx.fillStyle = '#fff'; fitFont((s.icon ? s.icon + ' ' : '') + s.t, s.w * T - 8, 10, 800);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((s.icon ? s.icon + ' ' : '') + s.t, x + s.w * T / 2, y + 8);
    });
    var homes = LAND ? [{ x: 0.3, w: 2.4, t: 'KOTI', c: '#c2255c' }, { x: 4.4, w: 3.3, t: 'PALVELUTALO', c: '#5f3dc4' }]
      : [{ x: 0.4, w: 2.6, t: 'KOTI', c: '#c2255c' }, { x: 3.3, w: 3.2, t: 'PALVELUTALO', c: '#5f3dc4' }, { x: 8.5, w: 3.2, t: 'KERROSTALO', c: '#0b7285' }, { x: 12, w: 2.6, t: 'SAUNA', c: '#e8590c' }];
    homes.forEach(function (s) {
      var x = s.x * T, y = rowY(BOTTOM) + T - 16;
      ctx.fillStyle = s.c; rr(x, y, s.w * T, 13, 4); ctx.fill();
      ctx.fillStyle = '#fff'; fitFont(s.t, s.w * T - 8, 10, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.t, x + s.w * T / 2, y + 7);
    });
    // asphalt
    [[1, 5], [7, 5]].forEach(function (b) {
      var y = rowY(b[0]), h = b[1] * T;
      var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#41464f'); g.addColorStop(1, '#363a42');
      ctx.fillStyle = g; ctx.fillRect(0, y, LW, h);
      // curbs
      ctx.fillStyle = '#adb5bd'; ctx.fillRect(0, y - 2, LW, 3); ctx.fillRect(0, y + h - 1, LW, 3);
      // lane markings
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([16, 14]);
      for (var i = 1; i < b[1]; i++) { var ly = y + i * T; ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(LW, ly); ctx.stroke(); }
      ctx.setLineDash([]);
    });
    // traffic island with grass, flowers and a bench
    var iy = rowY(ISLAND);
    var gg = ctx.createLinearGradient(0, iy, 0, iy + T); gg.addColorStop(0, '#8ce99a'); gg.addColorStop(1, '#51cf66');
    ctx.fillStyle = gg; ctx.fillRect(0, iy + 1, LW, T - 2);
    ctx.fillStyle = '#ffe066'; ctx.fillRect(0, iy, LW, 3); ctx.fillRect(0, iy + T - 3, LW, 3);
    for (var f = 0; f < Math.round(22 * COLS / 15); f++) {
      var fx = (f * 97 + 13) % LW, fy = iy + 9 + (f * 53 % 22);
      ctx.fillStyle = ['#ff6b6b', '#fff', '#ffd43b', '#cc5de8'][f % 4]; ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, 6.3); ctx.fill();
    }
    (LAND ? [1, 6] : [2, 12]).forEach(function (c) {
      var bx = c * T + 4, by = iy + 12;
      ctx.fillStyle = '#8d5524'; rr(bx, by, T - 8, 7, 2); ctx.fill(); rr(bx, by + 10, T - 8, 5, 2); ctx.fill();
      ctx.fillStyle = '#495057'; ctx.fillRect(bx + 3, by + 15, 3, 7); ctx.fillRect(bx + T - 17, by + 15, 3, 7);
    });
    // a pulsing arrow towards the current goal
    if (state === 'play' || state === 'dying') {
      var gy = goingUp ? rowY(TOP) : rowY(BOTTOM), a = 0.25 + 0.2 * Math.sin(clock * 5);
      ctx.fillStyle = 'rgba(255, 236, 153,' + a + ')'; ctx.fillRect(0, gy, LW, T);
    }
  }

  function wheels(x, y, w, h, n) {
    ctx.fillStyle = '#212529';
    var pos = n === 3 ? [0.15, 0.55, 0.82] : [0.18, 0.8];
    pos.forEach(function (p) { rr(x + w * p - 6, y - 3, 12, 5, 2); ctx.fill(); rr(x + w * p - 6, y + h - 2, 12, 5, 2); ctx.fill(); });
  }
  function label(txt, x, y, w, h) {
    var s = fitFont(txt, w - 6, 11, 900);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.strokeText(txt, x + w / 2, y + h / 2 + 0.5);
    ctx.fillStyle = '#fff'; ctx.fillText(txt, x + w / 2, y + h / 2 + 0.5);
    return s;
  }
  function glassRect(x, y, w, h) { ctx.fillStyle = '#a5d8ff'; rr(x, y, w, h, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + 2, y + 2, Math.max(1, w * 0.35), h - 4); }
  function drawVehicle(c, L) {
    var k = c.k, w = k.len * T, x = c.x * T, y = rowY(L.row) + 6, h = T - 12, d = L.dir;
    if (x > LW + 4 || x + w < -4) return;
    ctx.save();
    // draw everything facing right, mirror for leftward lanes
    if (d < 0) { ctx.translate(2 * x + w, 0); ctx.scale(-1, 1); }
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(x + 2, y + 4, w, h, 7); ctx.fill();
    var dark = shade(k.col, -0.3), lab = { x: x, w: w };
    if (k.type === 'car' || k.type === 'taxi' || k.type === 'van') {
      wheels(x, y, w, h, 2);
      ctx.fillStyle = k.col; rr(x, y, w, h, 9); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      glassRect(x + w - 18, y + 4, 9, h - 8);
      if (k.type !== 'van') glassRect(x + 4, y + 5, 6, h - 10);
      lab = { x: x + (k.type === 'van' ? 3 : 10), w: w - (k.type === 'van' ? 23 : 30) };
      if (k.type === 'taxi') { ctx.fillStyle = '#212529'; rr(x + w / 2 - 7, y - 4, 14, 6, 2); ctx.fill(); ctx.fillStyle = '#ffd43b'; ctx.fillRect(x + w / 2 - 5, y - 3, 10, 3); }
    } else if (k.type === 'truck' || k.type === 'lorry' || k.type === 'tanker') {
      var cab = k.type === 'lorry' ? 0.17 * w : 0.27 * w;
      wheels(x, y, w, h, 3);
      if (k.type === 'tanker') {
        ctx.fillStyle = '#ced4da'; rr(x, y + 1, w - cab - 4, h - 2, h / 2); ctx.fill();
        var tg = ctx.createLinearGradient(0, y, 0, y + h); tg.addColorStop(0, '#f8f9fa'); tg.addColorStop(0.5, k.col); tg.addColorStop(1, shade(k.col, -0.4));
        ctx.fillStyle = tg; rr(x, y + 1, w - cab - 4, h - 2, h / 2); ctx.fill();
      } else {
        ctx.fillStyle = k.col; rr(x, y, w - cab - 3, h, 4); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
        for (var s = x + 10; s < x + w - cab - 8; s += 10) { ctx.beginPath(); ctx.moveTo(s, y + 3); ctx.lineTo(s, y + h - 3); ctx.stroke(); }
      }
      ctx.fillStyle = dark; rr(x + w - cab, y + 1, cab, h - 2, 7); ctx.fill();
      glassRect(x + w - 11, y + 4, 7, h - 8);
      lab = { x: x + 2, w: w - cab - 7 };
    } else if (k.type === 'bus') {
      wheels(x, y, w, h, 3);
      ctx.fillStyle = k.col; rr(x, y, w, h, 7); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#74c0fc'; for (var b = x + 6; b < x + w - 16; b += 13) { rr(b, y + 2, 10, 5, 1.5); ctx.fill(); rr(b, y + h - 7, 10, 5, 1.5); ctx.fill(); }
      glassRect(x + w - 10, y + 3, 7, h - 6);
      lab = { x: x + 4, w: w - 16 };
    } else if (k.type === 'roller') {
      // a road roller: a big drum in front, a cab behind, a small roller at the back
      var drum = 0.3 * w;
      ctx.fillStyle = '#495057'; rr(x, y + 2, 10, h - 4, 3); ctx.fill();
      ctx.fillStyle = k.col; rr(x + 8, y + 1, w - drum - 12, h - 2, 6); ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = dark; rr(x + 10, y + 4, 14, h - 8, 3); ctx.fill();
      var dg = ctx.createLinearGradient(0, y - 5, 0, y + h + 5); dg.addColorStop(0, '#e9ecef'); dg.addColorStop(0.5, '#868e96'); dg.addColorStop(1, '#343a40');
      ctx.fillStyle = dg; rr(x + w - drum, y - 5, drum, h + 10, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
      var off = (clock * L.speed * mult() * 40) % 8;
      for (var dl = 0; dl < h + 10; dl += 8) { var yy = y - 5 + ((dl + off) % (h + 10)); ctx.beginPath(); ctx.moveTo(x + w - drum + 2, yy); ctx.lineTo(x + w - 2, yy); ctx.stroke(); }
      ctx.fillStyle = k.col; ctx.fillRect(x + w - drum - 4, y + h / 2 - 3, 6, 6);
      lab = { x: x + 24, w: w - drum - 28 };
    }
    // headlights
    ctx.fillStyle = '#fff3bf'; ctx.beginPath(); ctx.arc(x + w - 2, y + 4, 2.4, 0, 6.3); ctx.arc(x + w - 2, y + h - 4, 2.4, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#ff8787'; ctx.fillRect(x, y + 3, 2, 4); ctx.fillRect(x, y + h - 7, 2, 4);
    // mirror back so the text reads normally
    if (d < 0) {
      ctx.restore(); ctx.save();
      lab = { x: 2 * x + w - lab.x - lab.w, w: lab.w };
    }
    label(k.label, lab.x, y, lab.w, h);
    ctx.restore();
  }

  function drawPensioner(cx, cy, face, bob, flat) {
    ctx.save(); ctx.translate(cx, cy);
    if (flat) { ctx.scale(1.55, 0.6); ctx.translate(0, 10); }
    var step = Math.sin(bob) * 1.5;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 15, 13, 4, 0, 0, 6.3); ctx.fill();
    function rollator(ox, oy, side) {
      ctx.strokeStyle = '#c92a2a'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      if (side) {
        ctx.beginPath(); ctx.moveTo(ox, oy - 8); ctx.lineTo(ox + side * 8, oy + 12); ctx.moveTo(ox, oy - 8); ctx.lineTo(ox - side * 2, oy + 12); ctx.stroke();
        ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(ox + side * 8, oy + 13, 2.6, 0, 6.3); ctx.arc(ox - side * 2, oy + 13, 2.6, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#f08c00'; ctx.fillRect(ox - 1 + side * 2, oy - 1, 7 * side, 5);
      } else {
        ctx.strokeRect(ox - 9, oy - 5, 18, 10);
        ctx.fillStyle = '#f08c00'; ctx.fillRect(ox - 6, oy - 3, 12, 6);
        ctx.fillStyle = '#212529'; [[-9, -5], [9, -5], [-9, 5], [9, 5]].forEach(function (p) { ctx.beginPath(); ctx.arc(ox + p[0], oy + p[1], 2.4, 0, 6.3); ctx.fill(); });
      }
    }
    if (face === 'up') rollator(0, -9 + step * 0.3);
    // legs
    ctx.fillStyle = '#495057'; ctx.fillRect(-5, 6, 4, 8 + step); ctx.fillRect(1, 6, 4, 8 - step);
    ctx.fillStyle = '#212529'; ctx.fillRect(-6, 13 + step, 6, 3); ctx.fillRect(0, 13 - step, 6, 3);
    // body: a pink cardigan
    ctx.fillStyle = '#e64980'; rr(-9, -4, 18, 13, 6); ctx.fill();
    ctx.fillStyle = '#f783ac'; ctx.fillRect(-1, -3, 2, 11);
    // head
    ctx.fillStyle = '#ffd8a8'; ctx.beginPath(); ctx.arc(0, -10, 7.5, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#dee2e6';
    if (face === 'up') { ctx.beginPath(); ctx.arc(0, -10, 7.8, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(0, -16, 4, 0, 6.3); ctx.fill(); }
    else {
      ctx.beginPath(); ctx.arc(0, -12, 8, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, -19, 3.6, 0, 6.3); ctx.fill();
      var ex = face === 'left' ? -2 : face === 'right' ? 2 : 0;
      ctx.strokeStyle = '#343a40'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(-3 + ex, -9, 2.4, 0, 6.3); ctx.stroke(); ctx.beginPath(); ctx.arc(3 + ex, -9, 2.4, 0, 6.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-0.6 + ex, -9); ctx.lineTo(0.6 + ex, -9); ctx.stroke();
      if (flat) { ctx.beginPath(); ctx.moveTo(-4 + ex, -10.5); ctx.lineTo(-2 + ex, -7.5); ctx.moveTo(-2 + ex, -10.5); ctx.lineTo(-4 + ex, -7.5); ctx.stroke(); }
      else { ctx.fillStyle = '#343a40'; ctx.beginPath(); ctx.arc(-3 + ex, -9, 0.9, 0, 6.3); ctx.arc(3 + ex, -9, 0.9, 0, 6.3); ctx.fill(); }
      ctx.strokeStyle = '#c2255c'; ctx.beginPath(); ctx.arc(ex, -6, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,135,135,0.5)'; ctx.beginPath(); ctx.arc(-5 + ex, -6.5, 1.6, 0, 6.3); ctx.arc(5 + ex, -6.5, 1.6, 0, 6.3); ctx.fill();
    }
    if (face === 'down') rollator(0, 9 + step * 0.3);
    if (face === 'left') rollator(-11, 2, -1);
    if (face === 'right') rollator(11, 2, 1);
    ctx.restore();
  }

  function drawItems() {
    if (bonus && (bonus.life > 2 || Math.floor(clock * 8) % 2)) {
      var bp = toScreen(bonus.col * T + T / 2, rowY(bonus.row) + T / 2), bx = bp[0], by = bp[1] + Math.sin(clock * 4) * 2;
      ctx.fillStyle = '#fab005'; ctx.beginPath(); ctx.arc(bx, by, 12, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(bx, by, 9, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#e67700'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', bx, by + 1);
    }
    if (coffee && (coffee.life > 2 || Math.floor(clock * 8) % 2)) {
      var cp = toScreen(coffee.col * T + T / 2, rowY(coffee.row) + T / 2), cx = cp[0], cy = cp[1];
      ctx.fillStyle = '#fff'; rr(cx - 8, cy - 5, 14, 13, 3); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx + 7, cy + 1, 4, -1.4, 1.4); ctx.stroke();
      ctx.fillStyle = '#6f4e37'; ctx.fillRect(cx - 6, cy - 3, 10, 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
      for (var s = 0; s < 2; s++) { ctx.beginPath(); ctx.moveTo(cx - 3 + s * 5, cy - 8); ctx.quadraticCurveTo(cx - 6 + s * 5, cy - 12 - Math.sin(clock * 4 + s) * 2, cx - 3 + s * 5, cy - 16); ctx.stroke(); }
    }
  }

  function drawHud() {
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#f06595'); g.addColorStop(0.5, '#845ef7'); g.addColorStop(1, '#22b8cf');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HUD);
    ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
    ctx.textAlign = 'left'; ctx.font = '700 10px ' + FONT; ctx.globalAlpha = 0.85; ctx.fillText('VUOSI', 12, 12); ctx.globalAlpha = 1;
    ctx.font = '900 20px ' + FONT; ctx.fillText(state === 'idle' ? '2027' : String(year), 12, 30);
    var hearts = state === 'idle' ? 3 : Math.max(0, lives);
    ctx.font = '14px ' + FONT; for (var i = 0; i < 3; i++) { ctx.globalAlpha = i < hearts ? 1 : 0.25; ctx.fillText('❤', 74 + i * 17, 30); }
    ctx.globalAlpha = 1;
    // time bar
    var bx = 140, bw = 280, frac = state === 'idle' ? 1 : Math.max(0, timeLeft) / CROSS_TIME;
    ctx.font = '700 10px ' + FONT; ctx.globalAlpha = 0.85; ctx.fillText(goingUp === false && state !== 'idle' ? 'AIKAA KOTIIN' : 'AIKAA APTEEKKIIN', bx, 12); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; rr(bx, 22, bw, 14, 7); ctx.fill();
    var tg = ctx.createLinearGradient(bx, 0, bx + bw, 0); tg.addColorStop(0, '#ff6b6b'); tg.addColorStop(0.35, '#ffd43b'); tg.addColorStop(1, '#69db7c');
    ctx.fillStyle = frac < 0.25 && Math.floor(clock * 6) % 2 ? '#fff' : tg; rr(bx, 22, Math.max(14, bw * frac), 14, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(bx, 22, bw, 14, 7); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
    ctx.font = '700 10px ' + FONT; ctx.globalAlpha = 0.85; ctx.fillText('PISTEET', W - 12, 12); ctx.globalAlpha = 1;
    ctx.font = '900 20px ' + FONT; ctx.fillText(state === 'idle' ? '0' : fmt(score), W - 12, 30);
  }

  function drawEffects() {
    particles.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill(); });
    ctx.globalAlpha = 1;
    floats.forEach(function (f) {
      ctx.globalAlpha = Math.min(1, f.life * 1.5); ctx.font = '900 16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeText(f.t, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.t, f.x, f.y);
    });
    ctx.globalAlpha = 1;
  }
  function drawToast() {
    if (!toast) return;
    var a = Math.min(1, toast.life * 2), s = fitFont(toast.t, W - 60, 14, 800), tw = ctx.measureText(toast.t).width;
    var y = HUD + (H - HUD) / 2;
    ctx.globalAlpha = a; ctx.fillStyle = toast.col; rr(W / 2 - tw / 2 - 14, y - 14, tw + 28, 28, 14); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(toast.t, W / 2, y + 1);
    ctx.globalAlpha = 1; return s;
  }
  function banner(title, sub, col, sub2, hint) {
    ctx.fillStyle = 'rgba(20, 16, 40, 0.55)'; ctx.fillRect(0, HUD, W, H - HUD);
    var bw = Math.min(500, W - 24), bh = sub2 ? 190 : 160, bx = (W - bw) / 2, by = HUD + (H - HUD - bh) / 2;
    ctx.fillStyle = '#fff'; rr(bx, by, bw, bh, 22); ctx.fill();
    ctx.strokeStyle = col || '#845ef7'; ctx.lineWidth = 5; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = col || '#845ef7'; fitFont(title, bw - 40, 38, 900); ctx.fillText(title, W / 2, by + 44);
    ctx.fillStyle = '#343a40'; fitFont(sub, bw - 40, 16, 700); ctx.fillText(sub, W / 2, by + 88);
    if (sub2) { fitFont(sub2, bw - 40, 15, 600); ctx.fillText(sub2, W / 2, by + 114); }
    if (hint) { ctx.fillStyle = '#868e96'; ctx.font = '700 13px ' + FONT; ctx.fillText(hint, W / 2, by + bh - 26); }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    world(drawGround);
    if (lanes) drawItems();
    if (lanes) world(function () { lanes.forEach(function (L) { L.cars.forEach(function (c) { drawVehicle(c, L); }); }); });
    if (state === 'idle') {
      var ip = toScreen(MID * T + T / 2, rowY(BOTTOM) + T / 2);
      drawPensioner(ip[0], ip[1] - 4, 'down', 0);
      drawHud();
      banner('Tien yli', 'Vie eläkeläinen apteekkiin ja takaisin kotiin.', '#e64980', 'Varo indeksileikkausta, eläkeiän nostoa ja sopeutusta.', LAND || window.peliX ? 'Napauta ruutua aloittaaksesi' : 'Paina Aloita tai välilyöntiä');
      return;
    }
    if (state === 'dying' || (state === 'over' && killer)) {
      drawPensioner(killer.x, killer.y, 'down', 0, killer.why === 'hit');
      // dizzy stars circling above
      for (var si = 0; si < 3; si++) {
        var sa = clock * 5 + si * 2.1, sx = killer.x + Math.cos(sa) * 14, sy = killer.y - 16 + Math.sin(sa) * 4;
        ctx.fillStyle = '#ffd43b'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.strokeText('★', sx, sy); ctx.fillText('★', sx, sy);
      }
    } else if (state !== 'over') {
      var pp = toScreen(px(), py());
      drawPensioner(pp[0], pp[1] - 4 - Math.abs(Math.sin(pl.bob)) * (pl.t > 0 ? 2 : 0), screenFace(pl.face), pl.bob);
    }
    drawEffects(); drawHud(); drawToast();
    if (state === 'paused') banner('Tauko', 'Liikenne odottaa. Harvinaista.', '#845ef7', null, LAND ? 'Jatka napauttamalla ruutua' : 'Jatka painamalla P tai välilyöntiä');
    if (state === 'over' && overT > 0.6) {
      banner('Matka päättyi', 'Ylityksiä ' + crossings + ' – vuosi ' + year, '#e64980',
        'Pisteet ' + fmt(score) + (newBest ? ' – uusi ennätys!' : best ? ', ennätys ' + fmt(best) : ''), LAND || window.peliX ? 'Uusi peli: napauta ruutua' : 'Uusi peli: välilyönti tai Aloita');
    }
  }

  function loop(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    if (state === 'idle' || state === 'paused' || (state === 'over' && overT > 3 && !particles.length)) { running = false; return; }
    requestAnimationFrame(loop);
  }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

  function resize() {
    var wrap = root.querySelector('.tie-board-wrap'), avail;
    if (LAND) avail = Math.max(200, Math.min(wrap.clientWidth, wrap.clientHeight * W / H)); // fill the window
    else avail = Math.max(240, Math.min(wrap.clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  function togglePause() {
    if (state === 'play') { state = 'paused'; sfx.pause(); trafficOff(); draw(); say('Tauko. Jatka painamalla P tai välilyöntiä.'); }
    else if (state === 'paused') { state = 'play'; trafficOn(); say('Peli jatkuu.'); kick(); }
  }
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    var k = KEYMAP[e.key];
    if (k && state === 'play') { e.preventDefault(); if (!e.repeat || pl.t <= 0) input(k); return; }
    if (k && (state === 'dying' || state === 'paused')) { e.preventDefault(); return; }
    if (e.key === 'm' || e.key === 'M') { if (state !== 'idle' && state !== 'over') e.preventDefault(); setSound(!soundOn); return; }
    if ((e.key === 'p' || e.key === 'P') && (state === 'play' || state === 'paused')) { e.preventDefault(); togglePause(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      if (state === 'paused') { e.preventDefault(); togglePause(); }
      else if (state === 'play' || state === 'dying') e.preventDefault();
      else if ((state === 'idle' || state === 'over') && document.activeElement === canvas) { e.preventDefault(); newGame(); }
    }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'play') togglePause(); });
  root.querySelectorAll('[data-dir]').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); input(b.getAttribute('data-dir')); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  // touch: swipe in any direction, or tap above, below or beside the pensioner
  var touch0 = null;
  canvas.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; touch0 = { x: t.clientX, y: t.clientY }; }, { passive: true });
  canvas.addEventListener('touchend', function (e) {
    if (!touch0 || state !== 'play') { touch0 = null; return; }
    var t = e.changedTouches[0], dx = t.clientX - touch0.x, dy = t.clientY - touch0.y;
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
      var rect = canvas.getBoundingClientRect(), s = rect.width / W, sp = toScreen(px(), py());
      dx = (t.clientX - rect.left) / s - sp[0]; dy = (t.clientY - rect.top) / s - sp[1];
    }
    e.preventDefault();
    input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    touch0 = null;
  }, { passive: false });
  canvas.addEventListener('pointerdown', function () {
    if (state === 'idle' || (state === 'over' && overT > 0.6)) { canvas.focus({ preventScroll: true }); newGame(); }
    else if (state === 'paused') togglePause();
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.island(); });
  if (startBtn) startBtn.addEventListener('click', function () {
    audio();
    newGame();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // Test hook, only active with #tie-debug in the URL
  if (location.hash === '#tie-debug') {
    window.tieDebug = {
      info: function () {
        return { state: state, col: pl && pl.col, row: pl && pl.row, lives: lives, score: score, crossings: crossings, year: year,
          time: timeLeft && +timeLeft.toFixed(1), goingUp: goingUp, mult: lanes ? +mult().toFixed(2) : null, bonus: bonus, coffee: coffee };
      },
      start: function () { newGame(); running = false; },
      move: tryMove,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n; i++) update(STEP); draw(); return this.info(); },
      freeze: function (on) { frozen = on; },
      set: function (o) {
        if ('col' in o) { pl.col = pl.fx = pl.tx = o.col; } if ('row' in o) { pl.row = pl.fy = pl.ty = o.row; bestRow = o.row; }
        if ('face' in o) pl.face = o.face;
        ['lives', 'score', 'crossings', 'year', 'timeLeft', 'goingUp', 'state', 'bonus', 'coffee', 'toast'].forEach(function (k) {
          if (k in o) { var v = o[k]; if (k === 'lives') lives = v; else if (k === 'score') score = v; else if (k === 'crossings') crossings = v; else if (k === 'year') year = v;
            else if (k === 'timeLeft') timeLeft = v; else if (k === 'goingUp') goingUp = v; else if (k === 'state') state = v; else if (k === 'bonus') bonus = v; else if (k === 'coffee') coffee = v; else toast = v; }
        });
        hud();
      },
      lanes: function () { return lanes.map(function (L) { return { row: L.row, cars: L.cars.map(function (c) { return { x: +c.x.toFixed(2), len: c.k.len, kind: c.k.name }; }) }; }); },
      place: function (row, i, x) { var L = lanes.filter(function (l) { return l.row === row; })[0]; L.cars[i].x = x; },
      clearRow: function (row) { lanes.forEach(function (L) { if (L.row === row) L.cars.forEach(function (c) { c.x = -40; }); }); },
      draw: draw, canvas: canvas, sfx: sfx, sound: function () { return { on: soundOn, ctx: AC && AC.state, traffic: !!traffic }; }
    };
  }

  buildLanes(); timeLeft = CROSS_TIME;
  root.addEventListener('peli-vaaka', function (e) {
    var on = !!(e.detail && e.detail.on);
    if (on === LAND) return;
    if (state === 'play' || state === 'paused' || state === 'dying') trafficOff();
    setMode(on); state = 'idle'; particles = []; floats = []; toast = null; killer = null; bonus = null; coffee = null;
    buildLanes(); timeLeft = CROSS_TIME; goingUp = true; hud(); resize();
  });
  window.addEventListener('resize', resize);
  setSound(soundOn); resize(); hud();
})();
