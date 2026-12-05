/* Pension Fighter: the clash of generations. A one-on-one arcade fighting game. Pick a side, the
   young or the baby boomers, pick a fighter and beat the three fighters of the other generation.
   Original characters and art, drawn with canvas primitives, and deliberately over the top. */
(function () {
  'use strict';

  var root = document.getElementById('pensionfight');
  if (!root) return;

  var W = 640, H = 360, FLOOR = 318, STEP = 1 / 120, GRAV = 1700, ROUND_TIME = 60;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var BEST_KEY = 'pfight-best';

  var canvas = root.querySelector('canvas.pfight-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.pfight-start'), soundBtn = root.querySelector('.pfight-sound');
  var msgEl = root.querySelector('.pfight-msg');
  var sideEl = root.querySelector('.pfight-side'), heroEl = root.querySelector('.pfight-hero');
  var oppEl = root.querySelector('.pfight-opp'), roundEl = root.querySelector('.pfight-rounds');
  var scoreEl = root.querySelector('.pfight-score'), bestEl = root.querySelector('.pfight-best');

  // ---------- fighters ----------
  var YOUNG = [
    {
      name: 'Pätkä-Pekka', title: 'keikkatyöläinen, 24 v.', stage: 'katu', k: 1.15, speed: 160, jump: 600, hp: 100, torso: 30,
      skin: '#f5cba7', top: '#16a085', pants: '#2c3e50', shoes: '#ecf0f1', hair: '#6e2c00', stats: [3, 4, 4],
      special: { name: 'Keikkalähetys', kind: 'box', speed: 340, dmg: 9 },
      super: { name: 'Pätkätyöputki', type: 'flurry', dmg: 3 },
      tag: 'Kolme työnantajaa, nolla lomaa, reppu täynnä raivoa.',
      words: ['KEIKKA!', 'PÄTKÄ!', 'NOLLATUNTI!', 'TOIMITUS!'],
      taunts: ['Tää on mun kolmas keikka tänään!', 'Nollatuntisopimus, täysi teho!', 'Työeläkemaksu lähtee joka tapauksessa!'],
      hurt: ['Au! Ei sairauslomaa!', 'Tuo meni yrittäjäriskiin!', 'Arvio: yksi tähti!'],
      wins: ['Kolme työnantajaa, nolla lomaa. Tämä oli kevyttä.', 'Maksan eläkkeesi, kunhan maksat vuokrani.', 'Keikka hoidettu. Arvio: viisi tähteä.'],
      extra: function (P) { // backwards cap and a delivery backpack
        var h = P.head;
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(h[0], h[1] - 3, 13.5, Math.PI, 2 * Math.PI); ctx.fill();
        ctx.fillRect(h[0] - 22, h[1] - 6, 12, 4);
        ctx.fillStyle = '#e67e22'; rr(P.sh[0] - 34, P.sh[1] - 4, 22, 30, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KEIKKA', P.sh[0] - 23, P.sh[1] + 11);
      }
    },
    {
      name: 'Startup-Sanna', title: 'startup-yrittäjä, 27 v.', stage: 'toimisto', k: 1.12, speed: 170, jump: 620, hp: 95, torso: 28,
      skin: '#f0c8a0', top: '#1f3a5f', pants: '#5d6d7e', shoes: '#fdfefe', hair: '#1c2833', stats: [5, 3, 3],
      special: { name: 'Hype-pallo', kind: 'hype', speed: 380, dmg: 9 },
      super: { name: 'Exit-strategia', type: 'beam', dmg: 26 },
      tag: 'Pitch deck valmiina, burn rate korkealla, exit mielessä.',
      words: ['PIVOT!', 'DISRUPT!', 'SKAALAUS!', 'SYNERGIA!'],
      taunts: ['Tämä skaalautuu!', 'Fail fast, hit faster!', 'Sijoittajat katsovat!'],
      hurt: ['Burn rate nousee!', 'Pivot! Pivot!', 'Tämä ei ollut roadmapissa!'],
      wins: ['Pivotoin juuri voittoon.', 'Tämä oli vasta seed-kierros.', 'Disruptoin huoltosuhteen.'],
      extra: function (P) { // ponytail and a conference lanyard
        var h = P.head;
        ctx.fillStyle = '#1c2833'; ctx.beginPath(); ctx.ellipse(h[0] - 16, h[1] + 2, 5, 12, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e74c3c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P.sh[0] - 6, P.sh[1] - 2); ctx.lineTo(P.sh[0] + 2, P.sh[1] + 18); ctx.lineTo(P.sh[0] + 8, P.sh[1] - 2); ctx.stroke();
        ctx.fillStyle = '#fdfefe'; ctx.fillRect(P.sh[0] - 3, P.sh[1] + 16, 10, 8);
      }
    },
    {
      name: 'Opiskelija-Onni', title: 'yliopisto-opiskelija, 21 v.', stage: 'kampus', k: 1.1, speed: 165, jump: 660, hp: 95, torso: 28,
      skin: '#f5d0b0', top: '#d35400', pants: '#2e4053', shoes: '#1abc9c', hair: '#f4d03f', stats: [4, 3, 3],
      special: { name: 'Opintolaina', kind: 'loan', speed: 320, dmg: 9 },
      super: { name: 'Gradupino', type: 'spikes', dmg: 24, style: 'stack' },
      tag: 'Opintolaina, gradu kesken ja hyppy, joka ei pelkää mitään.',
      words: ['TENTTI!', 'GRADU!', 'HOPS!', 'OPINTOPISTE!'],
      taunts: ['Tämä menee graduun lähteeksi!', 'Opintotuki ei riitä tähän!', 'Asumislisä, älä jätä!'],
      hurt: ['Lisää lainaa!', 'Kurssi uusiksi!', 'Hylätty!'],
      wins: ['Valmistuin ja sain heti velkaa.', 'Tämä tentti meni läpi.', 'Lähdeviite: sinä.'],
      extra: function (P) { // white student cap with a black band, round glasses
        var h = P.head;
        ctx.fillStyle = '#fdfefe'; rr(h[0] - 13, h[1] - 19, 26, 9, 4); ctx.fill();
        ctx.fillStyle = '#1c2833'; ctx.fillRect(h[0] - 13, h[1] - 11, 26, 3); ctx.fillRect(h[0] + 6, h[1] - 9, 10, 2);
        ctx.strokeStyle = '#1c2833'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(h[0] + 7, h[1] - 1, 4, 0, Math.PI * 2); ctx.stroke();
      }
    }
  ];
  var BOOMERS = [
    {
      name: 'Mökki-Matti', title: 'eläkeläinen, 71 v.', stage: 'mokki', k: 1.17, speed: 125, jump: 540, hp: 105, torso: 34,
      skin: '#f1c9a5', top: '#7d8b3a', pants: '#5d4037', shoes: '#3e2723', hair: '#d5d8dc', stats: [2, 4, 4],
      special: { name: 'Mökkiavain', kind: 'key', speed: 300, dmg: 9 },
      super: { name: 'Löylykiulu', type: 'wave', dmg: 24 },
      tag: 'Saunoo puulämmitteisessä ja lyö kuin halkoa.',
      words: ['MÖKKI!', 'LÖYLY!', 'HALKO!', 'HÖH!'],
      taunts: ['Minun aikanani lyötiin lapiolla!', 'Mökkitie odottaa!', 'Kuusi viikkoa lomaa ansaittu!'],
      hurt: ['Selkä! Mun selkä!', 'Missä mun Kela-kortti?', 'Ei tämmöistä ollut ennen!'],
      wins: ['Tein töitä 45 vuotta ilman kahvikonetta!', 'Mökkitie ei aurannut itseään.', 'Nuoret ei jaksa edes kantaa saunavettä.'],
      extra: function (P) { // bucket hat, glasses
        var h = P.head;
        ctx.fillStyle = '#6b7a2f'; ctx.fillRect(h[0] - 17, h[1] - 9, 34, 4); rr(h[0] - 11, h[1] - 20, 22, 13, 4); ctx.fill();
        ctx.strokeStyle = '#1c2833'; ctx.lineWidth = 1.2; ctx.strokeRect(h[0] + 2, h[1] - 4, 7, 5);
      }
    },
    {
      name: 'Asunto-Aila', title: 'sijoittaja, 68 v.', stage: 'katto', k: 1.13, speed: 135, jump: 560, hp: 100, torso: 30,
      skin: '#f3cfb3', top: '#6c3483', pants: '#2c3e50', shoes: '#922b21', hair: '#aab7b8', stats: [3, 4, 3],
      special: { name: 'Vuokralasku', kind: 'bill', speed: 340, dmg: 9 },
      super: { name: 'Neliöhintaraketti', type: 'spikes', dmg: 24, style: 'arrow' },
      tag: 'Kolme sijoitusasuntoa ja käsilaukku, joka painaa kuin laina.',
      words: ['VUOKRA!', 'KORKO!', '€/m²!', 'VASTIKE!'],
      taunts: ['Tämä nostaa neliöhintaa!', 'Vuokra eräpäivänä!', 'Sijoitus kannattaa aina!'],
      hurt: ['Arvonalennus!', 'Korot nousee!', 'Remontti! Ei!'],
      wins: ['Neliöhinta nousee. Sinä et.', 'Vuokra eräpäivänä, kiitos.', 'Minä sijoitin. Sinä somettelit.'],
      extra: function (P) { // bob haircut, pearls, handbag
        var h = P.head;
        ctx.fillStyle = '#aab7b8'; ctx.beginPath(); ctx.arc(h[0] - 2, h[1] - 2, 15, Math.PI * 0.85, Math.PI * 2.1); ctx.fill(); ctx.fillRect(h[0] - 16, h[1] - 4, 7, 16);
        ctx.fillStyle = '#fdfefe'; for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(P.sh[0] + 4 + i * 4, P.sh[1] + 4 + Math.abs(i), 2, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#922b21'; rr(P.hB[0] - 9, P.hB[1] + 4, 18, 14, 3); ctx.fill();
        ctx.strokeStyle = '#922b21'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(P.hB[0], P.hB[1] + 4, 6, Math.PI, 2 * Math.PI); ctx.stroke();
      }
    },
    {
      name: 'Pääsihteeri Martti', title: 'eläkeläisjärjestön pääsihteeri, sukupolvien sovittelija', stage: 'sali', k: 1.35, speed: 110, jump: 520, hp: 135, torso: 40, bald: true, smile: true,
      skin: '#f1c9a5', top: '#b9770e', pants: '#5d6d7e', shoes: '#1c2833', hair: '#ecf0f1', stats: [1, 5, 5],
      special: { name: 'Sovintoesitys', kind: 'paper', speed: 300, dmg: 7, fan: 3 },
      super: { name: 'Talkoorynnäkkö', type: 'charge', dmg: 28 },
      tag: 'Iso mies, iso sydän ja pullapitko jokaiseen kokoukseen.',
      words: ['SOPU!', 'TALKOOT!', 'PULLA!', 'YHDESSÄ!'],
      taunts: ['Sukupolvet yhdessä, mutta ensin ottelu!', 'Kahvit on keitetty kaikille!', 'Lausunto: nuorillekin pitää jäädä!'],
      hurt: ['Hyvä isku, nuori!', 'Kirjataan pöytäkirjaan kiitoksin!', 'Tuo oli reilu!'],
      wins: ['Hyvä ottelu. Jäätkö kahville?', 'Eläkkeet ja nuorten tulevaisuus mahtuvat samaan pöytäkirjaan.', 'Halataan, niin huoltosuhdekin tuntuu kevyemmältä.'],
      extra: function (P) { // white side tufts, reading glasses on the forehead, bow tie, name badge
        var h = P.head;
        ctx.fillStyle = '#ecf0f1'; ctx.beginPath(); ctx.ellipse(h[0] - 10, h[1] + 1, 5, 7, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(h[0] - 1, h[1] - 12, 6, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1c2833'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(h[0] + 1, h[1] - 8, 3, 0, Math.PI * 2); ctx.moveTo(h[0] + 11, h[1] - 8); ctx.arc(h[0] + 8, h[1] - 8, 3, 0, Math.PI * 2); ctx.stroke();
        var bx = h[0] + 3, by = h[1] + 15;
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 7, by - 4); ctx.lineTo(bx - 7, by + 4); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 7, by - 4); ctx.lineTo(bx + 7, by + 4); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(bx, by, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fdfefe'; ctx.fillRect(P.sh[0] + 2, P.sh[1] + 10, 16, 7); ctx.fillStyle = '#1f618d'; ctx.fillRect(P.sh[0] + 2, P.sh[1] + 10, 16, 2);
      }
    }
  ];
  YOUNG.forEach(function (d) { d.side = 'young'; });
  BOOMERS.forEach(function (d) { d.side = 'boomer'; });
  var SIDES = [
    { key: 'young', name: 'NUORET', long: 'Nuoret', roster: YOUNG, foes: BOOMERS, color: '#1f618d', tag: 'Maksa eläkkeet ja taistele silti.' },
    { key: 'boomer', name: 'SUURET IKÄLUOKAT', long: 'Suuret ikäluokat', roster: BOOMERS, foes: [YOUNG[2], YOUNG[1], YOUNG[0]], color: '#922b21', tag: 'Puolusta ansaittua eläkettä.' }
  ];
  var STAGES = { mokki: 'Mökkilaituri', katto: 'Kattoterassi', sali: 'Järjestön kokoussali', katu: 'Lähettien risteys', toimisto: 'Startup-toimisto', kampus: 'Luentosali' };
  var AI_LEVELS = [{ react: 0.34, block: 0.3, aggr: 0.45 }, { react: 0.27, block: 0.45, aggr: 0.6 }, { react: 0.22, block: 0.55, aggr: 0.7 }];
  var GENERIC_WORDS = ['PAM!', 'KRÄÄK!', 'TÖMPS!', 'POKS!', 'HUI!'];
  var COMBO_NAMES = ['', '', 'KOMBO!', 'TUPLAINDEKSI!', 'TAITETTU KOMBO!', 'ELÄKEPOMMI!', 'HUOLTOSUHDE ROMAHTAA!'];
  var INTRO_LINES = ['Kaksi sukupolvea, yksi kehä!', 'Indeksi on tarkistettu!', 'Huoltosuhde kiristyy!', 'Kahvit on keitetty!', 'Eläkeputki on auki!'];
  var MOVES = {
    punch: { start: 0.06, active: 0.08, rec: 0.14, reach: 56, dmg: 5, h: 'mid', push: 90 },
    kick: { start: 0.11, active: 0.1, rec: 0.22, reach: 76, dmg: 8, h: 'mid', push: 150 },
    low: { start: 0.09, active: 0.1, rec: 0.24, reach: 78, dmg: 7, h: 'low', push: 90 },
    air: { start: 0.05, active: 0.3, rec: 0, reach: 62, dmg: 8, h: 'high', push: 120 },
    special: { start: 0.2, active: 0, rec: 0.3 }
  };

  // ---------- state ----------
  var phase = 'idle', phaseT = 0, paused = false, sideIdx = 0, heroIdx = 0, selStep = 'side', selT = 0, selLock = 0, selPrev = {};
  var oppIdx = 0, round = 1, timer = ROUND_TIME, introLine = '';
  var p1, p2, projectiles = [], sparks = [], floats = [], words = [], bills = [], freeze = 0, superText = null, shake = 0, banner = null, quote = null;
  var hitStop = 0, combo = { who: null, n: 0, t: 0, show: 0 }, cam = { z: 1, x: W / 2, y: H / 2 }, flashT = 0, flashMax = 1, flashColor = '#fff', tauntT = 5;
  var hideHud = false, score = 0, best = 0, keys = {}, last = 0, acc = 0, bgCache = {}, koSlow = 0;
  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }

  // ---------- sound: synthesised punches, kicks, bells and fanfares with WebAudio ----------
  var AC = null, soundOn = true, master = null;
  try { soundOn = localStorage.getItem('pfight-sound') !== '0'; } catch (e) { /* ignore */ }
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
  // filtered noise: low cutoff gives a thump, high cutoff a whoosh or a slap
  function noise(dur, vol, cutoff, delay, sweepTo) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + (delay || 0);
    src.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff || 2000, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    g.gain.value = vol || 0.2; src.connect(f); f.connect(g); g.connect(master); src.start(t0);
  }
  var lastSwing = 0;
  var sfx = {
    swing: function (m) {
      var now = performance.now(); if (now - lastSwing < 60) return; lastSwing = now;
      noise(m === 'kick' || m === 'low' ? 0.16 : 0.1, 0.12, 900, 0, 3500);
    },
    hit: function (dmg) {
      var big = dmg >= 15;
      noise(big ? 0.22 : 0.12, big ? 0.55 : 0.4, big ? 700 : 1100);
      tone(big ? 150 : 210, big ? 0.22 : 0.12, 'sine', big ? 0.35 : 0.25, 45);
      noise(0.04, 0.18, 6000);
      if (big) tone(90, 0.3, 'triangle', 0.15, 40, 0.02);
    },
    block: function () { tone(1250, 0.07, 'square', 0.04); tone(860, 0.12, 'triangle', 0.06); noise(0.05, 0.12, 4500); },
    special: function (kind) {
      if (kind === 'loan' || kind === 'bill' || kind === 'paper') { noise(0.18, 0.12, 5000, 0, 1200); tone(700, 0.12, 'triangle', 0.04, 1100); }
      else if (kind === 'hype') { tone(300, 0.25, 'sawtooth', 0.05, 1400); tone(600, 0.25, 'sine', 0.04, 2400, 0.03); }
      else if (kind === 'key') { tone(1800, 0.08, 'square', 0.03); tone(2400, 0.1, 'square', 0.03, null, 0.07); }
      else { tone(420, 0.18, 'square', 0.04, 900); noise(0.12, 0.1, 2500); }
    },
    cancel: function () { tone(1500, 0.08, 'square', 0.04); tone(1000, 0.14, 'triangle', 0.05, null, 0.05); },
    jump: function () { tone(260, 0.12, 'triangle', 0.05, 520); },
    thud: function () { noise(0.25, 0.5, 300); tone(70, 0.3, 'sine', 0.3, 35); },
    superStart: function () {
      tone(180, 0.7, 'sawtooth', 0.06, 900); noise(0.7, 0.12, 400, 0, 6000);
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.45, 'square', 0.035, null, 0.55 + i * 0.05); });
    },
    ko: function () {
      noise(0.6, 0.6, 500); tone(110, 0.8, 'sine', 0.35, 30);
      [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.22, 'sawtooth', 0.04, null, 0.35 + i * 0.16); });
    },
    bell: function () { [0, 0.18].forEach(function (d) { tone(1320, 0.9, 'sine', 0.09, null, d); tone(1980, 0.6, 'sine', 0.04, null, d); tone(660, 0.9, 'triangle', 0.04, null, d); }); },
    vs: function () { for (var i = 0; i < 10; i++) noise(0.06, 0.2 + i * 0.02, 600, i * 0.07); tone(98, 0.6, 'sawtooth', 0.08, 196, 0.72); noise(0.4, 0.4, 3000, 0.72); },
    time: function () { tone(880, 0.25, 'square', 0.05); tone(660, 0.25, 'square', 0.05, null, 0.25); tone(440, 0.5, 'square', 0.05, null, 0.5); },
    win: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i === 5 ? 0.6 : 0.16, 'square', 0.045, null, i * 0.14); tone(f / 2, i === 5 ? 0.6 : 0.16, 'triangle', 0.05, null, i * 0.14); }); },
    lose: function () { [[311, 0.3], [294, 0.3], [277, 0.3], [262, 0.9]].forEach(function (n, i) { tone(n[0], n[1], 'sawtooth', 0.05, i === 3 ? 200 : n[0] * 0.97, i * 0.32); }); },
    move: function () { tone(660, 0.05, 'square', 0.03); },
    confirm: function () { tone(523, 0.1, 'square', 0.04); tone(784, 0.16, 'square', 0.04, null, 0.08); },
    back: function () { tone(523, 0.08, 'square', 0.035); tone(392, 0.12, 'square', 0.035, null, 0.07); },
    pause: function () { tone(784, 0.08, 'triangle', 0.05); tone(523, 0.1, 'triangle', 0.05, null, 0.08); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('pfight-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = root.hasAttribute('data-embed') ? (on ? '🔊' : '🔇') : (on ? '🔊 Ääni' : '🔇 Ääni'); soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fmt(n) { return Math.round(n).toLocaleString('fi-FI'); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function say(t) { if (msgEl) msgEl.textContent = t; }
  function side() { return SIDES[sideIdx]; }
  function hero() { return side().roster[heroIdx]; }
  function foes() { return side().foes; }
  function flash(color, t) { flashColor = color; flashT = flashMax = t; }
  function speak(f, text) { f.say = { text: text, t: 2.2 }; }
  function loserWord(def) { return def.side === 'young' ? 'LOMAUTETTU!' : 'ELÄKKEELLE!'; }

  function makeFighter(def, x, face, ai) {
    return { def: def, x: x, y: 0, vx: 0, vy: 0, face: face, hp: def.hp, state: 'idle', t: 0, move: null, moveT: 0, hitDone: false,
      meter: 0, cool: 0, anim: Math.random() * 3, ctrl: {}, prev: {}, wins: 0, sup: null, ai: ai ? { t: 0.6, hold: 0, jumpKick: false, lv: AI_LEVELS[0] } : null,
      koT: 0, hurtT: 0, say: null, bounced: false };
  }

  // ---------- game flow ----------
  function newGame() { openSelect(); }
  function openSelect() {
    selStep = 'side'; selT = 15; selLock = 0; selPrev = { left: true, right: true, punch: true, kick: true, up: true };
    setPhase('select', 0); run(); startBtn.textContent = 'Valitse';
    say('Valitse puoli ja taistelija: nuolet vaihtavat, A tai Enter vahvistaa, S palaa. Voit myös napauttaa.');
  }
  function confirmSelect() {
    sfx.confirm();
    if (selStep === 'side') { selStep = 'fighter'; heroIdx = 0; selT = 15; selLock = 0; flash('#fdfefe', 0.15); return; }
    oppIdx = 0; score = 0; flash('#fdfefe', 0.25);
    startMatch();
  }
  function startMatch() {
    p1 = makeFighter(hero(), 180, 1, false);
    p2 = makeFighter(foes()[oppIdx], 460, -1, true);
    p2.ai.lv = AI_LEVELS[oppIdx];
    round = 1; setPhase('vs', 2.8);
    say('Ottelu ' + (oppIdx + 1) + '/3: ' + p1.def.name + ' vastaan ' + p2.def.name + ', ' + p2.def.title + '.');
    run();
  }
  function startRound() {
    [p1, p2].forEach(function (f, i) {
      f.x = i ? 460 : 180; f.y = 0; f.vx = f.vy = 0; f.face = i ? -1 : 1; f.hp = f.def.hp; f.state = 'idle'; f.move = null; f.sup = null; f.cool = 0; f.koT = 0; f.ctrl = {}; f.prev = {};
      f.bounced = false; f.say = null;
      if (f.ai) { f.ai.t = 0.6; f.ai.hold = 0; }
    });
    projectiles = []; sparks = []; floats = []; words = []; bills = []; freeze = 0; superText = null; quote = null; timer = ROUND_TIME;
    hitStop = 0; combo = { who: null, n: 0, t: 0, show: 0 }; tauntT = 6;
    introLine = rnd(INTRO_LINES);
    speak(p2, rnd(p2.def.taunts));
    setPhase('intro', 2.2);
  }
  function setPhase(p, t) {
    phase = p; phaseT = t; hud();
    if (p === 'fight') sfx.bell(); else if (p === 'vs') sfx.vs(); else if (p === 'victory') sfx.win(); else if (p === 'over') sfx.lose();
    else if (p === 'match' && p1 && p1.wins >= 2) sfx.win();
  }
  function run() {
    paused = false; startBtn.textContent = 'Tauko';
    last = performance.now(); acc = 0;
    requestAnimationFrame(loop);
  }

  function endRound(winner, why) {
    var loser = winner === p1 ? p2 : p1;
    if (winner) {
      winner.wins++;
      if (winner === p1) score += 1000 + Math.max(0, p1.hp) * 10 + Math.ceil(timer) * 10 + (p1.hp === p1.def.hp ? 2000 : 0);
      speak(winner, rnd(winner.def.taunts));
    }
    if (why === 'time') sfx.time(); else if (!winner) sfx.time();
    var text = why === 'time' ? 'AIKA LOPPUI!' : winner ? loserWord(loser.def) : 'TASAPELI!';
    var sub = winner && winner.hp === winner.def.hp ? 'TÄYDELLINEN ERÄ!' : why === 'time' ? (winner ? loserWord(loser.def) : '') : '';
    banner = { text: text, sub: sub, color: winner === p1 ? '#f4d03f' : '#ff6b6b' };
    if (loser && loser.state !== 'ko' && winner) { loser.state = 'ko'; loser.koT = 0; loser.vy = 300; loser.y = Math.max(loser.y, 0.01); loser.vx = -loser.face * 120; }
    koSlow = why === 'ko' ? 0.9 : 0; projectiles = [];
    if (winner) { for (var i = 0; i < 50; i++) bills.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vy: 60 + Math.random() * 80, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 6, sway: Math.random() * 6 }); }
    setPhase('ko', 2.8);
  }
  function afterRound() {
    if (p1.wins >= 2 || p2.wins >= 2) {
      var won = p1.wins >= 2;
      quote = { who: won ? p1 : p2, text: rnd((won ? p1 : p2).def.wins) };
      setPhase('match', 3.6);
      return;
    }
    round++; startRound();
  }
  function afterMatch() {
    var won = p1.wins >= 2;
    if (won && oppIdx < 2) { oppIdx++; startMatch(); return; }
    saveBest();
    if (won) {
      setPhase('victory', 0); endT = performance.now();
      say(side().key === 'young'
        ? p1.def.name + ' voitti kaikki kolme. Seuraavana aamuna työeläkemaksu lähti taas palkasta, kuten kaikilta muiltakin. Huoltosuhde voitti, niin kuin aina. Pisteet ' + fmt(score) + '.'
        : p1.def.name + ' voitti kaikki kolme. Seuraavana kuussa eläke tuli tilille, nuorten maksamista maksuista. Huoltosuhde voitti, niin kuin aina. Pisteet ' + fmt(score) + '.');
      startBtn.textContent = 'Uusi peli';
    } else {
      setPhase('over', 0); endT = performance.now();
      say(p2.def.name + ' voitti. Jatka samasta ottelusta, mutta pisteet puolittuvat.');
      startBtn.textContent = 'Jatka';
    }
    hud();
  }
  function saveBest() { if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } } }

  // ---------- update ----------
  function update(dt) {
    effects(dt);
    if (phase === 'select') { updateSelect(dt); return; }
    if (phase === 'vs') { phaseT -= dt; if (phaseT <= 0) startRound(); return; }
    if (phase === 'intro') { phaseT -= dt; idleFighters(dt); if (phaseT <= 0) setPhase('fight', 0); return; }
    if (phase === 'match') { phaseT -= dt; idleFighters(dt); if (phaseT <= 0) afterMatch(); return; }
    if (phase !== 'fight' && phase !== 'ko') return;
    if (freeze > 0) { freeze -= dt; if (freeze <= 0) superText = null; return; }
    if (hitStop > 0) { hitStop -= dt; return; }
    if (phase === 'ko') {
      phaseT -= dt;
      var sdt = koSlow > 0 ? dt * 0.3 : dt; koSlow -= dt;
      p1.ctrl = {}; p2.ctrl = {};
      stepFighter(p1, p2, sdt); stepFighter(p2, p1, sdt); updateProjectiles(sdt);
      [p1, p2].forEach(function (f) { if (f.state !== 'ko' && f.y === 0 && phaseT < 2.0 && f.hp > 0) f.state = 'win'; });
      if (phaseT <= 0) afterRound();
      return;
    }
    timer -= dt;
    tauntT -= dt;
    if (tauntT <= 0) { tauntT = 6 + Math.random() * 5; var tf = rnd([p1, p2]); if (tf.state !== 'ko') speak(tf, rnd(tf.def.taunts)); }
    aiThink(p2, p1, dt);
    p1.ctrl = { left: keys.left, right: keys.right, up: keys.up, down: keys.down, punch: keys.punch, kick: keys.kick, special: keys.special, super: keys.super };
    stepFighter(p1, p2, dt); stepFighter(p2, p1, dt);
    updateProjectiles(dt);
    separate();
    if (p1.hp <= 0 || p2.hp <= 0) endRound(p1.hp <= 0 && p2.hp <= 0 ? null : p1.hp > 0 ? p1 : p2, 'ko');
    else if (timer <= 0) { timer = 0; var a = p1.hp / p1.def.hp, b = p2.hp / p2.def.hp; endRound(a === b ? null : a > b ? p1 : p2, 'time'); }
    hud();
  }
  function updateSelect(dt) {
    var edge = function (k) { return keys[k] && !selPrev[k]; }, n = selStep === 'side' ? 2 : 3;
    selT -= dt;
    if (selLock > 0) { selLock -= dt; if (selLock <= 0) confirmSelect(); }
    else {
      var cur = selStep === 'side' ? sideIdx : heroIdx;
      if (edge('left')) cur = Math.max(0, cur - 1);
      if (edge('right')) cur = Math.min(n - 1, cur + 1);
      if (cur !== (selStep === 'side' ? sideIdx : heroIdx)) sfx.move();
      if (selStep === 'side') sideIdx = cur; else heroIdx = cur;
      if (edge('punch') || selT <= 0) confirmSelect();
      else if (selStep === 'fighter' && (edge('kick') || edge('up'))) { selStep = 'side'; selT = 15; sfx.back(); }
    }
    selPrev = { left: keys.left, right: keys.right, punch: keys.punch, kick: keys.kick, up: keys.up };
    hud();
  }
  function idleFighters(dt) { [p1, p2].forEach(function (f) { f.anim += dt; if (f.state === 'hit' || f.state === 'block') f.state = 'idle'; }); }
  function effects(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    if (flashT > 0) flashT -= dt;
    sparks = sparks.filter(function (s) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; return s.t > 0; });
    floats = floats.filter(function (s) { s.t -= dt; s.y -= 40 * dt; return s.t > 0; });
    words = words.filter(function (w) { w.t -= dt; return w.t > 0; });
    bills = bills.filter(function (b) { b.y += b.vy * dt; b.rot += b.vr * dt; b.sway += dt * 3; return b.y < H + 30; });
    if (combo.t > 0) combo.t -= dt;
    if (combo.show > 0) combo.show -= dt;
    if (p1) [p1, p2].forEach(function (f) { if (f.hpShow == null || f.hpShow < f.hp) f.hpShow = f.hp; else if (f.hpShow > f.hp && f.hurtT <= 0.15) f.hpShow = Math.max(f.hp, f.hpShow - dt * 45); if (f.hurtT > 0) f.hurtT -= dt; if (f.say) { f.say.t -= dt; if (f.say.t <= 0) f.say = null; } });
    // camera: zoom in on the fallen fighter during the slow-motion knockout
    var tz = 1, tx = W / 2, ty = H / 2;
    if (phase === 'ko' && koSlow > 0 && p1) { var l = p1.state === 'ko' ? p1 : p2; tz = 1.3; tx = l.x; ty = FLOOR - 90; }
    var e = Math.min(1, dt * 6);
    cam.z += (tz - cam.z) * e; cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e;
  }

  function pressed(f, b) { return f.ctrl[b] && !f.prev[b]; }
  function stepFighter(f, o, dt) {
    var d = f.def, c = f.ctrl;
    f.anim += dt; f.cool = Math.max(0, f.cool - dt);
    var air = f.y > 0 || f.vy > 0;
    if (f.state === 'ko') { f.koT += dt; }
    else if (f.state === 'win') { /* celebrate */ }
    else {
      if (!air && f.state !== 'attack' && f.state !== 'super') f.face = o.x > f.x ? 1 : -1;
      if (f.state === 'hit' || f.state === 'block') {
        f.t -= dt; if (!air) { f.x += f.vx * dt; f.vx *= Math.exp(-8 * dt); }
        if (f.t <= 0 && !air) f.state = c.down && f.state === 'block' ? 'crouch' : 'idle';
      } else if (f.state === 'attack') advanceMove(f, o, dt);
      else if (f.state === 'super') updateSuper(f, o, dt);
      else if (air) {
        if ((pressed(f, 'kick') || pressed(f, 'punch')) && !f.airAtk) { f.airAtk = true; startMove(f, 'air'); }
      } else {
        var dir = (c.right ? 1 : 0) - (c.left ? 1 : 0);
        if (pressed(f, 'super') && f.meter >= 100) startSuper(f, o);
        else if (pressed(f, 'special') && f.cool <= 0) startMove(f, 'special');
        else if (pressed(f, 'kick')) startMove(f, c.down ? 'low' : 'kick');
        else if (pressed(f, 'punch')) startMove(f, 'punch');
        else if (c.up) { sfx.jump(); f.state = 'jump'; f.vy = d.jump; f.vx = dir * d.speed * 1.1; f.y = 0.01; f.airAtk = false; }
        else if (c.down) f.state = 'crouch';
        else if (dir) { f.state = 'walk'; f.x += dir * d.speed * (dir === f.face ? 1 : 0.75) * dt; }
        else f.state = 'idle';
      }
    }
    // gravity and air movement
    if (f.y > 0 || f.vy > 0) {
      f.y += f.vy * dt; f.vy -= GRAV * dt; f.x += f.vx * dt;
      if (f.y <= 0) {
        if (f.state === 'ko' && !f.bounced) { // one dramatic bounce off the floor
          f.bounced = true; f.y = 0.01; f.vy = 300; f.vx *= 0.6; shake = Math.max(shake, 9); sfx.thud(); burst(f.x, FLOOR - 4, '#d5dbdb', 12);
        } else {
          f.y = 0; f.vy = 0; f.vx = f.state === 'ko' ? f.vx : 0; f.airAtk = false;
          if (f.state === 'jump' || (f.state === 'attack' && f.move === 'air')) { f.state = 'idle'; f.move = null; }
          if (f.state === 'hit') f.t = Math.min(f.t, 0.15);
        }
      }
    } else if (f.state === 'ko') { f.x += f.vx * dt; f.vx *= Math.exp(-5 * dt); }
    f.x = clamp(f.x, 28, W - 28);
    if (f.state === 'ko' && f.y === 0) f.x = f.face > 0 ? Math.max(f.x, 140 * f.def.k) : Math.min(f.x, W - 140 * f.def.k); // keep the fallen body on screen
    f.prev = { left: c.left, right: c.right, up: c.up, down: c.down, punch: c.punch, kick: c.kick, special: c.special, super: c.super };
  }

  function startMove(f, m) { if (m !== 'special') sfx.swing(m); f.state = 'attack'; f.move = m; f.moveT = 0; f.hitDone = false; f.spawned = false; }
  function advanceMove(f, o, dt) {
    var m = MOVES[f.move]; f.moveT += dt;
    if (f.move === 'special') {
      if (!f.spawned && f.moveT >= m.start) { f.spawned = true; spawnSpecial(f); f.cool = 1.2; }
      if (f.moveT >= m.start + m.rec) { f.state = 'idle'; f.move = null; }
      return;
    }
    if (!f.hitDone && f.moveT >= m.start && f.moveT <= m.start + m.active) {
      var reach = m.reach * f.def.k, dx = (o.x - f.x) * f.face, dy = f.move === 'air' ? f.y - o.y : o.y;
      var vertical = f.move === 'air' ? (dy > -30 && dy < 120) : o.y < 70;
      if (dx > -10 && dx < reach + 18 * o.def.k && vertical) { f.hitDone = true; applyHit(f, o, m.dmg, m.push, m.h); }
    }
    if (f.move !== 'air' && f.moveT >= m.start + m.active + m.rec) { f.state = f.ctrl.down ? 'crouch' : 'idle'; f.move = null; }
  }
  function blocking(d, a, h) {
    if (d.y > 0 || !(d.state === 'idle' || d.state === 'walk' || d.state === 'crouch' || d.state === 'block')) return false;
    var away = a.x > d.x ? 'left' : 'right';
    if (!d.ctrl[away]) return false;
    if (h === 'low') return !!d.ctrl.down;
    if (h === 'high') return !d.ctrl.down;
    return true;
  }
  function applyHit(a, d, dmg, push, h) {
    if (d.state === 'ko' || d.hp <= 0) return;
    var sign = d.x >= a.x ? 1 : -1, hx = (a.x + d.x) / 2, hy = FLOOR - Math.max(d.y, 0) - 70 * d.def.k;
    if (blocking(d, a, h)) {
      var chip = Math.max(1, Math.round(dmg * 0.15));
      d.hp -= chip; d.state = 'block'; d.t = 0.18; d.vx = sign * push * 0.6; d.meter = Math.min(100, d.meter + 4);
      burst(hx, hy, '#aed6f1', 7); hitStop = Math.max(hitStop, 0.03); sfx.block();
      if (Math.random() < 0.3) words.push({ x: hx, y: hy - 20, text: 'TORJUTTU!', t: 0.6, max: 0.6, rot: (Math.random() - 0.5) * 0.3, size: 20, color: '#aed6f1' });
    } else {
      sfx.hit(dmg);
      d.hp -= dmg; d.state = 'hit'; d.t = 0.32; d.vx = sign * push; d.move = null; d.sup = null; d.hurtT = 0.12;
      if (d.y > 0) { d.vy = 260; d.vx = sign * push; }
      a.meter = Math.min(100, a.meter + dmg * 1.4); d.meter = Math.min(100, d.meter + dmg * 0.9);
      if (a === p1) score += dmg * 10;
      burst(hx, hy, dmg >= 20 ? '#f4d03f' : '#fdfefe', dmg >= 20 ? 24 : 12);
      floats.push({ x: hx, y: hy - 10, text: '-' + dmg, t: 0.8, color: a === p1 ? '#f4d03f' : '#ff6b6b' });
      words.push({ x: hx + (Math.random() - 0.5) * 40, y: hy - 34, text: Math.random() < 0.65 ? rnd(a.def.words) : rnd(GENERIC_WORDS), t: 0.75, max: 0.75,
        rot: (Math.random() - 0.5) * 0.5, size: Math.min(56, 24 + dmg * 1.3), color: a === p1 ? '#f4d03f' : '#ff6b6b' });
      hitStop = Math.max(hitStop, Math.min(0.18, 0.04 + dmg * 0.006));
      if (combo.who === a && combo.t > 0) combo.n++; else { combo.who = a; combo.n = 1; }
      combo.t = 0.9;
      if (combo.n >= 2) { combo.show = 1.3; if (a === p1) score += combo.n * 50; }
      if (Math.random() < 0.3 || dmg >= 20) speak(d, rnd(d.def.hurt));
      if (dmg >= 20) { shake = 14; flash('#fdfefe', 0.14); } else shake = Math.max(shake, 4);
    }
    if (d.hp <= 0) {
      d.hp = 0; d.state = 'ko'; d.koT = 0; d.vy = 560; d.y = Math.max(d.y, 0.01); d.vx = sign * 260; shake = 16;
      hitStop = 0.28; flash('#fdfefe', 0.3); burst(hx, hy, '#f4d03f', 30); sfx.ko();
    }
  }
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 220; sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0.3 + Math.random() * 0.25, color: color, r: 2 + Math.random() * 3 }); }
  }

  function spawnSpecial(f) {
    var s = f.def.special, n = s.fan || 1; sfx.special(s.kind);
    for (var i = 0; i < n; i++) {
      projectiles.push({ x: f.x + f.face * 34 * f.def.k, y: 72 * f.def.k, vx: f.face * s.speed, vy: n > 1 ? (i - 1) * 70 : 0, owner: f, dmg: s.dmg, kind: s.kind, r: 14, t: 0, h: 'mid' });
    }
  }
  function updateProjectiles(dt) {
    projectiles = projectiles.filter(function (p) {
      p.t += dt; p.x += p.vx * dt; p.y += (p.vy || 0) * dt;
      if (p.x < -60 || p.x > W + 60 || p.y < 5 || p.y > 200) return false;
      for (var i = 0; i < projectiles.length; i++) {
        var q = projectiles[i];
        if (q !== p && q.owner !== p.owner && !q.dead && Math.abs(q.x - p.x) < p.r + q.r && Math.abs(q.y - p.y) < 30 && p.kind !== 'steam' && q.kind !== 'steam') {
          q.dead = true; p.dead = true; sfx.cancel(); burst((p.x + q.x) / 2, FLOOR - p.y, '#f9e79f', 14);
          words.push({ x: (p.x + q.x) / 2, y: FLOOR - p.y - 24, text: 'KUMOTTU!', t: 0.6, max: 0.6, rot: 0, size: 22, color: '#f9e79f' });
        }
      }
      if (p.dead) return false;
      var o = p.owner === p1 ? p2 : p1;
      if (o.state === 'ko') return true;
      var bodyH = (o.state === 'crouch' ? 80 : 120) * o.def.k;
      if (Math.abs(o.x - p.x) < 18 * o.def.k + p.r && p.y > o.y - p.r && p.y < o.y + bodyH + p.r) { applyHit(p.owner, o, p.dmg, p.kind === 'steam' ? 220 : 110, p.h); return false; }
      return true;
    });
  }
  function separate() {
    var dx = p2.x - p1.x, min = 30 * (p1.def.k + p2.def.k);
    if (Math.abs(p1.y - p2.y) > 70) return;
    var charging = function (f) { return f.state === 'super' && f.sup && f.sup.type === 'charge'; };
    if (charging(p1) || charging(p2) || p1.state === 'ko' || p2.state === 'ko') return;
    if (Math.abs(dx) < min) {
      var push = (min - Math.abs(dx)) / 2, s = dx >= 0 ? 1 : -1;
      p1.x -= s * push; p2.x += s * push;
      if (p1.x < 28) { p2.x += 28 - p1.x; p1.x = 28; } if (p2.x < 28) { p1.x += 28 - p2.x; p2.x = 28; }
      if (p1.x > W - 28) { p2.x -= p1.x - (W - 28); p1.x = W - 28; } if (p2.x > W - 28) { p1.x -= p2.x - (W - 28); p2.x = W - 28; }
    }
  }

  // ---------- supers ----------
  function startSuper(f, o) {
    sfx.superStart(); f.meter = 0; f.state = 'super'; f.sup = { type: f.def.super.type, t: 0, hit: false, tick: 0, spawned: false, mark: null };
    freeze = 0.95; superText = { name: f.def.super.name, who: f.def.name, f: f, color: f === p1 ? '#f4d03f' : '#ff6b6b', band: f.def.side === 'young' ? '#1f618d' : '#922b21' };
    flash('#fdfefe', 0.2); speak(f, f.def.super.name + '!');
    if (f === p1) score += 200;
  }
  function updateSuper(f, o, dt) {
    var s = f.sup, dmg = f.def.super.dmg; s.t += dt;
    var end = function () { f.state = 'idle'; f.sup = null; };
    if (s.type === 'flurry') {
      if (s.t > 0.12 && s.t < 0.9) {
        f.x += f.face * 260 * dt; s.tick -= dt;
        if (s.tick <= 0) { s.tick = 0.1; var dx = (o.x - f.x) * f.face; if (dx > -10 && dx < 60 * f.def.k + 30 && o.y < 80) applyHit(f, o, dmg, 30, 'mid'); }
      }
      if (s.t > 1.0) end();
    } else if (s.type === 'beam') {
      if (s.t > 0.35 && s.t < 0.95 && !s.hit && (o.x - f.x) * f.face > 0 && o.y < 140) { s.hit = true; applyHit(f, o, dmg, 240, 'mid'); }
      if (s.t > 1.1) end();
    } else if (s.type === 'wave') {
      if (!s.spawned && s.t > 0.3) { s.spawned = true; projectiles.push({ x: f.x + f.face * 50, y: 70, vx: f.face * 220, vy: 0, owner: f, dmg: dmg, kind: 'steam', r: 42, t: 0, h: 'mid' }); }
      if (s.t > 0.7) end();
    } else if (s.type === 'spikes') {
      if (s.mark == null && s.t > 0.2) s.mark = o.x;
      if (s.t > 0.75 && !s.hit) { s.hit = true; if (Math.abs(o.x - s.mark) < 55 && o.y < 150) applyHit(f, o, dmg, 160, 'mid'); shake = 8; }
      if (s.t > 1.25) end();
    } else if (s.type === 'charge') {
      if (s.t > 0.3 && s.t < 1.6) {
        f.x += f.face * 420 * dt;
        if (!s.hit && Math.abs(o.x - f.x) < 50 * f.def.k && o.y < 55) { s.hit = true; applyHit(f, o, dmg, 320, 'mid'); }
        if (f.x <= 30 || f.x >= W - 30) s.t = Math.max(s.t, 1.6);
      }
      if (s.t > 1.8) end();
    }
  }

  // ---------- computer opponent ----------
  function aiThink(f, o, dt) {
    var a = f.ai, lv = a.lv, c = f.ctrl;
    c.punch = c.kick = c.special = c.super = false;
    var dx = o.x - f.x, dist = Math.abs(dx), toward = dx > 0 ? 'right' : 'left', away = dx > 0 ? 'left' : 'right';
    if (f.y > 0 && a.jumpKick && dist < 110 && f.vy < 150) { c.kick = true; a.jumpKick = false; }
    if (a.hold > 0) { a.hold -= dt; if (a.hold <= 0) { c.left = c.right = c.up = c.down = false; } return; }
    a.t -= dt;
    if (a.t > 0) return;
    a.t = lv.react * (0.6 + Math.random() * 0.8);
    c.left = c.right = c.up = c.down = false;
    if (f.state === 'hit' || f.state === 'ko' || f.state === 'super') return;
    var incoming = projectiles.some(function (p) { return p.owner === o && (f.x - p.x) * p.vx > 0 && Math.abs(p.x - f.x) < 220; });
    var threat = (o.state === 'attack' && o.move !== 'special' && dist < 120) || o.state === 'super';
    if ((incoming || threat) && Math.random() < lv.block) { c[away] = true; if (o.move === 'low') c.down = true; a.hold = 0.35; return; }
    if (incoming && Math.random() < 0.45) { c.up = true; c[toward] = true; a.hold = 0.12; a.jumpKick = true; return; }
    if (f.meter >= 100 && Math.random() < 0.6 && (f.def.super.type !== 'flurry' || dist < 220)) { c.super = true; return; }
    var r = Math.random();
    if (dist > 230) {
      if (f.cool <= 0 && r < 0.25 + 0.35 * lv.aggr) c.special = true; else { c[toward] = true; a.hold = 0.3; }
      return;
    }
    if (dist > 95) {
      if (r < 0.15) { c.up = true; c[toward] = true; a.jumpKick = true; a.hold = 0.1; }
      else if (r < 0.3 && f.cool <= 0) c.special = true;
      else if (r < 0.35 + 0.5 * lv.aggr) { c[toward] = true; a.hold = 0.25; }
      else { c[away] = true; a.hold = 0.2; }
      return;
    }
    if (r < 0.2 + 0.3 * lv.aggr) c.punch = true;
    else if (r < 0.62) c.kick = true;
    else if (r < 0.78) { c.down = true; c.kick = true; }
    else { c[away] = true; a.hold = 0.22; }
  }

  // ---------- drawing: stages ----------
  function stageBg(key) {
    if (bgCache[key]) return bgCache[key];
    var c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; var x = c.getContext('2d'), i, g; x.scale(2, 2);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (key === 'mokki') {
      g = x.createLinearGradient(0, 0, 0, 230); g.addColorStop(0, '#2e4a7d'); g.addColorStop(0.55, '#e59866'); g.addColorStop(1, '#f5cba7'); x.fillStyle = g; x.fillRect(0, 0, W, 230);
      x.fillStyle = '#fdebd0'; x.beginPath(); x.arc(470, 200, 26, 0, Math.PI * 2); x.fill(); // midnight sun
      x.fillStyle = '#1e3b2f'; for (i = 0; i < 40; i++) { var tx = i * 17 - 10, th = 40 + ((i * 37) % 30); x.beginPath(); x.moveTo(tx, 232); x.lineTo(tx + 9, 232 - th); x.lineTo(tx + 18, 232); x.fill(); }
      g = x.createLinearGradient(0, 232, 0, 300); g.addColorStop(0, '#d98c6a'); g.addColorStop(1, '#34587a'); x.fillStyle = g; x.fillRect(0, 232, W, 70);
      x.fillStyle = 'rgba(253,235,208,0.5)'; for (i = 0; i < 6; i++) x.fillRect(450 + (i % 2) * 6, 240 + i * 9, 40 - i * 5, 2);
      x.fillStyle = '#922b21'; x.fillRect(30, 170, 110, 70); x.fillStyle = '#641e16'; x.beginPath(); x.moveTo(20, 172); x.lineTo(85, 130); x.lineTo(150, 172); x.fill(); // sauna
      x.fillStyle = '#fdfefe'; x.fillRect(48, 190, 22, 18); x.fillRect(95, 196, 22, 44); x.fillStyle = '#7b7d7d'; x.fillRect(120, 118, 10, 30);
      x.fillStyle = 'rgba(236,240,241,0.6)'; x.beginPath(); x.arc(126, 108, 8, 0, Math.PI * 2); x.arc(134, 96, 10, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#a0522d'; x.fillRect(0, 300, W, 60); x.fillStyle = '#7e3f1c'; for (i = 0; i < W; i += 40) x.fillRect(i, 300, 2, 60); x.fillRect(0, 300, W, 3);
    } else if (key === 'katto') {
      g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, '#1b2631'); g.addColorStop(1, '#5d6d7e'); x.fillStyle = g; x.fillRect(0, 0, W, 300);
      skyline(x, 300);
      x.strokeStyle = '#f39c12'; x.lineWidth = 3; x.beginPath(); x.moveTo(520, 300); x.lineTo(520, 60); x.lineTo(630, 60); x.moveTo(430, 60); x.lineTo(520, 60); x.stroke(); // crane
      x.fillStyle = '#fdfefe'; x.fillRect(60, 196, 120, 44); x.fillStyle = '#c0392b'; x.font = '900 22px ' + FONT; x.fillText('MYYDÄÄN', 120, 210);
      x.fillStyle = '#1c2833'; x.font = '700 11px ' + FONT; x.fillText('9 800 €/m²', 120, 230); x.fillStyle = '#7f8c8d'; x.fillRect(116, 240, 8, 60);
      x.fillStyle = '#839192'; x.fillRect(0, 300, W, 60); x.fillStyle = '#717d7e'; for (i = 0; i < W; i += 32) x.fillRect(i, 300, 1, 60); x.fillRect(0, 330, W, 1);
      x.fillStyle = '#566573'; x.fillRect(0, 286, W, 14); x.fillStyle = '#abb2b9'; for (i = 0; i < W; i += 20) x.fillRect(i, 260, 3, 26); x.fillRect(0, 258, W, 3); // railing
    } else if (key === 'sali') {
      x.fillStyle = '#7e5109'; x.fillRect(0, 0, W, 300); x.fillStyle = '#6e4508'; for (i = 0; i < W; i += 24) x.fillRect(i, 0, 2, 300);
      x.fillStyle = '#1e8449'; x.fillRect(40, 70, 560, 44); x.fillStyle = '#fdfefe'; x.font = '900 23px ' + FONT;
      x.fillText('SUKUPOLVET YHDESSÄ – KAHVIT KAIKILLE!', 320, 93, 540);
      x.fillStyle = '#fdfefe'; x.fillRect(470, 128, 120, 70); x.fillStyle = '#1c2833'; x.font = '700 10px ' + FONT; x.fillText('ESITYSLISTA', 530, 140);
      x.font = '500 9px ' + FONT; x.textAlign = 'left'; ['1. Indeksi', '2. Nuorten asumiskulut', '3. Kahvi ja pulla', '4. Sukupolvisopimus'].forEach(function (t, j) { x.fillText(t, 478, 156 + j * 11); });
      x.textAlign = 'center';
      for (i = 0; i < 9; i++) { // audience in the back rows
        var ax = 30 + i * 70, ay = 236;
        x.fillStyle = '#5d6d7e'; x.fillRect(ax - 14, ay, 28, 34); x.fillStyle = ['#d5d8dc', '#aab7b8', '#ecf0f1'][i % 3]; x.beginPath(); x.arc(ax, ay - 8, 11, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#f1c9a5'; x.beginPath(); x.arc(ax, ay - 5, 9, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = '#4a235a'; for (i = 0; i < 9; i++) x.fillRect(16 + i * 70, 262, 28, 38);
      x.fillStyle = '#ecf0f1'; x.fillRect(250, 236, 120, 8); x.fillStyle = '#a04000'; x.fillRect(260, 244, 6, 56); x.fillRect(354, 244, 6, 56);
      x.fillStyle = '#c0392b'; x.fillRect(270, 220, 14, 18); x.fillStyle = '#e59866'; [300, 318, 336].forEach(function (bx2) { x.beginPath(); x.ellipse(bx2, 232, 8, 5, 0, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = '#a04000'; x.fillRect(0, 300, W, 60); x.fillStyle = '#873600'; for (i = 0; i < W; i += 28) { x.fillRect(i, 300, 1, 60); } x.fillRect(0, 300, W, 3);
    } else if (key === 'katu') {
      g = x.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#0b1020'); g.addColorStop(1, '#2c2c54'); x.fillStyle = g; x.fillRect(0, 0, W, 300);
      skyline(x, 300);
      x.fillStyle = '#1c1c2e'; x.fillRect(340, 120, 220, 180); // corner shop
      x.shadowColor = '#ff4fa3'; x.shadowBlur = 14; x.fillStyle = '#ff4fa3'; x.font = '900 22px ' + FONT; x.fillText('PIZZA · KEBAB · 24/7', 450, 146, 200); x.shadowBlur = 0;
      x.fillStyle = '#f9e79f'; x.fillRect(360, 180, 80, 60); x.fillRect(460, 180, 80, 60); x.fillStyle = '#1c1c2e'; x.fillRect(398, 180, 4, 60); x.fillRect(498, 180, 4, 60);
      x.strokeStyle = '#7f8c8d'; x.lineWidth = 4; x.beginPath(); x.moveTo(90, 300); x.lineTo(90, 150); x.lineTo(120, 150); x.stroke(); // street lamp
      x.fillStyle = '#f9e79f'; x.beginPath(); x.arc(122, 156, 7, 0, Math.PI * 2); x.fill();
      for (i = 0; i < 3; i++) { var bx = 170 + i * 50; x.strokeStyle = '#bdc3c7'; x.lineWidth = 2; x.beginPath(); x.arc(bx, 286, 10, 0, Math.PI * 2); x.arc(bx + 28, 286, 10, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.moveTo(bx, 286); x.lineTo(bx + 12, 270); x.lineTo(bx + 28, 286); x.stroke(); x.fillStyle = ['#e67e22', '#16a085', '#2980b9'][i]; x.fillRect(bx + 4, 256, 16, 14); }
      x.fillStyle = '#2d3436'; x.fillRect(0, 300, W, 60); x.fillStyle = '#f4d03f'; for (i = 10; i < W; i += 60) x.fillRect(i, 328, 30, 4);
    } else if (key === 'toimisto') {
      x.fillStyle = '#dfe6e9'; x.fillRect(0, 0, W, 300);
      x.fillStyle = '#74b9ff'; x.fillRect(30, 40, 250, 170); x.fillStyle = '#a29bfe'; for (i = 0; i < 6; i++) x.fillRect(40 + i * 40, 120 - (i * 23) % 60, 30, 90 + (i * 23) % 60); // window view
      x.strokeStyle = '#636e72'; x.lineWidth = 6; x.strokeRect(30, 40, 250, 170); x.beginPath(); x.moveTo(155, 40); x.lineTo(155, 210); x.stroke();
      x.fillStyle = '#fdfefe'; x.fillRect(330, 40, 250, 150); x.strokeStyle = '#b2bec3'; x.lineWidth = 3; x.strokeRect(330, 40, 250, 150); // whiteboard
      x.strokeStyle = '#00b894'; x.lineWidth = 4; x.beginPath(); x.moveTo(350, 170); x.lineTo(420, 165); x.lineTo(480, 160); x.quadraticCurveTo(540, 150, 560, 60); x.stroke();
      x.fillStyle = '#d63031'; x.font = '900 18px ' + FONT; x.fillText('MOVE FAST', 420, 70); x.fillStyle = '#2d3436'; x.font = '700 11px ' + FONT; x.fillText('ARR 2027 (toive)', 430, 96);
      x.fillStyle = '#e17055'; x.beginPath(); x.ellipse(90, 290, 40, 24, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = '#6c5ce7'; x.beginPath(); x.ellipse(560, 290, 42, 24, 0, 0, Math.PI * 2); x.fill(); // beanbags
      x.fillStyle = '#00b894'; x.beginPath(); x.arc(300, 230, 22, 0, Math.PI * 2); x.fill(); x.fillStyle = '#b2bec3'; x.fillRect(290, 250, 20, 50); // plant
      x.fillStyle = '#dcc7a1'; x.fillRect(0, 300, W, 60); x.fillStyle = '#c8b28a'; for (i = 0; i < W; i += 48) x.fillRect(i, 300, 1, 60); x.fillRect(0, 300, W, 3);
    } else { // kampus: lecture hall
      x.fillStyle = '#566573'; x.fillRect(0, 0, W, 300);
      x.fillStyle = '#1e5631'; x.fillRect(60, 30, 520, 140); x.strokeStyle = '#7e5109'; x.lineWidth = 8; x.strokeRect(60, 30, 520, 140);
      x.fillStyle = 'rgba(253,254,254,0.9)'; x.font = '600 18px ' + FONT; x.fillText('Huoltosuhde = (lapset + eläkeläiset) / työikäiset', 320, 72, 490);
      x.font = 'italic 500 15px ' + FONT; x.fillText('Tentti ensi viikolla. Kaikki tulee.', 320, 108);
      x.font = '700 13px ' + FONT; x.fillText('∴ sinä maksat', 470, 142);
      for (var row = 0; row < 2; row++) for (i = 0; i < 8; i++) { // students behind desks
        var sx = 40 + i * 80 + row * 30, sy = 206 + row * 40;
        x.fillStyle = ['#f5cba7', '#e0ac69', '#f1c27d', '#c68642'][(i + row) % 4]; x.beginPath(); x.arc(sx, sy, 10, 0, Math.PI * 2); x.fill();
        x.fillStyle = ['#f4d03f', '#1c2833', '#6e2c00', '#d35400'][(i * 3 + row) % 4]; x.beginPath(); x.arc(sx, sy - 4, 10, Math.PI, 2 * Math.PI); x.fill();
        x.fillStyle = '#7e5109'; x.fillRect(sx - 30, sy + 12, 60, 14); x.fillStyle = '#b2bec3'; x.fillRect(sx - 10, sy + 2, 20, 11);
      }
      x.fillStyle = '#7f8c8d'; x.fillRect(0, 300, W, 60); x.fillStyle = '#707b7c'; for (i = 0; i < W; i += 40) x.fillRect(i, 300, 1, 60); x.fillRect(0, 300, W, 3);
    }
    // lighting: a soft spotlight on the fighting area, a darker floor edge and a vignette
    g = x.createRadialGradient(W / 2, 250, 20, W / 2, 250, 340); g.addColorStop(0, 'rgba(255,244,214,0.16)'); g.addColorStop(1, 'rgba(255,244,214,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createLinearGradient(0, 300, 0, H); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.08, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
    x.fillStyle = g; x.fillRect(0, 300, W, H - 300);
    g = x.createLinearGradient(0, 240, 0, 300); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
    x.fillStyle = g; x.fillRect(0, 240, W, 60);
    g = x.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, 430); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    bgCache[key] = c; return c;
  }
  function skyline(x, base) {
    for (var i = 0; i < 14; i++) {
      var bw = 40 + (i * 13) % 30, bh = 90 + (i * 53) % 120, bx = i * 48 - 10;
      x.fillStyle = i % 2 ? '#212f3c' : '#283747'; x.fillRect(bx, base - bh, bw, bh);
      x.fillStyle = 'rgba(247,220,111,0.75)'; for (var wy = base - bh + 8; wy < base - 10; wy += 14) for (var wx = bx + 5; wx < bx + bw - 6; wx += 10) if ((wx * 7 + wy * 3) % 5 < 2) x.fillRect(wx, wy, 5, 7);
    }
  }

  // ---------- drawing: fighters ----------
  function basePose() {
    return { hip: [0, -50], sh: [2, -90], head: [4, -108], fF: [12, 0], kF: [16, -25], fB: [-12, 0], kB: [-6, -26], eF: [16, -74], hF: [24, -92], eB: [6, -72], hB: [16, -86] };
  }
  function shift(P, keysList, dx, dy) { keysList.forEach(function (k) { P[k] = [P[k][0] + dx, P[k][1] + dy]; }); }
  var UPPER = ['sh', 'head', 'eF', 'hF', 'eB', 'hB'];
  function crouchPose(P) {
    P.hip = [0, -30]; shift(P, UPPER, 4, -P.sh[1] - 66); P.kF = [22, -18]; P.kB = [0, -20]; P.fF = [14, 0]; P.fB = [-16, 0];
  }
  function pose(f) {
    var P = basePose(), s = f.state, t = f.anim, m = f.move ? MOVES[f.move] : null, e;
    var bob = Math.sin(t * 5) * 1.5;
    if (m && s === 'attack') {
      var mt = f.moveT, st = m.start, ac = st + m.active;
      e = mt < st ? mt / st * 0.3 : mt < ac ? 1 : Math.max(0, 1 - (mt - ac) / Math.max(0.01, m.rec));
    }
    if (s === 'idle') shift(P, UPPER, 0, bob);
    else if (s === 'walk') {
      var ph = f.x * 0.09, sw = Math.sin(ph) * 10;
      P.fF = [12 + sw, -Math.max(0, Math.cos(ph)) * 6]; P.kF = [16 + sw * 0.6, -26]; P.fB = [-12 - sw, -Math.max(0, -Math.cos(ph)) * 6]; P.kB = [-6 - sw * 0.6, -26];
      shift(P, UPPER, 0, Math.abs(Math.sin(ph)) * -2);
    } else if (s === 'crouch') crouchPose(P);
    else if (s === 'jump') { P.kF = [18, -42]; P.kB = [-2, -38]; P.fF = [6, -22]; P.fB = [-14, -22]; }
    else if (s === 'attack' && f.move === 'punch') { P.hF = [lerp(24, 54, e), -92]; P.eF = [lerp(16, 34, e), -88]; shift(P, ['sh', 'head'], e * 4, 0); }
    else if (s === 'attack' && f.move === 'kick') { P.fF = [lerp(12, 70, e), lerp(0, -66, e)]; P.kF = [lerp(16, 36, e), lerp(-25, -56, e)]; shift(P, UPPER, -e * 8, e * 2); }
    else if (s === 'attack' && f.move === 'low') { crouchPose(P); P.fF = [lerp(14, 74, e), -6]; P.kF = [lerp(22, 36, e), -16]; }
    else if (s === 'attack' && f.move === 'air') { P.kF = [24, -46]; P.fF = [lerp(10, 50, e), lerp(-22, -40, e)]; P.kB = [-2, -38]; P.fB = [-14, -22]; }
    else if (s === 'attack' && f.move === 'special') { var sp = f.moveT < MOVES.special.start ? 0.2 : 1; P.hF = [lerp(10, 40, sp), -84]; P.eF = [lerp(8, 24, sp), -82]; P.hB = [lerp(4, 34, sp), -80]; P.eB = [lerp(2, 18, sp), -78]; }
    else if (s === 'hit') { shift(P, UPPER, -10, 2); P.head = [P.head[0] - 4, P.head[1]]; P.hF = [-6, -98]; P.hB = [-20, -80]; P.eF = [2, -84]; P.eB = [-10, -76]; }
    else if (s === 'block') { if (f.ctrl.down) crouchPose(P); P.hF = [20, P.sh[1] - 10]; P.eF = [16, P.sh[1] + 8]; P.hB = [18, P.sh[1] + 4]; P.eB = [10, P.sh[1] + 16]; }
    else if (s === 'win') { P.hF = [12, -136 + Math.sin(t * 8) * 4]; P.eF = [10, -114]; shift(P, ['sh', 'head'], 0, bob); }
    else if (s === 'super' && f.sup) {
      var ty = f.sup.type;
      if (ty === 'flurry') { var on = Math.sin(f.sup.t * 60) > 0; P.hF = [on ? 54 : 24, -92]; P.hB = [on ? 22 : 50, -88]; P.eF = [on ? 34 : 16, -88]; P.eB = [on ? 10 : 30, -84]; shift(P, UPPER, 8, 0); }
      else if (ty === 'beam') { P.hF = [46, -86]; P.hB = [42, -82]; P.eF = [26, -84]; P.eB = [22, -80]; }
      else if (ty === 'wave') { var w = Math.min(1, f.sup.t / 0.3); P.hF = [lerp(-4, 40, w), lerp(-130, -96, w)]; P.eF = [lerp(0, 24, w), -110]; }
      else if (ty === 'spikes') { P.hF = [20, -140]; P.eF = [16, -116]; }
      else { shift(P, UPPER, 14, 6); P.hF = [44, -70]; P.hB = [40, -66]; P.eF = [30, -78]; P.eB = [26, -74]; P.fF = [18 + Math.sin(t * 20) * 8, 0]; P.fB = [-14 - Math.sin(t * 20) * 8, 0]; }
    }
    return P;
  }
  var OL = '#141a22';
  function limb(a, b, c, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  // a limb with a dark outline and a soft highlight along its top edge
  function limbO(a, b, c, w, col) {
    limb(a, b, c, w + 4, OL); limb(a, b, c, w, col);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = w * 0.32; ctx.beginPath();
    ctx.moveTo(a[0] + 1, a[1] - w * 0.22); ctx.lineTo(b[0] + 1, b[1] - w * 0.22); ctx.lineTo(c[0] + 1, c[1] - w * 0.22); ctx.stroke();
  }
  function fist(p, r, skin) {
    dot(p, r + 2, OL); dot(p, r, skin);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(p[0] + 1, p[1] - r * 0.35, r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  function drawFighter(f, noShadow) {
    var d = f.def, P = pose(f);
    ctx.save();
    if (!noShadow) {
      var sr = 30 * d.k * Math.max(0.5, 1 - f.y / 300), sg = ctx.createRadialGradient(f.x, FLOOR + 2, 0, f.x, FLOOR + 2, sr);
      sg.addColorStop(0, 'rgba(0,0,0,0.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(f.x, FLOOR + 2, sr, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.translate(f.x, FLOOR - f.y);
    if (f.state === 'ko') {
      if (f.y > 0.5) { ctx.translate(0, -60 * d.k); ctx.rotate(-f.face * f.koT * 11); ctx.translate(0, 60 * d.k); } // spinning through the air
      else { ctx.rotate(-f.face * Math.PI / 2); ctx.translate(0, 8); }
    }
    ctx.scale(f.face * d.k, d.k);
    if (f.hurtT > 0) ctx.globalAlpha = 0.75;
    // back arm and back leg in a darker shade
    limbO(P.sh, P.eB, P.hB, 10, shade(d.top, 0.75)); fist(P.hB, 5.5, shade(d.skin, 0.9));
    limbO(P.hip, P.kB, P.fB, 13, shade(d.pants, 0.75)); shoe(P.fB, shade(d.shoes, 0.85));
    // torso with side lighting
    var tg = ctx.createLinearGradient(P.sh[0] - d.torso / 2, 0, P.sh[0] + d.torso / 2, 0);
    tg.addColorStop(0, shade(d.top, 0.68)); tg.addColorStop(0.55, d.top); tg.addColorStop(1, shade(d.top, 1.18));
    ctx.lineCap = 'round';
    ctx.strokeStyle = OL; ctx.lineWidth = d.torso + 4; ctx.beginPath(); ctx.moveTo(P.hip[0], P.hip[1] - 6); ctx.lineTo(P.sh[0], P.sh[1] + 4); ctx.stroke();
    ctx.strokeStyle = tg; ctx.lineWidth = d.torso; ctx.beginPath(); ctx.moveTo(P.hip[0], P.hip[1] - 6); ctx.lineTo(P.sh[0], P.sh[1] + 4); ctx.stroke();
    ctx.fillStyle = OL; ctx.beginPath(); ctx.ellipse(P.hip[0], P.hip[1], d.torso / 2 + 3, 11, 0, 0, Math.PI * 2); ctx.fill();
    var pg = ctx.createLinearGradient(0, P.hip[1] - 9, 0, P.hip[1] + 9); pg.addColorStop(0, shade(d.pants, 1.15)); pg.addColorStop(1, shade(d.pants, 0.8));
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(P.hip[0], P.hip[1], d.torso / 2 + 1, 9, 0, 0, Math.PI * 2); ctx.fill();
    limbO(P.hip, P.kF, P.fF, 13, d.pants); shoe(P.fF, d.shoes);
    // head: outline, shaded skin, ear, nose and face
    var h = P.head;
    dot(h, 15, OL);
    var hg = ctx.createRadialGradient(h[0] + 5, h[1] - 5, 2, h[0], h[1], 14);
    hg.addColorStop(0, shade(d.skin, 1.08)); hg.addColorStop(0.6, d.skin); hg.addColorStop(1, shade(d.skin, 0.8));
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(h[0], h[1], 13, 0, Math.PI * 2); ctx.fill();
    dot([h[0] + 13, h[1] + 1], 3.6, OL); dot([h[0] + 12.6, h[1] + 1], 2.6, d.skin); // nose
    dot([h[0] - 3, h[1] + 1], 4.4, OL); dot([h[0] - 3, h[1] + 1], 3.2, shade(d.skin, 0.88)); // ear
    if (!d.mutant && !d.bald) {
      ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(h[0] - 2, h[1] - 3, 14.6, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
      var hairG = ctx.createLinearGradient(0, h[1] - 16, 0, h[1] - 3); hairG.addColorStop(0, shade(d.hair, 1.2)); hairG.addColorStop(1, d.hair);
      ctx.fillStyle = hairG; ctx.beginPath(); ctx.arc(h[0] - 2, h[1] - 3, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    }
    var ko = f.state === 'ko', hurt = f.state === 'hit', angry = f.state === 'attack' || f.state === 'super';
    ctx.fillStyle = 'rgba(231,76,60,0.22)'; ctx.beginPath(); ctx.arc(h[0] + 5, h[1] + 5, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = OL;
    if (ko) { ctx.font = '900 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('×', h[0] + 7, h[1] - 1); }
    else if (hurt) { ctx.fillRect(h[0] + 3.5, h[1] - 2, 6, 1.8); }
    else {
      ctx.fillStyle = '#fdfefe'; ctx.beginPath(); ctx.ellipse(h[0] + 7, h[1] - 1, 2.6, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(h[0] + 8, h[1] - 0.6, 1.6, 0, Math.PI * 2); ctx.fill();
    }
    if (!ko) { // eyebrow
      ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath();
      if (angry) { ctx.moveTo(h[0] + 3.5, h[1] - 6.5); ctx.lineTo(h[0] + 10, h[1] - 4); }
      else if (hurt) { ctx.moveTo(h[0] + 3.5, h[1] - 4.5); ctx.lineTo(h[0] + 10, h[1] - 7); }
      else { ctx.moveTo(h[0] + 4, h[1] - 5.5); ctx.lineTo(h[0] + 10, h[1] - 6); }
      ctx.stroke();
    }
    if (d.mutant) { ctx.beginPath(); ctx.arc(h[0], h[1] - 1, 1.8, 0, Math.PI * 2); ctx.fill(); }
    var shout = angry || f.state === 'win' || hurt;
    if (d.smile && !shout && !ko) { ctx.strokeStyle = '#922b21'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(h[0] + 6, h[1] + 3, 4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
    else if (shout) { ctx.fillStyle = '#5b1a14'; rr(h[0] + 3.5, h[1] + 4, 7.5, 5, 2); ctx.fill(); ctx.fillStyle = '#fdfefe'; ctx.fillRect(h[0] + 4.5, h[1] + 4, 5.5, 1.3); }
    else { ctx.fillStyle = '#922b21'; ctx.fillRect(h[0] + 4, h[1] + 5, 5, 1.6); }
    if (d.extra) d.extra(P);
    limbO(P.sh, P.eF, P.hF, 10, d.top); fist(P.hF, 6, d.skin);
    if (f.state === 'super' && f.sup && f.sup.type === 'charge') drawRollator();
    ctx.restore();
  }
  // draws a fighter standing at (x, y) in screen space, used by the select and cut-in screens
  function drawFigure(def, x, y, scale, face, state, anim) {
    var f = makeFighter(def, 0, face, false); f.y = FLOOR; f.state = state; f.anim = anim;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale); drawFighter(f, true); ctx.restore();
  }
  function dot(p, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill(); }
  function shoe(p, col) { ctx.fillStyle = OL; rr(p[0] - 9, p[1] - 7, 21, 11, 4); ctx.fill(); ctx.fillStyle = col; rr(p[0] - 7, p[1] - 5, 17, 7, 3); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(p[0] - 7, p[1], 17, 2); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(p[0] - 4, p[1] - 4, 8, 1.4); }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + Math.min(255, Math.round(r * f)) + ',' + Math.min(255, Math.round(g * f)) + ',' + Math.min(255, Math.round(b * f)) + ')';
  }
  function drawRollator() {
    ctx.strokeStyle = '#a6acaf'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(40, -72); ctx.lineTo(70, -72); ctx.lineTo(74, -4); ctx.moveTo(44, -72); ctx.lineTo(46, -4); ctx.moveTo(46, -36); ctx.lineTo(72, -36); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(48, -50, 22, 12);
    dot([46, -3], 4, '#1c2833'); dot([74, -3], 4, '#1c2833');
  }

  function drawProjectile(p) {
    var x = p.x, y = FLOOR - p.y, spin = p.t * 12;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(253,254,254,0.25)'; ctx.beginPath(); ctx.ellipse(-Math.sign(p.vx) * 22, 0, 22, 8, 0, 0, Math.PI * 2); ctx.fill(); // speed trail
    if (p.kind === 'box') { ctx.rotate(spin * 0.5); ctx.fillStyle = '#e67e22'; ctx.fillRect(-12, -12, 24, 24); ctx.fillStyle = '#fff'; ctx.font = '800 6px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KEIKKA', 0, 0.5); }
    else if (p.kind === 'hype') {
      var g = ctx.createRadialGradient(0, 0, 2, 0, 0, 18); g.addColorStop(0, '#fdfefe'); g.addColorStop(0.4, '#5dade2'); g.addColorStop(1, 'rgba(93,173,226,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b4f72'; ctx.font = '900 7px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HYPE', 0, 0.5);
    } else if (p.kind === 'key') { ctx.rotate(spin); ctx.strokeStyle = '#f4d03f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, 0, 5, 0, Math.PI * 2); ctx.moveTo(-1, 0); ctx.lineTo(12, 0); ctx.moveTo(8, 0); ctx.lineTo(8, 5); ctx.moveTo(12, 0); ctx.lineTo(12, 5); ctx.stroke(); }
    else if (p.kind === 'bill') { ctx.rotate(Math.sin(spin) * 0.3); ctx.fillStyle = '#f5b7b1'; ctx.fillRect(-11, -14, 22, 28); ctx.fillStyle = '#922b21'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, -2); ctx.font = '700 5px ' + FONT; ctx.fillText('VUOKRA', 0, 9); }
    else if (p.kind === 'loan') { ctx.rotate(Math.sin(spin) * 0.3); ctx.fillStyle = '#d6eaf8'; ctx.fillRect(-14, -11, 28, 22); ctx.fillStyle = '#1b4f72'; ctx.font = '800 6px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LAINA', 0, -4); ctx.font = '900 7px ' + FONT; ctx.fillText('30 000 €', 0, 5); }
    else if (p.kind === 'paper') { ctx.rotate(Math.sin(spin) * 0.4); ctx.fillStyle = '#fdfefe'; ctx.fillRect(-10, -13, 20, 26); ctx.fillStyle = '#aab7b8'; for (var i = 0; i < 4; i++) ctx.fillRect(-7, -7 + i * 5, 14, 1.5); ctx.fillStyle = '#922b21'; ctx.font = '800 4.5px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('LAUSUNTO', 0, -9); }
    else if (p.kind === 'steam') {
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#ecf0f1';
      for (var j = 0; j < 7; j++) { ctx.beginPath(); ctx.arc(Math.cos(j * 1.3 + spin * 0.3) * 22, Math.sin(j * 1.7 + spin * 0.2) * 26, 18 + (j % 3) * 4, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1; ctx.fillStyle = '#5d6d7e'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('LÖYLY!', 0, 0);
    }
    ctx.restore();
  }
  function drawSuperFx(f) {
    if (f.state !== 'super' || !f.sup) return;
    var s = f.sup, k = f.def.k;
    if (s.type === 'beam' && s.t > 0.35 && s.t < 0.95) {
      var x0 = f.x + f.face * 46 * k, x1 = f.face > 0 ? W + 100 : -100, y = FLOOR - f.y - 86 * k, a = 0.6 + Math.sin(s.t * 50) * 0.2;
      ctx.fillStyle = 'rgba(93,173,226,' + a + ')'; ctx.fillRect(Math.min(x0, x1), y - 24, Math.abs(x1 - x0), 48);
      ctx.fillStyle = 'rgba(253,254,254,0.9)'; ctx.fillRect(Math.min(x0, x1), y - 9, Math.abs(x1 - x0), 18);
      ctx.fillStyle = '#1b4f72'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var bx = x0 + f.face * 40; f.face > 0 ? bx < W : bx > 0; bx += f.face * 90) ctx.fillText('EXIT €€€', bx, y + 0.5);
    }
    if (s.type === 'spikes' && s.mark != null) {
      if (s.t < 0.75) { ctx.fillStyle = 'rgba(231,76,60,' + (0.3 + Math.sin(s.t * 30) * 0.2) + ')'; ctx.beginPath(); ctx.ellipse(s.mark, FLOOR + 2, 50, 8, 0, 0, Math.PI * 2); ctx.fill(); }
      else if (s.t < 1.25) {
        var hgt = Math.min(1, (s.t - 0.75) / 0.12) * 190;
        if (f.def.super.style === 'stack') { // a towering pile of thesis drafts
          for (var p = 0; p * 12 < hgt; p++) { ctx.fillStyle = p % 2 ? '#fdfefe' : '#eaeded'; ctx.fillRect(s.mark - 34 + Math.sin(p) * 4, FLOOR - 12 - p * 12, 68, 11); }
          ctx.fillStyle = '#1c2833'; ctx.font = '900 13px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('GRADU v47 FINAL', s.mark, FLOOR - hgt - 8);
        } else {
          ctx.fillStyle = '#27ae60'; ctx.beginPath(); ctx.moveTo(s.mark - 18, FLOOR); ctx.lineTo(s.mark - 18, FLOOR - hgt + 30); ctx.lineTo(s.mark - 40, FLOOR - hgt + 30); ctx.lineTo(s.mark, FLOOR - hgt); ctx.lineTo(s.mark + 40, FLOOR - hgt + 30); ctx.lineTo(s.mark + 18, FLOOR - hgt + 30); ctx.lineTo(s.mark + 18, FLOOR); ctx.fill();
          ctx.fillStyle = '#fdfefe'; ctx.font = '900 11px ' + FONT; ctx.textAlign = 'center'; ctx.save(); ctx.translate(s.mark, FLOOR - hgt / 2 + 10); ctx.rotate(-Math.PI / 2); ctx.fillText('€/m² ↑', 0, 4); ctx.restore();
        }
      }
    }
    if ((s.type === 'flurry' && s.t > 0.12 && s.t < 0.9) || (s.type === 'charge' && s.t > 0.3 && s.t < 1.6)) {
      ctx.strokeStyle = 'rgba(253,254,254,0.7)'; ctx.lineWidth = 2;
      for (var i = 0; i < 6; i++) { var ly = FLOOR - 20 - i * 24 * k; ctx.beginPath(); ctx.moveTo(f.x - f.face * 40 * k, ly); ctx.lineTo(f.x - f.face * (90 + (i % 3) * 20) * k, ly); ctx.stroke(); }
    }
  }
  function drawBubble(f) {
    if (!f.say) return;
    var text = f.say.text, x = f.x, y = FLOOR - f.y - 140 * f.def.k;
    ctx.font = '800 12px ' + FONT; var w = Math.min(260, ctx.measureText(text).width + 16), bx = clamp(x - w / 2, 6, W - w - 6), by = Math.max(54, y - 24);
    ctx.globalAlpha = Math.min(1, f.say.t * 4);
    ctx.fillStyle = '#fdfefe'; rr(bx, by, w, 22, 8); ctx.fill(); ctx.strokeStyle = '#17202a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(clamp(x, bx + 10, bx + w - 10) - 5, by + 22); ctx.lineTo(clamp(x, bx + 10, bx + w - 10), by + 31); ctx.lineTo(clamp(x, bx + 10, bx + w - 10) + 5, by + 22); ctx.fillStyle = '#fdfefe'; ctx.fill();
    ctx.fillStyle = '#17202a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, bx + w / 2, by + 11.5, w - 10);
    ctx.globalAlpha = 1;
  }
  function drawWord(w) {
    var age = w.max - w.t, s = age < 0.1 ? 2 - age * 10 : 1;
    ctx.save(); ctx.globalAlpha = Math.min(1, w.t * 3); ctx.translate(w.x, w.y - age * 30); ctx.rotate(w.rot); ctx.scale(s, s);
    ctx.font = 'italic 900 ' + w.size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(4, w.size / 6); ctx.strokeStyle = '#17202a'; ctx.lineJoin = 'round'; ctx.strokeText(w.text, 0, 0);
    ctx.fillStyle = w.color; ctx.fillText(w.text, 0, 0);
    ctx.restore();
  }

  // ---------- drawing: hud and overlays ----------
  function drawHud() {
    [p1, p2].forEach(function (f, i) {
      var w = 250, x0 = i ? W - 16 - w : 16, y0 = 14, frac = Math.max(0, f.hp / f.def.hp), lag = Math.max(frac, (f.hpShow == null ? f.hp : f.hpShow) / f.def.hp);
      var bar = function (fr, fill) { if (fr <= 0) return; ctx.fillStyle = fill; if (i) ctx.fillRect(x0 + w * (1 - fr), y0, w * fr, 16); else ctx.fillRect(x0, y0, w * fr, 16); };
      ctx.fillStyle = OL; rr(x0 - 4, y0 - 4, w + 8, 24, 6); ctx.fill();
      ctx.fillStyle = '#3b0f0b'; ctx.fillRect(x0, y0, w, 16);
      bar(lag, '#e74c3c');
      var hg2 = ctx.createLinearGradient(0, y0, 0, y0 + 16);
      if (frac > 0.3) { hg2.addColorStop(0, '#fff3a6'); hg2.addColorStop(0.45, '#f4d03f'); hg2.addColorStop(1, '#d68910'); }
      else { var blink = Math.sin(performance.now() / 80) > 0; hg2.addColorStop(0, blink ? '#ff9f8f' : '#ffd08a'); hg2.addColorStop(1, blink ? '#c0392b' : '#e67e22'); }
      bar(frac, hg2);
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x0, y0 + 1, w, 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, 15);
      ctx.fillStyle = f.def.side === 'young' ? '#2e86c1' : '#c0392b'; rr(i ? W - 16 - 6 : 16, 34, 6, 18, 2); ctx.fill();
      ctx.fillStyle = '#fdfefe'; ctx.font = '800 12px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = i ? 'right' : 'left';
      ctx.lineWidth = 3; ctx.strokeStyle = OL; ctx.strokeText(f.def.name.toUpperCase() + (i ? '' : ' (SINÄ)'), i ? W - 26 : 26, 44);
      ctx.fillText(f.def.name.toUpperCase() + (i ? '' : ' (SINÄ)'), i ? W - 26 : 26, 44);
      for (var r = 0; r < 2; r++) { ctx.fillStyle = r < f.wins ? '#f4d03f' : 'rgba(253,254,254,0.25)'; ctx.beginPath(); ctx.arc(i ? W - 290 + r * 14 : 284 - r * 14, 44, 5, 0, Math.PI * 2); ctx.fill(); }
      var mw = 150, mx = i ? W - 16 - mw : 16, my = H - 22, full = f.meter >= 100;
      ctx.fillStyle = 'rgba(23,32,42,0.8)'; rr(mx - 3, my - 3, mw + 6, 14, 4); ctx.fill();
      var mg = ctx.createLinearGradient(0, my, 0, my + 8); mg.addColorStop(0, full ? (Math.sin(performance.now() / 90) > 0 ? '#aed6f1' : '#fff3a6') : '#7fb3d5'); mg.addColorStop(1, full ? '#f39c12' : '#1f618d'); ctx.fillStyle = mg;
      if (i) ctx.fillRect(mx + mw * (1 - f.meter / 100), my, mw * f.meter / 100, 8); else ctx.fillRect(mx, my, mw * f.meter / 100, 8);
      ctx.fillStyle = '#fdfefe'; ctx.font = '800 9px ' + FONT; ctx.textAlign = i ? 'right' : 'left';
      ctx.fillText(full ? (i ? 'SUPER!' : 'SUPER VALMIS (F)') : 'INDEKSI', i ? mx - 8 : mx + mw + 8, my + 4.5);
    });
    ctx.fillStyle = OL; rr(W / 2 - 27, 6, 54, 40, 8); ctx.fill(); var tg2 = ctx.createLinearGradient(0, 9, 0, 43); tg2.addColorStop(0, '#34495e'); tg2.addColorStop(1, '#17202a'); ctx.fillStyle = tg2; rr(W / 2 - 24, 9, 48, 34, 6); ctx.fill();
    ctx.fillStyle = timer < 10 ? '#e74c3c' : '#fdfefe'; ctx.font = '900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(timer)), W / 2, 27);
    if (combo.show > 0 && combo.n >= 2) {
      var left = combo.who === p1, cx = left ? 90 : W - 90, age = 1.3 - combo.show, s = age < 0.1 ? 1.6 - age * 6 : 1;
      ctx.save(); ctx.globalAlpha = Math.min(1, combo.show * 3); ctx.translate(cx, 84); ctx.rotate(left ? -0.08 : 0.08); ctx.scale(s, s);
      ctx.font = 'italic 900 26px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 5; ctx.strokeStyle = '#17202a';
      var t1 = combo.n + ' OSUMAA!'; ctx.strokeText(t1, 0, 0); ctx.fillStyle = left ? '#f4d03f' : '#ff6b6b'; ctx.fillText(t1, 0, 0);
      var t2 = COMBO_NAMES[Math.min(combo.n, COMBO_NAMES.length - 1)]; ctx.font = 'italic 900 14px ' + FONT; ctx.lineWidth = 4; ctx.strokeText(t2, 0, 22); ctx.fillStyle = '#fdfefe'; ctx.fillText(t2, 0, 22);
      ctx.restore();
    }
  }
  function bigText(t, y, size, color, scale, rot) {
    ctx.save(); ctx.translate(W / 2, y); if (rot) ctx.rotate(rot); if (scale) ctx.scale(scale, scale);
    ctx.font = 'italic 900 ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(4, size / 6); ctx.strokeStyle = '#17202a'; ctx.lineJoin = 'round'; ctx.strokeText(t, 0, 0, W - 20);
    ctx.fillStyle = color; ctx.fillText(t, 0, 0, W - 20);
    ctx.restore();
  }
  function pop(age) { return age < 0.16 ? 2.6 - age / 0.16 * 1.6 : 1 + Math.max(0, 0.06 - (age - 0.16) * 0.3); }
  function stripes(t, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 18;
    for (var i = -2; i < 14; i++) { var x = ((i * 70 + t * 120) % 980) - 200; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x + 200, H + 10); ctx.stroke(); }
  }

  function drawSelect() {
    var t = performance.now() / 1000;
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#17202a'); g.addColorStop(1, '#4a235a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    stripes(t, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = 'rgba(23,32,42,0.9)'; rr(W - 62, 10, 50, 40, 8); ctx.fill();
    ctx.fillStyle = selT < 5 ? '#e74c3c' : '#fdfefe'; ctx.font = '900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(Math.max(0, Math.ceil(selT))), W - 37, 31);
    if (selStep === 'side') {
      bigText('VALITSE PUOLESI', 32, 30, '#f4d03f');
      SIDES.forEach(function (sd, i) {
        var sel = i === sideIdx, x0 = i ? 326 : 14, y0 = 60, w = 300, h = 270, pulse = sel ? 1 + Math.sin(t * 6) * 0.015 : 1;
        ctx.save(); ctx.translate(x0 + w / 2, y0 + h / 2); ctx.scale(pulse, pulse); ctx.translate(-w / 2, -h / 2);
        ctx.fillStyle = sd.color; rr(0, 0, w, h, 14); ctx.fill();
        ctx.save(); rr(0, 0, w, h, 14); ctx.clip(); stripes(t + i, 'rgba(255,255,255,0.06)'); ctx.restore();
        sd.roster.forEach(function (d, j) { drawFigure(d, 60 + j * 90, 196, 0.72 * Math.min(1, 1.25 / d.k), 1 - 2 * i, sel ? 'win' : 'idle', t + j); });
        ctx.fillStyle = 'rgba(23,32,42,0.75)'; ctx.fillRect(0, 206, w, 64);
        ctx.font = 'italic 900 24px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 5; ctx.strokeStyle = '#17202a';
        ctx.strokeText(sd.name, w / 2, 228, w - 20); ctx.fillStyle = sel ? '#f4d03f' : '#fdfefe'; ctx.fillText(sd.name, w / 2, 228, w - 20);
        ctx.fillStyle = '#eaf2f8'; ctx.font = '600 13px ' + FONT; ctx.fillText(sd.tag, w / 2, 254, w - 20);
        if (sel) { ctx.strokeStyle = '#f4d03f'; ctx.lineWidth = 5; ctx.shadowColor = '#f4d03f'; ctx.shadowBlur = 18; rr(0, 0, w, h, 14); ctx.stroke(); ctx.shadowBlur = 0; }
        else { ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(0, 0, w, h, 14); ctx.fill(); }
        ctx.restore();
      });
    } else {
      bigText('VALITSE TAISTELIJA', 32, 30, '#f4d03f');
      side().roster.forEach(function (d, i) {
        var sel = i === heroIdx, x0 = 14 + i * 206, y0 = 60, w = 198, h = 272, pulse = sel ? 1 + Math.sin(t * 6) * 0.015 : 1;
        ctx.save(); ctx.translate(x0 + w / 2, y0 + h / 2); ctx.scale(pulse, pulse); ctx.translate(-w / 2, -h / 2);
        ctx.fillStyle = sel ? 'rgba(244,208,63,0.16)' : 'rgba(255,255,255,0.06)'; rr(0, 0, w, h, 12); ctx.fill();
        ctx.fillStyle = side().color; ctx.globalAlpha = 0.5; rr(0, 0, w, 150, 12); ctx.fill(); ctx.globalAlpha = 1;
        drawFigure(d, w / 2, 146, 0.95 * Math.min(1, 1.2 / d.k), 1, sel ? 'win' : 'idle', t + i);
        ctx.fillStyle = sel ? '#f4d03f' : '#fdfefe'; ctx.font = 'italic 900 16px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.name, w / 2, 168, w - 12);
        ctx.fillStyle = '#aeb6bf'; ctx.font = '500 10px ' + FONT; ctx.fillText(d.title, w / 2, 184, w - 12);
        ['Nopeus', 'Voima', 'Kesto'].forEach(function (lab, j) {
          var yy = 202 + j * 14; ctx.fillStyle = '#d5dbdb'; ctx.font = '700 9px ' + FONT; ctx.textAlign = 'left'; ctx.fillText(lab, 12, yy);
          for (var b = 0; b < 5; b++) { ctx.fillStyle = b < d.stats[j] ? '#f4d03f' : 'rgba(255,255,255,0.15)'; ctx.fillRect(62 + b * 25, yy - 4, 22, 8); }
        });
        ctx.textAlign = 'center'; ctx.fillStyle = '#85c1e9'; ctx.font = '700 10px ' + FONT; ctx.fillText('D: ' + d.special.name, w / 2, 250, w - 12);
        ctx.fillStyle = '#f5b041'; ctx.fillText('F: ' + d.super.name, w / 2, 264, w - 12);
        if (sel) { ctx.strokeStyle = '#f4d03f'; ctx.lineWidth = 4; ctx.shadowColor = '#f4d03f'; ctx.shadowBlur = 16; rr(0, 0, w, h, 12); ctx.stroke(); ctx.shadowBlur = 0; }
        else { ctx.fillStyle = 'rgba(0,0,0,0.3)'; rr(0, 0, w, h, 12); ctx.fill(); }
        ctx.restore();
      });
    }
    ctx.fillStyle = '#aeb6bf'; ctx.font = '600 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(selStep === 'side' ? '← → valitse · A tai Enter vahvistaa · tai napauta' : (side().roster[heroIdx].tag + '  ·  S palaa'), W / 2, 348, W - 20);
  }

  function drawVs() {
    var a = p1.def, b = p2.def, age = 2.8 - phaseT, t = performance.now() / 1000, slide = Math.min(1, age / 0.35), ease = 1 - Math.pow(1 - slide, 3);
    ctx.fillStyle = a.side === 'young' ? '#1f618d' : '#922b21'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2 + 40, 0); ctx.lineTo(W / 2 - 40, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = b.side === 'young' ? '#1f618d' : '#922b21'; ctx.beginPath(); ctx.moveTo(W / 2 + 40, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W / 2 - 40, H); ctx.fill();
    ctx.save(); stripes(t * 3, 'rgba(255,255,255,0.07)'); ctx.restore();
    // lightning between the halves
    ctx.strokeStyle = '#f9e79f'; ctx.lineWidth = 5; ctx.shadowColor = '#f9e79f'; ctx.shadowBlur = 20; ctx.beginPath();
    var seed = Math.floor(t * 14);
    for (var i = 0; i <= 10; i++) { var yy = i * H / 10, xx = lerp(W / 2 + 40, W / 2 - 40, i / 10) + (((seed * 31 + i * 17) % 23) - 11) * 1.6; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
    ctx.stroke(); ctx.shadowBlur = 0;
    drawFigure(a, lerp(-160, 170, ease), 300, 1.25 * Math.min(1, 1.3 / a.k), 1, 'win', t);
    drawFigure(b, lerp(W + 160, 470, ease), 300, 1.25 * Math.min(1, 1.3 / b.k), -1, 'win', t + 1);
    bigText('VS', 150, 80, '#f4d03f', age > 0.3 ? pop(age - 0.3) * (1 + Math.sin(t * 10) * 0.03) : 0.001, -0.08);
    var nameAge = age - 0.45;
    if (nameAge > 0) {
      var s = pop(nameAge);
      ctx.save(); ctx.translate(170, 318); ctx.scale(s, s); ctx.font = 'italic 900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 5; ctx.strokeStyle = '#17202a'; ctx.strokeText(a.name, 0, 0); ctx.fillStyle = '#fdfefe'; ctx.fillText(a.name, 0, 0); ctx.restore();
      ctx.save(); ctx.translate(470, 318); ctx.scale(s, s); ctx.font = 'italic 900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 5; ctx.strokeStyle = '#17202a'; ctx.strokeText(b.name, 0, 0); ctx.fillStyle = '#fdfefe'; ctx.fillText(b.name, 0, 0); ctx.restore();
      ctx.font = '600 11px ' + FONT; ctx.fillStyle = '#eaf2f8'; ctx.fillText(a.title, 170, 340); ctx.fillText(b.title, 470, 340, 280);
    }
    ctx.font = '800 13px ' + FONT; ctx.fillStyle = '#f5b041'; ctx.textAlign = 'center'; ctx.fillText('OTTELU ' + (oppIdx + 1) + '/3 · ' + STAGES[b.stage].toUpperCase(), W / 2, 24);
  }
  function drawCutIn() {
    var st = superText, f = st.f, age = 0.95 - freeze, left = f === p1, t = performance.now() / 1000;
    ctx.fillStyle = 'rgba(10,10,20,0.6)'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 104); ctx.lineTo(W, 66); ctx.lineTo(W, 232); ctx.lineTo(0, 270); ctx.closePath(); ctx.fillStyle = st.band; ctx.fill(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
    for (var i = 0; i < 16; i++) { var y = 70 + i * 13, x = ((left ? 1 : -1) * age * 2200 + i * 137) % (W + 200); x = left ? x - 100 : W - x; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (left ? 140 : -140), y); ctx.stroke(); }
    var slide = Math.min(1, age / 0.15), px = left ? lerp(-140, 140, slide) : lerp(W + 140, W - 140, slide);
    drawFigure(f.def, px, 420, 2.4 * Math.min(1, 1.25 / f.def.k), left ? 1 : -1, 'win', t * 2);
    ctx.restore();
    var tx = left ? W / 2 + 70 : W / 2 - 70;
    ctx.save(); ctx.translate(tx, 156); ctx.rotate(-0.07); var s = pop(age); ctx.scale(s, s);
    ctx.font = 'italic 900 38px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 7; ctx.strokeStyle = '#17202a';
    var name = st.name.toUpperCase() + '!'; ctx.strokeText(name, 0, 0, 380); ctx.fillStyle = st.color; ctx.fillText(name, 0, 0, 380);
    ctx.font = '800 14px ' + FONT; ctx.lineWidth = 4; ctx.strokeText(st.who + ' · SUPERLIIKE', 0, 32); ctx.fillStyle = '#fdfefe'; ctx.fillText(st.who + ' · SUPERLIIKE', 0, 32);
    ctx.restore();
  }
  function drawBills() {
    bills.forEach(function (b) {
      ctx.save(); ctx.translate(b.x + Math.sin(b.sway) * 12, b.y); ctx.rotate(b.rot);
      ctx.fillStyle = '#58d68d'; ctx.fillRect(-11, -6, 22, 12); ctx.fillStyle = '#1e8449'; ctx.font = '900 8px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, 0.5);
      ctx.restore();
    });
  }

  function draw() {
    if (phase === 'select') { drawSelect(); drawFlash(); if (paused) pausedOverlay(); return; }
    if (phase === 'vs') { drawVs(); drawFlash(); if (paused) pausedOverlay(); return; }
    if (!p1) { p1 = makeFighter(YOUNG[0], 180, 1, false); p2 = makeFighter(BOOMERS[2], 460, -1, true); }
    ctx.save();
    var z = cam.z, cx = clamp(cam.x, W / (2 * z), W - W / (2 * z)), cy = clamp(cam.y, H / (2 * z), H - H / (2 * z));
    ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy);
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.drawImage(stageBg(p2.def.stage), 0, 0, W, H);
    var order = p1.state === 'attack' || p1.state === 'super' ? [p2, p1] : [p1, p2];
    order.forEach(function (f) { drawFighter(f); });
    drawSuperFx(p1); drawSuperFx(p2);
    projectiles.forEach(drawProjectile);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    sparks.forEach(function (s) {
      ctx.globalAlpha = Math.min(1, s.t * 3);
      var sg2 = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3); sg2.addColorStop(0, '#ffffff'); sg2.addColorStop(0.3, s.color); sg2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg2; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    floats.forEach(function (s) { ctx.globalAlpha = Math.min(1, s.t * 2); ctx.fillStyle = s.color; ctx.font = '900 16px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(s.text, s.x, s.y); ctx.globalAlpha = 1; });
    words.forEach(drawWord);
    if (phase !== 'idle') { drawBubble(p1); drawBubble(p2); }
    ctx.restore();
    drawBills();
    if (phase === 'idle') {
      var t = performance.now() / 1000;
      ctx.fillStyle = 'rgba(23,32,42,0.62)'; ctx.fillRect(0, 0, W, H);
      bigText('PENSION FIGHTER', H / 2 - 56, 52, '#f4d03f', 1 + Math.sin(t * 3) * 0.02, -0.04);
      ctx.fillStyle = '#f5b041'; ctx.font = 'italic 900 17px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('THE CLASH OF GENERATIONS', W / 2, H / 2 - 14);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 15px ' + FONT; ctx.fillText('Nuoret vastaan suuret ikäluokat. Valitse puolesi.', W / 2, H / 2 + 16);
      ctx.fillStyle = '#aeb6bf'; ctx.font = '500 13px ' + FONT; ctx.fillText('Paina Aloita', W / 2, H / 2 + 42);
      return;
    }
    if (!hideHud) drawHud();
    if (superText) drawCutIn();
    if (phase === 'intro') {
      var first = phaseT > 0.85, decider = p1.wins === 1 && p2.wins === 1;
      var age = first ? 2.2 - phaseT : 0.85 - phaseT;
      bigText(first ? (decider ? 'RATKAISEVA ERÄ!' : 'ERÄ ' + round) : 'TAISTELE!', H / 2 - 30, first ? 50 : 64, first ? '#fdfefe' : '#f4d03f', pop(age), -0.05);
      if (first && age > 0.3) { ctx.fillStyle = '#f5b041'; ctx.font = 'italic 800 16px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(introLine, W / 2, H / 2 + 12); }
    } else if (phase === 'ko' && banner) {
      var ka = 2.8 - phaseT;
      bigText(banner.text, H / 2 - 30, 54, banner.color, pop(ka), -0.06 + Math.sin(ka * 20) * 0.01);
      if (banner.sub && ka > 0.4) bigText(banner.sub, H / 2 + 30, 22, '#fdfefe', pop(ka - 0.4), 0.03);
    } else if (phase === 'match' && quote) {
      var ma = 3.6 - phaseT;
      bigText(quote.who === p1 ? 'OTTELU VOITETTU!' : 'OTTELU HÄVITTY!', H / 2 - 64, 38, quote.who === p1 ? '#f4d03f' : '#ff6b6b', pop(ma), -0.04);
      ctx.font = 'italic 700 15px ' + FONT; var tw = Math.min(W - 20, ctx.measureText(quote.text).width + 24);
      ctx.fillStyle = 'rgba(253,254,254,0.95)'; rr(W / 2 - tw / 2, H / 2 - 30, tw, 32, 10); ctx.fill();
      ctx.fillStyle = '#1c2833'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('”' + quote.text + '”', W / 2, H / 2 - 13, tw - 16);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 12px ' + FONT; ctx.fillText('– ' + quote.who.def.name, W / 2, H / 2 + 16);
    } else if (phase === 'victory') {
      ctx.fillStyle = 'rgba(23,32,42,0.72)'; ctx.fillRect(0, 0, W, H);
      bigText('KAIKKI KOLME VOITETTU!', H / 2 - 56, 34, '#f4d03f', 1, -0.04);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(side().key === 'young' ? 'Seuraavana aamuna työeläkemaksu lähti taas palkasta.' : 'Seuraavana kuussa eläke tuli tilille, nuorten maksuista.', W / 2, H / 2 - 8);
      ctx.fillText('Huoltosuhde voitti, niin kuin aina.', W / 2, H / 2 + 14);
      ctx.fillStyle = '#f5b041'; ctx.font = '800 16px ' + FONT; ctx.fillText('Pisteet ' + fmt(score) + (best ? ' · ennätys ' + fmt(best) : ''), W / 2, H / 2 + 48);
    } else if (phase === 'over') {
      ctx.fillStyle = 'rgba(23,32,42,0.72)'; ctx.fillRect(0, 0, W, H);
      bigText(loserWord(p1.def).replace('!', ''), H / 2 - 40, 46, '#ff6b6b', 1, -0.05);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Paina Jatka ja yritä uudelleen. Pisteet puolittuvat.', W / 2, H / 2 + 6);
      ctx.fillStyle = '#f5b041'; ctx.font = '800 15px ' + FONT; ctx.fillText('Pisteet ' + fmt(score), W / 2, H / 2 + 34);
    }
    drawFlash();
    if (paused) pausedOverlay();
  }
  function drawFlash() { if (flashT > 0) { ctx.globalAlpha = Math.max(0, flashT / flashMax) * 0.8; ctx.fillStyle = flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } }
  function pausedOverlay() { ctx.fillStyle = 'rgba(23,32,42,0.6)'; ctx.fillRect(0, 0, W, H); bigText('TAUKO', H / 2, 44, '#d6eaf8'); }

  function hud() {
    if (sideEl) sideEl.textContent = phase === 'idle' ? '–' : side().long;
    if (heroEl) heroEl.textContent = phase === 'idle' || (phase === 'select' && selStep === 'side') ? '–' : hero().name;
    if (oppEl) oppEl.textContent = phase === 'idle' || phase === 'select' ? '–' : (oppIdx + 1) + '/3 ' + foes()[oppIdx].name;
    if (roundEl) roundEl.textContent = p1 && phase !== 'select' && phase !== 'idle' ? p1.wins + '–' + p2.wins : '0–0';
    if (scoreEl) scoreEl.textContent = fmt(score);
    if (bestEl) bestEl.textContent = best ? fmt(best) : '–';
  }

  function loop(now) {
    if (paused || phase === 'idle' || phase === 'over' || phase === 'victory') { draw(); return; }
    var dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt;
    while (acc >= STEP) { update(STEP); acc -= STEP; if (phase === 'over' || phase === 'victory') break; }
    draw();
    if (!paused && phase !== 'over' && phase !== 'victory') requestAnimationFrame(loop);
  }
  function togglePause() {
    if (phase === 'idle' || phase === 'over' || phase === 'victory') return;
    paused = !paused; startBtn.textContent = paused ? 'Jatka' : (phase === 'select' ? 'Valitse' : 'Tauko');
    sfx.pause();
    if (!paused) { last = performance.now(); requestAnimationFrame(loop); } else draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'punch', A: 'punch', j: 'punch', J: 'punch', Enter: 'punch', ' ': 'punch',
    s: 'kick', S: 'kick', k: 'kick', K: 'kick', d: 'special', D: 'special', l: 'special', L: 'special', f: 'super', F: 'super', ';': 'super' };
  function active() { return phase !== 'idle' && phase !== 'over' && phase !== 'victory'; }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'm' || e.key === 'M') && !(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'))) { setSound(!soundOn); if (active()) e.preventDefault(); return; }
    if (!active()) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON')) return;
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); togglePause(); return; }
    var k = KEYMAP[e.key]; if (!k) return;
    e.preventDefault(); keys[k] = true;
  });
  document.addEventListener('keyup', function (e) { var k = KEYMAP[e.key]; if (k) keys[k] = false; });
  root.querySelectorAll('[data-hold]').forEach(function (b) {
    var k = b.getAttribute('data-hold');
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); keys[k] = true; });
    var off = function () { keys[k] = false; };
    b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  // a tap on the board after the game has ended starts a new one (not right away, so the last tap of a game does not)
  var endT = 0;
  canvas.addEventListener('pointerdown', function () { if (!paused && (phase === 'idle' || phase === 'over' || phase === 'victory') && performance.now() - endT > 700) startBtn.click(); });
  // tap a card on the select screens
  canvas.addEventListener('pointerdown', function (e) {
    if (phase !== 'select' || paused || selLock > 0) return;
    var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    if (y < 56 || y > 336) return;
    if (selStep === 'side') sideIdx = x < W / 2 ? 0 : 1;
    else heroIdx = clamp(Math.floor((x - 10) / 206), 0, 2);
    selLock = 0.35;
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.confirm(); });
  startBtn.addEventListener('click', function () {
    audio();
    if (phase === 'over') { score = Math.floor(score / 2); startMatch(); }
    else if (phase === 'idle' || phase === 'victory') newGame();
    else if (phase === 'select' && !paused) confirmSelect();
    else togglePause();
    startBtn.blur(); canvas.focus({ preventScroll: true });
    if (phase === 'select') startBtn.textContent = 'Valitse';
  });

  var EMBED = root.hasAttribute('data-embed'), fullBtn = root.querySelector('.pfight-full');
  if (fullBtn) {
    if (!document.documentElement.requestFullscreen) fullBtn.hidden = true;
    fullBtn.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () { /* ignore */ });
      fullBtn.blur();
    });
  }
  function resize() {
    var avail;
    if (EMBED) { var st = root.querySelector('.pfight-stage'); avail = Math.max(240, Math.min(st.clientWidth, st.clientHeight * W / H)); } // fill the window
    else avail = Math.max(240, Math.min(root.querySelector('.pfight-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // Test hook, only active with #pfight-debug in the URL
  if (location.hash === '#pfight-debug') {
    window.pfightDebug = {
      info: function () {
        var fi = function (f) { return f && { name: f.def.name, x: Math.round(f.x), y: Math.round(f.y), hp: f.hp, state: f.state, move: f.move, meter: Math.round(f.meter), wins: f.wins }; };
        return { phase: phase, selStep: selStep, side: side().key, hero: hero().name, round: round, opp: oppIdx, timer: Math.round(timer * 10) / 10, score: score, p1: fi(p1), p2: fi(p2),
          projectiles: projectiles.length, superText: superText && superText.name, combo: combo.n, words: words.length };
      },
      // start(sideIdx, heroIdx) skips the select screens
      start: function (s, h) { sideIdx = s || 0; heroIdx = h || 0; selStep = 'fighter'; oppIdx = 0; score = 0; startMatch(); paused = true; },
      select: function () { openSelect(); paused = true; },
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n; i++) update(STEP); draw(); return this.info(); },
      set: function (o) { if ('phase' in o) phase = o.phase; if ('oppIdx' in o) oppIdx = o.oppIdx; if ('timer' in o) timer = o.timer; if ('phaseT' in o) phaseT = o.phaseT; if ('paused' in o) paused = o.paused; if ('hideHud' in o) hideHud = o.hideHud; if (o.noWords) words.length = 0; },
      f: function () { return [p1, p2]; }, sfx: sfx, sound: function () { return { on: soundOn, ctx: AC && AC.state }; }, fx: function () { return { words: words, sparks: sparks, floats: floats }; }, keys: keys, canvas: canvas, draw: draw,
      sup: function (i) { var f = i ? p2 : p1; f.state = 'idle'; f.y = 0; startSuper(f, i ? p1 : p2); },
      match: function (i) { oppIdx = i; startMatch(); paused = true; }
    };
  }

  window.addEventListener('resize', resize);
  setSound(soundOn); resize(); hud();
})();
