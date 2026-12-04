/* Shared touch-screen layer for the blog games.
 * On phones and tablets the start button, sound button and touch pad move
 * right under the board, and the board is sized so that it and the pad fit
 * on the screen together. In landscape on a phone the controls float beside
 * the board instead. Games keep their own logic: they only read
 * window.gameViewportHeight and listen to the resize event. */
(function () {
  'use strict';
  // Phones and tablets; a laptop with a touch screen keeps the desktop layout
  var touch = window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820);
  if (!touch) return;
  var root = document.querySelector('.vmi-game, .fipo-game');
  if (!root || root.hasAttribute('data-embed')) return;

  var html = document.documentElement;
  html.classList.add('peli-touch');
  var wrap = root.querySelector('.vmi-board-wrap, .fipo-board-wrap');
  var canvas = wrap && wrap.querySelector('canvas');
  var pad = root.querySelector('.vmi-pad, .fipo-pad');
  if (!wrap || !canvas || !pad) return;

  // Collect the controls into one block under the board
  var box = document.createElement('div');
  box.className = 'peli-controls';
  var bar = document.createElement('div');
  bar.className = 'peli-bar';
  var start = root.querySelector('.fipo-start');
  var sound = root.querySelector('button[class*="-sound"]');
  var extras = root.querySelectorAll('.tupo-weapon, .tupo-fire');
  if (start) bar.appendChild(start);
  if (sound) bar.appendChild(sound);
  box.appendChild(bar);
  Array.prototype.forEach.call(extras, function (e) { if (e.tagName === 'SELECT') bar.appendChild(e); });
  box.appendChild(pad);
  Array.prototype.forEach.call(extras, function (e) { if (e.tagName !== 'SELECT') box.appendChild(e); });
  var msg = wrap.querySelector('.vmi-msg');
  if (msg && msg.parentNode === wrap) wrap.insertBefore(box, msg.nextSibling); else wrap.appendChild(box);

  // Held buttons must not open the long-press menu or select text
  box.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // Height of fixed or sticky bars at the top of the page (site header, game bar)
  function topOffset() {
    // The theme's floating header slides in once the page is scrolled: always leave room for it
    var fl = document.querySelector('.floating-header');
    var y = fl ? fl.offsetHeight : 0;
    var els = document.querySelectorAll('.gfull-bar, .site-header, .site-nav-main, nav');
    Array.prototype.forEach.call(els, function (e) {
      var cs = getComputedStyle(e);
      if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
      var r = e.getBoundingClientRect();
      if (r.top <= 1 && r.bottom > y && r.height < 160) y = r.bottom;
    });
    return y;
  }

  function viewH() { return window.visualViewport ? window.visualViewport.height : window.innerHeight; }
  function landscape() { return window.innerWidth > window.innerHeight && window.innerHeight < 600; }

  // Room the board may use: the visible height minus the header, the controls
  // and whatever else sits in the board column (title line, status text).
  function boardRoom() {
    var others = 0;
    Array.prototype.forEach.call(wrap.children, function (c) {
      if (c === canvas || c === box || c.contains(canvas)) return;
      var cs = getComputedStyle(c);
      if (cs.position === 'absolute' || cs.position === 'fixed' || cs.display === 'none') return;
      others += c.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
    });
    var controls = root.classList.contains('peli-land') ? 0 : box.offsetHeight + 10;
    return Math.max(200, viewH() - topOffset() - controls - others - 14);
  }

  // The games subtract 110 px from this value for their own margins
  Object.defineProperty(window, 'gameViewportHeight', { configurable: true, get: function () { return boardRoom() + 110; } });

  var lastLand = null, busy = false;
  function layout() {
    if (busy) return;
    var land = landscape();
    if (land !== lastLand) { root.classList.toggle('peli-land', land); lastLand = land; }
    busy = true;
    window.dispatchEvent(new Event('resize'));
    busy = false;
  }
  window.addEventListener('resize', function () { if (!busy) requestAnimationFrame(layout); });
  window.addEventListener('orientationchange', function () { setTimeout(layout, 250); });

  // Floating controls show only while the board is on screen
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      root.classList.toggle('peli-inview', entries[0].intersectionRatio > 0.35);
    }, { threshold: [0, 0.35, 0.7, 1] }).observe(canvas);
  } else root.classList.add('peli-inview');

  // Starting a game brings the board and its controls fully into view
  function bringIntoView() {
    var r = wrap.getBoundingClientRect(), top = topOffset();
    var target = window.scrollY + r.top - top - 6;
    if (Math.abs(r.top - top - 6) > 4) window.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
  }
  if (start) start.addEventListener('click', bringIntoView);
  canvas.addEventListener('pointerdown', function () { if (wrap.getBoundingClientRect().top < topOffset() - 2 || wrap.getBoundingClientRect().bottom > viewH()) bringIntoView(); });

  layout();
  // Fonts and the theme can still shift things after load
  window.addEventListener('load', layout);
  setTimeout(layout, 400);
})();
