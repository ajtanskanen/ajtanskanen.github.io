/* Sounds for the quiz games (aikamatka.js, ratikka.js). Everything is synthesised with Web Audio, no sound files.
   var sfx = visaAanet('clock' | 'tram'); then sfx.start(), sfx.pick(slot), sfx.lock(seconds, step), sfx.right(step, safe),
   sfx.wrong(), sfx.life(i), sfx.stop(), sfx.win() and sfx.setOn(true | false).
   visaAanet.engine(context, theme) plays the same sounds into any audio context (used to test them offline). */
(function () {
  'use strict';

  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); } // MIDI note number to frequency

  function engine(ac, theme) {
    // instruments -> bus (dry + reverb) -> master -> compressor -> out
    var master = ac.createGain(), comp = ac.createDynamicsCompressor(), bus = ac.createGain();
    var room = ac.createConvolver(), wet = ac.createGain(), tense = null;
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    wet.gain.value = 0.32; master.gain.value = 0.8;
    bus.connect(master); bus.connect(room); room.connect(wet); wet.connect(master); master.connect(comp); comp.connect(ac.destination);

    var rate = ac.sampleRate, i, ch, d;
    var hall = ac.createBuffer(2, Math.floor(rate * 1.7), rate);
    for (ch = 0; ch < 2; ch++) for (d = hall.getChannelData(ch), i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
    room.buffer = hall;
    var hiss = ac.createBuffer(1, rate * 2, rate);
    for (d = hiss.getChannelData(0), i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // ---------- building blocks ----------
    // a gain that rises to v in a seconds, holds, and dies away in r seconds
    function env(t, v, a, hold, r, out) {
      var g = ac.createGain(), p = g.gain;
      p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(v, t + a); p.setValueAtTime(v, t + a + hold);
      p.exponentialRampToValueAtTime(0.0001, t + a + hold + r); g.connect(out || bus);
      return g;
    }
    function osc(type, f, t, end, to, cents) {
      var o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (cents) o.detune.value = cents;
      o.connect(to); o.start(t); o.stop(end); return o;
    }
    function filter(type, f, q, to) { var b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }
    function noise(t, end, to) { var s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(to); s.start(t, Math.random()); s.stop(end); }

    // ---------- instruments ----------
    function mallet(n, t, v) { // marimba: a round note and a short knock
      osc('sine', hz(n), t, t + 0.75, env(t, v, 0.003, 0, 0.7));
      osc('sine', hz(n) * 3.93, t, t + 0.2, env(t, v * 0.32, 0.002, 0, 0.15));
      osc('triangle', hz(n) * 2, t, t + 0.35, env(t, v * 0.12, 0.002, 0, 0.3));
    }
    function chime(n, t, v, len) { // glockenspiel
      [[1, 1, 1], [2.76, 0.35, 0.5], [5.4, 0.14, 0.25]].forEach(function (p) { osc('sine', hz(n) * p[0], t, t + len * p[2] + 0.1, env(t, v * p[1], 0.002, 0, len * p[2])); });
    }
    function gong(t, v) { // the foot bell of a tram
      [[1, 1, 0.9], [2.02, 0.6, 0.7], [2.98, 0.5, 0.45], [4.17, 0.28, 0.3], [5.43, 0.16, 0.18]].forEach(function (p) { osc('sine', 830 * p[0], t, t + p[2] + 0.1, env(t, v * p[1], 0.002, 0, p[2])); });
      tick(t, v * 0.6, 3200);
    }
    function pad(notes, t, len, v, f0, f1, out) { // soft strings, the filter moves from f0 to f1
      var a = Math.min(0.12, len * 0.25), low = filter('lowpass', f0, 0.8, env(t, v / Math.sqrt(notes.length), a, len - a, 0.45, out));
      low.frequency.setValueAtTime(f0, t); low.frequency.exponentialRampToValueAtTime(f1, t + len);
      notes.forEach(function (n) { [-7, 7].forEach(function (c) { osc('sawtooth', hz(n), t, t + len + 0.5, low, c); }); });
    }
    function brass(notes, t, len, v) {
      var low = filter('lowpass', 400, 1.2, env(t, v / Math.sqrt(notes.length), 0.025, len, 0.22));
      low.frequency.setValueAtTime(450, t); low.frequency.exponentialRampToValueAtTime(2600, t + 0.07); low.frequency.exponentialRampToValueAtTime(1100, t + len + 0.2);
      notes.forEach(function (n) { [-5, 6].forEach(function (c) { osc('sawtooth', hz(n), t, t + len + 0.3, low, c); }); });
    }
    function drum(f, t, v, len, out) {
      var o = osc('sine', f * 1.9, t, t + len + 0.05, env(t, v, 0.004, 0, len, out)); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
      osc('triangle', f * 2.4, t, t + 0.12, env(t, v * 0.25, 0.002, 0, 0.09, out)); // audible on small speakers too
    }
    function tick(t, v, f, out) { noise(t, t + 0.06, filter('bandpass', f, 6, env(t, v * 3, 0.001, 0, 0.04, out))); }
    function whoosh(t, len, v, f0, f1) {
      var b = filter('bandpass', f0, 1.4, env(t, v, len * 0.6, 0, len * 0.4));
      b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); noise(t, t + len + 0.05, b);
    }

    // the suspense has a gain of its own, so that it can be cut when the answer is shown
    function hush() {
      if (!tense) return;
      var g = tense.gain, t = ac.currentTime; tense = null;
      g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + 0.06);
    }
    var KEY = [60, 60, 61, 62, 62, 63, 64, 65, 65, 66, 67, 67]; // right answers climb with the prize

    return {
      master: master, hush: hush,
      start: function (t) {
        if (theme === 'tram') { gong(t, 0.16); gong(t + 0.24, 0.19); t += 0.5; } else {
          for (var k = 0; k < 7; k++) tick(t + k * 0.075, 0.1 + k * 0.012, k % 2 ? 1500 : 2300); // a clock running wild
          whoosh(t, 0.6, 0.18, 400, 3200); t += 0.5;
        }
        [55, 60, 64, 67].forEach(function (n, j) { mallet(n, t + j * 0.085, 0.2); });
        pad([48, 55, 60, 64], t, 0.7, 0.09, 500, 1500); chime(84, t + 0.34, 0.07, 1.2);
      },
      pick: function (t, slot) { mallet(slot === 4 ? 55 : [67, 69, 72, 74][slot] || 67, t, 0.2); },
      lock: function (t, len, step) {
        hush(); tense = ac.createGain(); tense.connect(bus);
        var x = step / 11, root = 45 + Math.round(x * 3), k, beat = 0.42 - x * 0.12;
        drum(58, t, 0.45, 0.5, tense); tick(t, 0.2, 900, tense);
        pad([root, root + 7, root + 12, root + 13], t, len + 0.4, 0.11 + x * 0.05, 260, 900 + x * 1300, tense);
        for (k = beat; k < len; k += beat) { // heartbeat and clock
          drum(50, t + k, 0.3 + x * 0.12, 0.2, tense); drum(46, t + k + 0.13, 0.18 + x * 0.08, 0.2, tense);
          tick(t + k, 0.1, 2300, tense); tick(t + k + beat / 2, 0.07, 1600, tense);
        }
      },
      right: function (t, step, safe) {
        var r = KEY[step] || 60, up = [0, 4, 7, 12, 16];
        hush(); drum(73, t, 0.22, 0.3);
        up.forEach(function (n, j) { mallet(r + n, t + j * 0.07, 0.25); });
        chime(r + 24, t + 0.28, 0.08, 1.3); chime(r + 31, t + 0.36, 0.06, 1.3);
        pad([r - 12, r - 5, r, r + 4], t + 0.02, 0.65, 0.09, 500, 2200);
        if (!safe) return;
        t += 0.62; // a safe level: a small fanfare on top
        brass([r - 7, r, r + 5, r + 9], t, 0.16, 0.2); brass([r - 5, r + 2, r + 7, r + 11], t + 0.24, 0.16, 0.21); brass([r - 12, r + 4, r + 7, r + 12], t + 0.48, 0.65, 0.25);
        drum(65, t, 0.25, 0.3); drum(65, t + 0.24, 0.25, 0.3); drum(58, t + 0.48, 0.4, 0.6);
        [24, 28, 31, 36].forEach(function (n, j) { chime(r + n, t + 0.52 + j * 0.06, 0.06, 1.2); });
      },
      wrong: function (t) {
        hush(); drum(52, t, 0.38, 0.6);
        brass([51, 55, 60], t, 0.24, 0.14); brass([50, 53, 59], t + 0.32, 0.24, 0.13); brass([43, 48, 51], t + 0.64, 0.6, 0.14);
        pad([36, 43, 48], t + 0.64, 0.9, 0.1, 700, 200); drum(44, t + 0.64, 0.28, 0.8);
      },
      life: function (t, which) {
        if (which === 0) { // cut: two answers are snipped away
          [0, 0.17].forEach(function (x, j) { tick(t + x, 0.3, 3600); tick(t + x + 0.035, 0.22, 2400); mallet(76 - j * 5, t + x + 0.04, 0.15); });
        } else if (which === 1) { // ask: a question and a nod
          [64, 67, 74].forEach(function (n, j) { mallet(n, t + j * 0.11, 0.17); }); mallet(71, t + 0.5, 0.13); mallet(72, t + 0.62, 0.15);
        } else if (theme === 'tram') { gong(t, 0.15); whoosh(t + 0.1, 0.55, 0.4, 300, 1800); mallet(72, t + 0.55, 0.16); } else {
          whoosh(t, 0.6, 0.55, 2800, 350); for (var k = 0; k < 6; k++) tick(t + 0.03 + k * k * 0.018, 0.13, k % 2 ? 1500 : 2300); // the clock slows down
          chime(79, t + 0.55, 0.08, 1); chime(84, t + 0.63, 0.07, 1);
        }
      },
      stop: function (t) { // leaving with the pot: a calm ending
        [[53, 57, 60, 65], [55, 59, 62, 65], [48, 55, 60, 64]].forEach(function (c, j) { pad(c, t + j * 0.34, j === 2 ? 1.0 : 0.3, 0.11, 700, 1500); mallet(c[3] + 12, t + j * 0.34, 0.18); drum(65, t + j * 0.34, 0.16, 0.3); });
        [79, 84, 88].forEach(function (n, j) { chime(n, t + 0.8 + j * 0.09, 0.06, 1.3); });
      },
      win: function (t) {
        var k, C = [48, 55, 60, 64, 67], F = [53, 57, 60, 65, 69], G = [55, 59, 62, 67, 71], T = [48, 60, 64, 67, 72, 76];
        [[0, C, 0.1], [0.16, C, 0.1], [0.32, C, 0.1], [0.48, F, 0.36], [0.96, G, 0.36], [1.44, C, 0.1], [1.6, F, 0.1], [1.76, G, 0.2], [2.08, T, 1.5]].forEach(function (c) { brass(c[1], t + c[0], c[2], 0.21); drum(65, t + c[0], 0.28, 0.35); });
        for (k = 0; k < 9; k++) drum(49, t + 1.72 + k * 0.04, 0.08 + k * 0.025, 0.18); // drum roll into the last chord
        drum(49, t + 2.08, 0.5, 1.2); pad([36, 48, 55, 60, 64], t + 2.08, 1.9, 0.14, 900, 2800);
        [72, 76, 79, 84, 88, 91, 96, 91, 96, 100].forEach(function (n, j) { chime(n, t + 2.12 + j * 0.09, 0.07, 1.6); });
        if (theme === 'tram') { gong(t + 3.1, 0.12); gong(t + 3.34, 0.13); }
      }
    };
  }

  window.visaAanet = function (theme) {
    var ac = null, en = null, on = true, api = {};
    function ready() { // browsers let the sound start only after a tap or a key press
      if (!ac) {
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        try { ac = new C(); en = engine(ac, theme); } catch (e) { ac = en = null; return null; }
      }
      if (ac.state !== 'running' && ac.resume) { var p = ac.resume(); if (p && p.catch) p.catch(function () { /* stays silent */ }); }
      return en;
    }
    ['start', 'pick', 'lock', 'right', 'wrong', 'life', 'stop', 'win'].forEach(function (name) {
      api[name] = function (a, b) { if (on && ready()) en[name](ac.currentTime + 0.01, a, b); };
    });
    api.hush = function () { if (en) en.hush(); };
    api.setOn = function (v) {
      on = v; if (!en) return;
      if (!v) en.hush();
      en.master.gain.cancelScheduledValues(ac.currentTime); en.master.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.015);
    };
    return api;
  };
  window.visaAanet.engine = engine;
})();
