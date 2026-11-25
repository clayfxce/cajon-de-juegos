const ICONS = ['🌲','🍄','🐌','🦋','🍂','🌾','🪶','🐞'];
const gridEl = document.getElementById('grid');
const statusEl = document.getElementById('status');
const resetBtn = document.getElementById('reset');

let flipped = [];
let matchedCount = 0;
let lock = false;

function shuffled() {
  const deck = [...ICONS, ...ICONS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function init() {
  gridEl.innerHTML = '';
  flipped = [];
  matchedCount = 0;
  lock = false;
  statusEl.textContent = 'Encuentra las 8 parejas';
  shuffled().forEach(icon => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.icon = icon;
    card.innerHTML = `
      <div class="inner">
        <div class="face back"></div>
        <div class="face front">${icon}</div>
      </div>`;
    card.addEventListener('click', () => flip(card));
    gridEl.appendChild(card);
  });
}

function flip(card) {
  if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
  card.classList.add('flipped');
  flipped.push(card);
  if (flipped.length === 2) {
    lock = true;
    const [a, b] = flipped;
    if (a.dataset.icon === b.dataset.icon) {
      a.classList.add('matched');
      b.classList.add('matched');
      flipped = [];
      lock = false;
      matchedCount++;
      if (matchedCount === ICONS.length) {
        statusEl.textContent = 'Lo lograste!';
      }
    } else {
      setTimeout(() => {
        a.classList.remove('flipped');
        b.classList.remove('flipped');
        flipped = [];
        lock = false;
      }, 700);
    }
  }
}

resetBtn.addEventListener('click', init);
init();