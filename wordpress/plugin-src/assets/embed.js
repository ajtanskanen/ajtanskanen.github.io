/* Runs inside a game iframe: reports the content height to the host page and
   takes the host window height so the game board fits on the reader's screen. */
(function () {
  'use strict';
  if (window.parent === window) return;

  var lastH = 0;
  function send() {
    var h = Math.ceil(document.body.getBoundingClientRect().height);
    if (h === lastH) return;
    lastH = h;
    window.parent.postMessage({ talouspeli: 'height', h: h }, '*');
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (!d || d.talouspeli !== 'viewport') return;
    var h = Math.round(Number(d.h));
    if (!(h > 200) || h === window.gameViewportHeight) return;
    window.gameViewportHeight = h;
    window.dispatchEvent(new Event('resize'));
  });

  if (window.ResizeObserver) new ResizeObserver(send).observe(document.body);
  window.addEventListener('load', send);
  window.addEventListener('resize', send);
  window.parent.postMessage({ talouspeli: 'ready' }, '*');
})();
