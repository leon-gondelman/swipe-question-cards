# Swipe question cards

A plugin that makes Claude ask its multiple-choice questions as a deck of cards: one question per
card, a tap or a swipe to the right answers, a swipe to the left skips, and one press of Continue on
the last card sends every answer. It works wherever Claude has the `show_widget` tool: in chat and in
Code sessions, on a computer (mouse, trackpad, keys) and on a phone (touch).

This is an independent project. It is not made, reviewed or endorsed by Anthropic.

## Skills

| Skill | Purpose |
|---|---|
| `swipe-question-cards` | Tells Claude to draw a round of one to four questions with options as a card deck in place of a plain inline form |
| `demo` | Shows a sample deck with small arrows that point out the two swipes; nothing in it is acted on |

The plugin holds instructions only. It has no hooks, no commands that run programs, no MCP server
and no settings.

## Example prompts

- "I want to plan a weekend trip. Before you suggest anything, ask me three questions with options."
- "Ask me what you need to know before you draft the email, as questions with options."
- `/swipe-question-cards:demo` in Claude Code, for a sample deck that explains the gestures.

Claude also uses the cards on its own whenever it would ask clarifying questions that have options.

## Remote script

The cards need code that runs in the frame of the form Claude draws, and a skill cannot carry a
file into that frame. Each round therefore loads one script from this project's public repository
through the jsDelivr CDN. The address names one exact commit, and the `integrity` value is the
checksum of the reviewed file, so the browser refuses to run anything else:

```html
<script src="https://cdn.jsdelivr.net/gh/leon-gondelman/swipe-question-cards@040a70ff74260631bf34c75d533abb4cdc83c203/dist/swipe-cards.js" integrity="sha384-uAe9RrL/+/X3JKurhKJeVW414Bb8f64KGcOZDT/uguPl+RRSFpW+tvd0iutC2zLB" crossorigin="anonymous"></script>
```

- **What it reads:** the form's markup, which options are chosen, and what is typed in the note fields.
- **What it changes:** the layout of that form, and the chosen state of an option when a swipe chooses
  or clears it.
- **What it does not do:** it makes no network request, stores nothing and sends no message. The
  released file contains no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `postMessage`,
  storage or cookie call, and loads no further script. Answers leave only through the form's own
  Continue.
- **Why it cannot change after review:** a commit address cannot point at other content, and a file
  that differs from the checksum by one byte is not run; the plain form appears instead. A new
  script therefore needs a new plugin version with a new address and checksum.
- **If the script does not load:** after 20 seconds the plain form appears and works as usual.

The source is in `src/` of the repository, about 950 lines in five files; `dist/swipe-cards.js` is
those files joined, not minified. A release tag is never moved. The repository's README lists the
commit and the SHA-384 checksum of every release, with a command that compares them with the file
the CDN serves.

## Data

The plugin collects nothing. The answers a user gives go to Claude as an ordinary message in the
conversation, exactly as with Claude's own question form, and nowhere else.

## Troubleshooting

| Symptom | Likely cause | Remedy |
|---|---|---|
| Only the card's title shows, then a plain form after 20 seconds | The script did not load, for example on a network that blocks the CDN | Use the plain form, which works as usual, or check that `cdn.jsdelivr.net` is reachable |
| Claude asks its questions as plain text | The surface has no `show_widget` tool, as in Claude Code in a terminal | None needed; the skill applies only where the tool exists |
| A swipe does nothing | A version before 0.2.0, which took touch only | Update the plugin |

Problems and security reports: https://github.com/leon-gondelman/swipe-question-cards/issues

## Source and license

Repository: https://github.com/leon-gondelman/swipe-question-cards

MIT License, see `LICENSE`.
