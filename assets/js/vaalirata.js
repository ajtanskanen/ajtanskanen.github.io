/* Vaalirata: a pseudo-3D road racer about a candidate's road to Parliament.
   Dodge topical obstacles, collect votes and reach Arkadianmäki before the polls close. */
(function () {
  'use strict';

  var root = document.getElementById('vaalirata');
  if (!root) return;

  var W = 560, H = 380;
  var canvas = root.querySelector('canvas.rata-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.rata-start'), soundBtn = root.querySelector('.rata-sound');
  var msgEl = root.querySelector('.rata-msg');
  var timeEl = root.querySelector('.rata-time'), votesEl = root.querySelector('.rata-votes');
  var stageEl = root.querySelector('.rata-stage'), bestEl = root.querySelector('.rata-best');
  var thrEl = root.querySelector('.rata-thr');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // ---------- road geometry and physics ----------
  var SEG = 200, RUMBLE = 3, ROAD_W = 2000, CAM_H = 1000, DRAW = 150;
  var CAM_DEPTH = 1 / Math.tan(50 * Math.PI / 180);
  var PLAYER_Z = CAM_H * CAM_DEPTH;
  var MAX_SPEED = SEG * 45;
  var ACCEL = MAX_SPEED / 4, BRAKE = -MAX_SPEED * 1.2, DECEL = -MAX_SPEED / 6;
  var OFF_DECEL = -MAX_SPEED / 1.5, OFF_LIMIT = MAX_SPEED / 4, CENTRIFUGAL = 0.3;
  var SHOW_KMH = 140, START_TIME = 30;
  var HIT_VOTES = 150, CAR_VOTES = 50, BALLOT_VOTES = 100;
  var PLAYER_HALF = 0.11;
  var BOOST_TIME = 2.6, BOOST_MAX = 1.45;   // a social media storm or a scandal post: any publicity is good publicity

  var STAGES = [
    { name: 'Kotikunnan tori', len: 700, bonus: 0, curve: 2, hill: 12, density: 0.5, cars: 3,
      sky: ['#6fb8ea', '#d6ecfa'], grass: ['#9cbc68', '#93b360'], hills: ['#a9c6a0', '#86a97a'] },
    { name: 'Puoluevaltuusto', len: 800, bonus: 24, curve: 3, hill: 22, density: 0.65, cars: 5,
      sky: ['#5aa6dc', '#cfe6f6'], grass: ['#93b85f', '#8aae57'], hills: ['#9fbf95', '#7ba06f'] },
    { name: 'Vaalitentti', len: 850, bonus: 24, curve: 4, hill: 30, density: 0.8, cars: 6,
      sky: ['#e9935a', '#fcdcb0'], grass: ['#8fae5a', '#86a552'], hills: ['#b79a86', '#94796a'] },
    { name: 'Ennakkoäänestys', len: 900, bonus: 25, curve: 5, hill: 36, density: 0.95, cars: 7,
      sky: ['#4b5b8f', '#e6a986'], grass: ['#7d9a52', '#75914b'], hills: ['#6f6d8c', '#57557a'] },
    { name: 'Vaalivalvojaiset', len: 900, bonus: 25, curve: 5, hill: 26, density: 1.1, cars: 8,
      sky: ['#10183a', '#38477a'], grass: ['#4f6a3e', '#4a6439'], hills: ['#2a3358', '#1f2747'] }
  ];

  // name, one-liner, icon, board colour, first stage (0-based)
  var OBSTACLES = [
    ['Toimittaja', '”Vastaatteko kyllä vai ei?” Vastasit molempia.', '?', '#c0392b', 0],
    ['Vaalikone', 'Kysymys 17: jokseenkin samaa vai jokseenkin eri mieltä?', '✎', '#8e44ad', 0],
    ['Kohupäivitys', 'Kello kaksi yöllä kirjoitettu viesti. Nyt sinut tuntevat kaikki.', '#', '#2f6fd6', 0, true],
    ['Gallup-romahdus', 'Kannatus laski virhemarginaalin verran. Otsikoissa: romahdus.', '↘', '#e67e22', 1],
    ['Somemyrsky', 'Kommenttikenttä syttyi, ja myötätuuli puhaltaa.', '☁', '#596275', 1, true],
    ['Sähkön hinta', 'Pakkasyön pörssihinta yllätti kaikki paitsi meteorologit.', '⚡', '#d4a20a', 1],
    ['Leikkauslista', 'Joku kysyi, mistä sinä leikkaisit. Hiljaisuus.', '✂', '#d35400', 2],
    ['Poliittinen lakko', 'Tie on suljettu mielenilmauksen ajaksi.', '!', '#b03a2e', 2],
    ['Velkajarru', 'Jarru on kytketty. Kaasupoljin on vaalilupauksissa.', '×', '#34495e', 2],
    ['Eläkeleikkaus', 'Kukaan ei ehdottanut sitä. Kaikki kysyivät, ehdotatko.', '↓', '#a93226', 2],
    ['Hyvinvointialueen alijäämä', 'Kuoppa, joka syvenee joka kerta kun sitä katsoo.', '€', '#16a085', 3],
    ['Työttömyysluvut', 'Tilastokeskus julkaisi uudet luvut. Ne eivät ole hyviä.', '%', '#6c7a89', 3],
    ['Kansaneläkkeen pohjaosa', 'Poistettiin 1996. Joku muisti sen juuri ennen vaaleja.', '¤', '#5d6d7e', 3],
    ['Vaalirahailmoitus', 'Unohtunut lahjoitus löytyi juuri ennen vaaleja.', '€', '#1e8449', 4]
  ].map(function (o) { return { name: o[0], line: o[1], icon: o[2], color: o[3], first: o[4], boost: !!o[5] }; });

  var RIVAL_COLORS = ['#b03a2e', '#1e8449', '#7d3c98', '#ca6f1e', '#2e4053', '#a04000'];
  var POSTER_COLORS = ['#e74c3c', '#2e86c1', '#27ae60', '#f1c40f', '#8e44ad', '#e67e22', '#16a085'];

  function rng(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // ---------- sound: engine, horns and fanfares synthesised with WebAudio ----------
  var AC = null, master = null, soundOn = true, engine = null, lastBeat = 99;
  try { soundOn = localStorage.getItem('rata-sound') !== '0'; } catch (e) { /* ignore */ }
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
  function noiseBuf(a, sec) {
    var n = Math.floor(a.sampleRate * sec), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function noise(dur, vol, cutoff, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
    src.buffer = noiseBuf(a, dur); f.type = 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.setValueAtTime(vol || 0.2, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  // the bus engine runs continuously while driving; its pitch follows the speed
  function engineOn() {
    if (!soundOn || engine) return; var a = audio(); if (!a) return;
    var o1 = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 55; o2.frequency.value = 27.5;
    f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start();
    // gravel rumble when the bus leaves the road
    var r = a.createBufferSource(), rf = a.createBiquadFilter(), rg = a.createGain();
    r.buffer = noiseBuf(a, 1); r.loop = true; rf.type = 'lowpass'; rf.frequency.value = 350; rg.gain.value = 0;
    r.connect(rf); rf.connect(rg); rg.connect(master); r.start();
    engine = { o1: o1, o2: o2, f: f, g: g, r: r, rg: rg };
  }
  function engineOff() {
    if (!engine) return;
    try { engine.g.gain.setTargetAtTime(0, AC.currentTime, 0.05); engine.rg.gain.setTargetAtTime(0, AC.currentTime, 0.05);
      engine.o1.stop(AC.currentTime + 0.3); engine.o2.stop(AC.currentTime + 0.3); engine.r.stop(AC.currentTime + 0.3); } catch (e) { /* ignore */ }
    engine = null;
  }
  function engineUpdate() {
    if (!engine) return;
    var pct = speed / MAX_SPEED, now = AC.currentTime, f = 48 + pct * 150 + (keys.gas ? 10 : 0);
    engine.o1.frequency.setTargetAtTime(f, now, 0.08); engine.o2.frequency.setTargetAtTime(f / 2, now, 0.08);
    engine.f.frequency.setTargetAtTime(350 + pct * 1400, now, 0.1);
    engine.g.gain.setTargetAtTime(0.05 + pct * 0.05, now, 0.1);
    engine.rg.gain.setTargetAtTime(Math.abs(playerX) > 1 && speed > 0 ? 0.25 * Math.min(1, pct * 2) : 0, now, 0.05);
  }
  var sfx = {
    count: function (go) { if (go) { tone(880, 0.5, 'square', 0.06); tone(1320, 0.5, 'triangle', 0.04); } else tone(440, 0.18, 'square', 0.06); },
    ballot: function () { tone(988, 0.08, 'square', 0.04); tone(1319, 0.16, 'square', 0.04, null, 0.07); tone(2637, 0.12, 'sine', 0.02, null, 0.07); },
    hit: function () { noise(0.35, 0.6, 1400); tone(160, 0.3, 'sine', 0.3, 50); tone(520, 0.35, 'sawtooth', 0.04, 180, 0.05); },
    horn: function () { noise(0.15, 0.4, 600); tone(392, 0.32, 'square', 0.045, null, 0.05); tone(494, 0.32, 'square', 0.045, null, 0.05); },
    stage: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i === 3 ? 0.35 : 0.12, 'square', 0.04, null, i * 0.1); tone(f / 2, 0.12, 'triangle', 0.04, null, i * 0.1); }); },
    tick: function () { tone(1760, 0.05, 'square', 0.035); },
    elected: function () {
      [523, 523, 523, 659, 784, 659, 784, 1047].forEach(function (f, i) {
        var d = [0, 0.12, 0.24, 0.36, 0.6, 0.84, 0.96, 1.2][i], l = i === 7 ? 0.9 : 0.14;
        tone(f, l, 'square', 0.045, null, d); tone(f / 2, l, 'triangle', 0.05, null, d);
      });
      for (var i = 0; i < 6; i++) noise(0.4, 0.08, 6000, 1.3 + i * 0.12); // applause
    },
    reserve: function () { tone(523, 0.2, 'triangle', 0.05); tone(587, 0.2, 'triangle', 0.05, null, 0.22); tone(523, 0.5, 'triangle', 0.05, null, 0.44); },
    late: function () { [[311, 0.3], [294, 0.3], [277, 0.3], [262, 0.9]].forEach(function (n, i) { tone(n[0], n[1], 'sawtooth', 0.05, i === 3 ? 200 : n[0] * 0.97, i * 0.32); }); },
    boost: function () { noise(0.6, 0.35, 3000); tone(220, 0.55, 'sawtooth', 0.05, 880); tone(330, 0.5, 'square', 0.03, 1320, 0.05); },
    pause: function () { tone(784, 0.08, 'triangle', 0.05); tone(523, 0.1, 'triangle', 0.05, null, 0.08); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('rata-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (!on) engineOff(); else if (state === 'run' || state === 'count') engineOn();
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  function lerp(a, b, p) { return a + (b - a) * p; }
  function easeIn(a, b, p) { return a + (b - a) * p * p; }
  function easeInOut(a, b, p) { return a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5); }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  // ---------- track ----------
  var segments, stageStarts, finishIndex, finishZ, ballotsTotal, threshold, carsInit;

  function lastY() { return segments.length ? segments[segments.length - 1].p2.world.y : 0; }
  function addSeg(curve, y, stage) {
    var n = segments.length;
    segments.push({
      index: n, curve: curve, stage: stage, sprites: [], dark: Math.floor(n / RUMBLE) % 2,
      p1: { world: { y: lastY(), z: n * SEG }, camera: {}, screen: {} },
      p2: { world: { y: y, z: (n + 1) * SEG }, camera: {}, screen: {} }
    });
  }
  function addRoad(enter, hold, leave, curve, height, stage) {
    var sy = lastY(), ey = sy + height * SEG, total = enter + hold + leave, n;
    for (n = 0; n < enter; n++) addSeg(easeIn(0, curve, n / enter), easeInOut(sy, ey, (n + 1) / total), stage);
    for (n = 0; n < hold; n++) addSeg(curve, easeInOut(sy, ey, (enter + n + 1) / total), stage);
    for (n = 0; n < leave; n++) addSeg(easeInOut(curve, 0, n / leave), easeInOut(sy, ey, (enter + hold + n + 1) / total), stage);
  }
  function addSprite(i, s) { if (segments[i]) segments[i].sprites.push(s); }

  function buildTrack() {
    segments = []; stageStarts = []; carsInit = []; ballotsTotal = 0;
    var R = rng(2027);
    STAGES.forEach(function (st, si) {
      var start = segments.length, end = start + st.len;
      stageStarts.push(start);
      addRoad(20, 20, 20, 0, 0, si);
      while (segments.length < end - 50) {
        var c = R() < 0.25 ? 0 : (R() < 0.5 ? -1 : 1) * (1 + R() * st.curve);
        var h = (R() - 0.5) * 2 * st.hill;
        var n = 20 + Math.floor(R() * 35);
        addRoad(n, n + Math.floor(R() * 30), n, c, h, si);
      }
      addRoad(15, 20, 15, 0, -lastY() / SEG * 0.5, si);
      end = segments.length;

      // obstacles and ballots
      var pool = OBSTACLES.filter(function (o) { return o.first <= si; });
      var fresh = OBSTACLES.filter(function (o) { return o.first === si; });
      for (var i = start + 50; i < end - 30; i += Math.round(24 / st.density + R() * 12)) {
        if (R() < 0.68) {
          var kind = (fresh.length && R() < 0.45) ? fresh[Math.floor(R() * fresh.length)] : pool[Math.floor(R() * pool.length)];
          addSprite(i, { kind: 'obs', o: kind, offset: R() * 1.6 - 0.8, w: 880, h: 520 });
          if (si >= 2 && R() < 0.25 * st.density) {
            var k2 = pool[Math.floor(R() * pool.length)];
            var off = R() * 1.6 - 0.8;
            addSprite(i + 3, { kind: 'obs', o: k2, offset: off, w: 880, h: 520 });
          }
        } else {
          var lane = [-0.6, 0, 0.6][Math.floor(R() * 3)];
          for (var b = 0; b < 4; b++) { addSprite(i + b * 4, { kind: 'ballot', offset: lane, w: 280, h: 340 }); ballotsTotal++; }
        }
      }
      // roadside decor
      for (i = start + 4; i < end; i += 5 + Math.floor(R() * 6)) {
        var side = R() < 0.5 ? -1 : 1, r = R();
        var d = r < 0.5 ? { kind: 'birch', w: 520, h: 1200 } : r < 0.8
          ? { kind: 'poster', w: 460, h: 600, color: POSTER_COLORS[Math.floor(R() * POSTER_COLORS.length)], num: 2 + Math.floor(R() * 297) }
          : { kind: 'lamp', w: 160, h: 1300 };
        d.offset = side * (1.35 + R() * 1.2);
        addSprite(i, d);
      }
      // rival campaign vans
      for (i = 0; i < st.cars; i++) {
        carsInit.push({
          z: (start + 80 + R() * (st.len - 160)) * SEG, offset: [-0.62, 0, 0.62][Math.floor(R() * 3)],
          speed: MAX_SPEED * (0.32 + R() * 0.28), color: RIVAL_COLORS[Math.floor(R() * RIVAL_COLORS.length)], w: 520
        });
      }
      if (si > 0) addSprite(start, { kind: 'banner', text: 'ETAPPI ' + (si + 1) + '/' + STAGES.length + ' · ' + st.name.toUpperCase() });
    });
    finishIndex = segments.length;
    finishZ = finishIndex * SEG;
    for (var e = 0; e < DRAW + 60; e++) addSeg(0, lastY(), STAGES.length - 1);
    addSprite(finishIndex, { kind: 'banner', text: 'MAALI · EDUSKUNTATALO', finish: true });
    addSprite(finishIndex + 22, { kind: 'house', offset: 0, w: 8400, h: 3600 });
    threshold = Math.round(ballotsTotal * BALLOT_VOTES * 0.55 / 100) * 100;
  }

  // ---------- state ----------
  var position, speed, playerX, steer, votes, timeLeft, stage, state, keys = {}, last, skyOff, toast, shake, countdown, cars, result, best = 0, t = 0, invuln, boost = 0;
  try { best = parseInt(localStorage.getItem('rata-best') || '0', 10) || 0; } catch (e) {}

  function findSeg(z) { return segments[clamp(Math.floor(z / SEG), 0, segments.length - 1)]; }

  function reset() {
    buildTrack();
    position = 0; speed = 0; playerX = 0; steer = 0; votes = 0; timeLeft = START_TIME; stage = 0;
    skyOff = 0; toast = null; shake = 0; invuln = 0; result = null; boost = 0;
    cars = carsInit.map(function (c) { return { z: c.z, offset: c.offset, speed: c.speed, color: c.color, w: c.w, cool: 0 }; });
  }

  function start() {
    reset(); state = 'count'; countdown = 3; lastBeat = 99; engineOn();
    say('Kampanja alkaa. Väistä esteitä ja kerää ääniä.');
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function say(text) { msgEl.textContent = text; }
  function showToast(title, sub, color) { toast = { title: title, sub: sub, color: color || '#f2b134', t: 2.4 }; say(title + ': ' + sub); }

  function togglePause() {
    if (state === 'run') { state = 'pause'; engineOff(); sfx.pause(); startBtn.textContent = 'Jatka'; say('Tauko. Kampanja odottaa.'); draw(); }
    else if (state === 'pause') { state = 'run'; engineOn(); startBtn.textContent = 'Tauko'; last = performance.now(); requestAnimationFrame(loop); }
  }

  function finish(kind) {
    state = 'over'; endT = performance.now(); engineOff();
    if (kind === 'finish') {
      votes += Math.round(timeLeft * 20);
      result = votes >= threshold
        ? { title: 'Valittu eduskuntaan!', sub: fmt(votes) + ' ääntä. Täysistunto alkaa tiistaina.' }
        : { title: 'Ensimmäinen varasija', sub: fmt(votes) + ' ääntä, raja oli ' + fmt(threshold) + '. Pidä puhelin auki.' };
    } else {
      result = { title: 'Vaalit menivät jo', sub: 'Jäit etapille ' + STAGES[stage].name + '. Ääniä ' + fmt(votes) + '.' };
    }
    if (kind !== 'finish') sfx.late(); else if (votes >= threshold) sfx.elected(); else sfx.reserve();
    if (votes > best) { best = votes; try { localStorage.setItem('rata-best', String(best)); } catch (e) {} }
    startBtn.textContent = 'Uusi kampanja';
    say(result.title + ' ' + result.sub);
    hud(); draw();
  }

  // ---------- update ----------
  function update(dt) {
    var prevZ = position + PLAYER_Z;
    var pSeg = findSeg(prevZ), pct = speed / MAX_SPEED, dxs = dt * 2.2 * pct;
    position += speed * dt;
    steer = keys.left ? -1 : keys.right ? 1 : 0;
    playerX += steer * dxs;
    playerX -= dxs * pct * pSeg.curve * CENTRIFUGAL;
    if (keys.gas) speed += ACCEL * dt; else if (keys.brake) speed += BRAKE * dt; else speed += DECEL * dt;
    if (Math.abs(playerX) > 1 && speed > OFF_LIMIT) speed += OFF_DECEL * dt;
    playerX = clamp(playerX, -2.2, 2.2);
    if (boost > 0) { boost = Math.max(0, boost - dt); speed += ACCEL * 1.5 * dt; speed = clamp(speed, 0, MAX_SPEED * BOOST_MAX); }
    else if (speed > MAX_SPEED) speed = Math.max(MAX_SPEED, speed - MAX_SPEED * 0.4 * dt);   // the buzz fades gradually
    else speed = clamp(speed, 0, MAX_SPEED);
    skyOff += pSeg.curve * pct * dt * 0.02;
    invuln = Math.max(0, invuln - dt);
    shake = Math.max(0, shake - dt);
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }

    // sprites passed this frame
    var z = position + PLAYER_Z, i0 = Math.floor(prevZ / SEG), i1 = Math.floor(z / SEG);
    for (var i = i0; i <= i1 && i < segments.length; i++) {
      segments[i].sprites.forEach(function (s) {
        if (s.hit) return;
        if (s.kind === 'ballot' && Math.abs(playerX - s.offset) < 0.2) { s.hit = true; votes += BALLOT_VOTES; sfx.ballot(); }
        else if (s.kind === 'obs' && s.o.boost && Math.abs(playerX - s.offset) < s.w / 2 / ROAD_W * 0.85 + PLAYER_HALF) {
          s.hit = true; sfx.boost(); boost = BOOST_TIME; speed = Math.max(speed, MAX_SPEED * 1.15); shake = 0.15;
          showToast(s.o.name + ' – buusti', s.o.line, s.o.color);
        }
        else if (s.kind === 'obs' && !s.o.boost && invuln <= 0 && Math.abs(playerX - s.offset) < s.w / 2 / ROAD_W * 0.85 + PLAYER_HALF) {
          s.hit = true; sfx.hit(); speed *= 0.4; votes = Math.max(0, votes - HIT_VOTES); shake = 0.35; invuln = 0.5;
          showToast(s.o.name, s.o.line + ' −' + HIT_VOTES + ' ääntä', s.o.color);
        }
      });
    }

    // rival vans
    cars.forEach(function (c) {
      c.z += c.speed * dt; c.cool = Math.max(0, c.cool - dt);
      if (c.z > finishZ - SEG * 10) c.z = finishZ - SEG * 10;
      var gap = c.z - z;
      if (gap > -SEG * 0.6 && gap < SEG * 0.6 && Math.abs(playerX - c.offset) < 0.14 + PLAYER_HALF && speed > c.speed && c.cool <= 0) {
        speed = c.speed * 0.6; position = c.z - PLAYER_Z - SEG * 0.6; c.cool = 1; shake = 0.25; sfx.horn();
        votes = Math.max(0, votes - CAR_VOTES);
        showToast('Kilpaileva ehdokas', 'Kiilasi eteen vaalikojulla. −' + CAR_VOTES + ' ääntä', c.color);
      }
    });

    // stages, time, finish
    var si = findSeg(position + PLAYER_Z).stage;
    if (position + PLAYER_Z < finishZ && si > stage) {
      stage = si; timeLeft += STAGES[si].bonus; sfx.stage();
      showToast('Etappi ' + (si + 1) + ': ' + STAGES[si].name, '+' + STAGES[si].bonus + ' s kampanja-aikaa', '#5fd3c6');
    }
    var before = Math.ceil(timeLeft);
    timeLeft -= dt;
    if (timeLeft <= 5 && timeLeft > 0 && Math.ceil(timeLeft) < before) sfx.tick();
    engineUpdate();
    if (position + PLAYER_Z >= finishZ) { finish('finish'); return; }
    if (timeLeft <= 0) { timeLeft = 0; finish('time'); }
  }

  // ---------- rendering ----------
  function project(p, camX, camY, camZ) {
    p.camera.x = -camX; p.camera.y = p.world.y - camY; p.camera.z = p.world.z - camZ;
    p.screen.scale = CAM_DEPTH / p.camera.z;
    p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
    p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
    p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
  }

  function poly(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    y1 += 0.7; y2 += 0.7;   // overlap the nearer segment slightly to hide anti-aliasing seams
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawBackground(st) {
    var g = ctx.createLinearGradient(0, 0, 0, H / 2 + 20);
    g.addColorStop(0, st.sky[0]); g.addColorStop(1, st.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (st === STAGES[STAGES.length - 1]) {
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (var s = 0; s < 40; s++) {
        var sx = ((s * 97 + 13) % W + W - (skyOff * 60 % W)) % W, sy = 40 + (s * 53) % 120;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
    }
    hillLayer(st.hills[0], 0.6, 46, 0.012, 20);
    hillLayer(st.hills[1], 1.2, 30, 0.02, 4);
  }
  function hillLayer(color, par, amp, freq, lift) {
    var base = H / 2 + 6 - lift, off = skyOff * 400 * par;
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H / 2 + 40);
    for (var x = 0; x <= W; x += 8) {
      var u = (x + off) * freq;
      ctx.lineTo(x, base - amp * (0.55 + 0.3 * Math.sin(u) + 0.15 * Math.sin(u * 2.7 + 1)));
    }
    ctx.lineTo(W, H / 2 + 40); ctx.closePath(); ctx.fill();
  }

  function drawSegment(seg, fog) {
    var p1 = seg.p1.screen, p2 = seg.p2.screen, st = STAGES[seg.stage], dark = seg.dark;
    ctx.fillStyle = st.grass[dark]; ctx.fillRect(0, p2.y, W, p1.y - p2.y + 0.7);
    var r1 = p1.w / 7, r2 = p2.w / 7;
    var rc = dark ? '#1d4e8c' : '#f4f6f8';
    poly(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rc);
    poly(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rc);
    poly(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, dark ? '#666a71' : '#6e727a');
    if (seg.index === finishIndex || seg.index === finishIndex + 1) {
      var n = 12;
      for (var k = 0; k < n; k++) {
        var a = k / n, b = (k + 1) / n;
        poly(lerp(p1.x - p1.w, p1.x + p1.w, a), p1.y, lerp(p1.x - p1.w, p1.x + p1.w, b), p1.y,
          lerp(p2.x - p2.w, p2.x + p2.w, b), p2.y, lerp(p2.x - p2.w, p2.x + p2.w, a), p2.y,
          (k + seg.index) % 2 ? '#111' : '#fff');
      }
    } else if (!dark) {
      var l1 = p1.w / 36, l2 = p2.w / 36;
      for (var lane = 1; lane < 3; lane++) {
        var x1 = p1.x - p1.w + 2 * p1.w * lane / 3, x2 = p2.x - p2.w + 2 * p2.w * lane / 3;
        poly(x1 - l1, p1.y, x1 + l1, p1.y, x2 + l2, p2.y, x2 - l2, p2.y, '#f4f6f8');
      }
    }
    if (fog > 0.01) {
      ctx.globalAlpha = fog; ctx.fillStyle = st.sky[1]; ctx.fillRect(0, p2.y, W, p1.y - p2.y + 1); ctx.globalAlpha = 1;
    }
  }

  function wrapText(text, maxW) {
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) {
      var tryLine = cur ? cur + ' ' + w : w;
      if (ctx.measureText(tryLine).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryLine;
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function drawSign(s, x, y, w, h) {
    var o = s.o, bw = w, bh = h * 0.7, bx = x - bw / 2, by = y - h;
    ctx.fillStyle = '#3d3d3d';
    ctx.fillRect(bx + bw * 0.15, by + bh, bw * 0.06, h - bh); ctx.fillRect(bx + bw * 0.79, by + bh, bw * 0.06, h - bh);
    rr(bx, by, bw, bh, Math.max(2, bw * 0.05)); ctx.fillStyle = o.color; ctx.fill();
    ctx.lineWidth = Math.max(1, bw * (o.boost ? 0.045 : 0.02)); ctx.strokeStyle = o.boost ? '#f2b134' : '#fff'; ctx.stroke();
    if (bw < 22) return;
    if (o.boost && !s.hit) {
      var tw = bw * 0.5, th = bh * 0.22;
      rr(x - tw / 2, by - th * 0.6, tw, th, th * 0.3); ctx.fillStyle = '#f2b134'; ctx.fill();
      ctx.fillStyle = '#0d1b2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + (th * 0.7) + 'px ' + FONT; ctx.fillText('BUUSTI ▲', x, by - th * 0.1);
    }
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var iconSize = bh * 0.42;
    ctx.font = '700 ' + iconSize + 'px ' + FONT;
    ctx.fillText(o.icon, x, by + bh * 0.3);
    var fs = Math.max(6, bw * 0.12);
    ctx.font = '700 ' + fs + 'px ' + FONT;
    var lines = wrapText(o.name, bw * 0.9);
    if (lines.length > 2) { fs *= 0.8; ctx.font = '700 ' + fs + 'px ' + FONT; lines = wrapText(o.name, bw * 0.9); }
    var ly = by + bh * 0.7 - (lines.length - 1) * fs * 0.55;
    lines.forEach(function (l, i) { ctx.fillText(l, x, ly + i * fs * 1.1); });
  }

  function drawBallot(x, y, w, h) {
    var bob = Math.sin(t * 5 + x * 0.05) * h * 0.06;
    var bx = x - w / 2, by = y - h * 1.2 + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x, y, w * 0.45, w * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffdf5'; ctx.fillRect(bx, by, w, h);
    ctx.lineWidth = Math.max(1, w * 0.06); ctx.strokeStyle = '#f2a20c'; ctx.strokeRect(bx, by, w, h);
    if (w < 10) return;
    ctx.strokeStyle = '#333'; ctx.lineWidth = Math.max(1, w * 0.04);
    ctx.beginPath(); ctx.arc(x, by + h * 0.58, w * 0.28, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + (w * 0.3) + 'px ' + FONT; ctx.fillText('ÄÄNI', x, by + h * 0.2);
    ctx.fillStyle = '#1d4e8c'; ctx.font = '700 ' + (w * 0.26) + 'px ' + FONT; ctx.fillText('27', x, by + h * 0.6);
  }

  function drawBirch(x, y, w, h) {
    var tw = w * 0.13;
    ctx.fillStyle = '#f1efe8'; ctx.fillRect(x - tw / 2, y - h, tw, h);
    ctx.fillStyle = '#2b2b2b';
    for (var k = 1; k < 8; k++) ctx.fillRect(x - tw / 2 + (k % 2) * tw * 0.4, y - h * k / 8, tw * 0.6, Math.max(1, h * 0.012));
    var night = stage === STAGES.length - 1;
    ctx.fillStyle = night ? '#2f4a2a' : '#5f9a3f';
    ctx.beginPath(); ctx.ellipse(x, y - h * 0.78, w * 0.45, h * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = night ? '#3a5a33' : '#79b552';
    ctx.beginPath(); ctx.ellipse(x - w * 0.12, y - h * 0.86, w * 0.28, h * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawPoster(s, x, y, w, h) {
    var bx = x - w / 2, by = y - h;
    ctx.strokeStyle = '#555'; ctx.lineWidth = Math.max(1, w * 0.04);
    ctx.beginPath(); ctx.moveTo(bx + w * 0.1, y); ctx.lineTo(x, by); ctx.lineTo(bx + w * 0.9, y); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(bx, by, w, h * 0.78);
    ctx.fillStyle = s.color; ctx.fillRect(bx, by, w, h * 0.26);
    ctx.fillStyle = '#d9d2c5'; ctx.beginPath(); ctx.arc(x, by + h * 0.47, w * 0.17, 0, Math.PI * 2); ctx.fill();
    if (w < 18) return;
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 ' + (w * 0.14) + 'px ' + FONT; ctx.fillText('ÄÄNESTÄ', x, by + h * 0.13);
    ctx.fillStyle = '#222'; ctx.font = '800 ' + (w * 0.2) + 'px ' + FONT; ctx.fillText(String(s.num), x, by + h * 0.68);
  }

  function drawLamp(x, y, w, h) {
    ctx.fillStyle = '#4a4f57'; ctx.fillRect(x - w * 0.12, y - h, w * 0.24, h);
    ctx.fillRect(x - w * 0.12, y - h, w * 1.6, w * 0.2);
    var night = stage >= STAGES.length - 2;
    ctx.fillStyle = night ? '#ffe9a0' : '#c9cdd3';
    ctx.fillRect(x + w * 1.1, y - h + w * 0.15, w * 0.6, w * 0.25);
    if (night) {
      ctx.fillStyle = 'rgba(255,233,160,0.18)';
      ctx.beginPath(); ctx.arc(x + w * 1.4, y - h + w * 0.3, w * 1.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawHouse(x, y, w, h) {
    var bx = x - w / 2, by = y - h;
    ctx.fillStyle = '#9c8b80'; ctx.fillRect(bx - w * 0.04, y - h * 0.12, w * 1.08, h * 0.12);   // steps
    ctx.fillStyle = '#b0a094';
    for (var k = 0; k < 4; k++) ctx.fillRect(bx - w * 0.04 + k * w * 0.01, y - h * 0.12 + k * h * 0.03, w * 1.08 - k * w * 0.02, Math.max(1, h * 0.006));
    ctx.fillStyle = '#b8a597'; ctx.fillRect(bx, by + h * 0.2, w, h * 0.68);                          // body
    ctx.fillStyle = '#a69385'; ctx.fillRect(bx + w * 0.1, by, w * 0.8, h * 0.22);                    // top block
    ctx.fillStyle = '#958274'; ctx.fillRect(bx, by + h * 0.18, w, h * 0.04);
    var cols = 14, cw = w * 0.034, gap = (w * 0.84 - cols * cw) / (cols - 1);
    for (var c = 0; c < cols; c++) {
      var cx = bx + w * 0.08 + c * (cw + gap);
      ctx.fillStyle = '#d3c6ba'; ctx.fillRect(cx, by + h * 0.26, cw, h * 0.62);
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(cx + cw * 0.65, by + h * 0.26, cw * 0.35, h * 0.62);
      if (c < cols - 1) { ctx.fillStyle = stage === STAGES.length - 1 ? '#f6d77a' : '#5d5048'; ctx.fillRect(cx + cw + gap * 0.25, by + h * 0.34, gap * 0.5, h * 0.4); }
    }
    ctx.fillStyle = '#7d6c61';
    for (var wdx = 0; wdx < 9; wdx++) ctx.fillRect(bx + w * 0.14 + wdx * w * 0.08, by + h * 0.06, w * 0.04, h * 0.08);
    // flag
    ctx.fillStyle = '#666'; ctx.fillRect(x - w * 0.003, by - h * 0.3, Math.max(1, w * 0.006), h * 0.3);
    var fw = w * 0.09, fh = fw * 0.6, fx = x + w * 0.003, fy = by - h * 0.3;
    ctx.fillStyle = '#fff'; ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#1d4e8c'; ctx.fillRect(fx, fy + fh * 0.4, fw, fh * 0.2); ctx.fillRect(fx + fw * 0.28, fy, fw * 0.16, fh);
  }

  function drawBanner(seg, s, clip) {
    var p = seg.p1.screen, k = p.scale * W / 2;
    var xl = p.x - p.w * 1.18, xr = p.x + p.w * 1.18, top = p.y - 1600 * k, bh = 380 * k;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
    ctx.fillStyle = '#3d3d3d'; ctx.fillRect(xl - 30 * k, top, 60 * k, p.y - top); ctx.fillRect(xr - 30 * k, top, 60 * k, p.y - top);
    ctx.fillStyle = s.finish ? '#111' : '#1d4e8c'; ctx.fillRect(xl, top, xr - xl, bh);
    if (s.finish) {
      var n = 24, sq = (xr - xl) / n;
      for (var i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(xl + i * sq, top, sq, bh * 0.18); ctx.fillStyle = i % 2 ? '#111' : '#fff'; ctx.fillRect(xl + i * sq, top + bh * 0.82, sq, bh * 0.18); }
    }
    if (xr - xl > 40) {
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fs = bh * 0.42; ctx.font = '800 ' + fs + 'px ' + FONT;
      while (ctx.measureText(s.text).width > (xr - xl) * 0.92 && fs > 5) { fs *= 0.9; ctx.font = '800 ' + fs + 'px ' + FONT; }
      ctx.fillText(s.text, (xl + xr) / 2, top + bh / 2);
    }
    ctx.restore();
  }

  function drawVan(cx, by, w, color, label, braking) {
    var h = w * 0.62, x = cx - w / 2, y = by - h;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(cx, by, w * 0.55, w * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(x + w * 0.06, by - h * 0.2, w * 0.17, h * 0.2); ctx.fillRect(x + w * 0.77, by - h * 0.2, w * 0.17, h * 0.2);
    rr(x, y + h * 0.18, w, h * 0.7, w * 0.07); ctx.fillStyle = color; ctx.fill();
    rr(x + w * 0.1, y, w * 0.8, h * 0.32, w * 0.06); ctx.fill();
    ctx.fillStyle = 'rgba(160,205,235,0.85)'; rr(x + w * 0.16, y + h * 0.05, w * 0.68, h * 0.22, w * 0.03); ctx.fill();
    ctx.fillStyle = '#8b939c';                                                      // megaphone
    ctx.beginPath(); ctx.moveTo(cx - w * 0.05, y - h * 0.02); ctx.lineTo(cx + w * 0.05, y - h * 0.02); ctx.lineTo(cx + w * 0.1, y - h * 0.16); ctx.lineTo(cx - w * 0.1, y - h * 0.16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = braking ? '#ff3b30' : '#a52a2a';
    ctx.fillRect(x + w * 0.04, y + h * 0.36, w * 0.1, h * 0.14); ctx.fillRect(x + w * 0.86, y + h * 0.36, w * 0.1, h * 0.14);
    ctx.fillStyle = '#2b2b2b'; ctx.fillRect(x, y + h * 0.8, w, h * 0.08);
    ctx.fillStyle = '#fff'; ctx.fillRect(cx - w * 0.14, y + h * 0.66, w * 0.28, h * 0.11);
    if (w < 30) return;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + (w * 0.12) + 'px ' + FONT; ctx.fillText(label, cx, y + h * 0.48);
    ctx.fillStyle = '#111'; ctx.font = '700 ' + (w * 0.075) + 'px ' + FONT; ctx.fillText('EK-27', cx, y + h * 0.72);
  }

  function drawSprite(seg, s, clip) {
    var p = seg.p1.screen, k = p.scale * W / 2;
    var x = p.x + p.scale * s.offset * ROAD_W * W / 2, y = p.y;
    var w = s.w * k, h = s.h * k;
    if (x + w < -50 || x - w > W + 50 || w < 1) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
    if (s.kind === 'obs') {
      if (s.hit) { ctx.globalAlpha = 0.35; ctx.translate(x, y); ctx.rotate(0.35 * (s.offset < playerX ? -1 : 1)); ctx.translate(-x, -y); }
      drawSign(s, x, y, w, h);
    } else if (s.kind === 'ballot') { if (!s.hit) drawBallot(x, y, w, h); }
    else if (s.kind === 'birch') drawBirch(x, y, w, h);
    else if (s.kind === 'poster') drawPoster(s, x, y, w, h);
    else if (s.kind === 'lamp') drawLamp(x, y, w, h);
    else if (s.kind === 'house') drawHouse(x, y, w, h);
    ctx.restore();
  }

  function drawCar(seg, c, clip) {
    var p1 = seg.p1.screen, p2 = seg.p2.screen, pct = (c.z % SEG) / SEG;
    var sc = lerp(p1.scale, p2.scale, pct), x = lerp(p1.x, p2.x, pct) + sc * c.offset * ROAD_W * W / 2, y = lerp(p1.y, p2.y, pct);
    var w = c.w * sc * W / 2;
    if (w < 1) return;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
    drawVan(x, y, w, c.color, 'KILPAILIJA', false);
    ctx.restore();
  }

  function drawPlayer() {
    var pct = speed / MAX_SPEED, off = Math.abs(playerX) > 1;
    var bounce = state === 'run' ? (off ? (Math.random() - 0.5) * 4 * pct : Math.sin(t * 28) * 0.8 * pct) : 0;
    ctx.save();
    ctx.translate(W / 2 + steer * 3, 0);
    ctx.rotate(steer * 0.02);
    drawVan(0, H - 10 + bounce, 128, '#24577a', 'EHDOKAS', keys.brake && state === 'run');
    if (boost > 0 && state !== 'idle') {
      var fl = 14 + Math.random() * 12;
      [-40, 40].forEach(function (ex) {
        ctx.fillStyle = 'rgba(255,140,0,0.85)';
        ctx.beginPath(); ctx.moveTo(ex - 11, H - 26 + bounce); ctx.lineTo(ex + 11, H - 26 + bounce); ctx.lineTo(ex, H - 26 + bounce + fl); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,230,120,0.95)';
        ctx.beginPath(); ctx.moveTo(ex - 4, H - 26 + bounce); ctx.lineTo(ex + 4, H - 26 + bounce); ctx.lineTo(ex, H - 26 + bounce + fl * 0.55); ctx.closePath(); ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawHud() {
    ctx.fillStyle = 'rgba(13,27,42,0.78)'; ctx.fillRect(0, 0, W, 36);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9fb2c6'; ctx.font = '600 10px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText('AIKA', 12, 11); ctx.textAlign = 'right'; ctx.fillText('ÄÄNET', W - 12, 11);
    ctx.textAlign = 'center'; ctx.fillText('ETAPPI ' + (stage + 1) + '/' + STAGES.length, W / 2, 11);
    var low = timeLeft < 8 && state === 'run' && Math.floor(t * 4) % 2;
    ctx.font = '800 17px ' + FONT; ctx.textAlign = 'left'; ctx.fillStyle = low ? '#ff6b6b' : '#fff';
    ctx.fillText(timeLeft.toFixed(1) + ' s', 12, 26);
    ctx.textAlign = 'right'; ctx.fillStyle = '#f2b134'; ctx.fillText(fmt(votes), W - 12, 26);
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '700 14px ' + FONT; ctx.fillText(STAGES[stage].name, W / 2, 26);
    // progress towards Arkadianmäki
    ctx.fillStyle = 'rgba(13,27,42,0.5)'; ctx.fillRect(0, 36, W, 5);
    ctx.fillStyle = '#f2b134'; ctx.fillRect(0, 36, W * clamp((position + PLAYER_Z) / finishZ, 0, 1), 5);
    ctx.fillStyle = '#fff';
    stageStarts.forEach(function (s, i) { if (i) ctx.fillRect(W * s / finishIndex - 1, 36, 2, 5); });
    // speedometer
    ctx.fillStyle = 'rgba(13,27,42,0.7)'; rr(10, H - 40, 92, 30, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.font = '800 16px ' + FONT;
    ctx.fillText(Math.round(speed / MAX_SPEED * SHOW_KMH), 20, H - 25);
    ctx.fillStyle = '#9fb2c6'; ctx.font = '600 11px ' + FONT; ctx.fillText('km/h', 58, H - 24);
    if (boost > 0) {
      ctx.fillStyle = '#f2b134'; rr(108, H - 40, 70, 30, 6); ctx.fill();
      ctx.fillStyle = '#0d1b2a'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('BUUSTI', 143, H - 25);
    }
    if (toast) {
      ctx.globalAlpha = clamp(toast.t / 0.4, 0, 1);
      ctx.font = '700 15px ' + FONT;
      var sub = toast.sub; ctx.font = '400 12px ' + FONT;
      var bw = Math.min(W - 40, Math.max(ctx.measureText(sub).width, 180) + 36);
      ctx.fillStyle = 'rgba(13,27,42,0.85)'; rr(W / 2 - bw / 2, 50, bw, 48, 8); ctx.fill();
      ctx.fillStyle = toast.color; ctx.fillRect(W / 2 - bw / 2, 50, 5, 48);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '700 15px ' + FONT; ctx.fillText(toast.title, W / 2, 66);
      ctx.fillStyle = '#c9d3df'; ctx.font = '400 12px ' + FONT;
      var lines = wrapText(sub, bw - 24);
      ctx.fillText(lines[0] + (lines.length > 1 ? '…' : ''), W / 2, 85);
      ctx.globalAlpha = 1;
    }
  }

  function overlay(title, sub, sub2) {
    ctx.fillStyle = 'rgba(13,27,42,0.86)'; ctx.fillRect(0, H / 2 - 66, W, 132);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 30px ' + FONT; ctx.fillText(title, W / 2, H / 2 - 22);
    ctx.fillStyle = '#c9d3df'; ctx.font = '400 15px ' + FONT; ctx.fillText(sub, W / 2, H / 2 + 14);
    if (sub2) { ctx.fillStyle = '#f2b134'; ctx.font = '600 13px ' + FONT; ctx.fillText(sub2, W / 2, H / 2 + 40); }
  }

  function draw() {
    var baseSeg = findSeg(position), basePct = (position % SEG) / SEG;
    var pSeg = findSeg(position + PLAYER_Z), pPct = ((position + PLAYER_Z) % SEG) / SEG;
    var playerY = lerp(pSeg.p1.world.y, pSeg.p2.world.y, pPct);
    var st = STAGES[pSeg.stage];
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * 8 * shake, (Math.random() - 0.5) * 6 * shake);
    drawBackground(st);
    var maxy = H, x = 0, dx = -(baseSeg.curve * basePct), n, seg;
    for (n = 0; n < DRAW; n++) {
      seg = segments[baseSeg.index + n];
      if (!seg) break;
      project(seg.p1, playerX * ROAD_W - x, playerY + CAM_H, position);
      project(seg.p2, playerX * ROAD_W - x - dx, playerY + CAM_H, position);
      x += dx; dx += seg.curve;
      seg.clip = maxy;
      seg.visible = !(seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy);
      if (!seg.visible) continue;
      var f = n / DRAW;
      drawSegment(seg, f > 0.5 ? (f - 0.5) * 1.6 : 0);
      maxy = seg.p2.screen.y;
    }
    var carsBySeg = {};
    cars.forEach(function (c) { var i = Math.floor(c.z / SEG); (carsBySeg[i] = carsBySeg[i] || []).push(c); });
    for (n = DRAW - 1; n >= 0; n--) {
      seg = segments[baseSeg.index + n];
      if (!seg || seg.p1.camera.z < PLAYER_Z - SEG) continue;
      for (var j = 0; j < seg.sprites.length; j++) {
        var s = seg.sprites[j];
        if (s.kind === 'banner') drawBanner(seg, s, seg.clip); else drawSprite(seg, s, seg.clip);
      }
      var cs = carsBySeg[seg.index];
      if (cs) cs.forEach(function (c) { drawCar(seg, c, seg.clip); });
    }
    if (st === STAGES[STAGES.length - 1]) { ctx.fillStyle = 'rgba(10,15,45,0.22)'; ctx.fillRect(0, 0, W, H); }
    if (boost > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.25 + 0.35 * Math.min(1, boost)) + ')'; ctx.lineWidth = 2;
      for (var q = 0; q < 14; q++) {
        var ang = (q * 2.399 + t * 3) % (Math.PI * 2), r0 = 120 + ((t * 900 + q * 61) % 220);
        ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(ang) * r0, H / 2 + Math.sin(ang) * r0 * 0.6);
        ctx.lineTo(W / 2 + Math.cos(ang) * (r0 + 40), H / 2 + Math.sin(ang) * (r0 + 40) * 0.6); ctx.stroke();
      }
    }
    drawPlayer();
    ctx.restore();
    drawHud();
    if (state === 'idle') overlay('Vaalirata', 'Tie eduskuntaan. ' + (window.peliX ? 'Napauta aloittaaksesi.' : 'Paina Aloita.'), 'Läpimenoraja ' + fmt(threshold) + ' ääntä');
    else if (state === 'count') overlay(countdown > 0 ? String(Math.ceil(countdown)) : 'Matkaan!', 'Vaalipäivään on ' + STAGES.length + ' etappia.');
    else if (state === 'pause') overlay('Tauko', 'Kampanjapäällikkö soittaa. Jatka napista tai P:llä.');
    else if (state === 'over' && result) overlay(result.title, result.sub, 'Ennätys ' + fmt(best) + ' ääntä');
  }

  function hud() {
    timeEl.textContent = timeLeft.toFixed(0) + ' s';
    votesEl.textContent = fmt(votes);
    stageEl.textContent = (stage + 1) + '/' + STAGES.length + ' ' + STAGES[stage].name;
    bestEl.textContent = fmt(best);
    thrEl.textContent = fmt(threshold);
  }

  var hudTimer = 0;
  function loop(now) {
    if (state !== 'run' && state !== 'count') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (state === 'count') {
      countdown -= dt;
      var beat = Math.ceil(countdown);
      if (beat < lastBeat) { lastBeat = beat; if (beat >= 1) sfx.count(false); else if (beat === 0) sfx.count(true); }
      if (countdown <= -0.4) { state = 'run'; startBtn.textContent = 'Tauko'; }
    } else update(dt);
    if (state === 'over') return;
    draw();
    hudTimer += dt; if (hudTimer > 0.2) { hudTimer = 0; hud(); }
    requestAnimationFrame(loop);
  }

  // ---------- layout ----------
  var scale = 1;
  function resize() {
    var avail = Math.max(240, Math.min(root.querySelector('.rata-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    scale = avail / W;
    var dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr);
    canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  var KEYMAP = {
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'gas', w: 'gas', W: 'gas', ArrowDown: 'brake', s: 'brake', S: 'brake'
  };
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'm' || e.key === 'M') && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) {
      setSound(!soundOn); if (state === 'run' || state === 'pause' || state === 'count') e.preventDefault(); return;
    }
    if (state !== 'run' && state !== 'pause' && state !== 'count') return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { togglePause(); e.preventDefault(); return; }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); keys[k] = true;
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });

  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    var on = function (e) { keys[k] = true; e.preventDefault(); }, off = function () { keys[k] = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });

  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.ballot(); });
  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over') && performance.now() - endT > 700) startBtn.click(); });
  startBtn.addEventListener('click', function () {
    audio();
    if (state === 'run' || state === 'pause') togglePause(); else if (state !== 'count') start();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // Test hook, only active with #rata-debug in the URL
  if (location.hash === '#rata-debug') {
    window.rataDebug = {
      info: function () {
        return { state: state, stage: stage, position: Math.round(position), finishZ: finishZ, speed: Math.round(speed),
          playerX: +playerX.toFixed(2), votes: votes, timeLeft: +timeLeft.toFixed(1), threshold: threshold, ballots: ballotsTotal,
          segments: segments.length, toast: toast && toast.title, result: result, boost: +boost.toFixed(2) };
      },
      jump: function (si, extra) { position = stageStarts[si] * SEG + (extra || 0) * SEG; speed = MAX_SPEED; },
      toEnd: function () { position = finishZ - PLAYER_Z - SEG * 30; speed = MAX_SPEED; },
      set: function (o) { if ('time' in o) timeLeft = o.time; if ('votes' in o) votes = o.votes; if ('x' in o) playerX = o.x; if ('speed' in o) speed = o.speed; if ('state' in o) state = o.state; },
      keys: keys,
      step: function (sec) { var n = Math.round(sec * 60); for (var i = 0; i < n && state === 'run'; i++) { t += 1 / 60; update(1 / 60); } draw(); },
      draw: function () { draw(); }, sfx: sfx, sound: function () { return { on: soundOn, ctx: AC && AC.state, engine: !!engine }; },
      canvas: canvas,
      seg: function (i) { return segments[i]; },
      carsAhead: function () {
        var z = position + PLAYER_Z;
        return cars.filter(function (c) { return c.z > z - SEG && c.z < z + SEG * 25; }).map(function (c) { return { seg: Math.floor(c.z / SEG), offset: c.offset }; });
      },
      ballotsAhead: function () {
        var out = [], i0 = Math.floor((position + PLAYER_Z) / SEG);
        for (var i = i0; i < i0 + 20 && i < segments.length; i++)
          segments[i].sprites.forEach(function (s) { if (s.kind === 'ballot' && !s.hit) out.push({ seg: i, offset: s.offset }); });
        return out;
      },
      obstaclesAhead: function (count) {
        var out = [], i0 = Math.floor((position + PLAYER_Z) / SEG);
        for (var i = i0; i < segments.length && out.length < (count || 5); i++)
          segments[i].sprites.forEach(function (s) { if (s.kind === 'obs' && !s.hit) out.push({ seg: i, name: s.o.name, offset: +s.offset.toFixed(2) }); });
        return out;
      }
    };
  }

  reset(); state = 'idle';
  // silence the engine when the tab is hidden
  document.addEventListener('visibilitychange', function () { if (document.hidden && state === 'run') togglePause(); });
  window.addEventListener('resize', resize);
  setSound(soundOn); resize(); hud();
})();
