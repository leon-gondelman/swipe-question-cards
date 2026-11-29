---
name: demo
description: Show a sample deck of swipe question cards with small arrows that point out the gestures. Use when the user types /swipe-question-cards:demo or asks to see a demo of the swipe cards.
---

# Swipe question cards demo

Write one sentence saying that this is a sample deck, that a swipe to the right takes the recommended option, a swipe to the left skips, a tap chooses any option, and that nothing will be acted on. Then pass exactly this to `show_widget`, unchanged, and write nothing after it.

```html
<style>form.elicit:not(.sc-on){max-height:46px;overflow:hidden;animation:sc-wait 0s 20s forwards}@keyframes sc-wait{to{max-height:none;overflow:visible}}form.elicit:not(.sc-on) .elicit-header span::after{content:"";animation:sc-dots 1.2s steps(1,end) 16}@keyframes sc-dots{25%{content:"."}50%{content:".."}75%{content:"..."}}</style>
<form class="elicit" data-hints><div class="elicit-header"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M11.586 2a1.5 1.5 0 0 1 1.06.44l2.914 2.914a1.5 1.5 0 0 1 .44 1.06V16.5a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.492-1.347L4 16.5v-13A1.5 1.5 0 0 1 5.5 2zM5.5 3a.5.5 0 0 0-.5.5v13a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5V7h-2.5A1.5 1.5 0 0 1 11 5.5V3zm7.04 10.304a.5.5 0 0 1 .92.392c-.295.69-.871 1.304-1.66 1.304-.487 0-.892-.234-1.2-.574-.309.34-.713.574-1.2.574-.486 0-.892-.233-1.2-.574-.31.34-.714.574-1.2.574a.5.5 0 0 1 0-1c.212 0 .52-.18.74-.696l.034-.067a.5.5 0 0 1 .886.067c.221.516.528.696.74.696.213 0 .52-.18.74-.696l.035-.067a.5.5 0 0 1 .885.067c.22.516.527.696.74.696s.519-.18.74-.696m0-4a.5.5 0 0 1 .92.392c-.295.69-.871 1.304-1.66 1.304-.487 0-.892-.234-1.2-.574-.309.34-.713.574-1.2.574-.486 0-.892-.233-1.2-.574-.31.34-.714.574-1.2.574a.5.5 0 0 1 0-1c.212 0 .52-.18.74-.696l.034-.067a.5.5 0 0 1 .886.067c.221.516.528.696.74.696.213 0 .52-.18.74-.696l.035-.067a.5.5 0 0 1 .885.067c.22.516.527.696.74.696s.519-.18.74-.696M12 5.5a.5.5 0 0 0 .5.5h2.293L12 3.207z"/></svg><span>Demo details</span></div>
<div class="elicit-body">
<div class="elicit-group"><label class="elicit-question">Where should the offsite take place?</label>
<div class="elicit-pills" data-name="place" data-multi="false">
<button type="button" class="elicit-pill" data-value="Lisbon"><b>Lisbon</b> <span>Direct flights for most of the team</span></button>
<button type="button" class="elicit-pill" data-value="Copenhagen"><b>Copenhagen</b> <span>No flights needed for half the team</span></button>
<button type="button" class="elicit-pill" data-value="Remote"><b>Remote, with no travel</b></button>
</div></div>
<div class="elicit-group"><label class="elicit-question">Which sessions should the agenda include?</label>
<div class="elicit-pills" data-name="sessions" data-multi="true">
<button type="button" class="elicit-pill" data-value="Roadmap"><b>Roadmap review</b></button>
<button type="button" class="elicit-pill" data-value="Workshop"><b>Hands-on workshop</b> <span>Half a day</span></button>
</div></div>
<div class="elicit-group"><div class="elicit-pills" data-name="next" data-multi="false"><button type="button" class="elicit-pill" data-value="More questions">More questions</button></div></div>
</div>
<div class="elicit-footer"><button type="button" class="elicit-skip">Skip</button><button type="button" class="elicit-submit">Continue</button></div></form>
<script src="https://cdn.jsdelivr.net/gh/leon-gondelman/swipe-question-cards@040a70ff74260631bf34c75d533abb4cdc83c203/dist/swipe-cards.js" integrity="sha384-uAe9RrL/+/X3JKurhKJeVW414Bb8f64KGcOZDT/uguPl+RRSFpW+tvd0iutC2zLB" crossorigin="anonymous"></script>
```

When the answer line arrives, say in one sentence which answers came back, so the user sees what the cards send. Do not act on them.

If `show_widget` is not available here, say that the cards need a surface where inline widgets can be drawn, such as a chat on claude.ai.
