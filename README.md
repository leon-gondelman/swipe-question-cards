# Swipe question cards

Question rounds in a Claude chat as a deck of cards: one question per card, a tap or a swipe to the
right answers, a swipe to the left skips, and one tap on the last card sends everything.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/round-dark.gif">
  <img alt="A round of four questions: a swipe to the right, a tap, several answers, a swipe to the left, then the answers with More questions" src="docs/round-light.gif" width="800">
</picture>

*A round of four questions on claude.ai, recorded in the iOS Simulator. The panel on the right names
what is being played.*

The cards are drawn on the inline form that Claude shows with its `show_widget` tool. The form keeps
the selection and sends the answers with its own Continue; the script only turns the form into a
deck and never sends anything. Buttons take the form's own look: the style rules of its Skip and
Continue buttons are copied at run time, so the cards follow the app on desktop and phone, in light
and dark.

This is an independent project. It is not made, reviewed or endorsed by Anthropic.

## Use in Claude

In Claude Code, install it as a plugin:

```
claude plugin marketplace add leon-gondelman/swipe-question-cards
claude plugin install swipe-question-cards@swipe-question-cards
```

Later versions arrive with `claude plugin update swipe-question-cards@swipe-question-cards`, or by
themselves if you switch on auto-update for the marketplace in `/plugin`.

In claude.ai, add the folder `plugin/skills/swipe-question-cards/` as a skill under Customize, then
Skills. That copy does not follow this repository; add it again after a new release.

Claude then draws its question rounds as cards wherever the `show_widget` tool is available. While
Claude is still writing a round, the card shows its title with moving dots. In Claude Code,
`/swipe-question-cards:demo` shows a sample deck with small arrows that point out the two swipes.
Each round loads one script from this repository at one exact commit, with a checksum the browser enforces:

```html
<script src="https://cdn.jsdelivr.net/gh/leon-gondelman/swipe-question-cards@040a70ff74260631bf34c75d533abb4cdc83c203/dist/swipe-cards.js" integrity="sha384-uAe9RrL/+/X3JKurhKJeVW414Bb8f64KGcOZDT/uguPl+RRSFpW+tvd0iutC2zLB" crossorigin="anonymous"></script>
```

What the script can and cannot do is set out under "Security and trust" below.

## Build and test

```
node build.mjs                          # writes dist/swipe-cards.js and dist/sample.html
node --test test/                       # state tests of src/deck.js
python3 test/gesture_smoke.py     # 19 checks of touch, mouse and trackpad in Chromium, about 40 s
python3 test/gesture_smoke.py --shots   # also screenshots per card into test/shots/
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
- A group without a question label whose pills are named `next` is optional and appears on the last card
  ("Your answers"). A question that is named `next` is an ordinary card.
- In a chat, put the style line from the skill's template before the form. It keeps the form collapsed to
  its header while the reply streams, so the plain form is not shown before the deck, and it opens the form
  by itself after 20 seconds if the script never runs.
- No `style`, `hidden` or `aria-pressed` in the markup; every button has `type="button"`.

## Gestures and keys

Swipe right: keep the choice or take the recommended option. Swipe left or Skip: drop the options
(a typed note is kept). A swipe is a finger drag on a touch screen, a drag with the mouse button held,
or a two-finger sideways scroll on a trackpad. Vertical drags and scrolls move the page. Arrow keys
act as swipes, keys 1 to 5 choose a row; neither applies while the note field has focus.

## Conditions under which the cards stop working

The form belongs to the Claude app and is not a public interface. Its guide for the model says the
form takes no script and is not to be restyled; the cards add a script and adjust the option rows.
Everything below worked on 29 November 2026 and can change without notice.

| The cards rely on | Sign that it changed | Place to fix |
|---|---|---|
| The form's class names: `form.elicit`, `.elicit-header`, `.elicit-body`, `.elicit-group`, `.elicit-question`, `.elicit-pills`, `.elicit-pill`, `.elicit-textarea`, `.elicit-footer`, `.elicit-skip`, `.elicit-submit` | The plain form appears, or cards appear with parts missing | The selectors at the top of `src/view.js` and the pairs in `src/adopt.js` |
| The app setting `aria-pressed` on an option when it is clicked, also when the click comes from the script | A tap or a swipe to the right does not move to the next card | Host detection in `src/view.js` (search for "host detection") |
| The app collecting, on its Continue, the groups the script has hidden and the note fields it has added | The sent line lacks answers or notes | `src/view.js`: show every group again before sending, or write the note fields into the deck markup |
| Scripts being allowed beside the form, with `cdn.jsdelivr.net` as an allowed source | The plain form appears and stays usable by tapping | No fix in the code. Put the built script inline in the widget, or serve it from another allowed source |
| The style rules of `.elicit-skip` and `.elicit-submit` being readable | Back, Skip, Continue and Done look like plain browser buttons | `src/adopt.js`: the selector pairs and the computed-style fallback |
| The app's CSS variables `--text-muted`, `--text-secondary`, `--bg-accent`, `--text-accent`, `--border-accent`, `--surface-2`, `--radius` | The stamp, the "Recommended" label or the captions lose their colors | `src/cards.css` |
| The form of the sent line: `Title — Label: value · Label: value`, labels made from `data-name` | Claude misreads the answers | The section "The answer" in the skill |
| GitHub and jsDelivr serving the release | The plain form appears | Host the file at another allowed source and change the script line in the skill |

When the script does not run at all, the user still sees Claude's ordinary form and can answer by
tapping, so a break in most rows above costs the cards, not the answers.

## Check after a change of the app

1. In a chat, ask Claude to show the form from `dist/sample.html` with the script line above.
2. Tap an option, swipe a card to the right, tick two rows on the several-answers card, type a note,
   swipe one card to the left, then press Continue on the last card.
3. Compare the sent line with what you chose. Look at Back, Skip, Continue and Done next to the
   form's own Continue on the last card: they should have the same shape.
4. Repeat at phone width, in light and dark.

## Security and trust

The script is remote code that runs inside the frame of the form Claude draws. Decide whether to use
it knowing this:

- **What it reads:** the form's markup, which options are chosen, and what is typed in the note fields.
- **What it changes:** the layout of that form, and the chosen state of an option when a swipe chooses or
  clears it.
- **What it does not do:** it makes no network request, stores nothing and sends no message. The released
  file contains no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `postMessage`, storage or cookie
  call, and loads no further script. Answers leave only through the form's own Continue.
- **Where to read it:** `src/` holds the source, about 950 lines in five files. `dist/swipe-cards.js` is
  those files joined, not minified; `node build.mjs` rebuilds it.

A release tag is never moved; a fix gets a new tag. To check that the CDN serves the reviewed file,
compare its checksum with the table:

```
curl -s https://cdn.jsdelivr.net/gh/leon-gondelman/swipe-question-cards@v0.2.0/dist/swipe-cards.js \
  | openssl dgst -sha384 -binary | openssl base64 -A
```

| Release | Commit | SHA-384 of `dist/swipe-cards.js` (base64) |
|---|---|---|
| v0.2.0 | `040a70ff74260631bf34c75d533abb4cdc83c203` | `uAe9RrL/+/X3JKurhKJeVW414Bb8f64KGcOZDT/uguPl+RRSFpW+tvd0iutC2zLB` |
| v0.1.2 | `eb2a5e052e942f39d78bef64706feaf4656f8610` | `iTAjYz4nXXphgjkHrS/8gXBnmp9W6yBEeIywzn8KkBrILRhCtRTexm8IE57GmyI9` |

The script line in the skills names the commit, not the tag, and carries the same checksum as its
`integrity` value: the browser refuses to run a file that differs from it, and the plain form
appears instead. Checked in Chrome on claude.ai with a deliberately wrong checksum.

## Releases and tested surfaces

<details>
<summary>Table of surfaces, releases and results</summary>

State on 29 November 2026.

| Surface | Release | Result |
|---|---|---|
| claude.ai in Safari, iOS Simulator (iPhone 16 Pro) | v0.2.0 | Deck with the demo arrows shown; a swipe to the right and one to the left each moved one card. Whole rounds in light and dark were played with v0.1.2, sending with v0.1.0 |
| claude.ai in Chrome, macOS | v0.2.0 | Deck with the demo arrows shown; a drag with the mouse and a sideways scroll each moved one card. The scroll was simulated: a real trackpad, its coasting and the browser's own two-finger back gesture are not tested |
| Claude app for iOS | v0.1.0 or v0.1.1 | Rounds answered and sent, notes arrive; three defects found, fixed in v0.1.2. Not yet run with v0.1.2 |
| Code tab of the Claude desktop app, macOS | v0.2.0 | The demo deck is drawn as cards. Swipes and sending not checked |
| Code session at claude.ai/code in Safari, iOS Simulator (iPhone 16 Pro) | v0.2.0 | The demo deck is drawn as cards; a swipe to the right moved one card. Sending not checked |
| Claude app for Android; Claude Code in a terminal | any | Not tested |

</details>

## Troubleshooting

<details>
<summary>Table of symptoms, causes and remedies</summary>

| What you see | Likely cause | What to do |
|---|---|---|
| Claude asks in plain text or with its own question card | The conversation has no `show_widget` tool, or the skill is switched off | Switch the skill on. The cards need a surface where Claude can draw inline widgets |
| Only the card's header for 20 seconds, then the plain form | The script did not load: a network filter, or the CDN is unreachable | Answer in the plain form. Check that `cdn.jsdelivr.net` can be reached |
| All questions in one long list while Claude writes, cards afterwards | An older copy of the skill, without the style line | Add the current skill again |
| Options cannot be chosen, or the buttons look like plain browser buttons | The app's form changed | See "Conditions under which the cards stop working" and open an issue |

</details>

## License

MIT, see `LICENSE`.
