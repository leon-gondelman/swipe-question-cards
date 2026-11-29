---
name: swipe-question-cards
description: Ask the user one to four multiple-choice questions as swipeable cards drawn inline, one question per card. Use whenever you would ask clarifying questions that have options, in place of a plain inline form or a list of questions, in any conversation where the show_widget tool is available.
---

# Swipe question cards

Draw the questions with `show_widget` as one standard inline form followed by one script line. The script turns the form into a deck: one question per card, a tap or a swipe to the right answers, a swipe to the left skips, and the form's own Continue on the last card sends everything. You write only the questions.

## When to use

- You need one to four answers from the user and each question has two to five options.
- Not for a single yes or no, for free text only, or when `show_widget` is not available. Then ask in plain text or with the built-in question tool.
- First check what you can infer from the conversation. Ask only what you cannot determine.

## Template

Pass exactly this to `show_widget`, with your own title, questions and options. Keep the first line and the last line as they are: the style line shows only the card's header, with dots after the title, while your reply is still streaming, and the script line builds the deck when it ends. Add no other style, no other script and no text inside the widget.

```html
<style>form.elicit:not(.sc-on){max-height:46px;overflow:hidden;animation:sc-wait 0s 20s forwards}@keyframes sc-wait{to{max-height:none;overflow:visible}}form.elicit:not(.sc-on) .elicit-header span::after{content:"";animation:sc-dots 1.2s steps(1,end) 16}@keyframes sc-dots{25%{content:"."}50%{content:".."}75%{content:"..."}}</style>
<form class="elicit"><div class="elicit-header"><svg viewBox="0 0 20 20" fill="currentColor"><path d="M11.586 2a1.5 1.5 0 0 1 1.06.44l2.914 2.914a1.5 1.5 0 0 1 .44 1.06V16.5a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.492-1.347L4 16.5v-13A1.5 1.5 0 0 1 5.5 2zM5.5 3a.5.5 0 0 0-.5.5v13a.5.5 0 0 0 .5.5h9a.5.5 0 0 0 .5-.5V7h-2.5A1.5 1.5 0 0 1 11 5.5V3zm7.04 10.304a.5.5 0 0 1 .92.392c-.295.69-.871 1.304-1.66 1.304-.487 0-.892-.234-1.2-.574-.309.34-.713.574-1.2.574-.486 0-.892-.233-1.2-.574-.31.34-.714.574-1.2.574a.5.5 0 0 1 0-1c.212 0 .52-.18.74-.696l.034-.067a.5.5 0 0 1 .886.067c.221.516.528.696.74.696.213 0 .52-.18.74-.696l.035-.067a.5.5 0 0 1 .885.067c.22.516.527.696.74.696s.519-.18.74-.696m0-4a.5.5 0 0 1 .92.392c-.295.69-.871 1.304-1.66 1.304-.487 0-.892-.234-1.2-.574-.309.34-.713.574-1.2.574-.486 0-.892-.233-1.2-.574-.31.34-.714.574-1.2.574a.5.5 0 0 1 0-1c.212 0 .52-.18.74-.696l.034-.067a.5.5 0 0 1 .886.067c.221.516.528.696.74.696.213 0 .52-.18.74-.696l.035-.067a.5.5 0 0 1 .885.067c.22.516.527.696.74.696s.519-.18.74-.696M12 5.5a.5.5 0 0 0 .5.5h2.293L12 3.207z"/></svg><span>Trip details</span></div>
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

## Rules for the deck

1. Title: "[subject] details", such as "Trip details". Keep the header icon exactly as in the template.
2. One `elicit-group` per question, at most four. Phrase each as a question from you, not as a field label.
3. `data-name`: a short lowercase word per question; it becomes the label in the answer. `data-multi="true"` when several options can be chosen, otherwise `"false"`.
4. Options: two to five per question. `<b>` holds the option in a few words; an optional `<span>` holds one short line of explanation, with a space between `</b>` and `<span>`. `data-value` is the option in one to three words.
5. For a single-answer question, put the option you recommend first. The script marks it "Recommended" and a swipe to the right chooses it. If you recommend none, order them neutrally.
6. Do not add a text field. The script adds a note field to every card.
   Keep the last group of the template, the one without a question, as it is: it puts a "More questions" option on the last card. Give no question the name `next`.
7. Sentence case everywhere, no exclamation marks, no emoji.
8. The style line and the script line stay exactly as written. The script is the plugin author's published code at one fixed commit, and the `integrity` value makes the browser refuse any other file.
9. Write any explanation as normal text before the widget, in one or two sentences. Write nothing after it.

## Demo

When the user asks to see a demo of the swipe cards, draw the template's own sample deck with `data-hints` added to the form tag (`<form class="elicit" data-hints>`). The hints are small arrows beside "Recommended" and "Skip" that go away after the first card. Say in one sentence before the deck that it is a sample and that nothing will be acted on. Use `data-hints` only for a demo.

## The answer

The answers arrive as the user's next message on one line, for example:

`Trip details — Place: Lisbon · Sessions: Roadmap, Workshop · Place note: "Avoid the school holidays"`

- A question that is missing from the line was skipped. Use your recommendation for it and say so.
- A label ending in "note" is text the user typed on that card. It may qualify or replace the chosen option; follow what it says.
- `Next: More questions` means the user wants a further round: ask your next most useful questions as a new deck, or say that you have none left.
- A line that starts with `(Skipped the form` means the whole deck was skipped. Use your recommendations and say so.
