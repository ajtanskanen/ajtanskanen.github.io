/* Sävelmeteorit: a drift-and-shoot space game with music. The ship turns, thrusts and fires in a
   wrap-around field of dissonance boulders that split into smaller ones when hit. Every hit plays a
   note from the song's pentatonic scale, so the shooting always sounds like music, and a drum
   groove keeps the beat. Shots fired on the beat turn gold and score double. Each wave is a new
   song in a new key and a faster tempo. Ear defenders work as a shield, an earworm flies past
   firing notes, and gold records refill the shield. All graphics and sounds are made here. */
(function () {
  'use strict';

  var root = document.getElementById('savelmeteorit');
  if (!root) return;

  var W = 720, H = 480;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var canvas = root.querySelector('canvas.vmi-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.smet-start'), soundBtn = root.querySelector('.smet-sound');
  var scoreEl = root.querySelector('.smet-score'), songEl = root.querySelector('.smet-song');
  var bpmEl = root.querySelector('.smet-bpm'), streakEl = root.querySelector('.smet-streak');
  var livesEl = root.querySelector('.smet-lives'), bufEl = root.querySelector('.smet-buffer');
  var bestEl = root.querySelector('.smet-best'), msgEl = root.querySelector('.vmi-msg');

  // songs: key name, root note (MIDI), scale (semitones), groove
  var SONGS = [
    { key: 'A-molli', root: 57, scale: [0, 3, 5, 7, 10], style: 'Rock' },
    { key: 'C-duuri', root: 60, scale: [0, 2, 4, 7, 9], style: 'Pop' },
    { key: 'E-molli', root: 52, scale: [0, 3, 5, 7, 10], style: 'Metalli' },
    { key: 'G-duuri', root: 55, scale: [0, 2, 4, 7, 9], style: 'Iskelmä' },
    { key: 'D-molli', root: 50, scale: [0, 3, 5, 7, 10], style: 'Tango' },
    { key: 'F-duuri', root: 53, scale: [0, 2, 4, 7, 9], style: 'Disko' },
    { key: 'B-molli', root: 59, scale: [0, 3, 5, 7, 10], style: 'Jazz' },
    { key: 'D-duuri', root: 62, scale: [0, 2, 4, 7, 9], style: 'Humppa' }
  ];
  var BPM0 = 92, BPM_STEP = 7, BPM_MAX = 176;

  // boulder sizes: 3 = big, 2 = medium, 1 = small
  var ROCK = {
    3: { r: 44, pts: 20, color: '#ff6fb5', label: '♯♭', name: 'Riitasointu', oct: 0 },
    2: { r: 25, pts: 50, color: '#b388ff', label: '♭', name: 'Särö', oct: 1 },
    1: { r: 13, pts: 100, color: '#5ee7ff', label: '♪', name: 'Kohina', oct: 2 }
  };
  var SHIP_R = 11, MAX_SHOTS = 5, SHOT_V = 500, SHOT_LIFE = 0.85, FIRE_GAP = 0.17;
  var TURN = 4.2, THRUST = 270, DRAG = 0.55, VMAX = 330;
  var EXTRA_LIFE = 10000, DISC_P = 0.12, DISC_PTS = 250, BEAT_WIN = 0.13;

  var scale = 1;
  function resize() {
    var avail = Math.max(260, Math.min(root.querySelector('.vmi-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    scale = avail / W;
    var dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr);
    canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- state ----------
  var ship, shots, rocks, worm, wShots, discs, parts, popups, rings;
  var score = 0, wave = 1, lives = 3, nextLife = EXTRA_LIFE, buffer = 1, state = 'idle', streak = 0, bestStreak = 0;
  var fireT = 0, wormT = 0, waveT = 0, respawnT = 0, keys = {}, last = 0, t = 0, best = 0, shake = 0, endT = 0;
  var beatT = 0, beatN = 0, pulse = 0, noteI = 0;
  try { best = parseInt(localStorage.getItem('smet-best') || '0', 10) || 0; } catch (e) {}

  var stars = [];
  (function () { var s = 11; function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < 100; i++) stars.push({ x: rnd() * W, y: rnd() * H, b: 0.25 + rnd() * 0.75, tw: rnd() * 6 }); })();

  function song() { return SONGS[(wave - 1) % SONGS.length]; }
  function bpm() { return Math.min(BPM_MAX, BPM0 + (wave - 1) * BPM_STEP); }
  function beatLen() { return 60 / bpm(); }
  function onBeat() { var p = (beatT % beatLen()) / beatLen(); return p < BEAT_WIN || p > 1 - BEAT_WIN * 0.6; }
  function wrap(o) {
    if (o.x < -o.r) o.x += W + 2 * o.r; else if (o.x > W + o.r) o.x -= W + 2 * o.r;
    if (o.y < -o.r) o.y += H + 2 * o.r; else if (o.y > H + o.r) o.y -= H + 2 * o.r;
  }
  function dist2(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }
  function hit(a, ar, b, br) { var r = ar + br; return dist2(a, b) < r * r; }

  function makeRock(size, x, y, speedMul) {
    var R = ROCK[size], n = 12, shape = [];
    for (var i = 0; i < n; i++) shape.push(0.74 + Math.random() * 0.32);
    var a = Math.random() * Math.PI * 2, v = (28 + Math.random() * 38) * (4 - size) * 0.55 + 22;
    v *= speedMul || 1;
    return { x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R.r, size: size, rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 1.2, shape: shape };
  }
  function speedMul() { return 0.85 + (bpm() - BPM0) * 0.006 + Math.min(wave - 1, 12) * 0.02; }

  function newWave() {
    rocks = []; shots = []; wShots = []; discs = []; worm = null; rings = [];
    var n = Math.min(10, 3 + Math.ceil(wave / 2));
    for (var i = 0; i < n; i++) {
      var x, y, tries = 0;
      do { x = Math.random() * W; y = Math.random() * H; tries++; }
      while (tries < 40 && ((x - W / 2) * (x - W / 2) + (y - H / 2) * (y - H / 2)) < 170 * 170);
      rocks.push(makeRock(3, x, y, speedMul()));
    }
    wormT = Math.max(9, 22 - wave) + Math.random() * 6;
    beatT = 0; beatN = -1;
    msg('Kappale ' + wave + ': ' + song().style + ', ' + song().key + ', ' + bpm() + ' BPM. Ammu tahtiin!');
    hud();
  }

  function newShip() { ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, r: SHIP_R, inv: 2.2, thrust: false, shield: false }; }

  function start() {
    audio();
    score = 0; wave = 1; lives = 3; nextLife = EXTRA_LIFE; buffer = 1; t = 0; streak = 0; bestStreak = 0;
    parts = []; popups = []; newShip(); newWave(); waveT = 0; respawnT = 0;
    state = 'run'; startBtn.textContent = 'Tauko';
    last = performance.now(); hud();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === 'run') { state = 'pause'; startBtn.textContent = 'Jatka'; stopHum(); draw(); }
    else if (state === 'pause') { state = 'run'; startBtn.textContent = 'Tauko'; if (worm) startHum(); last = performance.now(); requestAnimationFrame(loop); }
  }

  function end() {
    state = 'over'; endT = performance.now(); startBtn.textContent = 'Uusi peli'; stopHum();
    if (score > best) { best = score; try { localStorage.setItem('smet-best', String(best)); } catch (e) {} }
    msg('Keikka päättyi kappaleessa ' + wave + '. Pisteet ' + score + ', pisin tahtiputki ' + bestStreak + '.');
    hud(); draw();
    [0, 3, 2, 0].forEach(function (d, i) { setTimeout(function () { note(song().root - 12 + song().scale[d], 0.5, 'triangle', 0.06); }, i * 220); });
  }

  function msg(s) { msgEl.textContent = s; }
  function hud() {
    if (scoreEl) scoreEl.textContent = score;
    if (songEl) songEl.textContent = wave + ' · ' + song().key;
    if (bpmEl) bpmEl.textContent = bpm();
    if (streakEl) streakEl.textContent = streak;
    if (livesEl) livesEl.textContent = lives > 0 ? new Array(lives + 1).join('▲ ').trim() : '–';
    if (bufEl) bufEl.textContent = Math.round(buffer * 100) + ' %';
    if (bestEl) bestEl.textContent = best;
  }
  function addScore(n, x, y, gold) {
    score += n;
    if (x !== undefined) popups.push({ x: x, y: y, s: '+' + n, life: 0.8, gold: !!gold });
    if (score >= nextLife) {
      nextLife += EXTRA_LIFE; lives++; msg('Lisäalus! Yleisö huutaa encorea.');
      arp([0, 2, 4], 0.09);
    }
    hud();
  }
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = speed * (0.25 + Math.random() * 0.75), life = 0.4 + Math.random() * 0.6;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life, max: life, color: color, size: 1.2 + Math.random() * 2 });
    }
  }

  // ---------- sound ----------
  var AC = null, soundOn = true, hum = null, master = null;
  try { soundOn = localStorage.getItem('smet-sound') !== '0'; } catch (e) {}
  function audio() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (C) { try { AC = new C(); master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination); } catch (e) {} }
    }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function midiF(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tone(freq, dur, type, vol, slideTo, when) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), now = a.currentTime + (when || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol || 0.04, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(master); o.start(now); o.stop(now + dur + 0.03);
  }
  function note(m, dur, type, vol) {
    // a plucked note: main tone plus a quiet octave for shine
    tone(midiF(m), dur, type || 'triangle', vol || 0.07);
    tone(midiF(m + 12), dur * 0.6, 'sine', (vol || 0.07) * 0.35);
  }
  function scaleNote(deg) {
    var s = song(), n = s.scale.length, o = Math.floor(deg / n), d = ((deg % n) + n) % n;
    return s.root + o * 12 + s.scale[d];
  }
  function arp(degs, gap) { degs.forEach(function (d, i) { setTimeout(function () { note(scaleNote(d + 5), 0.25, 'square', 0.035); }, i * gap * 1000); }); }
  function noise(dur, vol, lp, hp) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || lp || 1200;
    s.buffer = b; g.gain.value = vol || 0.12; s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  function kick() { tone(120, 0.18, 'sine', 0.16, 42); }
  function snare() { noise(0.14, 0.07, 0, 1600); tone(190, 0.08, 'triangle', 0.03, 120); }
  function hat() { noise(0.04, 0.035, 0, 7000); }
  function bass(deg) { tone(midiF(scaleNote(deg) - 24), beatLen() * 0.9, 'sawtooth', 0.03); }
  // one bar of groove per song style: beat 0..3, half beats as .5
  function groove(n, half) {
    var st = song().style, b = n % 4, bar = Math.floor(n / 4) % 4;
    var bl = [0, 0, 3, 2][bar];
    if (st === 'Humppa' || st === 'Iskelmä') {
      if (!half) { if (b % 2 === 0) { kick(); bass(bl + (b === 2 ? 2 : 0)); } else snare(); }
      else hat();
    } else if (st === 'Tango') {
      if (!half) { if (b !== 3) kick(); if (b === 0 || b === 2) bass(bl); if (b === 3) snare(); }
      else if (b === 1) tone(midiF(scaleNote(bl + 2) - 12), 0.12, 'square', 0.02);
    } else if (st === 'Disko') {
      if (!half) { kick(); if (b % 2 === 1) snare(); bass(bl); } else { hat(); bass(bl + 5); }
    } else if (st === 'Jazz') {
      if (!half) { if (b === 0 || b === 2) bass(bl + b); else bass(bl + b + 1); hat(); if (b % 2 === 1) noise(0.05, 0.02, 0, 5000); }
    } else if (st === 'Metalli') {
      if (!half) { kick(); if (b % 2 === 1) snare(); tone(midiF(scaleNote(bl) - 12), beatLen() * 0.4, 'sawtooth', 0.025); }
      else { kick(); tone(midiF(scaleNote(bl) - 12), beatLen() * 0.4, 'sawtooth', 0.02); }
    } else { // rock and pop
      if (!half) { if (b % 2 === 0) kick(); else snare(); hat(); bass(bl); }
      else { hat(); if (b === 3 && st === 'Rock') kick(); }
    }
  }
  function startHum() {
    if (!soundOn || hum) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    o.type = 'triangle'; o.frequency.value = midiF(scaleNote(worm && worm.small ? 12 : 7));
    lfo.frequency.value = 5; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.value = 0.018; o.connect(g); g.connect(master); o.start(); lfo.start();
    hum = { o: o, l: lfo };
  }
  function stopHum() { if (hum) { try { hum.o.stop(); hum.l.stop(); } catch (e) {} hum = null; } }
  function setSound(on) {
    soundOn = on; if (!on) stopHum(); else if (worm && state === 'run') startHum();
    try { localStorage.setItem('smet-sound', on ? '1' : '0'); } catch (e) {}
    if (soundBtn) soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni';
  }
  var thrustBeat = 0;

  // ---------- update ----------
  function loop(now) {
    if (state !== 'run') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    if (state === 'run') requestAnimationFrame(loop);
  }

  function splitRock(i, byPlayer, gold) {
    var r = rocks[i]; rocks.splice(i, 1);
    burst(r.x, r.y, ROCK[r.size].color, 6 + r.size * 5, 60 + r.size * 30);
    rings.push({ x: r.x, y: r.y, r: r.r * 0.6, life: 0.5, max: 0.5, color: gold ? '#ffd166' : ROCK[r.size].color });
    // the note: bigger boulders play lower, the melody walks up and down the scale
    noteI += Math.random() < 0.5 ? 1 : -1; if (Math.random() < 0.25) noteI += 2;
    noteI = Math.max(-2, Math.min(6, noteI));
    var deg = noteI + ROCK[r.size].oct * 3 + (gold ? 5 : 0);
    note(scaleNote(deg), 0.3 + r.size * 0.12, gold ? 'square' : 'triangle', gold ? 0.05 : 0.07);
    if (r.size === 3) noise(0.2, 0.06, 500);
    if (byPlayer) addScore(ROCK[r.size].pts * (gold ? 2 : 1), r.x, r.y, gold);
    if (r.size > 1) {
      for (var k = 0; k < 2; k++) {
        var c = makeRock(r.size - 1, r.x, r.y, speedMul() * 1.1);
        c.vx += r.vx * 0.4; c.vy += r.vy * 0.4; rocks.push(c);
      }
    } else if (byPlayer && Math.random() < DISC_P) {
      discs.push({ x: r.x, y: r.y, vx: r.vx * 0.3, vy: r.vy * 0.3, r: 10, life: 7 });
    }
  }

  function loseShip() {
    burst(ship.x, ship.y, '#e8f1ff', 40, 160); burst(ship.x, ship.y, '#ffd166', 20, 110);
    noise(0.7, 0.2, 700); tone(330, 0.7, 'sawtooth', 0.05, 60); shake = 0.5;
    lives--; streak = 0; hud(); ship = null;
    if (lives <= 0) { respawnT = 1.4; msg('Viimeinenkin alus meni. Valot sammuvat.'); }
    else { respawnT = 1.6; msg('Osuma! Aluksia jäljellä ' + lives + '.'); }
  }

  function spawnWorm() {
    var small = wave >= 4 && Math.random() < Math.min(0.75, 0.2 + wave * 0.05);
    var left = Math.random() < 0.5;
    worm = { x: left ? -30 : W + 30, y: 50 + Math.random() * (H - 100), vx: (left ? 1 : -1) * (small ? 120 : 85), vy: 0,
      small: small, r: small ? 13 : 22, fireT: 1, turnT: 1.2 };
    startHum();
    msg(small ? 'Hittikorvamato tähtää suoraan alukseen!' : 'Korvamato lentää ohi ja hokee samaa kertosäettä.');
  }

  function update(dt) {
    t += dt; if (shake > 0) shake = Math.max(0, shake - dt);
    fireT = Math.max(0, fireT - dt); pulse = Math.max(0, pulse - dt * 3.5);

    // the beat
    beatT += dt;
    var half = Math.floor(beatT / (beatLen() / 2));
    if (half !== beatN) {
      beatN = half;
      var isBeat = half % 2 === 0;
      if (isBeat) pulse = 1;
      groove(Math.floor(half / 2), !isBeat);
    }

    // ship
    if (ship) {
      if (keys.left) ship.a -= TURN * dt;
      if (keys.right) ship.a += TURN * dt;
      ship.thrust = !!keys.up;
      if (ship.thrust) {
        ship.vx += Math.cos(ship.a) * THRUST * dt; ship.vy += Math.sin(ship.a) * THRUST * dt;
        if (Math.random() < 0.7) parts.push({ x: ship.x - Math.cos(ship.a) * 12, y: ship.y - Math.sin(ship.a) * 12,
          vx: -Math.cos(ship.a + (Math.random() - 0.5) * 0.6) * 120 + ship.vx, vy: -Math.sin(ship.a + (Math.random() - 0.5) * 0.6) * 120 + ship.vy,
          life: 0.25, max: 0.25, color: '#ff6fb5', size: 1.6 });
        thrustBeat -= dt; if (thrustBeat <= 0) { noise(0.08, 0.02, 400); thrustBeat = 0.09; }
      }
      var damp = Math.exp(-DRAG * dt); ship.vx *= damp; ship.vy *= damp;
      var sp = Math.hypot(ship.vx, ship.vy); if (sp > VMAX) { ship.vx *= VMAX / sp; ship.vy *= VMAX / sp; }
      ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);
      if (ship.inv > 0) ship.inv -= dt;
      ship.shield = !!keys.down && buffer > 0.02;
      if (ship.shield) buffer = Math.max(0, buffer - 0.42 * dt);
      else buffer = Math.min(1, buffer + 0.07 * dt);
      if (keys.fire && fireT <= 0 && shots.length < MAX_SHOTS) {
        var gold = onBeat();
        shots.push({ x: ship.x + Math.cos(ship.a) * 14, y: ship.y + Math.sin(ship.a) * 14,
          vx: Math.cos(ship.a) * SHOT_V + ship.vx, vy: Math.sin(ship.a) * SHOT_V + ship.vy, r: gold ? 3 : 2, life: SHOT_LIFE, gold: gold });
        fireT = FIRE_GAP;
        if (gold) tone(midiF(scaleNote(10)), 0.06, 'square', 0.022); else tone(1200, 0.04, 'square', 0.012, 600);
      }
    } else if (respawnT > 0) {
      respawnT -= dt;
      if (respawnT <= 0) {
        if (lives <= 0) { end(); return; }
        var safe = rocks.every(function (r) { return dist2(r, { x: W / 2, y: H / 2 }) > Math.pow(r.r + 80, 2); }) && !worm;
        if (safe) { newShip(); buffer = Math.max(buffer, 0.5); msg('Uusi alus lavalle.'); } else respawnT = 0.25;
      }
    }

    var i, s, j;
    for (i = shots.length - 1; i >= 0; i--) {
      s = shots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; wrap(s);
      if (s.life <= 0) shots.splice(i, 1);
    }
    for (i = wShots.length - 1; i >= 0; i--) {
      s = wShots[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; s.rot += dt * 3; wrap(s);
      if (s.life <= 0) wShots.splice(i, 1);
    }
    rocks.forEach(function (r) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r); });

    for (i = discs.length - 1; i >= 0; i--) {
      var c = discs[i]; c.x += c.vx * dt; c.y += c.vy * dt; c.life -= dt; wrap(c);
      if (c.life <= 0) { discs.splice(i, 1); continue; }
      if (ship && hit(c, c.r, ship, ship.r + 4)) {
        discs.splice(i, 1); buffer = Math.min(1, buffer + 0.35); addScore(DISC_PTS, c.x, c.y, true);
        msg('Kultalevy! Kuulosuojaimet latautuivat.'); arp([0, 2, 4, 7], 0.07);
      }
    }

    // earworm
    if (!worm && ship) { wormT -= dt; if (wormT <= 0 && rocks.length) spawnWorm(); }
    if (worm) {
      var u = worm; u.x += u.vx * dt; u.y += u.vy * dt + Math.sin(t * 4) * 30 * dt;
      u.turnT -= dt; if (u.turnT <= 0) { u.vy = (Math.random() - 0.5) * 140; u.turnT = 0.8 + Math.random() * 1.2; }
      if (u.y < 30) u.vy = Math.abs(u.vy); if (u.y > H - 30) u.vy = -Math.abs(u.vy);
      u.fireT -= dt;
      if (u.fireT <= 0 && ship) {
        var a;
        if (u.small) a = Math.atan2(ship.y - u.y, ship.x - u.x) + (Math.random() - 0.5) * Math.max(0.08, 0.5 - wave * 0.03);
        else a = Math.random() * Math.PI * 2;
        wShots.push({ x: u.x, y: u.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 5, life: 1.6, rot: 0 });
        u.fireT = u.small ? 0.9 : 1.3; tone(midiF(scaleNote(u.small ? 9 : 7)), 0.12, 'triangle', 0.03);
      }
      if (u.x < -40 || u.x > W + 40) { worm = null; stopHum(); wormT = Math.max(7, 18 - wave) + Math.random() * 6; }
    }

    // collisions: shots vs rocks and earworm
    for (i = shots.length - 1; i >= 0; i--) {
      s = shots[i]; var used = false;
      for (j = rocks.length - 1; j >= 0; j--) {
        if (hit(s, s.r, rocks[j], rocks[j].r * 0.92)) {
          if (s.gold) { streak++; if (streak > bestStreak) bestStreak = streak; } else streak = 0;
          splitRock(j, true, s.gold); used = true; break;
        }
      }
      if (!used && worm && hit(s, s.r, worm, worm.r)) {
        var pts = (worm.small ? 1000 : 200) * (s.gold ? 2 : 1);
        burst(worm.x, worm.y, '#7dff9b', 30, 150); arp([4, 2, 0], 0.06);
        addScore(pts, worm.x, worm.y, s.gold);
        msg(worm.small ? 'Hittikorvamato hiljeni: ' + pts + ' pistettä.' : 'Korvamato vaikeni vihdoin: ' + pts + ' pistettä.');
        worm = null; stopHum(); wormT = Math.max(7, 18 - wave) + Math.random() * 6; used = true;
      }
      if (used) shots.splice(i, 1);
    }
    if (worm) {
      for (j = rocks.length - 1; j >= 0; j--) {
        if (hit(worm, worm.r, rocks[j], rocks[j].r * 0.9)) {
          burst(worm.x, worm.y, '#7dff9b', 24, 130); splitRock(j, false);
          worm = null; stopHum(); wormT = Math.max(7, 18 - wave) + Math.random() * 6; break;
        }
      }
    }
    if (ship) {
      var shieldR = ship.r + 12;
      for (j = rocks.length - 1; j >= 0; j--) {
        var rk = rocks[j];
        if (ship.shield && hit(ship, shieldR, rk, rk.r * 0.9)) {
          buffer = Math.max(0, buffer - 0.12 * rk.size); splitRock(j, true); hud();
          continue;
        }
        if (ship.inv <= 0 && hit(ship, ship.r * 0.85, rk, rk.r * 0.88)) { splitRock(j, true); loseShip(); break; }
      }
    }
    if (ship) {
      for (i = wShots.length - 1; i >= 0; i--) {
        s = wShots[i];
        if (ship.shield && hit(ship, ship.r + 12, s, s.r)) { wShots.splice(i, 1); buffer = Math.max(0, buffer - 0.08); burst(s.x, s.y, '#fdfefe', 8, 60); continue; }
        if (ship.inv <= 0 && hit(ship, ship.r * 0.85, s, s.r)) { wShots.splice(i, 1); loseShip(); break; }
      }
    }
    if (ship && worm && ship.inv <= 0 && !ship.shield && hit(ship, ship.r, worm, worm.r)) {
      burst(worm.x, worm.y, '#7dff9b', 24, 130); addScore(worm.small ? 1000 : 200, worm.x, worm.y);
      worm = null; stopHum(); wormT = 15; loseShip();
    }

    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985; p.life -= dt;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 22 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
    for (i = rings.length - 1; i >= 0; i--) { rings[i].life -= dt; rings[i].r += 90 * dt; if (rings[i].life <= 0) rings.splice(i, 1); }

    if (!rocks.length && !worm && state === 'run') {
      if (waveT <= 0) {
        waveT = 2.4;
        msg('Kappale ' + wave + ' soitettu! Yleisö taputtaa.');
        arp([0, 2, 4, 5, 7], 0.08);
      } else {
        waveT -= dt;
        if (waveT <= 0) { wave++; newWave(); if (ship) ship.inv = Math.max(ship.inv, 1.2); }
      }
    }
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hud();
  }

  // ---------- drawing ----------
  function glow(c, b) { ctx.shadowColor = c; ctx.shadowBlur = b; }
  function noGlow() { ctx.shadowBlur = 0; }
  function text(s, x, y, size, color, align, weight) {
    ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }
  function drawWrapped(o, fn) {
    var xs = [0], ys = [0];
    if (o.x < o.r) xs.push(W); else if (o.x > W - o.r) xs.push(-W);
    if (o.y < o.r) ys.push(H); else if (o.y > H - o.r) ys.push(-H);
    xs.forEach(function (dx) { ys.forEach(function (dy) { fn(o.x + dx, o.y + dy); }); });
  }

  function drawRock(r) {
    var R = ROCK[r.size], k = 1 + pulse * 0.05;
    drawWrapped(r, function (x, y) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(r.rot); ctx.scale(k, k);
      ctx.beginPath();
      for (var i = 0; i < r.shape.length; i++) {
        var a = i / r.shape.length * Math.PI * 2, rr = r.r * r.shape[i];
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(22,12,40,0.88)'; ctx.fill();
      glow(R.color, 8 + pulse * 10); ctx.strokeStyle = R.color; ctx.lineWidth = 2; ctx.stroke(); noGlow();
      // staff lines across the boulder
      ctx.save(); ctx.clip();
      ctx.strokeStyle = R.color; ctx.globalAlpha = 0.22; ctx.lineWidth = 1;
      for (var l = -2; l <= 2; l++) { ctx.beginPath(); ctx.moveTo(-r.r, l * r.r * 0.22); ctx.lineTo(r.r, l * r.r * 0.22); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.rotate(-r.rot);
      text(R.label, 0, 1, r.size === 3 ? 20 : r.size === 2 ? 16 : 12, R.color, 'center', 800);
      ctx.restore();
    });
  }

  function drawShip(s) {
    if (s.inv > 0 && Math.floor(t * 10) % 2 === 0) return;
    drawWrapped(s, function (x, y) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(s.a);
      if (s.thrust) {
        var f = 10 + Math.random() * 8;
        ctx.beginPath(); ctx.moveTo(-8, -5); ctx.lineTo(-8 - f, 0); ctx.lineTo(-8, 5);
        glow('#ff6fb5', 12); ctx.strokeStyle = '#ff6fb5'; ctx.lineWidth = 2; ctx.stroke(); noGlow();
      }
      // a guitar-pick shaped ship
      ctx.beginPath(); ctx.moveTo(16, 0);
      ctx.quadraticCurveTo(-2, -15, -10, -9); ctx.quadraticCurveTo(-14, 0, -10, 9); ctx.quadraticCurveTo(-2, 15, 16, 0);
      ctx.fillStyle = 'rgba(40,30,8,0.92)'; ctx.fill();
      glow('#ffd166', 12); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2; ctx.stroke(); noGlow();
      ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-6, -3); ctx.lineTo(8, -1); ctx.moveTo(-6, 3); ctx.lineTo(8, 1); ctx.stroke();
      ctx.restore();
      if (s.shield) {
        // ear defenders: two cups and a band
        var pa = 0.6 + 0.3 * Math.sin(t * 18);
        ctx.beginPath(); ctx.arc(x, y, s.r + 12, 0, Math.PI * 2);
        glow('#5ee7ff', 16); ctx.strokeStyle = 'rgba(94,231,255,' + pa + ')'; ctx.lineWidth = 2.5; ctx.stroke(); noGlow();
        ctx.fillStyle = 'rgba(94,231,255,0.08)'; ctx.fill();
        ctx.fillStyle = 'rgba(94,231,255,0.7)';
        ctx.beginPath(); ctx.ellipse(x - s.r - 12, y, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + s.r + 12, y, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function drawWorm(u) {
    var k = u.small ? 0.6 : 1, dir = u.vx > 0 ? 1 : -1;
    ctx.save(); ctx.translate(u.x, u.y); ctx.scale(k, k);
    glow('#7dff9b', 12);
    for (var i = 4; i >= 0; i--) {
      var sx = -dir * i * 9, sy = Math.sin(t * 8 - i * 0.9) * 5;
      ctx.beginPath(); ctx.arc(sx, sy, i === 0 ? 10 : 8 - i * 0.6, 0, Math.PI * 2);
      ctx.fillStyle = i === 0 ? '#7dff9b' : 'rgba(125,255,155,' + (0.85 - i * 0.12) + ')'; ctx.fill();
    }
    noGlow();
    // headphones and eyes
    ctx.strokeStyle = '#1b1030'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, Math.sin(t * 8) * 5, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#1b1030';
    ctx.beginPath(); ctx.arc(dir * 4, Math.sin(t * 8) * 5 - 2, 2, 0, 7); ctx.fill();
    ctx.restore();
    text(u.small ? 'HITTIMATO' : 'KORVAMATO', u.x - dir * 14 * k, u.y + (u.small ? 15 : 22), u.small ? 8 : 9, '#7dff9b', 'center', 800);
  }

  function drawNote(s) {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(s.rot) * 0.4);
    glow('#7dff9b', 8); ctx.fillStyle = '#c8ffd6'; ctx.strokeStyle = '#c8ffd6'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(-2, 3, 4, 3, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(1.6, 2); ctx.lineTo(1.6, -8); ctx.quadraticCurveTo(5, -5, 6, -2); ctx.stroke();
    noGlow(); ctx.restore();
  }

  function drawDisc(c) {
    if (c.life < 2 && Math.floor(t * 8) % 2 === 0) return;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(t * 4);
    glow('#ffd166', 14);
    ctx.beginPath(); ctx.arc(0, 0, c.r, 0, Math.PI * 2); ctx.fillStyle = '#ffd166'; ctx.fill(); noGlow();
    ctx.strokeStyle = 'rgba(120,80,0,0.6)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.arc(0, 0, c.r * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, c.r * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff6fb5'; ctx.beginPath(); ctx.arc(0, 0, c.r * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1030'; ctx.beginPath(); ctx.arc(0, 0, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-c.r * 0.7, -1, c.r * 0.35, 2);
    ctx.restore();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120a2a'); g.addColorStop(1, '#05040e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    stars.forEach(function (s) {
      var a = s.b * (0.6 + 0.4 * Math.sin(t * 1.5 + s.tw)) * (0.8 + pulse * 0.4);
      ctx.fillStyle = 'rgba(230,220,255,' + Math.min(1, a) + ')'; ctx.fillRect(s.x, s.y, s.b > 0.8 ? 2 : 1.2, s.b > 0.8 ? 2 : 1.2);
    });
    // equaliser at the bottom, pumping with the beat
    var n = 36, bw = W / n;
    for (var i = 0; i < n; i++) {
      var hgt = (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + t * 2.1) * Math.cos(i * 0.6 - t * 1.3))) * (26 + pulse * 34);
      var hue = 280 + i * 2;
      ctx.fillStyle = 'hsla(' + hue + ',90%,65%,' + (0.10 + pulse * 0.10) + ')';
      ctx.fillRect(i * bw + 2, H - hgt, bw - 4, hgt);
    }
    // a big vinyl moon
    ctx.save(); ctx.translate(W * 0.84, H * 0.21); ctx.rotate(t * 0.5);
    ctx.fillStyle = '#17102b'; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(179,136,255,0.28)'; ctx.lineWidth = 1;
    for (var rr = 12; rr < 34; rr += 4) { ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,111,181,0.55)'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(-30, -1, 16, 2);
    ctx.restore();
  }

  function drawHudBar() {
    var x = 14, y = H - 22, w = 120;
    text('KUULOSUOJAIMET', x, y - 14, 9, '#5ee7ff', 'left', 800);
    ctx.strokeStyle = 'rgba(94,231,255,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x, y - 4, w, 8);
    ctx.fillStyle = buffer > 0.25 ? '#5ee7ff' : '#ff5e57'; ctx.fillRect(x + 1, y - 3, (w - 2) * buffer, 6);
    text('Kappale ' + wave, 14, 20, 18, '#fdfefe', 'left', 800);
    text(song().style + ' · ' + song().key + ' · ' + bpm() + ' BPM', 14, 40, 11, '#c9c3df', 'left', 500);
    text(String(score), W - 14, 20, 20, '#fdfefe', 'right', 800);
    for (var i = 0; i < Math.min(lives, 6); i++) {
      ctx.save(); ctx.translate(W - 22 - i * 18, 42); ctx.rotate(-Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(-1, -8, -6, -5); ctx.quadraticCurveTo(-8, 0, -6, 5); ctx.quadraticCurveTo(-1, 8, 8, 0);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    }
    // beat light and streak
    var bx = W / 2, on = onBeat();
    ctx.beginPath(); ctx.arc(bx, 20, 6 + pulse * 3, 0, Math.PI * 2);
    if (on) glow('#ffd166', 14);
    ctx.fillStyle = on ? '#ffd166' : 'rgba(255,209,102,0.25)'; ctx.fill(); noGlow();
    if (streak > 1) text('Tahtiputki ' + streak, bx, 40, 11, '#ffd166', 'center', 800);
  }

  function banner(title, sub, sub2) {
    ctx.fillStyle = 'rgba(6,4,18,0.82)'; ctx.fillRect(0, H / 2 - 74, W, 148);
    ctx.fillStyle = 'rgba(255,111,181,0.6)'; ctx.fillRect(0, H / 2 - 74, W, 1.5); ctx.fillRect(0, H / 2 + 72.5, W, 1.5);
    glow('#ff6fb5', 14); text(title, W / 2, H / 2 - 30, 38, '#fdfefe', 'center', 900); noGlow();
    text(sub, W / 2, H / 2 + 12, 15, '#d6cfee', 'center', 400);
    if (sub2) text(sub2, W / 2, H / 2 + 40, 13, '#9d93bf', 'center', 400);
  }

  var demo = [];
  for (var di = 0; di < 7; di++) demo.push(makeRock(1 + (di % 3), Math.random() * W, Math.random() * H, 0.7));

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);
    drawBackground();
    if (state === 'idle') {
      demo.forEach(drawRock);
      banner('SÄVELMETEORIT', 'Jokainen osuma soittaa sävelen. Ammu tahtiin, niin saat tuplapisteet.', 'Aloita napauttamalla tai painamalla Aloita.');
      ctx.restore(); return;
    }
    rings.forEach(function (g) {
      ctx.globalAlpha = Math.max(0, g.life / g.max); ctx.strokeStyle = g.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    rocks.forEach(drawRock);
    discs.forEach(drawDisc);
    if (worm) drawWorm(worm);
    wShots.forEach(drawNote);
    shots.forEach(function (s) {
      glow(s.gold ? '#ffd166' : '#ff6fb5', s.gold ? 12 : 8);
      ctx.fillStyle = s.gold ? '#ffe9a8' : '#ffc3e1';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.gold ? 3.2 : 2.2, 0, Math.PI * 2); ctx.fill();
    });
    noGlow();
    if (ship) drawShip(ship);
    parts.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;
    popups.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.life * 2); text(p.s, p.x, p.y, p.gold ? 14 : 12, p.gold ? '#ffd166' : '#ffc3e1', 'center', 800); });
    ctx.globalAlpha = 1;
    drawHudBar();
    if (waveT > 0 && !rocks.length && state === 'run') {
      text('KAPPALE ' + wave + ' SOITETTU', W / 2, H / 2 - 10, 26, '#fdfefe', 'center', 900);
      var nx = SONGS[wave % SONGS.length];
      text('Seuraavaksi ' + nx.style.toLowerCase() + ', ' + nx.key + ', ' + Math.min(BPM_MAX, BPM0 + wave * BPM_STEP) + ' BPM', W / 2, H / 2 + 20, 14, '#d6cfee', 'center', 400);
    }
    if (state === 'pause') banner('TAUKO', 'Jatka painamalla P tai Jatka-nappia.');
    if (state === 'over') banner('KEIKKA OHI', 'Pisteet ' + score + ' · ennätys ' + best + ' · pisin tahtiputki ' + bestStreak, 'Uusi peli napauttamalla.');
    ctx.restore();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ' ': 'fire' };
  document.addEventListener('keydown', function (e) {
    if (state !== 'run' && state !== 'pause') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'p' || e.key === 'P') { togglePause(); e.preventDefault(); return; }
    if (e.key === 'm' || e.key === 'M') { setSound(!soundOn); e.preventDefault(); return; }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); keys[k] = true;
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });
  window.addEventListener('blur', function () { Object.keys(keys).forEach(function (k) { keys[k] = false; }); });

  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    var on = function (e) { keys[k] = true; e.preventDefault(); }, off = function () { keys[k] = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  });

  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over') && performance.now() - endT > 700) startBtn.click(); });
  startBtn.addEventListener('click', function () {
    if (state === 'run' || state === 'pause') togglePause(); else start();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'run') togglePause(); });

  // Test hook, only active with #smet-debug in the URL
  if (location.hash === '#smet-debug') {
    window.smetDebug = {
      info: function () {
        return { state: state, wave: wave, song: song().style + ' ' + song().key, bpm: bpm(), score: score, lives: lives,
          rocks: rocks && rocks.length, worm: !!worm, buffer: +buffer.toFixed(2), streak: streak,
          ship: ship && { x: Math.round(ship.x), y: Math.round(ship.y), inv: ship.inv } };
      },
      step: function (sec) { var n = Math.round(sec * 60); for (var i = 0; i < n && state === 'run'; i++) update(1 / 60); draw(); return this.info(); },
      clear: function () { rocks = []; },
      wormNow: function () { wormT = 0; },
      onBeat: onBeat,
      stage: function (o) {
        if (o.ship) { newShip(); Object.keys(o.ship).forEach(function (k) { ship[k] = o.ship[k]; }); }
        if (o.rocks) rocks = o.rocks.map(function (r) { var k = makeRock(r.size, r.x, r.y, 1); k.rot = r.rot || 0; return k; });
        if (o.worm) worm = { x: o.worm.x, y: o.worm.y, vx: o.worm.vx || 85, vy: 0, small: !!o.worm.small, r: o.worm.small ? 13 : 22, fireT: 99, turnT: 99 };
        if (o.discs) discs = o.discs.map(function (c) { return { x: c.x, y: c.y, vx: 0, vy: 0, r: 10, life: 6 }; });
        if (o.shots) shots = o.shots.map(function (s) { return { x: s.x, y: s.y, vx: 0, vy: 0, r: s.gold ? 3 : 2, life: 1, gold: !!s.gold }; });
        if (o.notes) wShots = o.notes.map(function (s) { return { x: s.x, y: s.y, vx: 0, vy: 0, r: 5, life: 1, rot: s.rot || 0 }; });
        if (o.popups) popups = o.popups.map(function (p) { return { x: p.x, y: p.y, s: p.s, life: 0.8, gold: !!p.gold }; });
        if (o.rings) rings = o.rings.map(function (g) { return { x: g.x, y: g.y, r: g.r, life: 0.4, max: 0.5, color: g.color }; });
        if (o.burst) o.burst.forEach(function (b) { burst(b.x, b.y, b.color, b.n, b.speed); });
        if ('buffer' in o) buffer = o.buffer;
        if ('streak' in o) streak = o.streak;
        if ('pulse' in o) pulse = o.pulse;
        if ('t' in o) t = o.t;
        draw();
      },
      keys: keys, draw: draw,
      set: function (o) { if ('lives' in o) lives = o.lives; if ('score' in o) score = o.score; if ('wave' in o) { wave = o.wave; newWave(); } if ('inv' in o && ship) ship.inv = o.inv; }
    };
  }

  var idleLast = performance.now();
  function idleLoop(now) {
    if (state !== 'idle') return;
    var dt = Math.min(0.05, (now - idleLast) / 1000); idleLast = now; t += dt;
    beatT += dt; var h = Math.floor(beatT / (beatLen() / 2)); if (h !== beatN) { beatN = h; if (h % 2 === 0) pulse = 1; }
    pulse = Math.max(0, pulse - dt * 3.5);
    demo.forEach(function (r) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r); });
    draw(); requestAnimationFrame(idleLoop);
  }
  parts = []; popups = []; rocks = []; discs = []; shots = []; wShots = []; rings = [];
  setSound(soundOn);
  window.addEventListener('resize', resize);
  resize(); hud(); requestAnimationFrame(idleLoop);
})();
