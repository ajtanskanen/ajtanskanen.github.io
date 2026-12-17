/* Eläkemato: a colourful snake game. How big can the pension worm grow without
   outgrowing public finances? The worm eats pension benefits and grows, while the
   carrying capacity of public finances grows more slowly. The score is the largest size
   reached; when the worm becomes longer than the capacity, the game ends. Reforms cut the tail, growth raises the capacity. */
(function () {
  'use strict';

  var root = document.getElementById('elakemato');
  if (!root) return;

  var COLS = 24, ROWS = 18, T = 24, HUD = 48;
  var W = COLS * T, H = ROWS * T + HUD;
  var STEP = 1 / 120;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var BEST_KEY = 'mato-best-len';
  var START_COST = 35.0, START_CAP = 20, GROWTH_EVERY = 15;

  var canvas = root.querySelector('canvas.mato-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.mato-start'), soundBtn = root.querySelector('.mato-sound');
  var msgEl = root.querySelector('.mato-msg');
  var costEl = root.querySelector('.mato-cost'), lenEl = root.querySelector('.mato-len');
  var capEl = root.querySelector('.mato-cap'), bestEl = root.querySelector('.mato-best'), maxEl = root.querySelector('.mato-max');

  var DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  var BENEFITS = [
    { key: 'KE', name: 'Kansaneläke', cost: 0.3, grow: 1, color: '#ff6b6b' },
    { key: 'TE', name: 'Takuueläke', cost: 0.2, grow: 1, color: '#ff922b' },
    { key: '%', name: 'Indeksikorotus', cost: 0.8, grow: 2, color: '#fcc419' },
    { key: 'LE', name: 'Leskeneläke', cost: 0.3, grow: 1, color: '#51cf66' },
    { key: 'HT', name: 'Eläkkeensaajan hoitotuki', cost: 0.3, grow: 1, color: '#339af0' },
    { key: 'AT', name: 'Eläkkeensaajan asumistuki', cost: 0.4, grow: 1, color: '#845ef7' },
    { key: 'TyEL', name: 'Työeläke', cost: 1.2, grow: 2, color: '#f06595' }
  ];
  var SPECIALS = [
    { key: '↗', name: 'Talouskasvu', kind: 'cap', amount: 4, color: '#12b886', weight: 45, msg: 'Kantokyky kasvoi neljällä palalla.' },
    { key: '✂', name: 'Eläkeuudistus', kind: 'cut', amount: 3, color: '#495057', weight: 35, msg: 'Häntä lyheni kolmella palalla. Mato muistaa tämän.' },
    { key: '👷', name: 'Työllisyysaste nousee', kind: 'cap', amount: 6, color: '#1c7ed6', weight: 20, msg: 'Uusia veronmaksajia: kantokyky +6.' }
  ];

  var state = 'idle', snake, prev, dir, queue, grow, items, special, specialT, capacity, cost, eaten;
  var tickT, interval, frac, growthT, clock = 0, last = 0, acc = 0, running = false;
  var particles = [], floats = [], toast = null, warnT = 0, reason = '', best = 0, dieT = 0, maxLen = 0, newBest = false;
  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }

  // ---------- sound: everything is synthesised with WebAudio ----------
  var AC = null, soundOn = true, warnBeepT = 0;
  try { soundOn = localStorage.getItem('mato-sound') !== '0'; } catch (e) { /* ignore */ }
  function audio() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { AC = new C(); } catch (e) { /* ignore */ } } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, a.currentTime); g.gain.setValueAtTime(vol || 0.04, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = a.createBufferSource(), g = a.createGain(); src.buffer = buf; g.gain.value = vol || 0.06;
    src.connect(g); g.connect(a.destination); src.start(a.currentTime + (delay || 0));
  }
  // a pentatonic scale, so every bite sounds happy and the pitch climbs with the worm
  var SCALE = [0, 2, 4, 7, 9];
  function note(step) { var oct = Math.floor(step / 5), k = SCALE[((step % 5) + 5) % 5]; return 392 * Math.pow(2, oct + k / 12); }
  var sfx = {
    start: function () { [0, 2, 4, 5, 7].forEach(function (st, i) { tone(note(st), 0.12, 'triangle', 0.06, null, i * 0.07); }); },
    eat: function (b) {
      var st = Math.min(14, Math.floor(snake.length / 3));
      tone(note(st), 0.07, 'square', 0.035, null, 0); tone(note(st + 2), 0.09, 'square', 0.035, null, 0.055);
      if (b.grow > 1) tone(note(st + 4), 0.14, 'triangle', 0.05, null, 0.11);
    },
    capUp: function () { [0, 2, 4, 5].forEach(function (st, i) { tone(note(st + 5), 0.16, 'triangle', 0.06, null, i * 0.08); }); tone(note(10) * 2, 0.4, 'sine', 0.03, null, 0.32); },
    cut: function () { noise(0.05, 0.08); noise(0.05, 0.08, 0.09); tone(660, 0.35, 'sawtooth', 0.035, 160, 0.05); },
    growth: function () { tone(1046, 0.25, 'sine', 0.03); tone(1568, 0.3, 'sine', 0.025, null, 0.08); },
    warn: function () { tone(880, 0.09, 'square', 0.03); tone(660, 0.12, 'square', 0.03, null, 0.11); },
    spawn: function () { tone(1200, 0.08, 'sine', 0.025, 1800); },
    pause: function () { tone(523, 0.08, 'triangle', 0.04); tone(392, 0.1, 'triangle', 0.04, null, 0.08); },
    over: function (why) {
      if (why === 'wall') noise(0.25, 0.12); else noise(0.12, 0.07);
      // a sad brass "wah wah wah wahhh"
      [[311, 0.28], [294, 0.28], [277, 0.28], [262, 0.8]].forEach(function (n, i) { tone(n[0], n[1], 'sawtooth', 0.04, i === 3 ? 220 : n[0] * 0.97, 0.25 + i * 0.3); });
    }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('mato-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  function fmt(n, d) { return n.toLocaleString('fi-FI', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function say(t) { if (msgEl) msgEl.textContent = t; }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function rndInt(n) { return Math.floor(Math.random() * n); }

  function hud() {
    if (costEl) costEl.textContent = state === 'idle' ? '–' : fmt(cost, 1) + ' mrd €';
    if (lenEl) lenEl.textContent = state === 'idle' ? '–' : String(snake.length);
    if (capEl) capEl.textContent = state === 'idle' ? '–' : String(capacity);
    if (maxEl) maxEl.textContent = state === 'idle' ? '–' : maxLen + ' palaa';
    if (bestEl) bestEl.textContent = best ? best + ' palaa' : '–';
  }

  // ---------- game flow ----------
  function newGame() {
    var y = Math.floor(ROWS / 2);
    snake = [{ x: 8, y: y }, { x: 7, y: y }, { x: 6, y: y }, { x: 5, y: y }];
    prev = snake.map(function (p) { return { x: p.x, y: p.y }; });
    dir = 'right'; queue = []; grow = 0; items = []; special = null; specialT = 6 + Math.random() * 4;
    capacity = START_CAP; cost = START_COST; eaten = 0; tickT = 0; frac = 0; growthT = 0; warnT = 0; dieT = 0;
    particles = []; floats = []; toast = null; reason = ''; maxLen = snake.length; newBest = false;
    while (items.length < 3) spawnItem();
    state = 'play'; hud(); sfx.start();
    say('Kuinka suureksi eläkemato voi kasvaa ilman, että se kasvaa julkisesta taloudesta ulos? Kasvata matoa syömällä etuuksia, mutta pidä se kantokyvyn rajoissa.');
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }

  function occupied(x, y) {
    var i;
    for (i = 0; i < snake.length; i++) if (snake[i].x === x && snake[i].y === y) return true;
    for (i = 0; i < items.length; i++) if (items[i].x === x && items[i].y === y) return true;
    if (special && special.x === x && special.y === y) return true;
    return false;
  }
  function freeCell() {
    for (var n = 0; n < 500; n++) {
      var x = rndInt(COLS), y = rndInt(ROWS), h = snake[0];
      if (!occupied(x, y) && Math.abs(x - h.x) + Math.abs(y - h.y) > 2) return { x: x, y: y };
    }
    return null;
  }
  function spawnItem() {
    var c = freeCell(); if (!c) return;
    // the cheap benefits are more common than the big ones
    var r = Math.random(), b = r < 0.22 ? BENEFITS[0] : r < 0.38 ? BENEFITS[1] : r < 0.52 ? BENEFITS[2] : r < 0.64 ? BENEFITS[3] : r < 0.76 ? BENEFITS[4] : r < 0.88 ? BENEFITS[5] : BENEFITS[6];
    items.push({ x: c.x, y: c.y, b: b, t: 0 });
  }
  function spawnSpecial() {
    var c = freeCell(); if (!c) return;
    var tot = 0, i; for (i = 0; i < SPECIALS.length; i++) tot += SPECIALS[i].weight;
    var r = Math.random() * tot, s = SPECIALS[0];
    for (i = 0; i < SPECIALS.length; i++) { r -= SPECIALS[i].weight; if (r <= 0) { s = SPECIALS[i]; break; } }
    special = { x: c.x, y: c.y, s: s, life: 8, t: 0 };
    if (state === 'play') sfx.spawn();
  }

  function showToast(title, sub, color) { toast = { title: title, sub: sub || '', color: color, t: 2.4 }; }
  function burst(cx, cy, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 160;
      particles.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.6 + Math.random() * 0.5, max: 1.1,
        color: Math.random() < 0.3 ? '#ffffff' : color, s: 2 + Math.random() * 3, rot: Math.random() * 6 });
    }
  }
  function cellCenter(c) { return { x: c.x * T + T / 2, y: HUD + c.y * T + T / 2 }; }

  function tick() {
    if (queue.length) { var nd = queue.shift(); if (nd !== OPP[dir]) dir = nd; }
    var v = DIRS[dir], h = snake[0], nx = h.x + v.x, ny = h.y + v.y;
    if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return gameOver('wall');
    var willGrow = grow > 0;
    for (var i = 0; i < snake.length - (willGrow ? 0 : 1); i++) if (snake[i].x === nx && snake[i].y === ny) return gameOver('self');
    prev = snake.map(function (p) { return { x: p.x, y: p.y }; });
    snake.unshift({ x: nx, y: ny });
    if (grow > 0) grow--; else snake.pop();
    // eat
    for (i = 0; i < items.length; i++) if (items[i].x === nx && items[i].y === ny) {
      var b = items[i].b, c = cellCenter(items[i]);
      items.splice(i, 1); grow += b.grow; cost += b.cost; eaten++;
      burst(c.x, c.y, b.color, 18); sfx.eat(b);
      floats.push({ x: c.x, y: c.y - 6, text: '+' + fmt(b.cost, 1) + ' mrd €', color: b.color, t: 1.1 });
      showToast(b.name, 'Eläkemenot ' + fmt(cost, 1) + ' mrd € vuodessa', b.color);
      spawnItem();
      break;
    }
    if (special && special.x === nx && special.y === ny) {
      var s = special.s, sc = cellCenter(special);
      burst(sc.x, sc.y, s.color, 26);
      if (s.kind === 'cap') { sfx.capUp(); capacity += s.amount; floats.push({ x: sc.x, y: sc.y - 6, text: 'Kantokyky +' + s.amount, color: s.color, t: 1.3 }); }
      else {
        sfx.cut();
        var cut = Math.min(s.amount, snake.length - 3);
        for (var k = 0; k < cut; k++) { var tail = cellCenter(snake.pop()); burst(tail.x, tail.y, '#adb5bd', 6); }
        grow = 0; cost = Math.max(10, cost - 1.5);
        floats.push({ x: sc.x, y: sc.y - 6, text: '−1,5 mrd €', color: '#495057', t: 1.3 });
      }
      showToast(s.name + '!', s.msg, s.color);
      special = null; specialT = 9 + Math.random() * 6;
    }
    if (snake.length > capacity) return gameOver('capacity');
    if (snake.length > maxLen) {
      maxLen = snake.length;
      if (best && maxLen === best + 1 && !newBest) { newBest = true; showToast('Uusi ennätys!', 'Mato on suurempi kuin koskaan, ja julkinen talous kestää vielä.', '#f59f00'); }
    }
    interval = Math.max(0.065, 0.14 - (snake.length - 4) * 0.0022);
    hud();
  }

  function gameOver(why) {
    reason = why; state = 'over'; dieT = 0; sfx.over(why);
    var h = cellCenter(snake[0]);
    burst(h.x, h.y, '#ff6b6b', 40);
    newBest = maxLen > best;
    if (newBest) { best = maxLen; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
    var txt = why === 'capacity' ? 'Mato kasvoi julkisesta taloudesta ulos.'
      : why === 'self' ? 'Mato söi oman häntänsä. Tätä kutsutaan eläkemaksujen korotukseksi.'
      : 'Mato törmäsi budjettikehykseen.';
    say(txt + ' Suurin koko ennen sitä oli ' + maxLen + ' palaa' + (newBest ? ', uusi ennätys!' : ' (ennätys ' + best + ').') + ' Eläkemenot olivat ' + fmt(cost, 1) + ' mrd € vuodessa ja kantokyky ' + capacity + ' palaa. Aloita uudelleen välilyönnillä tai napista.');
    hud();
  }

  function update(dt) {
    clock += dt;
    particles.forEach(function (p) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.rot += dt * 8; });
    particles = particles.filter(function (p) { return p.t > 0; });
    floats.forEach(function (f) { f.t -= dt; f.y -= 28 * dt; });
    floats = floats.filter(function (f) { return f.t > 0; });
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    if (state === 'over') { dieT += dt; return; }
    if (state !== 'play') return;
    items.forEach(function (it) { it.t += dt; });
    growthT += dt;
    if (growthT >= GROWTH_EVERY) { growthT -= GROWTH_EVERY; capacity += 1; sfx.growth(); floats.push({ x: W - 90, y: HUD + 14, text: 'BKT +1 %: kantokyky +1', color: '#12b886', t: 1.6 }); hud(); }
    if (special) { special.life -= dt; special.t += dt; if (special.life <= 0) { special = null; specialT = 8 + Math.random() * 6; } }
    else { specialT -= dt; if (specialT <= 0) spawnSpecial(); }
    if (snake.length >= capacity * 0.8) {
      if (warnT === 0) warnBeepT = 0;
      warnT += dt; warnBeepT -= dt;
      if (warnBeepT <= 0) { sfx.warn(); warnBeepT = 1.6; }
    } else warnT = 0;
    tickT += dt;
    if (!interval) interval = 0.14;
    while (tickT >= interval && state === 'play') { tickT -= interval; tick(); }
    frac = state === 'play' ? Math.min(1, tickT / interval) : 1;
  }

  // ---------- drawing ----------
  var bgCache = null;
  function drawBoard() {
    if (!bgCache) {
      bgCache = document.createElement('canvas'); bgCache.width = W * 2; bgCache.height = ROWS * T * 2;
      var x = bgCache.getContext('2d'); x.scale(2, 2);
      var g = x.createLinearGradient(0, 0, W, ROWS * T);
      g.addColorStop(0, '#fff0f6'); g.addColorStop(0.5, '#f3f0ff'); g.addColorStop(1, '#e3fafc');
      x.fillStyle = g; x.fillRect(0, 0, W, ROWS * T);
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        if ((r + c) % 2) { x.fillStyle = 'rgba(255,255,255,0.65)'; x.fillRect(c * T, r * T, T, T); }
      }
      // little confetti dots in the background
      for (var i = 0; i < 60; i++) {
        x.fillStyle = 'hsla(' + rndInt(360) + ',80%,70%,0.25)';
        x.beginPath(); x.arc(Math.random() * W, Math.random() * ROWS * T, 1.5 + Math.random() * 2.5, 0, Math.PI * 2); x.fill();
      }
    }
    ctx.drawImage(bgCache, 0, HUD, W, ROWS * T);
    // warning: the board blushes red when the worm is near the capacity
    if (warnT > 0 && state === 'play') {
      ctx.fillStyle = 'rgba(255,60,90,' + (0.08 + 0.07 * Math.sin(clock * 8)) + ')';
      ctx.fillRect(0, HUD, W, ROWS * T);
    }
    // rainbow frame: the budget frame
    var fg = ctx.createLinearGradient(0, 0, W, 0);
    ['#ff6b6b', '#fcc419', '#51cf66', '#339af0', '#845ef7', '#f06595'].forEach(function (c, i) { fg.addColorStop(i / 5, c); });
    ctx.strokeStyle = fg; ctx.lineWidth = 4; ctx.strokeRect(2, HUD + 2, W - 4, ROWS * T - 4);
  }

  function drawItem(it) {
    var c = cellCenter(it), b = it.b, bob = Math.sin(clock * 4 + it.x) * 1.5, s = Math.min(1, it.t * 5);
    ctx.save(); ctx.translate(c.x, c.y + bob); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(0, 11 - bob, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(0, 0, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(-3.5, -4.5, 3.5, 2, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 ' + (b.key.length > 2 ? 8 : b.key.length > 1 ? 10 : 12) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.key, 0, 0.5);
    ctx.restore();
  }

  function drawSpecial() {
    if (!special) return;
    var c = cellCenter(special), s = special.s, blink = special.life < 2 && Math.floor(clock * 8) % 2;
    if (blink) return;
    var pulse = 1 + Math.sin(clock * 6) * 0.08;
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(pulse, pulse);
    ctx.fillStyle = s.color; rr(-12, -12, 24, 24, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(-9, -9, 18, 18, 5); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.key, 0, 1);
    ctx.restore();
    // remaining time as a ring
    ctx.strokeStyle = s.color; ctx.lineWidth = 2.5; ctx.beginPath();
    ctx.arc(c.x, c.y, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, special.life / 8)); ctx.stroke();
  }

  function segPos(i) {
    var cur = snake[i], p = prev[i] || cur, f = state === 'play' ? frac : 1;
    return { x: (p.x + (cur.x - p.x) * f) * T + T / 2, y: HUD + (p.y + (cur.y - p.y) * f) * T + T / 2 };
  }
  function segColor(i, l) { var h = (clock * 40 + i * 14) % 360; return 'hsl(' + h + ',' + (state === 'over' ? 12 : 85) + '%,' + (state === 'over' ? l + 12 : l) + '%)'; }

  function drawSnake() {
    if (!snake) return;
    var n = snake.length, pts = [], i;
    for (i = 0; i < n; i++) pts.push(segPos(i));
    var over = state === 'over', shrink = over ? Math.max(0.35, 1 - dieT * 0.8) : 1;
    // shadow
    ctx.fillStyle = 'rgba(80,40,120,0.12)';
    for (i = n - 1; i >= 0; i--) { ctx.beginPath(); ctx.arc(pts[i].x + 2, pts[i].y + 4, T * 0.42 * shrink, 0, Math.PI * 2); ctx.fill(); }
    // body: circles at the segments and between them, tail first
    for (i = n - 1; i >= 0; i--) {
      var r = T * (0.36 + 0.1 * (1 - i / Math.max(1, n))) * shrink;
      if (i < n - 1) {
        var mx = (pts[i].x + pts[i + 1].x) / 2, my = (pts[i].y + pts[i + 1].y) / 2;
        ctx.fillStyle = segColor(i + 0.5, 60); ctx.beginPath(); ctx.arc(mx, my, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = segColor(i, 60);
      ctx.beginPath(); ctx.arc(pts[i].x, pts[i].y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(pts[i].x - r * 0.3, pts[i].y - r * 0.35, r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    drawHead(pts[0], shrink);
  }

  function drawHead(p, k) {
    var v = DIRS[dir], ang = Math.atan2(v.y, v.x);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k);
    ctx.fillStyle = segColor(0, 62);
    ctx.beginPath(); ctx.arc(0, 0, T * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(-4, -5, 4.5, 0, Math.PI * 2); ctx.fill();
    // eyes behind round glasses, looking where the worm goes
    var px = -Math.sin(ang), py = Math.cos(ang), fx = Math.cos(ang) * 2, fy = Math.sin(ang) * 2;
    var e1 = { x: fx + px * 5.6, y: fy + py * 5.6 - 1 }, e2 = { x: fx - px * 5.6, y: fy - py * 5.6 - 1 };
    [e1, e2].forEach(function (e) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(e.x, e.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#343a40'; ctx.lineWidth = 1.4; ctx.stroke();
      if (state === 'over') {
        ctx.strokeStyle = '#343a40'; ctx.lineWidth = 1.3; ctx.beginPath();
        ctx.moveTo(e.x - 2, e.y - 2); ctx.lineTo(e.x + 2, e.y + 2); ctx.moveTo(e.x + 2, e.y - 2); ctx.lineTo(e.x - 2, e.y + 2); ctx.stroke();
      } else {
        ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(e.x + Math.cos(ang) * 2, e.y + Math.sin(ang) * 2, 2.3, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.strokeStyle = '#343a40'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); ctx.stroke();
    // smile, or a nervous wobble near the capacity
    var mx = Math.cos(ang) * 6, my = Math.sin(ang) * 6 + 6;
    ctx.strokeStyle = '#862e9c'; ctx.lineWidth = 1.6; ctx.beginPath();
    if (warnT > 0 && state === 'play') { ctx.moveTo(mx - 3, my); ctx.lineTo(mx - 1, my - 1.5); ctx.lineTo(mx + 1, my); ctx.lineTo(mx + 3, my - 1.5); }
    else ctx.arc(mx, my - 2, 3, 0.2, Math.PI - 0.2);
    ctx.stroke();
    // sweat drop when the money is running out
    if (warnT > 0 && state === 'play') {
      var sy = -13 + (clock * 20 % 8);
      ctx.fillStyle = '#74c0fc'; ctx.beginPath(); ctx.moveTo(12, sy - 4); ctx.quadraticCurveTo(15, sy + 1, 12, sy + 3); ctx.quadraticCurveTo(9, sy + 1, 12, sy - 4); ctx.fill();
    }
    ctx.restore();
  }

  function drawEffects() {
    particles.forEach(function (p) {
      ctx.globalAlpha = Math.min(1, p.t * 2); ctx.fillStyle = p.color;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore();
    });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 13px ' + FONT;
    floats.forEach(function (f) {
      ctx.globalAlpha = Math.min(1, f.t * 2);
      ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    });
    ctx.globalAlpha = 1;
  }

  function drawHud() {
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#f06595'); g.addColorStop(0.5, '#845ef7'); g.addColorStop(1, '#22b8cf');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HUD);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, 0, W, HUD / 2);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '700 10px ' + FONT; ctx.fillText('ELÄKEMENOT', 12, 15);
    ctx.fillStyle = '#fff'; ctx.font = '800 17px ' + FONT; ctx.fillText(fmt(cost || START_COST, 1) + ' mrd €', 12, 33);
    // capacity meter
    var bx = 170, bw = 300, by = 24, len = snake ? snake.length : 4, cap = capacity || START_CAP, fr = Math.min(1, len / cap);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '700 10px ' + FONT;
    ctx.fillText('JULKISEN TALOUDEN KANTOKYKY', bx, 13);
    ctx.textAlign = 'right'; ctx.fillText('mato ' + len + ' / ' + cap, bx + bw, 13); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(30,10,60,0.35)'; rr(bx, by, bw, 14, 7); ctx.fill();
    var mg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    mg.addColorStop(0, '#69db7c'); mg.addColorStop(0.6, '#ffd43b'); mg.addColorStop(0.85, '#ff922b'); mg.addColorStop(1, '#fa5252');
    ctx.save(); rr(bx, by, bw, 14, 7); ctx.clip();
    ctx.fillStyle = mg; ctx.fillRect(bx, by, bw * fr, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by, bw, 5);
    ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; rr(bx, by, bw, 14, 7); ctx.stroke();
    if (warnT > 0 && state === 'play' && Math.floor(clock * 4) % 2) {
      ctx.fillStyle = '#fff'; ctx.font = '900 11px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('KESTÄVYYSVAJE!', bx + bw / 2, by + 7.5);
    }
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = '700 10px ' + FONT; ctx.fillText('SUURIN KOKO', W - 12, 15);
    ctx.fillStyle = '#fff'; ctx.font = '800 14px ' + FONT; ctx.fillText(state === 'idle' ? (best ? 'ennätys ' + best : '–') : maxLen + (best ? ' / ' + Math.max(best, maxLen) : ''), W - 12, 33);
  }

  function banner(title, sub, color, sub2, sub3) {
    var y = HUD + ROWS * T / 2, h = sub3 ? 122 : sub2 ? 98 : 74;
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; rr(50, y - h / 2, W - 100, h, 16); ctx.fill();
    var g = ctx.createLinearGradient(50, 0, W - 50, 0); g.addColorStop(0, '#f06595'); g.addColorStop(0.5, '#845ef7'); g.addColorStop(1, '#22b8cf');
    ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#845ef7'; var fs = 28; ctx.font = '900 28px ' + FONT;
    while (fs > 16 && ctx.measureText(title).width > W - 140) { fs--; ctx.font = '900 ' + fs + 'px ' + FONT; }
    ctx.fillText(title, W / 2, y - h / 2 + 26);
    ctx.fillStyle = '#495057'; ctx.font = '600 13px ' + FONT; ctx.fillText(sub, W / 2, y - h / 2 + 54);
    if (sub2) ctx.fillText(sub2, W / 2, y - h / 2 + 76);
    if (sub3) { ctx.fillStyle = '#845ef7'; ctx.font = '700 13px ' + FONT; ctx.fillText(sub3, W / 2, y - h / 2 + 100); }
  }

  function drawToast() {
    if (!toast || state !== 'play') return;
    var a = Math.min(1, toast.t * 2), y = H - 26;
    ctx.globalAlpha = a; ctx.font = '700 13px ' + FONT;
    var w = Math.max(ctx.measureText(toast.title).width, (ctx.font = '500 11px ' + FONT, ctx.measureText(toast.sub).width)) + 30;
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; rr(W / 2 - w / 2, y - 18, w, 36, 10); ctx.fill();
    ctx.strokeStyle = toast.color; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = toast.color; ctx.font = '800 13px ' + FONT; ctx.fillText(toast.title, W / 2, y - 6);
    ctx.fillStyle = '#495057'; ctx.font = '500 11px ' + FONT; ctx.fillText(toast.sub, W / 2, y + 9);
    ctx.globalAlpha = 1;
  }

  function draw() {
    drawHud(); drawBoard();
    if (state === 'idle') {
      // attract screen: a demo worm and a few benefits
      var demo = [];
      for (var i = 0; i < 9; i++) demo.push({ x: 6 + i, y: 13 });
      demo.reverse();
      var s0 = snake, p0 = prev; snake = demo; prev = demo; dir = 'right';
      drawSnake(); snake = s0; prev = p0;
      BENEFITS.forEach(function (b, j) { drawItem({ x: 3 + j * 3, y: 4, b: b, t: 1 }); });
      banner('Eläkemato', 'Kuinka suureksi eläkemato voi kasvaa ilman,', '#845ef7', 'että se kasvaa julkisesta taloudesta ulos?', window.peliX ? 'Napauta aloittaaksesi' : 'Paina Aloita tai välilyöntiä');
      return;
    }
    items.forEach(drawItem); drawSpecial(); drawSnake(); drawEffects(); drawToast();
    if (state === 'paused') banner('Tauko', 'Jatka painamalla P tai välilyöntiä');
    if (state === 'over' && dieT > 0.5) {
      var t = reason === 'capacity' ? 'Kasvoi julkisesta taloudesta ulos!' : reason === 'self' ? 'Mato söi häntänsä!' : 'Budjettikehys vastassa!';
      banner(t, 'Suurin koko ' + maxLen + ' palaa' + (newBest ? ' – uusi ennätys!' : ', ennätys ' + best), '#e64980', 'Eläkemenot ' + fmt(cost, 1) + ' mrd €, kantokyky ' + capacity + ' palaa', window.peliX ? 'Uusi peli: napauta' : 'Uusi peli: välilyönti tai Aloita');
    }
  }

  function loop(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    if (state === 'idle' || (state === 'over' && dieT > 3 && !particles.length)) { running = false; return; }
    requestAnimationFrame(loop);
  }

  function resize() {
    var wrap = root.querySelector('.mato-board-wrap');
    var avail = Math.max(240, Math.min(wrap.clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  function steer(d) {
    if (state !== 'play') return;
    var lastDir = queue.length ? queue[queue.length - 1] : dir;
    if (d === lastDir || d === OPP[lastDir] || queue.length >= 2) return;
    queue.push(d);
  }
  function togglePause() {
    if (state === 'play') { state = 'paused'; sfx.pause(); draw(); say('Tauko. Jatka painamalla P tai välilyöntiä.'); }
    else if (state === 'paused') { state = 'play'; say('Peli jatkuu.'); if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  }
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    var k = KEYMAP[e.key];
    if (k && state === 'play') { e.preventDefault(); steer(k); return; }
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); setSound(!soundOn); return; }
    if ((e.key === 'p' || e.key === 'P') && (state === 'play' || state === 'paused')) { e.preventDefault(); togglePause(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      if (state === 'paused') { e.preventDefault(); togglePause(); }
      else if ((state === 'idle' || state === 'over') && document.activeElement === canvas) { e.preventDefault(); newGame(); }
    }
  });
  root.querySelectorAll('[data-dir]').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); steer(b.getAttribute('data-dir')); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  var touch0 = null;
  canvas.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; touch0 = { x: t.clientX, y: t.clientY }; }, { passive: true });
  canvas.addEventListener('touchmove', function (e) {
    if (!touch0) return;
    var t = e.changedTouches[0], dx = t.clientX - touch0.x, dy = t.clientY - touch0.y;
    if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
    e.preventDefault();
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    touch0 = { x: t.clientX, y: t.clientY };
  }, { passive: false });
  canvas.addEventListener('touchend', function () { touch0 = null; });
  canvas.addEventListener('pointerdown', function () { if (state === 'idle' || state === 'over') { canvas.focus({ preventScroll: true }); newGame(); } });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) tone(784, 0.08, 'triangle', 0.05); });
  startBtn.addEventListener('click', function () { newGame(); startBtn.blur(); canvas.focus({ preventScroll: true }); });

  // Test hook, only active with #mato-debug in the URL
  if (location.hash === '#mato-debug') {
    window.matoDebug = {
      info: function () {
        return { state: state, len: snake && snake.length, maxLen: maxLen, best: best, cap: capacity, cost: cost && +cost.toFixed(2), dir: dir, grow: grow, eaten: eaten, reason: reason,
          head: snake && snake[0], items: items && items.map(function (i) { return { x: i.x, y: i.y, key: i.b.key }; }),
          special: special && { x: special.x, y: special.y, name: special.s.name }, warn: warnT > 0 };
      },
      start: function () { newGame(); running = false; },
      steer: steer,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n; i++) update(STEP); draw(); return this.info(); },
      set: function (o) {
        if ('len' in o) { while (snake.length < o.len) snake.push({ x: snake[snake.length - 1].x, y: snake[snake.length - 1].y }); prev = snake.map(function (p) { return { x: p.x, y: p.y }; }); }
        if ('snake' in o) { snake = o.snake.map(function (p) { return { x: p.x, y: p.y }; }); prev = snake.map(function (p) { return { x: p.x, y: p.y }; }); }
        if ('dir' in o) dir = o.dir;
        if ('cap' in o) capacity = o.cap; if ('cost' in o) cost = o.cost; if ('state' in o) state = o.state; if ('maxLen' in o) maxLen = o.maxLen;
        if ('toast' in o) toast = o.toast; hud();
      },
      item: function (x, y, k) { items.push({ x: x, y: y, b: BENEFITS[k || 0], t: 1 }); },
      special: function (x, y, k) { special = { x: x, y: y, s: SPECIALS[k || 0], life: 8, t: 0 }; },
      clearItems: function () { items = []; special = null; },
      draw: draw, canvas: canvas, sfx: sfx, sound: function () { return { on: soundOn, ctx: AC && AC.state }; }
    };
  }

  window.addEventListener('resize', resize);
  setSound(soundOn); resize(); hud();
})();
