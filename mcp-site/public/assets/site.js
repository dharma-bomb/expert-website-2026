// Small enhancements only. Every page works without this file.
(function () {
  'use strict';

  // Home page: filter the product shelf in place (links still work without JavaScript).
  var shelf = document.querySelector('[data-shelf]');
  var chips = document.querySelectorAll('[data-filter]');
  if (shelf && chips.length) {
    chips.forEach(function (chip) {
      chip.addEventListener('click', function (e) {
        e.preventDefault();
        var f = chip.getAttribute('data-filter');
        chips.forEach(function (c) { if (c === chip) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
        shelf.querySelectorAll('.card').forEach(function (card) {
          card.hidden = Boolean(f) && card.getAttribute('data-category') !== f;
        });
      });
    });
  }
})();
