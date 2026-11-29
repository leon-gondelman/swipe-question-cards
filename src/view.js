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
