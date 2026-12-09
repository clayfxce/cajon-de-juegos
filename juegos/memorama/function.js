const S = window.CajonShared;
const ALL_ICONS = ['🌲', '🍄', '🐌', '🦋', '🍂', '🌾', '🪶', '🐞', '🐸', '🦊'];
const gridEl = document.getElementById('grid');
const statusEl = document.getElementById('status');
const pairsValEl = document.getElementById('pairsVal');
const movesValEl = document.getElementById('movesVal');
const resetBtn = document.getElementById('reset');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const rawMode = S.getQueryParam('mode');
const is4x5 = rawMode === 'normal' || rawMode === 'hard';
const mode = is4x5 ? 'normal' : 'easy';
const PAIRS_COUNT = is4x5 ? 10 : 8;
const ICONS = ALL_ICONS.slice(0, PAIRS_COUNT);

modeBadge.textContent = is4x5 ? 'Normal 4x5' : 'Fácil 4x4';
modeBadge.dataset.tier = is4x5 ? 'normal' : 'easy';
S.attachModeSwitcher(modeBadge, 'memorama', mode);
if (is4x5) gridEl.classList.add('grid--hard');

let flipped = [];
let matchedCount = 0;
let moves = 0;
let lock = false;
let startTime = 0;
let mismatchTimer = null;

function shuffled() {
  const deck = [...ICONS, ...ICONS];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function updateHud() {
  pairsValEl.textContent = `${matchedCount}/${PAIRS_COUNT}`;
  movesValEl.textContent = String(moves);
}

function init() {
  clearTimeout(mismatchTimer);
  mismatchTimer = null;
  gridEl.innerHTML = '';
  flipped = [];
  matchedCount = 0;
  moves = 0;
  lock = false;
  startTime = 0;
  updateHud();
  statusEl.textContent = `Encuentra las ${PAIRS_COUNT} parejas`;

  shuffled().forEach((icon, idx) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.dataset.icon = icon;
    card.setAttribute('aria-label', `Carta ${idx + 1}`);
    card.innerHTML = `
      <span class="inner">
        <span class="face back"></span>
        <span class="face front">${icon}</span>
      </span>`;
    card.addEventListener('click', () => flip(card));
    gridEl.appendChild(card);
  });
}

async function finishGame() {
  const elapsedSec = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
  const base = is4x5 ? 1500 : 1000;
  const extraMoves = Math.max(0, moves - PAIRS_COUNT);
  const points = Math.max(100, base - elapsedSec * 5 - extraMoves * 20);

  updateHud();
  const saved = await S.recordScore('memorama', points, { mode });

  setTimeout(() => {
    S.showEndModal({
      game: 'memorama',
      outcome: 'win',
      title: '¡Todas las parejas!',
      subtitle: `${moves} movimientos · ${elapsedSec}s`,
      score: points,
      isNewRecord: saved.isNewRecord,
      onReplay: init
    });
  }, 420);
}

function flip(card) {
  if (lock || card.classList.contains('flipped') || card.classList.contains('matched')) return;
  if (!startTime) startTime = Date.now();

  card.classList.add('flipped');
  S.sfx.play('pop');
  flipped.push(card);

  if (flipped.length === 2) {
    lock = true;
    moves++;
    updateHud();
    const [a, b] = flipped;
    if (a.dataset.icon === b.dataset.icon) {
      a.classList.add('matched');
      b.classList.add('matched');
      S.sfx.play('match');
      flipped = [];
      lock = false;
      matchedCount++;
      updateHud();
      if (matchedCount === PAIRS_COUNT) {
        finishGame();
      }
    } else {
      mismatchTimer = setTimeout(() => {
        mismatchTimer = null;
        a.classList.remove('flipped');
        b.classList.remove('flipped');
        flipped = [];
        lock = false;
      }, 650);
    }
  }
}

resetBtn.addEventListener('click', init);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'memorama', initialTab: 'global', singleGame: true });
});

init();
