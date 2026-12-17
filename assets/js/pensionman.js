/* Pensionman: a maze chase. A young worker collects assets and pension accrual
   while four baby-boomer ghosts roam the maze. Reform stamps freeze the ghosts for a while. */
(function () {
  'use strict';

  var root = document.getElementById('pensionman');
  if (!root) return;

  var MAZE = [
    '#####################',
    '#.........#.........#',
    '#o##.####.#.####.##o#',
    '#...................#',
    '#.##.#.##.#.##.#.##.#',
    '#....#....#....#....#',
    '####.###.###.###.####',
    '####.#.........#.####',
    '####.#.###-###.#.####',
    'T....#.#GGGGG#.#....T',
    '####.#.#######.#.####',
    '####.#.........#.####',
    '####.###.###.###.####',
    '#....#....#....#....#',
    '#.##...##.#.##...##.#',
    '#o........P........o#',
    '##.##.#.#.#.#.#.##.##',
    '#.....#.......#.....#',
    '#.#######.#.#######.#',
    '#...................#',
    '#####################'
  ];
  var COLS = 21, ROWS = 21, T = 24, HUD = 36;
  var W = COLS * T, H = ROWS * T + HUD;
  var START = { x: 10, y: 15 }, EXIT = { x: 10, y: 7 }, HOUSE = { x: 10, y: 9 }, BONUS_AT = { x: 10, y: 11 };
  var STEP = 1 / 120;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var BEST_KEY = 'jahti-best';

  var canvas = root.querySelector('canvas.jahti-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.jahti-start');
  var msgEl = root.querySelector('.jahti-msg');
  var scoreEl = root.querySelector('.jahti-score'), pensionEl = root.querySelector('.jahti-pension');
  var ageEl = root.querySelector('.jahti-age'), livesEl = root.querySelector('.jahti-lives'), bestEl = root.querySelector('.jahti-best');

  var DIRS = { up: { x: 0, y: -1 }, left: { x: -1, y: 0 }, down: { x: 0, y: 1 }, right: { x: 1, y: 0 } };
  var ORDER = ['up', 'left', 'down', 'right'];
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  var GHOSTS = [
    { name: 'Mökki-Matti', color: '#3ddc84', hat: 'bucket', corner: { x: 20, y: -3 }, release: 0,
      caught: 'Matti kertoi, että hänen aikanaan asunnon sai kolmen kuukauden palkalla.' },
    { name: 'Asunto-Aila', color: '#c77dff', hat: 'bun', corner: { x: 0, y: -3 }, release: 2,
      caught: 'Aila nosti vuokraa. Indeksiehto, ei mitään henkilökohtaista.' },
    { name: 'Indeksi-Ilmari', color: '#ffb703', hat: 'cap', corner: { x: 20, y: 23 }, release: 5,
      caught: 'Ilmari muistutti, että taitettu indeksi on jo leikkaus.' },
    { name: 'Perintö-Pirjo', color: '#4cc9f0', hat: 'perm', corner: { x: 0, y: 23 }, release: 8,
      caught: 'Pirjo kysyi, joko sait vakituisen työpaikan.' }
  ];
  var REFORMS = ['Indeksijäädytys', 'Eläkeuudistus', 'Taitettu indeksi', 'Eläkeputki pois', 'Elinaikakerroin'];
  var BONUSES = [
    { abbr: 'KT', name: 'Kesätyöpaikka', pts: 200, color: '#ff9f1c' },
    { abbr: 'ASP', name: 'ASP-tili', pts: 300, color: '#4cc9f0' },
    { abbr: 'OLH', name: 'Opintolainahyvitys', pts: 400, color: '#c77dff' },
    { abbr: 'OST', name: 'Osakesäästötili', pts: 500, color: '#3ddc84' },
    { abbr: '€€€', name: 'Ennakkoperintö – kiitos mummo!', pts: 1000, color: '#ffd23f' }
  ];
  // scatter ("mökkikausi") and chase phases in seconds
  var PHASES = [6, 20, 6, 20, 5, 25, 5, Infinity];

  // ---------- state ----------
  var state = 'idle', level, lives, score, pension, ageMonths, dots, dotsLeft, dotsTotal, eaten, player, ghosts;
  var timer, phaseIdx, phaseT, fright, frightMax, combo, reformIdx, bonus, bonusShown, toast, last, acc, clock = 0, best = 0;

  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }

  function tile(c, r) {
    if (r < 0 || r >= ROWS) return '#';
    c = ((c % COLS) + COLS) % COLS;
    return MAZE[r][c];
  }
  function walkable(c, r) { var ch = tile(c, r); return ch === '.' || ch === 'o' || ch === 'P' || ch === 'T' || ch === ' '; }

  function resetDots() {
    dots = []; dotsLeft = 0;
    for (var r = 0; r < ROWS; r++) {
      dots.push([]);
      for (var c = 0; c < COLS; c++) {
        var ch = MAZE[r][c], v = ch === '.' ? 1 : ch === 'o' ? 2 : 0;
        dots[r].push(v); if (v) dotsLeft++;
      }
    }
    dotsTotal = dotsLeft; eaten = 0;
  }

  function placeActors() {
    player = { x: START.x, y: START.y, dir: 'left', next: 'left', moving: true, anim: 0 };
    ghosts = GHOSTS.map(function (g, i) {
      var o = { def: g, i: i, dir: 'left', mode: 'house', release: g.release, anim: Math.random() * 6, frozen: false };
      if (i === 0) { o.mode = 'active'; o.x = EXIT.x; o.y = EXIT.y; }
      else { o.x = HOUSE.x + (i - 2) * 1.6; o.y = HOUSE.y; }
      return o;
    });
    timer = 0; phaseIdx = 0; phaseT = 0; fright = 0; combo = 0; bonus = null;
  }

  function ageText(m) { return Math.floor(m / 12) + ' v ' + (m % 12) + ' kk'; }
  function fmt(n) { return Math.round(n).toLocaleString('fi-FI'); }

  function newGame() {
    level = 1; lives = 3; score = 0; pension = 0; ageMonths = 68 * 12; reformIdx = 0; bonusShown = 0;
    resetDots(); placeActors();
    state = 'ready'; timer = 0; toast = null;
    say('Opinnot alkoivat. Kerää omaisuutta ja eläketurvaa ennen kuin haamut ehtivät väliin.');
    startBtn.textContent = 'Uusi peli';
    last = performance.now(); acc = 0;
    hud();
    requestAnimationFrame(loop);
  }

  function say(text) { if (msgEl) msgEl.textContent = text; }
  function showToast(title, sub, color) { toast = { title: title, sub: sub || '', color: color || '#f4d03f', t: 2.6 }; }

  function hud() {
    if (scoreEl) scoreEl.textContent = fmt(score || 0) + ' €';
    if (pensionEl) pensionEl.textContent = fmt(pension || 0) + ' €/kk';
    if (ageEl) ageEl.textContent = ageText(ageMonths || 68 * 12);
    if (livesEl) livesEl.textContent = state === 'idle' ? '–' : String(lives);
    if (bestEl) bestEl.textContent = best ? fmt(best) + ' €' : '–';
  }

  // ---------- movement ----------
  function centred(e) { return Math.abs(e.x - Math.round(e.x)) < 1e-6 && Math.abs(e.y - Math.round(e.y)) < 1e-6; }
  function wrap(e) { if (e.x < -0.5) e.x += COLS; if (e.x >= COLS - 0.5) e.x -= COLS; }

  // Move along the grid; decide() is called at each tile centre and returns the new direction or null to stop.
  function travel(e, dist, decide) {
    var guard = 0;
    while (dist > 1e-9 && guard++ < 8) {
      if (centred(e)) {
        e.x = Math.round(e.x); e.y = Math.round(e.y);
        var d = decide(e);
        if (!d) { e.moving = false; return; }
        e.dir = d; e.moving = true;
      }
      var v = DIRS[e.dir];
      var along = v.x ? (e.x - Math.round(e.x)) * v.x : (e.y - Math.round(e.y)) * v.y;
      var toNext = along < 0 ? -along : 1 - along;
      var s = Math.min(dist, toNext);
      e.x += v.x * s; e.y += v.y * s; dist -= s;
      wrap(e);
      if (s === toNext) { e.x = Math.round(e.x); e.y = Math.round(e.y); wrap(e); }
    }
  }

  function playerDecide(e) {
    var c = Math.round(e.x), r = Math.round(e.y);
    if (e.next && walkable(c + DIRS[e.next].x, r + DIRS[e.next].y)) return e.next;
    if (walkable(c + DIRS[e.dir].x, r + DIRS[e.dir].y)) return e.dir;
    return null;
  }

  function ghostTarget(g) {
    if (g.mode === 'eyes') return EXIT;
    var scatter = phaseIdx % 2 === 0;
    if (scatter) return g.def.corner;
    var p = { x: Math.round(player.x), y: Math.round(player.y) }, v = DIRS[player.dir];
    switch (g.i) {
      case 0: return p;
      case 1: return { x: p.x + v.x * 4, y: p.y + v.y * 4 };
      case 2: return Math.hypot(g.x - p.x, g.y - p.y) > 7 ? p : g.def.corner;
      default: return null; // Pirjo: arvaamaton
    }
  }

  function ghostDecide(g) {
    var c = Math.round(g.x), r = Math.round(g.y);
    if (g.mode === 'eyes' && c === EXIT.x && r === EXIT.y) return null;
    var opts = ORDER.filter(function (d) { return d !== OPP[g.dir] && walkable(c + DIRS[d].x, r + DIRS[d].y); });
    if (!opts.length) return OPP[g.dir];
    var target = g.frozen ? null : ghostTarget(g);
    if (!target) return opts[Math.floor(Math.random() * opts.length)];
    var bestD = null, bestV = Infinity;
    opts.forEach(function (d) {
      var dx = c + DIRS[d].x - target.x, dy = r + DIRS[d].y - target.y, v = dx * dx + dy * dy;
      if (v < bestV) { bestV = v; bestD = d; }
    });
    return bestD;
  }

  function ghostSpeed(g) {
    if (g.mode === 'eyes') return 14;
    if (g.frozen) return 3.6;
    var s = 6.4 + Math.min(level - 1, 6) * 0.35;
    if (Math.round(g.y) === 9 && (g.x < 4.5 || g.x > 15.5)) s *= 0.55; // Ruotsinlaiva is slow
    return s;
  }

  function moveToward(g, tx, ty, dist) {
    var dx = tx - g.x, dy = ty - g.y;
    if (Math.abs(dx) > 1e-6) { var sx = Math.sign(dx) * Math.min(Math.abs(dx), dist); g.x += sx; dist -= Math.abs(sx); g.dir = dx > 0 ? 'right' : 'left'; }
    if (dist > 0 && Math.abs(dy) > 1e-6) { var sy = Math.sign(dy) * Math.min(Math.abs(dy), dist); g.y += sy; g.dir = dy > 0 ? 'down' : 'up'; }
    return Math.abs(tx - g.x) < 1e-6 && Math.abs(ty - g.y) < 1e-6;
  }

  function updateGhost(g, dt) {
    g.anim += dt * 8;
    if (g.mode === 'house') {
      g.y = HOUSE.y + Math.sin(g.anim * 0.5) * 0.25;
      if (timer >= g.release) g.mode = 'leaving';
      return;
    }
    if (g.mode === 'leaving') {
      var done = Math.abs(g.x - EXIT.x) > 1e-6 ? moveToward(g, EXIT.x, HOUSE.y, 3 * dt) : moveToward(g, EXIT.x, EXIT.y, 3 * dt);
      if (done) { g.mode = 'active'; g.dir = 'left'; g.frozen = fright > 0 && g.frozen; }
      return;
    }
    if (g.mode === 'entering') {
      if (moveToward(g, HOUSE.x, HOUSE.y, 6 * dt)) { g.mode = 'house'; g.frozen = false; g.release = timer + 1.2; }
      return;
    }
    travel(g, ghostSpeed(g) * dt, ghostDecide);
    if (g.mode === 'eyes' && Math.abs(g.x - EXIT.x) < 0.05 && Math.abs(g.y - EXIT.y) < 0.05) { g.x = EXIT.x; g.y = EXIT.y; g.mode = 'entering'; }
  }

  function eatAt(c, r) {
    if (r < 0 || r >= ROWS) return;
    c = ((c % COLS) + COLS) % COLS;
    var v = dots[r][c]; if (!v) return;
    dots[r][c] = 0; dotsLeft--; eaten++;
    if (v === 1) { score += 10; pension += 2; }
    else {
      score += 50; pension += 15;
      var name = REFORMS[reformIdx++ % REFORMS.length];
      frightMax = Math.max(2.5, 7.5 - (level - 1) * 0.9); fright = frightMax; combo = 0;
      ghosts.forEach(function (g) { if (g.mode === 'active' || g.mode === 'house' || g.mode === 'leaving') { g.frozen = true; if (g.mode === 'active' && centred(g)) g.dir = OPP[g.dir]; } });
      showToast(name + '!', 'Haamut jäätyivät hetkeksi. Nyt ne voi lähettää etelään.', '#9bf6ff');
    }
    if ((eaten === 60 || eaten === 140) && !bonus) {
      var b = BONUSES[Math.min(bonusShown++, BONUSES.length - 1) % BONUSES.length];
      bonus = { b: b, t: 9 };
    }
    if (dotsLeft === 0) { state = 'clear'; timer = 0; say('Taso läpi! Elinajanodote nousi, joten eläkeikä nousee kahdella kuukaudella.'); }
  }

  function update(dt) {
    clock += dt;
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    if (state === 'ready') { timer += dt; if (timer > 1.6) { state = 'play'; timer = 0; } return; }
    if (state === 'dying') {
      timer += dt;
      if (timer > 1.6) {
        if (lives <= 0) return gameOver();
        placeActors(); state = 'ready'; timer = 0;
      }
      return;
    }
    if (state === 'clear') {
      timer += dt;
      if (timer > 2.2) { level++; ageMonths += 2; resetDots(); placeActors(); state = 'ready'; timer = 0; showToast('Taso ' + level, 'Eläkeikä nyt ' + ageText(ageMonths), '#f4d03f'); hud(); }
      return;
    }
    if (state !== 'play') return;
    timer += dt;

    if (fright > 0) {
      fright -= dt;
      if (fright <= 0) { fright = 0; ghosts.forEach(function (g) { g.frozen = false; }); }
    } else {
      phaseT += dt;
      if (phaseT >= PHASES[phaseIdx]) {
        phaseT = 0; phaseIdx = Math.min(phaseIdx + 1, PHASES.length - 1);
        ghosts.forEach(function (g) { if (g.mode === 'active' && centred(g)) g.dir = OPP[g.dir]; });
        if (phaseIdx % 2 === 0) showToast('Mökkikausi', 'Haamut lähtivät hetkeksi mökille.', '#80ffdb');
        else showToast('Mökkikausi ohi', 'Haamut palasivat kaupunkiin.', '#ffc8dd');
      }
    }

    // player: reversing is allowed mid-tile
    if (player.next === OPP[player.dir] && player.moving) player.dir = player.next;
    if (!player.moving && player.next && walkable(Math.round(player.x) + DIRS[player.next].x, Math.round(player.y) + DIRS[player.next].y)) player.moving = true;
    var pSpeed = 7.4 + Math.min(level - 1, 6) * 0.2 + (fright > 0 ? 0.6 : 0);
    var before = { x: player.x, y: player.y };
    travel(player, pSpeed * dt, playerDecide);
    if (player.x !== before.x || player.y !== before.y) player.anim += dt * 10;
    eatAt(Math.round(player.x), Math.round(player.y));
    if (state !== 'play') return;

    if (bonus) {
      bonus.t -= dt;
      if (Math.abs(player.x - BONUS_AT.x) < 0.6 && Math.abs(player.y - BONUS_AT.y) < 0.6) {
        score += bonus.b.pts; showToast(bonus.b.name, '+' + fmt(bonus.b.pts) + ' € omaisuutta', bonus.b.color); bonus = null;
      } else if (bonus.t <= 0) bonus = null;
    }

    ghosts.forEach(function (g) { updateGhost(g, dt); });

    for (var i = 0; i < ghosts.length; i++) {
      var g = ghosts[i];
      if (g.mode !== 'active') continue;
      var dx = g.x - player.x, dy = g.y - player.y;
      if (Math.abs(dx) > COLS / 2) dx -= Math.sign(dx) * COLS;
      if (dx * dx + dy * dy > 0.42) continue;
      if (g.frozen) {
        var pts = 200 * Math.pow(2, combo++);
        score += pts; g.mode = 'eyes'; g.frozen = false;
        showToast(g.def.name.split('-')[1] + ' lähti talveksi Fuengirolaan', '+' + fmt(pts) + ' €', g.def.color);
      } else {
        lives--; state = 'dying'; timer = 0;
        say(g.def.caught);
        showToast('Kiinni jäit!', g.def.name, g.def.color);
        break;
      }
    }
    hud();
  }

  function gameOver() {
    state = 'over'; endT = performance.now();
    if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
    say('Työura päättyi. Omaisuutta kertyi ' + fmt(score) + ' € ja eläketurvaa ' + fmt(pension) + ' €/kk. Eläkeikä on nyt ' + ageText(ageMonths) + '.');
    hud();
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  // the maze is static, so it is drawn once into an offscreen canvas at 2x resolution
  var mazeCache = null;
  function drawMaze() {
    if (!mazeCache) {
      mazeCache = document.createElement('canvas'); mazeCache.width = W * 2; mazeCache.height = ROWS * T * 2;
      var main = ctx; ctx = mazeCache.getContext('2d'); ctx.scale(2, 2); ctx.translate(0, -HUD);
      paintMaze();
      ctx = main;
    }
    ctx.drawImage(mazeCache, 0, HUD, W, ROWS * T);
  }
  function wallHue(r) { return (330 + r * 9) % 360; }
  function paintMaze() {
    var g = ctx.createLinearGradient(0, HUD, 0, HUD + ROWS * T);
    g.addColorStop(0, '#2a1b6b'); g.addColorStop(1, '#3b1f78');
    ctx.fillStyle = g; ctx.fillRect(0, HUD, W, ROWS * T);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (var yy = 0; yy < ROWS; yy++) for (var xx = 0; xx < COLS; xx++) if ((xx + yy) % 2) ctx.fillRect(xx * T, HUD + yy * T, T, T);
    var r, c, ch, x, y;
    // soft glow under the walls
    ctx.save(); ctx.shadowBlur = 10;
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      if (MAZE[r][c] !== '#') continue;
      ctx.shadowColor = 'hsla(' + wallHue(r) + ',100%,65%,0.8)';
      ctx.fillStyle = 'hsl(' + wallHue(r) + ',85%,62%)'; ctx.fillRect(c * T, HUD + r * T, T, T);
    }
    ctx.restore();
    for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
      ch = MAZE[r][c]; x = c * T; y = HUD + r * T;
      if (ch === '#') {
        var h = wallHue(r);
        ctx.fillStyle = 'hsl(' + h + ',85%,62%)'; ctx.fillRect(x, y, T, T);
        ctx.fillStyle = 'hsl(' + h + ',100%,82%)';
        if (tile(c, r - 1) !== '#') ctx.fillRect(x, y, T, 4);
        if (tile(c - 1, r) !== '#') ctx.fillRect(x, y, 3, T);
        ctx.fillStyle = 'hsl(' + h + ',70%,44%)';
        if (tile(c, r + 1) !== '#') ctx.fillRect(x, y + T - 4, T, 4);
        if (tile(c + 1, r) !== '#') ctx.fillRect(x + T - 3, y, 3, T);
      } else if (ch === 'G') {
        ctx.fillStyle = '#ffe8a3'; ctx.fillRect(x, y, T, T);
        ctx.fillStyle = '#ffd166'; ctx.fillRect(x, y + T - 6, T, 6);
      } else if (ch === '-') {
        ctx.fillStyle = '#ffffff'; rr(x + 1, y + T / 2 - 3, T - 2, 6, 3); ctx.fill();
        ctx.fillStyle = '#ff4d8d'; for (var k = 0; k < 4; k++) ctx.fillRect(x + 3 + k * 5, y + T / 2 - 3, 2.5, 6);
      }
    }
    // house sign: a sunny beach
    ctx.font = '800 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e85d04';
    ctx.fillText('☀ FUENGIROLA ☀', HOUSE.x * T + T / 2, HUD + (HOUSE.y + 1) * T + T / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '700 8px ' + FONT;
    ctx.fillText('⛴ RUOTSINLAIVA', 2.5 * T, HUD + 9 * T - 5);
    ctx.fillText('RUOTSINLAIVA ⛴', 18.5 * T, HUD + 9 * T - 5);
  }

  function drawDots() {
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var v = dots[r][c]; if (!v) continue;
      var x = c * T + T / 2, y = HUD + r * T + T / 2;
      if (v === 1) {
        ctx.fillStyle = 'rgba(255,210,63,0.25)'; ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(x - 1, y - 1, 1.2, 0, Math.PI * 2); ctx.fill();
      } else {
        var s = 7 + Math.sin(clock * 6) * 1.2;
        ctx.fillStyle = 'rgba(255,77,141,0.3)'; ctx.beginPath(); ctx.arc(x, y, s + 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4d8d'; ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, s - 2, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('§', x, y + 0.5);
      }
    }
  }

  function drawBonus() {
    if (!bonus) return;
    var x = BONUS_AT.x * T + T / 2, y = HUD + BONUS_AT.y * T + T / 2, b = bonus.b;
    var blink = bonus.t < 2.5 && Math.floor(clock * 6) % 2;
    if (blink) return;
    ctx.fillStyle = b.color; rr(x - 15, y - 9, 30, 18, 5); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#2a1b6b'; ctx.font = '800 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.abbr, x, y + 0.5);
  }

  function drawPlayer() {
    var x = player.x * T + T / 2, y = HUD + player.y * T + T / 2;
    if (player.x > COLS - 1) drawPlayerAt(x - COLS * T, y);
    drawPlayerAt(x, y);
  }

  function drawPlayerAt(x, y) {
    var v = DIRS[player.dir], bob = player.moving ? Math.abs(Math.sin(player.anim)) * 1.5 : 0, k = 1;
    ctx.save();
    if (state === 'dying') { k = Math.max(0, 1 - timer / 1.3); ctx.translate(x, y); ctx.rotate(timer * 9); ctx.scale(k, k); ctx.translate(-x, -y); }
    y -= bob;
    // hoodie
    ctx.fillStyle = '#00d1b2'; rr(x - 8, y + 2, 16, 9, 4); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y + 4, 2, 5);
    // backpack
    if (v.x) { ctx.fillStyle = '#ff9f1c'; rr(x - v.x * 10 - 3, y + 1, 6, 8, 2); ctx.fill(); }
    // head
    ctx.fillStyle = '#ffd7b5'; ctx.beginPath(); ctx.arc(x, y - 2, 7.5, 0, Math.PI * 2); ctx.fill();
    // beanie
    ctx.fillStyle = '#ff3e7f'; ctx.beginPath(); ctx.arc(x, y - 3, 7.8, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 8, y - 4, 16, 3);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y - 11, 2.4, 0, Math.PI * 2); ctx.fill();
    // eyes
    if (player.dir !== 'up') {
      ctx.fillStyle = '#15212a';
      var ex = v.x * 2.5, ey = v.y * 1.5;
      ctx.fillRect(x - 3.5 + ex, y + ey, 2, 2.4); ctx.fillRect(x + 1.5 + ex, y + ey, 2, 2.4);
      ctx.fillStyle = 'rgba(255,90,120,0.45)'; ctx.beginPath(); ctx.arc(x - 4.5 + ex, y + 3.5, 1.6, 0, Math.PI * 2); ctx.arc(x + 4.5 + ex, y + 3.5, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a1b6b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + ex, y + 2.5 + ey, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    // earbuds
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 7.3, y, 1.4, 0, Math.PI * 2); ctx.arc(x + 7.3, y, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawGhost(g) {
    var x = g.x * T + T / 2, y = HUD + g.y * T + T / 2, r = T * 0.44;
    var v = DIRS[g.dir] || DIRS.left;
    if (g.mode !== 'eyes') {
      var body = g.def.color;
      if (g.frozen) body = fright < 2 && Math.floor(clock * 8) % 2 ? '#ffffff' : '#9bf6ff';
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(x, y - 1, r, Math.PI, 0);
      var bottom = y + r - 1, n = 4, w = (2 * r) / n;
      ctx.lineTo(x + r, bottom);
      for (var i = 0; i < n; i++) {
        var x0 = x + r - i * w;
        ctx.quadraticCurveTo(x0 - w / 2, bottom - 4 + Math.sin(g.anim + i) * 2, x0 - w, bottom);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(x - r * 0.45, y - r * 0.45, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2); ctx.fill();
      drawHat(g, x, y - 1, r);
      if (g.frozen) {
        ctx.fillStyle = '#3a0ca3'; ctx.font = '700 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('❄', x, y + 5);
      }
    }
    // glasses
    var gx = v.x * 2, gy = v.y * 2;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - 4 + gx, y - 3 + gy, 3.4, 0, Math.PI * 2); ctx.arc(x + 4 + gx, y - 3 + gy, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1b6b'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x - 4 + gx, y - 3 + gy, 3.4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 4 + gx, y - 3 + gy, 3.4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 0.6 + gx, y - 3 + gy); ctx.lineTo(x + 0.6 + gx, y - 3 + gy); ctx.stroke();
    ctx.fillStyle = '#15212a';
    ctx.beginPath(); ctx.arc(x - 4 + gx + v.x * 1.4, y - 3 + gy + v.y * 1.4, 1.4, 0, Math.PI * 2); ctx.arc(x + 4 + gx + v.x * 1.4, y - 3 + gy + v.y * 1.4, 1.4, 0, Math.PI * 2); ctx.fill();
  }

  function drawHat(g, x, y, r) {
    switch (g.def.hat) {
      case 'bucket': // fishing hat
        ctx.fillStyle = '#7d6608'; rr(x - r - 2, y - r + 2, 2 * r + 4, 3, 1.5); ctx.fill();
        rr(x - r + 3, y - r - 4, 2 * r - 6, 7, 3); ctx.fill();
        ctx.fillStyle = '#e74c3c'; ctx.fillRect(x + 3, y - r - 3, 3, 3);
        break;
      case 'bun': // grey bun
        ctx.fillStyle = '#d5d8dc'; ctx.beginPath(); ctx.arc(x, y - r - 1, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x, y - r + 3, r - 2, Math.PI * 1.1, Math.PI * 1.9); ctx.lineTo(x, y - r + 3); ctx.fill();
        break;
      case 'cap': // flat cap
        ctx.fillStyle = '#5d6d7e'; ctx.beginPath(); ctx.ellipse(x - 1, y - r + 3, r - 1, 4.5, 0, Math.PI, 0); ctx.fill();
        ctx.fillRect(x - 2, y - r + 2, r + 3, 2.5);
        break;
      default: // grey perm
        ctx.fillStyle = '#e5e8e8';
        for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(x + i * 3.6, y - r + 2 - (2 - Math.abs(i)) * 0.8, 3, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function drawHud() {
    var hg = ctx.createLinearGradient(0, 0, W, 0); hg.addColorStop(0, '#ff3e7f'); hg.addColorStop(0.5, '#7b2ff7'); hg.addColorStop(1, '#00b4d8');
    ctx.fillStyle = hg; ctx.fillRect(0, 0, W, HUD); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 0, W, HUD / 2);
    ctx.textBaseline = 'middle'; ctx.font = '700 13px ' + FONT;
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff3b0';
    ctx.fillText('Omaisuus ' + fmt(score || 0) + ' €', 10, HUD / 2);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center';
    ctx.fillText('Eläketurva ' + fmt(pension || 0) + ' €/kk', W / 2 + 10, HUD / 2);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffffff';
    ctx.fillText('Taso ' + (level || 1), W - 64, HUD / 2);
    for (var i = 0; i < (state === 'idle' ? 3 : lives); i++) {
      var x = W - 50 + i * 16, y = HUD / 2 + 2;
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 6, Math.PI, 0); ctx.fill(); ctx.fillRect(x - 6.5, y - 1, 13, 3);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y - 7, 2, 0, Math.PI * 2); ctx.fill();
    }
  }

  function banner(title, sub, color) {
    var y = HUD + 13.5 * T;
    ctx.fillStyle = 'rgba(58,12,163,0.9)'; rr(40, y - 30, W - 80, sub ? 62 : 42, 12); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#ffd23f'; ctx.font = '800 22px ' + FONT;
    ctx.fillText(title, W / 2, y - 8);
    if (sub) { ctx.fillStyle = '#ffffff'; ctx.font = '500 13px ' + FONT; ctx.fillText(sub, W / 2, y + 17); }
  }

  function drawToast() {
    if (!toast || state === 'idle') return;
    var a = Math.min(1, toast.t * 2), y = H - 40;
    ctx.globalAlpha = a;
    ctx.font = '700 14px ' + FONT;
    var w = Math.max(ctx.measureText(toast.title).width, (ctx.font = '500 11px ' + FONT, ctx.measureText(toast.sub).width)) + 30;
    w = Math.min(W - 20, w);
    ctx.fillStyle = 'rgba(58,12,163,0.92)'; rr(W / 2 - w / 2, y - 18, w, 38, 8); ctx.fill();
    ctx.strokeStyle = toast.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = toast.color; ctx.font = '700 14px ' + FONT; ctx.fillText(toast.title, W / 2, y - 6);
    ctx.fillStyle = '#ffffff'; ctx.font = '500 11px ' + FONT; ctx.fillText(toast.sub, W / 2, y + 10);
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!dots) resetDots();
    drawHud(); drawMaze(); drawDots(); drawBonus();
    if (player && state !== 'idle') {
      ghosts.forEach(function (g) { if (state !== 'dying' || timer < 0.5) drawGhost(g); });
      drawPlayer();
    } else if (state === 'idle') {
      placeActors(); ghosts.forEach(drawGhost); drawPlayer();
    }
    drawToast();
    if (state === 'idle') banner('Pensionman', window.peliX ? 'Napauta aloittaaksesi' : 'Paina Aloita tai välilyöntiä');
    else if (state === 'ready') banner(level === 1 && score === 0 ? 'Työura alkaa!' : 'Valmiina!', 'Eläkeikä ' + ageText(ageMonths));
    else if (state === 'clear') banner('Taso läpi!', 'Elinajanodote nousi: eläkeikä +2 kk', '#80ffdb');
    else if (state === 'over') banner('Työura päättyi', 'Omaisuus ' + fmt(score) + ' €, eläketurva ' + fmt(pension) + ' €/kk', '#ff8fab');
  }

  function loop(now) {
    if (state === 'idle') return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; }
    draw();
    if (state !== 'over') requestAnimationFrame(loop);
  }

  function resize() {
    var avail = Math.max(240, Math.min(root.querySelector('.jahti-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  function steer(d) { if (player) player.next = d; }
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    var k = KEYMAP[e.key];
    if (k && (state === 'play' || state === 'ready')) { e.preventDefault(); steer(k); return; }
    if ((e.key === ' ' || e.key === 'Enter') && (state === 'idle' || state === 'over') && document.activeElement === canvas) { e.preventDefault(); newGame(); }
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
  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over') && performance.now() - endT > 700) startBtn.click(); });
  startBtn.addEventListener('click', function () { newGame(); startBtn.blur(); canvas.focus({ preventScroll: true }); });

  // Test hook, only active with #jahti-debug in the URL
  if (location.hash === '#jahti-debug') {
    window.jahtiDebug = {
      info: function () {
        return { state: state, level: level, lives: lives, score: score, pension: pension, age: ageText(ageMonths || 816), dotsLeft: dotsLeft, eaten: eaten,
          fright: +(fright || 0).toFixed(2), phase: phaseIdx, bonus: bonus && bonus.b.name, toast: toast && toast.title,
          player: player && { x: +player.x.toFixed(2), y: +player.y.toFixed(2), dir: player.dir, moving: player.moving },
          ghosts: ghosts && ghosts.map(function (g) { return { name: g.def.name, x: +g.x.toFixed(2), y: +g.y.toFixed(2), mode: g.mode, frozen: g.frozen }; }) };
      },
      start: newGame,
      steer: steer,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n && state !== 'over'; i++) update(STEP); draw(); return this.info(); },
      set: function (o) {
        if ('state' in o) state = o.state; if ('lives' in o) lives = o.lives; if ('timer' in o) timer = o.timer;
        if ('player' in o) { player.x = o.player.x; player.y = o.player.y; }
        if ('ghost' in o) { var g = ghosts[o.ghost.i]; g.x = o.ghost.x; g.y = o.ghost.y; if (o.ghost.mode) g.mode = o.ghost.mode; }
        if ('toast' in o) toast = o.toast;
      },
      eatAllBut: function (n) {
        for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (dots[r][c] && dotsLeft > n) { dots[r][c] = 0; dotsLeft--; eaten++; }
        return dotsLeft;
      },
      dot: function (c, r) { return dots[r][c]; },
      nextDot: function () { for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (dots[r][c]) return { x: c, y: r }; return null; },
      draw: draw, canvas: canvas
    };
  }

  window.addEventListener('resize', resize);
  resize(); hud();
})();
