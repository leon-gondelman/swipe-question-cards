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
