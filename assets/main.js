// LSATPathway homepage: mobile menu + interactive sample questions.
// Pure client-side, no network.
(function () {
  'use strict';

  // Mobile menu
  var btn = document.getElementById('menu-btn');
  var menu = document.getElementById('mobile-menu');
  if (btn && menu) {
    var setOpen = function (open) {
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.hidden = !open;
    };
    btn.addEventListener('click', function () {
      setOpen(btn.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  // Sample questions: select a choice, then "Check answer" reveals the explanation.
  var root = document.getElementById('try-it');
  if (!root) return;
  var cards = Array.prototype.slice.call(root.querySelectorAll('.try-card'));

  cards.forEach(function (card, idx) {
    var choices = Array.prototype.slice.call(card.querySelectorAll('.try-choices button'));
    var check = card.querySelector('.try-check');
    var feedback = card.querySelector('.try-feedback');
    var verdict = card.querySelector('.try-verdict');
    var pickNote = card.querySelector('.try-pick-note');
    var selected = null;

    choices.forEach(function (choice) {
      choice.addEventListener('click', function () {
        if (choice.disabled) return;
        choices.forEach(function (c) { c.setAttribute('aria-checked', 'false'); });
        choice.setAttribute('aria-checked', 'true');
        selected = choice;
        check.disabled = false;
      });
    });

    check.addEventListener('click', function () {
      if (!selected) return;
      var correct = selected.getAttribute('data-answer') === 'correct';
      choices.forEach(function (c) {
        c.disabled = true;
        if (c.getAttribute('data-answer') === 'correct') c.classList.add('is-correct');
        else if (c === selected) c.classList.add('is-wrong');
        else c.classList.add('is-dim');
      });
      var letter = selected.querySelector('.choice-letter').textContent;
      verdict.className = 'try-verdict ' + (correct ? 'ok' : 'no');
      verdict.innerHTML = correct
        ? '✓ Correct. ' + letter + ' is the credited answer.'
        : 'Not quite. You picked ' + letter + '; the credited answer is A.';
      var why = selected.getAttribute('data-why-wrong');
      if (!correct && why) { pickNote.innerHTML = why; pickNote.hidden = false; }
      check.hidden = true;
      feedback.hidden = false;
    });

    var another = card.querySelector('.try-another');
    if (another) {
      another.addEventListener('click', function () {
        var next = cards[(idx + 1) % cards.length];
        card.hidden = true;
        next.hidden = false;
        next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  });
})();
