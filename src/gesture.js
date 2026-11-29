/* gesture.js: sideways swipe recognizer for touch, mouse and trackpad.
   Touch and mouse: a drag counts as horizontal when |dx| > 1.5 * |dy|; it locks at 24 px; it commits
   at 72 px, or at 40 px with a speed above 0.6 px/ms. A tap moves under 8 px and lasts under 500 ms;
   a mouse click may last any time. A second finger cancels.
   Trackpad: a two-finger sideways scroll moves the card and commits at 100 px; the rest of that scroll
   is ignored until it pauses. Vertical drags and scrolls are never prevented: they scroll the page. */

var SWIPE = {
  ratio: 1.5,
  lock: 24,
  commit: 72,
  flickDistance: 40,
  flickSpeed: 0.6,
  tapDistance: 8,
  tapTime: 500,
  clickGuard: 400,
  wheelCommit: 100,
  wheelGap: 140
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
  var g = null, w = null, guardUntil = 0;

  function cancel() {
    if (!g) return;
    var was = g.phase === 1;
    g = null;
    guardUntil = now() + SWIPE.clickGuard;
    if (was) opts.onRelease();
  }

  /* ---- shared by touch and mouse ---- */
  function begin(x, y, target, mouse) {
    if (g) cancel();
    if (!opts.canStart(target)) return;
    g = { x: x, y: y, t: now(), phase: 0, dx: 0, max: 0, locked: false, mouse: mouse, id: null };
  }

  function track(x, y, e) {
    var dx = x - g.x, dy = y - g.y, a = Math.abs(dx), dist = Math.hypot(dx, dy);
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

  function finish(e) {
    var s = g;
    g = null;
    var out = swipeOutcome({ phase: s.phase, dx: s.dx, maxDistance: s.max, duration: now() - s.t });
    if (out === "tap") return;
    if (s.mouse && s.phase === 0 && s.max < SWIPE.tapDistance) return;   /* a slow click is still a click */
    guardUntil = now() + SWIPE.clickGuard;
    if (e.cancelable) e.preventDefault();
    var acted = (out === "right" || out === "left") && opts.onCommit(out);
    if (!acted && s.phase === 1) opts.onRelease();
  }

  /* ---- touch ---- */
  function touchStart(e) {
    if (e.touches.length > 1) { cancel(); return; }
    begin(e.touches[0].clientX, e.touches[0].clientY, e.target, false);
  }

  function touchMove(e) {
    if (!g || g.mouse) return;
    if (e.touches.length > 1) { cancel(); return; }
    track(e.touches[0].clientX, e.touches[0].clientY, e);
  }

  function touchEnd(e) {
    if (!g || g.mouse) return;
    finish(e);
  }

  function touchCancel() {
    if (g && !g.mouse) cancel();
  }

  /* ---- mouse and pen ---- */
  function pointerDown(e) {
    if (e.pointerType === "touch" || e.button !== 0) return;
    begin(e.clientX, e.clientY, e.target, true);
    if (g) g.id = e.pointerId;
  }

  function pointerMove(e) {
    if (!g || !g.mouse || e.pointerId !== g.id) return;
    if (!e.buttons) { cancel(); return; }
    var before = g.phase;
    track(e.clientX, e.clientY, e);
    /* Keep the drag when the pointer leaves the frame. Not before the drag is sideways:
       a captured pointer would send a plain click to the form instead of the option. */
    if (g.phase === 1 && before !== 1 && el.setPointerCapture) {
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* the pointer is gone */ }
    }
  }

  function pointerUp(e) {
    if (!g || !g.mouse || e.pointerId !== g.id) return;
    finish(e);
  }

  function pointerCancel(e) {
    if (g && g.mouse && e.pointerId === g.id) cancel();
  }

  function dragStart(e) {
    if (g) e.preventDefault();
  }

  /* ---- trackpad: two-finger sideways scroll ---- */
  function wheelEnd() {
    var s = w;
    w = null;
    if (s && !s.spent) opts.onRelease();
  }

  function wheel(e) {
    if (e.ctrlKey || g) return;
    var unit = e.deltaMode === 1 ? 16 : 1;
    var x = e.deltaX * unit, ax = Math.abs(x), ay = Math.abs(e.deltaY * unit);
    if (!w) {
      if (ax < 1 || ax <= SWIPE.ratio * ay) return;
      if (!opts.canStart(e.target)) return;
      w = { acc: 0, spent: false, timer: 0 };
    } else if (w.spent && ay > ax) {
      win.clearTimeout(w.timer);
      w = null;
      return;
    }
    if (e.cancelable) e.preventDefault();
    win.clearTimeout(w.timer);
    w.timer = win.setTimeout(wheelEnd, SWIPE.wheelGap);
    if (w.spent) return;
    w.acc -= x;   /* the card follows the fingers */
    if (Math.abs(w.acc) > SWIPE.wheelCommit) {
      w.spent = true;
      if (!opts.onCommit(w.acc > 0 ? "right" : "left")) opts.onRelease();
      return;
    }
    opts.onDrag(w.acc);
  }

  /* Clicks synthesized after a drag or a rejected tap are swallowed for a short while. */
  function guard(e) {
    if (e.detail && now() < guardUntil) { e.stopPropagation(); e.preventDefault(); }
  }

  var P = { passive: false };
  el.addEventListener("touchstart", touchStart, { passive: true });
  win.addEventListener("touchmove", touchMove, P);
  win.addEventListener("touchend", touchEnd, P);
  win.addEventListener("touchcancel", touchCancel);
  el.addEventListener("pointerdown", pointerDown);
  win.addEventListener("pointermove", pointerMove);
  win.addEventListener("pointerup", pointerUp);
  win.addEventListener("pointercancel", pointerCancel);
  el.addEventListener("dragstart", dragStart);
  el.addEventListener("wheel", wheel, P);
  el.addEventListener("click", guard, true);

  return {
    dragging: function () { return (!!g && g.phase === 1) || (!!w && !w.spent); },
    destroy: function () {
      if (w) win.clearTimeout(w.timer);
      el.removeEventListener("touchstart", touchStart);
      win.removeEventListener("touchmove", touchMove, P);
      win.removeEventListener("touchend", touchEnd, P);
      win.removeEventListener("touchcancel", touchCancel);
      el.removeEventListener("pointerdown", pointerDown);
      win.removeEventListener("pointermove", pointerMove);
      win.removeEventListener("pointerup", pointerUp);
      win.removeEventListener("pointercancel", pointerCancel);
      el.removeEventListener("dragstart", dragStart);
      el.removeEventListener("wheel", wheel, P);
      el.removeEventListener("click", guard, true);
    }
  };
}
