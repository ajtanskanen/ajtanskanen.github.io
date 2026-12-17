/* Eläkelinna 3D: a first-person raycaster version of Eläkelinna. The young worker walks the same
   nine-room castle with a paintball marker, looking for the pension treasure while boomer zombies
   shamble after the player's money. Paint hits make a zombie sit down until the paint dries. */
(function () {
  'use strict';

  var root = document.getElementById('elakelinna3d');
  if (!root) return;

  var W = 640, H = 400, VIEW_H = 344, COLS = 320, COL_W = W / COLS;
  var TEX = 64, STEP = 1 / 120, FOV = 0.66;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var BEST_KEY = 'linna3d-best';
  var START_MONEY = 1000, START_BALLS = 40, FIRE_GAP = 0.2;
  var PAINT = ['#ff4fa3', '#36d1dc', '#ffd23f', '#7bed4f', '#b96bff', '#ff8a3d'];

  var canvas = root.querySelector('canvas.linna3d-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.linna3d-start');
  var msgEl = root.querySelector('.linna3d-msg');
  var moneyEl = root.querySelector('.linna3d-money'), ballsEl = root.querySelector('.linna3d-balls');
  var passEl = root.querySelector('.linna3d-pass'), treasureEl = root.querySelector('.linna3d-treasure');
  var pillowEl = root.querySelector('.linna3d-pillows'), gunEl = root.querySelector('.linna3d-gun'), dealEl = root.querySelector('.linna3d-deal'), swapBtn = root.querySelector('.linna3d-swap');
  var roomEl = root.querySelector('.linna3d-room'), bestEl = root.querySelector('.linna3d-best');

  // ---------- castle: the same nine rooms as the 2D game ----------
  var RW = 20, RH = 14, WW = RW * 3, WH = RH * 3;
  var ROOMS = {
    '0,2': { name: 'Eteinen', tex: 0, map: ['..................', '..####......####..', '..#..........C.#..', '..#............#..', '..................', '..................', '..................', '......e...........', '..#............#..', '..#.$..........#..', '..####......####..', '..................'] },
    '1,2': { name: 'Kahvihuone', tex: 1, map: ['..................', '..e.......#.......', '..........#....$..', '..####....#.......', '..................', '..................', '..................', '.......####.......', '..$.......e.......', '......#......#....', '......#......#....', '..................'] },
    '2,2': { name: 'Arkisto', tex: 2, map: ['..................', '..#####....#####..', '..#...........C#..', '..#............#..', '..#....s.......#..', '..................', '..................', '..#............#..', '..#............#..', '..#.....$......#..', '..#####....#####..', '..................'] },
    '0,1': { name: 'Golfsimulaattori', tex: 3, map: ['..................', '...#..........#...', '...#...g......#...', '...#..........#...', '..................', '..................', '..................', '........##........', '........##.....C..', '...#..........#...', '...#..$.......#...', '..................'] },
    '1,1': { name: 'Suuri sali', tex: 4, map: ['..................', '..##....e.....##..', '..##..........##..', '......#....#......', '....s.#....#......', '..................', '..................', '......#....#.g....', '......#....#......', '..##..........##..', '..##....$.....##..', '..................'] },
    '2,1': { name: 'Kassaholvi', tex: 5, map: ['..................', '..####......####..', '..e...............', '..................', '..####......####..', '..................', '..................', '..####......####..', '..............C...', '...........e......', '..####......####..', '..................'] },
    '0,0': { name: 'Kirjasto', tex: 6, map: ['..................', '.C..#.......#.....', '....#.......#.....', '....#...e...#.....', '....####.####.....', '..................', '..................', '..................', '.....#......#.....', '.....#..$...#.....', '.....#......#.....', '..................'] },
    '1,0': { name: 'Neuvotteluhuone', tex: 7, map: ['..................', '..s...............', '......########....', '..................', '..$...............', '..................', '..................', '....#........#....', '....#...g....#....', '....#........#....', '....####..####....', '..................'] },
    '2,0': { name: 'Aarrekammio', tex: 8, map: ['..................', '..######..######..', '..#............#..', '..#.....T......#..', '..#............#..', '..#..g......s..#..', '..#............#..', '..#............#..', '..#............#..', '..#............#..', '..######..######..', '..................'] }
  };
  var START_ROOM = '0,2', KEY_ROOM = '0,0';
  var NO_LINK = { '1,0|2,0': true }, LOCKED = { '2,0|2,1': true };
  var FLOOR = 0, WALL = 1, LOCK = 2, EXIT = 3;
  var TEX_LOCK = 9, TEX_EXIT = 10;

  var GUARDS = {
    e: { name: 'Eläkeläiszombi', patrol: 1.2, chase: 2.4, stun: 6, take: 40, coat: '#8e6f4e', hair: '#d5d8dc' },
    g: { name: 'Golfaajazombi', patrol: 1.6, chase: 3.3, stun: 4, take: 60, coat: '#2e86c1', hair: '#1f618d' },
    s: { name: 'Sijoittajazombi', patrol: 1.0, chase: 1.8, stun: 6, take: 40, coat: '#5b2c6f', hair: '#d5d8dc' }
  };
  var SHOUTS = ['Eläääkettä…', 'Maaaksa maksuuut…', 'Indeeeksiii…', 'Huoltosuuuhde…', 'Nuoreeen rahaaa…', 'Minä maaaksoin omaaani…', 'TyEEEL…', 'Taitettuuu indeeeksi…', 'Mökkiiin…'];
  var DRYING = ['Hyi, märkää maalia…', 'Vaaleanpunaista? Minulle?', 'Pitää käydä saunassa…', 'Osuma. Odotan kuivumista…'];
  // Tela's "I ♥ eläke" pillows: room and interior tile
  var PILLOWS = [['1,2', 14, 5], ['0,1', 1, 5], ['1,1', 8, 6], ['2,1', 8, 2], ['1,0', 12, 4], ['2,2', 4, 9]];
  var NAP_TIME = 25;
  // Pillow shotgun: lies in the great hall; each shell sprays five pillows
  var SHOTGUN = ['1,1', 16, 5], SHOTGUN_SHELLS = 8, SHOTGUN_GAP = 0.75, SHOTGUN_SPREAD = 5;
  // Boss: the giant mutant zombie secretary general of a (made-up) pensioners' association guards the treasure chamber
  var BOSS_ROOM = '2,0', BOSS_AT = [9, 7], BOSS_HP = 40, BOSS_NAME = 'Pääsihteeri Martti';
  var BOSS_TITLE = 'eläkeläisjärjestön jättikokoinen mutanttizombipääsihteeri';
  var BOSS_CRY = 'Aktiiviväestön ahneudelle on tehtävä loppu!';
  var BOSS_SHOUTS = [BOSS_CRY, 'Järjestömme vaatii täyttä indeksiä!', 'Taitettu indeksi on rikos!', 'Rollaattori, eteenpäin!', 'Lausunto on jo lähetetty!', 'Huoltosuhde? Minä huollan sinut!', BOSS_CRY];
  // Secret pension agreement, hidden in the archive's far corner
  var DEAL = ['2,2', 17, 11], DEAL_BONUS = 300;
  // Tela's media wall: the outer south wall of the entrance hall, tiles x 4..15 on row 41
  var MEDIA_Y = 41, MEDIA_X0 = 4, MEDIA_X1 = 15, TEX_MEDIA = 11;
  var CASH = [['Kesätyöpalkka', 120], ['Osinko', 80], ['Veronpalautus', 150], ['Opintotuki', 90], ['Pullonpalautus', 40]];
  var LOOT = [
    { balls: 25, text: 'Arkussa oli 25 maalikuulaa.' },
    { money: 150, text: 'Arkussa oli säästöpossu: +150 €.' },
    { balls: 15, money: 60, text: 'Arkussa oli 15 maalikuulaa ja 60 €.' }
  ];

  // ---------- state ----------
  var state = 'idle', world, roomTex, sprites, zombies, balls = [], invoices = [], faceTex = {}, keys = {};
  var player, money, ammo, pillows = 0, boss = null, bossIntro = 0, deal = false, weapon = 'paint', shotgun = false, shells = 0, passes, treasure, toast, elapsed, last, acc, clock = 0, best = 0, result, visited, fireT = 0, recoil = 0, hurtT = 0, flash = null;
  var zbuf = new Float32Array(COLS);
  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }

  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fmt(n) { return Math.round(n).toLocaleString('fi-FI'); }
  function linkKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }

  // ---------- textures (generated, 64x64) ----------
  var seed = 7;
  function srand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function mk() { var c = document.createElement('canvas'); c.width = c.height = TEX; return c; }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + Math.min(255, Math.round(r * f)) + ',' + Math.min(255, Math.round(g * f)) + ',' + Math.min(255, Math.round(b * f)) + ')';
  }
  function bricks(c, base, mortar, bw, bh) {
    var x = c.getContext('2d'); x.fillStyle = mortar; x.fillRect(0, 0, TEX, TEX);
    for (var row = 0; row * bh < TEX; row++) for (var col = -1; col * bw < TEX; col++) {
      var off = row % 2 ? bw / 2 : 0;
      x.fillStyle = shade(base, 0.85 + srand() * 0.3);
      x.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2);
    }
    return c;
  }
  function makeTextures() {
    var t = [];
    t[0] = bricks(mk(), '#8d4e2b', '#3b2416', 16, 8); // Eteinen: brick
    var c = mk(), x = c.getContext('2d'); // Kahvihuone: tiles
    for (var i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#e8eef2' : '#cfe0ea'; x.fillRect(i * 8, j * 8, 8, 8); }
    x.fillStyle = '#5d8aa8'; x.fillRect(0, 40, TEX, 4); t[1] = c;
    c = mk(); x = c.getContext('2d'); x.fillStyle = '#7f8c8d'; x.fillRect(0, 0, TEX, TEX); // Arkisto: filing drawers
    for (j = 0; j < 4; j++) { x.fillStyle = '#95a5a6'; x.fillRect(4, j * 16 + 2, 56, 12); x.fillStyle = '#566573'; x.fillRect(26, j * 16 + 6, 12, 3); x.fillStyle = '#fdfefe'; x.fillRect(8, j * 16 + 5, 10, 5); }
    t[2] = c;
    c = mk(); x = c.getContext('2d'); x.fillStyle = '#1e8449'; x.fillRect(0, 0, TEX, TEX); // Golf: turf wall with flag
    for (i = 0; i < 260; i++) { x.fillStyle = srand() > 0.5 ? '#239b56' : '#196f3d'; x.fillRect(Math.floor(srand() * 64), Math.floor(srand() * 64), 1, 3); }
    x.fillStyle = '#fdfefe'; x.fillRect(30, 18, 2, 30); x.fillStyle = '#e74c3c'; x.fillRect(32, 18, 12, 8); t[3] = c;
    t[4] = bricks(mk(), '#7b7d7d', '#424949', 32, 16); // Suuri sali: stone
    c = mk(); x = c.getContext('2d'); x.fillStyle = '#85929e'; x.fillRect(0, 0, TEX, TEX); // Kassaholvi: steel
    x.fillStyle = '#5d6d7e'; x.fillRect(0, 31, TEX, 2); x.fillRect(31, 0, 2, TEX);
    x.fillStyle = '#d5dbdb'; [[4, 4], [59, 4], [4, 59], [59, 59], [27, 4], [36, 59]].forEach(function (p) { x.fillRect(p[0], p[1], 2, 2); }); t[5] = c;
    c = mk(); x = c.getContext('2d'); x.fillStyle = '#5d4037'; x.fillRect(0, 0, TEX, TEX); // Kirjasto: bookshelves
    for (j = 0; j < 4; j++) {
      x.fillStyle = '#3e2723'; x.fillRect(0, j * 16 + 14, TEX, 2);
      for (var bx = 2; bx < 62;) { var w = 3 + Math.floor(srand() * 4), hgt = 9 + Math.floor(srand() * 4); x.fillStyle = rnd(['#922b21', '#1f618d', '#196f3d', '#b9770e', '#6c3483', '#f0e6d2']); x.fillRect(bx, j * 16 + 14 - hgt, w, hgt); bx += w + 1; }
    }
    t[6] = c;
    c = mk(); x = c.getContext('2d'); // Neuvotteluhuone: wood panel
    for (i = 0; i < 8; i++) { x.fillStyle = shade('#a0522d', 0.85 + srand() * 0.25); x.fillRect(i * 8, 0, 8, TEX); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(i * 8, 0, 1, TEX); }
    x.fillStyle = '#6e2c00'; x.fillRect(0, 36, TEX, 3); t[7] = c;
    t[8] = bricks(mk(), '#b7950b', '#6e5a06', 16, 8); // Aarrekammio: gold brick
    c = mk(); x = c.getContext('2d'); x.fillStyle = '#4d3b09'; x.fillRect(0, 0, TEX, TEX); // lock: bars
    x.fillStyle = '#d4ac0d'; for (i = 3; i < TEX; i += 9) x.fillRect(i, 0, 4, TEX);
    x.fillRect(0, 10, TEX, 4); x.fillRect(0, 50, TEX, 4);
    x.fillStyle = '#7d6608'; x.fillRect(24, 26, 16, 14); x.fillStyle = '#f9e79f'; x.fillRect(30, 30, 4, 6); t[TEX_LOCK] = c;
    c = mk(); x = c.getContext('2d'); x.fillStyle = '#6e2c00'; x.fillRect(0, 0, TEX, TEX); // exit door
    x.fillStyle = '#873600'; x.fillRect(6, 6, 52, 58); x.fillStyle = '#1e8449'; x.fillRect(12, 10, 40, 12);
    x.fillStyle = '#fff'; x.font = '700 10px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ULOS', 32, 16.5);
    x.fillStyle = '#f4d03f'; x.fillRect(48, 36, 4, 4); t[TEX_EXIT] = c;
    // Tela's media wall: one wide LED screen, sliced into a texture per wall tile
    var n = MEDIA_X1 - MEDIA_X0 + 1, big = document.createElement('canvas'); big.width = TEX * n; big.height = TEX;
    x = big.getContext('2d');
    x.fillStyle = '#1b1f24'; x.fillRect(0, 0, big.width, TEX); // frame
    var g = x.createLinearGradient(0, 4, 0, 58); g.addColorStop(0, '#0b1f3a'); g.addColorStop(1, '#14365f');
    x.fillStyle = g; x.fillRect(4, 4, big.width - 8, 54);
    x.fillStyle = 'rgba(255,255,255,0.05)'; for (i = 4; i < 58; i += 2) x.fillRect(4, i, big.width - 8, 1); // LED rows
    x.fillStyle = '#2c3e50'; x.fillRect(0, 58, big.width, 6);
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '900 44px ' + FONT;
    var parts = [['I ', '#ffffff'], ['♥', '#ff3b4e'], [' eläke', '#ffffff']], tw = 0;
    parts.forEach(function (p) { tw += x.measureText(p[0]).width; });
    var px = (big.width - tw) / 2;
    x.shadowColor = 'rgba(120,190,255,0.9)'; x.shadowBlur = 10;
    parts.forEach(function (p) { x.fillStyle = p[1]; x.shadowColor = p[1] === '#ff3b4e' ? 'rgba(255,60,80,0.9)' : 'rgba(120,190,255,0.9)'; x.fillText(p[0], px, 31); px += x.measureText(p[0]).width; });
    x.shadowBlur = 0; x.font = '700 8px ' + FONT; x.fillStyle = '#85c1e9';
    x.fillText('TELA · TYÖELÄKEVAKUUTTAJAT', 14, 51); x.textAlign = 'right'; x.fillText('MEDIASEINÄ', big.width - 14, 51);
    for (i = 0; i < n; i++) { c = mk(); c.getContext('2d').drawImage(big, i * TEX, 0, TEX, TEX, 0, 0, TEX, TEX); t[TEX_MEDIA + i] = c; }
    return t;
  }

  // ---------- sprites (generated) ----------
  var SPR = {};
  function makeSprites() {
    ['e', 'g', 's'].forEach(function (k) { SPR[k] = [zombieSprite(k, 0), zombieSprite(k, 1)]; SPR[k + 'sit'] = zombieSprite(k, 2); });
    var c = mk(), x = c.getContext('2d'); // chest
    x.fillStyle = '#7e5109'; x.fillRect(14, 38, 36, 24); x.fillStyle = '#935116'; x.fillRect(12, 32, 40, 10);
    x.fillStyle = '#d4ac0d'; x.fillRect(12, 41, 40, 3); x.fillRect(29, 38, 6, 9); SPR.chest = c;
    c = mk(); x = c.getContext('2d');
    x.fillStyle = '#7e5109'; x.fillRect(14, 44, 36, 18); x.fillStyle = '#1b1b1b'; x.fillRect(16, 44, 32, 5); x.fillStyle = '#935116'; x.fillRect(12, 30, 40, 6); SPR.open = c;
    c = mk(); x = c.getContext('2d'); // treasure
    x.fillStyle = '#b7950b'; x.fillRect(10, 34, 44, 28); x.fillStyle = '#d4ac0d'; x.fillRect(8, 26, 48, 12);
    x.fillStyle = '#f9e79f'; x.fillRect(8, 36, 48, 3); x.fillRect(28, 32, 8, 10);
    x.fillStyle = '#fff'; x.font = '800 7px ' + FONT; x.textAlign = 'center'; x.fillText('ELÄKEAARRE', 32, 22); SPR.treasure = c;
    c = mk(); x = c.getContext('2d'); // cash
    x.fillStyle = '#58d68d'; x.fillRect(18, 48, 28, 14); x.fillStyle = '#1e8449'; x.font = '800 10px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('€', 32, 55.5); SPR.cash = c;
    c = mk(); x = c.getContext('2d'); // invoice
    x.fillStyle = '#f5b7b1'; x.fillRect(22, 22, 20, 24); x.fillStyle = '#922b21'; x.font = '800 12px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('€', 32, 34); SPR.invoice = c;
    c = mk(); x = c.getContext('2d'); // Tela's "I ♥ eläke" pillow
    x.fillStyle = '#fdfefe'; x.beginPath(); x.moveTo(8, 36); x.quadraticCurveTo(32, 30, 56, 36); x.quadraticCurveTo(60, 49, 56, 62); x.quadraticCurveTo(32, 58, 8, 62); x.quadraticCurveTo(4, 49, 8, 36); x.fill();
    x.strokeStyle = '#d5d8dc'; x.lineWidth = 1; x.stroke();
    x.fillStyle = '#1c2833'; x.font = '800 9px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('I', 17, 47.5); x.fillText('eläke', 40, 47.5);
    x.fillStyle = '#e74c3c'; x.font = '800 11px ' + FONT; x.fillText('♥', 26, 47.5); SPR.pillow = c;
    c = mk(); x = c.getContext('2d'); // pillow shotgun lying on the floor
    x.fillStyle = '#6e2c00'; x.beginPath(); x.moveTo(6, 52); x.lineTo(22, 46); x.lineTo(24, 56); x.lineTo(8, 60); x.closePath(); x.fill(); // stock
    x.fillStyle = '#5d6d7e'; x.fillRect(22, 46, 36, 4); x.fillRect(22, 51, 36, 4); // double barrel
    x.fillStyle = '#f1948a'; x.fillRect(24, 56, 14, 4);
    x.fillStyle = '#fdfefe'; x.beginPath(); x.ellipse(58, 50, 6, 8, 0, 0, Math.PI * 2); x.fill(); // pillow in the muzzle
    x.fillStyle = '#e74c3c'; x.font = '800 8px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♥', 58, 50.5);
    x.fillStyle = '#f4d03f'; x.font = '800 9px ' + FONT; x.fillText('✦', 32, 38); SPR.shotgun = c;
    c = mk(); x = c.getContext('2d'); // secret pension agreement
    x.fillStyle = 'rgba(244,208,63,0.25)'; x.beginPath(); x.arc(32, 46, 16, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fdfefe'; x.fillRect(22, 32, 20, 28); x.fillStyle = '#aab7b8'; for (var ln = 0; ln < 5; ln++) x.fillRect(25, 36 + ln * 4, 14, 1);
    x.save(); x.translate(32, 50); x.rotate(-0.35); x.strokeStyle = '#c0392b'; x.lineWidth = 1.2; x.strokeRect(-13, -4, 26, 8);
    x.fillStyle = '#c0392b'; x.font = '800 6px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SALAINEN', 0, 0.5); x.restore(); SPR.deal = c;
    SPR.boss = [bossSprite(0), bossSprite(1)]; SPR.bossSleep = bossSprite(2);
  }

  // The boss, 128 px: a giant green secretary general with a rollator, a name badge and a protest sign
  function bossSprite(pose) {
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d');
    var sleep = pose === 2, sw = pose === 1 ? 3 : -3, top = sleep ? 46 : 26;
    // protest sign
    x.save(); if (sleep) { x.translate(10, 96); x.rotate(-0.25); x.translate(-10, -96); }
    var sy = sleep ? 72 : 2;
    x.fillStyle = '#7e5109'; x.fillRect(46, sy + 38, 4, sleep ? 20 : 40);
    x.fillStyle = '#fdfefe'; x.fillRect(2, sy, 94, 40); x.strokeStyle = '#922b21'; x.lineWidth = 2; x.strokeRect(3, sy + 1, 92, 38);
    x.fillStyle = '#c0392b'; x.font = '900 11px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('AKTIIVIVÄESTÖN', 49, sy + 9, 88); x.fillText('AHNEUDELLE ON', 49, sy + 20, 88); x.fillText('TEHTÄVÄ LOPPU!', 49, sy + 31, 88);
    x.restore();
    if (!sleep) { // rollator in front
      x.strokeStyle = '#a6acaf'; x.lineWidth = 3; x.beginPath(); x.moveTo(62, 92); x.lineTo(58, 124); x.moveTo(120, 92); x.lineTo(124, 124); x.moveTo(60, 100); x.lineTo(122, 100); x.stroke();
      x.fillStyle = '#1c2833'; [[58, 124], [124, 124]].forEach(function (w) { x.beginPath(); x.arc(w[0], w[1], 4, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = '#e74c3c'; x.fillRect(70, 101, 42, 12); // basket full of statements
      x.fillStyle = '#fdfefe'; x.fillRect(74, 97, 10, 6); x.fillRect(88, 96, 10, 7);
    }
    // legs
    x.fillStyle = '#5d6d7e';
    if (!sleep) { x.fillRect(70 + sw, 100, 14, 26); x.fillRect(96 - sw, 100, 14, 26); }
    else { x.fillRect(48, 112, 72, 12); }
    // body: a huge mustard cardigan
    x.fillStyle = '#b9770e'; x.beginPath(); x.ellipse(90, top + 46, 34, sleep ? 30 : 36, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#9a6409'; x.fillRect(88, top + 16, 4, 60);
    x.fillStyle = '#f9e79f'; for (var b = 0; b < 5; b++) { x.beginPath(); x.arc(94, top + 24 + b * 10, 2, 0, Math.PI * 2); x.fill(); }
    // arms: the left one holds the sign, the right one grabs the rollator
    x.fillStyle = '#b9770e';
    if (!sleep) { x.fillRect(52, top + 30 + sw, 14, 22); x.fillRect(112, top + 36 - sw, 12, 30); x.fillStyle = '#7dcea0'; x.beginPath(); x.arc(52, top + 34 + sw, 8, 0, Math.PI * 2); x.arc(118, top + 66 - sw, 7, 0, Math.PI * 2); x.fill(); }
    else { x.fillStyle = '#fdfefe'; x.beginPath(); x.ellipse(90, top + 44, 26, 18, 0, 0, Math.PI * 2); x.fill(); // giant pillow hug
      x.fillStyle = '#1c2833'; x.font = '900 11px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('I     eläke', 90, top + 45); x.fillStyle = '#e74c3c'; x.fillText('♥', 78, top + 45); }
    // name badge
    var ny = sleep ? top + 14 : top + 22;
    x.fillStyle = '#fdfefe'; x.fillRect(98, ny, 22, 9); x.fillStyle = '#1f618d'; x.fillRect(98, ny, 22, 3);
    x.fillStyle = '#1c2833'; x.font = '800 5px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PÄÄSIHT.', 109, ny + 6, 21);
    // head: mutant, three eyes, white hair tufts
    var hy = top - 26;
    x.fillStyle = '#82c46c'; x.beginPath(); x.ellipse(90, hy + 18, 22, 20, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#6aa84f'; x.beginPath(); x.arc(76, hy + 4, 5, 0, Math.PI * 2); x.arc(104, hy + 8, 4, 0, Math.PI * 2); x.fill(); // bumps
    x.fillStyle = '#ecf0f1'; x.fillRect(66, hy + 10, 6, 12); x.fillRect(108, hy + 10, 6, 12); x.fillRect(84, hy - 3, 12, 4);
    if (!sleep) {
      [[80, hy + 14], [100, hy + 14], [90, hy + 5]].forEach(function (e, i) { x.fillStyle = '#fdfefe'; x.beginPath(); x.arc(e[0], e[1], i === 2 ? 4 : 5, 0, Math.PI * 2); x.fill(); x.fillStyle = '#c0392b'; x.beginPath(); x.arc(e[0], e[1] + 1, 2, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = '#4a235a'; x.fillRect(80, hy + 26, 20, 6); x.fillStyle = '#fdfefe'; x.fillRect(83, hy + 26, 3, 3); x.fillRect(94, hy + 26, 3, 3);
    } else {
      x.fillStyle = '#1c2833'; x.fillRect(75, hy + 14, 10, 2); x.fillRect(95, hy + 14, 10, 2); x.fillRect(86, hy + 5, 8, 2); x.fillRect(84, hy + 27, 12, 2);
    }
    return c;
  }

  // Front view of a zombie; pose 0/1 = shambling frames, 2 = sitting
  function zombieSprite(type, pose) {
    var d = GUARDS[type], c = mk(), x = c.getContext('2d');
    var sit = pose === 2, top = sit ? 22 : 6, sw = pose === 1 ? 2 : -2;
    // legs
    if (!sit) { x.fillStyle = '#34495e'; x.fillRect(23 + sw, 46, 7, 18); x.fillRect(34 - sw, 46, 7, 18); x.fillStyle = '#1c2833'; x.fillRect(22 + sw, 61, 9, 3); x.fillRect(33 - sw, 61, 9, 3); }
    else { x.fillStyle = '#34495e'; x.fillRect(16, 54, 32, 8); x.fillStyle = '#1c2833'; x.fillRect(12, 58, 8, 5); x.fillRect(44, 58, 8, 5); }
    // body
    x.fillStyle = d.coat; x.fillRect(20, top + 18, 24, sit ? 22 : 24);
    if (type === 's') { x.fillStyle = '#fdfefe'; x.fillRect(29, top + 18, 6, 10); x.fillStyle = '#c0392b'; x.fillRect(31, top + 19, 2, 10); }
    if (type === 'e') { x.fillStyle = '#d7c4a3'; for (var b = 0; b < 4; b++) x.fillRect(31, top + 21 + b * 5, 2, 2); }
    // arms: reaching towards the viewer, or resting when sitting
    x.fillStyle = d.coat;
    if (!sit) { x.fillRect(12, top + 20 - sw, 9, 6); x.fillRect(43, top + 20 + sw, 9, 6); x.fillStyle = '#9cc98a'; x.fillRect(9, top + 19 - sw, 6, 8); x.fillRect(49, top + 19 + sw, 6, 8); }
    else { x.fillRect(15, top + 22, 6, 14); x.fillRect(43, top + 22, 6, 14); x.fillStyle = '#9cc98a'; x.fillRect(15, top + 35, 6, 4); x.fillRect(43, top + 35, 6, 4); }
    // head
    x.fillStyle = '#a9cf94'; x.fillRect(23, top + 1, 18, 18);
    x.fillStyle = d.hair; x.fillRect(22, top - 1, 20, 5); x.fillRect(21, top + 2, 3, 8); x.fillRect(40, top + 2, 3, 8);
    if (type === 'g') { x.fillStyle = '#1f618d'; x.fillRect(21, top - 2, 22, 6); x.fillRect(28, top + 3, 16, 2); }
    // glasses and eyes
    x.fillStyle = '#fdfefe'; x.fillRect(25, top + 7, 6, 5); x.fillRect(33, top + 7, 6, 5);
    x.fillStyle = '#1c2833'; x.fillRect(27, top + 8, 2, 3); x.fillRect(35, top + 8, 2, 3); x.fillRect(31, top + 9, 2, 1);
    x.strokeStyle = '#1c2833'; x.lineWidth = 1; x.strokeRect(24.5, top + 6.5, 7, 6); x.strokeRect(32.5, top + 6.5, 7, 6);
    // mouth
    x.fillStyle = '#4a235a'; x.fillRect(28, top + 14, 8, sit ? 2 : 3);
    return c;
  }

  // ---------- world ----------
  function buildWorld() {
    world = []; roomTex = [];
    for (var y = 0; y < WH; y++) { world.push(new Uint8Array(WW).fill(WALL)); roomTex.push(new Uint8Array(WW)); }
    sprites = []; zombies = [];
    Object.keys(ROOMS).forEach(function (key) {
      var def = ROOMS[key], p = key.split(','), rx = +p[0], ry = +p[1], ox = rx * RW, oy = ry * RH;
      for (var yy = 0; yy < RH; yy++) for (var xx = 0; xx < RW; xx++) roomTex[oy + yy][ox + xx] = def.tex;
      for (yy = 0; yy < 12; yy++) for (xx = 0; xx < 18; xx++) {
        var ch = def.map[yy][xx], tx = ox + xx + 1, ty = oy + yy + 1, cx = tx + 0.5, cy = ty + 0.5;
        world[ty][tx] = ch === '#' ? WALL : FLOOR;
        if (ch === 'C') sprites.push({ kind: 'chest', x: cx, y: cy, solid: true, room: key });
        else if (ch === 'T') sprites.push({ kind: 'treasure', x: cx, y: cy, solid: true });
        else if (ch === '$') { var c = rnd(CASH); sprites.push({ kind: 'cash', x: cx, y: cy, label: c[0], value: c[1] }); }
        else if (GUARDS[ch]) zombies.push(makeZombie(ch, cx, cy));
      }
      function door(nx, ny, cells) {
        var nk = nx + ',' + ny;
        if (!ROOMS[nk] || NO_LINK[linkKey(key, nk)]) return;
        var t = LOCKED[linkKey(key, nk)] ? LOCK : FLOOR;
        cells.forEach(function (c) { world[oy + c[1]][ox + c[0]] = t; });
      }
      door(rx, ry - 1, [[9, 0], [10, 0]]);
      door(rx, ry + 1, [[9, RH - 1], [10, RH - 1]]);
      door(rx - 1, ry, [[0, 6], [0, 7]]);
      door(rx + 1, ry, [[RW - 1, 6], [RW - 1, 7]]);
      if (key === START_ROOM) { world[oy + 6][ox] = EXIT; world[oy + 7][ox] = EXIT; }
    });
    PILLOWS.forEach(function (pp) {
      var q = pp[0].split(','), tx = +q[0] * RW + pp[1] + 1, ty = +q[1] * RH + pp[2] + 1;
      if (world[ty][tx] === FLOOR) sprites.push({ kind: 'pillow', x: tx + 0.5, y: ty + 0.5 });
    });
    var sq = SHOTGUN[0].split(','), sgx = +sq[0] * RW + SHOTGUN[1] + 1, sgy = +sq[1] * RH + SHOTGUN[2] + 1;
    sprites.push({ kind: 'shotgun', x: sgx + 0.5, y: sgy + 0.5 });
    var dq = DEAL[0].split(','), dlx = +dq[0] * RW + DEAL[1] + 1, dly = +dq[1] * RH + DEAL[2] + 1;
    sprites.push({ kind: 'deal', x: dlx + 0.5, y: dly + 0.5 });
    var bq = BOSS_ROOM.split(','), bx0 = +bq[0] * RW + BOSS_AT[0] + 1.5, by0 = +bq[1] * RH + BOSS_AT[1] + 1.5;
    boss = { x: bx0, y: by0, hx: bx0, hy: by0, hp: BOSS_HP, active: false, asleep: false, mode: 'boss', step: 0, fireT: 2, hitT: 0, stunT: 0, shoutT: 4, bubble: null, splats: [], img: null, imgKey: '' };
  }

  function makeZombie(type, x, y) {
    return { type: type, def: GUARDS[type], x: x, y: y, ang: rnd([0, Math.PI / 2, Math.PI, -Math.PI / 2]), mode: 'patrol',
      turnT: 1 + Math.random() * 2, lostT: 0, stunT: 0, hitT: 0, fireT: 1.2, bubble: null, frisked: false, step: Math.random() * 6, sprite: null, paint: 0 };
  }

  function cell(x, y) {
    var tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= WW || ty >= WH) return WALL;
    return world[ty][tx];
  }
  function solidCell(x, y) { return cell(x, y) !== FLOOR; }
  function blockedAt(x, y, r, self) {
    if (solidCell(x - r, y - r) || solidCell(x + r, y - r) || solidCell(x - r, y + r) || solidCell(x + r, y + r)) return true;
    for (var i = 0; i < sprites.length; i++) {
      var s = sprites[i];
      if (s.solid && Math.abs(s.x - x) < 0.3 + r && Math.abs(s.y - y) < 0.3 + r) return true;
    }
    return false;
  }
  function moveBy(o, dx, dy, r) {
    var moved = false;
    if (dx && !blockedAt(o.x + dx, o.y, r, o)) { o.x += dx; moved = true; }
    if (dy && !blockedAt(o.x, o.y + dy, r, o)) { o.y += dy; moved = true; }
    return moved;
  }
  function lineOfSight(ax, ay, bx, by) {
    var d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d * 4);
    for (var i = 1; i < n; i++) if (solidCell(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false;
    return true;
  }
  function roomOf(x, y) { return Math.min(2, Math.max(0, Math.floor(x / RW))) + ',' + Math.min(2, Math.max(0, Math.floor(y / RH))); }

  // ---------- game flow ----------
  var textures;
  function newGame() {
    buildWorld();
    faceTex = {}; balls = []; invoices = [];
    player = { x: 2.5, y: RH * 2 + 7, a: 0, bob: 0 };
    money = START_MONEY; ammo = START_BALLS; pillows = 0; weapon = 'paint'; shotgun = false; shells = 0; deal = false; bossIntro = 0; passes = 0; treasure = false; elapsed = 0; result = null; visited = {};
    toast = null; fireT = 0; recoil = 0; hurtT = 0; flash = null;
    state = 'run'; startBtn.textContent = 'Tauko';
    say('Etsi eläkeaarre linnan perältä ja tuo se ulos eteisen ovesta. Zombit haluavat rahasi nykyeläkkeisiin.');
    showToast('Eteinen', 'Aarre on linnan oikeassa yläkulmassa. Kulkulupa on kirjastossa.', '#f5b041');
    hud();
    last = performance.now(); acc = 0;
    requestAnimationFrame(loop);
  }

  function say(t) { if (msgEl) msgEl.textContent = t; }
  function showToast(title, sub, color) { toast = { title: title, sub: sub || '', color: color || '#f4d03f', t: 2.8 }; }
  function hud() {
    if (moneyEl) moneyEl.textContent = fmt(money == null ? START_MONEY : money) + ' €';
    if (ballsEl) ballsEl.textContent = String(ammo == null ? START_BALLS : ammo);
    if (passEl) passEl.textContent = String(passes || 0);
    if (pillowEl) pillowEl.textContent = String(pillows || 0);
    if (dealEl) dealEl.textContent = deal ? 'Löytyi!' : 'Ei vielä';
    if (gunEl) gunEl.textContent = shotgun ? shells + ' panosta' + (weapon === 'shotgun' ? ' (käytössä)' : '') : 'Ei vielä';
    if (treasureEl) treasureEl.textContent = treasure ? 'Mukana!' : 'Ei vielä';
    if (roomEl) roomEl.textContent = player ? ROOMS[roomOf(player.x, player.y)].name : 'Eteinen';
    if (bestEl) bestEl.textContent = best ? fmt(best) + ' €' : '–';
  }

  function update(dt) {
    clock += dt;
    if (toast) { toast.t -= dt; if (toast.t <= 0) toast = null; }
    if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
    if (state !== 'run') return;
    elapsed += dt;
    if (recoil > 0) recoil = Math.max(0, recoil - dt * 60);
    if (hurtT > 0) hurtT -= dt;

    // turning and moving
    var turn = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    player.a += turn * 2.6 * dt + mouseTurn; mouseTurn = 0;
    var fwd = (keys.up ? 1 : 0) - (keys.down ? 1 : 0), str = (keys.strafeR ? 1 : 0) - (keys.strafeL ? 1 : 0);
    if (fwd || str) {
      var ca = Math.cos(player.a), sa = Math.sin(player.a), sp = 3.2 * dt;
      var mx = (ca * fwd - sa * str), my = (sa * fwd + ca * str), l = Math.hypot(mx, my);
      if (moveBy(player, mx / l * sp, my / l * sp, 0.22)) player.bob += dt * 10;
    }
    fireT -= dt;
    if (keys.fire && fireT <= 0) {
      if (weapon === 'shotgun') { fireT = SHOTGUN_GAP; shootPillows(); } else { fireT = FIRE_GAP; shoot(); }
    }

    var rk = roomOf(player.x, player.y);
    if (!visited[rk]) { visited[rk] = true; if (elapsed > 0.5) showToast(ROOMS[rk].name, treasure ? 'Aarre mukana. Kohti eteistä!' : '', '#d6eaf8'); }

    interact();
    if (state !== 'run') return;
    zombies.forEach(function (z) { updateZombie(z, dt); });
    updateBoss(dt);
    updateBalls(dt);
    if (money <= 0) { money = 0; finish(false); }
    hud();
  }

  function interact() {
    // things in front of or next to the player
    for (var i = sprites.length - 1; i >= 0; i--) {
      var s = sprites[i], d = Math.hypot(s.x - player.x, s.y - player.y);
      if (s.kind === 'pillow' && d < 0.55) { pillows++; sprites.splice(i, 1); showToast('I ♥ eläke -tyyny', 'Telan tyyny rauhoittaa zombin. Kävele zombia kohti, niin se saa tyynyn.', '#f1948a'); continue; }
      if (s.kind === 'deal' && d < 0.6) {
        deal = true; sprites.splice(i, 1);
        showToast('Salainen eläkesopimus!', '§ 1: Eläkkeet maksetaan. § 2: Kukaan ei kysy, kuka maksaa. Tuo se ulos: +' + DEAL_BONUS + ' €.', '#f4d03f');
        continue;
      }
      if (s.kind === 'shotgun' && d < 0.6) {
        shotgun = true; shells += SHOTGUN_SHELLS; weapon = 'shotgun'; sprites.splice(i, 1);
        showToast('Tyynyhaulikko!', SHOTGUN_SHELLS + ' panosta, joka laukauksessa viisi I ♥ eläke -tyynyä. Vaihda asetta X:llä.', '#f1948a');
        continue;
      }
      if (s.kind === 'cash' && d < 0.5) { money += s.value; showToast(s.label, '+' + s.value + ' € säästöihin', '#82e0aa'); sprites.splice(i, 1); }
      else if (s.kind === 'chest' && d < 1.0) {
        s.kind = 'open';
        if (s.room === KEY_ROOM) { passes++; ammo += 10; showToast('Kulkulupa!', 'Arkussa oli kulkulupa aarrekammioon ja 10 maalikuulaa.', '#85c1e9'); }
        else { var l = rnd(LOOT); if (l.balls) ammo += l.balls; if (l.money) money += l.money; showToast('Arkku auki', l.text, '#f5b041'); }
      } else if (s.kind === 'treasure' && d < 1.0 && boss && !boss.asleep) {
        if (!toast || toast.title !== BOSS_NAME + ' vartioi') showToast(BOSS_NAME + ' vartioi', 'Aarretta ei saa, ennen kuin pääsihteeri nukkuu. Maalia, tyynyjä, haulikkoa!', '#f1948a');
      } else if (s.kind === 'treasure' && d < 1.0) {
        s.kind = 'open'; treasure = true;
        showToast('Eläkeaarre löytyi!', 'Eläkeote: maksetaan vuodesta 2072 alkaen. Nyt ulos!', '#f4d03f');
        say('Eläkeaarre on mukana. Vie se ulos eteisen ovesta, vasemmasta alakulmasta.');
      }
    }
    // doors next to the player
    var near = [[0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]];
    for (i = 0; i < near.length; i++) {
      var t = cell(player.x + near[i][0], player.y + near[i][1]);
      if (t === LOCK) {
        if (passes > 0) {
          passes--;
          for (var y = 0; y < WH; y++) for (var x = 0; x < WW; x++) if (world[y][x] === LOCK) world[y][x] = FLOOR;
          showToast('Kulkulupa kelpasi', 'Aarrekammion ovi aukesi.', '#85c1e9');
        } else if (!toast || toast.title !== 'Ovi on lukossa') showToast('Ovi on lukossa', 'Tarvitset kulkuluvan. Kirjastossa voi olla jotain.', '#f5b7b1');
      } else if (t === EXIT) {
        if (treasure) { finish(true); return; }
        if (!toast || toast.title !== 'Ei vielä ulos') showToast('Ei vielä ulos', 'Eläkeaarre on linnan perällä, oikeassa yläkulmassa.', '#f5b7b1');
      }
    }
  }

  function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); }

  function updateZombie(z, dt) {
    var dx = player.x - z.x, dy = player.y - z.y, dist = Math.hypot(dx, dy);
    if (dist > 22) return; // far away zombies rest
    z.step += dt * 6;
    if (z.bubble) { z.bubble.t -= dt; if (z.bubble.t <= 0) z.bubble = null; }
    if (z.mode === 'nap') {
      z.stunT -= dt;
      if (!z.bubble || z.bubble.t < 0.2) z.bubble = { text: rnd(['Zzz… I ♥ eläke…', 'Zzz… indeksi… zzz…', 'Niin pehmeä… zzz…', 'Zzz… mökki… zzz…']), t: 3 };
      if (z.stunT <= 0) { z.mode = 'patrol'; z.sprite = null; z.paint = 0; z.bubble = { text: 'Hyvät päiväunet. Missä se nuori?', t: 2 }; }
      return;
    }
    if (z.mode === 'stun') {
      z.stunT -= dt;
      if (z.stunT <= 0) { z.mode = 'patrol'; z.paint = 0; z.sprite = null; z.bubble = { text: 'Kuivui… Eläääke…', t: 1.6 }; }
      else if (!z.frisked && dist < 0.7) {
        z.frisked = true;
        if (Math.random() < 0.5) { ammo += 8; showToast('Löysit maalikuulia', z.def.name + ' oli kerännyt niitä lattialta: +8.', '#d6eaf8'); }
        else { money += 60; showToast('Löysit taskusta', 'Kaksi kymppiä ja kuitin: +60 €.', '#82e0aa'); }
      }
      return;
    }
    var toP = Math.atan2(dy, dx);
    var sees = dist < 9 && (angDiff(toP, z.ang) < 0.9 || dist < 1.8) && lineOfSight(z.x, z.y, player.x, player.y);
    if (sees) { if (z.mode !== 'alert') z.bubble = { text: rnd(SHOUTS), t: 2.2 }; z.mode = 'alert'; z.lostT = 0; }
    else if (z.mode === 'alert') { z.lostT += dt; if (z.lostT > 3) { z.mode = 'patrol'; z.bubble = { text: 'Mihin se meni…', t: 1.5 }; } }

    if (z.mode === 'alert') {
      z.ang = toP;
      var sp = z.def.chase * dt;
      if (z.type === 's' && dist < 4.5) sp = 0;
      if (sp && dist > 0.55) {
        if (!moveBy(z, Math.cos(toP) * sp, Math.sin(toP) * sp, 0.25)) moveBy(z, Math.sign(dx) * sp, 0, 0.25) || moveBy(z, 0, Math.sign(dy) * sp, 0.25);
      }
      if (z.type === 's') {
        z.fireT -= dt;
        if (z.fireT <= 0 && sees) { z.fireT = 1.8; invoices.push({ x: z.x, y: z.y, vx: Math.cos(toP) * 5, vy: Math.sin(toP) * 5, life: 3 }); }
      }
    } else {
      z.turnT -= dt;
      var ps = z.def.patrol * dt;
      if (!moveBy(z, Math.cos(z.ang) * ps, Math.sin(z.ang) * ps, 0.25) || z.turnT <= 0) { z.ang = rnd([0, Math.PI / 2, Math.PI, -Math.PI / 2]); z.turnT = 1.5 + Math.random() * 2.5; }
    }
    z.hitT -= dt;
    if (dist < 0.6 && z.hitT <= 0 && pillows > 0) {
      pillows--; giveNap(z);
      showToast('Annoit tyynyn', z.def.name + ' halaa I ♥ eläke -tyynyä ja nukahtaa.', '#f1948a');
      return;
    }
    if (dist < 0.6 && z.hitT <= 0) {
      z.hitT = 0.8; money -= z.def.take; hurtT = 0.5;
      var k = dist || 1; moveBy(player, dx / k * 0.4, dy / k * 0.4, 0.22);
      showToast('-' + z.def.take + ' € eläkemaksuihin', z.def.name + ': "' + rnd(SHOUTS) + '"', '#f1948a');
    }
  }

  function updateBoss(dt) {
    var b = boss; if (!b) return;
    if (bossIntro > 0) bossIntro -= dt;
    if (b.bubble) { b.bubble.t -= dt; if (b.bubble.t <= 0) b.bubble = null; }
    if (b.asleep) { if (!b.bubble) b.bubble = { text: rnd(['Zzz… aktiiviväestö… zzz…', 'Zzz… lausunto… huomenna…', 'Zzz… rollaattori… zzz…']), t: 3 }; return; }
    var inRoom = roomOf(player.x, player.y) === BOSS_ROOM;
    if (!b.active) {
      if (!inRoom) return;
      b.active = true; bossIntro = 3.2; b.bubble = { text: BOSS_CRY, t: 3.5 };
      say('BOSS: ' + BOSS_NAME + ', ' + BOSS_TITLE + ', vartioi aarretta. Nukuta hänet maalilla ja tyynyillä.');
      if (deal) { b.hp = Math.round(BOSS_HP * 0.6); b.dealT = 3.6; }
    }
    if (b.dealT > 0) { b.dealT -= dt; if (b.dealT <= 0) b.bubble = { text: 'Mistä sait tuon sopimuksen?! Se oli salainen!', t: 3 }; }
    b.step += dt * 3;
    var dx = player.x - b.x, dy = player.y - b.y, dist = Math.hypot(dx, dy), toP = Math.atan2(dy, dx);
    if (b.stunT > 0) { b.stunT -= dt; return; }
    // chase inside the chamber, walk home if the player leaves
    var tx = inRoom ? player.x : b.hx, ty = inRoom ? player.y : b.hy, ta = Math.atan2(ty - b.y, tx - b.x), sp = 1.35 * dt;
    if (Math.hypot(tx - b.x, ty - b.y) > 0.9) {
      var ox = b.x, oy = b.y;
      if (!moveBy(b, Math.cos(ta) * sp, Math.sin(ta) * sp, 0.45)) moveBy(b, Math.sign(tx - b.x) * sp, 0, 0.45) || moveBy(b, 0, Math.sign(ty - b.y) * sp, 0.45);
      if (roomOf(b.x, b.y) !== BOSS_ROOM) { b.x = ox; b.y = oy; }
    }
    if (!inRoom) return;
    b.shoutT -= dt;
    if (b.shoutT <= 0) { b.shoutT = 5 + Math.random() * 3; b.bubble = { text: rnd(BOSS_SHOUTS), t: 2.6 }; }
    b.fireT -= dt;
    if (b.fireT <= 0 && dist < 10 && lineOfSight(b.x, b.y, player.x, player.y)) {
      b.fireT = 2.8;
      for (var k = -1; k <= 1; k++) { var a = toP + k * 0.28; invoices.push({ x: b.x + Math.cos(a) * 0.6, y: b.y + Math.sin(a) * 0.6, vx: Math.cos(a) * 4.5, vy: Math.sin(a) * 4.5, life: 3 }); }
    }
    b.hitT -= dt;
    if (dist < 1.0 && b.hitT <= 0) {
      b.hitT = 1.0;
      if (pillows > 0) { pillows--; b.stunT = 2; hurtBoss(8, 'Tyyny! Niin pehmeä… EI! Aktiiviväestö!'); }
      else {
        money -= 120; hurtT = 0.6;
        var k2 = dist || 1; moveBy(player, dx / k2 * 0.9, dy / k2 * 0.9, 0.22);
        showToast('-120 € eläkemaksuihin', BOSS_NAME + ': "' + BOSS_CRY + '"', '#f1948a');
      }
    }
  }

  function hurtBoss(n, line) {
    var b = boss; if (!b || b.asleep || !b.active) return;
    b.hp -= n;
    if (line && (!b.bubble || b.bubble.t < 1)) b.bubble = { text: line, t: 1.8 };
    if (b.hp <= 0) {
      b.hp = 0; b.asleep = true; b.bubble = { text: 'Zzz… kokous… siirtyy… zzz…', t: 3 };
      money += 200;
      showToast(BOSS_NAME + ' nukahti!', 'Aarre on vapaa. Rollaattorin korista löytyi 200 €.', '#82e0aa');
      say(BOSS_NAME + ' nukkuu. Ota eläkeaarre ja vie se ulos eteisen ovesta.');
    }
  }

  function bossImage() {
    var b = boss, f = b.asleep ? 's' : Math.floor(b.step) % 2, base = b.asleep ? SPR.bossSleep : SPR.boss[f], key = f + ':' + b.splats.length;
    if (!b.splats.length) return base;
    if (b.imgKey !== key) {
      b.img = b.img || document.createElement('canvas'); b.img.width = b.img.height = 128;
      var x = b.img.getContext('2d'); x.clearRect(0, 0, 128, 128); x.drawImage(base, 0, 0);
      x.globalCompositeOperation = 'source-atop';
      b.splats.forEach(function (p) { x.fillStyle = p[2]; x.globalAlpha = 0.9; x.beginPath(); x.arc(p[0], p[1], 6, 0, Math.PI * 2); x.fill(); });
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; b.imgKey = key;
    }
    return b.img;
  }

  function giveNap(z) {
    z.mode = 'nap'; z.stunT = NAP_TIME; z.bubble = { text: 'Oi! I ♥ eläke… zzz…', t: 2.5 };
    z.sprite = mk(); var x = z.sprite.getContext('2d');
    x.drawImage(SPR[z.type + 'sit'], 0, 0);
    x.drawImage(SPR.pillow, 0, 0, 64, 64, 12, 8, 40, 40); // hugged pillow in front of the chest
    x.fillStyle = '#1c2833'; x.fillRect(25, 30, 6, 1); x.fillRect(33, 30, 6, 1); // closed eyes over the glasses
  }

  function shoot() {
    if (ammo <= 0) { if (!toast || toast.title !== 'Maali loppui') showToast('Maali loppui', 'Etsi arkkuja tai kerää kuulia maalatuilta zombeilta.', '#f5b7b1'); return; }
    ammo--; recoil = 10;
    var a = player.a + (Math.random() - 0.5) * 0.03, c = rnd(PAINT);
    balls.push({ x: player.x + Math.cos(a) * 0.3, y: player.y + Math.sin(a) * 0.3, vx: Math.cos(a) * 13, vy: Math.sin(a) * 13, life: 1.4, color: c, h: 0.46 + Math.random() * 0.04 });
    flash = { c: c, t: 0.06 };
  }

  function shootPillows() {
    if (shells <= 0) { if (!toast || toast.title !== 'Tyynyt loppuivat') showToast('Tyynyt loppuivat', 'Haulikko on tyhjä. Vaihdetaan väriläiskäaseeseen.', '#f5b7b1'); weapon = 'paint'; return; }
    shells--; recoil = 22;
    for (var k = 0; k < SHOTGUN_SPREAD; k++) {
      var a = player.a + (k - (SHOTGUN_SPREAD - 1) / 2) * 0.09 + (Math.random() - 0.5) * 0.03, sp = 8 + Math.random() * 1.5;
      balls.push({ x: player.x + Math.cos(a) * 0.55, y: player.y + Math.sin(a) * 0.55, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.1, pillow: true, h: 0.3 + Math.random() * 0.12, spin: Math.random() * 6 });
    }
    flash = { c: '#fdfefe', t: 0.1 };
    if (!shells) showToast('Viimeinen panos', 'Haulikko on nyt tyhjä.', '#f5b7b1');
  }

  function updateBalls(dt) {
    balls = balls.filter(function (b) {
      var px = b.x, py = b.y, n = 3;
      for (var s = 0; s < n; s++) {
        b.x += b.vx * dt / n; b.y += b.vy * dt / n;
        var t = cell(b.x, b.y);
        if (t !== FLOOR) {
          var tx = Math.floor(b.x), ty = Math.floor(b.y), face, u;
          if (Math.floor(px) !== tx) { face = b.vx > 0 ? 'W' : 'E'; u = py - Math.floor(py); }
          else { face = b.vy > 0 ? 'N' : 'S'; u = px - Math.floor(px); }
          if (!b.pillow) wallSplat(tx, ty, face, u, b.color);
          return false;
        }
        if (boss && boss.active && !boss.asleep && Math.hypot(boss.x - b.x, boss.y - b.y) < 0.75) {
          if (b.pillow) hurtBoss(4, rnd(['Pehmeää… mutta ei riitä!', 'Tyynyillä minua?!', 'I ♥ eläke… EI, keskity!']));
          else { boss.splats.push([60 + Math.random() * 60, 30 + Math.random() * 80, b.color]); hurtBoss(1, Math.random() < 0.3 ? 'Tästä tulee kannanotto!' : null); }
          return false;
        }
        for (var i = 0; i < zombies.length; i++) {
          var z = zombies[i];
          if (Math.hypot(z.x - b.x, z.y - b.y) > (b.pillow ? 0.4 : 0.32)) continue;
          if (b.pillow) {
            if (z.mode === 'nap') continue; // already asleep: the pillow flies past
            giveNap(z); showToast('Tyynyosuma!', z.def.name + ' nappaa I ♥ eläke -tyynyn ja nukahtaa.', '#f1948a');
            return false;
          }
          if (z.mode === 'nap') { paintZombie(z, b.color); return false; }
          if (z.mode === 'stun') z.stunT = Math.min(z.stunT + 1, z.def.stun + 3);
          else { z.mode = 'stun'; z.stunT = z.def.stun; z.bubble = { text: rnd(DRYING), t: 2.2 }; }
          paintZombie(z, b.color);
          return false;
        }
        px = b.x; py = b.y;
      }
      b.life -= dt;
      return b.life > 0;
    });
    invoices = invoices.filter(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0 || cell(p.x, p.y) !== FLOOR) return false;
      if (Math.hypot(player.x - p.x, player.y - p.y) < 0.35) {
        money -= 70; hurtT = 0.5;
        showToast('Lasku: -70 €', rnd(['Työeläkemaksu, eräpäivä eilen.', 'Sukupolvien välinen solidaarisuusmaksu.', 'Indeksikorotuksen rahoitusosuus.']), '#f1948a');
        return false;
      }
      return true;
    });
  }

  // texture u for a face, flipped so that text and splats read the same way from the room side
  function faceU(face, frac) { return face === 'E' || face === 'N' ? 1 - frac : frac; }

  function wallSplat(tx, ty, face, frac, color) {
    var key = tx + ',' + ty + face, c = faceTex[key];
    if (!c) {
      c = mk(); c.getContext('2d').drawImage(textures[texFor(tx, ty)], 0, 0); faceTex[key] = c;
    }
    var x = c.getContext('2d'), u = faceU(face, frac) * TEX, v = TEX * (0.42 + Math.random() * 0.16);
    x.fillStyle = color; x.globalAlpha = 0.9;
    x.beginPath(); x.arc(u, v, 4 + Math.random() * 2, 0, Math.PI * 2); x.fill();
    for (var i = 0; i < 6; i++) { x.beginPath(); x.arc(u + (Math.random() - 0.5) * 14, v + (Math.random() - 0.5) * 14, 1 + Math.random() * 2, 0, Math.PI * 2); x.fill(); }
    x.fillRect(u - 1, v, 2, 6 + Math.random() * 8); // drip
    x.globalAlpha = 1;
  }

  function paintZombie(z, color) {
    if (!z.sprite) { z.sprite = mk(); z.sprite.getContext('2d').drawImage(SPR[z.type + 'sit'], 0, 0); }
    var x = z.sprite.getContext('2d'); x.fillStyle = color; x.globalAlpha = 0.9;
    var u = 22 + Math.random() * 20, v = 26 + Math.random() * 26;
    x.beginPath(); x.arc(u, v, 4 + Math.random() * 2, 0, Math.PI * 2); x.fill();
    for (var i = 0; i < 4; i++) { x.beginPath(); x.arc(u + (Math.random() - 0.5) * 10, v + (Math.random() - 0.5) * 10, 1.5, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1; z.paint++;
  }

  function texFor(tx, ty) {
    var t = world[ty][tx];
    if (t === LOCK) return TEX_LOCK;
    if (t === EXIT) return TEX_EXIT;
    if (ty === MEDIA_Y && tx >= MEDIA_X0 && tx <= MEDIA_X1) return TEX_MEDIA + (MEDIA_X1 - tx); // read from inside, facing south
    return roomTex[ty][tx];
  }

  function finish(won) {
    state = 'over'; endT = performance.now();
    var time = Math.floor(elapsed / 60) + ' min ' + Math.floor(elapsed % 60) + ' s';
    if (won) {
      if (deal) money += DEAL_BONUS;
      result = { title: 'Eläkeaarre pelastettu!', sub: 'Säästöt ' + fmt(money) + ' € · aika ' + time, color: '#82e0aa' };
      if (money > best) { best = money; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } }
      say('Pääsit ulos eläkeaarteen kanssa. Arkussa oli eläkeote, jonka mukaan eläke alkaa vuonna 2072. Säästöjä jäi ' + fmt(money) + ' €.' + (deal ? ' Salainen eläkesopimus toi ' + DEAL_BONUS + ' € lisää, kun se vuoti lehdistölle.' : ''));
    } else {
      result = { title: 'Säästöt loppuivat', sub: 'Kaikki meni nykyeläkkeiden maksuun.', color: '#f1948a' };
      say('Säästöt loppuivat. Ne käytettiin nykyisten eläkkeiden maksamiseen, mikä on tavallaan järjestelmän idea.');
    }
    startBtn.textContent = 'Uusi peli';
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    hud();
  }

  function togglePause() {
    if (state === 'run') { state = 'pause'; startBtn.textContent = 'Jatka'; draw(); }
    else if (state === 'pause') { state = 'run'; startBtn.textContent = 'Tauko'; last = performance.now(); requestAnimationFrame(loop); }
  }

  // ---------- rendering ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  var skyGrad, floorGrad;
  function drawView() {
    var half = VIEW_H / 2 + Math.sin(player.bob) * 2;
    if (!skyGrad) {
      skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H / 2); skyGrad.addColorStop(0, '#1b2631'); skyGrad.addColorStop(1, '#2e2a35');
      floorGrad = ctx.createLinearGradient(0, VIEW_H / 2, 0, VIEW_H); floorGrad.addColorStop(0, '#2b2622'); floorGrad.addColorStop(1, '#5d4e42');
    }
    ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, W, half);
    ctx.fillStyle = floorGrad; ctx.fillRect(0, half, W, VIEW_H - half);

    var dirX = Math.cos(player.a), dirY = Math.sin(player.a), plX = -dirY * FOV, plY = dirX * FOV;
    ctx.imageSmoothingEnabled = false;
    for (var col = 0; col < COLS; col++) {
      var camX = 2 * (col + 0.5) / COLS - 1, rdx = dirX + plX * camX, rdy = dirY + plY * camX;
      var mapX = Math.floor(player.x), mapY = Math.floor(player.y);
      var ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy), stepX, stepY, sdx, sdy, side = 0;
      if (rdx < 0) { stepX = -1; sdx = (player.x - mapX) * ddx; } else { stepX = 1; sdx = (mapX + 1 - player.x) * ddx; }
      if (rdy < 0) { stepY = -1; sdy = (player.y - mapY) * ddy; } else { stepY = 1; sdy = (mapY + 1 - player.y) * ddy; }
      var hit = false, guard = 0;
      while (!hit && guard++ < 128) {
        if (sdx < sdy) { sdx += ddx; mapX += stepX; side = 0; } else { sdy += ddy; mapY += stepY; side = 1; }
        if (mapX < 0 || mapY < 0 || mapX >= WW || mapY >= WH || world[mapY][mapX] !== FLOOR) hit = true;
      }
      var dist = side === 0 ? sdx - ddx : sdy - ddy;
      if (dist < 0.05) dist = 0.05;
      zbuf[col] = dist;
      var lineH = VIEW_H / dist, top = half - lineH / 2;
      var frac = side === 0 ? player.y + dist * rdy : player.x + dist * rdx; frac -= Math.floor(frac);
      var face = side === 0 ? (stepX > 0 ? 'W' : 'E') : (stepY > 0 ? 'N' : 'S');
      var inside = mapX >= 0 && mapY >= 0 && mapX < WW && mapY < WH;
      var tex = inside ? (faceTex[mapX + ',' + mapY + face] || textures[texFor(mapX, mapY)]) : textures[0];
      var tu = Math.min(TEX - 1, Math.floor(faceU(face, frac) * TEX));
      ctx.drawImage(tex, tu, 0, 1, TEX, col * COL_W, top, COL_W, lineH);
      var dark = Math.min(0.82, dist / 13) + (side ? 0.12 : 0);
      if (dark > 0.02) { ctx.fillStyle = 'rgba(8,10,16,' + dark + ')'; ctx.fillRect(col * COL_W, top, COL_W, lineH); }
    }
    drawSprites(dirX, dirY, plX, plY, half);
  }

  function drawSprites(dirX, dirY, plX, plY, half) {
    var list = [];
    sprites.forEach(function (s) { list.push({ x: s.x, y: s.y, img: SPR[s.kind], scale: s.kind === 'cash' ? 0.6 : s.kind === 'pillow' ? 0.55 : s.kind === 'shotgun' ? 0.7 : s.kind === 'deal' ? 0.6 : 0.8, h: 0 }); });
    zombies.forEach(function (z) {
      var img = z.mode === 'stun' || z.mode === 'nap' ? (z.sprite || SPR[z.type + 'sit']) : SPR[z.type][Math.floor(z.step) % 2];
      list.push({ x: z.x, y: z.y, img: img, scale: 1.05, h: 0, z: z });
    });
    if (boss) list.push({ x: boss.x, y: boss.y, img: bossImage(), scale: 2.3, h: 0, z: boss });
    balls.forEach(function (b) { list.push(b.pillow ? { x: b.x, y: b.y, img: SPR.pillow, scale: 0.4, h: b.h - 0.2 } : { x: b.x, y: b.y, ball: b.color, scale: 0.08, h: b.h }); });
    invoices.forEach(function (p) { list.push({ x: p.x, y: p.y, img: SPR.invoice, scale: 0.5, h: 0.25 + Math.sin(clock * 8) * 0.04 }); });

    var inv = 1 / (plX * dirY - dirX * plY);
    list.forEach(function (s) {
      var sx = s.x - player.x, sy = s.y - player.y;
      s.tx = inv * (dirY * sx - dirX * sy); s.ty = inv * (-plY * sx + plX * sy);
    });
    list.sort(function (a, b) { return b.ty - a.ty; });
    list.forEach(function (s) {
      if (s.ty <= 0.15) return;
      var screenX = (W / 2) * (1 + s.tx / s.ty), size = VIEW_H / s.ty * s.scale;
      var floorY = half + VIEW_H / s.ty / 2, bottom = floorY - s.h * VIEW_H / s.ty;
      if (s.ball) {
        var c0 = Math.floor(screenX / COL_W);
        if (c0 < 0 || c0 >= COLS || zbuf[c0] < s.ty) return;
        ctx.fillStyle = s.ball; ctx.beginPath(); ctx.arc(screenX, bottom - size / 2, Math.max(1.5, size / 2), 0, Math.PI * 2); ctx.fill();
        return;
      }
      var left = screenX - size / 2, topY = bottom - size;
      var c1 = Math.max(0, Math.floor(left / COL_W)), c2 = Math.min(COLS - 1, Math.floor((left + size) / COL_W));
      for (var c = c1; c <= c2; c++) {
        if (zbuf[c] < s.ty) continue;
        var iw = s.img.width, u = Math.floor(((c * COL_W) - left) / size * iw);
        if (u < 0 || u >= iw) continue;
        ctx.drawImage(s.img, u, 0, 1, s.img.height, c * COL_W, topY, COL_W, size);
      }
      if (s.z && s.z.bubble && s.ty < 7) {
        var cc = Math.floor(screenX / COL_W);
        if (cc >= 0 && cc < COLS && zbuf[cc] >= s.ty) drawBubble(s.z, screenX, Math.max(s.z === boss ? 120 : 24, topY - 6));
      }
      if (s.z && s.z.mode === 'alert' && s.ty < 10) {
        var ca = Math.floor(screenX / COL_W);
        if (ca >= 0 && ca < COLS && zbuf[ca] >= s.ty) { ctx.fillStyle = '#e74c3c'; ctx.font = '800 ' + Math.round(Math.max(10, 22 / s.ty * 2)) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('!', screenX, topY - (s.z.bubble ? 26 : 4)); }
      }
    });
  }

  function drawBubble(z, x, y) {
    ctx.font = '600 11px ' + FONT;
    var text = z.mode === 'stun' ? z.bubble.text + ' (' + Math.ceil(z.stunT) + ' s)' : z.bubble.text;
    var w = ctx.measureText(text).width + 12, bx = Math.max(4, Math.min(W - w - 4, x - w / 2)), by = Math.max(4, y - 18);
    ctx.fillStyle = z.mode === 'stun' ? '#ebf5fb' : z.mode === 'nap' ? '#fdedec' : '#fdedec'; rr(bx, by, w, 18, 6); ctx.fill();
    ctx.fillStyle = '#1c2833'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, bx + 6, by + 9.5);
  }

  function drawGun() {
    if (weapon === 'shotgun') { drawShotgun(); drawCross(); return; }
    var bx = W / 2 + 40, by = VIEW_H + recoil * 0.8 - Math.abs(Math.sin(player.bob)) * 4;
    ctx.fillStyle = '#f5cba7'; rr(bx - 70, by - 46, 34, 30, 10); ctx.fill(); // left hand
    ctx.fillStyle = '#2e86c1'; ctx.fillRect(bx - 76, by - 20, 44, 24); // sleeve
    ctx.fillStyle = '#2c3e50'; ctx.beginPath(); ctx.moveTo(bx - 50, by); ctx.lineTo(bx - 20, by - 92); ctx.lineTo(bx + 4, by - 92); ctx.lineTo(bx + 24, by); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#566573'; ctx.fillRect(bx - 18, by - 118, 20, 30); // barrel
    ctx.fillStyle = 'rgba(214,234,248,0.55)'; rr(bx - 34, by - 78, 52, 34, 12); ctx.fill(); // hopper
    for (var i = 0; i < 7; i++) { ctx.fillStyle = PAINT[i % PAINT.length]; ctx.beginPath(); ctx.arc(bx - 24 + (i % 4) * 11, by - 54 - Math.floor(i / 4) * 10, 4.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#f5cba7'; rr(bx + 8, by - 30, 30, 32, 10); ctx.fill(); // right hand
    ctx.fillStyle = '#2e86c1'; ctx.fillRect(bx + 10, by - 4, 46, 10);
    if (flash) { ctx.fillStyle = flash.c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(bx - 8, by - 124, 9, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    drawCross();
  }
  function drawShotgun() {
    var bx = W / 2 + 30, by = VIEW_H + recoil * 0.9 - Math.abs(Math.sin(player.bob)) * 4;
    ctx.fillStyle = '#f5cba7'; rr(bx - 92, by - 52, 34, 30, 10); ctx.fill(); // left hand on the pump
    ctx.fillStyle = '#2e86c1'; ctx.fillRect(bx - 100, by - 26, 46, 30);
    ctx.fillStyle = '#6e2c00'; ctx.beginPath(); ctx.moveTo(bx - 60, by); ctx.lineTo(bx - 34, by - 70); ctx.lineTo(bx + 14, by - 70); ctx.lineTo(bx + 40, by); ctx.closePath(); ctx.fill(); // stock
    ctx.fillStyle = '#5d6d7e'; ctx.fillRect(bx - 34, by - 140, 20, 80); ctx.fillRect(bx - 12, by - 140, 20, 80); // twin barrels
    ctx.fillStyle = '#2c3e50'; ctx.fillRect(bx - 34, by - 140, 42, 6);
    ctx.fillStyle = '#f1948a'; rr(bx - 40, by - 96, 54, 16, 6); ctx.fill(); // pink pump
    if (shells > 0) { // pillows peeking out of the muzzles
      ctx.fillStyle = '#fdfefe'; ctx.beginPath(); ctx.ellipse(bx - 24, by - 142, 11, 7, 0, 0, Math.PI * 2); ctx.ellipse(bx - 2, by - 142, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e74c3c'; ctx.font = '800 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('♥', bx - 24, by - 141); ctx.fillText('♥', bx - 2, by - 141);
    }
    ctx.fillStyle = '#1c2833'; ctx.font = '800 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('I ♥', bx - 13, by - 88);
    ctx.fillStyle = '#f5cba7'; rr(bx + 14, by - 34, 30, 32, 10); ctx.fill(); // right hand
    ctx.fillStyle = '#2e86c1'; ctx.fillRect(bx + 16, by - 6, 46, 10);
    if (flash) { ctx.fillStyle = 'rgba(253,254,254,0.8)'; ctx.beginPath(); ctx.arc(bx - 13, by - 152, 16, 0, Math.PI * 2); ctx.fill(); }
  }
  function drawCross() {
    // crosshair
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(W / 2 - 8, VIEW_H / 2); ctx.lineTo(W / 2 - 3, VIEW_H / 2); ctx.moveTo(W / 2 + 3, VIEW_H / 2); ctx.lineTo(W / 2 + 8, VIEW_H / 2);
    ctx.moveTo(W / 2, VIEW_H / 2 - 8); ctx.lineTo(W / 2, VIEW_H / 2 - 3); ctx.moveTo(W / 2, VIEW_H / 2 + 3); ctx.lineTo(W / 2, VIEW_H / 2 + 8); ctx.stroke();
  }

  function drawHud() {
    ctx.fillStyle = '#17202a'; ctx.fillRect(0, VIEW_H, W, H - VIEW_H);
    ctx.fillStyle = '#2c3e50'; ctx.fillRect(0, VIEW_H, W, 2);
    var y = VIEW_H + (H - VIEW_H) / 2;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '700 16px ' + FONT;
    ctx.fillStyle = '#82e0aa'; ctx.fillText('€ ' + fmt(money == null ? START_MONEY : money), 14, y);
    if (weapon === 'shotgun') { ctx.fillStyle = '#fdfefe'; ctx.fillText('♥≡ ' + shells, 130, y); }
    else { ctx.fillStyle = '#ff7fbf'; ctx.fillText('● ' + (ammo == null ? START_BALLS : ammo), 130, y); }
    ctx.fillStyle = '#85c1e9'; ctx.fillText('🔑 ' + (passes || 0), 205, y);
    ctx.fillStyle = pillows ? '#f1948a' : '#566573'; ctx.fillText('♥ ' + (pillows || 0), 262, y);
    ctx.fillStyle = treasure ? '#f4d03f' : '#566573'; ctx.fillText('✦ Aarre', 318, y);
    ctx.fillStyle = '#d6eaf8'; ctx.textAlign = 'center'; ctx.font = '700 14px ' + FONT;
    ctx.fillText(player ? ROOMS[roomOf(player.x, player.y)].name : 'Eteinen', 450, y);
    // room map with the player's heading
    var mx = W - 74, my = VIEW_H + 8;
    for (var ry = 0; ry < 3; ry++) for (var rx = 0; rx < 3; rx++) {
      var k = rx + ',' + ry;
      ctx.fillStyle = player && roomOf(player.x, player.y) === k ? '#f5b041' : visited && visited[k] ? '#5d6d7e' : '#2c3e50';
      ctx.fillRect(mx + rx * 22, my + ry * 14, 20, 12);
      if (k === '2,0' && !treasure) { ctx.fillStyle = '#f4d03f'; ctx.fillRect(mx + rx * 22 + 8, my + ry * 14 + 4, 4, 4); }
    }
    if (player) {
      var px = mx + player.x / RW * 22, py = my + player.y / RH * 14;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(player.a) * 6, py + Math.sin(player.a) * 6); ctx.stroke();
    }
  }

  function drawToast() {
    if (!toast) return;
    var a = Math.min(1, toast.t * 2), y = 30;
    ctx.globalAlpha = a;
    ctx.font = '700 15px ' + FONT; var w1 = ctx.measureText(toast.title).width;
    ctx.font = '500 12px ' + FONT; var w2 = ctx.measureText(toast.sub).width;
    var w = Math.min(W - 20, Math.max(w1, w2) + 30), hgt = toast.sub ? 42 : 28;
    ctx.fillStyle = 'rgba(23,32,42,0.88)'; rr(W / 2 - w / 2, y - 18, w, hgt, 8); ctx.fill();
    ctx.strokeStyle = toast.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = toast.color; ctx.font = '700 15px ' + FONT; ctx.fillText(toast.title, W / 2, y - (toast.sub ? 5 : 4));
    if (toast.sub) { ctx.fillStyle = '#d6eaf8'; ctx.font = '500 12px ' + FONT; ctx.fillText(toast.sub, W / 2, y + 12); }
    ctx.globalAlpha = 1;
  }

  function drawBossBar() {
    var w = 300, x0 = (W - w) / 2, y0 = 66; // below the toast
    ctx.fillStyle = 'rgba(23,32,42,0.8)'; rr(x0 - 8, y0 - 4, w + 16, 30, 6); ctx.fill();
    ctx.fillStyle = '#4a235a'; ctx.fillRect(x0, y0 + 12, w, 8);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(x0, y0 + 12, w * boss.hp / BOSS_HP, 8);
    ctx.fillStyle = '#fdfefe'; ctx.font = '800 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('BOSS: ' + BOSS_NAME.toUpperCase(), W / 2, y0 + 4);
    if (bossIntro > 0) {
      ctx.globalAlpha = Math.min(1, bossIntro); ctx.fillStyle = 'rgba(23,32,42,0.75)'; ctx.fillRect(0, VIEW_H / 2 - 56, W, 92);
      ctx.fillStyle = '#e74c3c'; ctx.font = '900 30px ' + FONT; ctx.fillText('BOSS-TASO', W / 2, VIEW_H / 2 - 32);
      ctx.fillStyle = '#fdfefe'; ctx.font = '700 14px ' + FONT; ctx.fillText(BOSS_NAME + ', ' + BOSS_TITLE, W / 2, VIEW_H / 2 - 4, W - 20);
      ctx.fillStyle = '#f5b041'; ctx.font = 'italic 700 15px ' + FONT; ctx.fillText('”' + BOSS_CRY + '”', W / 2, VIEW_H / 2 + 20);
      ctx.globalAlpha = 1;
    }
  }

  function banner(title, sub, color, sub2) {
    ctx.fillStyle = 'rgba(23,32,42,0.72)'; ctx.fillRect(0, 0, W, VIEW_H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#f4d03f'; ctx.font = '800 32px ' + FONT; ctx.fillText(title, W / 2, VIEW_H / 2 - 24);
    ctx.fillStyle = '#eaf2f8'; ctx.font = '500 15px ' + FONT; ctx.fillText(sub, W / 2, VIEW_H / 2 + 10);
    if (sub2) { ctx.fillStyle = '#aeb6bf'; ctx.font = '500 13px ' + FONT; ctx.fillText(sub2, W / 2, VIEW_H / 2 + 36); }
  }

  function draw() {
    if (!world) { buildWorld(); player = { x: 2.5, y: RH * 2 + 7, a: 0, bob: 0 }; }
    drawView();
    if (state !== 'idle') drawGun();
    if (boss && boss.active && !boss.asleep && state !== 'idle') drawBossBar();
    if (hurtT > 0) { ctx.fillStyle = 'rgba(231,76,60,' + (hurtT * 0.5) + ')'; ctx.fillRect(0, 0, W, VIEW_H); }
    drawHud(); drawToast();
    if (state === 'idle') banner('Eläkelinna', 'Etsi eläkeaarre ja tuo se ulos. Zombeja vastaan auttaa maali.', '#f5b041', window.peliX ? 'Napauta aloittaaksesi' : 'Paina Aloita');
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
    var avail = Math.max(240, Math.min(root.querySelector('.linna3d-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    skyGrad = null;
    draw();
  }

  // ---------- input ----------
  var mouseTurn = 0;
  var KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
    ArrowLeft: 'left', ArrowRight: 'right', a: 'strafeL', A: 'strafeL', d: 'strafeR', D: 'strafeR', q: 'left', Q: 'left', e: 'right', E: 'right' };
  document.addEventListener('keydown', function (e) {
    if (state !== 'run' && state !== 'pause') return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePause(); return; }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); keys.fire = true; return; }
    if (e.key === 'x' || e.key === 'X' || e.key === '1' || e.key === '2') { e.preventDefault(); switchWeapon(e.key === '1' ? 'paint' : e.key === '2' ? 'shotgun' : null); return; }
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
  function switchWeapon(w) {
    if (state !== 'run') return;
    if (!shotgun) { showToast('Ei haulikkoa', 'Tyynyhaulikko odottaa jossain linnassa.', '#d6eaf8'); return; }
    weapon = w || (weapon === 'paint' ? 'shotgun' : 'paint');
    showToast(weapon === 'shotgun' ? 'Tyynyhaulikko' : 'Väriläiskäase', weapon === 'shotgun' ? shells + ' panosta jäljellä' : ammo + ' maalikuulaa', '#d6eaf8');
  }
  if (swapBtn) swapBtn.addEventListener('click', function (e) { e.preventDefault(); switchWeapon(null); swapBtn.blur(); });
  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if ((state === 'idle' || state === 'over') && performance.now() - endT > 700) startBtn.click(); });
  // mouse look: click the view to lock the pointer, click again to shoot, Esc to release
  canvas.addEventListener('mousedown', function () {
    if (state !== 'run') return;
    if (document.pointerLockElement !== canvas) { if (canvas.requestPointerLock) canvas.requestPointerLock(); }
    else keys.fire = true;
  });
  document.addEventListener('mouseup', function () { if (document.pointerLockElement === canvas) keys.fire = false; });
  document.addEventListener('mousemove', function (e) { if (document.pointerLockElement === canvas && state === 'run') mouseTurn += e.movementX * 0.0035; });
  startBtn.addEventListener('click', function () {
    if (state === 'run' || state === 'pause') togglePause(); else newGame();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });

  // Test hook, only active with #linna3d-debug in the URL
  if (location.hash === '#linna3d-debug') {
    window.linna3dDebug = {
      info: function () {
        var near = zombies ? zombies.filter(function (z) { return Math.hypot(z.x - player.x, z.y - player.y) < 12; }) : [];
        return { state: state, room: player && roomOf(player.x, player.y), money: money, ammo: ammo, pillows: pillows, shells: shells, weapon: weapon, shotgun: shotgun, deal: deal, passes: passes, treasure: treasure, toast: toast && toast.title, result: result && result.title,
          player: player && { x: +player.x.toFixed(2), y: +player.y.toFixed(2), a: +player.a.toFixed(2) }, balls: balls.length, invoices: invoices.length, splatFaces: Object.keys(faceTex).length,
          zombies: near.map(function (z) { return { type: z.type, x: +z.x.toFixed(2), y: +z.y.toFixed(2), mode: z.mode, bubble: z.bubble && z.bubble.text }; }) };
      },
      start: newGame, keys: keys,
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n && state === 'run'; i++) update(STEP); draw(); return this.info(); },
      pose: function (x, y, a) { player.x = x; player.y = y; if (a != null) player.a = a; },
      zombie: function (i, o) { var near = zombies.filter(function (z) { return Math.hypot(z.x - player.x, z.y - player.y) < 12; }); for (var k in o) near[i][k] = o[k]; },
      set: function (o) { if ('money' in o) money = o.money; if ('ammo' in o) ammo = o.ammo; if ('shells' in o) shells = o.shells; if ('shotgun' in o) shotgun = o.shotgun; if ('weapon' in o) weapon = o.weapon; if ('pillows' in o) pillows = o.pillows; if ('deal' in o) deal = o.deal; if ('passes' in o) passes = o.passes; if ('treasure' in o) treasure = o.treasure; if ('state' in o) state = o.state; if ('toast' in o) toast = o.toast; },
      all: function () { return zombies; },
      boss: function (o) { for (var k in (o || {})) boss[k] = o[k]; return { x: boss.x, y: boss.y, hp: boss.hp, active: boss.active, asleep: boss.asleep, bubble: boss.bubble && boss.bubble.text }; },
      cell: function (x, y) { return world[y][x]; },
      fps: function () { var t0 = performance.now(); for (var i = 0; i < 30; i++) draw(); return Math.round(30000 / (performance.now() - t0)); },
      draw: draw, canvas: canvas
    };
  }

  textures = makeTextures();
  makeSprites();
  window.addEventListener('resize', resize);
  resize(); hud();
})();
