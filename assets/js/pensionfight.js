/* Pension Fighter: the clash of generations. A one-on-one arcade fighting game. A young worker fights through three boomer
   opponents, from a lakeside sauna dock to a pensioners' association meeting hall. Original
   characters and art, drawn with canvas primitives. */
(function () {
  'use strict';

  var root = document.getElementById('pensionfight');
  if (!root) return;

  var W = 640, H = 360, FLOOR = 318, STEP = 1 / 120, GRAV = 1700, ROUND_TIME = 60;
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var BEST_KEY = 'pfight-best';

  var canvas = root.querySelector('canvas.pfight-board');
  var ctx = canvas.getContext('2d');
  var startBtn = root.querySelector('.pfight-start');
  var msgEl = root.querySelector('.pfight-msg');
  var heroSel = root.querySelector('.pfight-hero');
  var oppEl = root.querySelector('.pfight-opp'), roundEl = root.querySelector('.pfight-rounds');
  var scoreEl = root.querySelector('.pfight-score'), bestEl = root.querySelector('.pfight-best');

  // ---------- fighters ----------
  var HEROES = {
    pekka: {
      name: 'Pätkä-Pekka', title: 'keikkatyöläinen, 24 v.', k: 1.15, speed: 160, jump: 600, hp: 100, torso: 30,
      skin: '#f5cba7', top: '#16a085', pants: '#2c3e50', shoes: '#ecf0f1', hair: '#6e2c00',
      special: { name: 'Keikkalähetys', kind: 'box', speed: 340, dmg: 9 },
      super: { name: 'Pätkätyöputki', type: 'flurry', dmg: 3 },
      wins: ['Kolme työnantajaa, nolla lomaa. Tämä oli kevyttä.', 'Maksan eläkkeesi, kunhan maksat vuokrani.', 'Keikka hoidettu. Arvio: viisi tähteä.'],
      extra: function (P) { // backwards cap and a delivery backpack
        var h = P.head;
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(h[0], h[1] - 3, 13.5, Math.PI, 2 * Math.PI); ctx.fill();
        ctx.fillRect(h[0] - 22, h[1] - 6, 12, 4);
        ctx.fillStyle = '#e67e22'; rr(P.sh[0] - 34, P.sh[1] - 4, 22, 30, 3); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '800 5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KEIKKA', P.sh[0] - 23, P.sh[1] + 11);
      }
    },
    sanna: {
      name: 'Startup-Sanna', title: 'startup-yrittäjä, 27 v.', k: 1.12, speed: 170, jump: 620, hp: 95, torso: 28,
      skin: '#f0c8a0', top: '#1f3a5f', pants: '#5d6d7e', shoes: '#fdfefe', hair: '#1c2833',
      special: { name: 'Hype-pallo', kind: 'hype', speed: 380, dmg: 9 },
      super: { name: 'Exit-strategia', type: 'beam', dmg: 26 },
      wins: ['Pivotoin juuri voittoon.', 'Tämä oli vasta seed-kierros.', 'Disruptoin huoltosuhteen.'],
      extra: function (P) { // ponytail and a conference lanyard
        var h = P.head;
        ctx.fillStyle = '#1c2833'; ctx.beginPath(); ctx.ellipse(h[0] - 16, h[1] + 2, 5, 12, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e74c3c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(P.sh[0] - 6, P.sh[1] - 2); ctx.lineTo(P.sh[0] + 2, P.sh[1] + 18); ctx.lineTo(P.sh[0] + 8, P.sh[1] - 2); ctx.stroke();
        ctx.fillStyle = '#fdfefe'; ctx.fillRect(P.sh[0] - 3, P.sh[1] + 16, 10, 8);
      }
    }
  };
  var BOOMERS = [
    {
      name: 'Mökki-Matti', title: 'eläkeläinen, 71 v.', stage: 'mokki', k: 1.17, speed: 125, jump: 540, hp: 100, torso: 34,
      skin: '#f1c9a5', top: '#7d8b3a', pants: '#5d4037', shoes: '#3e2723', hair: '#d5d8dc',
      ai: { react: 0.34, block: 0.3, aggr: 0.45 },
      special: { name: 'Mökkiavain', kind: 'key', speed: 300, dmg: 9 },
      super: { name: 'Löylykiulu', type: 'wave', dmg: 24 },
      wins: ['Tein töitä 45 vuotta ilman kahvikonetta!', 'Mökkitie ei aurannut itseään.', 'Nuoret ei jaksa edes kantaa saunavettä.'],
      extra: function (P) { // bucket hat, glasses
        var h = P.head;
        ctx.fillStyle = '#6b7a2f'; ctx.fillRect(h[0] - 17, h[1] - 9, 34, 4); rr(h[0] - 11, h[1] - 20, 22, 13, 4); ctx.fill();
        ctx.strokeStyle = '#1c2833'; ctx.lineWidth = 1.2; ctx.strokeRect(h[0] + 2, h[1] - 4, 7, 5);
      }
    },
    {
      name: 'Asunto-Aila', title: 'sijoittaja, 68 v.', stage: 'katto', k: 1.13, speed: 135, jump: 560, hp: 105, torso: 30,
      skin: '#f3cfb3', top: '#6c3483', pants: '#2c3e50', shoes: '#922b21', hair: '#aab7b8',
      ai: { react: 0.27, block: 0.45, aggr: 0.6 },
      special: { name: 'Vuokralasku', kind: 'bill', speed: 340, dmg: 9 },
      super: { name: 'Neliöhintaraketti', type: 'spikes', dmg: 24 },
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
      name: 'Pääsihteeri Martti', title: 'eläkeläisjärjestön mutanttipääsihteeri', stage: 'sali', k: 1.5, speed: 105, jump: 500, hp: 140, torso: 42,
      skin: '#82c46c', top: '#b9770e', pants: '#5d6d7e', shoes: '#1c2833', hair: '#ecf0f1', mutant: true,
      ai: { react: 0.22, block: 0.55, aggr: 0.7 },
      special: { name: 'Lausuntokierros', kind: 'paper', speed: 300, dmg: 7, fan: 3 },
      super: { name: 'Rollaattorirynnäkkö', type: 'charge', dmg: 28 },
      wins: ['Aktiiviväestön ahneudelle on tehtävä loppu!', 'Lausunto on jo lähetetty.', 'Järjestömme vaatii täyttä indeksiä. Ja sinun eväsi.'],
      extra: function (P) { // white tufts, third eye, name badge
        var h = P.head;
        ctx.fillStyle = '#ecf0f1'; ctx.fillRect(h[0] - 15, h[1] - 6, 5, 10); ctx.fillRect(h[0] - 4, h[1] - 16, 10, 4);
        ctx.fillStyle = '#fdfefe'; ctx.beginPath(); ctx.arc(h[0] + 4, h[1] - 8, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(h[0] + 5, h[1] - 8, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fdfefe'; ctx.fillRect(P.sh[0] + 2, P.sh[1] + 8, 16, 7); ctx.fillStyle = '#1f618d'; ctx.fillRect(P.sh[0] + 2, P.sh[1] + 8, 16, 2);
      }
    }
  ];
  var STAGES = { mokki: 'Mökkilaituri', katto: 'Kattoterassi', sali: 'Järjestön kokoussali' };
  var MOVES = {
    punch: { start: 0.06, active: 0.08, rec: 0.14, reach: 56, dmg: 5, h: 'mid', push: 90 },
    kick: { start: 0.11, active: 0.1, rec: 0.22, reach: 76, dmg: 8, h: 'mid', push: 150 },
    low: { start: 0.09, active: 0.1, rec: 0.24, reach: 78, dmg: 7, h: 'low', push: 90 },
    air: { start: 0.05, active: 0.3, rec: 0, reach: 62, dmg: 8, h: 'high', push: 120 },
    special: { start: 0.2, active: 0, rec: 0.3 }
  };

  // ---------- state ----------
  var phase = 'idle', phaseT = 0, paused = false, heroKey = 'pekka', oppIdx = 0, round = 1, timer = ROUND_TIME;
  var p1, p2, projectiles = [], sparks = [], floats = [], freeze = 0, superText = null, shake = 0, banner = null, quote = null;
  var hideHud = false, score = 0, best = 0, keys = {}, last = 0, acc = 0, bgCache = {}, koSlow = 0;
  try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) { best = 0; }

  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fmt(n) { return Math.round(n).toLocaleString('fi-FI'); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function say(t) { if (msgEl) msgEl.textContent = t; }

  function makeFighter(def, x, face, ai) {
    return { def: def, x: x, y: 0, vx: 0, vy: 0, face: face, hp: def.hp, state: 'idle', t: 0, move: null, moveT: 0, hitDone: false,
      meter: 0, cool: 0, anim: Math.random() * 3, ctrl: {}, prev: {}, wins: 0, sup: null, ai: ai ? { t: 0.6, hold: 0, jumpKick: false } : null, koT: 0, hurtT: 0 };
  }

  // ---------- game flow ----------
  function newGame() {
    heroKey = heroSel && HEROES[heroSel.value] ? heroSel.value : 'pekka';
    oppIdx = 0; score = 0;
    startMatch();
  }
  function startMatch() {
    p1 = makeFighter(HEROES[heroKey], 180, 1, false);
    p2 = makeFighter(BOOMERS[oppIdx], 460, -1, true);
    round = 1; setPhase('vs', 2.6);
    say('Ottelu ' + (oppIdx + 1) + '/3: ' + p1.def.name + ' vastaan ' + p2.def.name + ', ' + p2.def.title + '.');
    run();
  }
  function startRound() {
    [p1, p2].forEach(function (f, i) {
      f.x = i ? 460 : 180; f.y = 0; f.vx = f.vy = 0; f.face = i ? -1 : 1; f.hp = f.def.hp; f.state = 'idle'; f.move = null; f.sup = null; f.cool = 0; f.koT = 0; f.ctrl = {}; f.prev = {};
      if (f.ai) { f.ai.t = 0.6; f.ai.hold = 0; }
    });
    projectiles = []; sparks = []; floats = []; freeze = 0; superText = null; quote = null; timer = ROUND_TIME;
    setPhase('intro', 2.0);
  }
  function setPhase(p, t) { phase = p; phaseT = t; hud(); }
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
    }
    var text = why === 'time' ? 'AIKA LOPPUI' : winner === p1 ? 'ELÄKKEELLE!' : winner === p2 ? 'LOMAUTETTU!' : 'TASAPELI';
    banner = { text: text, color: winner === p1 ? '#f4d03f' : '#f1948a' };
    if (loser && loser.state !== 'ko' && winner) { loser.state = 'ko'; loser.koT = 0; loser.vy = 200; loser.y = Math.max(loser.y, 0.01); loser.vx = -loser.face * 80; }
    koSlow = why === 'ko' ? 0.8 : 0; projectiles = [];
    setPhase('ko', 2.6);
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
    if (won && oppIdx < BOOMERS.length - 1) { oppIdx++; startMatch(); return; }
    if (won) {
      saveBest();
      setPhase('victory', 0);
      say(p1.def.name + ' voitti kaikki kolme. Seuraavana päivänä hän maksoi taas työeläkemaksunsa, kuten kaikki muutkin. Huoltosuhde voitti, niin kuin aina. Pisteet ' + fmt(score) + '.');
      startBtn.textContent = 'Uusi peli';
    } else {
      saveBest();
      setPhase('over', 0);
      say(p2.def.name + ' voitti. Jatka samasta ottelusta, mutta pisteet puolittuvat.');
      startBtn.textContent = 'Jatka';
    }
    hud();
  }
  function saveBest() { if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* ignore */ } } }

  // ---------- update ----------
  function update(dt) {
    if (phase === 'vs') { phaseT -= dt; if (phaseT <= 0) startRound(); return; }
    if (phase === 'intro') { phaseT -= dt; idleFighters(dt); if (phaseT <= 0) setPhase('fight', 0); return; }
    if (phase === 'match') { phaseT -= dt; idleFighters(dt); effects(dt); if (phaseT <= 0) afterMatch(); return; }
    if (phase !== 'fight' && phase !== 'ko') return;
    effects(dt);
    if (freeze > 0) { freeze -= dt; if (freeze <= 0) superText = null; return; }
    if (phase === 'ko') {
      phaseT -= dt;
      var sdt = koSlow > 0 ? dt * 0.35 : dt; koSlow -= dt;
      p1.ctrl = {}; p2.ctrl = {};
      stepFighter(p1, p2, sdt); stepFighter(p2, p1, sdt); updateProjectiles(sdt);
      [p1, p2].forEach(function (f) { if (f.state !== 'ko' && f.y === 0 && phaseT < 1.8 && f.hp > 0) f.state = 'win'; });
      if (phaseT <= 0) afterRound();
      return;
    }
    timer -= dt;
    aiThink(p2, p1, dt);
    p1.ctrl = { left: keys.left, right: keys.right, up: keys.up, down: keys.down, punch: keys.punch, kick: keys.kick, special: keys.special, super: keys.super };
    stepFighter(p1, p2, dt); stepFighter(p2, p1, dt);
    updateProjectiles(dt);
    separate();
    if (p1.hp <= 0 || p2.hp <= 0) endRound(p1.hp <= 0 && p2.hp <= 0 ? null : p1.hp > 0 ? p1 : p2, 'ko');
    else if (timer <= 0) { timer = 0; var a = p1.hp / p1.def.hp, b = p2.hp / p2.def.hp; endRound(a === b ? null : a > b ? p1 : p2, 'time'); }
    hud();
  }
  function idleFighters(dt) { [p1, p2].forEach(function (f) { f.anim += dt; if (f.state === 'hit' || f.state === 'block') f.state = 'idle'; }); }
  function effects(dt) {
    if (shake > 0) shake = Math.max(0, shake - dt * 30);
    sparks = sparks.filter(function (s) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 400 * dt; return s.t > 0; });
    floats = floats.filter(function (s) { s.t -= dt; s.y -= 40 * dt; return s.t > 0; });
    [p1, p2].forEach(function (f) { if (f.hurtT > 0) f.hurtT -= dt; });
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
        else if (c.up) { f.state = 'jump'; f.vy = d.jump; f.vx = dir * d.speed * 1.1; f.y = 0.01; f.airAtk = false; }
        else if (c.down) f.state = 'crouch';
        else if (dir) { f.state = 'walk'; f.x += dir * d.speed * (dir === f.face ? 1 : 0.75) * dt; }
        else f.state = 'idle';
      }
    }
    // gravity and air movement
    if (f.y > 0 || f.vy > 0) {
      f.y += f.vy * dt; f.vy -= GRAV * dt; f.x += f.vx * dt;
      if (f.y <= 0) {
        f.y = 0; f.vy = 0; f.vx = f.state === 'ko' ? f.vx : 0; f.airAtk = false;
        if (f.state === 'jump' || (f.state === 'attack' && f.move === 'air')) { f.state = 'idle'; f.move = null; }
        if (f.state === 'hit') f.t = Math.min(f.t, 0.15);
      }
    } else if (f.state === 'ko') { f.x += f.vx * dt; f.vx *= Math.exp(-5 * dt); }
    f.x = clamp(f.x, 28, W - 28);
    if (f.state === 'ko') f.x = f.face > 0 ? Math.max(f.x, 140 * f.def.k) : Math.min(f.x, W - 140 * f.def.k); // keep the fallen body on screen
    f.prev = { left: c.left, right: c.right, up: c.up, down: c.down, punch: c.punch, kick: c.kick, special: c.special, super: c.super };
  }

  function startMove(f, m) { f.state = 'attack'; f.move = m; f.moveT = 0; f.hitDone = false; f.spawned = false; }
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
      burst(hx, hy, '#d6eaf8', 5);
    } else {
      d.hp -= dmg; d.state = 'hit'; d.t = 0.32; d.vx = sign * push; d.move = null; d.sup = null; d.hurtT = 0.12;
      if (d.y > 0) { d.vy = 260; d.vx = sign * push; }
      a.meter = Math.min(100, a.meter + dmg * 1.4); d.meter = Math.min(100, d.meter + dmg * 0.9);
      if (a === p1) score += dmg * 10;
      burst(hx, hy, dmg >= 20 ? '#f4d03f' : '#fdfefe', dmg >= 20 ? 16 : 8);
      floats.push({ x: hx, y: hy - 10, text: '-' + dmg, t: 0.8, color: a === p1 ? '#f4d03f' : '#f1948a' });
      if (dmg >= 20) shake = 8; else shake = Math.max(shake, 2);
    }
    if (d.hp <= 0) { d.hp = 0; d.state = 'ko'; d.koT = 0; d.vy = 320; d.y = Math.max(d.y, 0.01); d.vx = sign * 140; shake = 10; }
  }
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 160; sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, t: 0.3 + Math.random() * 0.2, color: color }); }
  }

  function spawnSpecial(f) {
    var s = f.def.special, n = s.fan || 1;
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
          q.dead = true; p.dead = true; burst((p.x + q.x) / 2, FLOOR - p.y, '#f9e79f', 8);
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
    f.meter = 0; f.state = 'super'; f.sup = { type: f.def.super.type, t: 0, hit: false, tick: 0, spawned: false, mark: null };
    freeze = 0.7; superText = { name: f.def.super.name, who: f.def.name, color: f === p1 ? '#f4d03f' : '#f1948a' };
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
      if (s.t > 0.75 && !s.hit) { s.hit = true; if (Math.abs(o.x - s.mark) < 55 && o.y < 150) applyHit(f, o, dmg, 160, 'mid'); shake = 6; }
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
    var a = f.ai, lv = f.def.ai, c = f.ctrl;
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
    var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), i, g;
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
      for (i = 0; i < 14; i++) {
        var bw = 40 + (i * 13) % 30, bh = 90 + (i * 53) % 120, bx = i * 48 - 10;
        x.fillStyle = i % 2 ? '#212f3c' : '#283747'; x.fillRect(bx, 300 - bh, bw, bh);
        x.fillStyle = 'rgba(247,220,111,0.75)'; for (var wy = 300 - bh + 8; wy < 290; wy += 14) for (var wx = bx + 5; wx < bx + bw - 6; wx += 10) if ((wx * 7 + wy * 3) % 5 < 2) x.fillRect(wx, wy, 5, 7);
      }
      x.strokeStyle = '#f39c12'; x.lineWidth = 3; x.beginPath(); x.moveTo(520, 300); x.lineTo(520, 60); x.lineTo(630, 60); x.moveTo(430, 60); x.lineTo(520, 60); x.stroke(); // crane
      x.fillStyle = '#fdfefe'; x.fillRect(60, 196, 120, 44); x.fillStyle = '#c0392b'; x.font = '900 22px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('MYYDÄÄN', 120, 210);
      x.fillStyle = '#1c2833'; x.font = '700 11px ' + FONT; x.fillText('9 800 €/m²', 120, 230); x.fillStyle = '#7f8c8d'; x.fillRect(116, 240, 8, 60);
      x.fillStyle = '#839192'; x.fillRect(0, 300, W, 60); x.fillStyle = '#717d7e'; for (i = 0; i < W; i += 32) x.fillRect(i, 300, 1, 60); x.fillRect(0, 330, W, 1);
      x.fillStyle = '#566573'; x.fillRect(0, 286, W, 14); x.fillStyle = '#abb2b9'; for (i = 0; i < W; i += 20) x.fillRect(i, 260, 3, 26); x.fillRect(0, 258, W, 3); // railing
    } else {
      x.fillStyle = '#7e5109'; x.fillRect(0, 0, W, 300); x.fillStyle = '#6e4508'; for (i = 0; i < W; i += 24) x.fillRect(i, 0, 2, 300);
      x.fillStyle = '#922b21'; x.fillRect(40, 70, 560, 44); x.fillStyle = '#fdfefe'; x.font = '900 23px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('AKTIIVIVÄESTÖN AHNEUDELLE ON TEHTÄVÄ LOPPU!', 320, 93, 540);
      x.fillStyle = '#fdfefe'; x.fillRect(470, 128, 120, 70); x.fillStyle = '#1c2833'; x.font = '700 10px ' + FONT; x.fillText('ESITYSLISTA', 530, 140);
      x.font = '500 9px ' + FONT; ['1. Indeksi', '2. Indeksi', '3. Kahvi ja pulla', '4. Muut asiat (indeksi)'].forEach(function (t, j) { x.textAlign = 'left'; x.fillText(t, 478, 156 + j * 11); });
      for (i = 0; i < 9; i++) { // audience in the back rows
        var ax = 30 + i * 70, ay = 236;
        x.fillStyle = '#5d6d7e'; x.fillRect(ax - 14, ay, 28, 34); x.fillStyle = ['#d5d8dc', '#aab7b8', '#ecf0f1'][i % 3]; x.beginPath(); x.arc(ax, ay - 8, 11, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#f1c9a5'; x.beginPath(); x.arc(ax, ay - 5, 9, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = '#4a235a'; for (i = 0; i < 9; i++) x.fillRect(16 + i * 70, 262, 28, 38);
      x.fillStyle = '#ecf0f1'; x.fillRect(250, 236, 120, 8); x.fillStyle = '#a04000'; x.fillRect(260, 244, 6, 56); x.fillRect(354, 244, 6, 56);
      x.fillStyle = '#c0392b'; x.fillRect(270, 220, 14, 18); x.fillStyle = '#e59866'; [300, 318, 336].forEach(function (bx2) { x.beginPath(); x.ellipse(bx2, 232, 8, 5, 0, 0, Math.PI * 2); x.fill(); });
      x.fillStyle = '#a04000'; x.fillRect(0, 300, W, 60); x.fillStyle = '#873600'; for (i = 0; i < W; i += 28) { x.fillRect(i, 300, 1, 60); } x.fillRect(0, 300, W, 3);
    }
    bgCache[key] = c; return c;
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
    if (s === 'idle' || s === 'intro') shift(P, UPPER, 0, bob);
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
  function limb(a, b, c, w, col) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.stroke(); }
  function drawFighter(f) {
    var d = f.def, P = pose(f);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(f.x, FLOOR + 2, 28 * d.k * Math.max(0.5, 1 - f.y / 300), 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(f.x, FLOOR - f.y);
    if (f.state === 'ko') { var fall = Math.min(1, f.koT / 0.45); ctx.rotate(-f.face * fall * Math.PI / 2); ctx.translate(0, fall * 8); }
    ctx.scale(f.face * d.k, d.k);
    if (f.hurtT > 0) ctx.globalAlpha = 0.7;
    limb(P.sh, P.eB, P.hB, 10, shade(d.top, 0.8)); dot(P.hB, 5.5, d.skin);
    limb(P.hip, P.kB, P.fB, 13, shade(d.pants, 0.8)); shoe(P.fB, d.shoes);
    ctx.strokeStyle = d.top; ctx.lineWidth = d.torso; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(P.hip[0], P.hip[1] - 6); ctx.lineTo(P.sh[0], P.sh[1] + 4); ctx.stroke();
    ctx.fillStyle = d.pants; ctx.beginPath(); ctx.ellipse(P.hip[0], P.hip[1], d.torso / 2 + 1, 9, 0, 0, Math.PI * 2); ctx.fill();
    limb(P.hip, P.kF, P.fF, 13, d.pants); shoe(P.fF, d.shoes);
    // head
    var h = P.head;
    ctx.fillStyle = d.skin; ctx.beginPath(); ctx.arc(h[0], h[1], 13, 0, Math.PI * 2); ctx.fill();
    if (!d.mutant) { ctx.fillStyle = d.hair; ctx.beginPath(); ctx.arc(h[0] - 2, h[1] - 3, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
    var ko = f.state === 'ko', hurt = f.state === 'hit';
    ctx.fillStyle = '#1c2833';
    if (ko || hurt) { ctx.fillRect(h[0] + 4, h[1] - 2, 5, 1.6); } else { ctx.beginPath(); ctx.arc(h[0] + 7, h[1] - 1, 1.8, 0, Math.PI * 2); ctx.fill(); }
    if (d.mutant) { ctx.beginPath(); ctx.arc(h[0], h[1] - 1, 1.8, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#922b21'; ctx.fillRect(h[0] + 4, h[1] + 6, f.state === 'attack' || f.state === 'super' || f.state === 'win' ? 7 : 5, f.state === 'win' || f.state === 'super' ? 3 : 1.5);
    if (d.extra) d.extra(P);
    limb(P.sh, P.eF, P.hF, 10, d.top); dot(P.hF, 6, d.skin);
    if (f.state === 'super' && f.sup && f.sup.type === 'charge') drawRollator();
    ctx.restore();
  }
  function dot(p, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill(); }
  function shoe(p, col) { ctx.fillStyle = col; rr(p[0] - 7, p[1] - 5, 17, 7, 3); ctx.fill(); }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return 'rgb(' + Math.round(r * f) + ',' + Math.round(g * f) + ',' + Math.round(b * f) + ')';
  }
  function drawRollator() {
    ctx.strokeStyle = '#a6acaf'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(40, -72); ctx.lineTo(70, -72); ctx.lineTo(74, -4); ctx.moveTo(44, -72); ctx.lineTo(46, -4); ctx.moveTo(46, -36); ctx.lineTo(72, -36); ctx.stroke();
    ctx.fillStyle = '#c0392b'; ctx.fillRect(48, -50, 22, 12);
    ctx.fillStyle = '#1c2833'; dot([46, -3], 4, '#1c2833'); dot([74, -3], 4, '#1c2833');
  }

  function drawProjectile(p) {
    var x = p.x, y = FLOOR - p.y, spin = p.t * 12;
    ctx.save(); ctx.translate(x, y);
    if (p.kind === 'box') { ctx.rotate(spin * 0.5); ctx.fillStyle = '#e67e22'; ctx.fillRect(-12, -12, 24, 24); ctx.fillStyle = '#fff'; ctx.font = '800 6px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KEIKKA', 0, 0.5); }
    else if (p.kind === 'hype') {
      var g = ctx.createRadialGradient(0, 0, 2, 0, 0, 18); g.addColorStop(0, '#fdfefe'); g.addColorStop(0.4, '#5dade2'); g.addColorStop(1, 'rgba(93,173,226,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b4f72'; ctx.font = '900 7px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HYPE', 0, 0.5);
    } else if (p.kind === 'key') { ctx.rotate(spin); ctx.strokeStyle = '#f4d03f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, 0, 5, 0, Math.PI * 2); ctx.moveTo(-1, 0); ctx.lineTo(12, 0); ctx.moveTo(8, 0); ctx.lineTo(8, 5); ctx.moveTo(12, 0); ctx.lineTo(12, 5); ctx.stroke(); }
    else if (p.kind === 'bill') { ctx.rotate(Math.sin(spin) * 0.3); ctx.fillStyle = '#f5b7b1'; ctx.fillRect(-11, -14, 22, 28); ctx.fillStyle = '#922b21'; ctx.font = '800 13px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('€', 0, -2); ctx.font = '700 5px ' + FONT; ctx.fillText('VUOKRA', 0, 9); }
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
      var x0 = f.x + f.face * 46 * k, x1 = f.face > 0 ? W : 0, y = FLOOR - f.y - 86 * k, a = 0.6 + Math.sin(s.t * 50) * 0.2;
      ctx.fillStyle = 'rgba(93,173,226,' + a + ')'; ctx.fillRect(Math.min(x0, x1), y - 18, Math.abs(x1 - x0), 36);
      ctx.fillStyle = 'rgba(253,254,254,0.9)'; ctx.fillRect(Math.min(x0, x1), y - 7, Math.abs(x1 - x0), 14);
      ctx.fillStyle = '#1b4f72'; ctx.font = '900 12px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var bx = x0 + f.face * 40; f.face > 0 ? bx < W : bx > 0; bx += f.face * 90) ctx.fillText('EXIT €€€', bx, y + 0.5);
    }
    if (s.type === 'spikes' && s.mark != null) {
      if (s.t < 0.75) { ctx.fillStyle = 'rgba(231,76,60,' + (0.3 + Math.sin(s.t * 30) * 0.2) + ')'; ctx.beginPath(); ctx.ellipse(s.mark, FLOOR + 2, 50, 8, 0, 0, Math.PI * 2); ctx.fill(); }
      else if (s.t < 1.25) {
        var hgt = Math.min(1, (s.t - 0.75) / 0.12) * 170;
        ctx.fillStyle = '#27ae60'; ctx.beginPath(); ctx.moveTo(s.mark - 18, FLOOR); ctx.lineTo(s.mark - 18, FLOOR - hgt + 30); ctx.lineTo(s.mark - 40, FLOOR - hgt + 30); ctx.lineTo(s.mark, FLOOR - hgt); ctx.lineTo(s.mark + 40, FLOOR - hgt + 30); ctx.lineTo(s.mark + 18, FLOOR - hgt + 30); ctx.lineTo(s.mark + 18, FLOOR); ctx.fill();
        ctx.fillStyle = '#fdfefe'; ctx.font = '900 11px ' + FONT; ctx.textAlign = 'center'; ctx.save(); ctx.translate(s.mark, FLOOR - hgt / 2 + 10); ctx.rotate(-Math.PI / 2); ctx.fillText('€/m² ↑', 0, 4); ctx.restore();
      }
    }
    if (s.type === 'flurry' && s.t > 0.12 && s.t < 0.9) {
      ctx.strokeStyle = 'rgba(253,254,254,0.6)'; ctx.lineWidth = 2;
      for (var i = 0; i < 5; i++) { var ly = FLOOR - 30 - i * 22; ctx.beginPath(); ctx.moveTo(f.x - f.face * 30, ly); ctx.lineTo(f.x - f.face * 70, ly); ctx.stroke(); }
    }
  }

  // ---------- drawing: hud and overlays ----------
  function drawHud() {
    [p1, p2].forEach(function (f, i) {
      var w = 250, x0 = i ? W - 16 - w : 16, y0 = 14, frac = Math.max(0, f.hp / f.def.hp);
      ctx.fillStyle = 'rgba(23,32,42,0.85)'; rr(x0 - 4, y0 - 4, w + 8, 24, 5); ctx.fill();
      ctx.fillStyle = '#641e16'; ctx.fillRect(x0, y0, w, 16);
      ctx.fillStyle = frac > 0.3 ? '#f4d03f' : '#e74c3c';
      if (i) ctx.fillRect(x0 + w * (1 - frac), y0, w * frac, 16); else ctx.fillRect(x0, y0, w * frac, 16);
      ctx.fillStyle = '#fdfefe'; ctx.font = '800 12px ' + FONT; ctx.textBaseline = 'middle'; ctx.textAlign = i ? 'right' : 'left';
      ctx.fillText(f.def.name.toUpperCase(), i ? W - 16 : 16, 44);
      for (var r = 0; r < 2; r++) { ctx.fillStyle = r < f.wins ? '#f4d03f' : 'rgba(253,254,254,0.25)'; ctx.beginPath(); ctx.arc(i ? W - 290 + r * 14 : 284 - r * 14, 44, 5, 0, Math.PI * 2); ctx.fill(); }
      // super meter
      var mw = 150, mx = i ? W - 16 - mw : 16, my = H - 22, full = f.meter >= 100;
      ctx.fillStyle = 'rgba(23,32,42,0.8)'; rr(mx - 3, my - 3, mw + 6, 14, 4); ctx.fill();
      ctx.fillStyle = full ? (Math.sin(performance.now() / 90) > 0 ? '#5dade2' : '#f4d03f') : '#2e86c1';
      if (i) ctx.fillRect(mx + mw * (1 - f.meter / 100), my, mw * f.meter / 100, 8); else ctx.fillRect(mx, my, mw * f.meter / 100, 8);
      ctx.fillStyle = '#fdfefe'; ctx.font = '800 9px ' + FONT; ctx.textAlign = i ? 'right' : 'left';
      ctx.fillText(full ? (i ? 'SUPER!' : 'SUPER VALMIS (F)') : 'INDEKSI', i ? mx - 8 : mx + mw + 8, my + 4.5);
    });
    ctx.fillStyle = 'rgba(23,32,42,0.9)'; rr(W / 2 - 24, 8, 48, 36, 6); ctx.fill();
    ctx.fillStyle = timer < 10 ? '#e74c3c' : '#fdfefe'; ctx.font = '900 22px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(timer)), W / 2, 27);
  }
  function bigText(t, y, size, color) {
    ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(4, size / 7); ctx.strokeStyle = '#17202a'; ctx.lineJoin = 'round'; ctx.strokeText(t, W / 2, y);
    ctx.fillStyle = color; ctx.fillText(t, W / 2, y);
  }
  function drawVs() {
    var a = HEROES[heroKey], b = BOOMERS[oppIdx];
    ctx.drawImage(stageBg(b.stage), 0, 0);
    ctx.fillStyle = 'rgba(23,32,42,0.78)'; ctx.fillRect(0, 0, W, H);
    var fa = makeFighter(a, 170, 1, false), fb = makeFighter(b, 470, -1, false); fa.state = fb.state = 'win'; fa.anim = fb.anim = performance.now() / 1000;
    ctx.save(); ctx.translate(0, -20); drawFighter(fa); drawFighter(fb); ctx.restore();
    bigText('VS', 150, 64, '#f4d03f');
    ctx.font = '800 16px ' + FONT; ctx.fillStyle = '#fdfefe'; ctx.textAlign = 'center';
    ctx.fillText(a.name, 170, 326); ctx.fillText(b.name, 470, 326);
    ctx.font = '500 11px ' + FONT; ctx.fillStyle = '#aeb6bf'; ctx.fillText(a.title, 170, 344); ctx.fillText(b.title, 470, 344);
    ctx.font = '700 13px ' + FONT; ctx.fillStyle = '#f5b041'; ctx.fillText('Ottelu ' + (oppIdx + 1) + '/3 · ' + STAGES[b.stage], W / 2, 40);
  }
  function draw() {
    ctx.save();
    if (phase === 'vs') { drawVs(); ctx.restore(); return; }
    if (!p1) { p1 = makeFighter(HEROES[heroKey], 180, 1, false); p2 = makeFighter(BOOMERS[0], 460, -1, true); }
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    ctx.drawImage(stageBg(p2.def.stage), 0, 0);
    var order = p1.state === 'attack' || p1.state === 'super' ? [p2, p1] : [p1, p2];
    order.forEach(drawFighter);
    drawSuperFx(p1); drawSuperFx(p2);
    projectiles.forEach(drawProjectile);
    sparks.forEach(function (s) { ctx.fillStyle = s.color; ctx.fillRect(s.x - 2, s.y - 2, 4, 4); });
    floats.forEach(function (s) { ctx.globalAlpha = Math.min(1, s.t * 2); ctx.fillStyle = s.color; ctx.font = '900 16px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(s.text, s.x, s.y); ctx.globalAlpha = 1; });
    ctx.restore();
    if (phase === 'idle') {
      ctx.fillStyle = 'rgba(23,32,42,0.6)'; ctx.fillRect(0, 0, W, H);
      bigText('PENSION FIGHTER', H / 2 - 56, 48, '#f4d03f');
      ctx.fillStyle = '#f5b041'; ctx.font = '800 16px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('THE CLASH OF GENERATIONS', W / 2, H / 2 - 18);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('Nuori työssäkäyvä vastaan kolme suurten ikäluokkien ottelijaa', W / 2, H / 2 + 14);
      ctx.fillStyle = '#aeb6bf'; ctx.font = '500 13px ' + FONT; ctx.fillText('Valitse taistelija ja paina Aloita', W / 2, H / 2 + 40);
      return;
    }
    if (!hideHud) drawHud();
    if (superText) {
      ctx.fillStyle = 'rgba(23,32,42,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(23,32,42,0.85)'; ctx.fillRect(0, H / 2 - 40, W, 72);
      bigText(superText.name.toUpperCase() + '!', H / 2 - 10, 30, superText.color);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 13px ' + FONT; ctx.textAlign = 'center'; ctx.fillText(superText.who + ' käyttää superliikkeen', W / 2, H / 2 + 20);
    }
    if (phase === 'intro') bigText(phaseT > 0.8 ? 'ERÄ ' + round : 'TAISTELE!', H / 2 - 30, 52, phaseT > 0.8 ? '#fdfefe' : '#f4d03f');
    else if (phase === 'ko' && banner) bigText(banner.text, H / 2 - 30, 48, banner.color);
    else if (phase === 'match' && quote) {
      bigText(quote.who === p1 ? 'OTTELU VOITETTU' : 'OTTELU HÄVITTY', H / 2 - 60, 36, quote.who === p1 ? '#f4d03f' : '#f1948a');
      ctx.font = 'italic 700 15px ' + FONT; var tw = ctx.measureText(quote.text).width + 24;
      ctx.fillStyle = 'rgba(253,254,254,0.95)'; rr(W / 2 - tw / 2, H / 2 - 30, tw, 32, 10); ctx.fill();
      ctx.fillStyle = '#1c2833'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('”' + quote.text + '”', W / 2, H / 2 - 13);
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 12px ' + FONT; ctx.fillText('– ' + quote.who.def.name, W / 2, H / 2 + 16);
    } else if (phase === 'victory') {
      ctx.fillStyle = 'rgba(23,32,42,0.72)'; ctx.fillRect(0, 0, W, H);
      bigText('KAIKKI KOLME VOITETTU', H / 2 - 50, 34, '#f4d03f');
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('Seuraavana aamuna työeläkemaksu lähti taas palkasta.', W / 2, H / 2 - 6);
      ctx.fillText('Huoltosuhde voitti, niin kuin aina.', W / 2, H / 2 + 16);
      ctx.fillStyle = '#f5b041'; ctx.font = '800 16px ' + FONT; ctx.fillText('Pisteet ' + fmt(score) + (best ? ' · ennätys ' + fmt(best) : ''), W / 2, H / 2 + 50);
    } else if (phase === 'over') {
      ctx.fillStyle = 'rgba(23,32,42,0.72)'; ctx.fillRect(0, 0, W, H);
      bigText('LOMAUTETTU', H / 2 - 40, 44, '#f1948a');
      ctx.fillStyle = '#eaf2f8'; ctx.font = '600 15px ' + FONT; ctx.textAlign = 'center'; ctx.fillText('Paina Jatka ja yritä uudelleen. Pisteet puolittuvat.', W / 2, H / 2 + 4);
      ctx.fillStyle = '#f5b041'; ctx.font = '800 15px ' + FONT; ctx.fillText('Pisteet ' + fmt(score), W / 2, H / 2 + 32);
    }
    if (paused) { ctx.fillStyle = 'rgba(23,32,42,0.6)'; ctx.fillRect(0, 0, W, H); bigText('TAUKO', H / 2, 44, '#d6eaf8'); }
  }

  function hud() {
    if (oppEl) oppEl.textContent = (oppIdx + 1) + '/3 ' + BOOMERS[oppIdx].name;
    if (roundEl) roundEl.textContent = p1 ? p1.wins + '–' + p2.wins : '0–0';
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
    paused = !paused; startBtn.textContent = paused ? 'Jatka' : 'Tauko';
    if (!paused) { last = performance.now(); requestAnimationFrame(loop); } else draw();
  }

  // ---------- input ----------
  var KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'punch', A: 'punch', j: 'punch', J: 'punch',
    s: 'kick', S: 'kick', k: 'kick', K: 'kick', d: 'special', D: 'special', l: 'special', L: 'special', f: 'super', F: 'super', ';': 'super' };
  function active() { return phase !== 'idle' && phase !== 'over' && phase !== 'victory'; }
  document.addEventListener('keydown', function (e) {
    if (!active()) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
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
  startBtn.addEventListener('click', function () {
    if (phase === 'over') { score = Math.floor(score / 2); startMatch(); }
    else if (phase === 'idle' || phase === 'victory') newGame();
    else togglePause();
    startBtn.blur(); canvas.focus({ preventScroll: true });
  });
  if (heroSel) heroSel.addEventListener('change', function () { if (phase === 'idle') { heroKey = heroSel.value; p1 = null; draw(); } });

  function resize() {
    var avail = Math.max(240, Math.min(root.querySelector('.pfight-board-wrap').clientWidth, W * 1.2, ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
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
        return { phase: phase, round: round, opp: oppIdx, timer: Math.round(timer * 10) / 10, score: score, p1: fi(p1), p2: fi(p2), projectiles: projectiles.length, superText: superText && superText.name };
      },
      start: function (hero) { if (hero && heroSel) heroSel.value = hero; newGame(); paused = true; },
      step: function (sec) { var n = Math.round(sec / STEP); for (var i = 0; i < n; i++) update(STEP); draw(); return this.info(); },
      set: function (o) { if ('phase' in o) phase = o.phase; if ('oppIdx' in o) oppIdx = o.oppIdx; if ('timer' in o) timer = o.timer; if ('phaseT' in o) phaseT = o.phaseT; if ('paused' in o) paused = o.paused; if ('hideHud' in o) hideHud = o.hideHud; },
      f: function () { return [p1, p2]; }, keys: keys, canvas: canvas, draw: draw,
      sup: function (i) { var f = i ? p2 : p1; f.state = 'idle'; f.y = 0; startSuper(f, i ? p1 : p2); },
      match: function (i) { oppIdx = i; startMatch(); paused = true; }
    };
  }

  window.addEventListener('resize', resize);
  resize(); hud();
})();
