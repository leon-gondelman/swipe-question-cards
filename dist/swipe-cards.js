/* swipe-cards.js: question cards for a host form (form.elicit). Built from cards/src. */
(function () {
"use strict";
var CARDS_CSS = ".sc-on { position: relative; display: flex; flex-direction: column; touch-action: pan-y; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\n.sc-on textarea { -webkit-user-select: text; user-select: text; }\n.sc-on > .elicit-body { flex: 1 1 auto; display: flex; flex-direction: column; }\n.sc-off { display: none !important; }\n.sc-on .elicit-header { position: relative; }\n.sc-cap { position: absolute; top: 50%; transform: translateY(-50%); font-size: 13px; color: var(--text-muted); white-space: nowrap; }\n.sc-on .elicit-question { white-space: normal; overflow-wrap: anywhere; }\n.sc-on .elicit-question:focus, .sc-sum:focus { outline: none; }\n.sc-hint { margin: 0 0 12px; font-size: 13px; color: var(--text-secondary); }\n.sc-card .elicit-pills { display: flex; flex-direction: column; align-items: stretch; gap: 8px; margin-bottom: 12px; }\n.sc-ind { flex: none; position: relative; width: 18px; height: 18px; margin-top: 1px; border: 1.5px solid currentColor; border-radius: 50%; opacity: .5; box-sizing: border-box; }\n.sc-ind::after { content: \"\"; position: absolute; inset: 3px; border-radius: 50%; background: currentColor; transform: scale(0); }\n.sc-multi .sc-ind { border-radius: 4px; }\n.sc-multi .sc-ind::after { display: none; }\n.sc-ind svg { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }\n.sc-ind path { fill: none; stroke: var(--surface-popover, var(--surface-2)); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }\n[aria-pressed=\"true\"] > .sc-ind { opacity: 1; }\n[aria-pressed=\"true\"] > .sc-ind::after { transform: scale(1); }\n.sc-multi [aria-pressed=\"true\"] > .sc-ind { background: currentColor; }\n.sc-multi [aria-pressed=\"true\"] > .sc-ind svg { opacity: 1; }\n.sc-text { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; flex: 1 1 auto; min-width: 0; }\n.sc-text b { font-size: 13px; font-weight: 500; line-height: 1.35; }\n.sc-text .sc-sub { font-size: 11px; line-height: 1.35; color: var(--text-muted); }\n.sc-rec { margin-bottom: 2px; padding: 1px 7px; border-radius: var(--radius); background: var(--bg-accent); color: var(--text-accent); font-size: 11px; font-weight: 400; line-height: 16px; }\n.sc-on [data-name=\"next\"] { display: flex; flex-direction: row; }\n.sc-on [data-name=\"next\"] .elicit-pill { width: auto; align-self: flex-start; }\n.sc-foot { display: flex; align-items: center; gap: 8px; margin-top: auto; padding-top: 12px; }\n.sc-foot .sc-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }\n.sc-sum { display: flex; flex-direction: column; gap: 12px; line-height: 1.4; }\n.sc-sum .sc-q { display: block; font-size: 13px; color: var(--text-secondary); }\n.sc-sum .sc-a { display: block; font-weight: 500; }\n.sc-sum .sc-n { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }\n.sc-sum .sc-skipped { display: block; color: var(--text-muted); }\n.sc-stamp {\nposition: absolute; left: 50%; top: 50%; z-index: 2; max-width: 80%;\npadding: 8px 18px; border: .5px solid var(--border-accent); border-radius: var(--radius);\nbackground: linear-gradient(var(--bg-accent), var(--bg-accent)), var(--surface-popover, var(--surface-2));\ncolor: var(--text-accent); font-size: 17px; font-weight: 500; line-height: 1.3;\nwhite-space: nowrap; overflow: hidden; text-overflow: ellipsis;\nopacity: 0; pointer-events: none; transform: translate(-50%, -50%);\n}\n.sc-anim { transition: transform .18s ease-out, opacity .18s ease-out; }\n@media (prefers-reduced-motion: reduce) { .sc-anim { transition: none; } }\n.sc-live { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }\n.sc-hints .sc-rec::after, .sc-hints .sc-skip::before {\ndisplay: inline-grid; place-items: center; width: 18px; height: 18px; box-sizing: border-box;\nborder: 1px solid currentColor; border-radius: 50%; font-size: 11px; line-height: 1; vertical-align: -4px;\n}\n.sc-hints .sc-rec::after { content: \"\\2192\"; margin-left: 6px; animation: sc-nudge-r 1.4s ease-in-out 3; }\n.sc-hints .sc-skip::before { content: \"\\2190\"; margin-right: 6px; animation: sc-nudge-l 1.4s ease-in-out 3; }\n@keyframes sc-nudge-r { 50% { transform: translateX(5px); } }\n@keyframes sc-nudge-l { 50% { transform: translateX(-5px); } }\n@media (prefers-reduced-motion: reduce) { .sc-hints .sc-rec::after, .sc-hints .sc-skip::before { animation: none; } }";

/* ---- deck.js ---- */
/* deck.js: the state of one deck of question cards. No DOM.
   A question is { name, label, multi, options: [{ value, label }] }.
   The first option of a single-answer question is the recommended one.
   Index runs from 0 to size; index === size is the summary card. */

function createDeck(questions) {
  var qs = questions.map(function (q) {
    return {
      name: q.name,
      label: q.label,
      multi: !!q.multi,
      options: q.options.map(function (o) { return { value: o.value, label: o.label || o.value }; })
    };
  });
  var size = qs.length;
  var picks = qs.map(function () { return []; });
  var notes = qs.map(function () { return ""; });
  var index = 0;

  function cur() { return index < size ? qs[index] : null; }
  function hasNote(i) { return notes[i].trim() !== ""; }

  var deck = {
    get size() { return size; },
    get index() { return index; },
    question: function (i) { return qs[i]; },
    current: cur,
    isSummary: function () { return index >= size; },

    /* Values chosen for question i, in option order. */
    picked: function (i) {
      var p = picks[i];
      return qs[i].options.map(function (o) { return o.value; }).filter(function (v) { return p.indexOf(v) >= 0; });
    },
    isPicked: function (i, k) { return picks[i].indexOf(qs[i].options[k].value) >= 0; },
    note: function (i) { return notes[i]; },
    setNote: function (text) { if (cur()) notes[index] = String(text); },

    /* A tap on row k. Single answer: choose it and move on ("advanced").
       Several answers: tick or untick it and stay ("toggled"). */
    choose: function (k) {
      var q = cur();
      if (!q || !q.options[k]) return null;
      var v = q.options[k].value, p = picks[index];
      if (q.multi) {
        var at = p.indexOf(v);
        if (at >= 0) p.splice(at, 1); else p.push(v);
        return "toggled";
      }
      picks[index] = [v];
      index++;
      return "advanced";
    },

    /* What the primary button confirms: something ticked or chosen, or a note. */
    canConfirm: function () {
      return !!cur() && (picks[index].length > 0 || hasNote(index));
    },
    primaryLabel: function () {
      var q = cur();
      if (!q || !deck.canConfirm()) return null;
      return q.multi ? "Done" : "Continue";
    },

    /* The primary button: keep what is there and move on. */
    confirm: function () {
      if (!deck.canConfirm()) return false;
      index++;
      return true;
    },

    /* Swipe right. Single answer: keep the choice, or take the recommended option.
       Several answers: same as confirm. */
    next: function () {
      var q = cur();
      if (!q) return false;
      if (q.multi) return deck.confirm();
      if (!picks[index].length) picks[index] = [q.options[0].value];
      index++;
      return true;
    },

    /* Swipe left or Skip: drop the options of this question, keep a typed note, move on. */
    skip: function () {
      if (!cur()) return false;
      picks[index] = [];
      index++;
      return true;
    },

    back: function () {
      if (index === 0) return false;
      index--;
      return true;
    },

    caption: function () {
      return index >= size ? "Your answers" : (index + 1) + " of " + size;
    },

    anyAnswered: function () {
      for (var i = 0; i < size; i++) if (picks[i].length || hasNote(i)) return true;
      return false;
    },

    /* One row per question for the summary card. */
    summary: function () {
      return qs.map(function (q, i) {
        var labels = q.options.filter(function (o) { return picks[i].indexOf(o.value) >= 0; })
          .map(function (o) { return o.label; });
        var note = notes[i].trim();
        return {
          question: q.label,
          answer: labels.length ? labels.join(", ") : null,
          note: note || null,
          skipped: !labels.length && !note
        };
      });
    }
  };
  return deck;
}

/* ---- gesture.js ---- */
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

/* ---- adopt.js ---- */
/* adopt.js: give our buttons the host's own button look.
   First choice: copy every host rule that styles .elicit-skip or .elicit-submit, with .sc-ghost or
   .sc-primary in its place, inside the same @media / @supports / @layer wrappers, so that hover, focus,
   disabled, theme and width rules come along. Fallback, when no rule can be read: copy computed
   properties of the real buttons, again whenever prefers-color-scheme changes. */

var ADOPT_MAP = [
  [/\.elicit-skip(?![\w-])/g, ".sc-ghost"],
  [/\.elicit-submit(?![\w-])/g, ".sc-primary"]
];
var ADOPT_HAS = /\.elicit-(skip|submit)(?![\w-])/;
var ADOPT_PROPS = ["padding", "borderRadius", "borderWidth", "borderStyle", "borderColor", "backgroundColor",
  "color", "fontSize", "fontWeight", "lineHeight", "height", "minHeight", "boxShadow", "fontFamily"];

/* Split a selector list at top-level commas (not inside parentheses or brackets). */
function splitSelectors(text) {
  var out = [], depth = 0, from = 0, quote = null;
  for (var i = 0; i < text.length; i++) {
    var c = text[i];
    if (quote) { if (c === quote && text[i - 1] !== "\\") quote = null; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === "(" || c === "[") depth++;
    else if (c === ")" || c === "]") depth--;
    else if (c === "," && depth === 0) { out.push(text.slice(from, i).trim()); from = i + 1; }
  }
  out.push(text.slice(from).trim());
  return out.filter(Boolean);
}

/* Rewrite one selector, or return null when it does not style the host buttons. */
function rewriteSelector(sel) {
  if (!ADOPT_HAS.test(sel)) return null;
  ADOPT_MAP.forEach(function (m) { sel = sel.replace(m[0], m[1]); });
  /* Our row of buttons stands where the host footer stands. */
  return sel.replace(/\.elicit-footer(?![\w-])/g, ":is(.elicit-footer, .sc-foot)");
}

/* Text of a copy of the rule, or "" when nothing in it concerns the host buttons. */
function copyRule(rule) {
  var inner, i;
  if (rule.selectorText !== undefined && rule.style) {
    var sels = splitSelectors(rule.selectorText).map(rewriteSelector).filter(Boolean);
    if (!sels.length) return "";
    /* Nested rules refer to their parent with "&": copied as they are, under the new selector. */
    inner = "";
    if (rule.cssRules) for (i = 0; i < rule.cssRules.length; i++) inner += rule.cssRules[i].cssText;
    return sels.join(", ") + "{" + rule.style.cssText + inner + "}";
  }
  if (rule.styleSheet) return copySheet(rule.styleSheet); /* @import */
  if (rule.cssRules) {
    inner = "";
    for (i = 0; i < rule.cssRules.length; i++) inner += copyRule(rule.cssRules[i]);
    if (!inner) return "";
    var text = rule.cssText, head = text.slice(0, text.indexOf("{")).trim();
    return head + "{" + inner + "}";
  }
  return "";
}

function copySheet(sheet) {
  var rules;
  try { rules = sheet.cssRules; } catch (e) { return ""; }
  if (!rules) return "";
  var out = "";
  for (var i = 0; i < rules.length; i++) out += copyRule(rules[i]);
  return out;
}

/* All host rules for the two buttons, rewritten. */
function adoptFromSheets(doc) {
  var out = "";
  for (var i = 0; i < doc.styleSheets.length; i++) {
    var s = doc.styleSheets[i], node = s.ownerNode;
    if (node && node.hasAttribute && node.hasAttribute("data-sc")) continue;
    out += copySheet(s);
  }
  return out;
}

function kebab(p) { return p.replace(/[A-Z]/g, function (c) { return "-" + c.toLowerCase(); }); }

/* Fallback: computed values of the real buttons, read while their footer is laid out. */
function adoptFromComputed(form) {
  var foot = form.querySelector(".elicit-footer");
  var pairs = [[".elicit-skip", ".sc-ghost"], [".elicit-submit", ".sc-primary"]];
  var saved = foot && [foot.style.display, foot.style.visibility, foot.className];
  if (foot) {
    foot.classList.remove("sc-off");
    foot.style.display = "";
    foot.style.visibility = "hidden";
  }
  var css = "";
  pairs.forEach(function (p) {
    var b = form.querySelector(p[0]);
    if (!b) return;
    var cs = b.ownerDocument.defaultView.getComputedStyle(b);
    css += p[1] + "{" + ADOPT_PROPS.map(function (k) { return kebab(k) + ":" + cs[k]; }).join(";") + "}";
  });
  if (foot) { foot.style.display = saved[0]; foot.style.visibility = saved[1]; foot.className = saved[2]; }
  return css;
}

/* Install the adopted rules in the document; returns "sheets" or "computed". */
function adoptHostStyles(form) {
  var doc = form.ownerDocument, win = doc.defaultView;
  var el = doc.getElementById("sc-adopted");
  if (!el) {
    el = doc.createElement("style");
    el.id = "sc-adopted";
    el.setAttribute("data-sc", "");
    (doc.head || doc.documentElement).appendChild(el);
  }
  var css = adoptFromSheets(doc);
  if (css) {
    el.textContent = css;
    return "sheets";
  }
  var apply = function () { el.textContent = adoptFromComputed(form); };
  apply();
  if (!el.__scWatch && win.matchMedia) {
    el.__scWatch = true;
    var mq = win.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", apply);
  }
  return "computed";
}

/* ---- view.js ---- */
/* view.js: turns a host form (form.elicit) into a deck of cards, one question per card.
   The host owns selection (aria-pressed on its pills) and sending (its own Continue on the last card).
   Uses createDeck (deck.js), attachSwipe (gesture.js), adoptHostStyles (adopt.js) and CARDS_CSS (build). */

var PILL_SHAPE = "border-radius:12px;padding:14px 16px;display:flex;gap:12px;align-items:flex-start;" +
  "text-align:left;width:100%;height:auto;white-space:normal";
var CHECK_SVG = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 9.2l3 3 6-6.4"/></svg>';
var NEED_ONE = "Select at least one, or swipe left to skip.";
var MAX_MIN_HEIGHT = 400;

function injectCss(doc) {
  if (doc.getElementById("sc-cards-css")) return;
  var s = doc.createElement("style");
  s.id = "sc-cards-css";
  s.setAttribute("data-sc", "");
  s.textContent = typeof CARDS_CSS === "string" ? CARDS_CSS : "";
  (doc.head || doc.documentElement).appendChild(s);
}

function mountCards(form) {
  if (form.__sc) return form.__sc;
  var doc = form.ownerDocument, win = doc.defaultView;
  var head = form.querySelector(".elicit-header");
  var body = form.querySelector(".elicit-body") || form;
  var foot = form.querySelector(".elicit-footer");
  var hostSkip = form.querySelector(".elicit-skip"), hostSubmit = form.querySelector(".elicit-submit");
  var nextPills = form.querySelector('.elicit-pills[data-name="next"]');
  var nextGroup = nextPills && (nextPills.closest(".elicit-group") || nextPills);
  /* A question that happens to be named "next" is an ordinary card: the extra group has no question label. */
  if (nextGroup && nextGroup.querySelector(".elicit-question")) { nextPills = null; nextGroup = null; }
  var groups = Array.prototype.filter.call(body.querySelectorAll(".elicit-group"), function (g) {
    var p = g.querySelector(".elicit-pills");
    return g.querySelector(".elicit-question") && p && p !== nextPills;
  });
  if (!groups.length) return null;

  injectCss(doc);
  adoptHostStyles(form);

  var el = function (tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  var button = function (cls, text) { var b = el("button", cls, text); b.type = "button"; return b; };
  var isOn = function (p) { return p.getAttribute("aria-pressed") === "true"; };
  var reduced = function () { return win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches; };

  /* ---- cards ---- */
  var cards = groups.map(function (g) {
    var pillsEl = g.querySelector(".elicit-pills");
    var multi = pillsEl.getAttribute("data-multi") === "true";
    var name = pillsEl.getAttribute("data-name") || "question";
    var label = g.querySelector(".elicit-question");
    var pills = Array.prototype.slice.call(pillsEl.querySelectorAll(".elicit-pill"));
    g.classList.add("sc-card");
    if (multi) g.classList.add("sc-multi");
    label.tabIndex = -1;

    var options = pills.map(function (p, k) {
      var b = p.querySelector("b");
      if (!b) {
        b = el("b");
        while (p.firstChild) b.appendChild(p.firstChild);
        p.appendChild(b);
      }
      var title = b.textContent.trim();
      var text = el("span", "sc-text");
      while (p.firstChild) text.appendChild(p.firstChild);
      Array.prototype.forEach.call(text.children, function (c) { if (c.tagName === "SPAN") c.classList.add("sc-sub"); });
      if (!multi && k === 0) text.insertBefore(el("span", "sc-rec", "Recommended"), text.firstChild);
      var ind = el("span", "sc-ind");
      ind.setAttribute("aria-hidden", "true");
      if (multi) ind.innerHTML = CHECK_SVG;
      p.appendChild(ind);
      p.appendChild(text);
      p.type = "button";
      p.style.cssText = PILL_SHAPE;
      return { value: p.getAttribute("data-value") || title, label: title };
    });

    if (multi) label.insertAdjacentElement("afterend", el("p", "sc-hint", "Select all that apply."));

    var note = g.querySelector("textarea");
    if (!note) {
      note = el("textarea", "elicit-textarea");
      note.setAttribute("data-name", name + "_note");
      g.appendChild(note);
    }
    if (!note.placeholder) note.placeholder = "Add a note";
    note.rows = 1;

    return { group: g, pills: pills, note: note, label: label, multi: multi,
      question: { name: name, label: label.textContent.trim(), multi: multi, options: options } };
  });
  var N = cards.length;
  var deck = createDeck(cards.map(function (c) { return c.question; }));

  /* ---- our parts ---- */
  form.classList.add("sc-on");
  /* Demo mode: arrows beside "Recommended" and "Skip" until the first card is answered or skipped. */
  if (form.hasAttribute("data-hints")) form.classList.add("sc-hints");
  var cap = el("span", "sc-cap");
  cap.setAttribute("aria-hidden", "true");
  if (head) {
    head.appendChild(cap);
    /* Right edge of the header's content box, whatever layout the host gives the header. */
    cap.style.right = getComputedStyle(head).paddingRight;
  }
  var stamp = el("div", "sc-stamp");
  stamp.setAttribute("aria-hidden", "true");
  form.appendChild(stamp);
  var live = el("div", "sc-live");
  live.setAttribute("aria-live", "polite");
  form.appendChild(live);
  var sum = el("div", "sc-sum sc-off");
  sum.tabIndex = -1;
  if (nextGroup && nextGroup.parentNode === body) body.insertBefore(sum, nextGroup); else body.appendChild(sum);
  var row = el("div", "sc-foot");
  var back = button("sc-ghost", "Back");
  var right = el("span", "sc-right");
  var skip = button("sc-ghost", "Skip");
  skip.classList.add("sc-skip");
  var primary = button("sc-primary", "Continue");
  right.appendChild(skip);
  right.appendChild(primary);
  row.appendChild(back);
  row.appendChild(right);
  body.appendChild(row);

  /* ---- host detection: null until the first pill click tells ---- */
  var hosted = null, muted = false, lock = false, done = false;

  function setAttr(p, want, c) {
    if (want && c && !c.multi) c.pills.forEach(function (o) { o.setAttribute("aria-pressed", "false"); });
    p.setAttribute("aria-pressed", String(want));
  }
  function setPressed(p, want, c) {
    if (isOn(p) === want) return;
    if (hosted === false) { setAttr(p, want, c); return; }
    var before = isOn(p);
    muted = true;
    try { p.click(); } finally { muted = false; }
    if (hosted === null) {
      win.setTimeout(function () {
        if (hosted === null) hosted = isOn(p) !== before;
        if (!hosted && isOn(p) !== want) setAttr(p, want, c);
      }, 0);
    }
  }
  /* Make the host's pills of card i show what the deck holds. */
  function sync(i) {
    var c = cards[i];
    c.pills.forEach(function (p, k) { if (!deck.isPicked(i, k)) setPressed(p, false, c); });
    c.pills.forEach(function (p, k) { if (deck.isPicked(i, k)) setPressed(p, true, c); });
  }
  function nextChosen() {
    return !!nextPills && Array.prototype.some.call(nextPills.querySelectorAll(".elicit-pill"), isOn);
  }

  /* ---- drawing ---- */
  function grow(t) {
    if (!t.offsetParent) return;
    var cs = win.getComputedStyle(t);
    var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4;
    var pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    var bord = parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
    var outer = cs.boxSizing === "border-box" ? pad + bord : 0;
    t.style.minHeight = "0";
    t.style.height = "0";
    var content = t.scrollHeight - pad;
    var max = lh * 10;
    var h = Math.max(lh, Math.min(content, max));
    t.style.height = Math.ceil(h + outer) + "px";
    var over = content > max + 1;
    t.style.overflowY = over ? "auto" : "hidden";
    if (!over) t.scrollTop = 0;
  }

  function updateRow() {
    var i = deck.index;
    back.classList.toggle("sc-off", i === 0);
    if (deck.isSummary()) {
      var any = deck.anyAnswered() || nextChosen();
      if (hostSkip) hostSkip.classList.toggle("sc-off", any);
      if (hostSubmit) hostSubmit.classList.toggle("sc-off", !any);
      return;
    }
    var p = deck.primaryLabel();
    primary.classList.toggle("sc-off", !p);
    if (p) primary.textContent = p;
  }

  function drawSummary() {
    sum.textContent = "";
    deck.summary().forEach(function (r) {
      var d = el("div", "sc-row");
      d.appendChild(el("span", "sc-q", r.question));
      if (r.answer) d.appendChild(el("span", "sc-a", r.answer));
      if (r.note) d.appendChild(el("span", "sc-n", r.note));
      if (r.skipped) d.appendChild(el("span", "sc-skipped", "Skipped"));
      sum.appendChild(d);
    });
  }

  function render() {
    var i = deck.index, s = deck.isSummary();
    form.style.minHeight = s || !minH ? "" : minH + "px";
    cards.forEach(function (c, n) { c.group.classList.toggle("sc-off", n !== i); });
    if (nextGroup) nextGroup.classList.toggle("sc-off", !s);
    if (foot) foot.classList.toggle("sc-off", !s);
    sum.classList.toggle("sc-off", !s);
    row.classList.toggle("sc-off", s);
    cap.textContent = deck.caption();
    form.setAttribute("aria-label", s ? "Your answers" : "Question " + deck.caption());
    if (s) {
      drawSummary();
      if (foot) foot.insertBefore(back, foot.firstChild);
    } else {
      if (back.parentNode !== row) row.insertBefore(back, right);
      grow(cards[i].note);
    }
    updateRow();
  }

  /* Height of the tallest card, as the form's min-height (capped). */
  var measuredWidth = -1, minH = 0;
  function layout() {
    if (lock || swipe.dragging()) return;
    measuredWidth = form.clientWidth;
    var keep = deck.index, h = 0;
    form.style.minHeight = "";
    /* Question cards only: the last card ("Your answers") fits its own content, so its footer stays in view. */
    for (var n = 0; n < N; n++) {
      showOnly(n);
      h = Math.max(h, form.offsetHeight);
    }
    showOnly(keep);
    minH = Math.min(h, MAX_MIN_HEIGHT);
    render();
    form.style.minHeight = deck.isSummary() ? "" : minH + "px";
  }
  /* Show card n for measuring, without touching the deck. */
  function showOnly(n) {
    var s = n >= N;
    cards.forEach(function (c, k) { c.group.classList.toggle("sc-off", k !== n); });
    if (nextGroup) nextGroup.classList.toggle("sc-off", !s);
    if (foot) foot.classList.toggle("sc-off", !s);
    sum.classList.toggle("sc-off", !s);
    row.classList.toggle("sc-off", s);
    if (s) drawSummary(); else grow(cards[n].note);
  }

  /* ---- moving between cards ---- */
  function say(t) { live.textContent = t; }

  function settle(hadFocus) {
    render();
    if (hadFocus) {
      var target = deck.isSummary() ? sum : cards[deck.index].label;
      target.focus({ preventScroll: true });
    }
    var bar = deck.isSummary() ? (foot || sum) : row;
    if (bar.scrollIntoView) bar.scrollIntoView({ block: "nearest" });
    say(deck.isSummary() ? "Your answers" : "Question " + deck.caption());
  }

  function showStamp(dir, amount) {
    var c = cards[deck.index];
    if (!dir || !c) { stamp.style.opacity = "0"; return; }
    var text = "Skip";
    if (dir === "right") {
      if (c.multi) text = "Done";
      else {
        var chosen = deck.picked(deck.index)[0];
        text = chosen || c.question.options[0].value;
      }
    }
    stamp.textContent = text;
    /* Fully visible from 40 px of drag, so the word is never half transparent over the text. */
    stamp.style.opacity = String(Math.min(1, amount * 1.8));
  }

  function transition(dir) {
    form.classList.remove("sc-hints");
    var hadFocus = form.contains(doc.activeElement);
    if (reduced()) {
      form.style.transform = "";
      form.style.opacity = "";
      showStamp(null);
      settle(hadFocus);
      return;
    }
    lock = true;
    form.classList.add("sc-anim");
    if (dir) {
      form.style.transform = "translateX(" + dir * 40 + "%) rotate(" + dir * 6 + "deg)";
    }
    form.style.opacity = "0";
    win.setTimeout(function () {
      form.classList.remove("sc-anim");
      showStamp(null);
      form.style.transform = "translateY(8px) scale(.98)";
      settle(hadFocus);
      void form.offsetWidth;
      form.classList.add("sc-anim");
      form.style.transform = "";
      form.style.opacity = "";
      win.setTimeout(function () { form.classList.remove("sc-anim"); lock = false; }, 200);
    }, 180);
  }

  /* kind: "right" (swipe right), "left" (swipe left, Skip), "confirm" (Continue, Done). */
  function act(kind) {
    if (lock || done || deck.isSummary()) return false;
    var i = deck.index;
    if (kind === "left") {
      deck.skip();
    } else if (!(kind === "right" ? deck.next() : deck.confirm())) {
      say(NEED_ONE);
      return false;
    }
    sync(i);
    showStamp(kind === "left" ? "left" : "right", 1);
    transition(kind === "left" ? -1 : 1);
    return true;
  }

  function tapRow(k) {
    if (lock || done || deck.isSummary()) return;
    var i = deck.index, r = deck.choose(k);
    if (!r) return;
    sync(i);
    if (r === "advanced") {
      showStamp("right", 1);
      stamp.textContent = cards[i].question.options[k].value;
      transition(1);
    } else {
      say(deck.picked(i).length + " selected");
      updateRow();
    }
  }

  function goBack() {
    if (lock || done || !deck.back()) return;
    transition(0);
  }

  /* ---- events ---- */
  var swipe = attachSwipe(form, {
    canStart: function (t) {
      return !lock && !done && !deck.isSummary() && !(t.closest && t.closest("textarea, input, select"));
    },
    onDrag: function (dx) {
      form.classList.remove("sc-anim");
      form.style.transform = "translateX(" + dx + "px)" + (reduced() ? "" : " rotate(" + dx / 30 + "deg)");
      showStamp(dx > 0 ? "right" : "left", Math.min(1, Math.abs(dx) / 72));
    },
    onRelease: function () {
      if (!reduced()) form.classList.add("sc-anim");
      form.style.transform = "";
      showStamp(null);
      win.setTimeout(function () { if (!lock) form.classList.remove("sc-anim"); }, 200);
    },
    onCommit: function (dir) { return act(dir); }
  });

  form.addEventListener("click", function (e) {
    if (muted || done) return;
    var b = e.target.closest && e.target.closest("button");
    if (!b || !form.contains(b)) return;
    if (b === hostSubmit || b === hostSkip) { done = true; return; }
    if (b === back) { goBack(); return; }
    if (b === skip) { act("left"); return; }
    if (b === primary) { act("confirm"); return; }
    var pill = b.closest(".elicit-pill");
    if (!pill) return;
    var before = isOn(pill);
    if (nextPills && nextPills.contains(pill)) {
      win.setTimeout(function () {
        if (hosted === null) hosted = isOn(pill) !== before;
        if (!hosted && isOn(pill) === before) setAttr(pill, !before, null);
        updateRow();
      }, 0);
      return;
    }
    var c = cards[deck.index];
    var k = c ? c.pills.indexOf(pill) : -1;
    if (k < 0 || lock) return;
    win.setTimeout(function () {
      if (hosted === null) hosted = isOn(pill) !== before;
      tapRow(k);
    }, 0);
  });

  form.addEventListener("keydown", function (e) {
    var t = e.target;
    if (done || deck.isSummary() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (t.closest && t.closest("textarea, input, select")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      act(e.key === "ArrowRight" ? "right" : "left");
    } else if (/^[1-5]$/.test(e.key)) {
      e.preventDefault();
      tapRow(+e.key - 1);
    }
  });

  cards.forEach(function (c) {
    c.note.addEventListener("input", function () {
      if (cards[deck.index] !== c) return;
      deck.setNote(c.note.value);
      grow(c.note);
      updateRow();
    });
  });

  /* Never focus the form itself: it would draw a ring around the whole card. */
  if (form.hasAttribute("tabindex")) form.removeAttribute("tabindex");

  var view = { deck: deck, layout: layout, form: form };
  layout();
  if (win.ResizeObserver) {
    new win.ResizeObserver(function () { if (form.clientWidth !== measuredWidth) layout(); }).observe(form);
  }
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(layout);
  form.__sc = view;
  return view;
}

function startCards(doc) {
  Array.prototype.forEach.call(doc.querySelectorAll("form.elicit"), function (f) {
    try { mountCards(f); } catch (e) { if (doc.defaultView.console) doc.defaultView.console.warn("swipe cards:", e); }
  });
}

if (typeof window !== "undefined" && window.document) {
  window.SwipeCards = { mount: mountCards, adopt: adoptHostStyles, adoptFromComputed: adoptFromComputed };
  var go = function () { startCards(document); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
}
})();
