// Tests of src/deck.js, loaded as a plain script into a fresh context.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = {};
vm.runInNewContext(readFileSync(new URL("../src/deck.js", import.meta.url), "utf8"), ctx);
const { createDeck } = ctx;
const plain = (x) => JSON.parse(JSON.stringify(x));

const QS = [
  { name: "literature", label: "How far?", multi: false,
    options: [{ value: "Ten", label: "Ten papers" }, { value: "Review", label: "Systematic review" }, { value: "Three", label: "Three papers" }] },
  { name: "report", label: "Which parts?", multi: true,
    options: [{ value: "Summary", label: "Summary page" }, { value: "Charts", label: "Charts" }, { value: "Raw", label: "Raw data" }] },
  { name: "talk", label: "How long?", multi: false,
    options: [{ value: "20", label: "20 minutes" }, { value: "30", label: "30 minutes" }] }
];

test("starts on the first card with its caption", () => {
  const d = createDeck(QS);
  assert.equal(d.size, 3);
  assert.equal(d.index, 0);
  assert.equal(d.caption(), "1 of 3");
  assert.equal(d.isSummary(), false);
  assert.equal(d.primaryLabel(), null);
});

test("tap on a single-answer row chooses it and advances", () => {
  const d = createDeck(QS);
  assert.equal(d.choose(1), "advanced");
  assert.equal(d.index, 1);
  assert.deepEqual(plain(d.picked(0)), ["Review"]);
});

test("swipe right on a single-answer card takes the recommended option", () => {
  const d = createDeck(QS);
  assert.equal(d.next(), true);
  assert.deepEqual(plain(d.picked(0)), ["Ten"]);
});

test("swipe right keeps an earlier choice after Back", () => {
  const d = createDeck(QS);
  d.choose(2);
  d.back();
  assert.equal(d.primaryLabel(), "Continue");
  d.next();
  assert.deepEqual(plain(d.picked(0)), ["Three"]);
});

test("skip drops the options and keeps the note", () => {
  const d = createDeck(QS);
  d.choose(1); d.back();
  d.setNote("only HCI venues");
  d.skip();
  assert.deepEqual(plain(d.picked(0)), []);
  assert.equal(d.note(0), "only HCI venues");
  assert.equal(d.index, 1);
});

test("several answers: taps toggle and never advance; Done needs a tick or a note", () => {
  const d = createDeck(QS);
  d.skip();
  assert.equal(d.next(), false, "nothing ticked");
  assert.equal(d.primaryLabel(), null);
  assert.equal(d.choose(2), "toggled");
  assert.equal(d.choose(0), "toggled");
  assert.equal(d.index, 1);
  assert.equal(d.primaryLabel(), "Done");
  assert.deepEqual(plain(d.picked(1)), ["Summary", "Raw"], "in option order");
  d.choose(2);
  assert.deepEqual(plain(d.picked(1)), ["Summary"]);
  assert.equal(d.confirm(), true);
  assert.equal(d.index, 2);
});

test("several answers: a note alone can be confirmed", () => {
  const d = createDeck(QS);
  d.skip();
  d.setNote("only the summary, short");
  assert.equal(d.primaryLabel(), "Done");
  assert.equal(d.next(), true);
});

test("single answer: a note alone shows Continue and confirms without an option", () => {
  const d = createDeck(QS);
  d.setNote("  ");
  assert.equal(d.primaryLabel(), null, "blank note does not count");
  d.setNote("depends on the budget");
  assert.equal(d.primaryLabel(), "Continue");
  assert.equal(d.confirm(), true);
  assert.deepEqual(plain(d.picked(0)), []);
});

test("back stops at the first card and keeps state", () => {
  const d = createDeck(QS);
  assert.equal(d.back(), false);
  d.choose(1); d.choose(1); d.confirm();
  assert.equal(d.back(), true);
  assert.equal(d.index, 1);
  assert.deepEqual(plain(d.picked(1)), ["Charts"]);
});

test("summary rows and the summary card", () => {
  const d = createDeck(QS);
  assert.equal(d.anyAnswered(), false);
  d.choose(0);
  d.skip();
  d.setNote("short talk");
  d.skip();
  assert.equal(d.isSummary(), true);
  assert.equal(d.caption(), "Your answers");
  assert.equal(d.current(), null);
  assert.equal(d.choose(0), null, "no choice on the summary");
  assert.equal(d.anyAnswered(), true);
  assert.deepEqual(plain(d.summary()), [
    { question: "How far?", answer: "Ten papers", note: null, skipped: false },
    { question: "Which parts?", answer: null, note: null, skipped: true },
    { question: "How long?", answer: null, note: "short talk", skipped: false }
  ]);
});

test("several ticked labels are joined with a comma", () => {
  const d = createDeck(QS);
  d.skip(); d.choose(1); d.choose(0); d.confirm();
  assert.equal(d.summary()[1].answer, "Summary page, Charts");
});
