# Swipe question cards for a host form

`dist/swipe-cards.js` turns every `form.elicit` on the page into a deck of cards, one question per
card. A tap on a row or a sideways swipe answers. The host keeps the selection (`aria-pressed` on its
pills) and sends the answers with its own Continue on the last card; the script never sends anything.
Buttons take the host's own look: the rules of `.elicit-skip` / `.elicit-submit` are copied for
`.sc-ghost` / `.sc-primary`, or, when no rule can be read, their computed values.

## Build and test

```
node cards/build.mjs                    # writes dist/swipe-cards.js and dist/sample.html
node --test cards/test/                 # state tests of src/deck.js
python3 cards/test/gesture_smoke.py     # 12 checks, Chromium with emulated touch, about 50 s
python3 cards/test/gesture_smoke.py --shots   # also screenshots per card into test/shots/
```

Sources, concatenated in this order inside one IIFE: `src/deck.js` (state, no DOM),
`src/gesture.js` (swipe recognizer), `src/adopt.js` (host button styles), `src/view.js` (DOM);
`src/cards.css` is embedded as a string and injected once. `test/host.html` is a mock of the host:
its look is assumed, not the real one.

## Markup contract for a deck

```html
<form class="elicit">
  <div class="elicit-header">ICON<span>Study plan details</span></div>
  <div class="elicit-body">
    <div class="elicit-group"><label class="elicit-question">How far should the search go?</label>
      <div class="elicit-pills" data-name="literature" data-multi="false">
        <button type="button" class="elicit-pill" data-value="Ten papers"><b>Ten key papers</b><span>Enough for related work</span></button>
        <button type="button" class="elicit-pill" data-value="Review"><b>Systematic review</b></button>
      </div>
      <textarea class="elicit-textarea" data-name="literature_note"></textarea></div>
    <div class="elicit-group"><div class="elicit-pills" data-name="next" data-multi="false">
      <button type="button" class="elicit-pill" data-value="More questions">More questions</button></div></div>
  </div>
  <div class="elicit-footer"><button type="button" class="elicit-skip">Skip</button><button type="button" class="elicit-submit">Continue</button></div>
</form>
<script src="swipe-cards.js"></script>
```

- One `.elicit-group` with a `label.elicit-question` per question, shown in order, one card each.
- `data-multi="false"`: one answer; the first pill is the recommended one (swipe right takes it).
  `data-multi="true"`: several answers; taps tick rows, "Done" or swipe right confirms.
- A pill holds `<b>title</b>` and optionally `<span>subtitle</span>`; plain text also works.
- The textarea is optional: without one the script adds `elicit-textarea` named `<name>_note`.
- The `data-name="next"` group is optional and appears on the last card ("Your answers").
- No `style`, `hidden` or `aria-pressed` in the markup; every button has `type="button"`.

## Gestures and keys

Swipe right: keep the choice or take the recommended option. Swipe left or Skip: drop the options
(a typed note is kept). Vertical drags scroll the page. Arrow keys act as swipes, keys 1 to 5 choose
a row; neither applies while the note field has focus.
