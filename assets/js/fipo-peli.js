/* FIPO-palikat: a falling-block game about Finnish fiscal policy terms.
   Levels 1–11 correspond to 1–11 billion euros of fiscal adjustment. */
(function () {
  'use strict';

  var root = document.getElementById('fipo-peli');
  if (!root) return;

  var COLS = 12, ROWS = 20;
  var ROW_VALUE = 100;                        // M€ per cleared row
  var MULTI = [0, 100, 250, 450, 700, 1000];  // M€ for 1..5 rows at once
  var LEVEL_STEP = 1000;                      // M€ per level
  var MAX_LEVEL = 11;

  var TIER_COLORS = { 1: '#5fd3c6', 3: '#8ab4f8', 5: '#f2b134', 8: '#ef6f6c', 10: '#c084fc' };

  // name, one-liner shown in the game, first level, cells [x, y]
  var TERMS = [
    ['Lisätalousarvio', 'Kun budjetista unohtui jotain. Taas.', 1, [[0,0],[1,0]]],
    ['Menokehys', 'Menojen katto. Kuin dieetti, mutta eduskunnalle.', 1, [[0,0],[1,0],[2,0]]],
    ['Kehysriihi', 'Keväinen saunailta, jossa katto mitoitetaan.', 1, [[0,0],[0,1],[1,1]]],
    ['Budjettiriihi', 'Syksyinen jatko-osa. Kahvia kuluu.', 1, [[0,0],[1,0],[0,1],[1,1]]],
    ['Nettomenopolku', 'Menot miinus kaikki, mistä ei voi syyttää hallitusta.', 3, [[0,0],[1,0],[2,0],[3,0]]],
    ['Viitepolku', 'Komission ehdotus, josta poiketaan perustellusti.', 3, [[1,0],[2,0],[0,1],[1,1]]],
    ['Rakenteellinen jäämä', 'Alijäämä, josta on pesty suhdanteet pois.', 3, [[0,0],[1,0],[2,0],[1,1]]],
    ['Velkasuhde', 'Velka jaettuna BKT:llä. Molemmat liikkuvat väärään suuntaan.', 3, [[0,0],[0,1],[0,2],[1,2]]],
    ['Kontrollitili', 'EU:n vihko, johon merkitään jokainen lipsahdus.', 5, [[0,0],[2,0],[0,1],[1,1],[2,1]]],
    ['Velkajarru', 'Kansallinen jarru. Kaasupoljin myydään erikseen.', 5, [[0,0],[0,1],[1,1],[1,2],[2,2]]],
    ['Kansallinen poikkeuslauseke', 'Lupa poiketa – vain hyvästä syystä, kuten tankeista.', 5, [[1,0],[0,1],[1,1],[2,1],[1,2]]],
    ['Alijäämämenettely', 'Jälki-istunto Brysselissä.', 5, [[1,0],[2,0],[0,1],[1,1],[1,2]]],
    ['Sopeutusjakso', 'Neljä vuotta kärsimystä, uudistuksilla venytettynä seitsemän.', 5, [[0,0],[1,0],[1,1],[1,2],[2,2]]],
    ['Indeksijäädytys', 'Etuudet pakkaseen. Hinnat eivät saaneet viestiä.', 5, [[0,0],[1,0],[0,1],[1,1],[0,2]]],
    ['Finanssirakennesuunnitelma', 'Monivuotinen lupaus, kirjoitettu pitkillä sanoilla.', 8, [[0,0],[1,0],[2,0],[3,0],[0,1],[3,1]]],
    ['Velkakestävyysanalyysi', 'Portaat, joita pitkin velka kävelee alas. Teoriassa.', 8, [[0,0],[1,0],[1,1],[2,1],[2,2],[3,2]]],
    ['Eurooppalainen ohjausjakso', 'Vuosikello, joka ei koskaan pysähdy.', 8, [[0,0],[1,0],[2,0],[0,1],[0,2],[1,2],[2,2]]],
    ['Korjausmekanismi', 'Automaattinen piiska, joka laukeaa itsestään.', 8, [[1,0],[0,1],[1,1],[2,1],[1,2],[1,3]]],
    ['Tutkintokarttuman poisto', 'Maisterin hattu lähtee, eläke pienenee vähän joskus myöhemmin.', 8, [[0,0],[1,0],[2,0],[3,0],[1,1],[2,1]]],
    ['Suhdannetyöttömyysmenot', 'Työttömyysmenot, jotka eivät kuulemma ole kenenkään vika.', 10, [[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[4,1]]],
    ['Harkinnanvaraiset tulotoimet', 'Veronkorotus, joka sallii menojen kasvun. Sanotaan hiljaa.', 10, [[0,0],[1,0],[1,1],[2,1],[3,1],[3,2],[4,2]]],
    ['Yleinen poikkeuslauseke', 'Koko EU kriisissä. Keskellä on reikä.', 10, [[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]]],
    ['Eläkeläisten verotus', 'Kävelykeppi, joka koukkaa eläkkeestä vähän enemmän kuin palkasta.', 10, [[0,0],[1,0],[2,0],[2,1],[2,2],[2,3],[2,4]]]
  ].map(function (t) {
    var tier = t[2];
    return { name: t[0], short: t[1], level: tier, cells: t[3], color: TIER_COLORS[tier] };
  });

  // ---------- DOM ----------
  var canvas = root.querySelector('canvas.fipo-board');
  var ctx = canvas.getContext('2d');
  var nextCanvas = root.querySelector('canvas.fipo-next');
  var nctx = nextCanvas.getContext('2d');
  var el = function (sel) { return root.querySelector(sel); };
  var termName = el('.fipo-term-name'), termShort = el('.fipo-term-short');
  var levelEl = el('.fipo-level'), totalEl = el('.fipo-total'), rowsEl = el('.fipo-rows');
  var bestEl = el('.fipo-best'), nextName = el('.fipo-next-name'), toast = el('.fipo-toast');
  var startBtn = el('.fipo-start');

  // Pro mode: starts at the impossible level. Both rules can be "adjusted away" after a failure.
  var PRO = root.getAttribute('data-mode') === 'pro';
  var rules = { fipo: true, path: true };
  var ruleFipoEl = el('.fipo-rule-fipo'), rulePathEl = el('.fipo-rule-path'), triesEl = el('.fipo-tries');
  var choiceEl = el('.fipo-choice'), tries = 0, garbageTimer = 0;
  var BEST_KEY = PRO ? 'fipo-pro-best' : 'fipo-best';
  var GARBAGE_MS = 9000;

  var cell = 26;
  function resize() {
    var avail = Math.min(root.querySelector('.fipo-board-wrap').clientWidth, 432 * (window.gameMaxScale || 1));
    cell = Math.max(12, Math.min(Math.floor(avail / COLS), Math.floor(((window.gameViewportHeight || window.innerHeight) - 110) / ROWS)));
    var dpr = window.devicePixelRatio || 1;
    canvas.style.width = cell * COLS + 'px';
    canvas.style.height = cell * ROWS + 'px';
    canvas.width = cell * COLS * dpr;
    canvas.height = cell * ROWS * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    nextCanvas.width = 120 * dpr; nextCanvas.height = 90 * dpr;
    nextCanvas.style.width = '120px'; nextCanvas.style.height = '90px';
    nctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // ---------- state ----------
  var board, piece, next, total, rows, level, state, dropTimer, lastTime, best = 0;
  try { best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch (e) {}

  function emptyBoard() {
    var b = [];
    for (var y = 0; y < ROWS; y++) { b.push(new Array(COLS).fill(null)); }
    return b;
  }

  function normalize(cells) {
    var minX = Infinity, minY = Infinity;
    cells.forEach(function (c) { minX = Math.min(minX, c[0]); minY = Math.min(minY, c[1]); });
    return cells.map(function (c) { return [c[0] - minX, c[1] - minY]; });
  }
  function width(cells) { return 1 + Math.max.apply(null, cells.map(function (c) { return c[0]; })); }
  function height(cells) { return 1 + Math.max.apply(null, cells.map(function (c) { return c[1]; })); }

  function pickTerm() {
    var pool = [];
    if (PRO) {
      TERMS.forEach(function (t) {
        // the EU framework only hands out the monsters; without it small pieces dominate
        var w = rules.fipo ? (t.level >= 8 ? 1 : 0) : (t.level === 1 ? 4 : t.level === 3 ? 3 : t.level === 5 ? 1 : 0);
        for (var i = 0; i < w; i++) pool.push(t);
      });
      return pool[Math.floor(Math.random() * pool.length)];
    }
    TERMS.forEach(function (t) {
      if (t.level > level) return;
      var newest = t.level === tierFor(level);
      var w = newest ? 3 : 1;
      for (var i = 0; i < w; i++) pool.push(t);
    });
    return pool[Math.floor(Math.random() * pool.length)];
  }
  function tierFor(lv) {
    var tiers = [1, 3, 5, 8, 10], best = 1;
    tiers.forEach(function (t) { if (lv >= t) best = t; });
    return best;
  }

  function spawn(term) {
    var cells = normalize(term.cells);
    return { term: term, cells: cells, x: Math.floor((COLS - width(cells)) / 2), y: 0 };
  }

  function collides(cells, px, py) {
    for (var i = 0; i < cells.length; i++) {
      var x = px + cells[i][0], y = py + cells[i][1];
      if (x < 0 || x >= COLS || y >= ROWS) return true;
      if (y >= 0 && board[y][x]) return true;
    }
    return false;
  }

  function rotate() {
    var h = height(piece.cells);
    var rotated = normalize(piece.cells.map(function (c) { return [h - 1 - c[1], c[0]]; }));
    var kicks = [0, -1, 1, -2, 2];
    for (var i = 0; i < kicks.length; i++) {
      if (!collides(rotated, piece.x + kicks[i], piece.y)) {
        piece.cells = rotated; piece.x += kicks[i]; return;
      }
    }
  }

  function move(dx) { if (!collides(piece.cells, piece.x + dx, piece.y)) piece.x += dx; }

  function softDrop() {
    if (!collides(piece.cells, piece.x, piece.y + 1)) { piece.y++; return true; }
    lock(); return false;
  }
  function hardDrop() { while (softDrop()) {} }

  function lock() {
    piece.cells.forEach(function (c) {
      var y = piece.y + c[1];
      if (y >= 0) board[y][piece.x + c[0]] = piece.term.color;
    });
    var cleared = 0;
    for (var y = ROWS - 1; y >= 0; y--) {
      if (board[y].every(Boolean)) {
        board.splice(y, 1); board.unshift(new Array(COLS).fill(null)); cleared++; y++;
      }
    }
    if (cleared) {
      var gain = MULTI[Math.min(cleared, MULTI.length - 1)];
      total += gain; rows += cleared;
      var newLevel = Math.min(MAX_LEVEL, 1 + Math.floor(total / LEVEL_STEP));
      if (total >= MAX_LEVEL * LEVEL_STEP) { finish(true); return; }
      if (PRO) {
        level = newLevel;
        showToast('+' + gain + ' M€ sopeutusta' + (cleared > 1 ? ' (' + cleared + ' riviä)' : ''));
      } else if (newLevel > level) {
        level = newLevel;
        var fresh = TERMS.filter(function (t) { return t.level === level; }).map(function (t) { return t.name; });
        showToast('Taso ' + level + ': ' + level + ' mrd €' + (fresh.length ? ' – uusia termejä: ' + fresh.join(', ') : ''));
      } else {
        showToast('+' + gain + ' M€ sopeutusta' + (cleared > 1 ? ' (' + cleared + ' riviä)' : ''));
      }
    }
    piece = spawn(next); next = pickTerm();
    if (collides(piece.cells, piece.x, piece.y)) { finish(false); return; }
    updateHud();
  }

  function interval() {
    if (PRO) return rules.path ? 110 : 650;
    return Math.max(90, 800 * Math.pow(0.84, level - 1));
  }

  function difficulty() {
    if (rules.fipo && rules.path) return 'Mahdoton';
    if (rules.fipo || rules.path) return 'Vaikea';
    return 'Helppo';
  }

  // the control account keeps pushing junk rows up from the bottom
  function addGarbageRow() {
    var hole = Math.floor(Math.random() * COLS), row = [];
    for (var x = 0; x < COLS; x++) row.push(x === hole ? null : '#5b6b7d');
    board.shift(); board.push(row);
    if (piece && collides(piece.cells, piece.x, piece.y)) {
      if (!collides(piece.cells, piece.x, piece.y - 1)) piece.y--;
      else { finish(false); return; }
    }
    showToast('Kontrollitili: uusi rivi alhaalta');
  }

  function choose(rule) {
    var msg;
    if (rule === 'fipo') { rules.fipo = false; msg = 'FIPO-kehikko säädetty pois. Palikat pienenivät, eikä kontrollitili enää nouse.'; }
    else if (rule === 'path') { rules.path = false; msg = 'Nettomenopolku säädetty pois. Palikat putoavat rauhallisesti.'; }
    else msg = 'Säännöt pidetään. Peli on yhtä mahdoton kuin ennenkin.';
    hideChoice();
    start();
    showToast(msg);
  }

  function showChoice() {
    if (!choiceEl) return;
    choiceEl.querySelector('[data-rule="fipo"]').hidden = !rules.fipo;
    choiceEl.querySelector('[data-rule="path"]').hidden = !rules.path;
    choiceEl.hidden = false;
    var first = choiceEl.querySelector('button:not([hidden])'); if (first) first.focus({ preventScroll: true });
  }
  function hideChoice() { if (choiceEl) choiceEl.hidden = true; }

  function finish(won) {
    state = won ? 'won' : 'over'; endT = performance.now();
    if (PRO && !won && (rules.fipo || rules.path)) state = 'choice';
    if (total > best) { best = total; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {} }
    startBtn.textContent = state === 'choice' ? 'Yritä uudelleen' : 'Uusi peli';
    updateHud(); draw();
    if (state === 'choice') showChoice();
  }

  function start() {
    hideChoice();
    if (PRO && (state === 'won' || state === 'over')) { rules.fipo = true; rules.path = true; tries = 0; }
    board = emptyBoard(); total = 0; rows = 0; level = 1;
    if (PRO) {
      tries++; garbageTimer = 0;
      if (rules.fipo) for (var g = 0; g < 6; g++) {
        var hole = Math.floor(Math.random() * COLS);
        for (var x = 0; x < COLS; x++) board[ROWS - 1 - g][x] = x === hole ? null : '#5b6b7d';
      }
    }
    piece = spawn(pickTerm()); next = pickTerm();
    state = 'run'; dropTimer = 0; lastTime = performance.now();
    startBtn.textContent = 'Tauko';
    updateHud(); canvas.focus({ preventScroll: true });
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === 'run') { state = 'pause'; startBtn.textContent = 'Jatka'; draw(); }
    else if (state === 'pause') { state = 'run'; startBtn.textContent = 'Tauko'; lastTime = performance.now(); requestAnimationFrame(loop); }
  }

  function loop(t) {
    if (state !== 'run') return;
    var dtMs = t - lastTime;
    dropTimer += dtMs; lastTime = t;
    if (PRO && rules.fipo) {
      garbageTimer += dtMs;
      if (garbageTimer > GARBAGE_MS) { garbageTimer = 0; addGarbageRow(); if (state !== 'run') return; }
    }
    if (dropTimer > interval()) { dropTimer = 0; softDrop(); }
    draw();
    if (state === 'run') requestAnimationFrame(loop);
  }

  // ---------- rendering ----------
  function fmt(m) { return (m / 1000).toFixed(1).replace('.', ',') + ' mrd €'; }

  function updateHud() {
    levelEl.textContent = PRO ? difficulty() : level + ' / ' + MAX_LEVEL;
    if (ruleFipoEl) ruleFipoEl.textContent = rules.fipo ? 'voimassa' : 'säädetty pois';
    if (rulePathEl) rulePathEl.textContent = rules.path ? 'voimassa' : 'säädetty pois';
    if (triesEl) triesEl.textContent = tries;
    totalEl.textContent = fmt(total) + ' / ' + MAX_LEVEL + ' mrd €';
    if (rowsEl) rowsEl.textContent = rows;
    bestEl.textContent = fmt(best);
    if (piece) { termName.textContent = piece.term.name; termShort.textContent = piece.term.short; termName.style.color = piece.term.color; }
    if (next) { nextName.textContent = next.name; drawNext(); }
  }

  function block(c, x, y, size, color, alpha) {
    c.globalAlpha = alpha == null ? 1 : alpha;
    c.fillStyle = color;
    c.fillRect(x + 1, y + 1, size - 2, size - 2);
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.fillRect(x + 1, y + 1, size - 2, Math.max(2, size * 0.15));
    c.globalAlpha = 1;
  }

  function draw() {
    if (!board) board = emptyBoard();
    var w = cell * COLS, h = cell * ROWS;
    ctx.fillStyle = '#0d1b2a'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
    for (var gx = 0; gx <= COLS; gx++) { ctx.beginPath(); ctx.moveTo(gx * cell + 0.5, 0); ctx.lineTo(gx * cell + 0.5, h); ctx.stroke(); }
    for (var gy = 0; gy <= ROWS; gy++) { ctx.beginPath(); ctx.moveTo(0, gy * cell + 0.5); ctx.lineTo(w, gy * cell + 0.5); ctx.stroke(); }
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (board[y][x]) block(ctx, x * cell, y * cell, cell, board[y][x]);

    if (piece && (state === 'run' || state === 'pause')) {
      var gyDrop = piece.y;
      while (!collides(piece.cells, piece.x, gyDrop + 1)) gyDrop++;
      piece.cells.forEach(function (c) { block(ctx, (piece.x + c[0]) * cell, (gyDrop + c[1]) * cell, cell, piece.term.color, 0.18); });
      piece.cells.forEach(function (c) {
        if (piece.y + c[1] >= 0) block(ctx, (piece.x + c[0]) * cell, (piece.y + c[1]) * cell, cell, piece.term.color);
      });
      // term label next to the falling piece
      ctx.font = '600 ' + Math.max(11, Math.round(cell * 0.45)) + 'px -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      var lx = (piece.x + width(piece.cells) / 2) * cell, ly = piece.y * cell - 4;
      if (ly > 14) {
        var tw = ctx.measureText(piece.term.name).width + 10;
        lx = Math.min(Math.max(lx, tw / 2 + 2), w - tw / 2 - 2);
        ctx.fillStyle = 'rgba(13,27,42,0.8)'; ctx.fillRect(lx - tw / 2, ly - 16, tw, 17);
        ctx.fillStyle = '#fff'; ctx.fillText(piece.term.name, lx, ly);
      }
    }

    var msg = null, sub = null;
    if (state === 'idle') { msg = PRO ? 'FIPO-palikat Pro' : 'FIPO-palikat'; sub = (PRO ? 'Taso: mahdoton. ' : 'Sopeuta 11 mrd €. ') + (window.peliX ? 'Napauta aloittaaksesi.' : 'Paina Aloita.'); }
    else if (state === 'choice') { msg = 'Alijäämämenettely!'; sub = 'Sopeutit ' + fmt(total) + '. Mitä säädetään?'; }
    else if (PRO && state === 'over') { msg = 'Ei enää säädettävää'; sub = 'Sopeutit ' + fmt(total) + '. Nyt soittaa luottoluokittaja.'; }
    else if (PRO && state === 'won') {
      msg = rules.fipo && rules.path ? 'Mahdoton tehtiin!' : 'Velkasuhde taittui';
      sub = rules.fipo && rules.path ? '11 mrd € säännöt voimassa. Bryssel on vaikuttunut.' : '11 mrd € – sääntöjä joustamalla.';
    }
    else if (state === 'pause') { msg = 'Tauko'; sub = 'Kehysriihi on kahvilla.'; }
    else if (state === 'over') { msg = 'Alijäämämenettely!'; sub = 'Sopeutit ' + fmt(total) + '. Bryssel soittaa.'; }
    else if (state === 'won') { msg = 'Velkasuhde taittui!'; sub = '11 mrd € sopeutettu. Kontrollitili on tyhjä.'; }
    if (msg) {
      if (state === 'choice') { ctx.fillStyle = 'rgba(13,27,42,0.88)'; ctx.fillRect(0, 0, w, h); h = h * 0.62; }
      else { ctx.fillStyle = 'rgba(13,27,42,0.82)'; ctx.fillRect(0, h / 2 - 60, w, 120); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
      ctx.font = '700 ' + Math.round(cell * 0.95) + 'px -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.fillText(msg, w / 2, h / 2 - 16);
      ctx.font = '400 ' + Math.round(cell * 0.52) + 'px -apple-system, Segoe UI, Roboto, sans-serif';
      ctx.fillStyle = '#c9d3df'; ctx.fillText(sub, w / 2, h / 2 + 20);
    }
  }

  function drawNext() {
    nctx.fillStyle = '#0d1b2a'; nctx.fillRect(0, 0, 120, 90);
    var cells = normalize(next.cells), s = 16;
    var ox = (120 - width(cells) * s) / 2, oy = (90 - height(cells) * s) / 2;
    cells.forEach(function (c) { block(nctx, ox + c[0] * s, oy + c[1] * s, s, next.color); });
  }

  var toastTimer;
  function showToast(text) {
    toast.textContent = text; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  // ---------- input ----------
  function act(a) {
    if (state !== 'run') return;
    if (a === 'left') move(-1);
    else if (a === 'right') move(1);
    else if (a === 'rotate') rotate();
    else if (a === 'down') { softDrop(); dropTimer = 0; }
    else if (a === 'drop') hardDrop();
    if (state === 'run') { updateHud(); draw(); }
  }

  document.addEventListener('keydown', function (e) {
    if (state !== 'run' && state !== 'pause') return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    var map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'rotate', ArrowDown: 'down', ' ': 'drop' };
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { togglePause(); e.preventDefault(); return; }
    if (map[e.key]) { e.preventDefault(); act(map[e.key]); }
  });

  root.querySelectorAll('[data-act]').forEach(function (b) {
    b.addEventListener('click', function () { act(b.getAttribute('data-act')); b.blur(); });
  });

  if (choiceEl) choiceEl.querySelectorAll('[data-rule]').forEach(function (b) {
    b.addEventListener('click', function () { choose(b.getAttribute('data-rule')); b.blur(); canvas.focus({ preventScroll: true }); });
  });

  startBtn.addEventListener('click', function () {
    if (state === 'run' || state === 'pause') togglePause();
    else if (state === 'choice') choose('keep');
    else start();
    // keep keyboard focus on the board so Space drops instead of re-clicking the button
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over' || state === 'won') && performance.now() - endT > 700) startBtn.click(); });
  // swipe/tap on the board
  var touch = null;
  canvas.addEventListener('touchstart', function (e) {
    var t = e.changedTouches[0]; touch = { x: t.clientX, y: t.clientY, time: Date.now() };
  }, { passive: true });
  canvas.addEventListener('touchend', function (e) {
    if (!touch || state !== 'run') return;
    var t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12) act('rotate');
    else if (Math.abs(dx) > Math.abs(dy)) { var n = Math.round(dx / cell); for (var i = 0; i < Math.abs(n); i++) act(n > 0 ? 'right' : 'left'); }
    else if (dy > 40) act('drop');
    e.preventDefault(); touch = null;
  });

  state = 'idle'; level = 1; total = 0; rows = 0;

  // Test hook, only active with #fipo-debug in the URL
  if (location.hash === '#fipo-debug') {
    window.fipoDebug = {
      info: function () { return { state: state, level: level, total: total, rows: rows, term: piece && piece.term.name, cells: piece && piece.cells.length, rules: { fipo: rules.fipo, path: rules.path }, tries: tries, interval: interval(), garbage: board ? board.filter(function (r) { return r.some(function (c) { return c === '#5b6b7d'; }); }).length : 0 }; },
      fail: function () { finish(false); },
      choose: choose,
      garbage: addGarbageRow,
      setTotal: function (m) { total = m; level = Math.min(MAX_LEVEL, 1 + Math.floor(total / LEVEL_STEP)); updateHud(); },
      fillBottom: function (n) { for (var y = ROWS - n; y < ROWS; y++) for (var x = 0; x < COLS - 1; x++) board[y][x] = '#888'; draw(); },
      terms: TERMS
    };
  }
  window.addEventListener('resize', resize);
  resize(); updateHud();
})();
