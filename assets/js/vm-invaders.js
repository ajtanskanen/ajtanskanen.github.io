/* VM invaders: a fixed-shooter where cost-cutting orcs march on the welfare state.
   Money sacks act as shields and wear down when hit. */
(function () {
  'use strict';

  var root = document.getElementById('vm-invaders');
  if (!root) return;

  var W = 480, H = 600;
  var canvas = root.querySelector('canvas.vmi-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.vmi-start');
  var scoreEl = root.querySelector('.vmi-score'), waveEl = root.querySelector('.vmi-wave');
  var livesEl = root.querySelector('.vmi-lives'), bestEl = root.querySelector('.vmi-best');
  var msgEl = root.querySelector('.vmi-msg');

  // Labels carried by each orc row (top to bottom) and points in M€
  var ROWS = [
    { label: 'Rakennekartoitus', color: '#6f9e3a', points: 30 },
    { label: 'Menokartoitus', color: '#7cae45', points: 20 },
    { label: 'Juustohöylä', color: '#89bd50', points: 20 },
    { label: 'Säästölista', color: '#97c95c', points: 10 },
    { label: 'Tuottavuusloikka', color: '#a5d46a', points: 10 }
  ];
  var COLS = 8, OW = 40, OH = 30, GAPX = 14, GAPY = 14;

  var scale = 1;
  function resize() {
    var avail = Math.min(root.querySelector('.vmi-board-wrap').clientWidth, W);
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
  var orcs, dir, speed, player, bullet, bombs, sacks, score, wave, lives, state, keys = {}, last, shootCd, frame, best = 0, flash;
  try { best = parseInt(localStorage.getItem('vmi-best') || '0', 10) || 0; } catch (e) {}

  function makeOrcs() {
    orcs = [];
    var totalW = COLS * OW + (COLS - 1) * GAPX;
    var x0 = (W - totalW) / 2, y0 = 70 + Math.min(wave - 1, 4) * 12;
    for (var r = 0; r < ROWS.length; r++)
      for (var c = 0; c < COLS; c++)
        orcs.push({ x: x0 + c * (OW + GAPX), y: y0 + r * (OH + GAPY), row: r, alive: true });
    dir = 1;
  }

  // Money sack shields as destructible cell masks
  var SACK_W = 60, SACK_H = 52, CELL = 3;
  function makeSackMask() {
    var cols = SACK_W / CELL, rows = Math.round(SACK_H / CELL), mask = [];
    for (var y = 0; y < rows; y++) {
      mask.push([]);
      for (var x = 0; x < cols; x++) {
        var px = (x + 0.5) * CELL, py = (y + 0.5) * CELL;
        var body = Math.pow((px - SACK_W / 2) / (SACK_W / 2), 2) + Math.pow((py - 33) / 20, 2) <= 1;
        var neck = py >= 8 && py <= 16 && Math.abs(px - SACK_W / 2) <= 9;
        var top = py < 8 && Math.abs(px - SACK_W / 2) <= 14 - py * 0.6 && py >= 1;
        mask[y].push(body || neck || top ? 1 : 0);
      }
    }
    return mask;
  }
  function makeSacks() {
    sacks = [];
    var n = 4, gap = (W - n * SACK_W) / (n + 1);
    for (var i = 0; i < n; i++) sacks.push({ x: gap + i * (SACK_W + gap), y: 455, mask: makeSackMask() });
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

  function newWave() {
    makeOrcs(); makeSacks();
    bullet = null; bombs = [];
    speed = 18 + wave * 6;
  }

  function start() {
    score = 0; wave = 1; lives = 3; frame = 0; flash = 0;
    player = { x: W / 2 - 22, y: 548, w: 44, h: 26 };
    shootCd = 0;
    newWave();
    state = 'run'; startBtn.textContent = 'Tauko'; msg('');
    last = performance.now(); hud();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === 'run') { state = 'pause'; startBtn.textContent = 'Jatka'; draw(); }
    else if (state === 'pause') { state = 'run'; startBtn.textContent = 'Tauko'; last = performance.now(); requestAnimationFrame(loop); }
  }

  function end() {
    state = 'over'; startBtn.textContent = 'Uusi peli';
    if (score > best) { best = score; try { localStorage.setItem('vmi-best', String(best)); } catch (e) {} }
    hud(); draw();
  }

  function msg(t) { msgEl.textContent = t; }

  function hud() {
    scoreEl.textContent = score + ' M€';
    waveEl.textContent = wave;
    livesEl.textContent = lives > 0 ? new Array(lives + 1).join('♥ ') : '–';
    bestEl.textContent = best + ' M€';
  }

  // ---------- update ----------
  function loop(t) {
    if (state !== 'run') return;
    var dt = Math.min(0.05, (t - last) / 1000); last = t; frame += dt;
    update(dt); draw();
    if (state === 'run') requestAnimationFrame(loop);
  }

  function update(dt) {
    // player
    var vx = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    player.x = Math.max(6, Math.min(W - player.w - 6, player.x + vx * 260 * dt));
    shootCd -= dt;
    if (keys.fire) shoot();

    // orcs: speed rises as their ranks thin
    var alive = orcs.filter(function (o) { return o.alive; });
    var frac = 1 - alive.length / orcs.length;
    var v = speed * (1 + frac * 3.5);
    var minX = Infinity, maxX = -Infinity, maxY = 0;
    alive.forEach(function (o) { minX = Math.min(minX, o.x); maxX = Math.max(maxX, o.x + OW); maxY = Math.max(maxY, o.y + OH); });
    var step = dir * v * dt;
    if (maxX + step > W - 8 || minX + step < 8) {
      dir = -dir;
      alive.forEach(function (o) { o.y += 14; });
    } else {
      alive.forEach(function (o) { o.x += step; });
    }
    alive.forEach(function (o) {
      // orcs trample sacks they walk over
      if (o.y + OH > 455) for (var x = o.x; x < o.x + OW; x += CELL) for (var y = o.y; y < o.y + OH; y += CELL) sackHit(x, y, 1);
    });
    if (maxY >= player.y) { lives = 0; hud(); end(); return; }

    // orc bombs ("säästöpäätökset")
    var rate = 0.7 + wave * 0.25 + frac * 1.2;
    if (Math.random() < rate * dt && alive.length) {
      var shooters = {};
      alive.forEach(function (o) { var k = Math.round(o.x); if (!shooters[k] || shooters[k].y < o.y) shooters[k] = o; });
      var list = Object.keys(shooters).map(function (k) { return shooters[k]; });
      var o = list[Math.floor(Math.random() * list.length)];
      bombs.push({ x: o.x + OW / 2, y: o.y + OH, vy: 150 + wave * 15 });
    }
    bombs.forEach(function (b) { b.y += b.vy * dt; });
    bombs = bombs.filter(function (b) {
      if (b.y > H) return false;
      if (sackHit(b.x, b.y, 3)) return false;
      if (b.x > player.x && b.x < player.x + player.w && b.y > player.y && b.y < player.y + player.h) {
        lives--; flash = 0.6; hud(); if (lives <= 0) end();
        return false;
      }
      return true;
    });
    if (state !== 'run') return;

    // player bullet
    if (bullet) {
      bullet.y -= 520 * dt;
      if (bullet.y < 30 || sackHit(bullet.x, bullet.y, 2)) bullet = null;
      else {
        for (var i = 0; i < alive.length; i++) {
          var a = alive[i];
          if (bullet.x > a.x && bullet.x < a.x + OW && bullet.y > a.y && bullet.y < a.y + OH) {
            a.alive = false; score += ROWS[a.row].points; bullet = null; hud(); break;
          }
        }
      }
    }
    if (flash > 0) flash -= dt;

    if (!orcs.some(function (o) { return o.alive; })) {
      wave++; hud(); msg('Aalto ' + (wave - 1) + ' torjuttu! Seuraava kartoitus on jo tulossa.');
      setTimeout(function () { if (state === 'run') msg(''); }, 2500);
      newWave();
    }
  }

  function shoot() {
    if (bullet || shootCd > 0) return;
    bullet = { x: player.x + player.w / 2, y: player.y - 4 };
    shootCd = 0.18;
  }

  // ---------- drawing ----------
  function drawOrc(o) {
    var x = o.x, y = o.y, row = ROWS[o.row], up = Math.floor(frame * 3) % 2 === 0;
    ctx.fillStyle = row.color;
    // arms
    ctx.fillRect(x + 1, y + (up ? 8 : 14), 6, 10);
    ctx.fillRect(x + OW - 7, y + (up ? 8 : 14), 6, 10);
    // body
    ctx.fillStyle = '#4b5d2a';
    ctx.fillRect(x + 7, y + 14, OW - 14, 14);
    // head
    ctx.fillStyle = row.color;
    ctx.beginPath(); ctx.ellipse(x + OW / 2, y + 9, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
    // ears
    ctx.beginPath(); ctx.moveTo(x + 9, y + 6); ctx.lineTo(x + 3, y + 1); ctx.lineTo(x + 11, y + 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + OW - 9, y + 6); ctx.lineTo(x + OW - 3, y + 1); ctx.lineTo(x + OW - 11, y + 10); ctx.fill();
    // eyes and tusks
    ctx.fillStyle = '#e5483f'; ctx.fillRect(x + 14, y + 6, 4, 3); ctx.fillRect(x + OW - 18, y + 6, 4, 3);
    ctx.fillStyle = '#f4f7fb'; ctx.fillRect(x + 15, y + 13, 2, 4); ctx.fillRect(x + OW - 17, y + 13, 2, 4);
    // VM on the side
    ctx.fillStyle = '#f2b134';
    ctx.font = '700 10px -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('VM', x + OW / 2, y + 22);
    // legs
    ctx.fillStyle = '#4b5d2a';
    ctx.fillRect(x + 11, y + 28, 5, up ? 2 : 3); ctx.fillRect(x + OW - 16, y + 28, 5, up ? 3 : 2);
  }

  function drawSack(s) {
    for (var y = 0; y < s.mask.length; y++) for (var x = 0; x < s.mask[y].length; x++) {
      if (!s.mask[y][x]) continue;
      var py = y * CELL;
      ctx.fillStyle = py >= 8 && py <= 14 ? '#8a5508' : '#c99540';
      ctx.fillRect(s.x + x * CELL, s.y + py, CELL, CELL);
    }
    // € on the sack, clipped to remaining cells
    ctx.save();
    ctx.beginPath();
    for (var yy = 0; yy < s.mask.length; yy++) for (var xx = 0; xx < s.mask[yy].length; xx++)
      if (s.mask[yy][xx]) ctx.rect(s.x + xx * CELL, s.y + yy * CELL, CELL, CELL);
    ctx.clip();
    ctx.fillStyle = '#8a5508';
    ctx.font = '700 24px -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('€', s.x + SACK_W / 2, s.y + 34);
    ctx.restore();
  }

  function drawPlayer() {
    var p = player;
    if (flash > 0 && Math.floor(flash * 10) % 2 === 0) return;
    ctx.fillStyle = '#5fd3c6';
    ctx.fillRect(p.x, p.y + 10, p.w, p.h - 10);
    ctx.fillRect(p.x + p.w / 2 - 4, p.y, 8, 12);
    ctx.fillStyle = '#0d1b2a';
    ctx.font = '700 11px -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('♥ HV', p.x + p.w / 2, p.y + 18);
  }

  function draw() {
    ctx.fillStyle = '#0d1b2a'; ctx.fillRect(0, 0, W, H);
    // stars
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (var i = 0; i < 40; i++) ctx.fillRect((i * 97) % W, (i * 53 + 20) % (H - 120), 2, 2);
    // ground
    ctx.fillStyle = '#24577a'; ctx.fillRect(0, 580, W, 2);

    if (!orcs) { overlay('VM invaders', 'Puolusta hyvinvointivaltiota. Paina Aloita.'); return; }

    orcs.forEach(function (o) { if (o.alive) drawOrc(o); });
    // row labels on the left of each living row
    ctx.font = '600 10px -apple-system, Segoe UI, Roboto, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ROWS.forEach(function (row, r) {
      var first = orcs.filter(function (o) { return o.alive && o.row === r; })[0];
      if (first) { ctx.fillStyle = 'rgba(242,177,52,0.75)'; ctx.fillText(row.label, Math.max(4, first.x), first.y - 1); }
    });
    sacks.forEach(drawSack);
    drawPlayer();
    if (bullet) { ctx.fillStyle = '#f4f7fb'; ctx.fillRect(bullet.x - 1.5, bullet.y - 10, 3, 10); }
    ctx.font = '16px -apple-system, Segoe UI, Roboto, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    bombs.forEach(function (b) { ctx.fillStyle = '#ef6f6c'; ctx.fillText('✂', b.x, b.y); });

    // top HUD
    ctx.fillStyle = '#c9d3df'; ctx.font = '600 14px -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('Torjuttu ' + score + ' M€', 10, 10);
    ctx.textAlign = 'right'; ctx.fillText('Aalto ' + wave + '   ' + (lives > 0 ? new Array(lives + 1).join('♥') : ''), W - 10, 10);

    if (state === 'pause') overlay('Tauko', 'Örkitkin pitävät kahvitauon.');
    if (state === 'over') overlay('Kartoitus valmis', 'Torjuit ' + score + ' M€ leikkauksia. Hyvä yritys.');
  }

  function overlay(title, sub) {
    ctx.fillStyle = 'rgba(13,27,42,0.85)'; ctx.fillRect(0, H / 2 - 60, W, 120);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 30px -apple-system, Segoe UI, Roboto, sans-serif'; ctx.fillText(title, W / 2, H / 2 - 16);
    ctx.fillStyle = '#c9d3df'; ctx.font = '400 15px -apple-system, Segoe UI, Roboto, sans-serif'; ctx.fillText(sub, W / 2, H / 2 + 20);
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ' ': 'fire', ArrowUp: 'fire' };
  document.addEventListener('keydown', function (e) {
    if (state !== 'run' && state !== 'pause') return;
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
  });

  startBtn.addEventListener('click', function () {
    if (state === 'run' || state === 'pause') togglePause(); else start();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // Test hook, only active with #vmi-debug in the URL
  if (location.hash === '#vmi-debug') {
    window.vmiDebug = {
      info: function () { return { state: state, wave: wave, score: score, lives: lives, orcs: orcs && orcs.filter(function (o) { return o.alive; }).length, bombs: bombs && bombs.length }; },
      killAll: function () { orcs.forEach(function (o) { o.alive = false; }); },
      sackCells: function () { return sacks.map(function (s) { return s.mask.reduce(function (n, r) { return n + r.reduce(function (a, b) { return a + b; }, 0); }, 0); }); }
    };
  }

  state = 'idle'; score = 0; wave = 1; lives = 3;
  window.addEventListener('resize', resize);
  resize(); hud();
})();
