/* Eläkelinna: a top-down paintball shooter. A young worker sneaks through a nine-room castle to find
   the pension treasure. Boomer zombies want the player's money for today's pensions; a paintball hit
   makes a zombie sit down covered in paint until it dries. */
(function () {
  'use strict';

  var root = document.getElementById('elakelinna');
  if (!root) return;

  var T = 32, RW = 20, RH = 14, HUD = 32;
  var W = RW * T, H = RH * T + HUD;
  var STEP = 1 / 120;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var BEST_KEY = 'linna-best';
  var START_MONEY = 1000, START_FORMS = 30, FIRE_GAP = 0.22;
  var PAINT = ['#ff4fa3', '#36d1dc', '#ffd23f', '#7bed4f', '#b96bff', '#ff8a3d'];

  var canvas = root.querySelector('canvas.linna-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.linna-start');
  var msgEl = root.querySelector('.linna-msg');
  var moneyEl = root.querySelector('.linna-money'), formsEl = root.querySelector('.linna-forms');
  var keysEl = root.querySelector('.linna-keys-count'), treasureEl = root.querySelector('.linna-treasure');
  var roomEl = root.querySelector('.linna-room'), bestEl = root.querySelector('.linna-best');

  // Room interiors (18 x 12); the outer wall and the doors are added in buildRoom().
  // C chest, T treasure, $ money, e/g/s guards
  var ROOMS = {
    '0,2': { name: 'Eteinen', map: ['..................', '..####......####..', '..#..........C.#..', '..#............#..', '..................', '..................', '..................', '......e...........', '..#............#..', '..#.$..........#..', '..####......####..', '..................'] },
    '1,2': { name: 'Kahvihuone', map: ['..................', '..e.......#.......', '..........#....$..', '..####....#.......', '..................', '..................', '..................', '.......####.......', '..$.......e.......', '......#......#....', '......#......#....', '..................'] },
    '2,2': { name: 'Arkisto', map: ['..................', '..#####....#####..', '..#...........C#..', '..#............#..', '..#....s.......#..', '..................', '..................', '..#............#..', '..#............#..', '..#.....$......#..', '..#####....#####..', '..................'] },
    '0,1': { name: 'Golfsimulaattori', map: ['..................', '...#..........#...', '...#...g......#...', '...#..........#...', '..................', '..................', '..................', '........##........', '........##.....C..', '...#..........#...', '...#..$.......#...', '..................'] },
    '1,1': { name: 'Suuri sali', map: ['..................', '..##....e.....##..', '..##..........##..', '......#....#......', '....s.#....#......', '..................', '..................', '......#....#.g....', '......#....#......', '..##..........##..', '..##....$.....##..', '..................'] },
    '2,1': { name: 'Kassaholvi', map: ['..................', '..####......####..', '..e...............', '..................', '..####......####..', '..................', '..................', '..####......####..', '..............C...', '...........e......', '..####......####..', '..................'] },
    '0,0': { name: 'Kirjasto', map: ['..................', '.C..#.......#.....', '....#.......#.....', '....#...e...#.....', '....####.####.....', '..................', '..................', '..................', '.....#......#.....', '.....#..$...#.....', '.....#......#.....', '..................'] },
    '1,0': { name: 'Neuvotteluhuone', map: ['..................', '..s...............', '......########....', '..................', '..$...............', '..................', '..................', '....#........#....', '....#...g....#....', '....#........#....', '....####..####....', '..................'] },
    '2,0': { name: 'Aarrekammio', map: ['..................', '..######..######..', '..#............#..', '..#.....T......#..', '..#............#..', '..#..g......s..#..', '..#............#..', '..#............#..', '..#............#..', '..#............#..', '..######..######..', '..................'] }
  };
  var START_ROOM = '0,2';
  var KEY_CHEST = '0,0';
  var NO_LINK = { '1,0|2,0': true };
  var LOCKED = { '2,0|2,1': true }; // keys as linkKey() builds them

  // tiles
  var FLOOR = 0, WALL = 1, LOCK = 2, EXIT = 3, CHEST = 4, OPEN = 5, TREASURE = 6;

  var GUARDS = {
    e: { name: 'Eläkeläiszombi', patrol: 45, chase: 92, stun: 6, coat: '#8e6f4e', trim: '#d7c4a3' },
    g: { name: 'Golfaajazombi', patrol: 60, chase: 128, stun: 4, coat: '#2e86c1', trim: '#f4f6f7' },
    s: { name: 'Sijoittajazombi', patrol: 38, chase: 70, stun: 6, coat: '#5b2c6f', trim: '#e8daef' }
  };
  var SHOUTS = [
    'Eläääkettä…', 'Maaaksa maksuuut…', 'Indeeeksiii…', 'Huoltosuuuhde…', 'Nuoreeen rahaaa…',
    'Minä maaaksoin omaaani…', 'TyEEEL…', 'Taitettuuu indeeeksi…', 'Mökkiiin…'
  ];
  var READING = ['Hyi, märkää maalia…', 'Vaaleanpunaista? Minulle?', 'Pitää käydä saunassa…', 'Osuma. Odotan kuivumista…'];
  var CASH = [['Kesätyöpalkka', 120], ['Osinko', 80], ['Veronpalautus', 150], ['Opintotuki', 90], ['Pullonpalautus', 40]];
  var LOOT = [
    { forms: 20, text: 'Arkussa oli 20 maalikuulaa.' },
    { money: 150, text: 'Arkussa oli säästöpossu: +150 €.' },
    { forms: 12, money: 60, text: 'Arkussa oli 12 maalikuulaa ja 60 €.' }
  ];

  // ---------- state ----------
  var state = 'idle', fireT = 0, papers = [], invoices = [], rooms, room, roomKey, player, keys = {}, forms, money, passes, treasure, toast, elapsed, last, acc, clock = 0, best = 0, result, visited;

  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }

  function fmt(n) { return Math.round(n).toLocaleString('fi-FI'); }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function linkKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

  function buildRoom(key) {
    var def = ROOMS[key], p = key.split(','), rx = +p[0], ry = +p[1];
    var grid = [], guards = [], cash = [];
    for (var y = 0; y < RH; y++) { grid.push([]); for (var x = 0; x < RW; x++) grid[y].push(WALL); }
    for (y = 0; y < 12; y++) for (x = 0; x < 18; x++) {
      var ch = def.map[y][x], tx = x + 1, ty = y + 1;
      grid[ty][tx] = ch === '#' ? WALL : ch === 'C' ? CHEST : ch === 'T' ? TREASURE : FLOOR;
      if (GUARDS[ch]) guards.push(makeGuard(ch, tx * T + T / 2, ty * T + T / 2));
      if (ch === '$') { var c = rnd(CASH); cash.push({ x: tx * T + T / 2, y: ty * T + T / 2, label: c[0], value: c[1] }); }
    }
    function door(nx, ny, cells) {
      var nk = nx + ',' + ny;
      if (!ROOMS[nk] || NO_LINK[linkKey(key, nk)]) return;
      var t = LOCKED[linkKey(key, nk)] ? LOCK : FLOOR;
      cells.forEach(function (c) { grid[c[1]][c[0]] = t; });
    }
    door(rx, ry - 1, [[9, 0], [10, 0]]);
    door(rx, ry + 1, [[9, RH - 1], [10, RH - 1]]);
    door(rx - 1, ry, [[0, 6], [0, 7]]);
    door(rx + 1, ry, [[RW - 1, 6], [RW - 1, 7]]);
    if (key === START_ROOM) { grid[6][0] = EXIT; grid[7][0] = EXIT; }
    return { key: key, name: def.name, grid: grid, guards: guards, cash: cash, splats: [] };
  }

  function makeGuard(type, x, y) {
    return { type: type, def: GUARDS[type], x: x, y: y, home: { x: x, y: y }, ang: rnd([0, Math.PI / 2, Math.PI, -Math.PI / 2]),
      mode: 'patrol', turnT: 1 + Math.random() * 2, lostT: 0, stunT: 0, hitT: 0, fireT: 1, bubble: null, frisked: false, step: Math.random() * 6 };
  }

  function newGame() {
    rooms = {}; visited = {};
    Object.keys(ROOMS).forEach(function (k) { rooms[k] = buildRoom(k); });
    money = START_MONEY; forms = START_FORMS; passes = 0; treasure = false; elapsed = 0; result = null;
    papers = []; invoices = []; toast = null; fireT = 0;
    enterRoom(START_ROOM, 2.2 * T, 7 * T);
    player.face = { x: 1, y: 0 };
    state = 'run';
    startBtn.textContent = 'Tauko';
    say('Etsi eläkeaarre linnan perältä ja tuo se ulos. Zombit haluavat rahasi nykyeläkkeisiin.');
    showToast(room.name, 'Säästöjä ' + fmt(money) + ' €. Maalikuulia ' + forms + '.', '#f5b041');
    hud();
    last = performance.now(); acc = 0;
    requestAnimationFrame(loop);
  }

  function enterRoom(key, x, y) {
    roomKey = key; room = rooms[key]; visited[key] = true;
    if (!player) player = { x: x, y: y, face: { x: 1, y: 0 }, step: 0, hurtT: 0 };
    player.x = x; player.y = y;
    papers = []; invoices = [];
    room.guards.forEach(function (g) { if (g.mode === 'alert') { g.mode = 'patrol'; } g.fireT = 1.2; });
  }

  function say(t) { if (msgEl) msgEl.textContent = t; }
  function showToast(title, sub, color) { toast = { title: title, sub: sub || '', color: color || '#f4d03f', t: 2.8 }; }

  function hud() {
    if (moneyEl) moneyEl.textContent = fmt(money == null ? START_MONEY : money) + ' €';
    if (formsEl) formsEl.textContent = String(forms == null ? START_FORMS : forms);
    if (keysEl) keysEl.textContent = String(passes || 0);
    if (treasureEl) treasureEl.textContent = treasure ? 'Mukana!' : 'Ei vielä';
    if (roomEl) roomEl.textContent = room ? room.name : ROOMS[START_ROOM].name;
    if (bestEl) bestEl.textContent = best ? fmt(best) + ' €' : '–';
  }

  // ---------- collision ----------
  function tileAt(px, py) {
    var tx = Math.floor(px / T), ty = Math.floor(py / T);
    if (tx < 0 || ty < 0 || tx >= RW || ty >= RH) return -1;
    return room.grid[ty][tx];
  }
  function solidFor(t, who) {
    if (t === -1) return who !== 'player';
    if (t === EXIT) return who !== 'player' || !treasure;
    return t === WALL || t === LOCK || t === CHEST || t === OPEN || t === TREASURE;
  }
  function blocked(x, y, r, who) {
    return solidFor(tileAt(x - r, y - r), who) || solidFor(tileAt(x + r, y - r), who) ||
      solidFor(tileAt(x - r, y + r), who) || solidFor(tileAt(x + r, y + r), who);
  }
  function move(o, dx, dy, r, who) {
    var moved = false;
    if (dx && !blocked(o.x + dx, o.y, r, who)) { o.x += dx; moved = true; }
    if (dy && !blocked(o.x, o.y + dy, r, who)) { o.y += dy; moved = true; }
    return moved;
  }
  function sight(ax, ay, bx, by) {
    var d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 8);
    for (var i = 1; i < n; i++) {
      var t = tileAt(ax + (bx - ax) * i / n, ay + (by - ay) * i / n);
      if (t === WALL || t === LOCK || t === CHEST || t === OPEN || t === TREASURE) return false;
    }
    return true;
  }

  // ---------- update ----------
  function update(dt) {
    clock += dt;
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    if (state !== 'run') return;
    elapsed += dt;

    // player movement
    var ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    if (ix || iy) {
      var l = Math.hypot(ix, iy), sp = 150 * dt;
      player.face = { x: ix / l, y: iy / l };
      if (move(player, ix / l * sp, iy / l * sp, 10, 'player')) player.step += dt * 12;
    }
    if (player.hurtT > 0) player.hurtT -= dt;
    fireT -= dt;
    if (keys.fire && fireT <= 0) { fireT = FIRE_GAP; throwForm(); }

    touchTiles();
    if (state !== 'run') return;
    roomExit();
    if (state !== 'run') return;

    // money pickups
    room.cash = room.cash.filter(function (c) {
      if (Math.hypot(c.x - player.x, c.y - player.y) > 20) return true;
      money += c.value; showToast(c.label, '+' + c.value + ' € säästöihin', '#82e0aa');
      return false;
    });

    room.guards.forEach(function (g) { updateGuard(g, dt); });
    updatePapers(dt);
    if (money <= 0) { money = 0; finish(false); }
    hud();
  }

  function touchTiles() {
    var r = 14;
    [[-r, 0], [r, 0], [0, -r], [0, r]].forEach(function (o) {
      var x = player.x + o[0], y = player.y + o[1];
      var tx = Math.floor(x / T), ty = Math.floor(y / T);
      if (tx < 0 || ty < 0 || tx >= RW || ty >= RH) return;
      var t = room.grid[ty][tx];
      if (t === CHEST) openChest(tx, ty);
      else if (t === TREASURE) {
        room.grid[ty][tx] = OPEN; treasure = true;
        showToast('Eläkeaarre löytyi!', 'Eläkeote: maksetaan vuodesta 2072 alkaen. Nyt ulos!', '#f4d03f');
        say('Eläkeaarre on mukana. Vie se ulos eteisen ovesta.');
      } else if (t === LOCK) {
        if (passes > 0) {
          passes--;
          for (var yy = 0; yy < RH; yy++) for (var xx = 0; xx < RW; xx++) if (room.grid[yy][xx] === LOCK) room.grid[yy][xx] = FLOOR;
          var other = otherSideOfLock();
          if (other) unlockIn(other);
          showToast('Kulkulupa kelpasi', 'Aarrekammion ovi aukesi.', '#85c1e9');
        } else if (!toast || toast.title !== 'Ovi on lukossa') {
          showToast('Ovi on lukossa', 'Tarvitset kulkuluvan. Kirjastossa voi olla jotain.', '#f5b7b1');
        }
      } else if (t === EXIT && !treasure && (!toast || toast.title !== 'Ei vielä ulos')) {
        showToast('Ei vielä ulos', 'Eläkeaarre on linnan perällä, oikeassa yläkulmassa.', '#f5b7b1');
      }
    });
  }

  function otherSideOfLock() {
    var keysL = Object.keys(LOCKED)[0].split('|');
    return keysL[0] === roomKey ? keysL[1] : keysL[0];
  }
  function unlockIn(k) { var g = rooms[k].grid; for (var y = 0; y < RH; y++) for (var x = 0; x < RW; x++) if (g[y][x] === LOCK) g[y][x] = FLOOR; }

  function openChest(tx, ty) {
    room.grid[ty][tx] = OPEN;
    if (roomKey === KEY_CHEST) { passes++; forms += 10; showToast('Kulkulupa!', 'Arkussa oli kulkulupa aarrekammioon ja 10 maalikuulaa.', '#85c1e9'); return; }
    var l = rnd(LOOT);
    if (l.forms) forms += l.forms;
    if (l.money) money += l.money;
    showToast('Arkku auki', l.text, '#f5b041');
  }

  function roomExit() {
    var p = roomKey.split(','), rx = +p[0], ry = +p[1];
    if (player.x < 0) {
      if (roomKey === START_ROOM) { finish(true); return; }
      enterRoom((rx - 1) + ',' + ry, W - 14, player.y);
    } else if (player.x > W) enterRoom((rx + 1) + ',' + ry, 14, player.y);
    else if (player.y < 0) enterRoom(rx + ',' + (ry - 1), player.x, RH * T - 14);
    else if (player.y > RH * T) enterRoom(rx + ',' + (ry + 1), player.x, 14);
    else return;
    showToast(room.name, treasure ? 'Aarre mukana. Kohti eteistä!' : '', '#d6eaf8');
  }

  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); }

  function updateGuard(g, dt) {
    g.step += dt * 8;
    if (g.bubble) { g.bubble.t -= dt; if (g.bubble.t <= 0) g.bubble = null; }
    if (g.mode === 'stun') {
      g.stunT -= dt;
      if (g.stunT <= 0) { g.mode = 'patrol'; g.paint = null; g.bubble = { text: 'Kuivui… Eläääke…', t: 1.6 }; }
      else if (!g.frisked && Math.hypot(g.x - player.x, g.y - player.y) < 26) {
        g.frisked = true;
        if (Math.random() < 0.5) { forms += 6; showToast('Löysit maalikuulia', g.def.name + ' oli kerännyt niitä lattialta: +6.', '#d6eaf8'); }
        else { money += 60; showToast('Löysit taskusta', 'Kaksi kymppiä ja kuitin: +60 €.', '#82e0aa'); }
      }
      return;
    }
    var dx = player.x - g.x, dy = player.y - g.y, dist = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    var sees = dist < 250 && (angDiff(toP, g.ang) < 0.85 || dist < 56) && sight(g.x, g.y, player.x, player.y);
    if (sees) {
      if (g.mode !== 'alert') { g.bubble = { text: rnd(SHOUTS), t: 2.2 }; g.lunge = 0.6; }
      g.mode = 'alert'; g.lostT = 0;
    } else if (g.mode === 'alert') {
      g.lostT += dt;
      if (g.lostT > 2.5) { g.mode = 'patrol'; g.bubble = { text: 'Hmph. Ensi kerralla.', t: 1.5 }; }
    }

    if (g.mode === 'alert') {
      g.ang = toP;
      var sp = g.def.chase * dt;
      if (g.type === 's' && dist < 170) sp = 0; // the investor keeps his distance and sends invoices
      if (sp && dist > 18) {
        if (!move(g, Math.cos(toP) * sp, Math.sin(toP) * sp, 11, 'guard')) {
          move(g, Math.sign(dx) * sp, 0, 11, 'guard') || move(g, 0, Math.sign(dy) * sp, 11, 'guard');
        }
      }
      if (g.type === 's') {
        g.fireT -= dt;
        if (g.fireT <= 0 && sees) {
          g.fireT = 1.7;
          invoices.push({ x: g.x, y: g.y, vx: Math.cos(toP) * 230, vy: Math.sin(toP) * 230, life: 3, spin: 0 });
        }
      }
    } else {
      g.turnT -= dt;
      var ps = g.def.patrol * dt;
      if (!move(g, Math.cos(g.ang) * ps, Math.sin(g.ang) * ps, 11, 'guard') || g.turnT <= 0) {
        g.ang = rnd([0, Math.PI / 2, Math.PI, -Math.PI / 2]); g.turnT = 1.5 + Math.random() * 2.5;
      }
    }

    // contact: the guard collects contributions
    g.hitT -= dt;
    if (dist < 24 && g.hitT <= 0) {
      g.hitT = 0.7;
      var take = g.type === 'g' ? 60 : 40;
      money -= take; player.hurtT = 0.4;
      var k = dist || 1;
      move(player, dx / k * 22, dy / k * 22, 10, 'player');
      showToast('-' + take + ' € eläkemaksuihin', g.def.name + ': "' + rnd(SHOUTS) + '"', '#f1948a');
    }
  }

  function splat(x, y, color, r) {
    var list = room.splats;
    var dots = [];
    for (var i = 0; i < 5; i++) dots.push({ dx: (Math.random() - 0.5) * r * 1.6, dy: (Math.random() - 0.5) * r * 1.6, r: r * (0.25 + Math.random() * 0.35) });
    list.push({ x: x, y: y, r: r, c: color, dots: dots });
    if (list.length > 160) list.shift();
  }

  function throwForm() {
    if (forms <= 0) { if (!toast || toast.title !== 'Maali loppui') showToast('Maali loppui', 'Etsi arkkuja tai kerää kuulia maalatuilta zombeilta.', '#f5b7b1'); return; }
    forms--;
    var sp = (Math.random() - 0.5) * 0.08, fx = player.face.x, fy = player.face.y;
    var vx = fx * Math.cos(sp) - fy * Math.sin(sp), vy = fx * Math.sin(sp) + fy * Math.cos(sp);
    papers.push({ x: player.x + fx * 16, y: player.y + fy * 16, vx: vx * 540, vy: vy * 540, life: 1.1, color: rnd(PAINT) });
  }

  function updatePapers(dt) {
    papers = papers.filter(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      var t = tileAt(p.x, p.y);
      if (p.life <= 0 || t === -1 || (t !== FLOOR && t !== EXIT)) { splat(p.x - p.vx * dt * 0.5, p.y - p.vy * dt * 0.5, p.color, 5); return false; }
      for (var i = 0; i < room.guards.length; i++) {
        var g = room.guards[i];
        if (Math.hypot(g.x - p.x, g.y - p.y) > 16) continue;
        if (g.mode === 'stun') { g.stunT = Math.min(g.stunT + 1, g.def.stun + 3); }
        else { g.mode = 'stun'; g.stunT = g.def.stun; g.bubble = { text: rnd(READING), t: 2.2 }; }
        g.paint = g.paint || []; if (g.paint.length < 5) g.paint.push({ c: p.color, a: Math.random() * 6, d: Math.random() * 6 });
        splat(p.x, p.y, p.color, 8);
        return false;
      }
      return true;
    });
    invoices = invoices.filter(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.spin += dt * 10;
      var t = tileAt(p.x, p.y);
      if (p.life <= 0 || t === -1 || (t !== FLOOR && t !== EXIT)) return false;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 14) {
        money -= 70; player.hurtT = 0.4;
        showToast('Lasku: -70 €', rnd(['Työeläkemaksu, eräpäivä eilen.', 'Sukupolvien välinen solidaarisuusmaksu.', 'Indeksikorotuksen rahoitusosuus.']), '#f1948a');
        return false;
      }
      return true;
    });
  }

  function finish(won) {
    state = 'over'; endT = performance.now();
    var mins = Math.floor(elapsed / 60), secs = Math.floor(elapsed % 60);
    var time = mins + ' min ' + secs + ' s';
    if (won) {
      result = { title: 'Eläkeaarre pelastettu!', sub: 'Säästöt ' + fmt(money) + ' € · aika ' + time, color: '#82e0aa' };
      if (money > best) { best = money; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
      say('Pääsit ulos eläkeaarteen kanssa. Arkussa oli eläkeote, jonka mukaan eläke alkaa vuonna 2072. Säästöjä jäi ' + fmt(money) + ' €.');
    } else {
      result = { title: 'Säästöt loppuivat', sub: 'Kaikki meni nykyeläkkeiden maksuun.', color: '#f1948a' };
      say('Säästöt loppuivat. Ne käytettiin nykyisten eläkkeiden maksamiseen, mikä on tavallaan järjestelmän idea.');
    }
    startBtn.textContent = 'Uusi peli';
    hud();
  }

  function togglePause() {
    if (state === 'run') { state = 'pause'; startBtn.textContent = 'Jatka'; draw(); }
    else if (state === 'pause') { state = 'run'; startBtn.textContent = 'Tauko'; last = performance.now(); requestAnimationFrame(loop); }
  }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  function drawRoom() {
    for (var y = 0; y < RH; y++) for (var x = 0; x < RW; x++) {
      var t = room.grid[y][x], px = x * T, py = HUD + y * T;
      if (t === WALL) {
        ctx.fillStyle = '#5a4636'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = '#4a382b';
        for (var row = 0; row < 4; row++) {
          ctx.fillRect(px, py + row * 8 + 7, T, 1);
          var off = row % 2 ? 0 : 16;
          ctx.fillRect(px + off, py + row * 8, 1, 8);
        }
        var below = y + 1 < RH ? room.grid[y + 1][x] : WALL;
        if (below !== WALL) { ctx.fillStyle = '#2e2219'; ctx.fillRect(px, py + T - 5, T, 5); }
      } else {
        ctx.fillStyle = (x + y) % 2 ? '#3d3c48' : '#43424f'; ctx.fillRect(px, py, T, T);
        ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(px, py, T, 1); ctx.fillRect(px, py, 1, T);
        if (t === LOCK) {
          ctx.fillStyle = '#7d6608'; ctx.fillRect(px, py, T, T);
          ctx.fillStyle = '#b7950b'; for (var b = 3; b < T; b += 7) ctx.fillRect(px + b, py, 3, T);
          ctx.fillStyle = '#f4d03f'; ctx.font = '700 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🔒', px + T / 2, py + T / 2);
        } else if (t === EXIT) {
          ctx.fillStyle = treasure ? '#1e8449' : '#6e2c00'; ctx.fillRect(px, py, T, T);
          if (y === 6) { ctx.fillStyle = '#fff'; ctx.font = '700 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ULOS', px + T / 2, py + T); }
        } else if (t === CHEST || t === OPEN) drawChest(px, py, t === OPEN, false);
        else if (t === TREASURE) drawChest(px, py, false, true);
      }
    }
  }

  function drawChest(px, py, open, gold) {
    ctx.fillStyle = gold ? '#b7950b' : '#7e5109'; rr(px + 3, py + 7, T - 6, T - 12, 3); ctx.fill();
    if (open) { ctx.fillStyle = '#1b1b1b'; ctx.fillRect(px + 6, py + 10, T - 12, 8); return; }
    ctx.fillStyle = gold ? '#f9e79f' : '#d4ac0d'; ctx.fillRect(px + 3, py + 14, T - 6, 3); ctx.fillRect(px + T / 2 - 3, py + 12, 6, 7);
    if (gold) {
      var s = 0.5 + 0.5 * Math.sin(clock * 5);
      ctx.fillStyle = 'rgba(255,255,255,' + s + ')';
      ctx.font = '700 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', px + T - 3, py + 5);
      ctx.fillStyle = '#f9e79f'; ctx.font = '800 8px ' + FONT; ctx.fillText('ELÄKEAARRE', px + T / 2, py + T + 5);
    }
  }

  function drawCash() {
    room.cash.forEach(function (c) {
      var y = HUD + c.y + Math.sin(clock * 3 + c.x) * 1.5;
      ctx.fillStyle = '#58d68d'; rr(c.x - 9, y - 5, 18, 10, 2); ctx.fill();
      ctx.fillStyle = '#1e8449'; ctx.font = '800 8px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', c.x, y + 0.5);
    });
  }

  function drawCone(g) {
    if (g.mode === 'stun') return;
    ctx.fillStyle = g.mode === 'alert' ? 'rgba(231,76,60,0.16)' : 'rgba(244,208,63,0.10)';
    ctx.beginPath(); ctx.moveTo(g.x, HUD + g.y);
    ctx.arc(g.x, HUD + g.y, 120, g.ang - 0.85, g.ang + 0.85); ctx.closePath(); ctx.fill();
  }

  function drawGuard(g) {
    var x = g.x, y = HUD + g.y, a = g.mode === 'stun' ? g.ang : g.ang;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    // body; zombie arms reach forward, a hit zombie sits with arms down
    var stun = g.mode === 'stun', wob = stun ? 0 : Math.sin(g.step * 0.7) * 0.12;
    ctx.rotate(wob);
    var reach = stun ? 4 : 13 + Math.sin(g.step) * 1.5;
    ctx.fillStyle = g.def.coat; ctx.fillRect(2, -11, reach, 5); ctx.fillRect(2, 6, reach + (stun ? 0 : -2), 5);
    ctx.fillStyle = '#9cc98a'; ctx.beginPath(); ctx.arc(2 + reach, -8.5, 3, 0, Math.PI * 2); ctx.arc(reach, 8.5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = g.def.coat; ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2); ctx.fill();
    if (g.type === 's') { ctx.fillStyle = '#c0392b'; ctx.fillRect(4, -1.5, 6, 3); }
    if (g.paint) g.paint.forEach(function (pt) { ctx.fillStyle = pt.c; ctx.beginPath(); ctx.arc(Math.cos(pt.a) * pt.d, Math.sin(pt.a) * pt.d * 1.4, 4.5, 0, Math.PI * 2); ctx.fill(); });
    // head: green-grey skin, grey hair, glasses
    ctx.fillStyle = '#a9cf94'; ctx.beginPath(); ctx.arc(1, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = g.type === 'g' ? '#1f618d' : '#d5d8dc';
    ctx.beginPath(); ctx.arc(-1, 0, 7, Math.PI * 0.5, Math.PI * 1.5); ctx.fill();
    if (g.type === 'g') { ctx.fillRect(4, -5, 5, 10); }
    ctx.strokeStyle = '#1c2833'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(5, -2.5, 1.8, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(5, 2.5, 1.8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (g.mode === 'alert') { ctx.fillStyle = '#e74c3c'; ctx.font = '800 14px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('!', x, y - 18); }
    if (g.mode === 'stun') { ctx.fillStyle = '#d6eaf8'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('kuivuu ' + Math.ceil(g.stunT) + ' s', x, y - 18); }
  }

  function drawBubble(g) {
    if (!g.bubble) return;
    ctx.font = '600 10px ' + FONT;
    var w = ctx.measureText(g.bubble.text).width + 12, x = Math.max(4, Math.min(W - w - 4, g.x - w / 2)), y = HUD + g.y - 44;
    if (y < HUD + 2) y = HUD + g.y + 18;
    ctx.fillStyle = g.mode === 'stun' ? '#ebf5fb' : '#fdedec'; rr(x, y, w, 17, 6); ctx.fill();
    ctx.fillStyle = '#1c2833'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(g.bubble.text, x + 6, y + 9);
  }

  function drawPlayer() {
    var x = player.x, y = HUD + player.y, a = Math.atan2(player.face.y, player.face.x);
    if (player.hurtT > 0 && Math.floor(clock * 20) % 2) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    var sw = Math.sin(player.step) * 3;
    ctx.fillStyle = '#2e86c1'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3 + sw, -11, 3.3, 0, Math.PI * 2); ctx.arc(3 - sw, 11, 3.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b4f72'; rr(-11, -6, 6, 12, 2); ctx.fill(); // backpack with paint hopper
    ctx.fillStyle = '#2c3e50'; ctx.fillRect(4, 3, 15, 4); // paintball marker
    ctx.fillStyle = '#ff4fa3'; ctx.beginPath(); ctx.arc(8, 5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5cba7'; ctx.beginPath(); ctx.arc(1, 0, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e67e22'; ctx.beginPath(); ctx.arc(-1, 0, 6.8, Math.PI * 0.45, Math.PI * 1.55); ctx.fill();
    ctx.fillStyle = '#fdebd0'; ctx.beginPath(); ctx.arc(-5, 0, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (treasure) { ctx.fillStyle = '#f4d03f'; ctx.font = '700 11px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('✦', x, y - 16); }
  }

  function drawSplats() {
    room.splats.forEach(function (sp) {
      ctx.fillStyle = sp.c; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(sp.x, HUD + sp.y, sp.r * 0.7, 0, Math.PI * 2); ctx.fill();
      sp.dots.forEach(function (d) { ctx.beginPath(); ctx.arc(sp.x + d.dx, HUD + sp.y + d.dy, d.r, 0, Math.PI * 2); ctx.fill(); });
      ctx.globalAlpha = 1;
    });
  }

  function drawPapers() {
    papers.forEach(function (p) {
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, HUD + p.y, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(p.x - 1, HUD + p.y - 1, 1.1, 0, Math.PI * 2); ctx.fill();
    });
    invoices.forEach(function (p) {
      ctx.save(); ctx.translate(p.x, HUD + p.y); ctx.rotate(p.spin);
      ctx.fillStyle = '#f5b7b1'; ctx.fillRect(-6, -7, 12, 14);
      ctx.fillStyle = '#922b21'; ctx.font = '800 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, 0.5);
      ctx.restore();
    });
  }

  function drawHud() {
    ctx.fillStyle = '#17202a'; ctx.fillRect(0, 0, W, HUD);
    ctx.textBaseline = 'middle'; ctx.font = '700 13px ' + FONT; ctx.textAlign = 'left';
    ctx.fillStyle = '#82e0aa'; ctx.fillText('€ ' + fmt(money == null ? START_MONEY : money), 10, HUD / 2);
    ctx.fillStyle = '#ff7fbf'; ctx.fillText('● ' + (forms == null ? START_FORMS : forms), 110, HUD / 2);
    ctx.fillStyle = '#85c1e9'; ctx.fillText('🔑 ' + (passes || 0), 160, HUD / 2);
    ctx.fillStyle = treasure ? '#f4d03f' : '#566573'; ctx.fillText('✦ Aarre', 215, HUD / 2);
    ctx.fillStyle = '#d6eaf8'; ctx.textAlign = 'center'; ctx.fillText(room ? room.name : ROOMS[START_ROOM].name, 400, HUD / 2);
    // minimap
    for (var ry = 0; ry < 3; ry++) for (var rx = 0; rx < 3; rx++) {
      var k = rx + ',' + ry, x = W - 66 + rx * 20, y = 4 + ry * 8;
      ctx.fillStyle = k === roomKey ? '#f5b041' : visited && visited[k] ? '#5d6d7e' : '#2c3e50';
      ctx.fillRect(x, y, 18, 6);
      if (k === '2,0' && !treasure) { ctx.fillStyle = '#f4d03f'; ctx.fillRect(x + 7, y + 1, 4, 4); }
    }
  }

  function drawToast() {
    if (!toast) return;
    var a = Math.min(1, toast.t * 2), y = H - 34;
    ctx.globalAlpha = a;
    ctx.font = '700 14px ' + FONT; var w1 = ctx.measureText(toast.title).width;
    ctx.font = '500 11px ' + FONT; var w2 = ctx.measureText(toast.sub).width;
    var w = Math.min(W - 20, Math.max(w1, w2) + 30), hgt = toast.sub ? 38 : 26;
    ctx.fillStyle = 'rgba(23,32,42,0.92)'; rr(W / 2 - w / 2, y - 18, w, hgt, 8); ctx.fill();
    ctx.strokeStyle = toast.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = toast.color; ctx.font = '700 14px ' + FONT; ctx.fillText(toast.title, W / 2, y - (toast.sub ? 6 : 5));
    if (toast.sub) { ctx.fillStyle = '#d6eaf8'; ctx.font = '500 11px ' + FONT; ctx.fillText(toast.sub, W / 2, y + 10); }
    ctx.globalAlpha = 1;
  }

  function banner(title, sub, color, sub2) {
    ctx.fillStyle = 'rgba(23,32,42,0.72)'; ctx.fillRect(0, HUD, W, H - HUD);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#f4d03f'; ctx.font = '800 30px ' + FONT; ctx.fillText(title, W / 2, H / 2 - 22);
    ctx.fillStyle = '#eaf2f8'; ctx.font = '500 15px ' + FONT; ctx.fillText(sub, W / 2, H / 2 + 12);
    if (sub2) { ctx.fillStyle = '#aeb6bf'; ctx.font = '500 13px ' + FONT; ctx.fillText(sub2, W / 2, H / 2 + 38); }
  }

  function draw() {
    if (!room) { rooms = { }; rooms[START_ROOM] = buildRoom(START_ROOM); room = rooms[START_ROOM]; roomKey = START_ROOM; player = { x: 2.2 * T, y: 7 * T, face: { x: 1, y: 0 }, step: 0, hurtT: 0 }; }
    drawHud(); drawRoom(); drawSplats(); drawCash();
    room.guards.forEach(drawCone);
    room.guards.forEach(drawGuard);
    drawPlayer(); drawPapers();
    room.guards.forEach(drawBubble);
    drawToast();
    if (state === 'idle') banner('Eläkelinna', 'Etsi eläkeaarre ja tuo se ulos. Zombeja vastaan auttaa maali.', '#f5b041', 'Paina Aloita');
    else if (state === 'pause') banner('Tauko', 'Zombit odottavat kärsivällisesti. Niillä on aikaa.', '#d6eaf8');
    else if (state === 'over' && result) banner(result.title, result.sub, result.color, best ? 'Ennätys ' + fmt(best) + ' €' : '');
  }

  function loop(now) {
    if (state !== 'run') return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    while (acc >= STEP && state === 'run') { update(STEP); acc -= STEP; }
    draw();
    if (state === 'run') requestAnimationFrame(loop);
  }

  function resize() {
    var avail = Math.max(240, Math.min(root.querySelector('.linna-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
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
    if (state !== 'run' && state !== 'pause') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); togglePause(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) keys.fire = true; return; }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); keys[k] = true;
  });
  document.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') keys.fire = false; var k = KEYMAP[e.key]; if (k) keys[k] = false; });
  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); keys[k] = true; });
    var off = function () { keys[k] = false; };
    b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over') && performance.now() - endT > 700) startBtn.click(); });
  startBtn.addEventListener('click', function () {
    if (state === 'run' || state === 'pause') togglePause(); else newGame();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // Test hook, only active with #linna-debug in the URL
  if (location.hash === '#linna-debug') {
    window.linnaDebug = {
      info: function () {
        return { state: state, room: roomKey, money: money, forms: forms, passes: passes, treasure: treasure, toast: toast && toast.title,
          player: player && { x: Math.round(player.x), y: Math.round(player.y) }, result: result && result.title,
          guards: room && room.guards.map(function (g) { return { type: g.type, x: Math.round(g.x), y: Math.round(g.y), mode: g.mode, bubble: g.bubble && g.bubble.text }; }),
          papers: papers ? papers.length : 0, invoices: invoices ? invoices.length : 0 };
      },
      start: newGame, keys: keys,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n && state === 'run'; i++) update(STEP); draw(); return this.info(); },
      room: function (k, x, y) { enterRoom(k, x, y); },
      place: function (x, y) { player.x = x; player.y = y; },
      face: function (fx, fy) { player.face = { x: fx, y: fy }; },
      guard: function (i, o) { var g = room.guards[i]; for (var k in o) g[k] = o[k]; },
      set: function (o) { if ('money' in o) money = o.money; if ('forms' in o) forms = o.forms; if ('passes' in o) passes = o.passes; if ('treasure' in o) treasure = o.treasure; if ('state' in o) state = o.state; if ('toast' in o) toast = o.toast; },
      tile: function (x, y) { return room.grid[y][x]; },
      draw: draw, canvas: canvas
    };
  }

  window.addEventListener('resize', resize);
  resize(); hud();
})();
