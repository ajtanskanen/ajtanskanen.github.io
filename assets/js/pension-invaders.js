/* Pension invaders: a fixed shooter in the classic marching-rows style.
   Pension threats march down in formation and speed up as their ranks thin,
   a reform UFO crosses the top now and then, and pension-fund sacks shield
   the cannon. All graphics and sounds are drawn and synthesised here. */
(function () {
  'use strict';

  var root = document.getElementById('pension-invaders');
  if (!root) return;

  var W = 480, H = 600;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var canvas = root.querySelector('canvas.vmi-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.pinv-start'), soundBtn = root.querySelector('.pinv-sound');
  var scoreEl = root.querySelector('.pinv-score'), waveEl = root.querySelector('.pinv-wave');
  var livesEl = root.querySelector('.pinv-lives'), bestEl = root.querySelector('.pinv-best');
  var msgEl = root.querySelector('.vmi-msg');

  // Invader types, top row first
  var TYPES = [
    { label: 'Indeksijäädytys', points: 30, color: '#7fd3f7', bomb: 'flake' },
    { label: 'Eläkeikäkorotus', points: 20, color: '#f5b041', bomb: 'plus' },
    { label: 'Taitettu indeksi', points: 10, color: '#7bd389', bomb: 'zig' }
  ];
  var ROW_TYPE = [0, 1, 1, 2, 2];
  var COLS = 11, ROWS = ROW_TYPE.length, CW = 36, RH = 30, IW = 26, IH = 20;
  var PLAYER_Y = 548, GROUND_Y = 580, SHIELD_Y = 466;
  var UFO_Y = 56, UFO_W = 44, UFO_H = 18;
  var UFO_POINTS = [50, 100, 100, 150, 150, 300];
  var EXTRA_LIFE = 1500;

  var scale = 1;
  function resize() {
    var avail = Math.max(240, Math.min(root.querySelector('.vmi-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    scale = avail / W;
    var dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px';
    canvas.style.height = H * scale + 'px';
    canvas.width = W * scale * dpr;
    canvas.height = H * scale * dpr;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- state ----------
  var inv = null, fx, fy, dir, stepT, dropNext, anim, beatI = 0;
  var player, shot, bombs, bombT, sacks, ground, ufo, ufoT, booms, popups;
  var score = 0, wave = 1, lives = 3, extraGiven, state = 'idle', endWhy = '';
  var dying = 0, waveT = 0, keys = {}, last = 0, t = 0, best = 0;
  try { best = parseInt(localStorage.getItem('pinv-best') || '0', 10) || 0; } catch (e) {}

  function alive() { return inv.filter(function (o) { return o.alive; }); }
  function invX(o) { return fx + o.c * CW + (CW - IW) / 2; }
  function invY(o) { return fy + o.r * RH; }

  // ---------- sound (synthesised, off with M or the button) ----------
  var AC = null, soundOn = true, ufoOsc = null;
  try { soundOn = localStorage.getItem('pinv-sound') !== '0'; } catch (e) {}
  function audio() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { AC = new C(); } catch (e) {} } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), g = a.createGain(), now = a.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, now);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(vol || 0.04, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(a.destination); o.start(now); o.stop(now + dur + 0.02);
  }
  function noise(dur, vol) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = vol || 0.08;
    s.connect(g); g.connect(a.destination); s.start();
  }
  var BEAT = [92, 86, 80, 74];
  function startUfoSound() {
    if (!soundOn || ufoOsc) return; var a = audio(); if (!a) return;
    var o = a.createOscillator(), lfo = a.createOscillator(), depth = a.createGain(), g = a.createGain();
    o.type = 'square'; o.frequency.value = 520; lfo.frequency.value = 7; depth.gain.value = 140; g.gain.value = 0.018;
    lfo.connect(depth); depth.connect(o.frequency); o.connect(g); g.connect(a.destination);
    o.start(); lfo.start(); ufoOsc = { o: o, lfo: lfo };
  }
  function stopUfoSound() {
    if (!ufoOsc) return;
    try { ufoOsc.o.stop(); ufoOsc.lfo.stop(); } catch (e) {}
    ufoOsc = null;
  }
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('pinv-sound', on ? '1' : '0'); } catch (e) {}
    if (!on) stopUfoSound(); else if (ufo && state === 'run') startUfoSound();
    if (soundBtn) soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni';
  }

  // ---------- shields: the letters T, E, L and A as destructible cell masks ----------
  var SACK_W = 60, SACK_H = 54, CELL = 3, LETTERS = ['T', 'E', 'L', 'A'];
  function makeSackMask(letter) {
    var c = document.createElement('canvas'); c.width = SACK_W; c.height = SACK_H;
    var g = c.getContext('2d');
    g.font = '900 64px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    var w = g.measureText(letter).width, sx = Math.min(1.35, (SACK_W - 4) / w);
    g.translate(SACK_W / 2, SACK_H - 3); g.scale(sx, 1.1); g.fillStyle = '#000'; g.fillText(letter, 0, 0);
    var data = g.getImageData(0, 0, SACK_W, SACK_H).data, mask = [];
    for (var y = 0; y < Math.round(SACK_H / CELL); y++) {
      mask.push([]);
      for (var x = 0; x < SACK_W / CELL; x++) {
        var px = Math.floor((x + 0.5) * CELL), py = Math.floor((y + 0.5) * CELL);
        mask[y].push(data[(py * SACK_W + px) * 4 + 3] > 110 ? 1 : 0);
      }
    }
    return mask;
  }
  function makeSacks() {
    sacks = [];
    var n = LETTERS.length, gap = (W - n * SACK_W) / (n + 1);
    for (var i = 0; i < n; i++) sacks.push({ x: gap + i * (SACK_W + gap), y: SHIELD_Y, mask: makeSackMask(LETTERS[i]) });
  }
  function sackHit(px, py, radius) {
    for (var i = 0; i < sacks.length; i++) {
      var s = sacks[i];
      if (px < s.x || px >= s.x + SACK_W || py < s.y || py >= s.y + SACK_H) continue;
      var cx = Math.floor((px - s.x) / CELL), cy = Math.floor((py - s.y) / CELL);
      if (!s.mask[cy] || !s.mask[cy][cx]) continue;
      for (var y = -radius; y <= radius; y++)
        for (var x = -radius; x <= radius; x++)
          if (x * x + y * y <= radius * radius + 1 && s.mask[cy + y] && s.mask[cy + y][cx + x] !== undefined && Math.random() < 0.85)
            s.mask[cy + y][cx + x] = 0;
      return true;
    }
    return false;
  }
  function eraseRect(x, y, w, h) {
    sacks.forEach(function (s) {
      for (var cy = 0; cy < s.mask.length; cy++) for (var cx = 0; cx < s.mask[cy].length; cx++) {
        var px = s.x + cx * CELL, py = s.y + cy * CELL;
        if (px + CELL > x && px < x + w && py + CELL > y && py < y + h) s.mask[cy][cx] = 0;
      }
    });
  }

  // ---------- flow ----------
  function newWave() {
    inv = [];
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) inv.push({ c: c, r: r, type: ROW_TYPE[r], alive: true });
    fx = (W - COLS * CW) / 2; fy = 96 + Math.min(wave - 1, 6) * 14;
    dir = 1; dropNext = false; anim = 0; stepT = 0.4;
    makeSacks();
    shot = null; bombs = []; bombT = 1.2; booms = []; popups = [];
    ufo = null; ufoT = 14 + Math.random() * 8; stopUfoSound();
  }

  function start() {
    audio();
    score = 0; wave = 1; lives = 3; extraGiven = false; endWhy = ''; t = 0;
    player = { x: W / 2 - 17, w: 34, h: 18 };
    ground = []; for (var i = 0; i < W / 2; i++) ground.push(1);
    newWave(); dying = 0; waveT = 1.4;
    state = 'run'; startBtn.textContent = 'Tauko'; msg('Aalto 1. Eläkeuhat lähestyvät.');
    last = performance.now(); hud();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === 'run') { state = 'pause'; startBtn.textContent = 'Jatka'; stopUfoSound(); draw(); }
    else if (state === 'pause') {
      state = 'run'; startBtn.textContent = 'Tauko'; if (ufo) startUfoSound();
      last = performance.now(); requestAnimationFrame(loop);
    }
  }

  function end(why) {
    state = 'over'; endWhy = why || ''; startBtn.textContent = 'Uusi peli'; stopUfoSound();
    if (score > best) { best = score; try { localStorage.setItem('pinv-best', String(best)); } catch (e) {} }
    msg(why === 'invaded' ? 'Uhat ehtivät perille. Peli päättyi, pisteet ' + score + '.' : 'Eläkerahasto ehtyi. Peli päättyi, pisteet ' + score + '.');
    hud(); draw();
  }

  function msg(s) { msgEl.textContent = s; }
  function hud() {
    if (scoreEl) scoreEl.textContent = score;
    if (waveEl) waveEl.textContent = wave;
    if (livesEl) livesEl.textContent = lives > 0 ? new Array(lives + 1).join('♥ ').trim() : '–';
    if (bestEl) bestEl.textContent = best;
  }
  function addScore(n) {
    score += n;
    if (!extraGiven && score >= EXTRA_LIFE) {
      extraGiven = true; lives++; msg('Lisähenki! Eläkerahasto sai sijoitustuottoja.');
      tone(660, 0.12, 'square', 0.04); setTimeout(function () { tone(990, 0.2, 'square', 0.04); }, 120);
    }
    hud();
  }

  // ---------- update ----------
  function loop(now) {
    if (state !== 'run') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    if (state === 'run') requestAnimationFrame(loop);
  }

  function update(dt) {
    t += dt;
    updateFx(dt);
    if (waveT > 0) { waveT -= dt; updatePlayer(dt, false); return; }
    if (dying > 0) {
      dying -= dt;
      if (dying <= 0) {
        if (lives <= 0) { end('fund'); return; }
        player.x = W / 2 - player.w / 2;
      }
      return;
    }
    updatePlayer(dt, true);
    updateShot(dt);
    if (!stepFormation(dt)) return;
    updateBombs(dt);
    updateUfo(dt);
    if (!inv.some(function (o) { return o.alive; })) {
      wave++; newWave(); waveT = 1.8; hud();
      msg('Aalto ' + (wave - 1) + ' torjuttu! Seuraava aalto alkaa alempaa.');
    }
  }

  function updatePlayer(dt, canShoot) {
    var vx = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    player.x = Math.max(8, Math.min(W - player.w - 8, player.x + vx * 200 * dt));
    if (canShoot && keys.fire && !shot) {
      shot = { x: player.x + player.w / 2, y: PLAYER_Y - 2 };
      tone(900, 0.1, 'square', 0.025, 260);
    }
  }

  function updateShot(dt) {
    if (!shot) return;
    var dist = 620 * dt, n = Math.ceil(dist / 4);
    for (var s = 0; s < n && shot; s++) {
      shot.y -= dist / n;
      if (shot.y < 44) { booms.push({ x: shot.x, y: 46, t: 0.2, kind: 'spark' }); shot = null; break; }
      if (sackHit(shot.x, shot.y, 2)) { shot = null; break; }
      for (var b = 0; b < bombs.length; b++) {
        if (Math.abs(bombs[b].x - shot.x) < 5 && Math.abs(bombs[b].y - shot.y) < 9) {
          booms.push({ x: shot.x, y: shot.y, t: 0.2, kind: 'spark' }); bombs.splice(b, 1); shot = null; break;
        }
      }
      if (!shot) break;
      for (var i = 0; i < inv.length; i++) {
        var o = inv[i]; if (!o.alive) continue;
        var x = invX(o), y = invY(o);
        if (shot.x >= x && shot.x <= x + IW && shot.y >= y && shot.y <= y + IH) {
          o.alive = false; shot = null;
          booms.push({ x: x + IW / 2, y: y + IH / 2, t: 0.25, kind: 'inv', color: TYPES[o.type].color });
          noise(0.12, 0.06); addScore(TYPES[o.type].points);
          break;
        }
      }
      if (!shot) break;
      if (ufo && shot.x >= ufo.x && shot.x <= ufo.x + UFO_W && shot.y >= UFO_Y && shot.y <= UFO_Y + UFO_H) {
        var pts = UFO_POINTS[Math.floor(Math.random() * UFO_POINTS.length)];
        popups.push({ x: ufo.x + UFO_W / 2, y: UFO_Y + UFO_H / 2, text: String(pts), t: 1.5 });
        booms.push({ x: ufo.x + UFO_W / 2, y: UFO_Y + UFO_H / 2, t: 0.4, kind: 'inv', color: '#ff5e57' });
        msg('Eläkeuudistus torjuttu: ' + pts + ' pistettä.');
        ufo = null; shot = null; stopUfoSound(); tone(1400, 0.4, 'square', 0.04, 200); addScore(pts);
      }
    }
  }

  // The formation moves in discrete steps; fewer invaders means faster steps.
  function stepFormation(dt) {
    stepT -= dt;
    if (stepT > 0) return true;
    var list = alive(), n = list.length;
    if (!n) return true;
    stepT = (0.022 + 0.6 * Math.pow(n / (COLS * ROWS), 1.15)) * Math.pow(0.92, Math.min(wave - 1, 6));
    if (dropNext) { fy += 14; dir = -dir; dropNext = false; }
    else {
      var dx = dir * (n === 1 ? 8 : n <= 4 ? 6 : 4), minX = Infinity, maxX = -Infinity;
      fx += dx;
      list.forEach(function (o) { var x = invX(o); minX = Math.min(minX, x); maxX = Math.max(maxX, x + IW); });
      if ((dir > 0 && maxX >= W - 8) || (dir < 0 && minX <= 8)) dropNext = true;
    }
    anim ^= 1;
    tone(BEAT[beatI++ % 4], 0.08, 'square', 0.05);
    var invaded = false;
    list.forEach(function (o) {
      var x = invX(o), y = invY(o);
      if (y + IH > SHIELD_Y) eraseRect(x, y, IW, IH);
      if (y + IH >= PLAYER_Y) invaded = true;
    });
    if (invaded) {
      lives = 0; hud();
      booms.push({ x: player.x + player.w / 2, y: PLAYER_Y + 8, t: 0.8, kind: 'big' });
      noise(0.6, 0.1); end('invaded'); return false;
    }
    return true;
  }

  function updateBombs(dt) {
    var list = alive();
    bombT -= dt;
    var maxB = Math.min(3, 1 + Math.ceil(wave / 2));
    if (bombT <= 0 && bombs.length < maxB && list.length) {
      bombT = (0.45 + Math.random() * 0.9) * Math.pow(0.9, Math.min(wave - 1, 6));
      var cols = {};
      list.forEach(function (o) { if (!cols[o.c] || cols[o.c].r < o.r) cols[o.c] = o; });
      var shooters = Object.keys(cols).map(function (k) { return cols[k]; }), o;
      if (Math.random() < 0.35) {
        var pc = player.x + player.w / 2;
        o = shooters.reduce(function (a, b) { return Math.abs(invX(b) + IW / 2 - pc) < Math.abs(invX(a) + IW / 2 - pc) ? b : a; });
      } else o = shooters[Math.floor(Math.random() * shooters.length)];
      var kind = TYPES[o.type].bomb;
      bombs.push({ x: invX(o) + IW / 2, y: invY(o) + IH, kind: kind, a: 0,
        vy: (kind === 'plus' ? 205 : kind === 'zig' ? 150 : 170) + Math.min(wave - 1, 6) * 12 });
    }
    for (var i = bombs.length - 1; i >= 0; i--) {
      var b = bombs[i], dist = b.vy * dt, n = Math.ceil(dist / 3), gone = false;
      b.a += dt;
      for (var s = 0; s < n && !gone; s++) {
        b.y += dist / n;
        if (b.y >= GROUND_Y) {
          var gi = Math.floor(b.x / 2);
          for (var k = -2; k <= 2; k++) if (ground[gi + k] !== undefined && Math.random() < 0.7) ground[gi + k] = 0;
          booms.push({ x: b.x, y: GROUND_Y - 2, t: 0.2, kind: 'spark' }); gone = true;
        } else if (sackHit(b.x, b.y, 3)) gone = true;
        else if (b.x >= player.x && b.x <= player.x + player.w && b.y >= PLAYER_Y + 2 && b.y <= PLAYER_Y + player.h) {
          killPlayer(); return;
        }
      }
      if (gone) bombs.splice(i, 1);
    }
  }

  function killPlayer() {
    lives--; hud(); dying = 1.6; bombs = []; shot = null;
    booms.push({ x: player.x + player.w / 2, y: PLAYER_Y + 8, t: 1.4, kind: 'big' });
    if (ufo) { ufo = null; stopUfoSound(); }
    noise(0.7, 0.1);
    msg(lives > 0 ? 'Osuma! Henkiä jäljellä ' + lives + '.' : 'Viimeinenkin henki meni.');
  }

  function updateUfo(dt) {
    if (!ufo) {
      ufoT -= dt;
      if (ufoT <= 0) {
        ufoT = 18 + Math.random() * 10;
        if (alive().length >= 8) {
          var d = Math.random() < 0.5 ? 1 : -1;
          ufo = { x: d > 0 ? -UFO_W : W, dir: d };
          startUfoSound(); msg('Eläkeuudistus lentää yläpuolella!');
        }
      }
      return;
    }
    ufo.x += ufo.dir * 85 * dt;
    if (ufo.x > W + 4 || ufo.x < -UFO_W - 4) { ufo = null; stopUfoSound(); }
  }

  function updateFx(dt) {
    booms.forEach(function (b) { b.t -= dt; });
    booms = booms.filter(function (b) { return b.t > 0; });
    popups.forEach(function (p) { p.t -= dt; });
    popups = popups.filter(function (p) { return p.t > 0; });
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function text(s, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT; ctx.fillStyle = color;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  }

  // Ice cube that freezes the index
  function drawFreeze(x, y, f) {
    ctx.fillStyle = '#bfefff';
    (f ? [4, 11.5, 19] : [7.5, 15.5]).forEach(function (l) {
      ctx.beginPath(); ctx.moveTo(x + l, y + 15); ctx.lineTo(x + l + 3, y + 15); ctx.lineTo(x + l + 1.5, y + 20); ctx.fill();
    });
    ctx.fillStyle = '#7fd3f7'; rr(x + 2, y + 1, 22, 15, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(x + 4, y + 3, 6, 2);
    ctx.fillStyle = '#0b2a3d'; ctx.fillRect(x + 7, y + 5, 3, 3); ctx.fillRect(x + 16, y + 5, 3, 3);
    text('0%', x + 13, y + 12, 7, '#0b2a3d', 'center', 800);
  }
  // Walking calendar that adds a year
  function drawAge(x, y, f) {
    ctx.fillStyle = '#f5b041';
    if (f) { ctx.fillRect(x, y + 1, 3, 8); ctx.fillRect(x + 23, y + 1, 3, 8); }
    else { ctx.fillRect(x, y + 8, 3, 8); ctx.fillRect(x + 23, y + 8, 3, 8); }
    ctx.fillStyle = '#fdfefe'; ctx.fillRect(x + 3, y + 2, 20, 14);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(x + 3, y + 2, 20, 4);
    ctx.fillStyle = '#2c3e50'; ctx.fillRect(x + 7, y, 2, 4); ctx.fillRect(x + 17, y, 2, 4);
    text('+1v', x + 13, y + 11.5, 8, '#2c3e50', 'center', 800);
    ctx.fillStyle = '#f5b041';
    if (f) { ctx.fillRect(x + 6, y + 16, 3, 4); ctx.fillRect(x + 17, y + 16, 3, 3); }
    else { ctx.fillRect(x + 6, y + 16, 3, 3); ctx.fillRect(x + 17, y + 16, 3, 4); }
  }
  // Crab-legged chart with a folded corner and a bent index line
  function drawFold(x, y, f) {
    ctx.strokeStyle = '#7bd389'; ctx.lineWidth = 2; ctx.beginPath();
    var a = f ? 18 : 20, b = f ? 20 : 18;
    ctx.moveTo(x + 4, y + 13); ctx.lineTo(x, y + a); ctx.moveTo(x + 8, y + 15); ctx.lineTo(x + 6, y + b);
    ctx.moveTo(x + 22, y + 13); ctx.lineTo(x + 26, y + a); ctx.moveTo(x + 18, y + 15); ctx.lineTo(x + 20, y + b);
    ctx.stroke();
    ctx.fillStyle = '#7bd389'; ctx.beginPath();
    ctx.moveTo(x + 2, y + 1); ctx.lineTo(x + 19, y + 1); ctx.lineTo(x + 24, y + 6); ctx.lineTo(x + 24, y + 15); ctx.lineTo(x + 2, y + 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1e5631'; ctx.beginPath(); ctx.moveTo(x + 19, y + 1); ctx.lineTo(x + 19, y + 6); ctx.lineTo(x + 24, y + 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0b3d1f'; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(x + 4, y + 13); ctx.lineTo(x + 10, y + 7); ctx.lineTo(x + 14, y + 9); ctx.lineTo(x + 21, y + 12); ctx.stroke();
    ctx.fillStyle = '#0b3d1f'; ctx.fillRect(x + 6, y + 3, 2, 2); ctx.fillRect(x + 12, y + 3, 2, 2);
  }
  var DRAW_TYPE = [drawFreeze, drawAge, drawFold];

  function drawUfo(x, y) {
    ctx.fillStyle = '#ffd1cf'; ctx.beginPath(); ctx.ellipse(x + 22, y + 8, 10, 7, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ff5e57'; ctx.beginPath(); ctx.ellipse(x + 22, y + 11, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    for (var i = 0; i < 5; i++) {
      ctx.fillStyle = (i + Math.floor(t * 8)) % 2 ? '#fdfefe' : '#7a1712';
      ctx.fillRect(x + 6 + i * 7.5, y + 10, 3, 3);
    }
    text('§', x + 22, y + 5, 8, '#7a1712', 'center', 800);
  }

  function drawCannon(x, y, s, label) {
    ctx.fillStyle = '#5fd3c6';
    ctx.fillRect(x, y + 8 * s, 34 * s, 10 * s);
    ctx.fillRect(x + 5 * s, y + 5 * s, 24 * s, 4 * s);
    ctx.fillRect(x + 15 * s, y, 4 * s, 6 * s);
    if (label) text('TyEL', x + 17, y + 13.5, 7, '#0d1b2a', 'center', 800);
  }

  function drawSack(s) {
    for (var y = 0; y < s.mask.length; y++) for (var x = 0; x < s.mask[y].length; x++) {
      if (!s.mask[y][x]) continue;
      var py = y * CELL;
      ctx.fillStyle = py >= 8 && py <= 14 ? '#8a5508' : '#c99540';
      ctx.fillRect(s.x + x * CELL, s.y + py, CELL, CELL);
    }
    ctx.save(); ctx.beginPath();
    for (var yy = 0; yy < s.mask.length; yy++) for (var xx = 0; xx < s.mask[yy].length; xx++)
      if (s.mask[yy][xx]) ctx.rect(s.x + xx * CELL, s.y + yy * CELL, CELL, CELL);
    ctx.clip();
    text('€', s.x + SACK_W / 2, s.y + 34, 24, '#8a5508', 'center', 700);
    ctx.restore();
  }

  function drawBomb(b) {
    if (b.kind === 'flake') {
      ctx.save(); ctx.translate(b.x, b.y - 4); ctx.rotate(b.a * 6); ctx.strokeStyle = '#bfefff'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (var i = 0; i < 3; i++) { var an = i * Math.PI / 3; ctx.moveTo(-Math.cos(an) * 4, -Math.sin(an) * 4); ctx.lineTo(Math.cos(an) * 4, Math.sin(an) * 4); }
      ctx.stroke(); ctx.restore();
    } else if (b.kind === 'plus') {
      text('+1', b.x, b.y - 5, 10, '#f5b041', 'center', 800);
    } else {
      var p = Math.floor(b.a * 12) % 2 ? 1 : -1;
      ctx.strokeStyle = '#ef6f6c'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(b.x, b.y - 12); ctx.lineTo(b.x + 3 * p, b.y - 8); ctx.lineTo(b.x - 3 * p, b.y - 4); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }

  function drawBoom(b) {
    if (b.kind === 'big') {
      var on = Math.floor(b.t * 10) % 2;
      ctx.fillStyle = on ? '#5fd3c6' : '#f4d03f';
      for (var i = 0; i < 14; i++) {
        var an = i * 2.4 + (on ? 0.5 : 0), r = 6 + (i * 7) % 16;
        ctx.fillRect(b.x + Math.cos(an) * r - 2, b.y + Math.sin(an) * r * 0.6 - 2, 4, 3);
      }
      return;
    }
    ctx.strokeStyle = b.color || '#fdfefe'; ctx.lineWidth = 2; ctx.beginPath();
    var n = b.kind === 'spark' ? 5 : 8, rad = b.kind === 'spark' ? 5 : 11;
    for (var k = 0; k < n; k++) {
      var a = k * Math.PI * 2 / n;
      ctx.moveTo(b.x + Math.cos(a) * rad * 0.4, b.y + Math.sin(a) * rad * 0.4);
      ctx.lineTo(b.x + Math.cos(a) * rad, b.y + Math.sin(a) * rad);
    }
    ctx.stroke();
  }

  function pad4(n) { var s = String(n); while (s.length < 4) s = '0' + s; return s; }

  function draw() {
    ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, W, H);
    // score header
    text('PISTEET', 20, 14, 11, '#8fa3b8', 'left', 700);
    text('ENNÄTYS', W / 2, 14, 11, '#8fa3b8', 'center', 700);
    text('AALTO', W - 20, 14, 11, '#8fa3b8', 'right', 700);
    text(pad4(score), 20, 32, 18, '#fdfefe', 'left', 800);
    text(pad4(Math.max(best, score)), W / 2, 32, 18, '#fdfefe', 'center', 800);
    text(String(wave), W - 20, 32, 18, '#fdfefe', 'right', 800);

    if (state === 'idle' || !inv) { drawAttract(); return; }

    if (ufo) drawUfo(ufo.x, UFO_Y);
    inv.forEach(function (o) { if (o.alive) DRAW_TYPE[o.type](invX(o), invY(o), anim); });
    sacks.forEach(drawSack);
    if (!(dying > 0) && !(state === 'over' && endWhy === 'invaded')) drawCannon(player.x, PLAYER_Y, 1, true);
    if (shot) { ctx.fillStyle = '#fdfefe'; ctx.fillRect(shot.x - 1, shot.y - 9, 2, 9); }
    bombs.forEach(drawBomb);
    booms.forEach(drawBoom);
    popups.forEach(function (p) { text(p.text, p.x, p.y, 14, '#ff8a80', 'center', 800); });

    // eroding ground line and remaining lives
    ctx.fillStyle = '#3ddc84';
    for (var i = 0; i < ground.length; i++) if (ground[i]) ctx.fillRect(i * 2, GROUND_Y, 2, 2);
    text(String(Math.max(0, lives)), 18, 592, 12, '#fdfefe', 'center', 800);
    for (var l = 0; l < Math.min(lives - 1, 5); l++) drawCannon(32 + l * 28, 586, 0.6, false);

    if (waveT > 0) {
      text('AALTO ' + wave, W / 2, 330, 30, '#fdfefe', 'center', 800);
      text(wave === 1 ? 'Puolusta eläkkeitä!' : 'Uhat aloittavat alempaa.', W / 2, 362, 14, '#c9d3df', 'center', 500);
    }
    if (state === 'pause') overlay('TAUKO', 'Uhatkin pitävät kahvitauon.');
    if (state === 'over') overlay('PELI OHI', endWhy === 'invaded' ? 'Uhat ehtivät perille. Eläkkeet sopeutettiin.' : 'Eläkerahasto ehtyi. Pisteet ' + score + '.');
  }

  function drawAttract() {
    text('PENSION', W / 2, 108, 40, '#fdfefe', 'center', 900);
    text('INVADERS', W / 2, 150, 40, '#3ddc84', 'center', 900);
    text('Puolusta eläkkeitä eläkeuhkia vastaan', W / 2, 186, 14, '#c9d3df', 'center', 500);
    text('PISTETAULUKKO', W / 2, 236, 13, '#8fa3b8', 'center', 700);
    var y0 = 262, rows = [
      [function (x, y) { drawUfo(x - 9, y + 1); }, '= ? pistettä', 'Eläkeuudistus'],
      [function (x, y) { drawFreeze(x, y, 0); }, '= 30 pistettä', TYPES[0].label],
      [function (x, y) { drawAge(x, y, 0); }, '= 20 pistettä', TYPES[1].label],
      [function (x, y) { drawFold(x, y, 0); }, '= 10 pistettä', TYPES[2].label]
    ];
    rows.forEach(function (r, i) {
      var y = y0 + i * 40;
      r[0](110, y);
      text(r[1], 150, y + 10, 15, '#fdfefe', 'left', 700);
      text(r[2], 270, y + 10, 13, '#8fa3b8', 'left', 500);
    });
    text('Paina Aloita', W / 2, 440, 16, '#f4d03f', 'center', 700);
    drawCannon(W / 2 - 17, PLAYER_Y, 1, true);
    ctx.fillStyle = '#3ddc84'; ctx.fillRect(0, GROUND_Y, W, 2);
  }

  function overlay(title, sub) {
    ctx.fillStyle = 'rgba(5,8,15,0.85)'; ctx.fillRect(0, H / 2 - 60, W, 120);
    text(title, W / 2, H / 2 - 16, 30, '#fdfefe', 'center', 800);
    text(sub, W / 2, H / 2 + 20, 15, '#c9d3df', 'center', 400);
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ' ': 'fire', ArrowUp: 'fire' };
  document.addEventListener('keydown', function (e) {
    if (state !== 'run' && state !== 'pause') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { togglePause(); e.preventDefault(); return; }
    if (e.key === 'm' || e.key === 'M') { setSound(!soundOn); e.preventDefault(); return; }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); keys[k] = true;
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });

  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    var on = function (e) { keys[k] = true; e.preventDefault(); }, off = function () { keys[k] = false; };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off);
    b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
  });

  startBtn.addEventListener('click', function () {
    if (state === 'run' || state === 'pause') togglePause(); else start();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); });

  // Test hook, only active with #pinv-debug in the URL
  if (location.hash === '#pinv-debug') {
    window.pinvDebug = {
      info: function () {
        return { state: state, wave: wave, score: score, lives: lives, alive: inv && alive().length, bombs: bombs && bombs.length,
          ufo: !!ufo, fy: fy, fx: fx, dir: dir, waveT: waveT, dying: dying };
      },
      step: function (sec) { var n = Math.round(sec * 60); for (var i = 0; i < n && state === 'run'; i++) update(1 / 60); draw(); return this.info(); },
      killAll: function () { inv.forEach(function (o) { o.alive = false; }); },
      kill: function (n) { alive().slice(0, n).forEach(function (o) { o.alive = false; }); },
      ufoNow: function () { ufoT = 0; },
      ufo: function () { return ufo; },
      keys: keys, canvas: canvas, draw: draw,
      sacks: function () { return sacks.map(function (s) { return s.mask.reduce(function (n, r) { return n + r.reduce(function (a, b) { return a + b; }, 0); }, 0); }); },
      set: function (o) { if ('fy' in o) fy = o.fy; if ('lives' in o) lives = o.lives; if ('waveT' in o) waveT = o.waveT; if ('state' in o) state = o.state; if ('px' in o) player.x = o.px; }
    };
  }

  setSound(soundOn);
  window.addEventListener('resize', resize);
  resize(); hud();
})();
