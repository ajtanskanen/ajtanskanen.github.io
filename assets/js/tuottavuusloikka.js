/* Tuottavuusloikka: a side-scrolling platformer. The taxpayer leaps over party turtles,
   PeV mushrooms and pits in public finances, while VM drops savings packages from its cloud. */
(function () {
  'use strict';

  var root = document.getElementById('tuottavuusloikka');
  if (!root) return;

  var T = 32, ROWS = 13, COLS = 200, W = 640, H = ROWS * T;
  var canvas = root.querySelector('canvas.loikka-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.loikka-start'), soundBtn = root.querySelector('.loikka-sound');
  var msgEl = root.querySelector('.loikka-msg');
  var scoreEl = root.querySelector('.loikka-score'), livesEl = root.querySelector('.loikka-lives');
  var bestEl = root.querySelector('.loikka-best');
  var EMBED = root.hasAttribute('data-embed');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  var GRAV = 1900, RUN = 210, ACC = 1500, FRICTION = 1700, JUMP = 720, JUMP_CUT = 280;
  var SPRING = 1100, STOMP = 420, MAXFALL = 900, STEP = 1 / 120;
  var EMPTY = 0, GROUND = 1, PLAT = 2, BOX = 3, USED = 4, STACK = 5;
  var VM_FROM = 86, VM_TO = 168, CHECK_COL = 100, DOOR_COL = 191;

  // ---------- sound: chiptune-style effects synthesised with WebAudio ----------
  var AC = null, master = null, soundOn = true;
  try { soundOn = localStorage.getItem('loikka-sound') !== '0'; } catch (e) { /* ignore */ }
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
  var coinStep = 0, coinT = 0;
  var sfx = {
    jump: function () { tone(330, 0.16, 'square', 0.035, 700); },
    spring: function () { tone(180, 0.45, 'square', 0.04, 1300); tone(360, 0.45, 'triangle', 0.03, 2000); },
    coin: function () {
      // quick coins climb a little scale
      var now = performance.now(); coinStep = now - coinT < 400 ? Math.min(coinStep + 1, 6) : 0; coinT = now;
      var f = 880 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11][coinStep] / 12);
      tone(f, 0.06, 'square', 0.03); tone(f * 1.5, 0.14, 'triangle', 0.04, null, 0.05);
    },
    box: function () { noise(0.08, 0.3, 600); tone(150, 0.1, 'square', 0.05, 90); tone(1175, 0.08, 'square', 0.03, null, 0.08); tone(1568, 0.16, 'triangle', 0.04, null, 0.13); },
    stomp: function () { noise(0.1, 0.25, 900); tone(420, 0.14, 'square', 0.04, 120); },
    kick: function () { noise(0.06, 0.35, 2500); tone(240, 0.1, 'square', 0.05, 520); },
    knock: function () { tone(880, 0.25, 'square', 0.035, 220); noise(0.08, 0.2, 3000); },
    hurt: function () { noise(0.2, 0.4, 1200); [523, 494, 440, 392, 330, 262].forEach(function (f, i) { tone(f, 0.12, 'square', 0.04, null, 0.15 + i * 0.1); }); },
    respawn: function () { tone(523, 0.08, 'triangle', 0.05); tone(784, 0.12, 'triangle', 0.05, null, 0.08); },
    flag: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.1, 'square', 0.035, null, i * 0.07); }); },
    vm: function () { tone(110, 1.2, 'sawtooth', 0.05, 82); tone(116, 1.2, 'sawtooth', 0.04, 78); noise(1.0, 0.08, 500); },
    snip: function () { noise(0.04, 0.2, 6000); noise(0.04, 0.2, 6000, 0.07); tone(1400, 0.12, 'sine', 0.02, 700, 0.03); },
    vmDown: function () { noise(0.6, 0.6, 1200); tone(90, 0.6, 'sine', 0.3, 30); [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, 0.14, 'square', 0.04, null, 0.4 + i * 0.09); }); },
    win: function () {
      [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [988, 0.6], [1047, 0.72], [1319, 0.84]].forEach(function (n, i) {
        var l = i === 6 ? 0.8 : 0.12; tone(n[0], l, 'square', 0.04, null, n[1]); tone(n[0] / 2, l, 'triangle', 0.05, null, n[1]);
      });
    },
    lose: function () { [[311, 0.3], [294, 0.3], [277, 0.3], [262, 0.9]].forEach(function (n, i) { tone(n[0], n[1], 'sawtooth', 0.05, i === 3 ? 200 : n[0] * 0.97, i * 0.32); }); },
    start: function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.1, 'square', 0.04, null, i * 0.07); }); },
    pause: function () { tone(784, 0.08, 'triangle', 0.05); tone(523, 0.1, 'triangle', 0.05, null, 0.08); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('loikka-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = EMBED ? (on ? '🔊' : '🔇') : (on ? '🔊 Ääni' : '🔇 Ääni'); soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  // ---------- level ----------
  var map, coins, enemies, springs, flags;

  function mk(type, c, label, row) {
    var h = type === 'turtle' ? 30 : 26;
    return { type: type, label: label, x: c * T + 2, y: (row || 11) * T - h, w: 28, h: h,
      vx: type === 'turtle' ? -45 : -55, vy: 0, state: 'walk', active: false, dead: 0, kickGrace: 0 };
  }

  function buildLevel() {
    map = [];
    for (var r = 0; r < ROWS; r++) { map.push([]); for (var c = 0; c < COLS; c++) map[r].push(r >= 11 ? GROUND : EMPTY); }
    function set(c, r, v) { if (r >= 0 && r < ROWS && c >= 0 && c < COLS) map[r][c] = v; }
    function pit(c0, c1) { for (var c = c0; c < c1; c++) { set(c, 11, EMPTY); set(c, 12, EMPTY); } }
    function plat(c0, c1, r) { for (var c = c0; c < c1; c++) set(c, r, PLAT); }
    function stack(c, h) { for (var i = 0; i < h; i++) set(c, 10 - i, STACK); }
    coins = []; enemies = []; springs = [];
    function coinRow(c0, c1, r) { for (var c = c0; c < c1; c++) coins.push({ x: c * T + T / 2, y: r * T + T / 2, taken: false }); }
    function pev(c, row) { enemies.push(mk('pev', c, 'PeV', row)); }
    function turtle(c, label) { enemies.push(mk('turtle', c, label)); }
    function spring(c) { springs.push({ x: c * T + 4, y: 11 * T - 18, w: 24, h: 18, squash: 0 }); }

    // 1: start
    coinRow(8, 13, 9);
    plat(16, 22, 8); set(17, 8, BOX); set(20, 8, BOX); coinRow(16, 22, 7);
    pev(14);
    pit(28, 31); coinRow(28, 31, 8);
    stack(36, 2); turtle(40, 'KOK'); stack(46, 3);
    spring(51); coinRow(50, 55, 3);
    pit(56, 59); plat(55, 60, 8);
    // 2: mushrooms
    pev(62); pev(66); plat(64, 70, 7); coinRow(64, 70, 6); pev(67, 7);
    stack(72, 2); turtle(75, 'PS');
    set(78, 7, BOX); set(79, 7, BOX); set(80, 7, BOX);
    turtle(84, 'SDP'); pev(88);
    pit(92, 95); coinRow(92, 95, 8);
    turtle(98, 'KESK');
    // 3: VM's sky
    plat(102, 107, 8); coinRow(102, 107, 7); plat(108, 113, 5); coinRow(108, 113, 4);
    spring(115);
    turtle(118, 'VIHR'); stack(121, 3); turtle(125, 'VAS');
    pit(129, 132); coinRow(129, 132, 8);
    plat(135, 140, 7); set(136, 7, BOX); set(138, 7, BOX); pev(138);
    turtle(142, 'RKP'); stack(145, 3); turtle(148, 'KD');
    pit(151, 154); plat(150, 155, 8);
    pev(157); spring(160); coinRow(159, 164, 2);
    turtle(165, 'LIIK');
    // 4: stairs to Arkadianmäki
    for (var i = 0; i < 6; i++) stack(170 + i, i + 1);
    stack(176, 6); stack(177, 6);
    coinRow(171, 178, 3);
    flags = [{ col: CHECK_COL, reached: false }];
  }

  // ---------- state ----------
  var player, vm, scissors, popups, score, lives, state, keys = {}, last, acc, camX, toast, t = 0;
  var spawn, deathTimer, best = 0, seen, result;
  try { best = parseInt(localStorage.getItem('loikka-best') || '0', 10) || 0; } catch (e) {}

  function newPlayer(x) { return { x: x, y: 11 * T - 30, w: 22, h: 30, vx: 0, vy: 0, onGround: false, face: 1, coyote: 0, jbuf: 0, spring: false, inv: 0 }; }

  function reset() {
    buildLevel();
    spawn = 3 * T; player = newPlayer(spawn);
    vm = { active: false, x: 0, y: 84, timer: 1.5, defeated: false, gone: false, vy: 0, spin: 0 };
    scissors = []; popups = []; score = 0; lives = 3; camX = 0; toast = null; acc = 0;
    seen = {}; result = null; deathTimer = 0;
  }

  function start() {
    reset(); state = 'run'; startBtn.textContent = 'Tauko'; sfx.start();
    say('Tuottavuusloikka alkaa. Hyppää eduskuntaan asti.');
    last = performance.now(); requestAnimationFrame(loop);
  }

  function say(s) { msgEl.textContent = s; }
  function showToast(title, sub, color) { toast = { title: title, sub: sub || '', color: color || '#f2b134', t: 2.6 }; say(title + (sub ? ' ' + sub : '')); }
  function once(key, title, sub, color) { if (seen[key]) return; seen[key] = true; showToast(title, sub, color); }
  function addScore(n, x, y) { score += n; popups.push({ text: '+' + n, x: x, y: y, t: 0.8 }); }

  function togglePause() {
    if (state === 'run') { state = 'pause'; sfx.pause(); startBtn.textContent = 'Jatka'; say('Tauko.'); draw(); }
    else if (state === 'pause') { state = 'run'; startBtn.textContent = 'Tauko'; last = performance.now(); requestAnimationFrame(loop); }
  }

  function finish(win) {
    state = 'over'; endT = performance.now(); if (win) sfx.win(); else sfx.lose();
    if (win) {
      score += lives * 100;
      result = { title: 'Budjetti hyväksytty!', sub: 'Verotuloja ' + score + ' M€. Tuottavuus loikkasi perille.' };
    } else {
      result = { title: 'Kehys ylittyi', sub: 'Verotuloja ' + score + ' M€. Loikka jäi odottamaan ensi vaalikautta.' };
    }
    if (score > best) { best = score; try { localStorage.setItem('loikka-best', String(best)); } catch (e) {} }
    startBtn.textContent = 'Uusi yritys';
    say(result.title + ' ' + result.sub);
    hud(); draw();
  }

  // ---------- physics ----------
  function solid(v) { return v === GROUND || v === PLAT || v === BOX || v === USED || v === STACK; }
  function tileAt(px, py) {
    var c = Math.floor(px / T), r = Math.floor(py / T);
    if (c < 0 || c >= COLS) return GROUND;
    if (r < 0 || r >= ROWS) return EMPTY;
    return map[r][c];
  }
  function solidAt(px, py) { return solid(tileAt(px, py)); }

  function moveEntity(e, dt, onHead) {
    var wall = false;
    e.x += e.vx * dt;
    if (e.vx > 0 && (solidAt(e.x + e.w, e.y + 2) || solidAt(e.x + e.w, e.y + e.h / 2) || solidAt(e.x + e.w, e.y + e.h - 2))) {
      e.x = Math.floor((e.x + e.w) / T) * T - e.w - 0.01; wall = true;
    } else if (e.vx < 0 && (solidAt(e.x, e.y + 2) || solidAt(e.x, e.y + e.h / 2) || solidAt(e.x, e.y + e.h - 2))) {
      e.x = (Math.floor(e.x / T) + 1) * T + 0.01; wall = true;
    }
    e.vy = Math.min(e.vy + GRAV * dt, MAXFALL);
    e.y += e.vy * dt;
    e.onGround = false;
    if (e.vy > 0) {
      if (solidAt(e.x + 2, e.y + e.h) || solidAt(e.x + e.w - 2, e.y + e.h)) {
        e.y = Math.floor((e.y + e.h) / T) * T - e.h; e.vy = 0; e.onGround = true;
      }
    } else if (e.vy < 0) {
      if (solidAt(e.x + 2, e.y) || solidAt(e.x + e.w - 2, e.y)) {
        if (onHead) {
          var r = Math.floor(e.y / T), cc = Math.floor((e.x + e.w / 2) / T);
          if (map[r] && map[r][cc] === BOX) onHead(cc, r);
          else if (map[r] && map[r][Math.floor((e.x + 2) / T)] === BOX) onHead(Math.floor((e.x + 2) / T), r);
          else if (map[r] && map[r][Math.floor((e.x + e.w - 2) / T)] === BOX) onHead(Math.floor((e.x + e.w - 2) / T), r);
        }
        e.y = (Math.floor(e.y / T) + 1) * T; e.vy = 0;
      }
    }
    return wall;
  }

  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  function bumpBox(c, r) {
    map[r][c] = USED; sfx.box();
    addScore(10, c * T + T / 2, r * T - 8);
    once('box', '€-laatikko', 'Verotuloja irtosi päätä seinään lyömällä.', '#f2b134');
  }

  function hurt(title, sub) {
    if (player.inv > 0 || state !== 'run') return;
    state = 'dying'; deathTimer = 1.4; sfx.hurt(); player.vy = -520; player.vx = 0;
    showToast(title, sub, '#e74c3c');
  }

  function respawn() {
    lives--;
    if (lives <= 0) { lives = 0; finish(false); return; }
    player = newPlayer(spawn); player.inv = 1.5;
    camX = Math.max(0, Math.min(spawn - W * 0.4, COLS * T - W));
    scissors = [];
    state = 'run'; sfx.respawn();
  }

  function update(dt) {
    t += dt;
    var p = player;
    if (state === 'dying') {
      p.vy += GRAV * dt; p.y += p.vy * dt; deathTimer -= dt;
      if (deathTimer <= 0) respawn();
      return;
    }
    // player input
    var dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) { p.vx += dir * ACC * dt; p.face = dir; }
    else if (p.vx > 0) p.vx = Math.max(0, p.vx - FRICTION * dt);
    else if (p.vx < 0) p.vx = Math.min(0, p.vx + FRICTION * dt);
    p.vx = Math.max(-RUN, Math.min(RUN, p.vx));
    p.coyote = p.onGround ? 0.1 : p.coyote - dt;
    p.jbuf -= dt;
    if (p.jbuf > 0 && p.coyote > 0) { sfx.jump(); p.vy = -JUMP; p.jbuf = 0; p.coyote = 0; p.spring = false; }
    if (!keys.jump && !p.spring && p.vy < -JUMP_CUT) p.vy = -JUMP_CUT;
    if (p.vy >= 0) p.spring = false;
    moveEntity(p, dt, bumpBox);
    p.inv = Math.max(0, p.inv - dt);
    if (p.x < camX) { p.x = camX; p.vx = Math.max(0, p.vx); }
    if (p.y > H + 40) { hurt('Rahoitusvaje', 'Putosit aukkoon julkisessa taloudessa.'); return; }

    // springs
    springs.forEach(function (s) {
      s.squash = Math.max(0, s.squash - dt);
      var cx = p.x + p.w / 2;
      if (p.vy >= 0 && cx > s.x - 4 && cx < s.x + s.w + 4 && p.y + p.h >= s.y && p.y + p.h <= s.y + s.h + 2) {
        sfx.spring(); p.vy = -SPRING; p.spring = true; s.squash = 0.18; p.y = s.y - p.h;
        once('spring', 'Ponnahduslauta', 'Vihdoin loikka! Tuottavuus nousee hetkeksi pilviin.', '#5fd3c6');
      }
    });

    // coins
    coins.forEach(function (c) {
      if (!c.taken && Math.abs(p.x + p.w / 2 - c.x) < 18 && Math.abs(p.y + p.h / 2 - c.y) < 22) { c.taken = true; sfx.coin(); addScore(10, c.x, c.y - 10); }
    });

    // checkpoint
    flags.forEach(function (f) {
      if (!f.reached && p.x > f.col * T) { f.reached = true; sfx.flag(); spawn = f.col * T; showToast('Välietappi: lisätalousarvio', 'Jos kaadut, jatkat tästä.', '#5fd3c6'); }
    });

    // enemies
    enemies.forEach(function (e) {
      if (e.state === 'gone') return;
      if (!e.active) { if (e.x < camX + W + 40) e.active = true; else return; }
      if (e.state === 'flip') { e.vy += GRAV * dt; e.y += e.vy * dt; e.x += e.vx * dt; if (e.y > H + 60) e.state = 'gone'; return; }
      if (e.state === 'flat') { e.dead -= dt; if (e.dead <= 0) e.state = 'gone'; return; }
      e.kickGrace = Math.max(0, e.kickGrace - dt);
      var wall = moveEntity(e, dt);
      if (wall) e.vx = -e.vx;
      if (e.type === 'turtle' && e.state === 'walk' && e.onGround) {
        var ax = e.vx > 0 ? e.x + e.w + 2 : e.x - 2;
        if (!solidAt(ax, e.y + e.h + 4)) e.vx = -e.vx;
      }
      if (e.y > H + 60) { e.state = 'gone'; return; }

      // moving shells knock out other enemies
      if (e.state === 'shell' && e.vx !== 0) {
        enemies.forEach(function (o) {
          if (o !== e && o.active && (o.state === 'walk' || o.state === 'shell') && overlap(e, o)) {
            o.state = 'flip'; o.vy = -300; o.vx = e.vx * 0.3; sfx.knock();
            addScore(50, o.x + o.w / 2, o.y);
            showToast(o.label + ' kaatui kuoren alle', 'Hallitusneuvotteluissa sattuu.', '#ef6f6c');
          }
        });
      }

      if (state !== 'run' || !overlap(p, e)) return;
      var fromAbove = p.vy > 0 && p.y + p.h - e.y < 16;
      if (fromAbove) {
        p.vy = keys.jump ? -STOMP * 1.35 : -STOMP; p.y = e.y - p.h; sfx.stomp();
        if (e.type === 'pev') {
          e.state = 'flat'; e.dead = 0.5; addScore(20, e.x + e.w / 2, e.y);
          once('pev', 'PeV litistyi', 'Uudistus palaa silti valmisteluun.', '#e67e22');
        } else if (e.state === 'walk') {
          e.state = 'shell'; e.vx = 0; e.y += e.h - 22; e.h = 22; addScore(30, e.x + e.w / 2, e.y);
          showToast(e.label + ' vetäytyi kuoreensa', 'Potkaise kuori liikkeelle.', '#3f8f5a');
        } else if (e.state === 'shell') {
          if (e.vx !== 0) e.vx = 0;
          else { e.vx = (p.x + p.w / 2 < e.x + e.w / 2 ? 1 : -1) * 420; e.kickGrace = 0.25; sfx.kick(); }
        }
      } else if (e.state === 'shell' && e.vx === 0) {
        e.vx = (p.x + p.w / 2 < e.x + e.w / 2 ? 1 : -1) * 420; e.kickGrace = 0.3; sfx.kick();
        once('kick', 'Kuori liukuu', 'Puolue kaataa kaiken edestään, myös muut puolueet.', '#3f8f5a');
      } else if (!(e.state === 'shell' && e.kickGrace > 0)) {
        if (e.type === 'pev') hurt('PeV:n lausunto osui', 'Uudistus todettiin perustuslain vastaiseksi.');
        else hurt(e.label + ' törmäsi', 'Kompromissia ei syntynyt.');
      }
    });

    // VM on its cloud
    if (!vm.active && !vm.defeated && p.x > VM_FROM * T) {
      vm.active = true; vm.x = camX + W + 40; sfx.vm();
      showToast('VM pilven päällä', 'Ylhäältä sataa säästöpaketteja. Ponnahduslaudalta sen voi pysäyttää.', '#8ab4f8');
    }
    if (vm.active && !vm.defeated) {
      var leaving = p.x > VM_TO * T;
      var target = leaving ? camX + W + 200 : p.x + p.w / 2 + Math.sin(t * 0.9) * 90;
      vm.x += Math.max(-170, Math.min(170, (target - vm.x) * 1.8)) * dt;
      vm.y = 84 + Math.sin(t * 2) * 6;
      if (leaving && vm.x > camX + W + 120) { vm.active = false; vm.gone = true; }
      vm.timer -= dt;
      if (vm.timer <= 0 && !leaving) {
        vm.timer = 2.1; sfx.snip();
        scissors.push({ x: vm.x - 10, y: vm.y + 26, w: 20, h: 20, vx: (p.x > vm.x ? 1 : -1) * 50, vy: -220, life: 1.4, landed: false });
      }
      var box = { x: vm.x - 44, y: vm.y - 46, w: 88, h: 70 };
      if (state === 'run' && overlap(p, box)) {
        if (p.vy > 0 && p.y + p.h - box.y < 22) {
          vm.defeated = true; vm.vy = -200; p.vy = -STOMP; scissors = []; sfx.vmDown();
          addScore(500, vm.x, vm.y);
          showToast('VM:n pilvi hajosi', 'Kartoitus siirtyy ensi kehysriiheen.', '#8ab4f8');
        } else hurt('Törmäsit VM:n pilveen', 'Siellä ylhäällä on kylmää.');
      }
    }
    if (vm.defeated && !vm.gone) { vm.vy += GRAV * 0.5 * dt; vm.y += vm.vy * dt; vm.spin += dt * 6; if (vm.y > H + 100) vm.gone = true; }

    scissors.forEach(function (s) {
      if (!s.landed) { moveEntity(s, dt); if (s.onGround) { s.landed = true; s.vx = 0; } }
      else s.life -= dt;
      if (state === 'run' && overlap(p, s)) { s.life = 0; hurt('Säästöpaketti osui', 'Leikkaus kohdistui juuri sinuun.'); }
    });
    scissors = scissors.filter(function (s) { return s.life > 0 && s.y < H + 40; });

    popups.forEach(function (q) { q.t -= dt; q.y -= 40 * dt; });
    popups = popups.filter(function (q) { return q.t > 0; });
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }

    camX = Math.max(camX, Math.min(p.x - W * 0.4, COLS * T - W));
    camX = Math.max(0, camX);

    if (state === 'run' && p.onGround && p.x + p.w / 2 > DOOR_COL * T + 4 && p.x + p.w / 2 < (DOOR_COL + 2) * T) finish(true);
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7cc4ef'); g.addColorStop(1, '#e4f4fc');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 8; i++) {
      var cx = ((i * 260 + 80) - camX * 0.15) % (W + 300); if (cx < -150) cx += W + 300;
      var cy = 40 + (i * 37) % 90;
      ctx.beginPath(); ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2); ctx.ellipse(cx + 26, cy - 10, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    }
    // far hills
    ctx.fillStyle = '#b5d8a6'; ctx.beginPath(); ctx.moveTo(0, H);
    for (var x = 0; x <= W; x += 8) { var u = (x + camX * 0.3) * 0.008; ctx.lineTo(x, 270 - 40 * (0.5 + 0.35 * Math.sin(u) + 0.15 * Math.sin(u * 2.3 + 1))); }
    ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = '#93c482'; ctx.beginPath(); ctx.moveTo(0, H);
    for (x = 0; x <= W; x += 8) { u = (x + camX * 0.5) * 0.012; ctx.lineTo(x, 315 - 30 * (0.5 + 0.4 * Math.sin(u + 2) + 0.1 * Math.sin(u * 3))); }
    ctx.lineTo(W, H); ctx.fill();
  }

  var BINDERS = ['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#8e44ad'];
  function drawTile(v, c, r, x, y) {
    if (v === GROUND) {
      ctx.fillStyle = '#a8703f'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#8f5d33'; ctx.fillRect(x + 6, y + 14, 4, 4); ctx.fillRect(x + 20, y + 24, 4, 4);
      if (r === 0 || map[r - 1][c] === EMPTY) { ctx.fillStyle = '#5fae46'; ctx.fillRect(x, y, T, 8); ctx.fillStyle = '#4c9638'; ctx.fillRect(x, y + 8, T, 2); }
    } else if (v === PLAT) {
      ctx.fillStyle = '#c97b3c'; ctx.fillRect(x, y, T, T);
      ctx.fillStyle = '#e39a5b'; ctx.fillRect(x, y, T, 4);
      ctx.fillStyle = '#9b5a28'; ctx.fillRect(x, y + T - 3, T, 3); ctx.fillRect(x + T - 2, y, 2, T);
      ctx.fillRect(x, y + 14, T, 2);
    } else if (v === BOX || v === USED) {
      ctx.fillStyle = v === BOX ? '#f2b134' : '#b9a27a'; ctx.fillRect(x, y, T, T);
      ctx.strokeStyle = v === BOX ? '#b8780c' : '#8d7a58'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
      if (v === BOX) {
        ctx.fillStyle = '#fff7df'; ctx.font = '800 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('€', x + T / 2, y + T / 2 + 1 + Math.sin(t * 4 + c) * 1);
      }
    } else if (v === STACK) {
      for (var k = 0; k < 3; k++) {
        ctx.fillStyle = BINDERS[(c + r + k) % BINDERS.length];
        ctx.fillRect(x + 1, y + k * 10.6 + 1, T - 2, 9.6);
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x + 4, y + k * 10.6 + 4, 10, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x + T - 7, y + k * 10.6 + 1, 5, 9.6);
      }
    }
  }

  function drawSpring(s) {
    var x = s.x - camX, sq = s.squash > 0 ? 8 : 0, y = s.y + sq, h = s.h - sq;
    ctx.fillStyle = '#555'; ctx.fillRect(x, s.y + s.h - 4, s.w, 4);
    ctx.strokeStyle = '#d63031'; ctx.lineWidth = 3; ctx.beginPath();
    for (var i = 0; i <= 4; i++) { var yy = s.y + s.h - 4 - i * (h - 8) / 4; ctx.lineTo(x + (i % 2 ? s.w - 4 : 4), yy); }
    ctx.stroke();
    ctx.fillStyle = '#f2b134'; ctx.fillRect(x - 3, y, s.w + 6, 5);
  }

  function drawCoin(c) {
    var x = c.x - camX, y = c.y + Math.sin(t * 3 + c.x) * 2, sx = Math.abs(Math.cos(t * 3 + c.x * 0.1));
    ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.25, sx), 1);
    ctx.fillStyle = '#f5c242'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c58a12'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#9a6a08'; ctx.font = '800 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, 1);
    ctx.restore();
  }

  function drawTurtle(e) {
    var x = e.x - camX, y = e.y, f = e.vx > 0 ? 1 : -1;
    ctx.save();
    if (e.state === 'flip') { ctx.translate(x + e.w / 2, y + e.h / 2); ctx.scale(1, -1); ctx.translate(-x - e.w / 2, -y - e.h / 2); }
    if (e.state === 'walk' || e.state === 'flip') {
      var step = Math.floor(t * 8) % 2;
      ctx.fillStyle = '#e8c98f';
      ctx.fillRect(x + 4, y + 24 + (step ? 0 : 1), 6, 6); ctx.fillRect(x + 18, y + 24 + (step ? 1 : 0), 6, 6);
      ctx.beginPath(); ctx.arc(f > 0 ? x + 27 : x + 1, y + 12, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222'; ctx.fillRect(f > 0 ? x + 28 : x - 1, y + 9, 2, 3);
      shell(x, y + 4, 28, 22, e.label);
    } else {
      shell(x, y, 28, 22, e.label);
    }
    ctx.restore();
  }
  function shell(x, y, w, h, label) {
    ctx.fillStyle = '#2f7d4f'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + h * 0.75, w / 2, h * 0.75, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e8c98f'; ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.ellipse(x + w * 0.35, y + h * 0.3, w * 0.16, h * 0.12, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 ' + (label.length > 3 ? 8 : 9) + 'px ' + FONT; ctx.fillText(label, x + w / 2, y + h * 0.5);
  }

  function drawSy(e) {
    var x = e.x - camX, y = e.y;
    if (e.state === 'flat') {
      ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.ellipse(x + 14, y + e.h - 5, 15, 5, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#f3e3c3'; ctx.fillRect(x + 4, y + e.h - 5, 20, 5);
      return;
    }
    ctx.save();
    if (e.state === 'flip') { ctx.translate(x + 14, y + 13); ctx.scale(1, -1); ctx.translate(-x - 14, -y - 13); }
    var step = Math.floor(t * 8) % 2;
    ctx.fillStyle = '#4a3426'; ctx.fillRect(x + 5, y + 22 + step, 7, 4); ctx.fillRect(x + 16, y + 23 - step, 7, 4);
    ctx.fillStyle = '#f3e3c3'; rr(x + 6, y + 10, 16, 14, 4); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(x + 10, y + 14, 2, 4); ctx.fillRect(x + 16, y + 14, 2, 4);
    ctx.fillRect(x + 9, y + 13, 4, 1); ctx.fillRect(x + 15, y + 13, 4, 1);
    ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.ellipse(x + 14, y + 12, 15, 12, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#c4621a'; ctx.fillRect(x - 1, y + 11, 30, 2);
    ctx.fillStyle = '#fff'; ctx.font = '800 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PeV', x + 14, y + 6);
    ctx.restore();
  }

  function drawVm() {
    if (!vm.active && !vm.defeated) return;
    if (vm.gone) return;
    var x = vm.x - camX, y = vm.y;
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3);
    if (vm.defeated) ctx.rotate(vm.spin);
    // the man
    ctx.fillStyle = '#2c3e50'; rr(-10, -18, 20, 20, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(-3, -18, 6, 6);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-1.5, -16, 3, 10);
    ctx.fillStyle = '#f1c7a5'; ctx.beginPath(); ctx.arc(0, -26, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7f8c8d'; ctx.fillRect(-9, -35, 18, 5);
    ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2; ctx.strokeRect(-7, -28, 5, 4); ctx.strokeRect(2, -28, 5, 4);
    ctx.fillStyle = '#555'; ctx.font = '700 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✂', 16, -12);
    // the cloud
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(0, 8, 34, 13, 0, 0, Math.PI * 2); ctx.ellipse(-18, 2, 16, 12, 0, 0, Math.PI * 2); ctx.ellipse(18, 2, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#cfdbe6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 8, 34, 13, 0, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#1d4e8c'; ctx.font = '800 13px ' + FONT; ctx.fillText('VM', 0, 10);
    ctx.restore();
  }

  function drawScissors(s) {
    ctx.save(); ctx.translate(s.x - camX + 10, s.y + 10); ctx.rotate(s.landed ? 0 : t * 10);
    ctx.fillStyle = '#34495e'; ctx.font = '700 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✂', 0, 1);
    ctx.restore();
  }

  function drawPlayer() {
    var p = player;
    if (p.inv > 0 && Math.floor(t * 12) % 2) return;
    var x = p.x - camX, y = p.y, f = p.face;
    ctx.save();
    if (state === 'dying') { ctx.translate(x + p.w / 2, y + p.h / 2); ctx.rotate(Math.PI); ctx.translate(-x - p.w / 2, -y - p.h / 2); }
    var moving = Math.abs(p.vx) > 20 && p.onGround, step = moving ? Math.floor(t * 10) % 2 : 0;
    ctx.fillStyle = '#2b2b2b';
    if (!p.onGround) { ctx.fillRect(x + 4, y + 22, 6, 7); ctx.fillRect(x + 12, y + 20, 6, 7); }
    else { ctx.fillRect(x + 4 + step * 2, y + 22, 6, 8); ctx.fillRect(x + 12 - step * 2, y + 22, 6, 8); }
    ctx.fillStyle = '#24577a'; rr(x + 2, y + 10, 18, 14, 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x + 8, y + 10); ctx.lineTo(x + 14, y + 10); ctx.lineTo(x + 11, y + 15); ctx.fill();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(x + 10, y + 12, 2, 7);
    ctx.fillStyle = '#6d4c2f'; ctx.fillRect(f > 0 ? x + 18 : x - 2, y + 16, 6, 6);           // briefcase
    ctx.fillStyle = '#f1c7a5'; ctx.beginPath(); ctx.arc(x + 11, y + 5, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3b22'; ctx.beginPath(); ctx.arc(x + 11, y + 3, 6.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillRect(f > 0 ? x + 13 : x + 7, y + 5, 2, 2);
    ctx.restore();
  }

  function drawFlag(f) {
    var x = f.col * T - camX;
    if (x < -40 || x > W + 40) return;
    ctx.fillStyle = '#666'; ctx.fillRect(x, 11 * T - 96, 3, 96);
    ctx.fillStyle = f.reached ? '#5fd3c6' : '#c9d3df';
    ctx.beginPath(); ctx.moveTo(x + 3, 11 * T - 96); ctx.lineTo(x + 40, 11 * T - 86); ctx.lineTo(x + 3, 11 * T - 76); ctx.fill();
    ctx.fillStyle = '#15212a'; ctx.font = '700 9px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('LISÄTALOUSARVIO', x - 30, 11 * T - 104);
  }

  function drawHouse() {
    var bx = 184 * T - camX, w = 14 * T, h = 200, y = 11 * T - h;
    if (bx > W || bx + w < 0) return;
    ctx.fillStyle = '#9c8b80'; ctx.fillRect(bx - 8, 11 * T - 14, w + 16, 14);
    ctx.fillStyle = '#b8a597'; ctx.fillRect(bx, y + 40, w, h - 54);
    ctx.fillStyle = '#a69385'; ctx.fillRect(bx + w * 0.1, y, w * 0.8, 44);
    ctx.fillStyle = '#958274'; ctx.fillRect(bx, y + 36, w, 8);
    for (var c = 0; c < 14; c++) {
      var cx = bx + 18 + c * ((w - 46) / 13);
      ctx.fillStyle = '#d3c6ba'; ctx.fillRect(cx, y + 50, 10, h - 64);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cx + 7, y + 50, 3, h - 64);
    }
    for (var k = 0; k < 9; k++) { ctx.fillStyle = '#7d6c61'; ctx.fillRect(bx + w * 0.14 + k * w * 0.08, y + 12, w * 0.04, 16); }
    var dx = DOOR_COL * T - camX;
    ctx.fillStyle = '#4a3a30'; rr(dx + 4, 11 * T - 70, 2 * T - 8, 56, 6); ctx.fill();
    ctx.fillStyle = '#f2b134'; ctx.fillRect(dx + T - 1, 11 * T - 44, 2, 6);
    ctx.fillStyle = '#fff'; ctx.font = '800 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('EDUSKUNTA', bx + w / 2, y + 28);
    ctx.fillStyle = '#666'; ctx.fillRect(bx + w / 2 - 1, y - 50, 3, 50);
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + w / 2 + 2, y - 50, 30, 18);
    ctx.fillStyle = '#1d4e8c'; ctx.fillRect(bx + w / 2 + 2, y - 43, 30, 5); ctx.fillRect(bx + w / 2 + 11, y - 50, 5, 18);
  }

  function drawHud() {
    ctx.fillStyle = 'rgba(13,27,42,0.75)'; ctx.fillRect(0, 0, W, 30);
    ctx.textBaseline = 'middle'; ctx.font = '700 14px ' + FONT;
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fb2c6'; ctx.fillText('VEROTULOT', 12, 15);
    ctx.fillStyle = '#f2b134'; ctx.fillText(score + ' M€', 104, 15);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('TUOTTAVUUSLOIKKA', W / 2, 15);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ff7b7b'; ctx.fillText(new Array(lives + 1).join('♥ ').trim() || '–', W - 12, 15);
    ctx.fillStyle = 'rgba(13,27,42,0.4)'; ctx.fillRect(0, 30, W, 3);
    ctx.fillStyle = '#5fd3c6'; ctx.fillRect(0, 30, W * Math.min(1, player.x / (DOOR_COL * T)), 3);
    if (toast) {
      ctx.globalAlpha = Math.min(1, toast.t / 0.4);
      ctx.font = '400 12px ' + FONT;
      var bw = Math.min(W - 40, Math.max(ctx.measureText(toast.sub).width, 200) + 36);
      var ty = H - 54;
      ctx.fillStyle = 'rgba(13,27,42,0.86)'; rr(W / 2 - bw / 2, ty, bw, 46, 8); ctx.fill();
      ctx.fillStyle = toast.color; ctx.fillRect(W / 2 - bw / 2, ty, 5, 46);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '700 14px ' + FONT; ctx.fillText(toast.title, W / 2, ty + 15);
      ctx.fillStyle = '#c9d3df'; ctx.font = '400 12px ' + FONT; ctx.fillText(toast.sub, W / 2, ty + 34);
      ctx.globalAlpha = 1;
    }
  }

  function overlay(title, sub, sub2) {
    ctx.fillStyle = 'rgba(13,27,42,0.86)'; ctx.fillRect(0, H / 2 - 64, W, 128);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 30px ' + FONT; ctx.fillText(title, W / 2, H / 2 - 20);
    ctx.fillStyle = '#c9d3df'; ctx.font = '400 15px ' + FONT; ctx.fillText(sub, W / 2, H / 2 + 14);
    if (sub2) { ctx.fillStyle = '#f2b134'; ctx.font = '600 13px ' + FONT; ctx.fillText(sub2, W / 2, H / 2 + 40); }
  }

  function draw() {
    drawBackground();
    var c0 = Math.max(0, Math.floor(camX / T)), c1 = Math.min(COLS - 1, Math.ceil((camX + W) / T));
    drawHouse();
    for (var r = 0; r < ROWS; r++)
      for (var c = c0; c <= c1; c++) if (map[r][c] !== EMPTY) drawTile(map[r][c], c, r, c * T - camX, r * T);
    flags.forEach(drawFlag);
    springs.forEach(function (s) { if (s.x - camX > -40 && s.x - camX < W + 40) drawSpring(s); });
    coins.forEach(function (cn) { if (!cn.taken && cn.x - camX > -20 && cn.x - camX < W + 20) drawCoin(cn); });
    enemies.forEach(function (e) {
      if (e.state === 'gone' || e.x - camX < -40 || e.x - camX > W + 40) return;
      if (e.type === 'turtle') drawTurtle(e); else drawSy(e);
    });
    scissors.forEach(drawScissors);
    drawPlayer();
    drawVm();
    ctx.fillStyle = '#fff'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    popups.forEach(function (q) { ctx.globalAlpha = Math.min(1, q.t / 0.3); ctx.fillText(q.text, q.x - camX, q.y); });
    ctx.globalAlpha = 1;
    drawHud();
    if (state === 'idle') overlay('Tuottavuusloikka', 'Hyppää veronmaksajana eduskuntaan asti.', EMBED ? 'Napauta kenttää aloittaaksesi' : 'Paina Aloita');
    else if (state === 'pause') overlay('Tauko', 'Loikka odottaa. Jatka napista tai P:llä.');
    else if (state === 'over' && result) overlay(result.title, result.sub, 'Ennätys ' + best + ' M€' + (EMBED ? ' · napauta uudelleen' : ''));
  }

  function hud() {
    scoreEl.textContent = score + ' M€';
    livesEl.textContent = new Array(lives + 1).join('♥ ').trim() || '–';
    bestEl.textContent = best + ' M€';
  }

  var hudTimer = 0;
  function loop(now) {
    if (state !== 'run' && state !== 'dying') return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    acc += dt;
    while (acc >= STEP && (state === 'run' || state === 'dying')) { update(STEP); acc -= STEP; }
    if (state === 'over') return;
    draw();
    hudTimer += dt; if (hudTimer > 0.2) { hudTimer = 0; hud(); }
    requestAnimationFrame(loop);
  }

  // ---------- layout ----------
  function resize() {
    var avail;
    if (EMBED) {
      // standalone embed (X player card): fill the window, leaving room for the top bar
      var bar = root.querySelector('.loikka-bar');
      avail = Math.max(200, Math.min(window.innerWidth, (window.innerHeight - (bar ? bar.offsetHeight : 0)) * W / H));
    } else {
      avail = Math.max(240, Math.min(root.querySelector('.loikka-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    }
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ' ': 'jump', ArrowUp: 'jump', w: 'jump', W: 'jump', z: 'jump', Z: 'jump' };
  function press(k) { if (k === 'jump' && !keys.jump && player) player.jbuf = 0.12; keys[k] = true; }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'm' || e.key === 'M') && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) {
      setSound(!soundOn); if (state === 'run' || state === 'pause' || state === 'dying') e.preventDefault(); return;
    }
    if (state !== 'run' && state !== 'pause' && state !== 'dying') return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { togglePause(); e.preventDefault(); return; }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); if (!e.repeat) press(k);
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });
  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    b.addEventListener('pointerdown', function (e) { press(k); e.preventDefault(); });
    var off = function () { keys[k] = false; };
    b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.coin(); });
  startBtn.addEventListener('click', function () {
    audio();
    if (state === 'run' || state === 'pause') togglePause(); else if (state !== 'dying') start();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () {
    if (state !== 'run' && state !== 'pause' && state !== 'dying' && performance.now() - endT > 700) { start(); canvas.focus({ preventScroll: true }); }
  });

  // Test hook, only active with #loikka-debug in the URL
  if (location.hash === '#loikka-debug') {
    window.loikkaDebug = {
      info: function () {
        return { state: state, x: Math.round(player.x), y: Math.round(player.y), col: Math.floor(player.x / T), onGround: player.onGround,
          score: score, lives: lives, toast: toast && toast.title, vm: { active: vm.active, defeated: vm.defeated, x: Math.round(vm.x), y: Math.round(vm.y) },
          enemies: enemies.filter(function (e) { return e.state !== 'gone'; }).length, scissors: scissors.length, result: result };
      },
      keys: keys, press: press,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n && (state === 'run' || state === 'dying'); i++) update(STEP); draw(); hud(); return this.info(); },
      teleport: function (col, row) { player.x = col * T; player.y = (row || 10) * T - 30 + T; player.vx = 0; player.vy = 0; camX = Math.max(0, Math.min(player.x - W * 0.4, COLS * T - W)); },
      set: function (o) { if ('lives' in o) lives = o.lives; if ('state' in o) state = o.state; if ('inv' in o) player.inv = o.inv; if ('score' in o) score = o.score; },
      enemies: function () { return enemies.map(function (e) { return { type: e.type, label: e.label, state: e.state, x: Math.round(e.x), y: Math.round(e.y), col: Math.floor(e.x / T) }; }); },
      tile: function (c, r) { return map[r][c]; },
      draw: function () { draw(); }, canvas: canvas, sfx: sfx, sound: function () { return { on: soundOn, ctx: AC && AC.state }; }
    };
  }

  reset(); state = 'idle';
  window.addEventListener('resize', resize);
  setSound(soundOn); resize(); hud();
})();
