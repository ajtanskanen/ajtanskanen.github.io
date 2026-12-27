/* Shared full-screen layer for the blog games.
 *
 * In a blog post the board is only a preview: clicking or tapping it opens the game in full
 * screen, on the desktop as on a phone. On a phone the view is landscape, or portrait for the
 * falling-block and invader games. There are no on-screen pads: touches and swipes are translated
 * into the games' own hidden pad buttons, so the games keep their logic. On the desktop the
 * keyboard works as before and the score panel stays beside the board.
 * Games only read window.gameViewportHeight / window.gameMaxScale and listen to resize; Tien yli
 * also listens to the 'peli-vaaka' event to turn its world a quarter turn. */
(function () {
  'use strict';
  // Phones and tablets; a laptop with a touch screen keeps the desktop layout
  var touch = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
  // X share pages (layout game-x) open every game straight into its full-window view
  var X = !!window.peliX;
  var root = document.querySelector('.vmi-game, .fipo-game');
  if (!root || root.hasAttribute('data-embed')) return;

  var html = document.documentElement;
  html.classList.add(touch ? 'peli-touch' : 'peli-mouse');
  var wrap = root.querySelector('.vmi-board-wrap, .fipo-board-wrap');
  var canvas = wrap && wrap.querySelector('canvas');
  var pad = root.querySelector('.vmi-pad, .fipo-pad');
  if (!wrap || !canvas || !pad) return;
  var start = root.querySelector('.fipo-start');
  var sound = root.querySelector('button[class*="-sound"]');

  function viewH() { return window.visualViewport ? window.visualViewport.height : window.innerHeight; }
  // Height of everything else in the board column (title line, status text)
  function othersH() {
    var h = 0;
    Array.prototype.forEach.call(wrap.children, function (c) {
      if (c === canvas || c.contains(canvas) || c.classList.contains('peli-controls') || c.classList.contains('peli-play')) return;
      var cs = getComputedStyle(c);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none') return;
      h += c.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
    });
    return h;
  }
  // Height of fixed or sticky bars at the top of the page (site header, game bar)
  function topOffset() {
    var fl = document.querySelector('.floating-header'); // slides in once the page is scrolled
    var y = fl ? fl.offsetHeight : 0;
    Array.prototype.forEach.call(document.querySelectorAll('.gfull-bar, .site-header, .site-nav-main, nav'), function (e) {
      var cs = getComputedStyle(e);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
      var r = e.getBoundingClientRect();
      if (r.top <= 1 && r.bottom > y && r.height < 160) y = r.bottom;
    });
    return y;
  }
  var busy = false;
  function relayout() { if (busy) return; busy = true; window.dispatchEvent(new Event('resize')); busy = false; }
  window.addEventListener('orientationchange', function () { setTimeout(relayout, 250); });

  // ---------------- full-screen games ----------------
  // bare: the game has its own menus on the board, so a phone shows no start button, score panel or hint
  var FULL = {
    tienylitys: { orient: 'landscape', gest: 'swipe', hint: 'Pyyhkäise tai napauta eläkeläisen viereen.' },
    elakemato: { orient: 'landscape', gest: 'swipe', hint: 'Pyyhkäise kääntääksesi matoa.' },
    pensionman: { orient: 'landscape', gest: 'swipe', hint: 'Pyyhkäise kääntyäksesi.' },
    vaalirata: { orient: 'landscape', gest: 'race', hint: 'Kosketus kaasuttaa. Paina vasenta tai oikeaa reunaa kääntyäksesi, vedä alas jarruttaaksesi.' },
    'tupo-tykit': { orient: 'landscape', gest: 'aim', noAutoStart: true, hint: 'Vedä sivulle kääntääksesi tykkiä, ylös tai alas säätääksesi voimaa. Napauta laukaistaksesi.' },
    tuottavuusloikka: { orient: 'landscape', gest: 'jump', hint: 'Vasen peukalo: vedä sivulle liikkuaksesi. Oikea peukalo: napauta hypätäksesi.' },
    elakelinna: { orient: 'landscape', gest: 'stick', hint: 'Vasen peukalo: vedä liikkuaksesi. Oikea peukalo: paina heittääksesi.' },
    elakelinna3d: { orient: 'landscape', gest: 'fps', hint: 'Vasen peukalo kävelee. Oikealla: vedä sivulle kääntyäksesi, napauta ampuaksesi.' },
    'pension-invaders': { orient: 'portrait', gest: 'shoot', hint: 'Kosketus ampuu. Vedä sivulle liikkuaksesi.' },
    aikamatka: { orient: 'landscape', gest: 'own', noAutoStart: true, bare: true },
    ratikka: { orient: 'landscape', gest: 'own', noAutoStart: true, bare: true },
    elakemiljoona: { orient: 'landscape', gest: 'own', hint: 'Napauta vastausta ja lukitse se napauttamalla uudelleen.' },
    hallituspalikat: { orient: 'landscape', gest: 'own', hint: 'Napauta puoluetta lisätäksesi sen pöytään. Vedä palikoita järjestääksesi ne.' },
    saatytalo: { orient: 'landscape', gest: 'own', hint: 'Napauta puolueita ja toimia. Oikean alakulman painike vie eteenpäin.' },
    'fipo-peli': { orient: 'portrait', gest: 'own', hint: 'Napauta kääntääksesi, pyyhkäise sivulle siirtääksesi, alas pudottaaksesi.' }
  };
  var cfg = FULL[root.id];

  if (cfg) setupFull();

  function setupFull() {
    root.classList.add('peli-fullgame');
    if (cfg.bare) root.classList.add('peli-bare');
    root.setAttribute('data-orient', cfg.orient);
    var on = false, savedScale, holder = null, host = null;

    // play button over the board
    var play = document.createElement('button');
    play.type = 'button'; play.className = 'peli-play';
    // a game with a language choice carries it in its lang attribute
    function sv() { return root.getAttribute('lang') === 'sv'; }
    function playText() {
      var txt = sv() ? 'Spela på hela skärmen' : 'Pelaa koko ruudulla';
      play.setAttribute('aria-label', txt);
      play.innerHTML = '<span class="peli-play-pill"><span class="peli-play-icon">▶</span><span>' + txt + '</span>' +
        (touch ? '<small>' + turnText('Pidä puhelin pystyssä') + '</small>' : '') + '</span>';
    }
    function turnText(portrait) { return cfg.orient !== 'landscape' ? portrait : sv() ? 'Vänd telefonen på sidan' : 'Käännä puhelin vaaka-asentoon'; }
    playText();
    wrap.appendChild(play);
    play.addEventListener('click', enter);

    // toolbar shown in full screen: exit and sound in the corner, the rest by the score panel
    var corner = document.createElement('div'); corner.className = 'peli-tools peli-corner';
    var tools = document.createElement('div'); tools.className = 'peli-tools peli-main';
    function tool(txt, label, fn, cls, box) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('aria-label', label);
      if (cls) b.className = cls;
      b.addEventListener('click', function (e) { e.preventDefault(); fn(); b.blur(); });
      (box || tools).appendChild(b); return b;
    }
    if (X) {
      tool('↗', 'Avaa blogikirjoitus', function () { window.open(window.peliX.post, '_blank', 'noopener'); }, 'peli-exit', corner);
      if (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) tool('⛶', 'Koko näyttö', function () {
        if (document.fullscreenElement || document.webkitFullscreenElement) leaveFs(); else goFull();
      }, null, corner);
    } else tool('✕', 'Poistu koko ruudun tilasta', exit, 'peli-exit', corner);
    var soundTool = sound ? tool(sound.textContent.indexOf('🔇') >= 0 ? '🔇' : '🔊', 'Ääni päälle tai pois', function () { sound.click(); }, null, corner) : null;
    var startPill = start ? tool(start.textContent, 'Aloita', function () { start.click(); }, 'peli-start') : null;
    var swap = root.querySelector('.linna3d-swap');
    if (swap) tool('⇄', 'Vaihda asetta', function () { swap.click(); });
    var fire = root.querySelector('.tupo-fire');
    var fireTool = fire ? tool('Laukaise', 'Laukaise', function () { fire.click(); }, 'peli-fire') : null;
    if (fire && window.MutationObserver) {
      fireTool.disabled = fire.disabled; // greyed out while the computer aims
      new MutationObserver(function () { fireTool.disabled = fire.disabled; }).observe(fire, { attributes: true, attributeFilter: ['disabled'] });
    }
    // TUPO weapon: one button over the board that steps to the next weapon with ammo left
    var weapon = root.querySelector('.tupo-weapon'), weaponTool = null;
    if (weapon) {
      weaponTool = document.createElement('button'); weaponTool.type = 'button'; weaponTool.className = 'peli-weapon';
      weaponTool.setAttribute('aria-label', 'Vaihda asetta');
      weaponTool.addEventListener('click', function (e) {
        e.preventDefault(); weaponTool.blur();
        var o = weapon.options, n = o.length, i = weapon.selectedIndex;
        if (weapon.disabled || !n) return;
        for (var k = 1; k <= n; k++) {
          var j = (i + k) % n;
          if (!o[j].disabled) { if (j !== i) { weapon.selectedIndex = j; weapon.dispatchEvent(new Event('change', { bubbles: true })); } break; }
        }
        syncWeapon();
      });
      root.appendChild(weaponTool);
    }
    function syncWeapon() {
      if (!weaponTool) return;
      var o = weapon.options[weapon.selectedIndex];
      weaponTool.hidden = !o;
      weaponTool.disabled = weapon.disabled;
      weaponTool.innerHTML = o ? '<span class="peli-weapon-name"></span><small>vaihda ⟳</small>' : '';
      if (o) weaponTool.firstChild.textContent = o.textContent;
    }
    // mirror the game's own start and sound buttons
    if (window.MutationObserver) {
      if (start) new MutationObserver(function () { startPill.textContent = start.textContent; }).observe(start, { childList: true, characterData: true, subtree: true });
      if (sound) new MutationObserver(function () { soundTool.textContent = sound.textContent.indexOf('🔇') >= 0 ? '🔇' : '🔊'; }).observe(sound, { childList: true, characterData: true, subtree: true, attributes: true });
      if (weapon) { syncWeapon(); new MutationObserver(function () { syncWeapon(); if (on) placeTools(); }).observe(weapon, { childList: true, attributes: true, attributeFilter: ['disabled', 'data-side'] }); }
    }
    root.appendChild(corner);
    root.appendChild(tools);
    // the other buttons sit above the score panel, as wide as it; on phones (no panel) under the corner buttons
    var side = root.querySelector('.vmi-side, .fipo-side');
    function placeTools() {
      tools.classList.remove('placed', 'peli-over'); tools.style.left = tools.style.top = tools.style.width = '';
      if (side) side.style.top = side.style.transform = '';
      if (!on || (touch && cfg.orient === 'portrait')) return;
      var rr = root.getBoundingClientRect(), cb = corner.getBoundingClientRect().bottom - rr.top + 8;
      if (weaponTool) {
        var cr = canvas.getBoundingClientRect();
        // bottom corner on the side of the player whose weapon it is (in two-player games it follows the turn)
        var wl = Math.max(0, cr.left - rr.left) + 12;
        if (weapon.getAttribute('data-side') === '1') wl = Math.min(cr.right, rr.right) - rr.left - weaponTool.offsetWidth - 12;
        weaponTool.style.left = Math.round(wl) + 'px';
        weaponTool.style.top = Math.round(cr.bottom - rr.top - weaponTool.offsetHeight - 10) + 'px';
      }
      if (side && getComputedStyle(side).display !== 'none') {
        var sr = side.getBoundingClientRect();
        tools.classList.add('placed', 'peli-over'); tools.style.width = sr.width + 'px';
        tools.style.left = Math.round(sr.left - rr.left) + 'px';
        var th = tools.offsetHeight, gap = th ? 10 : 0, total = th + gap + sr.height;
        var top = Math.max(cb, (rr.height - total) / 2);
        tools.style.top = Math.round(top) + 'px';
        side.style.transform = 'none'; side.style.top = Math.round(top + th + gap) + 'px';
        return;
      }
      var r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var tw = tools.offsetWidth, th2 = tools.offsetHeight;
      var left = corner.getBoundingClientRect().right - tw - rr.left; // lined up under the corner buttons
      var top2 = Math.max(cb, Math.min(r.top - rr.top + (r.height - th2) / 2, rr.height - th2 - 8));
      tools.style.left = Math.round(left) + 'px'; tools.style.top = Math.round(top2) + 'px';
      tools.classList.add('placed');
    }
    window.addEventListener('resize', function () { if (on) { placeTools(); requestAnimationFrame(placeTools); } });
    if (window.ResizeObserver) new ResizeObserver(function () { if (on) placeTools(); }).observe(canvas);

    // on the desktop the hint is the game's own keyboard help
    var keysEl = root.querySelector('.vmi-keys, .fipo-keys');
    var hint = document.createElement('div'); hint.className = 'peli-hint';
    function hintText() {
      var esc = sv() ? 'Esc går tillbaka till bloggen.' : 'Esc palaa blogiin.';
      hint.textContent = touch ? cfg.hint || '' : (keysEl ? keysEl.textContent.replace(/\s*Kosketus[^.]*\.?/g, '').trim() + ' ' + esc : esc);
    }
    hintText();
    root.appendChild(hint);
    var rotate = document.createElement('div'); rotate.className = 'peli-rotate';
    function rotateText() { rotate.innerHTML = '<span>📱↻</span>' + turnText('Käännä puhelin pystyasentoon'); }
    rotateText();
    root.appendChild(rotate);
    root.addEventListener('peli-kieli', function () { playText(); hintText(); rotateText(); });

    Object.defineProperty(window, 'gameViewportHeight', { configurable: true, get: function () {
      if (on) return Math.max(160, wrap.clientHeight - othersH() - 6) + 110;
      return Math.max(200, viewH() - topOffset() - othersH() - 14) + 110;
    } });

    var hintT = 0;
    function enter() {
      if (on) return;
      on = true;
      // ask for full screen first, while the click still counts as a user gesture
      if (!X) goFull();
      // lift the game out of the page so that no header or stacking context can cover it
      if (!holder) { holder = document.createComment('peli'); }
      root.parentNode.insertBefore(holder, root);
      // keep the post's content styles (tables in the score panel) in the new place
      if (!host) { host = document.createElement('div'); host.className = 'post-full-content peli-host'; document.body.appendChild(host); }
      host.appendChild(root);
      root.classList.add('peli-vaaka'); html.classList.add('peli-vaaka-on');
      savedScale = window.gameMaxScale; window.gameMaxScale = 8;
      emit(true);
      [60, 400, 900, 1500].forEach(function (ms) { setTimeout(relayout, ms); }); // full-screen animations take a moment
      if (touch ? !cfg.bare : !X) { hint.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(function () { hint.classList.remove('show'); }, 4500); }
      if (!X && start && !cfg.noAutoStart) setTimeout(function () { start.click(); canvas.focus({ preventScroll: true }); }, 120);
      else setTimeout(function () { canvas.focus({ preventScroll: true }); }, 120);
    }
    function goFull() {
      // the whole page goes full screen and the game covers it; a moved element can be refused
      var el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!req) return;
      try {
        var p = req.call(el, { navigationUI: 'hide' });
        if (p && p.then) p.then(lock, function () { /* CSS full screen stays */ });
        else lock();
      } catch (e) { /* CSS full screen stays */ }
    }
    function leaveFs() {
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ }
    }
    function lock() {
      try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock(cfg.orient).catch(function () { /* not allowed */ }); } catch (e) { /* ignore */ }
    }
    function exit() {
      if (!on) return;
      on = false; releaseAll();
      root.classList.remove('peli-vaaka'); html.classList.remove('peli-vaaka-on');
      if (holder && holder.parentNode) { holder.parentNode.insertBefore(root, holder); holder.parentNode.removeChild(holder); }
      window.gameMaxScale = savedScale;
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ }
      var fs = document.fullscreenElement || document.webkitFullscreenElement;
      if (fs) { var ex = document.exitFullscreen || document.webkitExitFullscreen; try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* ignore */ } }
      placeTools();
      emit(false);
      setTimeout(relayout, 60); setTimeout(relayout, 400);
      setTimeout(function () { wrap.scrollIntoView({ block: 'center' }); }, 120);
    }
    function emit(state) { root.dispatchEvent(new CustomEvent('peli-vaaka', { detail: { on: state } })); }
    function fsChange() { if (on && !X && !(document.fullscreenElement || document.webkitFullscreenElement)) exit(); else relayout(); }
    document.addEventListener('fullscreenchange', fsChange);
    // when the browser refused real full screen, Esc still closes the full-window view
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && on && !X && !(document.fullscreenElement || document.webkitFullscreenElement)) { e.preventDefault(); exit(); }
    });
    document.addEventListener('webkitfullscreenchange', fsChange);

    // ---- gestures: translated into the game's own pad buttons ----
    var held = {};
    function fire(el, type) { if (el) el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch' })); }
    function hold(k, down) {
      if (!!held[k] === down) return;
      held[k] = down;
      fire(root.querySelector('[data-hold="' + k + '"]'), down ? 'pointerdown' : 'pointerup');
    }
    function pulse(k, ms) { hold(k, true); setTimeout(function () { hold(k, false); }, ms || 120); }
    function step(d) { fire(root.querySelector('[data-dir="' + d + '"]'), 'pointerdown'); }
    function releaseAll() { Object.keys(held).forEach(function (k) { hold(k, false); }); tracks = {}; }

    var tracks = {};
    var TH = 16;
    function side(x) { return x < window.innerWidth / 2 ? 'L' : 'R'; }
    function stick(t, keys, thr) {
      // a virtual joystick around the point where the thumb went down
      var dx = t.x - t.x0, dy = t.y - t.y0, th = thr || TH, want = {};
      if (dx < -th) want[keys.left] = true; else if (dx > th) want[keys.right] = true;
      if (keys.up && dy < -th * 1.6) want[keys.up] = true; else if (keys.down && dy > th * 1.6) want[keys.down] = true;
      [keys.left, keys.right, keys.up, keys.down].forEach(function (k) { if (k) hold(k, !!want[k]); });
    }
    function stickOff(keys) { [keys.left, keys.right, keys.up, keys.down].forEach(function (k) { if (k) hold(k, false); }); }
    var MOVE4 = { left: 'left', right: 'right', up: 'up', down: 'down' };
    function isTap(t) { return Math.abs(t.x - t.x0) < 14 && Math.abs(t.y - t.y0) < 14 && Date.now() - t.t0 < 300; }

    function raceUpdate() {
      var ids = Object.keys(tracks), l = false, r = false, brake = false;
      ids.forEach(function (id) {
        var t = tracks[id], w = window.innerWidth;
        if (t.y - t.y0 > 40) brake = true;
        if (t.x < w * 0.35) l = true; else if (t.x > w * 0.65) r = true;
      });
      hold('gas', ids.length > 0 && !brake); hold('brake', brake);
      hold('left', l && !r); hold('right', r && !l);
    }

    function begin(t) {
      if (cfg.gest === 'jump' && t.side === 'R') hold('jump', true);
      if (cfg.gest === 'stick' && t.side === 'R') hold('fire', true);
      if (cfg.gest === 'shoot') hold('fire', true);
    }
    function move(t) {
      var g = cfg.gest;
      if (g === 'race') raceUpdate();
      else if (g === 'jump' && t.side === 'L') stick(t, { left: 'left', right: 'right' });
      else if (g === 'fight' && t.side === 'L') stick(t, MOVE4, 18);
      else if (g === 'stick' && t.side === 'L') stick(t, MOVE4);
      else if (g === 'aim') stick(t, MOVE4, 14);
      else if (g === 'shoot') stick(t, { left: 'left', right: 'right' }, 12);
      else if (g === 'fps') {
        if (t.side === 'L') stick(t, { left: 'strafeL', right: 'strafeR', up: 'up', down: 'down' });
        else stick(t, { left: 'left', right: 'right' }, 12);
      }
    }
    function end(t) {
      var g = cfg.gest, dx = t.x - t.x0, dy = t.y - t.y0, ax = Math.abs(dx), ay = Math.abs(dy);
      if (g === 'swipe') { if (Math.max(ax, ay) > 20) step(ax > ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }
      else if (g === 'race') raceUpdate();
      else if (g === 'shoot') { if (!Object.keys(tracks).length) hold('fire', false); stickOff({ left: 'left', right: 'right' }); }
      else if (g === 'jump') { if (t.side === 'R') hold('jump', false); else stickOff({ left: 'left', right: 'right' }); }
      else if (g === 'stick') { if (t.side === 'R') hold('fire', false); else stickOff(MOVE4); }
      else if (g === 'fight') {
        if (t.side === 'L') stickOff(MOVE4);
        else if (isTap(t) || Math.max(ax, ay) < 24) pulse('punch');
        else if (ax > ay) pulse('kick');
        else pulse(dy < 0 ? 'special' : 'super');
      } else if (g === 'aim') {
        stickOff(MOVE4);
        var fb = root.querySelector('.tupo-fire');
        if (isTap(t) && fb && !fb.disabled) fb.click();
      } else if (g === 'fps') {
        if (t.side === 'L') stickOff({ left: 'strafeL', right: 'strafeR', up: 'up', down: 'down' });
        else { stickOff({ left: 'left', right: 'right' }); if (isTap(t)) pulse('fire', 160); }
      }
    }
    function ours(e) {
      var tg = e.target;
      if (!on || (tg.closest && tg.closest('.peli-tools, .peli-weapon, .peli-rotate, .fipo-choice'))) return false;
      return true;
    }
    root.addEventListener('touchstart', function (e) {
      if (!ours(e)) return;
      var own = cfg.gest === 'own' || (cfg.gest === 'swipe' && e.target === canvas); // the game reads these itself
      if (!own) e.preventDefault();
      Array.prototype.forEach.call(e.changedTouches, function (c) {
        if (own) return;
        var t = { x0: c.clientX, y0: c.clientY, x: c.clientX, y: c.clientY, t0: Date.now(), side: side(c.clientX) };
        tracks[c.identifier] = t; begin(t); move(t);
      });
    }, { passive: false });
    root.addEventListener('touchmove', function (e) {
      if (!on) return;
      if (e.cancelable && !(e.target.closest && e.target.closest('.peli-tools, .peli-weapon'))) e.preventDefault();
      Array.prototype.forEach.call(e.changedTouches, function (c) {
        var t = tracks[c.identifier]; if (!t) return;
        t.x = c.clientX; t.y = c.clientY; move(t);
      });
    }, { passive: false });
    function touchEnd(e) {
      Array.prototype.forEach.call(e.changedTouches, function (c) {
        var t = tracks[c.identifier]; if (!t) return;
        delete tracks[c.identifier]; t.x = c.clientX; t.y = c.clientY; end(t);
      });
    }
    root.addEventListener('touchend', touchEnd);
    root.addEventListener('touchcancel', touchEnd);
    root.addEventListener('contextmenu', function (e) { if (on) e.preventDefault(); });
    window.addEventListener('resize', function () { if (!busy) requestAnimationFrame(relayout); });
    // refit whenever the board area changes size (entering full screen, window resizes)
    if (window.ResizeObserver) {
      var lastSize = '';
      new ResizeObserver(function () {
        var sz = wrap.clientWidth + 'x' + wrap.clientHeight;
        if (on && sz !== lastSize) { lastSize = sz; requestAnimationFrame(relayout); }
      }).observe(wrap);
    }
    relayout();
    window.addEventListener('load', relayout);
    if (X) enter();
  }

})();
