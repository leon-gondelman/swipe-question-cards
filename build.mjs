// Builds dist/swipe-cards.js (one script, one IIFE, CSS embedded) and dist/sample.html.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = (f) => readFileSync(join(here, "src", f), "utf8");
const ORDER = ["deck.js", "gesture.js", "adopt.js", "view.js"];

const css = src("cards.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s*\n\s*/g, "\n").trim();
const js = `/* swipe-cards.js: question cards for a host form (form.elicit). Built from cards/src. */
(function () {
"use strict";
var CARDS_CSS = ${JSON.stringify(css)};

${ORDER.map((f) => `/* ---- ${f} ---- */\n${src(f).trim()}\n`).join("\n")}
if (typeof window !== "undefined" && window.document) {
  window.SwipeCards = { mount: mountCards, adopt: adoptHostStyles, adoptFromComputed: adoptFromComputed };
  var go = function () { startCards(document); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
}
})();
`;

const sample = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>Study plan details</title></head>
<body>
<style>form.elicit:not(.sc-on){max-height:46px;overflow:hidden;animation:sc-wait 0s 20s forwards}@keyframes sc-wait{to{max-height:none;overflow:visible}}form.elicit:not(.sc-on) .elicit-header span::after{content:"";animation:sc-dots 1.2s steps(1,end) 16}@keyframes sc-dots{25%{content:"."}50%{content:".."}75%{content:"..."}}</style>
<form class="elicit"><div class="elicit-header"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M11.586 2a1.5 1.5 0 0 1 1.06.44l2.914 2.914a1.5 1.5 0 0 1 .44 1.06V16.5a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.492-1.347L4 16.5v-13A1.5 1.5 0 0 1 5.5 2zM5.5 3a.5.5 0 0 0-.5.5v13a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5V7h-2.5A1.5 1.5 0 0 1 11 5.5V3zm7.04 10.304a.5.5 0 0 1 .92.392c-.295.69-.871 1.304-1.66 1.304-.487 0-.892-.234-1.2-.574-.309.34-.713.574-1.2.574-.486 0-.892-.233-1.2-.574-.31.34-.714.574-1.2.574a.5.5 0 0 1 0-1c.212 0 .52-.18.74-.696l.034-.067a.5.5 0 0 1 .886.067c.221.516.528.696.74.696.213 0 .52-.18.74-.696l.035-.067a.5.5 0 0 1 .885.067c.22.516.527.696.74.696s.519-.18.74-.696m0-4a.5.5 0 0 1 .92.392c-.295.69-.871 1.304-1.66 1.304-.487 0-.892-.234-1.2-.574-.309.34-.713.574-1.2.574-.486 0-.892-.233-1.2-.574-.31.34-.714.574-1.2.574a.5.5 0 0 1 0-1c.212 0 .52-.18.74-.696l.034-.067a.5.5 0 0 1 .886.067c.221.516.528.696.74.696.213 0 .52-.18.74-.696l.035-.067a.5.5 0 0 1 .885.067c.22.516.527.696.74.696s.519-.18.74-.696M12 5.5a.5.5 0 0 0 .5.5h2.293L12 3.207z"/></svg><span>Study plan details</span></div>
<div class="elicit-body">
<div class="elicit-group"><label class="elicit-question">How far should the literature search go?</label>
<div class="elicit-pills" data-name="literature" data-multi="false">
<button type="button" class="elicit-pill" data-value="Ten papers"><b>Ten key papers from the last five years</b><span>Enough for a related-work section</span></button>
<button type="button" class="elicit-pill" data-value="Systematic review"><b>Systematic review across four databases</b><span>Roughly three extra weeks</span></button>
<button type="button" class="elicit-pill" data-value="Three papers"><b>Three landmark papers and one recent survey</b></button>
</div><textarea class="elicit-textarea" data-name="literature_note"></textarea></div>
<div class="elicit-group"><label class="elicit-question">How long should the talk presenting the study be?</label>
<div class="elicit-pills" data-name="talk" data-multi="false">
<button type="button" class="elicit-pill" data-value="20 minutes"><b>20 minutes plus 5 minutes of questions</b></button>
<button type="button" class="elicit-pill" data-value="30 minutes"><b>30 minutes with a short live demonstration</b></button>
<button type="button" class="elicit-pill" data-value="45 minutes"><b>45 minutes as a seminar talk</b></button>
<button type="button" class="elicit-pill" data-value="10 minutes"><b>10 minutes in a lightning-talk format</b></button>
</div><textarea class="elicit-textarea" data-name="talk_note"></textarea></div>
<div class="elicit-group"><label class="elicit-question">How many test participants should the study recruit?</label>
<div class="elicit-pills" data-name="participants" data-multi="false">
<button type="button" class="elicit-pill" data-value="12 participants"><b>12 participants from the target group</b><span>Usual for a formative study</span></button>
<button type="button" class="elicit-pill" data-value="20 participants"><b>20 participants in two user groups</b><span>Novices and experts</span></button>
<button type="button" class="elicit-pill" data-value="40 participants"><b>40 participants with a control condition</b><span>Needs a second recruiter</span></button>
<button type="button" class="elicit-pill" data-value="8 participants"><b>8 participants in longer sessions</b></button>
<button type="button" class="elicit-pill" data-value="5 participants"><b>5 participants as a quick pilot round</b></button>
</div><textarea class="elicit-textarea" data-name="participants_note"></textarea></div>
<div class="elicit-group"><label class="elicit-question">Which parts should the report contain besides the main text?</label>
<div class="elicit-pills" data-name="report" data-multi="true">
<button type="button" class="elicit-pill" data-value="Summary"><b>One-page summary with the key findings</b><span>For readers in a hurry</span></button>
<button type="button" class="elicit-pill" data-value="Charts"><b>One chart for every results table</b><span>Trends at a glance</span></button>
<button type="button" class="elicit-pill" data-value="Raw data"><b>Raw data tables in an appendix</b></button>
</div><textarea class="elicit-textarea" data-name="report_note"></textarea></div>
<div class="elicit-group"><div class="elicit-pills" data-name="next" data-multi="false"><button type="button" class="elicit-pill" data-value="More questions">More questions</button></div></div>
</div>
<div class="elicit-footer"><button type="button" class="elicit-skip">Skip</button><button type="button" class="elicit-submit">Continue</button></div></form>
<script src="swipe-cards.js"></script>
</body>
</html>
`;

mkdirSync(join(here, "dist"), { recursive: true });
writeFileSync(join(here, "dist", "swipe-cards.js"), js);
writeFileSync(join(here, "dist", "sample.html"), sample);
console.log(`dist/swipe-cards.js ${js.length} chars, dist/sample.html ${sample.length} chars`);
