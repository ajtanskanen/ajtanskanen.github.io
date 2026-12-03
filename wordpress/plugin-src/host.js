/* Talouspelit host script: sizes the game iframes on the WordPress page.
   The game tells its content height; the page tells the game how tall the browser window is,
   so that the board fits on screen. */
(function () {
  'use strict';

  function frames() { return document.querySelectorAll('iframe.talouspeli'); }

  function sendViewport(f) {
    if (!f.contentWindow) return;
    f.contentWindow.postMessage({ talouspeli: 'viewport', h: window.innerHeight }, '*');
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d !== 'object' || !d.talouspeli) return;
    var list = frames();
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (f.contentWindow !== e.source) continue;
      if (d.talouspeli === 'ready') sendViewport(f);
      else if (d.talouspeli === 'height' && f.getAttribute('data-fixed-height') !== '1') {
        var h = Math.round(Number(d.h));
        if (h >= 200 && h <= 6000) f.style.height = h + 'px';
      }
    }
  });

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { Array.prototype.forEach.call(frames(), sendViewport); }, 100);
  });

  function init() {
    Array.prototype.forEach.call(frames(), function (f) {
      f.addEventListener('load', function () { sendViewport(f); });
      sendViewport(f);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
