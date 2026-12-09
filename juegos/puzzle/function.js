const S = window.CajonShared;
const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const resetBtn = document.getElementById('reset');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const mode = S.getQueryParam('mode') === '4x4' ? '4x4' : '3x3';
const SIZE = mode === '4x4' ? 4 : 3;
const TOTAL = SIZE * SIZE;
const SOLVED = Array.from({ length: TOTAL }, (_, idx) => (idx + 1) % TOTAL);

modeBadge.textContent = mode === '4x4' ? 'Normal 4x4' : 'Fácil 3x3';
modeBadge.dataset.tier = mode === '4x4' ? 'normal' : 'easy';
S.attachModeSwitcher(modeBadge, 'puzzle', mode);
if (SIZE === 4) boardEl.classList.add('board--4x4');

let tiles = [];
let moves = 0;
let startTime = 0;
let won = false;

function render() {
  boardEl.innerHTML = '';
  tiles.forEach((val, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile' + (val === 0 ? ' empty' : '');
    btn.textContent = val === 0 ? '' : val;
    if (val === 0) {
      btn.disabled = true;
      btn.tabIndex = -1;
      btn.setAttribute('aria-hidden', 'true');
    } else {
      btn.addEventListener('click', () => tryMove(i));
    }
    boardEl.appendChild(btn);
  });
}

function tryMove(i) {
  if (won) return;
  const emptyIndex = tiles.indexOf(0);
  const row = Math.floor(i / SIZE);
  const col = i % SIZE;
  const erow = Math.floor(emptyIndex / SIZE);
  const ecol = emptyIndex % SIZE;
  const adjacent = Math.abs(row - erow) + Math.abs(col - ecol) === 1;
  if (!adjacent) return;

  if (!startTime) startTime = Date.now();
  moves++;
  [tiles[i], tiles[emptyIndex]] = [tiles[emptyIndex], tiles[i]];
  S.sfx.play('click');
  render();
  checkWin();
}

async function checkWin() {
  if (tiles.every((v, i) => v === SOLVED[i])) {
    won = true;
    const elapsedSec = startTime ? Math.round((Date.now() - startTime) / 1000) : 0;
    const base = SIZE === 4 ? 2000 : 1000;
    const points = Math.max(150, base - elapsedSec * 4 - moves * 3);

    statusEl.textContent = `¡Lo resolviste en ${moves} movimientos!`;
    const saved = await S.recordScore('puzzle', points, { mode });

    setTimeout(() => {
      S.showEndModal({
        game: 'puzzle',
        outcome: 'win',
        title: '¡Puzzle resuelto!',
        subtitle: `${moves} movimientos · ${elapsedSec}s`,
        score: points,
        isNewRecord: saved.isNewRecord,
        onReplay: shuffle
      });
    }, 320);
  } else {
    statusEl.textContent = `Ordena del 1 al ${TOTAL - 1} · Movimientos: ${moves}`;
  }
}

function isSolvable(arr) {
  const flat = arr.filter((v) => v !== 0);
  let inversions = 0;
  for (let i = 0; i < flat.length; i++) {
    for (let j = i + 1; j < flat.length; j++) {
      if (flat[i] > flat[j]) inversions++;
    }
  }
  if (SIZE % 2 === 1) {
    return inversions % 2 === 0;
  }
  const emptyRow = Math.floor(arr.indexOf(0) / SIZE);
  return (inversions + (SIZE - 1 - emptyRow)) % 2 === 0;
}

function shuffle() {
  let arr;
  do {
    arr = [...SOLVED];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  } while (!isSolvable(arr) || arr.every((v, i) => v === SOLVED[i]));

  tiles = arr;
  moves = 0;
  startTime = 0;
  won = false;
  render();
  statusEl.textContent = `Ordena del 1 al ${TOTAL - 1}`;
}

resetBtn.addEventListener('click', shuffle);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'puzzle', initialTab: 'global', singleGame: true });
});

shuffle();
