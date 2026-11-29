/* gesture.js: sideways swipe recognizer for touch.
   A drag counts as horizontal when |dx| > 1.5 * |dy|; it locks at 24 px; it commits at 72 px,
   or at 40 px with a speed above 0.6 px/ms. A tap moves under 8 px and lasts under 500 ms.
   A second finger cancels. Vertical drags are never prevented: they scroll the page. */

var SWIPE = {
  ratio: 1.5,
  lock: 24,
  commit: 72,
  flickDistance: 40,
  flickSpeed: 0.6,
  tapDistance: 8,
  tapTime: 500,
  clickGuard: 400
};

/* Pure decision at the end of a touch.
   s = { phase: 0 (undecided) | 1 (horizontal) | 2 (released), dx, maxDistance, duration, cancelled } */
function swipeOutcome(s) {
  if (s.cancelled) return null;
  if (s.phase === 0 && s.maxDistance < SWIPE.tapDistance && s.duration < SWIPE.tapTime) return "tap";
  if (s.phase !== 1) return null;
  var a = Math.abs(s.dx);
  var fast = a > SWIPE.flickDistance && a / Math.max(1, s.duration) > SWIPE.flickSpeed;
  if (a > SWIPE.commit || fast) return s.dx > 0 ? "right" : "left";
  return null;
}

/* opts: canStart(target) -> bool, onDrag(dx), onRelease(), onCommit(dir) -> bool (true when acted). */
function attachSwipe(el, opts) {
  var win = el.ownerDocument.defaultView;
  var now = function () { return win.performance.now(); };
  var g = null, guardUntil = 0;

  function cancel() {
    if (!g) return;
    var was = g.phase === 1;
    g = null;
    guardUntil = now() + SWIPE.clickGuard;
    if (was) opts.onRelease();
  }

  function start(e) {
    if (e.touches.length > 1) { cancel(); return; }
    if (g) cancel();
    var t = e.touches[0];
    if (!opts.canStart(e.target)) return;
    g = { x: t.clientX, y: t.clientY, t: now(), phase: 0, dx: 0, max: 0, locked: false };
  }

  function move(e) {
    if (!g) return;
    if (e.touches.length > 1) { cancel(); return; }
    var t = e.touches[0];
    var dx = t.clientX - g.x, dy = t.clientY - g.y, a = Math.abs(dx), dist = Math.hypot(dx, dy);
    g.max = Math.max(g.max, dist);
    if (g.phase === 2 || (g.phase === 0 && dist < SWIPE.tapDistance)) return;
    if (!g.locked) {
      if (a <= SWIPE.ratio * Math.abs(dy)) {
        var was = g.phase === 1;
        g.phase = 2; g.dx = 0;
        if (was) opts.onRelease();
        return;
      }
      g.locked = a >= SWIPE.lock;
    }
    g.phase = 1; g.dx = dx;
    if (e.cancelable) e.preventDefault();
    opts.onDrag(dx);
  }

  function end(e) {
    if (!g) return;
    var s = g;
    g = null;
    var out = swipeOutcome({ phase: s.phase, dx: s.dx, maxDistance: s.max, duration: now() - s.t });
    if (out === "tap") return;
    guardUntil = now() + SWIPE.clickGuard;
    if (e.cancelable) e.preventDefault();
    var acted = (out === "right" || out === "left") && opts.onCommit(out);
    if (!acted && s.phase === 1) opts.onRelease();
  }

  /* Clicks synthesized after a drag or a rejected tap are swallowed for a short while. */
  function guard(e) {
    if (e.detail && now() < guardUntil) { e.stopPropagation(); e.preventDefault(); }
  }

  var P = { passive: false };
  el.addEventListener("touchstart", start, { passive: true });
  win.addEventListener("touchmove", move, P);
  win.addEventListener("touchend", end, P);
  win.addEventListener("touchcancel", cancel);
  el.addEventListener("click", guard, true);

  return {
    dragging: function () { return !!g && g.phase === 1; },
    destroy: function () {
      el.removeEventListener("touchstart", start);
      win.removeEventListener("touchmove", move, P);
      win.removeEventListener("touchend", end, P);
      win.removeEventListener("touchcancel", cancel);
      el.removeEventListener("click", guard, true);
    }
  };
}
