/* TUPO-tykit: a turn-based artillery duel between employees and employers.
   Set angle and power, mind the business-cycle wind, and wear down the other side's bargaining power. */
(function () {
  'use strict';

  var root = document.getElementById('tupo-tykit');
  if (!root) return;

  var W = 640, H = 400;
  var canvas = root.querySelector('canvas.tupo-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.tupo-start'), fireBtn = root.querySelector('.tupo-fire'), soundBtn = root.querySelector('.tupo-sound');
  var sideEl = root.querySelector('.tupo-side'), weaponSel = root.querySelector('.tupo-weapon');
  var msgEl = root.querySelector('.tupo-msg');
  var turnEl = root.querySelector('.tupo-turn'), angleEl = root.querySelector('.tupo-angle');
  var powerEl = root.querySelector('.tupo-power'), windEl = root.querySelector('.tupo-wind');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  var GRAV = 300, SPEED = 6.2, WIND_ACC = 70, STEP = 1 / 120, MAX_SHOTS = 20;

  var SIDES = [
    { key: 'p', name: 'Palkansaajat', short: 'PALKANSAAJAT', color: '#c0392b', dark: '#8e2a20',
      weapons: [
        { name: 'Palkkavaatimus', r: 26, dmg: 32, ammo: Infinity, hit: 'Vaatimus meni perille.' },
        { name: 'Lakko', r: 50, dmg: 52, ammo: 2, hit: 'Lakko! Tuotanto pysähtyi.' },
        { name: 'Ylityökielto', r: 18, dmg: 17, ammo: 2, cluster: 4, hit: 'Ylityöt jäivät tekemättä.' }
      ] },
    { key: 't', name: 'Työnantajat', short: 'TYÖNANTAJAT', color: '#1d4e8c', dark: '#123460',
      weapons: [
        { name: 'Yt-neuvottelut', r: 26, dmg: 32, ammo: Infinity, hit: 'Yt-neuvottelut osuivat.' },
        { name: 'Työsulku', r: 50, dmg: 52, ammo: 2, hit: 'Työsulku! Portit kiinni.' },
        { name: 'Paikallinen sopiminen', r: 18, dmg: 17, ammo: 2, cluster: 4, hit: 'Sovittiin paikallisesti.' }
      ] }
  ];

  // ---------- state ----------
  var ground, tanks, cur, shots, wind, state, proj, booms, debris, toast, t = 0, last, acc, result, mode, aiTimer, aiPlan, aiTurns;
  var keys = {};
  // side choices shown as cards on the start screen
  var MODES = [
    { key: 'p', title: 'Palkansaajat', sub: 'vastassa tietokone', tanks: [0] },
    { key: 't', title: 'Työnantajat', sub: 'vastassa tietokone', tanks: [1] },
    { key: '2', title: 'Kaksinpeli', sub: 'kaksi pelaajaa, yksi kone', tanks: [0, 1] }
  ];
  var selIdx = 0, selArmed = false, CARD = { x0: 35, y: 122, w: 180, h: 168, gap: 15 };
  function modeName(m) { return m === 'p' ? 'Palkansaajat' : m === 't' ? 'Työnantajat' : 'Kaksinpeli'; }

  // ---------- sound: cannons, whistles and explosions synthesised with WebAudio ----------
  var AC = null, master = null, soundOn = true, whistle = null, aimTick = 0;
  try { soundOn = localStorage.getItem('tupo-sound') !== '0'; } catch (e) { /* ignore */ }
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
  function noise(dur, vol, cutoff, delay, sweepTo) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
    src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff || 2000, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    g.gain.value = vol || 0.2; src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  // a falling-shell whistle whose pitch follows the shell: high on the way up, dropping as it falls
  function whistleOn() {
    if (!soundOn || whistle) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 900; g.gain.value = 0;
    o.connect(g); g.connect(master); o.start(); whistle = { o: o, g: g };
  }
  function whistleUpdate(p) {
    if (!whistle || !p) return;
    var now = AC.currentTime, f = Math.max(280, Math.min(1500, 900 - p.vy * 1.1));
    whistle.o.frequency.setTargetAtTime(f, now, 0.04); whistle.g.gain.setTargetAtTime(0.018, now, 0.05);
  }
  function whistleOff() {
    if (!whistle) return;
    try { whistle.g.gain.setTargetAtTime(0, AC.currentTime, 0.02); whistle.o.stop(AC.currentTime + 0.15); } catch (e) { /* ignore */ }
    whistle = null;
  }
  var sfx = {
    fire: function (w) {
      var big = w.r >= 40;
      noise(big ? 0.6 : 0.4, big ? 0.7 : 0.5, big ? 900 : 1400, 0, 200);
      tone(big ? 70 : 95, big ? 0.45 : 0.3, 'sine', 0.4, 35);
      if (w.cluster) tone(600, 0.15, 'square', 0.03, 300, 0.05);
    },
    pop: function () { noise(0.12, 0.25, 3000); tone(700, 0.1, 'square', 0.03, 400); },
    boom: function (r) {
      var k = Math.min(1.6, r / 26);
      noise(0.5 + 0.4 * k, 0.45 + 0.25 * k, 1600, 0, 120);
      tone(80, 0.6 + 0.3 * k, 'sine', 0.35, 28);
      noise(0.08, 0.2, 7000);
    },
    clank: function () { tone(330, 0.18, 'square', 0.05, 220, 0.04); tone(990, 0.12, 'triangle', 0.05, null, 0.04); noise(0.06, 0.2, 5000, 0.04); },
    oops: function () { tone(392, 0.25, 'sawtooth', 0.04, 370, 0.3); tone(330, 0.5, 'sawtooth', 0.04, 250, 0.56); },
    miss: function () { tone(1400, 0.9, 'sine', 0.05, 200); },
    turn: function () { tone(660, 0.1, 'triangle', 0.05); tone(990, 0.16, 'triangle', 0.04, null, 0.09); },
    wind: function (w) { noise(0.9, 0.04 + Math.abs(w) * 0.08, 900, 0, 2500); },
    tick: function () { tone(1600, 0.025, 'square', 0.015); },
    click: function () { tone(1200, 0.04, 'square', 0.03); tone(800, 0.05, 'square', 0.03, null, 0.04); },
    move: function () { tone(660, 0.05, 'square', 0.03); },
    start: function () { [392, 523, 659, 784].forEach(function (f, i) { tone(f, 0.12, 'square', 0.04, null, i * 0.08); }); },
    win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i === 5 ? 0.6 : 0.16, 'square', 0.045, null, i * 0.14); tone(f / 2, i === 5 ? 0.6 : 0.16, 'triangle', 0.05, null, i * 0.14); }); },
    lose: function () { [[311, 0.3], [294, 0.3], [277, 0.3], [262, 0.9]].forEach(function (n, i) { tone(n[0], n[1], 'sawtooth', 0.05, i === 3 ? 200 : n[0] * 0.97, i * 0.32); }); },
    gavel: function () { [0, 0.25, 0.5].forEach(function (d) { noise(0.1, 0.5, 900, d); tone(180, 0.12, 'sine', 0.3, 90, d); }); tone(784, 0.6, 'triangle', 0.04, null, 0.8); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('tupo-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (!on) whistleOff();
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function makeGround() {
    ground = new Float32Array(W);
    var p1 = rand(0, 6), p2 = rand(0, 6), p3 = rand(0, 6), amp = rand(40, 70);
    for (var x = 0; x < W; x++) {
      var u = x / W;
      ground[x] = 285 - amp * Math.sin(u * Math.PI) * (0.8 + 0.2 * Math.sin(p3))
        - 18 * Math.sin(u * 9 + p1) - 9 * Math.sin(u * 21 + p2);
    }
    // middle ridge so that a flat shot never works
    for (x = 250; x < 390; x++) ground[x] -= 55 * Math.sin((x - 250) / 140 * Math.PI);
    [70, 570].forEach(function (cx) {
      var y = ground[cx];
      for (var i = -22; i <= 22; i++) ground[cx + i] = y;
    });
  }

  function tankY(x) { var y = H; for (var i = -10; i <= 10; i++) y = Math.min(y, ground[Math.max(0, Math.min(W - 1, Math.round(x + i)))]); return y; }

  function openSelect() {
    state = 'select'; selArmed = true; proj = []; booms = []; debris = []; toast = null; result = null;
    startBtn.textContent = 'Aloita';
    say('Valitse puoli: nuolet vaihtavat, Enter tai välilyönti aloittaa. Voit myös napauttaa korttia.');
    hud(); draw();
  }
  function newGame() {
    makeGround();
    mode = MODES[selIdx].key;
    tanks = SIDES.map(function (s, i) {
      var x = i ? 570 : 70;
      return { side: s, x: x, y: tankY(x), hp: 100, angle: i ? 132 : 48, power: 62, weapon: 0,
        ammo: s.weapons.map(function (w) { return w.ammo; }) };
    });
    cur = 0; shots = 0; proj = []; booms = []; debris = []; toast = null; result = null; aiTurns = 0; acc = 0; sfx.start();
    newWind();
    state = 'aim';
    startBtn.textContent = 'Uusi peli';
    beginTurn();
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function newWind() { wind = Math.round(rand(-1, 1) * 10) / 10; }
  function isAi(i) { return (mode === 'p' && i === 1) || (mode === 't' && i === 0); }

  function beginTurn() {
    var tk = tanks[cur];
    if (tk.ammo[tk.weapon] <= 0) tk.weapon = 0;
    syncWeaponSelect();
    var who = tk.side.name;
    say('Vuorossa ' + who + '. ' + (isAi(cur) ? 'Tietokone tähtää…' : 'Säädä kulma ja voima ja laukaise.'));
    if (isAi(cur)) { aiTimer = 0.7; aiPlan = planAi(); }
    if (shots > 0) sfx.turn();
    hud();
  }

  function say(s) { msgEl.textContent = s; }
  function showToast(title, sub, color) { toast = { title: title, sub: sub || '', color: color || '#f2b134', t: 2.8 }; say(title + (sub ? ' ' + sub : '')); }

  function syncWeaponSelect() {
    var tk = tanks[cur];
    weaponSel.innerHTML = '';
    tk.side.weapons.forEach(function (w, i) {
      var o = document.createElement('option');
      o.value = i; o.disabled = tk.ammo[i] <= 0;
      o.textContent = w.name + (isFinite(tk.ammo[i]) ? ' (' + tk.ammo[i] + ')' : '');
      weaponSel.appendChild(o);
    });
    weaponSel.value = String(tk.weapon);
    weaponSel.disabled = isAi(cur) || state !== 'aim';
    // the side whose turn it is (left 0, right 1), so the full-screen weapon button can sit by that tank
    weaponSel.setAttribute('data-side', cur);
  }

  // ---------- firing ----------
  function muzzle(tk) {
    var a = tk.angle * Math.PI / 180;
    return { x: tk.x + Math.cos(a) * 22, y: tk.y - 12 - Math.sin(a) * 22 };
  }

  function fire() {
    if (state !== 'aim') return;
    var tk = tanks[cur], w = tk.side.weapons[tk.weapon];
    if (tk.ammo[tk.weapon] <= 0) return;
    tk.ammo[tk.weapon]--;
    var a = tk.angle * Math.PI / 180, m = muzzle(tk), v = tk.power * SPEED;
    proj = [{ x: m.x, y: m.y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, w: w, owner: cur, trail: [], cluster: w.cluster, split: false }];
    state = 'fly'; sfx.fire(w); whistleOn();
    shots++;
    weaponSel.disabled = true;
    hud();
  }

  function explode(px, py, w, owner) {
    booms.push({ x: px, y: py, r: w.r, t: 0 }); sfx.boom(w.r);
    // carve the crater
    for (var x = Math.max(0, Math.floor(px - w.r)); x <= Math.min(W - 1, Math.ceil(px + w.r)); x++) {
      var dy = Math.sqrt(Math.max(0, w.r * w.r - (x - px) * (x - px)));
      if (ground[x] < py + dy) ground[x] = Math.min(H - 8, Math.max(ground[x], py + dy));
    }
    for (var i = 0; i < 14; i++) debris.push({ x: px, y: py, vx: rand(-140, 140), vy: rand(-260, -60), t: rand(0.6, 1.2) });
    var report = [];
    tanks.forEach(function (tk, i) {
      var d = Math.hypot(tk.x - px, tk.y - 8 - py);
      if (d < w.r + 16) {
        var dmg = Math.round(w.dmg * (1 - d / (w.r + 16)) + 4);
        tk.hp = Math.max(0, tk.hp - dmg);
        report.push({ i: i, dmg: dmg }); sfx.clank();
      }
      var ny = tankY(tk.x);
      if (ny > tk.y + 1) {
        var drop = ny - tk.y; tk.y = ny;
        if (drop > 20) { var fd = Math.round((drop - 20) / 3); tk.hp = Math.max(0, tk.hp - fd); report.push({ i: i, dmg: fd, fall: true }); }
      }
    });
    return report;
  }

  function describe(report, w, owner) {
    var other = 1 - owner;
    var hitOther = report.filter(function (r) { return r.i === other; }).reduce(function (s, r) { return s + r.dmg; }, 0);
    var hitSelf = report.filter(function (r) { return r.i === owner; }).reduce(function (s, r) { return s + r.dmg; }, 0);
    if (hitOther > 0) showToast(w.hit, SIDES[other].name + ' −' + hitOther + ' neuvotteluvoimaa.', SIDES[owner].color);
    else if (hitSelf > 0) { sfx.oops(); showToast('Oma maali', owner === 0 ? 'Jäsenistö kysyy kysymyksiä. −' + hitSelf : 'Hallitus kysyy kysymyksiä. −' + hitSelf, '#7f8c8d'); }
    else showToast('Ohi', 'Neuvottelut jatkuvat.', '#c9d3df');
  }

  function endShot(reports, w, owner) {
    describe(reports, w, owner);
    state = 'settle';
    aiTimer = 1.0;
  }

  function afterSettle() {
    var dead = tanks.map(function (tk) { return tk.hp <= 0; });
    if (dead[0] || dead[1]) {
      var winner = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;
      return finish(winner, false);
    }
    if (shots >= MAX_SHOTS) {
      var w2 = tanks[0].hp === tanks[1].hp ? -1 : tanks[0].hp > tanks[1].hp ? 0 : 1;
      return finish(w2, true);
    }
    cur = 1 - cur;
    newWind(); if (Math.abs(wind) >= 0.5) sfx.wind(wind);
    state = 'aim';
    beginTurn();
  }

  function finish(winner, mediated) {
    state = 'over'; endT = performance.now(); whistleOff();
    if (mediated) sfx.gavel(); else if (winner < 0) sfx.lose(); else if (mode === '2') sfx.win(); else if (isAi(winner)) sfx.lose(); else sfx.win();
    if (mediated) {
      result = { title: 'Valtakunnansovittelija puuttui peliin',
        sub: 'Sovintoehdotus: 3,1 % kahdessa erässä.',
        sub2: winner < 0 ? 'Neuvotteluvoimat tasan.' : SIDES[winner].name + ' johti sovittelun alkaessa.' };
    } else if (winner === 0) {
      result = { title: 'Palkansaajat voittivat', sub: 'Palkat nousevat. Kilpailukyky huolestuttaa jotakuta muuta.' };
    } else if (winner === 1) {
      result = { title: 'Työnantajat voittivat', sub: 'Kilpailukyky parani. Ostovoima huolestuttaa jotakuta muuta.' };
    } else {
      result = { title: 'Molemmat kaatuivat', sub: 'Kukaan ei voittanut. Tämäkin on nähty.' };
    }
    say(result.title + '. ' + result.sub + (result.sub2 ? ' ' + result.sub2 : ''));
    startBtn.textContent = 'Uusi peli';
    weaponSel.disabled = true;
    hud(); draw();
  }

  // ---------- simulation ----------
  function stepProjectile(p, dt) {
    p.vx += wind * WIND_ACC * dt;
    p.vy += GRAV * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
  }

  function hitTest(p) {
    if (p.x < -40 || p.x > W + 40 || p.y > H + 40) return 'out';
    var xi = Math.round(p.x);
    if (xi >= 0 && xi < W && p.y >= ground[xi]) return 'ground';
    for (var i = 0; i < tanks.length; i++) {
      var tk = tanks[i];
      if (Math.abs(p.x - tk.x) < 16 && p.y > tk.y - 20 && p.y < tk.y + 2 && !(p.owner === i && p.age < 0.15)) return 'tank';
    }
    return null;
  }

  function update(dt) {
    t += dt;
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    booms.forEach(function (b) { b.t += dt; }); booms = booms.filter(function (b) { return b.t < 0.6; });
    debris.forEach(function (d) { d.vy += GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.t -= dt; });
    debris = debris.filter(function (d) { return d.t > 0; });

    if (state === 'aim') {
      var tk = tanks[cur];
      if (isAi(cur)) {
        aiTimer -= dt;
        if (aiPlan) {
          tk.angle += Math.max(-60 * dt, Math.min(60 * dt, aiPlan.angle - tk.angle));
          tk.power += Math.max(-50 * dt, Math.min(50 * dt, aiPlan.power - tk.power));
          if (aiTimer <= 0 && Math.abs(tk.angle - aiPlan.angle) < 0.5 && Math.abs(tk.power - aiPlan.power) < 0.5) {
            tk.angle = aiPlan.angle; tk.power = aiPlan.power; tk.weapon = aiPlan.weapon; fire();
          }
        }
      } else {
        var ta = Math.floor(tk.angle / 3) + Math.floor(tk.power / 3) * 100;
        if (keys.left) tk.angle = Math.min(180, tk.angle + 40 * dt);
        if (keys.right) tk.angle = Math.max(0, tk.angle - 40 * dt);
        if (keys.up) tk.power = Math.min(100, tk.power + 30 * dt);
        if (keys.down) tk.power = Math.max(10, tk.power - 30 * dt);
        if (Math.floor(tk.angle / 3) + Math.floor(tk.power / 3) * 100 !== ta) sfx.tick();
      }
    } else if (state === 'fly') {
      var reports = null, lastW = null, owner = proj.length ? proj[0].owner : cur;
      proj.forEach(function (p) {
        if (p.done) return;
        p.age = (p.age || 0) + dt;
        stepProjectile(p, dt);
        p.trail.push(p.x, p.y); if (p.trail.length > 80) p.trail.splice(0, 2);
        if (p.cluster && !p.split && p.vy > 0) {
          p.split = true; p.done = true; sfx.pop();
          for (var k = 0; k < p.cluster; k++) {
            proj.push({ x: p.x, y: p.y, vx: p.vx + (k - (p.cluster - 1) / 2) * 45, vy: p.vy, w: p.w, owner: p.owner, trail: [], age: 1 });
          }
          return;
        }
        var h = hitTest(p);
        if (h) {
          p.done = true;
          if (h !== 'out') { var r = explode(p.x, Math.min(p.y, H - 8), p.w, p.owner); reports = (reports || []).concat(r); }
          else if (!reports) reports = [];
          lastW = p.w; p.outside = h === 'out';
        }
      });
      whistleUpdate(proj.filter(function (p) { return !p.done; })[0]);
      if (reports && reports.length) proj.reports = (proj.reports || []).concat(reports);
      if (proj.every(function (p) { return p.done; })) {
        whistleOff();
        var all = proj.reports || [];
        var w = proj[0].w;
        if (!all.length && proj.every(function (p) { return p.outside; })) {
          sfx.miss(); showToast('Ohi kartalta', 'Vaatimus lähti ulkomaille.', '#c9d3df'); state = 'settle'; aiTimer = 1.0;
        } else endShot(all, w, owner);
      }
    } else if (state === 'settle') {
      aiTimer -= dt;
      if (aiTimer <= 0 && !booms.length) afterSettle();
    }
  }

  // AI: search angle and power with the actual physics, then add noise that shrinks over time
  function simulateLanding(tk, angle, power) {
    var a = angle * Math.PI / 180, m = muzzle({ x: tk.x, y: tk.y, angle: angle }), v = power * SPEED;
    var p = { x: m.x, y: m.y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v };
    for (var i = 0; i < 1200; i++) {
      stepProjectile(p, 1 / 60);
      if (p.x < -40 || p.x > W + 40) return null;
      var xi = Math.round(p.x);
      if (xi >= 0 && xi < W && p.y >= ground[xi]) return p;
    }
    return null;
  }
  function planAi() {
    var me = tanks[cur], foe = tanks[1 - cur], best = null;
    var lo = cur === 1 ? 95 : 15, hi = cur === 1 ? 165 : 85;
    for (var ang = lo; ang <= hi; ang += 2) {
      for (var pw = 25; pw <= 100; pw += 2) {
        var l = simulateLanding(me, ang, pw);
        if (!l) continue;
        var err = Math.hypot(l.x - foe.x, l.y - foe.y);
        if (!best || err < best.err) best = { angle: ang, power: pw, err: err };
      }
    }
    if (!best) best = { angle: me.angle, power: me.power };
    var noise = Math.max(3, 9 - aiTurns * 1.2);
    aiTurns++;
    var weapon = 0;
    if (me.ammo[1] > 0 && foe.hp > 35 && Math.random() < 0.35) weapon = 1;
    else if (me.ammo[2] > 0 && Math.random() < 0.25) weapon = 2;
    return { angle: Math.max(1, Math.min(179, best.angle + rand(-noise, noise))), power: Math.max(15, Math.min(100, best.power + rand(-noise, noise))), weapon: weapon };
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f6c58e'); g.addColorStop(0.55, '#fbe3c4'); g.addColorStop(1, '#fdf1e1');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(520, 90, 26, 0, Math.PI * 2); ctx.fill();
    // left skyline: union offices, right skyline: factories and an office tower
    ctx.fillStyle = 'rgba(160,110,100,0.35)';
    [[20, 60, 40], [60, 90, 28], [100, 70, 34], [140, 50, 30]].forEach(function (b) { ctx.fillRect(b[0], 250 - b[1], b[2], b[1] + 60); });
    ctx.fillStyle = 'rgba(90,110,150,0.35)';
    [[470, 80, 36], [512, 120, 30], [548, 60, 44], [596, 95, 30]].forEach(function (b) { ctx.fillRect(b[0], 250 - b[1], b[2], b[1] + 60); });
    ctx.fillRect(560, 160, 8, 40); ctx.fillRect(576, 170, 8, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(566 + Math.sin(t) * 3, 150, 9, 0, Math.PI * 2); ctx.arc(580 + Math.sin(t + 1) * 3, 160, 7, 0, Math.PI * 2); ctx.fill();
  }

  function drawGround() {
    ctx.fillStyle = '#8a6a43'; ctx.beginPath(); ctx.moveTo(0, H);
    for (var x = 0; x < W; x++) ctx.lineTo(x, ground[x]);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6aa64a'; ctx.lineWidth = 5; ctx.beginPath();
    for (x = 0; x < W; x++) { if (x === 0) ctx.moveTo(x, ground[x] + 2); else ctx.lineTo(x, ground[x] + 2); }
    ctx.stroke();
  }

  function drawTank(tk, i) {
    var x = tk.x, y = tk.y, s = tk.side, a = tk.angle * Math.PI / 180;
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + Math.cos(a) * 22, y - 12 - Math.sin(a) * 22); ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(x, y - 10, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = s.dark; rr(x - 17, y - 10, 34, 10, 4); ctx.fill();
    ctx.fillStyle = '#333'; for (var k = -12; k <= 12; k += 8) { ctx.beginPath(); ctx.arc(x + k, y - 2, 2.5, 0, Math.PI * 2); ctx.fill(); }
    // flag
    var fx = i ? x + 12 : x - 12;
    ctx.fillStyle = '#555'; ctx.fillRect(fx, y - 40, 2, 30);
    ctx.fillStyle = s.color; ctx.beginPath(); ctx.moveTo(fx + 2, y - 40); ctx.lineTo(fx + (i ? -16 : 18), y - 35); ctx.lineTo(fx + 2, y - 30); ctx.fill();
    // label
    ctx.fillStyle = s.dark; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.short, x, y + 14);
    if (state === 'aim' && i === cur && !isAi(i)) {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.setLineDash([3, 4]); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + Math.cos(a) * (30 + tk.power * 0.6), y - 12 - Math.sin(a) * (30 + tk.power * 0.6)); ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawHud() {
    ctx.fillStyle = 'rgba(13,27,42,0.8)'; ctx.fillRect(0, 0, W, 40);
    tanks.forEach(function (tk, i) {
      var x0 = i ? W - 212 : 12;
      ctx.fillStyle = '#fff'; ctx.font = '700 11px ' + FONT; ctx.textAlign = i ? 'right' : 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(tk.side.short + (cur === i && state !== 'over' ? '  ◀' : ''), i ? W - 12 : 12, 11);
      if (cur === i && state !== 'over' && i === 1) { ctx.textAlign = 'right'; }
      ctx.fillStyle = 'rgba(255,255,255,0.15)'; rr(x0, 21, 200, 11, 4); ctx.fill();
      ctx.fillStyle = tk.side.color === '#1d4e8c' ? '#5b8fd6' : '#e2675a';
      var bw = 200 * tk.hp / 100;
      rr(i ? x0 + 200 - bw : x0, 21, Math.max(0.1, bw), 11, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 9px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(tk.hp + ' / 100', x0 + 100, 27);
    });
    // wind
    ctx.fillStyle = '#9fb2c6'; ctx.font = '600 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('SUHDANNE', W / 2, 10);
    ctx.fillStyle = '#f2b134'; ctx.font = '700 12px ' + FONT;
    var arrow = wind === 0 ? '·' : (wind < 0 ? '◀ ' : '') + Math.abs(wind).toFixed(1) + (wind > 0 ? ' ▶' : '');
    ctx.fillText(arrow, W / 2, 27);
    ctx.fillStyle = '#9fb2c6'; ctx.font = '600 9px ' + FONT; ctx.fillText('Kierros ' + Math.min(MAX_SHOTS, shots + (state === 'aim' ? 1 : 0)) + '/' + MAX_SHOTS, W / 2, 37);
    if (state === 'aim') {
      var tk = tanks[cur], w = tk.side.weapons[tk.weapon];
      ctx.fillStyle = 'rgba(13,27,42,0.75)'; rr(tk.x - 70, tk.y - 78, 140, 30, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'center';
      ctx.fillText(w.name, tk.x, tk.y - 70);
      ctx.fillStyle = '#c9d3df'; ctx.font = '400 10px ' + FONT;
      ctx.fillText('Kulma ' + Math.round(tk.angle) + '° · Voima ' + Math.round(tk.power), tk.x, tk.y - 56);
    }
    if (toast) {
      ctx.globalAlpha = Math.min(1, toast.t / 0.4);
      ctx.font = '400 12px ' + FONT;
      var bw2 = Math.min(W - 40, Math.max(ctx.measureText(toast.sub).width, 200) + 36), ty = H - 54;
      ctx.fillStyle = 'rgba(13,27,42,0.86)'; rr(W / 2 - bw2 / 2, ty, bw2, 46, 8); ctx.fill();
      ctx.fillStyle = toast.color; ctx.fillRect(W / 2 - bw2 / 2, ty, 5, 46);
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '700 14px ' + FONT; ctx.fillText(toast.title, W / 2, ty + 15);
      ctx.fillStyle = '#c9d3df'; ctx.font = '400 12px ' + FONT; ctx.fillText(toast.sub, W / 2, ty + 34);
      ctx.globalAlpha = 1;
    }
  }

  function overlay(title, sub, sub2) {
    ctx.fillStyle = 'rgba(13,27,42,0.86)'; ctx.fillRect(0, H / 2 - 62, W, 124);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 26px ' + FONT; ctx.fillText(title, W / 2, H / 2 - 20);
    ctx.fillStyle = '#c9d3df'; ctx.font = '400 15px ' + FONT; ctx.fillText(sub, W / 2, H / 2 + 12);
    if (sub2) { ctx.fillStyle = '#f2b134'; ctx.font = '600 13px ' + FONT; ctx.fillText(sub2, W / 2, H / 2 + 38); }
  }

  function miniTank(x, y, side, flip) {
    var s = SIDES[side], a = (flip ? 132 : 48) * Math.PI / 180;
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + Math.cos(a) * 22, y - 12 - Math.sin(a) * 22); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(x, y - 10, 9, Math.PI, 0); ctx.fill();
    ctx.fillStyle = s.dark; rr(x - 17, y - 10, 34, 10, 4); ctx.fill();
    ctx.fillStyle = '#333'; for (var k = -12; k <= 12; k += 8) { ctx.beginPath(); ctx.arc(x + k, y - 2, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawSelect() {
    ctx.fillStyle = 'rgba(13,27,42,0.78)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff'; ctx.font = '800 30px ' + FONT; ctx.fillText('TUPO-tykit', W / 2, 52);
    ctx.fillStyle = '#f2b134'; ctx.font = '700 15px ' + FONT; ctx.fillText('VALITSE PUOLI', W / 2, 90);
    MODES.forEach(function (m, i) {
      var x = CARD.x0 + i * (CARD.w + CARD.gap), y = CARD.y, on = i === selIdx, pulse = on ? 1 + Math.sin(t * 5) * 0.02 : 1;
      ctx.save(); ctx.translate(x + CARD.w / 2, y + CARD.h / 2); ctx.scale(pulse, pulse); ctx.translate(-CARD.w / 2, -CARD.h / 2);
      var col = m.tanks.length === 2 ? '#5d6d7e' : SIDES[m.tanks[0]].color;
      ctx.fillStyle = on ? col : 'rgba(255,255,255,0.08)'; rr(0, 0, CARD.w, CARD.h, 12); ctx.fill();
      if (m.tanks.length === 2) { ctx.save(); rr(0, 0, CARD.w, CARD.h, 12); ctx.clip(); ctx.fillStyle = on ? SIDES[1].color : 'rgba(29,78,140,0.25)'; ctx.beginPath(); ctx.moveTo(CARD.w * 0.62, 0); ctx.lineTo(CARD.w, 0); ctx.lineTo(CARD.w, CARD.h); ctx.lineTo(CARD.w * 0.38, CARD.h); ctx.fill(); ctx.fillStyle = on ? SIDES[0].color : 'rgba(192,57,43,0.25)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(CARD.w * 0.62, 0); ctx.lineTo(CARD.w * 0.38, CARD.h); ctx.lineTo(0, CARD.h); ctx.fill(); ctx.restore(); }
      else if (!on) { ctx.fillStyle = col; ctx.globalAlpha = 0.3; rr(0, 0, CARD.w, CARD.h, 12); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.lineWidth = on ? 4 : 1.5; ctx.strokeStyle = on ? '#f4d03f' : 'rgba(255,255,255,0.3)'; rr(0, 0, CARD.w, CARD.h, 12); ctx.stroke();
      // tank pictures on a little hill
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(CARD.w / 2, 92, 70, 10, 0, 0, Math.PI * 2); ctx.fill();
      if (m.tanks.length === 1) miniTank(CARD.w / 2, 90, m.tanks[0], m.tanks[0] === 1);
      else { miniTank(CARD.w / 2 - 38, 90, 0, false); miniTank(CARD.w / 2 + 38, 90, 1, true); }
      ctx.fillStyle = '#fff'; ctx.font = '800 18px ' + FONT; ctx.fillText(m.title, CARD.w / 2, 122);
      ctx.fillStyle = on ? '#fdfefe' : '#c9d3df'; ctx.font = '400 12px ' + FONT; ctx.fillText(m.sub, CARD.w / 2, 144);
      ctx.fillStyle = '#f4d03f'; ctx.font = '800 11px ' + FONT; ctx.fillText(String(i + 1), 14, 16);
      ctx.restore();
    });
    ctx.fillStyle = '#c9d3df'; ctx.font = '500 12px ' + FONT;
    ctx.fillText('← → valitse · Enter tai välilyönti aloittaa · tai napauta korttia', W / 2, 326);
    ctx.fillStyle = '#9fb2c6'; ctx.font = '400 11px ' + FONT;
    ctx.fillText('Kummallakin puolella on samat tykit. Suhdanne puhaltaa molempiin suuntiin.', W / 2, 348);
  }
  function selectLoop(now) {
    if (state !== 'select') return;
    t += Math.min(0.05, (now - (last || now)) / 1000); last = now; draw();
    requestAnimationFrame(selectLoop);
  }

  function draw() {
    drawBackground();
    drawGround();
    tanks.forEach(drawTank);
    proj.forEach(function (p) {
      if (p.trail.length > 2) {
        ctx.strokeStyle = 'rgba(60,60,60,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(p.trail[0], p.trail[1]);
        for (var i = 2; i < p.trail.length; i += 2) ctx.lineTo(p.trail[i], p.trail[i + 1]);
        ctx.stroke();
      }
      if (p.done) return;
      ctx.fillStyle = SIDES[p.owner].dark; ctx.beginPath(); ctx.arc(p.x, p.y, p.w.r > 40 ? 6 : 4, 0, Math.PI * 2); ctx.fill();
    });
    booms.forEach(function (b) {
      var k = b.t / 0.6;
      ctx.fillStyle = 'rgba(255,' + Math.round(170 - 120 * k) + ',40,' + (0.85 * (1 - k)) + ')';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.4 + 0.8 * k), 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#6b5033';
    debris.forEach(function (d) { ctx.fillRect(d.x, d.y, 3, 3); });
    drawHud();
    if (state === 'select') drawSelect();
    else if (state === 'over' && result) overlay(result.title, result.sub, result.sub2);
  }

  function hud() {
    if (!tanks) return;
    var tk = tanks[cur];
    if (sideEl) sideEl.textContent = state === 'select' ? '–' : modeName(mode);
    if (state === 'select') { turnEl.textContent = angleEl.textContent = powerEl.textContent = windEl.textContent = '–'; fireBtn.disabled = true; return; }
    turnEl.textContent = state === 'over' ? 'Peli päättyi' : tk.side.name + (isAi(cur) ? ' (tietokone)' : '');
    angleEl.textContent = Math.round(tk.angle) + '°';
    powerEl.textContent = Math.round(tk.power);
    windEl.textContent = wind === 0 ? 'tyyntä' : (wind < 0 ? '← ' : '') + Math.abs(wind).toFixed(1) + (wind > 0 ? ' →' : '');
    fireBtn.disabled = state !== 'aim' || isAi(cur);
  }

  var hudTimer = 0;
  function loop(now) {
    if (state === 'idle' || state === 'over') return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    acc += dt;
    while (acc >= STEP && state !== 'over') { update(STEP); acc -= STEP; }
    if (state === 'over') return;
    draw();
    hudTimer += dt; if (hudTimer > 0.1) { hudTimer = 0; hud(); }
    requestAnimationFrame(loop);
  }

  // ---------- layout ----------
  function resize() {
    var avail = Math.max(240, Math.min(root.querySelector('.tupo-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
    ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'm' || e.key === 'M') && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) {
      setSound(!soundOn); if (state !== 'over') e.preventDefault(); return;
    }
    if (state === 'select') {
      if (!selArmed && document.activeElement !== canvas) return;
      if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON')) return;
      var n = selIdx;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') n = Math.max(0, selIdx - 1);
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') n = Math.min(MODES.length - 1, selIdx + 1);
      else if (e.key >= '1' && e.key <= '3') n = +e.key - 1;
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); newGame(); return; }
      else return;
      e.preventDefault(); if (n !== selIdx) sfx.move(); selIdx = n; say('Valittuna: ' + MODES[n].title + ', ' + MODES[n].sub + '.'); draw();
      return;
    }
    if (state !== 'aim' || isAi(cur)) return;
    if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); fire(); return; }
    if (e.key >= '1' && e.key <= '3') {
      var i = +e.key - 1, tk = tanks[cur];
      if (tk.ammo[i] > 0 && tk.weapon !== i) { tk.weapon = i; syncWeaponSelect(); sfx.click(); }
      e.preventDefault(); return;
    }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); keys[k] = true;
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });
  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    b.addEventListener('pointerdown', function (e) { keys[k] = true; e.preventDefault(); });
    var off = function () { keys[k] = false; };
    b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  weaponSel.addEventListener('change', function () {
    if (state !== 'aim' || isAi(cur)) return;
    tanks[cur].weapon = +weaponSel.value; sfx.click(); weaponSel.blur(); canvas.focus({ preventScroll: true });
  });
  fireBtn.addEventListener('click', function () { fire(); fireBtn.blur(); canvas.focus({ preventScroll: true }); });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.click(); });
  startBtn.addEventListener('click', function () {
    audio();
    if (state === 'select') newGame(); else { openSelect(); last = performance.now(); requestAnimationFrame(selectLoop); }
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });
  // tap a card on the start screen
  canvas.addEventListener('pointerdown', function (e) {
    if (state !== 'select') return;
    var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    for (var i = 0; i < MODES.length; i++) {
      var cx = CARD.x0 + i * (CARD.w + CARD.gap);
      if (x >= cx && x <= cx + CARD.w && y >= CARD.y && y <= CARD.y + CARD.h) { selIdx = i; selArmed = true; e.preventDefault(); newGame(); return; }
    }
    selArmed = true;
  });
  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if (state === 'over' && performance.now() - endT > 700) startBtn.click(); });

  // Test hook, only active with #tupo-debug in the URL
  if (location.hash === '#tupo-debug') {
    window.tupoDebug = {
      info: function () {
        return { state: state, cur: cur, shots: shots, wind: wind, toast: toast && toast.title, result: result,
          tanks: tanks.map(function (tk) { return { x: tk.x, y: Math.round(tk.y), hp: tk.hp, angle: Math.round(tk.angle), power: Math.round(tk.power), weapon: tk.weapon, ammo: tk.ammo.slice() }; }) };
      },
      aim: function (angle, power, weapon) { var tk = tanks[cur]; tk.angle = angle; tk.power = power; if (weapon != null) tk.weapon = weapon; },
      fire: fire,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n && state !== 'over'; i++) update(STEP); draw(); hud(); return this.info(); },
      set: function (o) { if ('wind' in o) wind = o.wind; if ('hp0' in o) tanks[0].hp = o.hp0; if ('hp1' in o) tanks[1].hp = o.hp1; if ('shots' in o) shots = o.shots; if ('toast' in o) toast = o.toast; },
      best: function () { var b = null, me = tanks[cur], foe = tanks[1 - cur]; for (var a = 5; a <= 175; a += 1) for (var p = 20; p <= 100; p += 1) { var l = simulateLanding(me, a, p); if (!l) continue; var e = Math.hypot(l.x - foe.x, l.y - foe.y); if (!b || e < b.err) b = { angle: a, power: p, err: e }; } return b; },
      proj: function () { return proj.filter(function (p) { return !p.done; }).map(function (p) { return { x: Math.round(p.x), y: Math.round(p.y) }; }); },
      draw: function () { draw(); }, canvas: canvas, sfx: sfx, sound: function () { return { on: soundOn, ctx: AC && AC.state, whistle: !!whistle }; },
      select: function (i) { selIdx = i; newGame(); }, mode: function () { return mode; }
    };
  }

  makeGround();
  mode = 'p';
  tanks = SIDES.map(function (s, i) { var x = i ? 570 : 70; return { side: s, x: x, y: tankY(x), hp: 100, angle: i ? 132 : 48, power: 62, weapon: 0, ammo: [] }; });
  cur = 0; shots = 0; wind = 0; proj = []; booms = []; debris = []; state = 'select';
  window.addEventListener('resize', resize);
  setSound(soundOn); resize(); hud(); last = performance.now(); requestAnimationFrame(selectLoop);
})();
