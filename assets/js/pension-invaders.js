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
  var dying = 0, waveT = 0, keys = {}, last = 0, t = 0, best = 0, parts = [], shake = 0;
  try { best = parseInt(localStorage.getItem('pinv-best') || '0', 10) || 0; } catch (e) {}

  function boom(o) { o.max = o.t; booms.push(o); }
  function burst(x, y, color, n, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7), life = 0.35 + Math.random() * 0.5;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.2, life: life, max: life, color: color, size: 1.5 + Math.random() * 2 });
    }
  }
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
      if (parts.length < 400) burst(px, py, '#f0c460', 3, 70);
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
    shot = null; bombs = []; bombT = 1.2; booms = []; popups = []; parts = [];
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
    state = 'over'; endT = performance.now(); endWhy = why || ''; startBtn.textContent = 'Uusi peli'; stopUfoSound();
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
      if (shot.y < 44) { boom({ x: shot.x, y: 46, t: 0.2, kind: 'spark' }); shot = null; break; }
      if (sackHit(shot.x, shot.y, 2)) { shot = null; break; }
      for (var b = 0; b < bombs.length; b++) {
        if (Math.abs(bombs[b].x - shot.x) < 5 && Math.abs(bombs[b].y - shot.y) < 9) {
          boom({ x: shot.x, y: shot.y, t: 0.2, kind: 'spark' }); bombs.splice(b, 1); shot = null; break;
        }
      }
      if (!shot) break;
      for (var i = 0; i < inv.length; i++) {
        var o = inv[i]; if (!o.alive) continue;
        var x = invX(o), y = invY(o);
        if (shot.x >= x && shot.x <= x + IW && shot.y >= y && shot.y <= y + IH) {
          o.alive = false; shot = null;
          boom({ x: x + IW / 2, y: y + IH / 2, t: 0.25, kind: 'inv', color: TYPES[o.type].color });
          burst(x + IW / 2, y + IH / 2, TYPES[o.type].color, 16, 150); noise(0.12, 0.06); addScore(TYPES[o.type].points);
          break;
        }
      }
      if (!shot) break;
      if (ufo && shot.x >= ufo.x && shot.x <= ufo.x + UFO_W && shot.y >= UFO_Y && shot.y <= UFO_Y + UFO_H) {
        var pts = UFO_POINTS[Math.floor(Math.random() * UFO_POINTS.length)];
        popups.push({ x: ufo.x + UFO_W / 2, y: UFO_Y + UFO_H / 2, text: String(pts), t: 1.5 });
        boom({ x: ufo.x + UFO_W / 2, y: UFO_Y + UFO_H / 2, t: 0.4, kind: 'inv', color: '#ff5e57' });
        burst(ufo.x + UFO_W / 2, UFO_Y + UFO_H / 2, '#ff8a80', 30, 200); burst(ufo.x + UFO_W / 2, UFO_Y + UFO_H / 2, '#fff3a0', 12, 120);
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
    stepT = Math.max(0.03, (0.02 + 0.15 * Math.pow(n / (COLS * ROWS), 1.1)) * Math.pow(0.9, Math.min(wave - 1, 6)));
    if (dropNext) { fy += 14; dir = -dir; dropNext = false; }
    else {
      var dx = dir * (n === 1 ? 9 : n <= 4 ? 7 : 6), minX = Infinity, maxX = -Infinity;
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
      boom({ x: player.x + player.w / 2, y: PLAYER_Y + 8, t: 0.8, kind: 'big' });
      shake = 0.6; burst(player.x + player.w / 2, PLAYER_Y + 8, '#5fd3c6', 36, 220); noise(0.6, 0.1); end('invaded'); return false;
    }
    return true;
  }

  function updateBombs(dt) {
    var list = alive();
    bombT -= dt;
    var maxB = Math.min(3, 1 + Math.ceil(wave / 2));
    if (bombT <= 0 && bombs.length < maxB && list.length) {
      bombT = (0.35 + Math.random() * 0.75) * Math.pow(0.9, Math.min(wave - 1, 6));
      var cols = {};
      list.forEach(function (o) { if (!cols[o.c] || cols[o.c].r < o.r) cols[o.c] = o; });
      var shooters = Object.keys(cols).map(function (k) { return cols[k]; }), o;
      if (Math.random() < 0.35) {
        var pc = player.x + player.w / 2;
        o = shooters.reduce(function (a, b) { return Math.abs(invX(b) + IW / 2 - pc) < Math.abs(invX(a) + IW / 2 - pc) ? b : a; });
      } else o = shooters[Math.floor(Math.random() * shooters.length)];
      var kind = TYPES[o.type].bomb;
      bombs.push({ x: invX(o) + IW / 2, y: invY(o) + IH, kind: kind, a: 0,
        vy: (kind === 'plus' ? 230 : kind === 'zig' ? 175 : 195) + Math.min(wave - 1, 6) * 14 });
    }
    for (var i = bombs.length - 1; i >= 0; i--) {
      var b = bombs[i], dist = b.vy * dt, n = Math.ceil(dist / 3), gone = false;
      b.a += dt;
      for (var s = 0; s < n && !gone; s++) {
        b.y += dist / n;
        if (b.y >= GROUND_Y) {
          var gi = Math.floor(b.x / 2);
          for (var k = -2; k <= 2; k++) if (ground[gi + k] !== undefined && Math.random() < 0.7) ground[gi + k] = 0;
          boom({ x: b.x, y: GROUND_Y - 2, t: 0.2, kind: 'spark', color: '#3ddc84' }); burst(b.x, GROUND_Y - 1, '#3ddc84', 4, 80); gone = true;
        } else if (sackHit(b.x, b.y, 3)) gone = true;
        else if (b.x >= player.x && b.x <= player.x + player.w && b.y >= PLAYER_Y + 2 && b.y <= PLAYER_Y + player.h) {
          killPlayer(); return;
        }
      }
      if (gone) bombs.splice(i, 1);
    }
  }

  function killPlayer() {
    lives--; hud(); dying = 1.6; bombs = []; shot = null; shake = 0.5;
    burst(player.x + player.w / 2, PLAYER_Y + 8, '#5fd3c6', 36, 220); burst(player.x + player.w / 2, PLAYER_Y + 8, '#f4d03f', 20, 160);
    boom({ x: player.x + player.w / 2, y: PLAYER_Y + 8, t: 1.4, kind: 'big' });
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
    ufo.x += ufo.dir * 110 * dt;
    if (ufo.x > W + 4 || ufo.x < -UFO_W - 4) { ufo = null; stopUfoSound(); }
  }

  function updateFx(dt) {
    booms.forEach(function (b) { b.t -= dt; });
    booms = booms.filter(function (b) { return b.t > 0; });
    parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.vx *= 0.98; p.life -= dt; });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (shake > 0) shake = Math.max(0, shake - dt);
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
  function lin(x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (st, i) { g.addColorStop(i / (stops.length - 1), st); });
    return g;
  }
  function glow(color, blur) { ctx.shadowColor = color; ctx.shadowBlur = blur * scale * (window.devicePixelRatio || 1); }
  function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }

  // Sprites are drawn once into small high-resolution canvases with a soft glow.
  var SPR_R = 3, sprites = {};
  function sprite(key, w, h, pad, glowColor, fn) {
    if (sprites[key]) return sprites[key];
    var c = document.createElement('canvas'); c.width = (w + pad * 2) * SPR_R; c.height = (h + pad * 2) * SPR_R;
    var saved = ctx; ctx = c.getContext('2d');
    ctx.scale(SPR_R, SPR_R); ctx.translate(pad, pad);
    if (glowColor) { ctx.shadowColor = glowColor; ctx.shadowBlur = 5 * SPR_R; }
    fn();
    ctx = saved;
    sprites[key] = { c: c, pad: pad, w: w, h: h };
    return sprites[key];
  }
  function blit(sp, x, y) { ctx.drawImage(sp.c, x - sp.pad, y - sp.pad, sp.w + sp.pad * 2, sp.h + sp.pad * 2); }

  // Ice cube that freezes the index
  function drawFreeze(f) {
    ctx.fillStyle = lin(0, 14, 0, 21, ['#e8fbff', '#8fd8f5']);
    (f ? [4, 11.5, 19] : [7.5, 15.5]).forEach(function (l) {
      ctx.beginPath(); ctx.moveTo(l, 14); ctx.lineTo(l + 3.4, 14); ctx.lineTo(l + 1.7, 21); ctx.closePath(); ctx.fill();
    });
    ctx.fillStyle = lin(0, 1, 0, 16, ['#d4f5ff', '#7fd3f7', '#3a9fd0']); rr(2, 1, 22, 15, 4); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 0.8; rr(2.5, 1.5, 21, 14, 3.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(4.5, 3, 7, 1.6); ctx.fillRect(4.5, 3, 1.6, 4);
    ctx.fillStyle = '#0b2a3d'; ctx.fillRect(7, 5, 3.4, 3.4); ctx.fillRect(15.6, 5, 3.4, 3.4);
    ctx.fillStyle = '#fff'; ctx.fillRect(8.6, 5.3, 1.2, 1.2); ctx.fillRect(17.2, 5.3, 1.2, 1.2);
    ctx.fillStyle = '#0b2a3d'; ctx.fillRect(6.4, 3.8, 4.5, 0.9); ctx.fillRect(15.1, 3.8, 4.5, 0.9);
    text('0%', 13, 12.2, 6.5, '#0b2a3d', 'center', 900);
  }
  // Walking calendar that adds a year
  function drawAge(f) {
    ctx.fillStyle = '#f5b041';
    var ay = f ? 1 : 8;
    ctx.fillRect(0, ay, 3, 8); ctx.fillRect(23, ay, 3, 8);
    ctx.beginPath(); ctx.arc(1.5, f ? ay : ay + 8, 2.2, 0, Math.PI * 2); ctx.arc(24.5, f ? ay : ay + 8, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lin(0, 2, 0, 16, ['#ffffff', '#dfe6ec']); rr(3, 2, 20, 14, 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lin(0, 2, 0, 6, ['#ff6b5b', '#c0392b']); rr(3, 2, 20, 4.5, 2); ctx.fill();
    ctx.fillStyle = '#2c3e50'; rr(6.5, 0, 2.4, 4.6, 1); ctx.fill(); rr(17, 0, 2.4, 4.6, 1); ctx.fill();
    ctx.strokeStyle = 'rgba(44,62,80,0.18)'; ctx.lineWidth = 0.5; ctx.beginPath();
    for (var i = 1; i < 4; i++) { ctx.moveTo(3 + i * 5, 7); ctx.lineTo(3 + i * 5, 16); } ctx.stroke();
    text('+1v', 13, 11.6, 7.5, '#1c2833', 'center', 900);
    ctx.fillStyle = '#d68910';
    if (f) { ctx.fillRect(6, 16, 3, 4); ctx.fillRect(17, 16, 3, 3); ctx.fillRect(5, 19.5, 5, 1.5); }
    else { ctx.fillRect(6, 16, 3, 3); ctx.fillRect(17, 16, 3, 4); ctx.fillRect(16, 19.5, 5, 1.5); }
  }
  // Crab-legged chart with a folded corner and a bent index line
  function drawFold(f) {
    ctx.strokeStyle = '#5cbf6f'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
    var a = f ? 18 : 20.5, b = f ? 20.5 : 18;
    ctx.moveTo(4, 13); ctx.lineTo(0.5, a); ctx.moveTo(8, 15); ctx.lineTo(6, b);
    ctx.moveTo(22, 13); ctx.lineTo(25.5, a); ctx.moveTo(18, 15); ctx.lineTo(20, b);
    ctx.stroke();
    ctx.fillStyle = lin(0, 1, 0, 15, ['#b6f0c0', '#7bd389', '#3f9d55']); ctx.beginPath();
    ctx.moveTo(2, 1); ctx.lineTo(19, 1); ctx.lineTo(24, 6); ctx.lineTo(24, 15); ctx.lineTo(2, 15); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1e5631'; ctx.beginPath(); ctx.moveTo(19, 1); ctx.lineTo(19, 6); ctx.lineTo(24, 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(11,61,31,0.25)'; ctx.lineWidth = 0.5; ctx.beginPath();
    for (var i = 0; i < 3; i++) { ctx.moveTo(3, 6 + i * 3); ctx.lineTo(23, 6 + i * 3); } ctx.stroke();
    ctx.strokeStyle = '#0b3d1f'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(4, 13); ctx.lineTo(9, 7.5); ctx.lineTo(13.5, 9.5); ctx.lineTo(19.5, 12); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(21.5, 13); ctx.lineTo(17.6, 13.2); ctx.lineTo(19.8, 10.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7, 4, 1.9, 0, Math.PI * 2); ctx.arc(13, 4, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b3d1f'; ctx.beginPath(); ctx.arc(7.5, 4.3, 1, 0, Math.PI * 2); ctx.arc(13.5, 4.3, 1, 0, Math.PI * 2); ctx.fill();
  }
  var TYPE_FN = [drawFreeze, drawAge, drawFold];
  function invSprite(type, f) {
    return sprite('inv' + type + f, IW, IH + 1, 6, TYPES[type].color, function () { TYPE_FN[type](f); });
  }

  function drawUfoBody() {
    ctx.fillStyle = lin(0, 1, 0, 9, ['#fff4f2', '#ffc4bd', '#e8857b']);
    ctx.beginPath(); ctx.ellipse(22, 8, 10.5, 7.5, 0, Math.PI, 0); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lin(0, 5, 0, 17, ['#ff8a80', '#ff5e57', '#9b1c16']);
    ctx.beginPath(); ctx.ellipse(22, 11, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(22, 10, 19, 3.6, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(18, 4, 3.5, 1.5, -0.4, 0, Math.PI * 2); ctx.fill();
    text('§', 22, 6, 7.5, '#7a1712', 'center', 900);
  }
  function drawUfo(x, y) {
    blit(sprite('ufo', UFO_W, UFO_H, 8, '#ff5e57', drawUfoBody), x, y);
    for (var i = 0; i < 5; i++) {
      var on = (i + Math.floor(t * 8)) % 2;
      ctx.fillStyle = on ? '#fffbe0' : '#7a1712';
      if (on) glow('#fff3a0', 6);
      ctx.beginPath(); ctx.arc(x + 7.5 + i * 7.25, y + 11.5, 1.6, 0, Math.PI * 2); ctx.fill();
      noGlow();
    }
  }

  function drawCannonBody(label) {
    ctx.fillStyle = lin(0, 8, 0, 18, ['#a8fff3', '#5fd3c6', '#23877c']); rr(0, 8, 34, 10, 3); ctx.fill();
    ctx.fillStyle = lin(0, 4, 0, 9, ['#c8fff8', '#5fd3c6']); rr(5, 4.5, 24, 5, 2); ctx.fill();
    ctx.fillStyle = lin(0, 0, 0, 6, ['#ffffff', '#7ee8dc']); rr(15, -1, 4, 7, 1.5); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(2, 9.2, 30, 1);
    if (label) text('TyEL', 17, 13.6, 6.8, '#06323a', 'center', 900);
  }
  function drawCannon(x, y, s, label) {
    var sp = sprite('cannon' + (label ? 'L' : ''), 34, 18, 6, '#5fd3c6', function () { drawCannonBody(label); });
    ctx.drawImage(sp.c, x - sp.pad * s, y - sp.pad * s, (sp.w + sp.pad * 2) * s, (sp.h + sp.pad * 2) * s);
  }

  // The letter shields get a bevel: lit top edges, shaded bottom edges.
  function drawSack(s) {
    var m = s.mask, rows = m.length;
    for (var y = 0; y < rows; y++) for (var x = 0; x < m[y].length; x++) {
      if (!m[y][x]) continue;
      var top = !m[y - 1] || !m[y - 1][x], bottom = !m[y + 1] || !m[y + 1][x];
      var left = !m[y][x - 1], right = !m[y][x + 1];
      var k = y / rows;
      ctx.fillStyle = top ? '#fff4c7' : bottom ? '#8a5f1c' : left ? '#f3d37f' : right ? '#b38429'
        : 'rgb(' + Math.round(240 - k * 40) + ',' + Math.round(196 - k * 50) + ',' + Math.round(96 - k * 40) + ')';
      ctx.fillRect(s.x + x * CELL, s.y + y * CELL, CELL, CELL);
    }
  }

  function drawBomb(b) {
    if (b.kind === 'flake') {
      glow('#bfefff', 6);
      ctx.save(); ctx.translate(b.x, b.y - 4); ctx.rotate(b.a * 6); ctx.strokeStyle = '#e6faff'; ctx.lineWidth = 1.6; ctx.beginPath();
      for (var i = 0; i < 3; i++) { var an = i * Math.PI / 3; ctx.moveTo(-Math.cos(an) * 4.5, -Math.sin(an) * 4.5); ctx.lineTo(Math.cos(an) * 4.5, Math.sin(an) * 4.5); }
      ctx.stroke(); ctx.restore();
    } else if (b.kind === 'plus') {
      glow('#f5b041', 6); text('+1', b.x, b.y - 5, 10, '#ffd27a', 'center', 900);
    } else {
      glow('#ef6f6c', 6);
      var p = Math.floor(b.a * 12) % 2 ? 1 : -1;
      ctx.strokeStyle = '#ff8f8c'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath();
      ctx.moveTo(b.x, b.y - 12); ctx.lineTo(b.x + 3 * p, b.y - 8); ctx.lineTo(b.x - 3 * p, b.y - 4); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    noGlow();
  }

  function drawBoom(b) {
    var age = 1 - b.t / b.max;
    if (b.kind === 'big') {
      var r = 10 + age * 36;
      var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      g.addColorStop(0, 'rgba(255,250,220,' + (0.9 * (1 - age)) + ')'); g.addColorStop(0.4, 'rgba(244,208,63,' + (0.6 * (1 - age)) + ')'); g.addColorStop(1, 'rgba(95,211,198,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
      return;
    }
    var rad = (b.kind === 'spark' ? 6 : 14) * (0.5 + age);
    ctx.globalAlpha = 1 - age;
    glow(b.color || '#fff', 8);
    ctx.strokeStyle = b.color || '#fdfefe'; ctx.lineWidth = 2; ctx.beginPath();
    var n = b.kind === 'spark' ? 5 : 8;
    for (var k = 0; k < n; k++) {
      var a = k * Math.PI * 2 / n + 0.3;
      ctx.moveTo(b.x + Math.cos(a) * rad * 0.35, b.y + Math.sin(a) * rad * 0.35);
      ctx.lineTo(b.x + Math.cos(a) * rad, b.y + Math.sin(a) * rad);
    }
    ctx.stroke(); noGlow(); ctx.globalAlpha = 1;
  }
  function drawParts() {
    parts.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    });
    ctx.globalAlpha = 1;
  }

  // Background: a night sky over a city, drawn once
  var bg = null, STARS = [];
  (function () {
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 110; i++) STARS.push({ x: rnd() * W, y: 46 + rnd() * 400, s: rnd() < 0.15 ? 2 : 1.2, ph: rnd() * 6.3, sp: 0.8 + rnd() * 2.4 });
  })();
  function background() {
    if (bg) return bg;
    var R = 2, c = document.createElement('canvas'); c.width = W * R; c.height = H * R;
    var saved = ctx; ctx = c.getContext('2d'); ctx.scale(R, R);
    ctx.fillStyle = lin(0, 0, 0, H, ['#04061a', '#0a0c2b', '#1a1140', '#2a1446']); ctx.fillRect(0, 0, W, H);
    [[90, 160, 160, 'rgba(95,80,200,0.16)'], [400, 300, 190, 'rgba(40,160,180,0.10)'], [250, 470, 260, 'rgba(255,120,90,0.10)']].forEach(function (n) {
      var g = ctx.createRadialGradient(n[0], n[1], 0, n[0], n[1], n[2]); g.addColorStop(0, n[3]); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    // a faint ringed planet
    ctx.fillStyle = lin(380, 120, 440, 190, ['rgba(140,120,220,0.55)', 'rgba(50,30,100,0.55)']);
    ctx.beginPath(); ctx.arc(412, 158, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,190,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(412, 158, 44, 9, -0.3, 0, Math.PI * 2); ctx.stroke();
    // city skyline with lit windows
    var x = 0, seed = 3; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    while (x < W) {
      var bw = 22 + rnd() * 34, bh = 30 + rnd() * 90, top = GROUND_Y - bh;
      ctx.fillStyle = '#0c0f27'; ctx.fillRect(x, top, bw - 2, bh);
      ctx.fillStyle = 'rgba(255,214,120,0.55)';
      for (var wy = top + 6; wy < GROUND_Y - 6; wy += 9) for (var wx = x + 4; wx < x + bw - 6; wx += 7) if (rnd() < 0.22) ctx.fillRect(wx, wy, 3, 4);
      x += bw;
    }
    ctx.fillStyle = lin(0, GROUND_Y - 30, 0, GROUND_Y, ['rgba(61,220,132,0)', 'rgba(61,220,132,0.12)']); ctx.fillRect(0, GROUND_Y - 30, W, 30);
    ctx.fillStyle = '#03040c'; ctx.fillRect(0, GROUND_Y + 2, W, H - GROUND_Y);
    ctx = saved; bg = c; return bg;
  }
  function drawSky() {
    ctx.drawImage(background(), 0, 0, W, H);
    STARS.forEach(function (s) {
      ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = '#ffffff'; ctx.fillRect(s.x, s.y, s.s, s.s);
    });
    ctx.globalAlpha = 1;
  }

  function pad4(n) { var s = String(n); while (s.length < 4) s = '0' + s; return s; }

  function draw() {
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 14, (Math.random() - 0.5) * shake * 14);
    drawSky();
    // score header
    text('PISTEET', 20, 14, 11, '#8fa3b8', 'left', 700);
    text('ENNÄTYS', W / 2, 14, 11, '#8fa3b8', 'center', 700);
    text('AALTO', W - 20, 14, 11, '#8fa3b8', 'right', 700);
    glow('#5fd3c6', 6);
    text(pad4(score), 20, 32, 18, '#fdfefe', 'left', 800);
    text(pad4(Math.max(best, score)), W / 2, 32, 18, '#fdfefe', 'center', 800);
    text(String(wave), W - 20, 32, 18, '#fdfefe', 'right', 800);
    noGlow();

    if (state === 'idle' || !inv) { drawAttract(); ctx.restore(); return; }

    if (ufo) drawUfo(ufo.x, UFO_Y);
    inv.forEach(function (o) { if (o.alive) blit(invSprite(o.type, anim), invX(o), invY(o)); });
    sacks.forEach(drawSack);
    if (!(dying > 0) && !(state === 'over' && endWhy === 'invaded')) drawCannon(player.x, PLAYER_Y, 1, true);
    if (shot) {
      glow('#bffcff', 10); ctx.fillStyle = lin(0, shot.y - 12, 0, shot.y, ['rgba(255,255,255,0)', '#ffffff']);
      ctx.fillRect(shot.x - 1.2, shot.y - 12, 2.4, 12); noGlow();
    }
    bombs.forEach(drawBomb);
    booms.forEach(drawBoom);
    drawParts();
    popups.forEach(function (p) { glow('#ff5e57', 8); text(p.text, p.x, p.y - (1.5 - p.t) * 10, 15, '#ffd1cf', 'center', 900); noGlow(); });

    // eroding ground line and remaining lives
    glow('#3ddc84', 6); ctx.fillStyle = '#3ddc84';
    for (var i = 0; i < ground.length; i++) if (ground[i]) ctx.fillRect(i * 2, GROUND_Y, 2, 2);
    noGlow();
    text(String(Math.max(0, lives)), 18, 592, 12, '#fdfefe', 'center', 800);
    for (var l = 0; l < Math.min(lives - 1, 5); l++) drawCannon(32 + l * 28, 586, 0.6, false);

    if (waveT > 0) {
      glow('#3ddc84', 14);
      text('AALTO ' + wave, W / 2, 330, 32, '#fdfefe', 'center', 900);
      noGlow();
      text(wave === 1 ? 'Puolusta eläkkeitä!' : 'Uhat aloittavat alempaa.', W / 2, 364, 14, '#c9d3df', 'center', 500);
    }
    if (state === 'pause') overlay('TAUKO', 'Uhatkin pitävät kahvitauon.');
    if (state === 'over') overlay('PELI OHI', endWhy === 'invaded' ? 'Uhat ehtivät perille. Eläkkeet sopeutettiin.' : 'Eläkerahasto ehtyi. Pisteet ' + score + '.');
    ctx.restore();
  }

  function drawAttract() {
    glow('#ffffff', 10); text('PENSION', W / 2, 104, 42, '#fdfefe', 'center', 900);
    glow('#3ddc84', 16); text('INVADERS', W / 2, 148, 42, '#3ddc84', 'center', 900); noGlow();
    text('Puolusta eläkkeitä eläkeuhkia vastaan', W / 2, 184, 14, '#c9d3df', 'center', 500);
    text('PISTETAULUKKO', W / 2, 226, 13, '#8fa3b8', 'center', 700);
    var y0 = 250, rows = [
      [function (x, y) { drawUfo(x - 9, y + 1); }, '= ? pistettä', 'Eläkeuudistus'],
      [function (x, y) { blit(invSprite(0, Math.floor(t * 2) % 2), x, y); }, '= 30 pistettä', TYPES[0].label],
      [function (x, y) { blit(invSprite(1, Math.floor(t * 2) % 2), x, y); }, '= 20 pistettä', TYPES[1].label],
      [function (x, y) { blit(invSprite(2, Math.floor(t * 2) % 2), x, y); }, '= 10 pistettä', TYPES[2].label]
    ];
    rows.forEach(function (r, i) {
      var y = y0 + i * 38;
      r[0](110, y);
      text(r[1], 150, y + 10, 15, '#fdfefe', 'left', 700);
      text(r[2], 270, y + 10, 13, '#8fa3b8', 'left', 500);
    });
    if (Math.floor(t * 2) % 2 === 0 || state !== 'idle') text(window.peliX ? 'Napauta aloittaaksesi' : 'Paina Aloita', W / 2, 420, 16, '#f4d03f', 'center', 700);
    if (!sacks) makeSacks();
    sacks.forEach(drawSack);
    drawCannon(W / 2 - 17, PLAYER_Y, 1, true);
    glow('#3ddc84', 6); ctx.fillStyle = '#3ddc84'; ctx.fillRect(0, GROUND_Y, W, 2); noGlow();
  }

  function overlay(title, sub) {
    ctx.fillStyle = 'rgba(4,6,20,0.82)'; ctx.fillRect(0, H / 2 - 60, W, 120);
    ctx.fillStyle = 'rgba(61,220,132,0.6)'; ctx.fillRect(0, H / 2 - 60, W, 1.5); ctx.fillRect(0, H / 2 + 58.5, W, 1.5);
    glow('#3ddc84', 12); text(title, W / 2, H / 2 - 16, 30, '#fdfefe', 'center', 900); noGlow();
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

  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over') && performance.now() - endT > 700) startBtn.click(); });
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

  // keep the title screen twinkling until the game starts
  var idleLast = performance.now();
  function idleLoop(now) {
    if (state !== 'idle') return;
    t += Math.min(0.05, (now - idleLast) / 1000); idleLast = now; draw();
    requestAnimationFrame(idleLoop);
  }
  booms = []; popups = [];
  setSound(soundOn);
  window.addEventListener('resize', resize);
  resize(); hud(); requestAnimationFrame(idleLoop);
})();
