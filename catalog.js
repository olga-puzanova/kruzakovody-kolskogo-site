const controls = [...document.querySelectorAll('[data-filter]')];
const cards = [...document.querySelectorAll('[data-format]')];
const empty = document.querySelector('.empty');

for (const control of controls) {
  control.addEventListener('click', () => {
    const format = control.dataset.filter;
    for (const button of controls) button.setAttribute('aria-pressed', String(button === control));
    for (const card of cards) card.hidden = format !== 'all' && card.dataset.format !== format;
    empty.hidden = cards.some(card => !card.hidden);
  });
}
