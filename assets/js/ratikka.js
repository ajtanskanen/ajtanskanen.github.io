/* Spåralla miljoonaa: pick a Helsinki district and its decade, then ride twelve stops to a million.
   Each topic has 120 questions from easy to hard (ratikka-kysymykset.js). Stop n draws one question at random
   from the n:th block of ten. Two stops are safe levels, three aids help once each, and you may stop at any point.
   The game flow follows aikamatka.js.
   Finnish and Swedish: the texts are in TX, the Swedish questions in ratikka-kysymykset-sv.js with the same line order. */
(function () {
  'use strict';

  var root = document.getElementById('ratikka'), TOPICS = window.RATIKKA;
  if (!root || !TOPICS) return;

  var W = 640, H = 400;
  var canvas = root.querySelector('canvas.ratikka-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.ratikka-start'), soundBtn = root.querySelector('.ratikka-sound');
  var msgEl = root.querySelector('.ratikka-msg'), topicEl = root.querySelector('.ratikka-topic');
  var qEl = root.querySelector('.ratikka-q'), potEl = root.querySelector('.ratikka-pot');
  var safeEl = root.querySelector('.ratikka-safe'), bestEl = root.querySelector('.ratikka-best');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // ---------- the prize ladder ----------
  var PRIZES = [100, 200, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000, 250000, 1000000];
  var SAFE = { 3: true, 7: true }; // index of the step that is safe once answered
  var BLOCK = 10; // questions per step
  // how often the local's favourite is right, step by step
  var LOCAL = [0.95, 0.93, 0.9, 0.86, 0.82, 0.76, 0.7, 0.64, 0.58, 0.52, 0.46, 0.4];

  // ---------- texts in two languages ----------
  var TX = {
    fi: {
      safe: { 3: 'Vaihtopysäkki', 7: 'Varikko' },
      life: [['Karsi', '–2 väärää'], ['Naapuri', 'arvio'], ['Vaihtolippu', 'uusi kysymys']],
      start: 'Valitse aihe', sound: 'Ääni', soundLabel: 'Ääni päälle tai pois', board: 'Pelinäkymä: aiheen valinta, visakysymys ja neljä vastausvaihtoehtoa',
      th: ['Aihe', 'Pysäkki', 'Potti', 'Varma taso', 'Paras'],
      keys: 'Valitse kaupunginosa näppäimillä 1–7, numero 8 arpoo sen. Vastaa näppäimillä A–D ja lukitse Enterillä. K karsii kaksi väärää, N kysyy naapurilta, V käyttää vaihtolipun ja L lopettaa. S vaihtaa kielen ja M äänen.',
      langNow: 'Peli on nyt suomeksi.',
      mMenu: 'Valitse kaupunginosa, niin ratikka lähtee.', mNew: '. Napauta vastausta ja lukitse se napauttamalla uudelleen.', mLock: 'Vastaus lukittu. Katsotaan…',
      mRight: 'Oikein! Potti on nyt ', mWrong: 'Väärin. Oikea vastaus oli ', mSafe: ' on nyt varma.',
      mWon: 'Päätepysäkki! Kaikki kaksitoista oikein.', mStop: 'Jäit pois kyydistä. Käteen jäi ', mOver: 'Ratikka jäi tolpalle. Käteen jäi ',
      mCut: 'Kaksi väärää vastausta karsittiin.', mAsk: ['Naapuri veikkaa vaihtoehtoa ', '. Muisti voi tosin pettää.'], mSwap: 'Vaihtolippu käytetty. Uusi kysymys samalta pysäkiltä.',
      stepNo: 'Pysäkki ', safeTag: 'varma taso', right: 'Oikein!', wrong: 'Väärin',
      sure: 'Varmasti? Napauta uudelleen', quit: 'Lopeta tähän · ', again: 'Napauta uudelleen lukitaksesi vastauksen', choose: 'Valitse vastaus', locked: 'Vastaus lukittu…',
      pot: 'Potti: ', keep: 'Käteen jää: ', next: 'Seuraava kysymys ▶', result: 'Katso tulos ▶',
      random: ['Arvo aihe', 'yllätyslinja'], best: 'paras ', menuX: 'Napauta kylttiä aloittaaksesi', menu: 'Valitse kaupunginosa', menuTail: '. 12 pysäkkiä vie miljoonaan.',
      levels: ['Varmat tasot: ', ' ja ', '. Loppupää on tiukka.'],
      oWon: 'Päätepysäkki!', oStop: 'Jäit pois kyydistä', oOver: 'Ratikka jäi tolpalle', wonLines: ['Kaksitoista kysymystä, kaksitoista oikeaa vastausta.', 'Taidat tuntea korttelit paremmin kuin kuljettaja.'],
      count: 'Oikeita vastauksia: ', lastAns: 'Viimeisen kysymyksen vastaus: ', wasAns: 'Oikea vastaus oli: ', topBest: 'Paras tulos tästä aiheesta: ', same: 'Sama aihe uudelleen', other: 'Vaihda aihe'
    },
    sv: {
      safe: { 3: 'Byteshållplatsen', 7: 'Depån' },
      life: [['Gallra', '–2 fel'], ['Grannen', 'gissning'], ['Bytesbiljett', 'ny fråga']],
      start: 'Välj ämne', sound: 'Ljud', soundLabel: 'Ljud på eller av', board: 'Spelvy: val av ämne, frågan och fyra svarsalternativ',
      th: ['Ämne', 'Hållplats', 'Pott', 'Säker nivå', 'Bästa'],
      keys: 'Välj stadsdel med tangenterna 1–7, siffran 8 lottar en. Svara med A–D och lås med Enter. K gallrar bort två fel, N frågar grannen, V använder bytesbiljetten och L avslutar. S byter språk och M ljudet.',
      langNow: 'Spelet är nu på svenska.',
      mMenu: 'Välj stadsdel så går spåran.', mNew: '. Tryck på ett svar och lås det genom att trycka igen.', mLock: 'Svaret är låst. Nu ska vi se…',
      mRight: 'Rätt! Potten är nu ', mWrong: 'Fel. Rätt svar var ', mSafe: ' är nu säkrade.',
      mWon: 'Ändhållplatsen! Alla tolv rätt.', mStop: 'Du steg av. Du får ', mOver: 'Spåran blev stående. Du får ',
      mCut: 'Två felaktiga svar gallrades bort.', mAsk: ['Grannen tippar alternativ ', '. Minnet kan förstås svika.'], mSwap: 'Bytesbiljetten är använd. Ny fråga från samma hållplats.',
      stepNo: 'Hållplats ', safeTag: 'säker nivå', right: 'Rätt!', wrong: 'Fel',
      sure: 'Säkert? Tryck igen', quit: 'Sluta här · ', again: 'Tryck igen för att låsa svaret', choose: 'Välj ett svar', locked: 'Svaret är låst…',
      pot: 'Pott: ', keep: 'Du får: ', next: 'Nästa fråga ▶', result: 'Se resultatet ▶',
      random: ['Lotta ett ämne', 'överraskningslinjen'], best: 'bästa ', menuX: 'Tryck på en skylt för att börja', menu: 'Välj stadsdel', menuTail: '. 12 hållplatser till miljonen.',
      levels: ['Säkra nivåer: ', ' och ', '. Slutet är svårt.'],
      oWon: 'Ändhållplatsen!', oStop: 'Du steg av', oOver: 'Spåran blev stående', wonLines: ['Tolv frågor, tolv rätta svar.', 'Du känner nog kvarteren bättre än föraren.'],
      count: 'Rätta svar: ', lastAns: 'Svaret på sista frågan: ', wasAns: 'Rätt svar var: ', topBest: 'Bästa resultat i ämnet: ', same: 'Samma ämne igen', other: 'Byt ämne'
    }
  };
  var SV = window.RATIKKA_SV || {}, lang = 'fi', tx = TX.fi;
  function swedish(tp) { return lang === 'sv' && SV[tp.id]; }
  function place(tp) { return (swedish(tp) || tp).place; }
  function decade(tp) { return (swedish(tp) || tp).time; }
  function heading(tp) { return place(tp); } // the questions cover the whole history of the district
  // question k of a topic in the current language
  function card(tp, k) { var c = parse((swedish(tp) || tp).q[k]); c.k = k; c.t = tp.id; return c; }

  // ---------- state ----------
  var tramX = 30, state = 'menu', topic = null, step = 0, cur, order, sel, lifes, removed, odds, result, revealAt = 0, lockTimer = null, t = 0, last, prize = 0, endT = 0, hover = -1;
  function since(at) { return (performance.now() - at) / 1000; } // timers follow the clock, not the frame rate
  // best result per topic, and the questions already seen, so that a new game brings new questions
  function load(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  var best = load('ratikka-best'), seen = load('ratikka-seen');

  // ---------- sound ----------
  var AC = null, soundOn = true;
  try { soundOn = localStorage.getItem('ratikka-sound') !== '0'; } catch (e) { /* ignore */ }
  function audio() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) { try { AC = new C(); } catch (e) { AC = null; } } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!soundOn) return; var a = audio(); if (!a) return;
    var t0 = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  var sfx = {
    pick: function () { tone(520, 0.08, 'triangle', 0.1); },
    lock: function () { tone(220, 0.9, 'sawtooth', 0.05, 180); tone(330, 0.9, 'triangle', 0.05, 300); },
    right: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.12, null, i * 0.09); }); },
    wrong: function () { tone(300, 0.5, 'sawtooth', 0.1, 120); tone(200, 0.6, 'square', 0.05, 90, 0.1); },
    life: function () { tone(700, 0.12, 'sine', 0.1, 1000); },
    win: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.13, null, i * 0.12); }); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('ratikka-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = (on ? '🔊 ' : '🔇 ') + tx.sound; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  // the language can change at any time, also in the middle of a question
  function setLang(l) {
    lang = l === 'sv' ? 'sv' : 'fi'; tx = TX[lang];
    try { localStorage.setItem('ratikka-lang', lang); } catch (e) { /* ignore */ }
    root.setAttribute('lang', lang); canvas.setAttribute('aria-label', tx.board);
    startBtn.textContent = tx.start;
    if (soundBtn) soundBtn.setAttribute('aria-label', tx.soundLabel);
    root.querySelectorAll('.vmi-stats th').forEach(function (th, i) { th.textContent = tx.th[i]; });
    var keys = root.querySelector('.vmi-keys'); if (keys) keys.textContent = tx.keys;
    setSound(soundOn);
    if (cur && topic) cur = card(topic, cur.k);
    say(state === 'menu' ? tx.mMenu : tx.langNow);
    hud();
    root.dispatchEvent(new CustomEvent('peli-kieli', { detail: lang }));
  }

  // ---------- helpers ----------
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + '\u00a0€'; }
  function say(s) { if (msgEl) msgEl.textContent = s; }
  function safePrize() { var p = 0; for (var i = 0; i < step; i++) if (SAFE[i]) p = PRIZES[i]; return p; }
  function banked() { return step > 0 ? PRIZES[step - 1] : 0; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function parse(line) { var p = line.split('|'); return { q: p[0], a: p.slice(1, 5), c: 0, e: p[5] }; }
  function hud() {
    var menu = state === 'menu';
    if (topicEl) topicEl.textContent = menu ? '–' : heading(topic);
    if (qEl) qEl.textContent = menu ? '–' : Math.min(step + 1, PRIZES.length) + ' / ' + PRIZES.length;
    if (potEl) potEl.textContent = menu ? '–' : fmt(banked());
    if (safeEl) safeEl.textContent = menu ? '–' : fmt(safePrize());
    if (bestEl) bestEl.textContent = !menu && best[topic.id] ? fmt(best[topic.id]) : '–';
  }

  // ---------- game flow ----------
  function menu() {
    clearTimeout(lockTimer); state = 'menu'; topic = null; hover = -1;
    say(tx.mMenu);
    hud();
  }
  function newGame(tp) {
    audio(); clearTimeout(lockTimer);
    topic = tp || TOPICS[Math.floor(Math.random() * TOPICS.length)];
    step = 0; tramX = 30; lifes = [true, true, true]; result = null;
    ask();
    say(heading(topic) + tx.mNew);
  }
  // draw one question from the step's block of ten, unseen ones first
  function ask() {
    var used = seen[topic.id] = seen[topic.id] || [], lo = step * BLOCK, free = [], i;
    for (i = lo; i < lo + BLOCK; i++) if (used.indexOf(i) < 0) free.push(i);
    if (!free.length) {
      used = seen[topic.id] = used.filter(function (x) { return x < lo || x >= lo + BLOCK; });
      for (i = lo; i < lo + BLOCK; i++) if (!cur || cur.t !== topic.id || cur.k !== i) free.push(i);
    }
    var k = free[Math.floor(Math.random() * free.length)];
    used.push(k); save('ratikka-seen', seen);
    cur = card(topic, k); order = shuffle([0, 1, 2, 3]);
    sel = -1; removed = [false, false, false, false]; odds = null; state = 'ask';
    hud();
  }
  function rightSlot() { return order.indexOf(cur.c); }
  function lock() {
    if (state !== 'ask' || sel < 0) return;
    if (sel === 4) { finish('stopped'); return; }
    state = 'lock'; sfx.lock();
    lockTimer = setTimeout(reveal, (1.2 + step * 0.07) * 1000); // the suspense grows with the prize
    say(tx.mLock);
  }
  function reveal() {
    if (state !== 'lock') return;
    var ok = sel === rightSlot();
    state = 'reveal'; revealAt = performance.now(); result = ok ? 'right' : 'wrong';
    if (ok) { sfx.right(); say(tx.mRight + fmt(PRIZES[step]) + '. ' + cur.e); }
    else { sfx.wrong(); say(tx.mWrong + cur.a[cur.c] + '. ' + cur.e); }
  }
  function next() {
    if (state !== 'reveal') return;
    if (result !== 'right') { finish('over'); return; }
    step++;
    if (step === PRIZES.length) { finish('won'); return; }
    say(SAFE[step - 1] ? tx.safe[step - 1] + '! ' + fmt(PRIZES[step - 1]) + tx.mSafe : '');
    ask();
  }
  function finish(how) {
    state = 'over'; result = how; endT = performance.now();
    prize = how === 'won' ? PRIZES[PRIZES.length - 1] : how === 'stopped' ? banked() : safePrize();
    if (how === 'won') sfx.win();
    if (prize > (best[topic.id] || 0)) { best[topic.id] = prize; save('ratikka-best', best); }
    say(how === 'won' ? tx.mWon : (how === 'stopped' ? tx.mStop : tx.mOver) + fmt(prize) + '.');
    hud();
  }

  // ---------- aids ----------
  function useLife(i) {
    if (state !== 'ask' || !lifes[i]) return;
    lifes[i] = false; sfx.life();
    if (i === 0) {
      var right = rightSlot(), wrong = [0, 1, 2, 3].filter(function (s) { return s !== right; });
      shuffle(wrong).slice(0, 2).forEach(function (s) { removed[s] = true; });
      if (removed[sel]) sel = -1;
      if (odds) local();
      say(tx.mCut);
    } else if (i === 1) {
      local();
      var top = odds.indexOf(Math.max.apply(null, odds));
      say(tx.mAsk[0] + 'ABCD'[top] + tx.mAsk[1]);
    } else {
      ask();
      say(tx.mSwap);
    }
  }
  function local() {
    var live = [0, 1, 2, 3].filter(function (s) { return !removed[s]; }), right = rightSlot();
    var hit = Math.random() < LOCAL[step];
    var fav = hit ? right : live.filter(function (s) { return s !== right; })[Math.floor(Math.random() * (live.length - 1))];
    var w = [0, 0, 0, 0];
    live.forEach(function (s) { w[s] = 0.15 + Math.random() * 0.5; });
    w[fav] += 0.9 + LOCAL[step] * 1.2;
    var sum = w.reduce(function (a, b) { return a + b; }, 0);
    odds = w.map(function (x) { return x / sum * 100; });
  }

  // ---------- layout ----------
  var BOX = { x: 20, y: 60, w: 600, h: 120 };
  function ansRect(i) { return { x: i % 2 ? 325 : 20, y: i < 2 ? 192 : 262, w: 295, h: 60 }; }
  function lifeRect(i) { return { x: 380 + i * 82, y: 8, w: 76, h: 34 }; }
  function signRect(i) { return { x: i % 2 ? 325 : 20, y: 100 + Math.floor(i / 2) * 64, w: 295, h: 56 }; }
  var QUIT = { x: 20, y: 338, w: 230, h: 46 }, NEXT = { x: 420, y: 338, w: 200, h: 46 };
  var AGAIN = { x: 90, y: 306, w: 220, h: 46 }, OTHER = { x: 330, y: 306, w: 220, h: 46 };
  var LANG = [{ l: 'fi', name: 'Suomi', x: 452, y: 356, w: 80, h: 34 }, { l: 'sv', name: 'Svenska', x: 540, y: 356, w: 80, h: 34 }]; // language buttons in the menu
  function inside(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrap(text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) { var tst = line ? line + ' ' + w : w; if (ctx.measureText(tst).width > maxW && line) { lines.push(line); line = w; } else line = tst; });
    if (line) lines.push(line);
    return lines;
  }
  // text that fits a box: shrink the font until the lines fit
  function fitText(text, x, y, w, h, size, weight, color, align) {
    var lines, lh;
    for (; size >= 10; size--) { ctx.font = weight + ' ' + size + 'px ' + FONT; lines = wrap(text, w); lh = size * 1.22; if (lines.length * lh <= h) break; }
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    var y0 = y + h / 2 - (lines.length - 1) * lh / 2, xx = align === 'left' ? x : x + w / 2;
    lines.forEach(function (l, i) { ctx.fillText(l, xx, y0 + i * lh); });
  }
  function bg() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12303a'); g.addColorStop(1, '#0a161d');
    ctx.fillStyle = g; ctx.fillRect(-60, 0, W + 120, H);
    // a faint row of houses with a few lit windows, drifting past like a view from the tram
    var shift = (t * 5) % 760;
    ctx.save();
    for (var rep = -1; rep < 2; rep++) HOUSES.forEach(function (h) {
      var x = h[0] - 60 + rep * 760 - shift + 0, y = H - h[2];
      if (x > W + 60 || x + h[1] < -60) return;
      ctx.fillStyle = 'rgba(140, 200, 210, 0.07)'; ctx.fillRect(x, y, h[1], h[2]);
      if (h[3]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + h[1] / 2, y - h[3]); ctx.lineTo(x + h[1], y); ctx.closePath(); ctx.fill(); }
      for (var wy = y + 12, n = 0; wy < H - 10; wy += 20) for (var wx = x + 9; wx < x + h[1] - 10; wx += 17, n++) {
        ctx.fillStyle = (n * 7 + h[0]) % 5 ? 'rgba(140, 200, 210, 0.05)' : 'rgba(255, 214, 120, 0.16)'; ctx.fillRect(wx, wy, 8, 11);
      }
    });
    ctx.restore();
  }
  // x, width, height and roof height of each house
  var HOUSES = [[0, 78, 170, 0], [82, 60, 210, 26], [146, 92, 150, 0], [242, 50, 250, 60], [296, 84, 185, 0], [384, 70, 225, 20], [458, 96, 160, 0], [558, 56, 200, 34], [618, 82, 240, 0], [704, 52, 175, 22]];
  // a green and yellow tram, w wide, its wheels on y
  function tram(x, y, w, sign) {
    var k = w / 100;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.strokeStyle = '#cfd8dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(44, -42); ctx.lineTo(54, -52); ctx.lineTo(44, -60); ctx.stroke();
    ctx.fillStyle = '#9fb3ba'; [20, 34, 66, 80].forEach(function (c) { ctx.beginPath(); ctx.arc(c, -4, 5, 0, Math.PI * 2); ctx.fill(); });
    rr(0, -42, 100, 37, 8); ctx.fillStyle = '#f4d35e'; ctx.fill();
    ctx.fillStyle = '#2f8f5b'; ctx.fillRect(0, -20, 100, 11); rr(0, -14, 100, 9, 4); ctx.fill();
    ctx.fillStyle = '#17323c'; [6, 24, 42, 60].forEach(function (c) { rr(c, -36, 15, 13, 2); ctx.fill(); }); rr(80, -36, 17, 18, 3); ctx.fill();
    ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(96, -13, 2.5, 0, Math.PI * 2); ctx.fill();
    if (sign) { rr(26, -52, 16, 10, 2); ctx.fillStyle = '#17323c'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 9px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sign, 34, -46.5); }
    ctx.restore();
  }
  function button(r, label, fill, color, size) {
    rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = fill; ctx.fill();
    fitText(label, r.x + 8, r.y + 2, r.w - 16, r.h - 4, size || 15, '700', color || '#fff');
  }
  function drawLadder() {
    var x0 = 30, x1 = 352, n = PRIZES.length, gap = (x1 - x0) / (n - 1), y = 44, i;
    ctx.lineCap = 'round'; ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.strokeStyle = '#8fe3c0'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(tramX, y); ctx.stroke();
    for (i = 0; i < n; i++) {
      ctx.beginPath(); ctx.arc(x0 + i * gap, y, SAFE[i] ? 6 : 4, 0, Math.PI * 2);
      ctx.fillStyle = i < step ? '#8fe3c0' : '#274650'; ctx.fill();
      if (SAFE[i]) { ctx.strokeStyle = '#f2b134'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    tram(tramX - 17, y + 3, 34);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 17px ' + FONT;
    var s = Math.min(step, n - 1);
    var lbl = tx.stepNo + (s + 1) + '/' + n, px = 20 + ctx.measureText(lbl).width + 12;
    ctx.fillText(lbl, 20, 20);
    ctx.fillStyle = '#f2b134';
    ctx.fillText(fmt(PRIZES[s]), px, 20);
    var pw = ctx.measureText(fmt(PRIZES[s])).width;
    if (SAFE[s]) { ctx.fillStyle = '#c9d3df'; ctx.font = '600 11px ' + FONT; ctx.fillText(tx.safeTag, px + pw + 8, 20); }
  }
  function drawLifes() {
    tx.life.forEach(function (l, i) {
      var r = lifeRect(i), on = lifes[i] && state === 'ask';
      rr(r.x, r.y, r.w, r.h, 17);
      ctx.fillStyle = lifes[i] ? (on ? 'rgba(95, 211, 198, 0.22)' : 'rgba(95, 211, 198, 0.12)') : 'rgba(255,255,255,0.05)'; ctx.fill();
      ctx.strokeStyle = lifes[i] ? '#5fd3c6' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = lifes[i] ? '#fff' : 'rgba(255,255,255,0.3)'; ctx.font = '700 ' + (l[0].length > 10 ? 11 : 12) + 'px ' + FONT; ctx.fillText(l[0], r.x + r.w / 2, r.y + 12);
      ctx.fillStyle = lifes[i] ? '#9fe3da' : 'rgba(255,255,255,0.25)'; ctx.font = '600 9px ' + FONT; ctx.fillText(l[1], r.x + r.w / 2, r.y + 25);
      if (!lifes[i]) { ctx.strokeStyle = 'rgba(230, 73, 128, 0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + r.h - 8); ctx.lineTo(r.x + r.w - 10, r.y + 8); ctx.stroke(); }
    });
  }
  function drawQuestion() {
    rr(BOX.x, BOX.y, BOX.w, BOX.h, 14);
    ctx.fillStyle = 'rgba(22, 58, 70, 0.95)'; ctx.fill(); ctx.strokeStyle = topic.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = topic.color; ctx.font = '700 12px ' + FONT;
    ctx.fillText(heading(topic), BOX.x + 16, BOX.y + 20);
    if (state === 'reveal') {
      var ok = result === 'right';
      ctx.fillStyle = ok ? '#8fe3c0' : '#ff8aa3'; ctx.font = '800 20px ' + FONT;
      ctx.fillText(ok ? tx.right : tx.wrong, BOX.x + 16, BOX.y + 48);
      fitText(cur.e, BOX.x + 16, BOX.y + 54, BOX.w - 32, BOX.h - 60, 16, '500', '#e8eaf6', 'left');
    } else fitText(cur.q, BOX.x + 18, BOX.y + 24, BOX.w - 36, BOX.h - 32, 21, '700', '#fff');
  }
  function drawAnswers() {
    var right = rightSlot(), pulse = 0.5 + 0.5 * Math.sin(t * 9);
    for (var s = 0; s < 4; s++) {
      var r = ansRect(s), gone = removed[s];
      var fill = 'rgba(255,255,255,0.08)', stroke = 'rgba(255,255,255,0.25)', txt = '#fff';
      if (gone) { fill = 'rgba(255,255,255,0.03)'; stroke = 'rgba(255,255,255,0.08)'; txt = 'rgba(255,255,255,0.22)'; }
      if (s === sel && state === 'ask') { fill = 'rgba(242, 177, 52, 0.28)'; stroke = '#f2b134'; }
      if (s === sel && state === 'lock') { fill = 'rgba(242, 177, 52, ' + (0.35 + pulse * 0.3) + ')'; stroke = '#f2b134'; }
      if (state === 'reveal' || (state === 'over' && cur)) {
        if (s === right) { fill = 'rgba(95, 211, 198, 0.4)'; stroke = '#5fd3c6'; }
        else if (s === sel) { fill = 'rgba(230, 73, 128, 0.4)'; stroke = '#ff6b8b'; }
      }
      rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
      // letter badge
      ctx.beginPath(); ctx.arc(r.x + 22, r.y + r.h / 2, 13, 0, Math.PI * 2);
      ctx.fillStyle = gone ? 'rgba(255,255,255,0.06)' : 'rgba(242, 177, 52, 0.9)'; ctx.fill();
      ctx.fillStyle = gone ? 'rgba(255,255,255,0.25)' : '#0f1d2b'; ctx.font = '800 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ABCD'[s], r.x + 22, r.y + r.h / 2 + 1);
      if (!gone) fitText(cur.a[order[s]], r.x + 42, r.y + 4, r.w - 52, r.h - (odds ? 14 : 8), 16, '600', txt, 'left');
      // the local's hunch as a bar along the bottom edge
      if (odds && !gone) {
        var bw = (r.w - 52) * odds[s] / 100;
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; rr(r.x + 42, r.y + r.h - 9, r.w - 52, 5, 2); ctx.fill();
        ctx.fillStyle = '#5fd3c6'; rr(r.x + 42, r.y + r.h - 9, Math.max(3, bw), 5, 2); ctx.fill();
        ctx.fillStyle = '#9fe3da'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(Math.round(odds[s]) + ' %', r.x + r.w - 10, r.y + 13);
      }
    }
  }
  function drawBottom() {
    if (state === 'ask') {
      var q = sel === 4;
      button(QUIT, q ? tx.sure : tx.quit + fmt(banked()), q ? '#e64980' : 'rgba(255,255,255,0.12)', '#fff', 14);
      ctx.fillStyle = '#c5d6da'; ctx.font = '600 13px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(sel >= 0 && sel < 4 ? tx.again : tx.choose, W - 20, QUIT.y + QUIT.h / 2);
    } else if (state === 'lock') {
      ctx.fillStyle = '#f2b134'; ctx.font = '700 15px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(tx.locked, W / 2, QUIT.y + QUIT.h / 2);
    } else if (state === 'reveal') {
      ctx.fillStyle = '#c5d6da'; ctx.font = '600 14px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(result === 'right' ? tx.pot + fmt(PRIZES[step]) : tx.keep + fmt(safePrize()), 20, NEXT.y + NEXT.h / 2);
      button(NEXT, result === 'right' && step < PRIZES.length - 1 ? tx.next : tx.result, '#e64980', '#fff', 15);
    }
  }
  // a topic is a bilingual street sign with a line number in front
  function drawSign(i) {
    var r = signRect(i), tp = TOPICS[i], mid = r.y + r.h / 2, on = hover === i;
    rr(r.x, r.y, r.w, r.h, 7); ctx.fillStyle = on ? '#ffffff' : '#eef3f1'; ctx.fill();
    rr(r.x + 3.5, r.y + 3.5, r.w - 7, r.h - 7, 5); ctx.strokeStyle = '#17323c'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = tp ? tp.color : '#c9d6d8'; ctx.beginPath(); ctx.arc(r.x + 30, mid, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#10252d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '800 18px ' + FONT;
    ctx.fillText(tp ? String(i + 1) : '?', r.x + 30, mid + 1);
    ctx.textAlign = 'left'; ctx.font = '800 18px ' + FONT; ctx.fillText(tp ? place(tp) : tx.random[0], r.x + 56, mid - 9);
    ctx.fillStyle = '#4a626a'; ctx.font = '600 13px ' + FONT; ctx.fillText(tp ? (lang === 'sv' ? tp.place : tp.sv) : tx.random[1], r.x + 56, mid + 11);
    if (!tp) return;
    var b = best[tp.id] && !COVER;
    ctx.textAlign = 'right'; ctx.fillStyle = '#10252d'; ctx.font = '800 15px ' + FONT; ctx.fillText(decade(tp).replace('luvulla', 'luku').replace('på ', ''), r.x + r.w - 14, b ? mid - 9 : mid + 1);
    if (b) { ctx.fillStyle = '#4a626a'; ctx.font = '600 11px ' + FONT; ctx.fillText(tx.best + fmt(best[tp.id]), r.x + r.w - 14, mid + 11); }
  }
  function drawLang() {
    LANG.forEach(function (r) {
      var on = r.l === lang;
      rr(r.x, r.y, r.w, r.h, 8); ctx.fillStyle = on ? '#f2b134' : 'rgba(255,255,255,0.1)'; ctx.fill();
      ctx.fillStyle = on ? '#0f1d2b' : '#fff'; ctx.font = (on ? '800' : '600') + ' 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(r.name, r.x + r.w / 2, r.y + r.h / 2 + 1);
    });
  }
  function drawMenu() {
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f2b134'; ctx.font = '900 36px ' + FONT; ctx.fillText('Spåralla miljoonaa', W / 2, 48);
    ctx.fillStyle = '#fff'; ctx.font = '600 16px ' + FONT;
    ctx.fillText(COVER ? '7 kaupunginosaa, 12 kysymystä, 1 miljoona' : (window.peliX ? tx.menuX : tx.menu) + tx.menuTail, W / 2, 78);
    for (var i = 0; i < 8; i++) drawSign(i);
    if (!COVER) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#c5d6da'; ctx.font = '500 13px ' + FONT; ctx.fillText(tx.levels[0] + fmt(1000) + tx.levels[1] + fmt(25000) + tx.levels[2], 22, LANG[0].y + LANG[0].h / 2); drawLang(); }
    else { ctx.strokeStyle = '#5b737b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-60, 392); ctx.lineTo(W + 60, 392); ctx.stroke(); tram(W / 2 - 36, 391, 62, '7'); }
  }
  function drawOver() {
    ctx.fillStyle = 'rgba(8, 20, 26, 0.92)'; ctx.fillRect(0, 0, W, H);
    var won = result === 'won';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = topic.color; ctx.font = '700 15px ' + FONT; ctx.fillText(heading(topic), W / 2, 52);
    ctx.fillStyle = won ? '#f2b134' : result === 'stopped' ? '#8fe3c0' : '#ff8aa3'; ctx.font = '900 34px ' + FONT;
    ctx.fillText(won ? tx.oWon : result === 'stopped' ? tx.oStop : tx.oOver, W / 2, 94);
    ctx.fillStyle = '#fff'; ctx.font = '900 54px ' + FONT; ctx.fillText(fmt(prize), W / 2, 164);
    var lines = won ? tx.wonLines
      : result === 'stopped' ? [tx.count + step + ' / 12.', tx.lastAns + cur.a[cur.c] + '.']
        : [tx.count + step + ' / 12.', tx.wasAns + cur.a[cur.c] + '.'];
    lines.forEach(function (l, i) { fitText(l, 40, 188 + i * 28, W - 80, 24, 16, '500', '#c5d6da'); });
    if (best[topic.id]) { ctx.fillStyle = '#8fe3c0'; ctx.font = '600 14px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(tx.topBest + fmt(best[topic.id]), W / 2, 272); }
    if (since(endT) > 0.6) { button(AGAIN, tx.same, '#e64980', '#fff', 16); button(OTHER, tx.other, 'rgba(255,255,255,0.16)', '#fff', 16); }
  }
  function draw() {
    ctx.save();
    bg();
    if (state === 'menu') drawMenu();
    else {
      drawLadder(); drawLifes(); drawQuestion(); drawAnswers(); drawBottom();
      if (state === 'over') drawOver();
    }
    ctx.restore();
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    tramX += (30 + Math.min(step, PRIZES.length - 1) * 322 / (PRIZES.length - 1) - tramX) * Math.min(1, dt * 4); // the tram rolls to the next stop
    draw();
    requestAnimationFrame(loop);
  }

  // #ratikka-kansi draws a 1600×900 cover picture for the blog card
  var COVER = location.hash === '#ratikka-kansi';
  function resize() {
    if (COVER) { canvas.width = 1600; canvas.height = 900; ctx.setTransform(2.25, 0, 0, 2.25, 80, 0); draw(); return; }
    var avail = Math.max(240, Math.min(root.querySelector('.ratikka-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  function pick(s) {
    if (state !== 'ask') return;
    if (s < 4 && removed[s]) return;
    if (sel === s) { lock(); return; }
    sel = s; sfx.pick();
  }
  function at(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
  function signAt(p) { for (var i = 0; i < 8; i++) if (inside(signRect(i), p[0], p[1])) return i; return -1; }
  canvas.addEventListener('pointerdown', function (e) {
    var p = at(e), x = p[0], y = p[1], i;
    canvas.focus({ preventScroll: true });
    if (state === 'menu') {
      for (i = 0; i < 2; i++) if (inside(LANG[i], x, y)) { sfx.pick(); setLang(LANG[i].l); return; }
      i = signAt(p); if (i >= 0) newGame(TOPICS[i]); return;
    }
    if (state === 'over') { if (since(endT) > 0.6) { if (inside(AGAIN, x, y)) newGame(topic); else if (inside(OTHER, x, y)) menu(); } return; }
    if (state === 'reveal') { if (since(revealAt) > 0.3) next(); return; }
    if (state !== 'ask') return;
    for (i = 0; i < 3; i++) if (inside(lifeRect(i), x, y)) { useLife(i); return; }
    for (i = 0; i < 4; i++) if (inside(ansRect(i), x, y)) { pick(i); return; }
    if (inside(QUIT, x, y)) { pick(4); return; }
    sel = -1;
  });
  canvas.addEventListener('pointermove', function (e) { hover = state === 'menu' && e.pointerType === 'mouse' ? signAt(at(e)) : -1; });
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key, ok = k === 'Enter' || k === ' ';
    if (k === 'm' || k === 'M') { setSound(!soundOn); return; }
    if (k === 's' || k === 'S') { setLang(lang === 'fi' ? 'sv' : 'fi'); return; }
    if (state === 'menu') { if (k >= '1' && k <= '8' && k.length === 1) { e.preventDefault(); newGame(TOPICS[+k - 1]); } return; }
    if (state === 'over') {
      if (since(endT) < 0.6) return;
      if (ok) { e.preventDefault(); newGame(topic); } else if (k === 'v' || k === 'V') menu();
      return;
    }
    if (state === 'reveal') { if (ok && since(revealAt) > 0.3) { e.preventDefault(); next(); } return; }
    if (state !== 'ask') return;
    var idx = k.length === 1 ? 'abcd'.indexOf(k.toLowerCase()) : -1; if (idx < 0 && k.length === 1) idx = '1234'.indexOf(k);
    if (idx >= 0) { e.preventDefault(); pick(idx); return; }
    if (ok) { if (sel >= 0) { e.preventDefault(); lock(); } return; }
    var li = k.length === 1 ? 'knv'.indexOf(k.toLowerCase()) : -1; if (li >= 0) { e.preventDefault(); useLife(li); return; }
    if (k === 'l' || k === 'L') { e.preventDefault(); pick(4); }
  });
  root.querySelectorAll('[data-ans]').forEach(function (b) {
    b.addEventListener('click', function () { pick(+b.getAttribute('data-ans')); b.blur(); });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.pick(); });
  startBtn.addEventListener('click', function () { menu(); startBtn.blur(); canvas.focus({ preventScroll: true }); });
  window.addEventListener('resize', resize);

  // Test hook, only active with #ratikka-debug in the URL
  if (location.hash === '#ratikka-debug') {
    window.ratikkaDebug = {
      info: function () { return { lang: lang, state: state, topic: topic && topic.id, step: step, sel: sel, right: cur ? rightSlot() : null, q: cur && cur.q, lifes: lifes && lifes.slice(), removed: removed && removed.slice(), odds: odds, prize: prize, result: result }; },
      play: function (i) { newGame(TOPICS[i]); return this.info(); },
      answer: function (s) { sel = s; lock(); clearTimeout(lockTimer); reveal(); revealAt = 0; return this.info(); },
      next: function () { next(); return this.info(); },
      lang: setLang,
      life: function (i) { useLife(i); return this.info(); },
      show: function (i, k, rev) { topic = TOPICS[i]; step = Math.floor(k / BLOCK); lifes = lifes || [true, true, true]; cur = card(topic, k); order = [0, 1, 2, 3]; sel = -1; odds = null; removed = [false, false, false, false]; state = 'ask'; if (rev) { state = 'reveal'; result = 'right'; revealAt = 0; } draw(); },
      // smallest font needed over every question, answer and explanation
      fit: function () {
        var small = [];
        function size(text, w, h, from, weight) { for (var z = from; z >= 10; z--) { ctx.font = weight + ' ' + z + 'px ' + FONT; var l = wrap(text, w), wide = l.some(function (x) { return ctx.measureText(x).width > w; }); if (l.length * z * 1.22 <= h && !wide) return z; } return 0; }
        [TOPICS, TOPICS.map(function (tp) { return { id: 'sv-' + tp.id, q: SV[tp.id].q }; })].forEach(function (set) { set.forEach(function (tp) { tp.q.forEach(function (line, i) {
          var c = parse(line), a = Math.min.apply(null, c.a.map(function (x) { return size(x, 243, 46, 16, '600'); }));
          var q = size(c.q, BOX.w - 36, BOX.h - 32, 21, '700'), x = size(c.e, BOX.w - 32, BOX.h - 60, 16, '500');
          if (a < 13 || q < 18 || x < 14) small.push([tp.id, i + 1, q, a, x]);
        }); }); });
        return small;
      }
    };
  }

  if (COVER) {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#0a161d;overflow:hidden';
    canvas.style.cssText = 'display:block;width:1600px;height:900px'; document.body.appendChild(canvas);
    t = 4;
  }
  // ?lang=sv in the address wins over the saved choice
  var asked = /[?&]lang=(fi|sv)\b/.exec(location.search), saved = null;
  try { saved = localStorage.getItem('ratikka-lang'); } catch (e) { /* ignore */ }
  menu();
  setLang(COVER ? 'fi' : asked ? asked[1] : saved);
  resize();
  requestAnimationFrame(loop);
})();
