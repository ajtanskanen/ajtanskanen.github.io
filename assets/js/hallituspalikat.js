/* Hallituspalikat: try out Finnish government coalitions as puzzle pieces.
   Each party is a block as wide as its seat count. Its edges carry three notches, one per issue
   (economy, values, climate), cut to the depth of the party's stance. Neighbours whose stances are
   close fit snugly; far-apart ones jam and leave cracks. Form the government to see how long it lasts. */
(function () {
  'use strict';

  var root = document.getElementById('hallituspalikat');
  if (!root) return;

  var W = 640, H = 400;
  var canvas = root.querySelector('canvas.hallitus-board');
  var ctx = canvas.getContext('2d');
  var soundBtn = root.querySelector('.hallitus-sound'), msgEl = root.querySelector('.hallitus-msg');
  var seatsEl = root.querySelector('.hallitus-seats'), kitkaEl = root.querySelector('.hallitus-kitka');
  var pmEl = root.querySelector('.hallitus-pm'), bestEl = root.querySelector('.hallitus-best');
  var taskEls = root.querySelectorAll('.hallitus-tasks li');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  // ---------- parties: seats projected from the HS poll (Verian, 16 Dec 2026) and rough stances, 0–10 on each issue ----------
  // seats: poll shares weighted by each party's seats per vote share in the 2023 election, 199 mainland seats + Åland
  // v[0] economy: 0 more public spending … 10 deep cuts
  // v[1] values: 0 liberal … 10 conservative
  // v[2] immigration: 0 open … 10 strict
  // v[3] climate: 0 ambitious … 10 the brake
  var P = {
    KOK: { name: 'Kokoomus', s: 36, v: [8, 5, 6, 5], c: '#1b5e9c', t: '#fff' },
    PS: { name: 'Perussuomalaiset', s: 37, v: [6, 8, 10, 9], c: '#f2c94c', t: '#15212a' },
    SDP: { name: 'SDP', s: 49, v: [3, 3, 4, 4], c: '#e11931', t: '#fff' },
    KESK: { name: 'Keskusta', s: 29, v: [5, 7, 6, 7], c: '#0b8a3e', t: '#fff' },
    VIHR: { name: 'Vihreät', s: 16, v: [3, 1, 1, 0], c: '#6abf2e', t: '#15212a' },
    VAS: { name: 'Vasemmistoliitto', s: 19, v: [0, 2, 2, 2], c: '#a3195b', t: '#fff' },
    RKP: { name: 'RKP', s: 9, v: [6, 2, 3, 3], c: '#f6e3a1', t: '#15212a' },
    KD: { name: 'KD', s: 3, v: [6, 10, 7, 6], c: '#2c3e94', t: '#fff' },
    LIIK: { name: 'Liike Nyt', s: 1, v: [7, 5, 6, 6], c: '#7b3fa0', t: '#fff', short: 'LN' },
    AHV: { name: 'Ahvenanmaa', s: 1, v: [5, 4, 4, 5], c: '#3aa0d8', t: '#fff', short: 'ÅL' }
  };
  var ORDER = ['KOK', 'PS', 'SDP', 'KESK', 'VIHR', 'VAS', 'RKP', 'KD', 'LIIK', 'AHV'];
  // parties that said before the election they would not govern together
  var RED = [['PS', 'VIHR'], ['PS', 'VAS']];
  var ISSUES = ['Talous', 'Arvot', 'Maahanmuutto', 'Ilmasto'], NI = ISSUES.length;
  function abbr(k) { return P[k].short || k; }

  // ---------- the rules: friction and how long the government lasts ----------
  function gap(a, b, r) { return Math.abs(P[a].v[r] - P[b].v[r]); }
  // scaled to three issues' worth, so the friction limits stay as they were
  function dist(a, b) { var d = 0; for (var r = 0; r < NI; r++) d += gap(a, b, r); return d * 3 / NI; }
  function isRed(a, b) { return RED.some(function (p) { return (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a); }); }
  function seatsOf(arr) { return arr.reduce(function (s, k) { return s + P[k].s; }, 0); }
  // Neighbours at the table matter most, but everyone has to sign the programme
  function judge(arr) {
    var adj = 0, all = 0, reds = [], joints = [], issue = [0, 0, 0, 0];
    for (var i = 0; i < arr.length; i++) {
      if (i < arr.length - 1) { var j = dist(arr[i], arr[i + 1]); joints.push(Math.round(j)); adj += j; }
      for (var k = i + 1; k < arr.length; k++) {
        all += dist(arr[i], arr[k]);
        for (var r = 0; r < NI; r++) issue[r] += gap(arr[i], arr[k], r);
        if (isRed(arr[i], arr[k])) reds.push([arr[i], arr[k]]);
      }
    }
    var K = adj + 0.3 * (all - adj) + 12 * reds.length;
    var s = seatsOf(arr), n = arr.length, m;
    if (!n) m = 0;
    else if (s < 101) m = Math.min(6, 2 + Math.floor(s / 25));
    else if (reds.length) m = 1; // a broken election promise brings it down at once
    else m = Math.max(2, Math.min(48, Math.round(48 - Math.max(0, K - 22) * 1.1 - Math.max(0, n - 4) * 2 - Math.max(0, 110 - s) * 0.4)));
    var pm = arr.slice().sort(function (a, b) { return P[b].s - P[a].s; })[0];
    return { K: Math.round(K), seats: s, n: n, months: m, joints: joints, reds: reds, issue: issue, pm: pm };
  }
  function has(arr, k) { return arr.indexOf(k) >= 0; }
  function coalitionName(arr, s) {
    var h = function (k) { return has(arr, k); }, n = arr.length, name;
    if (n === ORDER.length) return 'Yhtenäisyyshallitus';
    if (n === 1) name = P[arr[0]].name + ' yksin';
    else if (h('KOK') && h('SDP') && n >= 5 && (h('VAS') || h('VIHR'))) name = 'Sateenkaarihallitus';
    else if (h('KOK') && h('SDP')) name = 'Sinipunahallitus';
    else if (h('SDP') && h('KESK') && !h('PS')) name = 'Punamultahallitus';
    else if (h('KOK') && h('PS')) name = 'Sinimusta hallitus';
    else if (h('SDP') && h('PS')) name = 'Punamusta hallitus';
    else if (h('KOK') && h('KESK')) name = 'Porvarihallitus';
    else if (h('SDP') && (h('VIHR') || h('VAS'))) name = 'Punavihreä hallitus';
    else if (!h('KOK') && !h('SDP') && !h('PS')) name = 'Pienten puolueiden hallitus';
    else name = 'Kokeellinen hallitus';
    return s < 101 ? name + ' (vähemmistö)' : name;
  }
  function headline(arr, j) {
    if (j.seats < 101) return 'Vähemmistöhallitus kaatui ensimmäiseen välikysymykseen. Enemmistöön tarvitaan 101 paikkaa.';
    if (j.reds.length) return 'Hallitus kaatui ensimmäisenä kuukautena. ' + abbr(j.reds[0][1]) + ' ja ' + abbr(j.reds[0][0]) + ' lupasivat ennen vaaleja, etteivät istu samassa hallituksessa.';
    if (j.months >= 48) return pickFrom(['Hallitus istui koko vaalikauden. Hallitusohjelma toteutui, ainakin osittain.',
      'Hallitus istui koko kauden. Pääministeri sai kiitosta, oppositio ei.',
      'Koko kausi täyteen. Neuvottelut kestivät pidempään kuin riidat.']);
    if (j.n >= 7) return 'Hallitus kaatui, koska kaikkia puheenjohtajia ei saatu samaan palaveriin yhtä aikaa.';
    var r = j.issue.indexOf(Math.max.apply(null, j.issue));
    return ['Hallitus kaatui kehysriiheen. Kukaan ei suostunut leikkaamaan omista menoistaan.',
      'Hallitus kaatui arvokysymykseen. Omantunnonvapaus ei riittänyt kaikille.',
      'Hallitus kaatui maahanmuuttolinjauksiin. Kirjauksista sovittiin, tulkinnoista ei.',
      'Hallitus kaatui hiilinieluihin. Metsä oli liian iso kysymys.'][r];
  }
  var seed = 0;
  function pickFrom(a) { return a[seed % a.length]; }
  var PROGRAM = [
    ['Elvytystä ja uusia veroja', 'Maltillista elvytystä', 'Kehyksistä pidetään kiinni', 'Sopeutusta miljardeittain', 'Leikkauslista on pitkä'],
    ['Liberaali linja kaikessa', 'Liberaali mutta varovainen', 'Kompromissi kaikesta', 'Perinteiset arvot korostuvat', 'Konservatiivinen käänne'],
    ['Maahanmuuttoa lisätään', 'Työperäistä maahanmuuttoa lisätään', 'Nykylinja jatkuu', 'Tiukennuksia', 'Kiristyksiä joka linjalle'],
    ['Hiilineutraalius aikaistuu', 'Ilmastotavoitteet pitävät', 'Tavoitteet tarkistetaan', 'Nielut selvitetään myöhemmin', 'Ilmastolaki avataan']
  ];
  function program(arr) {
    var s = seatsOf(arr);
    return ISSUES.map(function (_, r) {
      var m = arr.reduce(function (a, k) { return a + P[k].v[r] * P[k].s; }, 0) / s;
      return ISSUES[r] + ': ' + PROGRAM[r][Math.min(4, Math.floor(m / 2.01))].toLowerCase();
    });
  }

  // ---------- tasks ----------
  var TASKS = [
    { id: 'enem', test: function (a, j) { return j.seats >= 101; } },
    { id: 'kausi', test: function (a, j) { return j.seats >= 101 && j.months >= 48; } },
    { id: 'tasan', test: function (a, j) { return j.seats === 101 && j.months >= 24; } },
    { id: 'eikok', test: function (a, j) { return j.seats >= 101 && !has(a, 'KOK') && j.months >= 48; } },
    { id: 'viisi', test: function (a, j) { return j.n >= 5 && j.seats >= 101 && j.months >= 40; } },
    { id: 'eikahta', test: function (a, j) { return j.seats >= 101 && !has(a, 'KOK') && !has(a, 'PS'); } },
    { id: 'kaikki', test: function (a, j) { return j.n === ORDER.length; } }
  ];
  var TASK_TEXT = {
    enem: 'Enemmistöhallitus', kausi: 'Koko vaalikausi', tasan: 'Tasan 101 paikkaa, kestää 2 vuotta', eikok: 'Koko kausi ilman kokoomusta',
    viisi: 'Viisi puoluetta, kestää 40 kk', eikahta: 'Enemmistö ilman KOK:ta ja PS:ää', kaikki: 'Yhtenäisyyshallitus'
  };
  var done = {}, best = 0;
  try { done = JSON.parse(localStorage.getItem('hallitus-tasks') || '{}') || {}; best = +localStorage.getItem('hallitus-best') || 0; } catch (e) { done = {}; }
  function save() { try { localStorage.setItem('hallitus-tasks', JSON.stringify(done)); localStorage.setItem('hallitus-best', String(best)); } catch (e) { /* ignore */ } }
  function doneCount() { return TASKS.filter(function (t) { return done[t.id]; }).length; }

  // ---------- sound ----------
  var AC = null, soundOn = true;
  try { soundOn = localStorage.getItem('hallitus-sound') !== '0'; } catch (e) { /* ignore */ }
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
    add: function () { tone(392, 0.09, 'triangle', 0.11, 523); },
    remove: function () { tone(440, 0.09, 'triangle', 0.09, 300); },
    snap: function () { tone(880, 0.05, 'square', 0.04); },
    clunk: function () { tone(110, 0.25, 'sawtooth', 0.09, 70); tone(160, 0.2, 'square', 0.05, 90, 0.05); },
    spark: function (i) { tone(1400 + Math.random() * 900, 0.04, 'square', 0.025, null, i * 0.05); },
    good: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.12, null, 0.5 + i * 0.09); }); },
    bad: function () { tone(300, 0.5, 'sawtooth', 0.08, 120, 0.5); tone(200, 0.6, 'square', 0.04, 90, 0.6); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('hallitus-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  // ---------- state ----------
  var table = [], geo = {}, sparks = [], verdict = null, drag = null, sel = null, flash = '', flashT = 0, t = 0, last;
  function since(at) { return (performance.now() - at) / 1000; }
  function say(s) { flash = s; flashT = performance.now(); if (msgEl) msgEl.textContent = s; }

  // ---------- table layout ----------
  var S = 4.6, MINW = 34, TX0 = 20, TW = 600, TY = 72, PH = 120, ROW = PH / NI;
  function knob(k, r) { return 3 + P[k].v[r] * 1.7; }
  function layout() {
    var n = table.length; if (!n) return;
    var ws = table.map(function (k) { return Math.max(MINW, P[k].s * S); }), offs = [], extra = 0;
    for (var i = 0; i < n - 1; i++) {
      var o = 0;
      for (var r = 0; r < NI; r++) o = Math.max(o, knob(table[i], r) - knob(table[i + 1], r));
      offs.push(o + 2); extra += o + 2;
    }
    var lastK = Math.max(knob(table[n - 1], 0), knob(table[n - 1], 1), knob(table[n - 1], 2));
    extra += lastK;
    var sumW = ws.reduce(function (a, b) { return a + b; }, 0);
    if (sumW + extra > TW) { var f = (TW - extra) / sumW; ws = ws.map(function (w) { return Math.max(18, w * f); }); sumW = ws.reduce(function (a, b) { return a + b; }, 0); }
    var x = TX0 + (TW - sumW - extra) / 2;
    table.forEach(function (k, i) {
      var g = geo[k] || (geo[k] = { x: x, y: TY + 40, w: ws[i] });
      g.tx = x; g.w = ws[i];
      x += ws[i] + (i < n - 1 ? offs[i] : 0);
    });
  }

  // ---------- actions ----------
  function toggle(k) {
    if (verdict) return;
    audio();
    var i = table.indexOf(k);
    if (i >= 0) { table.splice(i, 1); delete geo[k]; sfx.remove(); say(P[k].name + ' lähti neuvotteluista.'); if (sel === k) sel = null; }
    else {
      table.push(k); sel = k; sfx.add();
      layout(); var g = geo[k]; g.x = g.tx; g.y = TY + 160; // rises from the tray
      var red = table.filter(function (o) { return isRed(o, k); });
      if (red.length) say('Kynnyskysymys: ' + abbr(k) + ' ja ' + abbr(red[0]) + ' eivät lupausten mukaan istu samassa hallituksessa.');
      else {
        var j = judge(table);
        say(P[k].name + ' tuli neuvottelupöytään. ' + (j.seats >= 101 ? 'Enemmistö on koossa, ' + j.seats + ' paikkaa.' : 'Enemmistöön puuttuu ' + (101 - j.seats) + ' paikkaa.'));
      }
    }
    layout(); hud();
  }
  function clearTable() { if (verdict) return; table = []; geo = {}; sel = null; sfx.remove(); say('Pöytä tyhjennettiin. Uudet neuvottelut alkavat.'); hud(); }
  function move(k, d) {
    var i = table.indexOf(k), j = i + d; if (i < 0 || j < 0 || j >= table.length) return;
    table.splice(i, 1); table.splice(j, 0, k); layout(); sfx.snap(); hud();
  }
  function form() {
    if (verdict) return;
    if (!table.length) { say('Pöytä on tyhjä. Napauta ensin puolueita alhaalta.'); return; }
    audio(); seed++;
    var j = judge(table);
    var res = { j: j, name: coalitionName(table, j.seats), head: headline(table, j), prog: program(table), news: [], at: performance.now() };
    TASKS.forEach(function (tk) { if (!done[tk.id] && tk.test(table, j)) { done[tk.id] = true; res.news.push(TASK_TEXT[tk.id]); } });
    if (j.seats >= 101 && j.months > best) best = j.months;
    save();
    sfx.clunk();
    var nsp = 0;
    j.joints.forEach(function (v, i) { if (v >= 8) { burst(i, v); if (nsp < 6) sfx.spark(nsp++); } });
    if (j.seats >= 101 && j.months >= 40) sfx.good(); else sfx.bad();
    verdict = res;
    say(res.name + ': ' + (j.seats >= 101 ? 'kestää ' + j.months + ' kk.' : 'ei enemmistöä.') + ' ' + res.head);
    hud();
  }
  function burst(i, v) {
    var a = geo[table[i]], b = geo[table[i + 1]]; if (!a || !b) return;
    var x = (a.x + a.w + b.x) / 2 + 6;
    for (var n = 0; n < v * 2; n++) sparks.push({ x: x, y: TY + 10 + Math.random() * PH, vx: (Math.random() - 0.5) * 180, vy: -40 - Math.random() * 160, life: 0.5 + Math.random() * 0.5, c: Math.random() < 0.5 ? '#ffcf5a' : '#ff6b3d' });
  }

  function hud() {
    var j = judge(table);
    if (seatsEl) seatsEl.textContent = j.seats + ' / 200';
    if (kitkaEl) kitkaEl.textContent = table.length > 1 ? String(j.K) : '–';
    if (pmEl) pmEl.textContent = table.length ? P[j.pm].name : '–';
    if (bestEl) bestEl.textContent = best ? best + ' kk' : '–';
    Array.prototype.forEach.call(taskEls, function (li) {
      var id = li.getAttribute('data-task');
      li.classList.toggle('done', !!done[id]);
    });
  }

  // ---------- layout of the rest ----------
  function chipRect(i) { return { x: 14 + (i % 5) * 124, y: 236 + Math.floor(i / 5) * 50, w: 116, h: 44 }; }
  var CLEAR = { x: 14, y: 344, w: 150, h: 44 }, FORM = { x: 396, y: 344, w: 230, h: 44 };
  function inside(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

  // ---------- drawing ----------
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrap(text, maxW) {
    var words = text.split(' '), lines = [], line = '';
    words.forEach(function (w) { var tst = line ? line + ' ' + w : w; if (ctx.measureText(tst).width > maxW && line) { lines.push(line); line = w; } else line = tst; });
    if (line) lines.push(line);
    return lines;
  }
  function fitText(text, x, y, w, h, size, weight, color, align) {
    var lines, lh;
    for (; size >= 9; size--) { ctx.font = weight + ' ' + size + 'px ' + FONT; lines = wrap(text, w); lh = size * 1.22; if (lines.length * lh <= h) break; }
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    var y0 = y + h / 2 - (lines.length - 1) * lh / 2, xx = align === 'left' ? x : x + w / 2;
    lines.forEach(function (l, i) { ctx.fillText(l, xx, y0 + i * lh); });
  }
  function button(r, label, fill, color, size) {
    rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = fill; ctx.fill();
    fitText(label, r.x + 8, r.y + 2, r.w - 16, r.h - 4, size || 15, '700', color || '#fff');
  }
  function bg() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12263a'); g.addColorStop(1, '#0a1622');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function drawHud() {
    var j = judge(table), ok = j.seats >= 101;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 15px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText('Paikat', 20, 20);
    ctx.fillStyle = ok ? '#5fd3c6' : '#f2b134'; ctx.fillText(j.seats + ' / 200', 76, 20);
    ctx.font = '600 11px ' + FONT; ctx.fillStyle = '#c9d3df';
    ctx.fillText(ok ? 'enemmistö' : 'enemmistöön ' + (101 - j.seats), 160, 20);
    // seat bar coloured by party, with the majority line
    var bx = 20, bw = 300, by = 28;
    rr(bx, by, bw, 10, 4); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
    var x = bx;
    table.forEach(function (k) { var w = P[k].s / 200 * bw; ctx.fillStyle = P[k].c; ctx.fillRect(x, by, w, 10); x += w; });
    ctx.fillStyle = '#fff'; ctx.fillRect(bx + 101 / 200 * bw - 1, by - 3, 2, 16);
    // friction
    if (table.length > 1) {
      var col = j.K <= 22 ? '#5fd3c6' : j.K <= 36 ? '#f2b134' : '#ff6b8b';
      ctx.font = '800 15px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText('Kitka', 344, 20);
      ctx.fillStyle = col; ctx.fillText(String(j.K), 392, 20);
      rr(344, by, 120, 10, 4); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
      rr(344, by, Math.max(4, Math.min(120, j.K / 70 * 120)), 10, 4); ctx.fillStyle = col; ctx.fill();
    }
    if (table.length) {
      ctx.textAlign = 'right'; ctx.font = '600 11px ' + FONT; ctx.fillStyle = '#c9d3df'; ctx.fillText('Pääministeri', 620, 18);
      ctx.font = '800 14px ' + FONT; ctx.fillStyle = '#fff'; ctx.fillText(P[j.pm].name, 620, 36);
    }
  }
  // a piece: sockets cut into the left edge, knobs on the right, one per issue row
  function piecePath(k, x, y, w) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y);
    for (var r = 0; r < NI; r++) {
      var ty = y + r * ROW + ROW / 2 - 10, d = knob(k, r);
      ctx.lineTo(x + w, ty); ctx.lineTo(x + w + d, ty + 3); ctx.lineTo(x + w + d, ty + 17); ctx.lineTo(x + w, ty + 20);
    }
    ctx.lineTo(x + w, y + PH); ctx.lineTo(x, y + PH);
    for (r = NI - 1; r >= 0; r--) {
      ty = y + r * ROW + ROW / 2 - 10; d = knob(k, r);
      ctx.lineTo(x, ty + 20); ctx.lineTo(x + d, ty + 17); ctx.lineTo(x + d, ty + 3); ctx.lineTo(x, ty);
    }
    ctx.closePath();
  }
  function drawTable() {
    rr(10, 50, 620, 176, 14); ctx.fillStyle = '#173049'; ctx.fill();
    ctx.strokeStyle = 'rgba(95, 211, 198, 0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
    // issue rows
    ctx.font = '600 9px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (var r = 0; r < NI; r++) {
      var yy = TY + r * ROW + ROW / 2;
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(14, yy - 10, 612, 20);
      // the row names only show while the pieces leave room for them
      if (!table.length || geo[table[0]].x > 64) { ctx.fillStyle = 'rgba(201, 211, 223, 0.45)'; ctx.fillText(ISSUES[r], 16, yy - 15); }
    }
    if (!table.length) {
      fitText('Napauta puolueita alhaalta. Palikat sopivat yhteen sitä paremmin, mitä lähempänä puolueiden kannat ovat.', 80, TY + 20, 480, 80, 16, '600', '#c9d3df');
      return;
    }
    var j = judge(table);
    // pieces
    table.forEach(function (k) {
      var g = geo[k], dragging = drag && drag.k === k && drag.moved;
      var y = g.y - (dragging ? 6 : 0);
      if (dragging) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; }
      piecePath(k, g.x, y, g.w);
      ctx.fillStyle = P[k].c; ctx.fill();
      if (dragging) ctx.restore();
      ctx.strokeStyle = sel === k ? '#fff' : 'rgba(0,0,0,0.35)'; ctx.lineWidth = sel === k ? 2.5 : 1.5; piecePath(k, g.x, y, g.w); ctx.stroke();
      var fs = Math.max(9, Math.min(22, g.w / 2.3));
      ctx.fillStyle = P[k].t; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + fs + 'px ' + FONT; ctx.fillText(abbr(k), g.x + g.w / 2 + 2, y + PH / 2 - 8);
      ctx.font = '700 ' + Math.max(8, fs * 0.62) + 'px ' + FONT; ctx.fillText(String(P[k].s), g.x + g.w / 2 + 2, y + PH / 2 + 12);
    });
    // joints: cracks where the notches do not meet, a score above each
    for (var i = 0; i < table.length - 1; i++) {
      var a = table[i], b = table[i + 1], ga = geo[a], gb = geo[b], score = j.joints[i];
      for (r = 0; r < NI; r++) {
        var x0 = ga.x + ga.w + knob(a, r), x1 = gb.x + knob(b, r), ty = ga.y + r * ROW + ROW / 2 - 10;
        if (x1 - x0 > 1.5 && Math.abs(ga.y - TY) < 2 && Math.abs(gb.y - TY) < 2) {
          var flick = 0.55 + 0.45 * Math.sin(t * 12 + i * 3 + r);
          ctx.fillStyle = 'rgba(255, 107, 61, ' + (0.35 + 0.4 * flick * Math.min(1, (x1 - x0) / 12)) + ')';
          ctx.fillRect(x0, ty + 4, x1 - x0, 12);
        }
      }
      var jx = (ga.x + ga.w + gb.x) / 2 + 4, col = score <= 5 ? '#5fd3c6' : score <= 10 ? '#f2b134' : '#ff6b8b';
      ctx.font = '800 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = col; ctx.fillText(score <= 2 ? '✓' : score >= 12 ? '⚡' + score : String(score), jx, TY - 6);
    }
    // broken promises: a red dashed bow between the two pieces
    j.reds.forEach(function (p) {
      var g1 = geo[p[0]], g2 = geo[p[1]]; if (!g1 || !g2) return;
      var xa = g1.x + g1.w / 2, xb = g2.x + g2.w / 2, yb = TY + PH + 2;
      ctx.strokeStyle = '#ff6b8b'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(xa, yb); ctx.quadraticCurveTo((xa + xb) / 2, yb + 12, xb, yb); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ff6b8b'; ctx.font = '700 10px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('kynnyskysymys', (xa + xb) / 2, yb + 11);
    });
  }
  function drawTray() {
    ORDER.forEach(function (k, i) {
      var r = chipRect(i), on = has(table, k);
      ctx.globalAlpha = on ? 0.28 : 1;
      rr(r.x, r.y, r.w, r.h, 10); ctx.fillStyle = P[k].c; ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = on ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; rr(r.x, r.y, r.w, r.h, 10); ctx.stroke();
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = on ? '#fff' : P[k].t; ctx.font = '900 16px ' + FONT; ctx.fillText(abbr(k), r.x + 10, r.y + 16);
      ctx.font = '600 10px ' + FONT; ctx.fillText(on ? 'pöydässä' : P[k].name, r.x + 10, r.y + 32, r.w - 34);
      ctx.textAlign = 'right'; ctx.font = '800 15px ' + FONT; ctx.fillText(String(P[k].s), r.x + r.w - 10, r.y + 16);
      ctx.font = '600 9px ' + FONT; ctx.globalAlpha = 0.8; ctx.fillText((i + 1) % 10, r.x + r.w - 10, r.y + 33); ctx.globalAlpha = 1;
    });
  }
  function drawBottom() {
    button(CLEAR, 'Tyhjennä pöytä', 'rgba(255,255,255,0.12)', '#fff', 14);
    var ready = table.length > 0;
    button(FORM, 'Muodosta hallitus ▶', ready ? '#e64980' : 'rgba(255,255,255,0.08)', ready ? '#fff' : 'rgba(255,255,255,0.4)', 16);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#c9d3df'; ctx.font = '600 12px ' + FONT;
    ctx.fillText('Tehtävät ' + doneCount() + ' / ' + TASKS.length, 280, CLEAR.y + 14);
    ctx.font = '500 10px ' + FONT; ctx.fillStyle = 'rgba(201, 211, 223, 0.7)';
    ctx.fillText('Vedä palikoita järjestääksesi', 280, CLEAR.y + 32);
  }
  function drawSparks(dt) {
    sparks = sparks.filter(function (s) { s.life -= dt; return s.life > 0; });
    sparks.forEach(function (s) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 420 * dt;
      ctx.fillStyle = s.c; ctx.globalAlpha = Math.min(1, s.life * 2); ctx.fillRect(s.x, s.y, 3, 3); ctx.globalAlpha = 1;
    });
  }
  function drawVerdict() {
    var v = verdict, j = v.j, a = Math.min(1, since(v.at) / 0.4), ok = j.seats >= 101;
    if (since(v.at) < 0.5) return; // the pieces clunk together first
    var k = Math.min(1, (since(v.at) - 0.5) / 0.3);
    ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(10, 22, 34, 0.88)'; ctx.fillRect(0, 0, W, H);
    rr(36, 22, 568, 356, 16); ctx.fillStyle = '#162d45'; ctx.fill(); ctx.strokeStyle = 'rgba(95, 211, 198, 0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    fitText(v.name, 60, 34, 520, 40, 30, '900', ok ? '#f2b134' : '#ff6b8b');
    ctx.font = '600 13px ' + FONT; ctx.fillStyle = '#c9d3df'; ctx.textAlign = 'center';
    ctx.fillText('Pääministeripuolue ' + P[j.pm].name + ' · ' + j.n + (j.n === 1 ? ' puolue' : ' puoluetta') + ' · ' + j.seats + ' paikkaa · kitka ' + j.K, W / 2, 92);
    // months as a bar of 48 cells
    var fill = Math.min(j.months, Math.floor((since(v.at) - 0.7) * 60)), cw = 9, gx = W / 2 - 48 * cw / 2;
    for (var m = 0; m < 48; m++) {
      ctx.fillStyle = m < fill ? (j.months >= 48 ? '#5fd3c6' : j.months >= 24 ? '#f2b134' : '#ff6b8b') : 'rgba(255,255,255,0.1)';
      ctx.fillRect(gx + m * cw, 106, cw - 2, 16);
      if (m % 12 === 11) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(gx + m * cw + cw - 2, 102, 1, 24); }
    }
    ctx.font = '800 18px ' + FONT; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(j.months >= 48 ? 'Koko vaalikausi, 48 kk' : 'Kesti ' + j.months + ' kk / 48', W / 2, 148);
    fitText(v.head, 64, 158, 512, 48, 16, '600', '#e8eef4');
    ctx.font = '700 12px ' + FONT; ctx.fillStyle = '#5fd3c6'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('HALLITUSOHJELMA', 80, 224);
    v.prog.forEach(function (l, i) { ctx.font = '500 14px ' + FONT; ctx.fillStyle = '#e8eef4'; ctx.fillText(l, 80, 244 + i * 20); });
    if (v.news.length) {
      fitText('Tehtävä suoritettu: ' + v.news.join(', ') + ' ✓', 64, 318, 512, 22, 14, '700', '#f2b134');
    }
    if (since(v.at) > 1.2) { ctx.font = '600 12px ' + FONT; ctx.fillStyle = '#c9d3df'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('Napauta jatkaaksesi neuvotteluja', W / 2, 360); }
    ctx.globalAlpha = 1;
  }
  function drawFlash() {
    if (!flash || verdict) return;
    var age = since(flashT); if (age > 6) return;
    ctx.globalAlpha = Math.min(1, (6 - age) / 0.6);
    fitText(flash, 20, 208, 600, 18, 12, '600', '#9fe3da');
    ctx.globalAlpha = 1;
  }
  function draw(dt) {
    ctx.save();
    bg(); drawHud(); drawTable(); drawFlash(); drawTray(); drawBottom(); drawSparks(dt || 0);
    if (verdict) drawVerdict();
    ctx.restore();
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    var e = 1 - Math.pow(0.0005, dt);
    table.forEach(function (k) {
      var g = geo[k]; if (!g) return;
      if (!(drag && drag.k === k && drag.moved)) g.x += (g.tx - g.x) * e;
      g.y += (TY - g.y) * e;
    });
    draw(dt);
    requestAnimationFrame(loop);
  }

  // #hallitus-kansi draws a 1600×900 cover picture for the blog card
  var COVER = location.hash === '#hallitus-kansi';
  function resize() {
    if (COVER) { canvas.width = 1600; canvas.height = 900; ctx.setTransform(2.25, 0, 0, 2.25, 80, 0); draw(0); return; }
    var avail = Math.max(240, Math.min(root.querySelector('.hallitus-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw(0);
  }

  // ---------- input ----------
  function pos(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  function pieceAt(x, y) {
    for (var i = table.length - 1; i >= 0; i--) { var g = geo[table[i]]; if (x >= g.x && x <= g.x + g.w + 8 && y >= TY && y <= TY + PH) return table[i]; }
    return null;
  }
  canvas.addEventListener('pointerdown', function (e) {
    var p = pos(e);
    canvas.focus({ preventScroll: true });
    if (verdict) { if (since(verdict.at) > 0.9) verdict = null; return; }
    for (var i = 0; i < ORDER.length; i++) if (inside(chipRect(i), p.x, p.y)) { toggle(ORDER[i]); return; }
    if (inside(CLEAR, p.x, p.y)) { clearTable(); return; }
    if (inside(FORM, p.x, p.y)) { form(); return; }
    var k = pieceAt(p.x, p.y);
    if (k) {
      drag = { k: k, x0: p.x, grab: p.x - geo[k].x, moved: false };
      sel = k;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var p = pos(e), g = geo[drag.k];
    if (!drag.moved && Math.abs(p.x - drag.x0) > 6) drag.moved = true;
    if (!drag.moved) return;
    g.x = p.x - drag.grab;
    // slot the dragged piece where its centre now is
    var c = g.x + g.w / 2, others = table.filter(function (k) { return k !== drag.k; }), idx = 0;
    others.forEach(function (k) { if (geo[k].tx + geo[k].w / 2 < c) idx++; });
    var cur = table.indexOf(drag.k);
    if (idx !== cur) { table.splice(cur, 1); table.splice(idx, 0, drag.k); layout(); sfx.snap(); hud(); }
  });
  function endDrag() {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) toggle(d.k);
    else { layout(); var j = judge(table); say('Uusi istumajärjestys. Kitka on nyt ' + j.K + '.'); }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === 'm' || k === 'M') { setSound(!soundOn); return; }
    if (verdict) { if ((k === 'Enter' || k === ' ' || k === 'Escape') && since(verdict.at) > 0.9) { e.preventDefault(); verdict = null; } return; }
    var n = '1234567890'.indexOf(k);
    if (n >= 0) { e.preventDefault(); toggle(ORDER[n]); return; }
    if (k === 'Enter') { e.preventDefault(); form(); return; }
    if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); clearTable(); return; }
    if ((k === 'ArrowLeft' || k === 'ArrowRight') && sel && has(table, sel)) { e.preventDefault(); move(sel, k === 'ArrowLeft' ? -1 : 1); }
  });
  root.querySelectorAll('[data-act]').forEach(function (b) {
    b.addEventListener('click', function () { var a = b.getAttribute('data-act'); if (a === 'form') form(); else clearTable(); b.blur(); });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.add(); });
  window.addEventListener('resize', resize);

  // Test hook, only active with #hallitus-debug in the URL
  if (location.hash === '#hallitus-debug') {
    window.hallitusDebug = {
      set: function (arr) { verdict = null; table = arr.slice(); geo = {}; layout(); table.forEach(function (k) { geo[k].x = geo[k].tx; geo[k].y = TY; }); hud(); return this.info(); },
      form: function () { form(); return verdict && { name: verdict.name, head: verdict.head, prog: verdict.prog, news: verdict.news, months: verdict.j.months, K: verdict.j.K, seats: verdict.j.seats }; },
      close: function () { verdict = null; },
      info: function () { var j = judge(table); return { table: table.slice(), seats: j.seats, K: j.K, months: j.months, joints: j.joints, name: coalitionName(table, j.seats) }; },
      reset: function () { done = {}; best = 0; save(); hud(); }
    };
  }

  if (COVER) {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#0d1b29;overflow:hidden';
    canvas.style.cssText = 'display:block;width:1600px;height:900px'; document.body.appendChild(canvas);
    table = ['VIHR', 'SDP', 'KOK', 'PS', 'RKP']; layout();
    table.forEach(function (k) { geo[k].x = geo[k].tx; geo[k].y = TY; });
    flash = '';
  }
  setSound(soundOn);
  layout();
  hud();
  resize();
  requestAnimationFrame(loop);
})();
