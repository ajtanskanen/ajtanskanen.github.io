/* Säätytalo 2027: a government negotiation game.
   The seats of the April 2027 election follow the latest poll. Pick the prime minister's party, invite partners
   until there are 101 seats, then negotiate the programme table by table. The finance ministry demands
   3 billion euros of fiscal adjustment for 2028, and every cut or tax raises someone's blood pressure.
   A party whose satisfaction falls too low walks out. */
(function () {
  'use strict';

  var root = document.getElementById('saatytalo');
  if (!root) return;

  var W = 640, H = 400;
  var canvas = root.querySelector('canvas.saatytalo-board');
  var ctx = canvas.getContext('2d');
  var soundBtn = root.querySelector('.saatytalo-sound'), msgEl = root.querySelector('.saatytalo-msg');
  var phaseEl = root.querySelector('.saatytalo-phase'), seatsEl = root.querySelector('.saatytalo-seats');
  var saveEl = root.querySelector('.saatytalo-save'), bestEl = root.querySelector('.saatytalo-best');
  var FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  var TARGET = 3000; // million euros of adjustment for 2028

  // ---------- parties ----------
  // poll: support in the latest poll, Verian, fieldwork 16.11.–12.12.2026
  var POLL = 'Verian, kenttätyö 16.11.–12.12.2026';
  var P = {
    SDP: { name: 'SDP', c: '#e11931', t: '#fff', poll: 22.6, s23: 43 },
    PS: { name: 'Perussuomalaiset', c: '#f2c94c', t: '#15212a', poll: 15.8, s23: 46 },
    KOK: { name: 'Kokoomus', c: '#1b5e9c', t: '#fff', poll: 15.5, s23: 48 },
    KESK: { name: 'Keskusta', c: '#0b8a3e', t: '#fff', poll: 14.1, s23: 23 },
    VAS: { name: 'Vasemmistoliitto', c: '#a3195b', t: '#fff', poll: 12.1, s23: 11 },
    VIHR: { name: 'Vihreät', c: '#6abf2e', t: '#15212a', poll: 8.7, s23: 13 },
    RKP: { name: 'RKP', c: '#f6e3a1', t: '#15212a', poll: 4.0, s23: 9, bonus: 1.35 },
    KD: { name: 'KD', c: '#2c3e94', t: '#fff', poll: 2.6, s23: 5 },
    LIIK: { name: 'Liike Nyt', c: '#7b3fa0', t: '#fff', poll: 2.6, s23: 1, bonus: 0.5, short: 'LN' },
    AHV: { name: 'Ahvenanmaa', c: '#3aa0d8', t: '#fff', s23: 1, short: 'ÅL' }
  };
  var ORDER = ['SDP', 'PS', 'KOK', 'KESK', 'VAS', 'VIHR', 'RKP', 'KD', 'LIIK', 'AHV'];
  function abbr(k) { return P[k].short || k; }
  // stated before the 2023 election: these parties would not govern with the Finns Party
  var RED = { VIHR: ['PS'], VAS: ['PS'] };
  function clash(a, b) { return (RED[a] && RED[a].indexOf(b) >= 0) || (RED[b] && RED[b].indexOf(a) >= 0); }

  // ---------- the negotiation tables ----------
  // e: effect on the 2028 balance in million euros (+ strengthens), rough estimates
  // p: how the parties feel, -2 … +2; d: the party that demands it
  // real: what counts on the net expenditure path when it differs from e; n: a note on how the path counts it
  var TABLES = [
    { name: 'Verotus', m: [
      { id: 'alv', t: 'Arvonlisäveron yleistä kantaa nostetaan prosenttiyksiköllä', e: 900, p: 'KOK-1 PS-2 SDP-1 KESK-1 VAS-2 KD-1 LIIK-1' },
      { id: 'ansio', t: 'Ansiotuloveroa kevennetään keski- ja suurituloisilta', e: -500, p: 'KOK+2 LIIK+2 PS+1 RKP+1 SDP-2 VAS-2 VIHR-1', d: 'KOK' },
      { id: 'paaoma', t: 'Pääomatuloveron ylempää kantaa nostetaan', e: 150, p: 'SDP+2 VAS+2 VIHR+1 KOK-2 LIIK-2 RKP-1' },
      { id: 'polttoaine', t: 'Polttoaineveroa alennetaan', e: -250, p: 'PS+2 KESK+2 KD+1 VIHR-2 VAS-1 SDP-1', d: 'PS' },
      { id: 'haitta', t: 'Alkoholi-, tupakka- ja sokeriveroja korotetaan', e: 200, p: 'KD+2 SDP+1 VIHR+1 VAS+1 PS-1 LIIK-1' },
      { id: 'yhteiso', t: 'Yhteisöveroa korotetaan prosenttiyksiköllä', e: 300, p: 'VAS+2 SDP+1 KOK-2 LIIK-2 PS-1 RKP-1 KESK-1' }
    ] },
    { name: 'Sosiaaliturva', m: [
      { id: 'indeksi', t: 'Etuuksien indeksikorotukset jäädytetään vuodeksi', e: 300, p: 'KOK+1 LIIK+1 SDP-2 VAS-2 KD-1 PS-1 KESK-1 VIHR-1' },
      { id: 'asumistuki', t: 'Yleistä asumistukea leikataan', e: 200, p: 'KOK+1 PS+1 SDP-2 VAS-2 VIHR-2' },
      { id: 'ansiosid', t: 'Ansiosidonnaista työttömyysturvaa porrastetaan jyrkemmin', e: 150, p: 'KOK+2 LIIK+1 SDP-2 VAS-2 PS-1' },
      { id: 'lapsilisa', t: 'Lapsilisiä korotetaan', e: -150, p: 'KD+2 SDP+1 VAS+1 PS+1 KESK+1 KOK-1', d: 'KD' },
      { id: 'perusturva', t: 'Perusturvaa korotetaan', e: -250, p: 'VAS+2 SDP+1 VIHR+1 KOK-2 LIIK-2', d: 'VAS' },
      { id: 'tyelkanava', t: 'Työeläkemaksua alennetaan ja sama summa kerätään valtiolle verona', e: 800, real: 0, off: 'varojen kanavointi eläkelaitoksilta valtiolle', n: 'Rahat siirtyvät julkisen sektorin sisällä eläkelaitoksilta valtiolle. Julkiset nettomenot eivät muutu, joten vaikutus on nolla.', p: 'KOK+1 PS+1 KESK+1 KD+1 LIIK+1 SDP-1 VAS-1' }
    ] },
    { name: 'Sote ja hyvinvointialueet', m: [
      { id: 'hva', t: 'Hyvinvointialueiden rahoitusta leikataan', e: 400, n: 'Kelpaa vain, jos alueet todella leikkaavat menojaan. Valtion siirto alueille ei itsessään muuta julkisia nettomenoja.', p: 'KOK+1 PS+1 SDP-2 VAS-2 KESK-1 VIHR-1 KD-1' },
      { id: 'asiakasmaksu', t: 'Sote-palvelujen asiakasmaksuja korotetaan', e: 100, n: 'Maksut eivät ole veroja, joten niiden kohtelu nettomenoissa on tulkinnanvarainen.', p: 'KOK+1 VAS-2 SDP-1 KD-1' },
      { id: 'sairaala', t: 'Päivystävien sairaaloiden verkkoa karsitaan', e: 150, n: 'Kelpaa, jos säästö ehtii toteutua vuoteen 2028 mennessä.', p: 'KOK+1 LIIK+1 KESK-2 PS-1 RKP-1' },
      { id: 'kela', t: 'Yksityislääkärikäyntien Kela-korvausta korotetaan', e: -100, p: 'KOK+2 KD+1 PS+1 SDP-2 VAS-2 VIHR-1' },
      { id: 'jonot', t: 'Terveyskeskusten hoitojonot puretaan lisärahalla', e: -300, p: 'SDP+2 VAS+1 KESK+1 KOK-1', d: 'SDP' }
    ] },
    { name: 'Koulutus ja TKI', m: [
      { id: 'tki', t: 'TKI-rahoituksen kasvua hidastetaan', e: 300, p: 'PS+1 KOK-2 VIHR-2 SDP-1 RKP-1 LIIK-1' },
      { id: 'korkea', t: 'Yliopistojen ja ammattikorkeakoulujen rahoitusta leikataan', e: 150, p: 'PS+1 SDP-2 VIHR-2 VAS-2 RKP-1' },
      { id: 'amis', t: 'Ammatillisen koulutuksen rahoitusta leikataan', e: 100, p: 'KOK+1 SDP-1 VAS-2 KESK-1' },
      { id: 'opintotuki', t: 'Opintotukea siirretään lainapainotteisemmaksi', e: 100, p: 'KOK+1 PS+1 VAS-2 VIHR-2 SDP-1' },
      { id: 'ruotsi', t: 'Ruotsinkielinen koulutus turvataan koko maassa', e: -30, p: 'RKP+2 AHV+1 PS-1', d: 'RKP' }
    ] },
    { name: 'Elinkeinot, ilmasto ja alueet', m: [
      { id: 'yritystuet', t: 'Yritystukia karsitaan', e: 300, p: 'VIHR+2 VAS+1 SDP+1 KOK+1 KESK-1' },
      { id: 'ilmastotuet', t: 'Kansallisia ilmastotoimien tukia karsitaan', e: 150, n: 'Vain kansallisesti rahoitetut tuet kelpaavat. EU:n rahoittamat menot eivät kuulu nettomenoihin.', p: 'PS+2 KOK+1 VIHR-2 VAS-1 SDP-1' },
      { id: 'maatalous', t: 'Kansallisia maataloustukia leikataan', e: 100, n: 'EU-tukien kansallista vastinrahoitusta ei lasketa nettomenoihin, joten säästö koskee vain puhtaasti kansallisia tukia.', p: 'KOK+1 LIIK+1 KESK-2 PS-1 KD-1 RKP-1' },
      { id: 'raide', t: 'Ilmastoinvestointeja ja raideliikennettä lisätään', e: -250, p: 'VIHR+2 SDP+1 VAS+1 PS-2 KESK-1', d: 'VIHR' },
      { id: 'tiet', t: 'Alemman tieverkon korjausvelkaa puretaan', e: -150, p: 'KESK+2 PS+1 KD+1 VIHR-1', d: 'KESK' }
    ] },
    { name: 'Valtio, eläkkeet ja maailma', m: [
      { id: 'tuottavuus', t: 'Valtionhallinnon tuottavuusohjelma', e: 200, p: 'KOK+1 LIIK+1' },
      { id: 'kehy', t: 'Kehitysyhteistyötä leikataan', e: 150, p: 'PS+2 KOK+1 VIHR-2 VAS-2 SDP-1 KD-1 RKP-1' },
      { id: 'elakevero', t: 'Eläketulon veronkevennykset perutaan', e: 200, p: 'VIHR+1 KESK-2 PS-1 KD-1 SDP-1' },
      { id: 'elakeindeksi', t: 'Eläkkeiden indeksikorotusta leikataan', e: 400, n: 'Työeläkelaitokset kuuluvat julkisyhteisöihin, joten eläkemenojen leikkaus pienentää julkisia nettomenoja.', p: 'KOK+1 LIIK+1 PS-2 KESK-2 KD-2 SDP-2 VAS-2 RKP-1' },
      { id: 'yeltyel', t: 'Yrittäjien eläkevakuutus (YEL) yhdistetään työntekijöiden TyEL:iin', e: 700, real: 30, off: 'YEL:n ja TyEL:n yhdistämisestä 670 M€', n: 'Säästö on nimellisesti 700 M€, mutta polulla lasketaan vain 30 M€. Valtion YEL-osuuden siirto eläkelaitoksille ei pienennä julkisia nettomenoja.', p: 'SDP+1 VAS+1 VIHR+1 KOK-1 KESK-1 LIIK-2' },
      { id: 'puolustus', off: 'puolustusmenot (poikkeuslauseke)', t: 'Puolustusmenoja lisätään kohti kolmea prosenttia', e: -300, real: 0, n: 'EU:n kansallinen poikkeuslauseke sallii puolustusmenojen lisäyksen 2025–2028, joten sitä ei lasketa nettomenopolussa.', p: 'KOK+2 PS+2 KD+1 RKP+1 VAS-2 VIHR-1' },
      { id: 'dynaamiset', off: 'dynaamiset vaikutukset', t: 'Työllisyystoimien dynaamiset vaikutukset lasketaan mukaan', e: 500, real: 0, n: 'Nettomenopolussa lasketaan vain harkinnanvaraiset meno- ja tulopäätökset. Dynaamisia vaikutuksia ei hyväksytä.', p: 'KOK+1 PS+1 SDP+1 KESK+1 RKP+1 KD+1 LIIK+1' }
    ] }
  ];
  var M = {};
  TABLES.forEach(function (tb, ti) {
    tb.m.forEach(function (m) {
      m.table = ti; m.pref = {};
      m.p.split(' ').forEach(function (s) { var r = /^([A-Z]+)([+-]\d)$/.exec(s); if (r) m.pref[r[1]] = +r[2]; });
      M[m.id] = m;
    });
  });
  var DEMAND = {};
  Object.keys(M).forEach(function (id) { if (M[id].d) DEMAND[M[id].d] = id; });

  // ---------- state ----------
  var phase = 'intro', phaseAt = 0, seats = {}, pm = null, coalition = [], refused = {}, sat = {}, left = [];
  var tableIdx = 0, chosen = {}, pending = {}, event = null, result = null, best = 0, t = 0, last, flash = '', flashAt = 0;
  try { best = +localStorage.getItem('saatytalo-best') || 0; } catch (e) { /* ignore */ }
  function since(at) { return (performance.now() - at) / 1000; }
  function go(p) { phase = p; phaseAt = performance.now(); hud(); }
  function say(s) { flash = s; flashAt = performance.now(); if (msgEl) msgEl.textContent = s; }

  // ---------- sound ----------
  var AC = null, soundOn = true;
  try { soundOn = localStorage.getItem('saatytalo-sound') !== '0'; } catch (e) { /* ignore */ }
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
    tick: function () { tone(600, 0.06, 'triangle', 0.08); },
    untick: function () { tone(420, 0.06, 'triangle', 0.07); },
    gavel: function () { tone(140, 0.18, 'square', 0.1, 80); tone(140, 0.18, 'square', 0.1, 80, 0.22); },
    no: function () { tone(260, 0.3, 'sawtooth', 0.07, 180); },
    walk: function () { tone(330, 0.5, 'sawtooth', 0.08, 110); tone(220, 0.6, 'square', 0.04, 80, 0.1); },
    win: function () { [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.12, null, i * 0.12); }); },
    lose: function () { tone(300, 0.5, 'sawtooth', 0.09, 120); tone(200, 0.7, 'square', 0.05, 80, 0.15); }
  };
  function setSound(on) {
    soundOn = on; try { localStorage.setItem('saatytalo-sound', on ? '1' : '0'); } catch (e) { /* ignore */ }
    if (soundBtn) { soundBtn.textContent = on ? '🔊 Ääni' : '🔇 Ääni'; soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  }

  // ---------- election ----------
  // seats from the poll; small parties lose out in the electoral districts, RKP gains from its concentrated vote
  function elect() {
    seats = {};
    var w = {}, sum = 0, list = ORDER.filter(function (k) { return P[k].poll; });
    list.forEach(function (k) {
      w[k] = Math.pow(P[k].poll, 1.15) * (P[k].bonus || 1); sum += w[k];
    });
    var n = 199, rest = [], given = 0;
    list.forEach(function (k) { var q = w[k] / sum * n; seats[k] = Math.floor(q); given += seats[k]; rest.push([q - seats[k], k]); });
    rest.sort(function (a, b) { return b[0] - a[0]; });
    for (var i = 0; given < n; i++, given++) seats[rest[i % rest.length][1]]++;
    if (seats.LIIK < 1) { var big = largest(); seats[big]--; seats.LIIK = 1; } // a well-known name carries one seat
    seats.AHV = 1;
    pm = null; coalition = []; refused = {}; left = []; chosen = {}; pending = {}; result = null; event = null; tableIdx = 0;
  }
  function byseats() { return ORDER.slice().sort(function (a, b) { return seats[b] - seats[a]; }); }
  function largest() { return byseats()[0]; }
  function cseats(arr) { return (arr || coalition).reduce(function (s, k) { return s + (seats[k] || 0); }, 0); }
  function gov() { return [pm].concat(coalition); }

  // ---------- coalition ----------
  function choosePM(k) {
    pm = k; coalition = []; refused = {}; sfx.gavel();
    if (k !== largest()) say(P[k].name + ' johtaa neuvotteluja, vaikka ' + P[largest()].name + ' voitti vaalit. Vaalivoittaja on nyreissään.');
    else say(P[k].name + ' voitti vaalit ja johtaa hallitusneuvotteluja.');
    go('kokoonpano');
  }
  function invite(k) {
    if (k === pm) return;
    var i = coalition.indexOf(k);
    if (i >= 0) { coalition.splice(i, 1); sfx.untick(); say(P[k].name + ' jätettiin pois.'); hud(); return; }
    var bad = gov().filter(function (o) { return clash(o, k); })[0];
    if (bad) {
      refused[k] = performance.now(); sfx.no();
      var who = RED[k] ? k : bad, other = who === k ? bad : k;
      say(P[who].name + ' kieltäytyy: se lupasi, ettei istu samassa hallituksessa kuin ' + abbr(other) + '.');
      return;
    }
    coalition.push(k); sfx.tick();
    var dm = DEMAND[k];
    say(P[k].name + ' tulee mukaan neuvotteluihin.' + (dm ? ' Sen kärkivaatimus: ' + M[dm].t.toLowerCase() + '.' : ''));
    hud();
  }
  function startTalks() {
    if (cseats(gov()) < 101) { say('Enemmistöön tarvitaan 101 paikkaa. Nyt kasassa on ' + cseats(gov()) + '.'); sfx.no(); return; }
    sat = {};
    gov().forEach(function (k) { sat[k] = k === pm ? 70 : 60; });
    var big = largest();
    if (big !== pm && sat[big] !== undefined) sat[big] = 45; // the winner sulks in someone else's government
    chosen = {}; pending = {}; left = []; tableIdx = 0; sfx.gavel();
    say('Neuvottelut alkavat Säätytalolla. EU:n nettomenopolku edellyttää 3 miljardin euron leikkausta vuodelle 2028. Myös veronkorotukset lasketaan mukaan.');
    go('neuvottelu');
  }

  // ---------- negotiating ----------
  function members() { return gov().filter(function (k) { return left.indexOf(k) < 0; }); }
  function path(m) { return m.real !== undefined ? m.real : m.e; } // what counts on the net expenditure path
  function total(sel, real) { // real: count as the net expenditure path does, else as the table promises
    var s = 0;
    Object.keys(sel).forEach(function (id) { if (sel[id]) s += real ? path(M[id]) : M[id].e; });
    return s;
  }
  function both() { var o = {}, k; for (k in chosen) o[k] = chosen[k]; for (k in pending) o[k] = pending[k]; return o; }
  function delta(k, sel) {
    var d = 0;
    Object.keys(sel).forEach(function (id) { if (sel[id]) d += (M[id].pref[k] || 0) * (k === pm ? 3 : 5); });
    return d;
  }
  // at the last table, each party checks that its headline demand made it into the programme
  function penalty(k) {
    var d = DEMAND[k];
    return tableIdx === TABLES.length - 1 && d && k !== pm && !chosen[d] && !pending[d] ? -15 : 0;
  }
  function missing() { return members().filter(function (k) { return k !== pm && DEMAND[k] && !chosen[DEMAND[k]]; }); }
  function toggleMeasure(id) {
    if (phase !== 'neuvottelu') return;
    pending[id] = !pending[id]; if (!pending[id]) delete pending[id];
    var m = M[id];
    if (pending[id]) {
      sfx.tick();
      var likes = members().filter(function (k) { return (m.pref[k] || 0) > 0; }), hates = members().filter(function (k) { return (m.pref[k] || 0) < 0; });
      say((likes.length ? 'Kannattaa: ' + likes.map(abbr).join(', ') + '. ' : '') + (hates.length ? 'Vastustaa: ' + hates.map(abbr).join(', ') + '.' : '') +
        (m.n ? ' Nettomenopolku: ' + m.n : ''));
    } else sfx.untick();
    hud();
  }
  function settle() {
    if (phase !== 'neuvottelu') return;
    members().forEach(function (k) { sat[k] = Math.max(0, Math.min(100, sat[k] + delta(k, pending) + penalty(k))); });
    Object.keys(pending).forEach(function (id) { chosen[id] = true; });
    pending = {}; sfx.gavel();
    var last = tableIdx === TABLES.length - 1, out = [];
    members().forEach(function (k) { if (k !== pm && sat[k] < 25) { left.push(k); out.push(k); } });
    if (out.length) {
      sfx.walk();
      var s = cseats(members());
      event = { title: out.map(function (k) { return P[k].name; }).join(' ja ') + ' ' + (out.length > 1 ? 'lähtivät' : 'lähti') + ' neuvotteluista',
        lines: [out.length > 1 ? 'Puolueet kertoivat, ettei ohjelmassa ole enää niiden tunnistettavia kädenjälkiä.' : 'Puolue kertoi, ettei ohjelmassa ole enää sen tunnistettavaa kädenjälkeä.',
          s >= 101 ? 'Hallituksella on yhä ' + s + ' paikkaa. Neuvottelut jatkuvat.' : 'Hallitukselle jäi vain ' + s + ' paikkaa. Enemmistö meni.'],
        fail: s < 101, last: last, at: performance.now() };
      go('event');
      return;
    }
    advance(last);
  }
  function advance(last) {
    if (last) { finish(); return; }
    tableIdx++; go('neuvottelu');
    var miss = tableIdx === TABLES.length - 1 ? missing() : [];
    say('Pöytä ' + (tableIdx + 1) + '/' + TABLES.length + ': ' + TABLES[tableIdx].name + '.' +
      (miss.length ? ' Viimeinen pöytä: ohjelmasta puuttuvat vielä ' + miss.map(function (k) { return abbr(k) + ':n'; }).join(', ') + ' kärkivaatimukset, ja ne maksavat 15 pistettä tyytyväisyyttä.' : ''));
  }
  function closeEvent() {
    if (!event || since(event.at) < 0.6) return;
    var e = event; event = null;
    if (e.fail) { finish('enemmisto'); return; }
    advance(e.last);
  }
  function programName(sel) {
    var cuts = 0, taxes = 0;
    Object.keys(sel).forEach(function (id) { var m = M[id]; if (m.e > 0) { if (m.table === 0) taxes++; else cuts++; } });
    var a = ['Vastuullinen', 'Kestävän kasvun', 'Toivon ja työn', 'Välittävä ja vauras', 'Turvallinen ja tasapainoinen'][(cuts * 7 + taxes * 3) % 5];
    return '”' + a + ' Suomi”';
  }
  function finish(why) {
    var mem = members(), s = cseats(mem), real = total(chosen, true), claimed = Object.keys(chosen).reduce(function (a, id) { return a + M[id].e; }, 0);
    var minSat = Math.min.apply(null, mem.map(function (k) { return sat[k]; }));
    var avg = mem.reduce(function (a, k) { return a + sat[k]; }, 0) / mem.length;
    var ok = !why && s >= 101 && real >= TARGET;
    var reason = why === 'enemmisto' ? 'enemmisto' : s < 101 ? 'enemmisto' : real < TARGET ? 'vm' : null;
    var months = ok ? Math.max(3, Math.min(48, Math.round(48 - Math.max(0, 45 - minSat) * 1.2 - Math.max(0, 110 - s) * 0.6 - Math.max(0, mem.length - 4) * 2))) : 0;
    result = { ok: ok, reason: reason, seats: s, real: real, claimed: claimed, minSat: minSat, avg: avg, months: months, name: programName(chosen),
      n: Object.keys(chosen).length, off: Object.keys(chosen).filter(function (id) { return M[id].real !== undefined; }), mem: mem };
    if (ok) { sfx.win(); if (months > best) { best = months; try { localStorage.setItem('saatytalo-best', String(best)); } catch (e) { /* ignore */ } } }
    else sfx.lose();
    say(ok ? 'Hallitusohjelma ' + result.name + ' allekirjoitettiin. Arvio hallituksen kestosta: ' + months + ' kk.'
      : reason === 'vm' ? 'Euroopan komissio hylkää ohjelman: nettomenopolku edellyttää 3 mrd €, mutta sopeutusta on vain ' + mrd(real) + '.'
        : 'Neuvottelut kariutuivat, koska enemmistö hajosi.');
    go('tulos');
  }

  // ---------- helpers ----------
  function mrd(m) { return (m / 1000).toFixed(2).replace('.', ',') + ' mrd €'; }
  function meur(m) { return (m > 0 ? '+' : m < 0 ? '−' : '') + Math.abs(m) + ' M€'; }
  function hud() {
    var names = { intro: 'Alku', vaalit: 'Vaalitulos', pm: 'Pääministeri', kokoonpano: 'Kokoonpano', neuvottelu: 'Pöytä ' + (tableIdx + 1) + '/' + TABLES.length, event: 'Pöytä ' + (tableIdx + 1) + '/' + TABLES.length, tulos: 'Tulos' };
    if (phaseEl) phaseEl.textContent = names[phase];
    if (seatsEl) seatsEl.textContent = pm ? cseats(phase === 'neuvottelu' || phase === 'event' || phase === 'tulos' ? members() : gov()) + ' / 200' : '–';
    if (saveEl) saveEl.textContent = phase === 'tulos' ? mrd(total(chosen, true)) : phase === 'neuvottelu' || phase === 'event' ? mrd(total(both())) : '–';
    if (bestEl) bestEl.textContent = best ? best + ' kk' : '–';
  }
  function next() {
    audio();
    if (phase === 'intro') { elect(); go('vaalit'); say('Vaalit on käyty. Puolueet asettuvat neuvottelupöytään paikkamääriensä mukaan.'); }
    else if (phase === 'vaalit') { go('pm'); say('Valitse pääministeripuolue kolmen suurimman joukosta.'); }
    else if (phase === 'kokoonpano') startTalks();
    else if (phase === 'neuvottelu') settle();
    else if (phase === 'event') closeEvent();
    else if (phase === 'tulos') { elect(); go('vaalit'); say('Uusi peli samalla vaalituloksella.'); }
  }

  // ---------- layout ----------
  function inside(r, x, y) { return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  var NEXT = { x: 416, y: 350, w: 210, h: 40 }, BACK = { x: 14, y: 350, w: 170, h: 40 };
  function pmCard(i) { return { x: 20 + i * 206, y: 76, w: 188, h: 214 }; }
  function chipRect(i) { return { x: 14 + (i % 3) * 206, y: 92 + Math.floor(i / 3) * 74, w: 198, h: 66 }; }
  // six measures fit comfortably; a seventh squeezes the rows
  function rowRect(i) { var n = TABLES[tableIdx].m.length, step = n > 6 ? 41 : 47; return { x: 14, y: 60 + i * step, w: 396, h: step - 4 }; }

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
    for (; size >= 9; size--) { ctx.font = weight + ' ' + size + 'px ' + FONT; lines = wrap(text, w); lh = size * 1.2; if (lines.length * lh <= h) break; }
    ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    var y0 = y + h / 2 - (lines.length - 1) * lh / 2, xx = align === 'left' ? x : align === 'right' ? x + w : x + w / 2;
    lines.forEach(function (l, i) { ctx.fillText(l, xx, y0 + i * lh); });
  }
  function button(r, label, fill, color, size) {
    rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = fill; ctx.fill();
    fitText(label, r.x + 8, r.y + 2, r.w - 16, r.h - 4, size || 15, '700', color || '#fff');
  }
  function text(s, x, y, size, weight, color, align) {
    ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
  }
  function bg() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1a2a3d'); g.addColorStop(1, '#0d1824');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // the hall's tall windows, faintly
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (var i = 0; i < 6; i++) { rr(30 + i * 104, 14, 60, 120, 30); ctx.fill(); }
  }
  function header(title, sub) {
    text(title, 20, 30, 20, '900', '#fff');
    if (sub) text(sub, 20, 48, 12, '600', '#9fb3c8');
  }
  function seatBar(x, y, w, arr) {
    rr(x, y, w, 12, 5); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
    var xx = x;
    arr.forEach(function (k) { var ww = seats[k] / 200 * w; ctx.fillStyle = P[k].c; ctx.fillRect(xx, y, ww, 12); xx += ww; });
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 101 / 200 * w - 1, y - 4, 2, 20);
  }
  function drawFlash(x, y, w, h) {
    if (!flash) return;
    var age = since(flashAt); if (age > 8) return;
    ctx.globalAlpha = Math.min(1, (8 - age) / 0.6);
    fitText(flash, x, y, w, h, 11, '600', '#9fe3da');
    ctx.globalAlpha = 1;
  }

  function drawIntro() {
    ctx.textAlign = 'center';
    text('Säätytalo 2027', W / 2, 92, 46, '900', '#f2b134', 'center');
    text('Eduskuntavaalit pidetään 18.4.2027. Sinä muodostat hallituksen.', W / 2, 128, 16, '600', '#fff', 'center');
    var rows = [['1. Vaalit', 'paikat uusimman kannatusmittauksen mukaan'], ['2. Pääministeri', 'valitse, kuka johtaa neuvotteluja'],
      ['3. Kokoonpano', 'kutsu kumppanit, kunnes paikkoja on 101'], ['4. Neuvottelut', 'nettomenopolku vaatii 3 mrd € leikkausta 2028']];
    rows.forEach(function (r, i) {
      var y = 172 + i * 30;
      text(r[0], 232, y, 15, '700', '#5fd3c6', 'right');
      ctx.font = '500 15px ' + FONT; ctx.fillStyle = '#c9d3df'; ctx.textAlign = 'left'; ctx.fillText(r[1], 246, y, W - 262);
    });
    text('Jos puolueen tyytyväisyys putoaa liian alas, se lähtee neuvotteluista.', W / 2, 300, 13, '500', '#9fb3c8', 'center');
    text('Ota mukaan kumppanien kärkivaatimukset, muuten ne suuttuvat lopussa.', W / 2, 318, 13, '500', '#9fb3c8', 'center');
    rr(W / 2 - 110, 330, 220, 44, 22); ctx.fillStyle = '#e64980'; ctx.fill();
    fitText('Vaalit ▶', W / 2 - 110, 330, 220, 44, 17, '800', '#fff');
  }
  function drawVaalit() {
    header('Eduskuntavaalit 18.4.2027', 'Paikat kannatusmittauksen mukaan: ' + POLL);
    var list = byseats(), grow = Math.min(1, since(phaseAt) / 1.2);
    list.forEach(function (k, i) {
      var y = 62 + i * 27, w = seats[k] * 6.4 * grow;
      text(P[k].name, 150, y + 15, 13, '700', '#fff', 'right');
      rr(160, y + 3, Math.max(4, w), 18, 4); ctx.fillStyle = P[k].c; ctx.fill();
      var d = seats[k] - P[k].s23;
      text(String(Math.round(seats[k] * grow)), 168 + w, y + 17, 14, '800', '#fff');
      if (grow >= 1) {
        text((d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d), 196 + w, y + 17, 12, '700', d > 0 ? '#5fd3c6' : d < 0 ? '#ff6b8b' : '#9fb3c8');
        if (P[k].poll) text(P[k].poll.toFixed(1).replace('.', ',') + ' %', 226 + w, y + 17, 11, '500', '#9fb3c8');
      }
    });
    button(NEXT, 'Valitse pääministeri ▶', '#e64980', '#fff', 15);
    fitText('Paikat on laskettu kannatuksesta karkeasti. Todellinen jako riippuu vaalipiireistä ja ehdokkaista. Muutos verrattuna vuoden 2023 vaaleihin.', 14, 346, 390, 46, 11, '500', '#9fb3c8', 'left');
  }
  function drawPM() {
    header('Kuka muodostaa hallituksen?', 'Vaalivoittaja johtaa perinteisesti hallitustunnusteluja, mutta ei ole pakko.');
    var top = byseats().slice(0, 3);
    top.forEach(function (k, i) {
      var r = pmCard(i);
      rr(r.x, r.y, r.w, r.h, 16); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
      ctx.strokeStyle = P[k].c; ctx.lineWidth = 2; ctx.stroke();
      rr(r.x + 14, r.y + 14, r.w - 28, 78, 12); ctx.fillStyle = P[k].c; ctx.fill();
      fitText(abbr(k), r.x + 14, r.y + 14, r.w - 28, 78, 40, '900', P[k].t);
      fitText(P[k].name, r.x + 10, r.y + 104, r.w - 20, 24, 17, '800', '#fff');
      fitText(seats[k] + ' paikkaa', r.x + 10, r.y + 130, r.w - 20, 22, 15, '600', '#c9d3df');
      if (i === 0) { rr(r.x + 44, r.y + 160, r.w - 88, 24, 12); ctx.fillStyle = '#f2b134'; ctx.fill(); fitText('Vaalivoittaja', r.x + 44, r.y + 160, r.w - 88, 24, 12, '800', '#15212a'); }
      var dm = DEMAND[k];
      fitText(dm ? 'Kärkivaatimus: ' + M[dm].t.toLowerCase() : '', r.x + 10, r.y + 186, r.w - 20, 26, 10, '500', '#9fb3c8');
    });
    button(BACK, '◀ Vaalitulos', 'rgba(255,255,255,0.12)', '#fff', 14);
    fitText('Napauta puoluetta, josta tulee pääministeripuolue.', 200, 350, 420, 40, 13, '600', '#c9d3df');
  }
  function drawKokoonpano() {
    var s = cseats(gov()), ok = s >= 101;
    header('Pääministeripuolue: ' + P[pm].name, 'Kutsu kumppanit. Napauta uudelleen poistaaksesi.');
    text('Paikat', 400, 26, 13, '700', '#fff');
    text(s + ' / 200', 450, 26, 15, '800', ok ? '#5fd3c6' : '#f2b134');
    seatBar(400, 36, 224, gov());
    var others = byseats().filter(function (k) { return k !== pm; });
    others.forEach(function (k, i) {
      var r = chipRect(i), on = coalition.indexOf(k) >= 0, no = refused[k] && since(refused[k]) < 2.5;
      rr(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = on ? 'rgba(95, 211, 198, 0.18)' : 'rgba(255,255,255,0.06)'; ctx.fill();
      ctx.strokeStyle = no ? '#ff6b8b' : on ? '#5fd3c6' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = no || on ? 2 : 1; ctx.stroke();
      rr(r.x + 8, r.y + 8, 50, r.h - 16, 8); ctx.fillStyle = P[k].c; ctx.fill();
      fitText(abbr(k), r.x + 8, r.y + 8, 50, r.h - 16, 15, '900', P[k].t);
      ctx.font = '700 13px ' + FONT; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(P[k].name, r.x + 66, r.y + 16, r.w - 104);
      text(String(seats[k]), r.x + r.w - 10, r.y + 22, 16, '800', '#fff', 'right');
      var dm = DEMAND[k], sub = no ? 'Kieltäytyi' : on ? 'Mukana neuvotteluissa ✓' : dm ? 'Vaatii: ' + M[dm].t.toLowerCase() : 'Ei erityisvaatimuksia';
      fitText(sub, r.x + 66, r.y + 28, r.w - 74, 30, 10, on || no ? '700' : '500', no ? '#ff6b8b' : on ? '#5fd3c6' : '#9fb3c8', 'left');
    });
    button(BACK, '◀ Vaihda pääministeri', 'rgba(255,255,255,0.12)', '#fff', 13);
    button(NEXT, 'Aloita neuvottelut ▶', ok ? '#e64980' : 'rgba(255,255,255,0.08)', ok ? '#fff' : 'rgba(255,255,255,0.4)', 15);
    drawFlash(196, 348, 210, 44);
  }
  function drawNeuvottelu() {
    var tb = TABLES[tableIdx], sel = both(), now = total(chosen), then = total(sel);
    header('Pöytä ' + (tableIdx + 1) + '/' + TABLES.length + ': ' + tb.name, null);
    // adjustment meter
    var mx = 424, mw = 202, scale = mw / 4000;
    text('Sopeutus 2028', mx, 22, 11, '700', '#9fb3c8');
    text(mrd(then) + ' / 3,0', mx + mw, 22, 12, '800', then >= TARGET ? '#5fd3c6' : '#f2b134', 'right');
    rr(mx, 30, mw, 12, 5); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
    if (then > 0) { ctx.fillStyle = 'rgba(242, 177, 52, 0.45)'; ctx.fillRect(mx, 30, Math.min(mw, then * scale), 12); }
    if (now > 0) { ctx.fillStyle = now >= TARGET ? '#5fd3c6' : '#f2b134'; ctx.fillRect(mx, 30, Math.min(mw, now * scale), 12); }
    ctx.fillStyle = '#fff'; ctx.fillRect(mx + TARGET * scale - 1, 26, 2, 20);
    text('Toimet', 20, 54, 11, '700', '#9fb3c8');
    // measures
    tb.m.forEach(function (m, i) {
      var r = rowRect(i), on = !!pending[m.id], dem = m.d && members().indexOf(m.d) >= 0 ? m.d : null;
      rr(r.x, r.y, r.w, r.h, 10); ctx.fillStyle = on ? 'rgba(242, 177, 52, 0.2)' : 'rgba(255,255,255,0.06)'; ctx.fill();
      ctx.strokeStyle = on ? '#f2b134' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = on ? 2 : 1; ctx.stroke();
      rr(r.x + 10, r.y + r.h / 2 - 9, 18, 18, 4); ctx.fillStyle = on ? '#f2b134' : 'rgba(255,255,255,0.1)'; ctx.fill();
      if (on) fitText('✓', r.x + 10, r.y + r.h / 2 - 9, 18, 18, 13, '900', '#15212a');
      fitText(m.t, r.x + 36, r.y + 3, r.w - 128, dem ? r.h - 19 : r.h - 6, 13, '600', '#fff', 'left');
      if (dem) {
        ctx.font = '700 9px ' + FONT; var tw = ctx.measureText(abbr(dem) + ':n vaatimus').width + 12;
        rr(r.x + 36, r.y + r.h - 16, tw, 13, 6); ctx.fillStyle = P[dem].c; ctx.fill();
        fitText(abbr(dem) + ':n vaatimus', r.x + 36, r.y + r.h - 16, tw, 13, 9, '700', P[dem].t);
      }
      var lbl = meur(m.e) + (m.real !== undefined ? '*' : '');
      text(lbl, r.x + r.w - 10, r.y + r.h / 2 + 5, 14, '800', m.e > 0 ? '#5fd3c6' : '#ff8fa3', 'right');
      if (m.real) text('polulla ' + meur(m.real), r.x + r.w - 10, r.y + r.h - 3, 9, '700', '#f2b134', 'right');
      text(String(i + 1), r.x + r.w - 10, r.y + 11, 8, '600', 'rgba(255,255,255,0.35)', 'right');
    });
    if (tb.m.some(function (m) { return m.real !== undefined; })) text(tb.m.some(function (m) { return m.real; }) ? '* ei lasketa nettomenopolussa tai lasketaan vain osin' : '* ei lasketa nettomenopolussa', 20, 360, 10, '500', '#9fb3c8');
    // satisfaction
    text('Tyytyväisyys', mx, 66, 11, '700', '#9fb3c8');
    text('★ pääministeri', mx + mw, 66, 9, '600', '#9fb3c8', 'right');
    members().forEach(function (k, i) {
      var y = 74 + i * 26, d = delta(k, pending) + penalty(k), v = sat[k], nv = Math.max(0, Math.min(100, v + d));
      rr(mx, y, 36, 20, 5); ctx.fillStyle = P[k].c; ctx.fill();
      fitText(abbr(k), mx, y, 36, 20, 11, '900', P[k].t);
      var bx = mx + 42, bw = 110;
      rr(bx, y + 5, bw, 10, 4); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
      var col = nv < 25 ? '#ff6b8b' : nv < 45 ? '#f2b134' : '#5fd3c6';
      rr(bx, y + 5, Math.max(3, nv / 100 * bw), 10, 4); ctx.fillStyle = col; ctx.fill();
      if (k !== pm) { ctx.fillStyle = 'rgba(255,107,139,0.9)'; ctx.fillRect(bx + 0.25 * bw - 1, y + 2, 2, 16); }
      text(String(Math.round(nv)), bx + bw + 6, y + 15, 12, '800', '#fff');
      if (d) text((d > 0 ? '+' : '−') + Math.abs(d), mx + mw, y + 15, 11, '800', d > 0 ? '#5fd3c6' : '#ff8fa3', 'right');
      if (k === pm) text('★', mx + 31, y + 9, 9, '700', '#f2b134', 'center');
    });
    var last = tableIdx === TABLES.length - 1;
    button(NEXT, last ? 'Allekirjoita ohjelma ▶' : 'Sovi pöytä ▶', '#e64980', '#fff', 15);
    drawFlash(424, 74 + members().length * 26 + 8, 202, Math.max(30, 340 - (74 + members().length * 26 + 8)));
  }
  function drawEvent() {
    drawNeuvottelu();
    var e = event; if (!e) return;
    ctx.fillStyle = 'rgba(10, 22, 34, 0.86)'; ctx.fillRect(0, 0, W, H);
    rr(70, 90, 500, 200, 16); ctx.fillStyle = '#2a1a24'; ctx.fill(); ctx.strokeStyle = '#ff6b8b'; ctx.lineWidth = 2; ctx.stroke();
    fitText('🚪 ' + e.title, 90, 104, 460, 50, 22, '900', '#ff6b8b');
    e.lines.forEach(function (l, i) { fitText(l, 90, 162 + i * 34, 460, 30, 15, '600', '#e8eef4'); });
    if (since(e.at) > 0.6) fitText(e.fail ? 'Napauta nähdäksesi tuloksen' : 'Napauta jatkaaksesi', 90, 252, 460, 24, 12, '600', '#c9d3df');
  }
  function drawTulos() {
    var r = result;
    ctx.textAlign = 'center';
    fitText(r.ok ? 'Hallitusohjelma allekirjoitettu' : r.reason === 'vm' ? 'EU hylkäsi ohjelman' : 'Neuvottelut kariutuivat', 40, 14, 560, 40, 28, '900', r.ok ? '#f2b134' : '#ff6b8b');
    fitText(r.ok ? r.name : r.reason === 'vm' ? 'Nettomenopolku edellyttää 3 mrd euron leikkausta vuodelle 2028.' : 'Hallituspohjalla ei ole enää enemmistöä.', 40, 52, 560, 24, 17, '700', '#fff');
    var y = 96;
    text('Nettomenopolku 2028', 60, y, 13, '700', '#9fb3c8');
    text(mrd(r.real) + ' / 3,0 mrd €', 580, y, 15, '800', r.real >= TARGET ? '#5fd3c6' : '#ff6b8b', 'right');
    if (r.off.length) fitText('Ei laskettu: ' + r.off.map(function (id) { return M[id].off; }).join(', ') + '.', 60, y + 4, 520, 24, 11, '500', '#f2b134', 'left');
    text('Paikat', 60, y + 40, 13, '700', '#9fb3c8');
    text(r.seats + ' / 200', 580, y + 40, 15, '800', r.seats >= 101 ? '#5fd3c6' : '#ff6b8b', 'right');
    text('Hallituspuolueet', 60, y + 68, 13, '700', '#9fb3c8');
    var x = 580;
    r.mem.slice().reverse().forEach(function (k) {
      ctx.font = '900 12px ' + FONT; var w = ctx.measureText(abbr(k) + ' ' + Math.round(sat[k])).width + 14;
      x -= w; rr(x, y + 54, w - 4, 20, 6); ctx.fillStyle = P[k].c; ctx.fill();
      fitText(abbr(k) + ' ' + Math.round(sat[k]), x, y + 54, w - 4, 20, 12, '800', P[k].t);
    });
    if (left.length) fitText('Lähtivät kesken: ' + left.map(abbr).join(', '), 60, y + 82, 520, 18, 12, '600', '#ff8fa3', 'left');
    if (r.ok) {
      var cw = 9, gx = W / 2 - 48 * cw / 2, fill = Math.min(r.months, Math.floor((since(phaseAt) - 0.4) * 60));
      for (var m = 0; m < 48; m++) { ctx.fillStyle = m < fill ? (r.months >= 48 ? '#5fd3c6' : r.months >= 24 ? '#f2b134' : '#ff6b8b') : 'rgba(255,255,255,0.1)'; ctx.fillRect(gx + m * cw, 214, cw - 2, 16); }
      text(r.months >= 48 ? 'Hallitus kestää koko vaalikauden' : 'Arvio: hallitus kestää ' + r.months + ' kk / 48', W / 2, 254, 16, '800', '#fff', 'center');
      fitText(r.months >= 48 ? 'Kaikki puolueet saivat ohjelmaan jotain, mitä voivat esitellä kentälle.'
        : 'Tyytymättömin puolue (' + Math.round(r.minSat) + '/100) alkaa etsiä ulospääsyä heti ensimmäisessä kehysriihessä.', 60, 262, 520, 40, 13, '500', '#c9d3df');
    } else {
      fitText(r.reason === 'vm' ? 'Lisää sopeutusta löytyy veroista, sosiaaliturvasta ja hyvinvointialueilta, mutta joku suuttuu aina. Dynaamisia vaikutuksia, puolustusmenoja eikä rahojen siirtelyä julkisen sektorin sisällä lasketa nettomenopolussa.'
        : 'Pidä tyytyväisyys yli punaisen viivan: anna jokaiselle jotain, mistä se pitää, ja ota mukaan puolueiden kärkivaatimukset.', 60, 210, r.reason === 'vm' ? 400 : 520, 80, 14, '500', '#c9d3df');
    }
    if (best) text('Pisin hallitus: ' + best + ' kk', r.reason === 'vm' ? 260 : W / 2, 322, 12, '600', '#9fe3da', 'center');
    button(BACK, '◀ Neuvottele uudelleen', 'rgba(255,255,255,0.12)', '#fff', 13);
    button(NEXT, 'Alusta ▶', '#e64980', '#fff', 15);
    if (r.ok && r.real >= TARGET) drawEuStamp(r, since(phaseAt), true);
    else if (r.reason === 'vm') drawEuStamp(r, since(phaseAt), false);
  }
  // the Commission's verdict lands on top of the result once the 3 bn is there
  function drawEuStamp(r, t, pass) {
    var a = Math.min(1, Math.max(0, (t - 0.9) / 0.25)); if (a <= 0) return;
    var sc = 0.8 * (1 + 0.6 * (1 - a)), cx = 540, cy = 284, w = 210, h = 98;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.rotate(-0.16); ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(0,51,153,0.88)'; rr(-w / 2, -h / 2, w, h, 10); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = pass ? '#ffcc00' : '#ff4d6d'; rr(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 8); ctx.stroke();
    ctx.fillStyle = '#ffcc00';
    for (var i = 0; i < 12; i++) { var an = i / 12 * Math.PI * 2; star(-w / 2 + 34 + Math.cos(an) * 20, Math.sin(an) * 20, 3.2); }
    text('EUROOPAN KOMISSIO', 26, -h / 2 + 24, 12, '900', '#ffcc00', 'center');
    text('NETTOMENOPOLKU', 26, -6, 17, '900', '#fff', 'center');
    text(pass ? '✓ NOUDATETTU' : '✗ HYLÄTTY', 26, 16, 17, '900', pass ? '#fff' : '#ff8fa3', 'center');
    text(pass ? 'Sopeutus 2028: ' + mrd(r.real) : 'Vajetta ' + mrd(TARGET - r.real), 26, h / 2 - 16, 11, '700', '#ffcc00', 'center');
    ctx.restore();
  }
  function star(x, y, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    ctx.closePath(); ctx.fill();
  }
  function draw() {
    ctx.save();
    bg();
    if (phase === 'intro') drawIntro();
    else if (phase === 'vaalit') drawVaalit();
    else if (phase === 'pm') drawPM();
    else if (phase === 'kokoonpano') drawKokoonpano();
    else if (phase === 'neuvottelu') drawNeuvottelu();
    else if (phase === 'event') drawEvent();
    else if (phase === 'tulos') drawTulos();
    ctx.restore();
  }
  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    draw();
    requestAnimationFrame(loop);
  }

  // #saatytalo-kansi draws a 1600×900 cover picture for the blog card
  var COVER = location.hash === '#saatytalo-kansi';
  function resize() {
    if (COVER) { canvas.width = 1600; canvas.height = 900; ctx.setTransform(2.25, 0, 0, 2.25, 80, 0); draw(); return; }
    var avail = Math.max(240, Math.min(root.querySelector('.saatytalo-board-wrap').clientWidth, W * (window.gameMaxScale || 1.2), ((window.gameViewportHeight || window.innerHeight) - 110) * W / H));
    var scale = avail / W, dpr = window.devicePixelRatio || 1;
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
    draw();
  }

  // ---------- input ----------
  function back() {
    if (phase === 'pm') go('vaalit');
    else if (phase === 'kokoonpano') { pm = null; coalition = []; go('pm'); }
    else if (phase === 'tulos') { var keep = pm; coalition = []; left = []; chosen = {}; pending = {}; result = null; tableIdx = 0; pm = keep; go('pm'); say('Uusi yritys samalla vaalituloksella.'); }
  }
  canvas.addEventListener('pointerdown', function (e) {
    var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    canvas.focus({ preventScroll: true }); audio();
    if (phase === 'intro') { next(); return; }
    if (phase === 'vaalit' && inside(BACK, x, y)) return;
    if (phase === 'event') { closeEvent(); return; }
    if (inside(NEXT, x, y) && phase !== 'pm') { next(); return; }
    if (inside(BACK, x, y) && phase !== 'neuvottelu') { back(); return; }
    if (phase === 'pm') { byseats().slice(0, 3).forEach(function (k, i) { if (inside(pmCard(i), x, y)) choosePM(k); }); return; }
    if (phase === 'kokoonpano') { byseats().filter(function (k) { return k !== pm; }).forEach(function (k, i) { if (inside(chipRect(i), x, y)) invite(k); }); return; }
    if (phase === 'neuvottelu') { TABLES[tableIdx].m.forEach(function (m, i) { if (inside(rowRect(i), x, y)) toggleMeasure(m.id); }); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === 'm' || k === 'M') { setSound(!soundOn); return; }
    if (k === 'Enter' || k === ' ') { if (phase !== 'pm') { e.preventDefault(); next(); } return; }
    // Esc is left to the full-screen layer, which returns to the blog
    if (k === 'Backspace') { if (phase !== 'neuvottelu') { e.preventDefault(); back(); } return; }
    var n = '1234567890'.indexOf(k); if (n < 0) return;
    if (phase === 'pm' && n < 3) { e.preventDefault(); choosePM(byseats()[n]); }
    else if (phase === 'kokoonpano') { var o = byseats().filter(function (q) { return q !== pm; }); if (o[n]) { e.preventDefault(); invite(o[n]); } }
    else if (phase === 'neuvottelu') { var m = TABLES[tableIdx].m[n]; if (m) { e.preventDefault(); toggleMeasure(m.id); } }
  });
  root.querySelectorAll('[data-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var a = b.getAttribute('data-act'); audio();
      if (a === 'next') next(); else { elect(); go('vaalit'); say('Uusi peli alkaa vaalituloksesta.'); }
      b.blur();
    });
  });
  if (soundBtn) soundBtn.addEventListener('click', function () { setSound(!soundOn); soundBtn.blur(); if (soundOn) sfx.tick(); });
  window.addEventListener('resize', resize);

  // Test hook, only active with #saatytalo-debug in the URL
  if (location.hash === '#saatytalo-debug') {
    window.saatytaloDebug = {
      elect: function () { elect(); go('vaalit'); return seats; },
      pm: function (k) { go('pm'); choosePM(k); return this.info(); },
      invite: function (k) { invite(k); return this.info(); },
      start: function () { startTalks(); return this.info(); },
      pick: function (ids) { ids.forEach(toggleMeasure); return this.info(); },
      settle: function () { settle(); if (phase === 'event') { event.at = 0; closeEvent(); } return this.info(); },
      info: function () { return { phase: phase, seats: seats, pm: pm, coalition: coalition.slice(), left: left.slice(), sat: sat, table: tableIdx, chosen: Object.keys(chosen), savings: total(both()), real: total(chosen, true), result: result }; },
      state: function () { return { M: M, TABLES: TABLES }; }
    };
  }

  if (COVER) {
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#0d1b29;overflow:hidden';
    canvas.style.cssText = 'display:block;width:1600px;height:900px'; document.body.appendChild(canvas);
    elect(); pm = 'SDP'; coalition = ['KESK', 'KOK']; startTalks();
    chosen = { alv: true, haitta: true, ansio: true }; tableIdx = 1; pending = { indeksi: true, lapsilisa: true };
    sat = { SDP: 64, KESK: 55, KOK: 66 }; flash = '';
    phase = 'neuvottelu';
  }
  setSound(soundOn);
  hud();
  resize();
  requestAnimationFrame(loop);
})();
