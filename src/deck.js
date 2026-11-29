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
