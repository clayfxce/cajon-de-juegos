const boardEl = document.getElementById('board');
const statusEl = document.getElementById('status');
const resetBtn = document.getElementById('reset');
const SOLVED = [1,2,3,4,5,6,7,8,0]; // 0 = espacio vacío
let tiles = [];

function render() {
  boardEl.innerHTML = '';
  tiles.forEach((val, i) => {
    const btn = document.createElement('button');
    btn.className = 'tile' + (val === 0 ? ' empty' : '');
    btn.textContent = val === 0 ? '' : val;
    btn.addEventListener('click', () => tryMove(i));
    boardEl.appendChild(btn);
  });
}

function tryMove(i) {
  const emptyIndex = tiles.indexOf(0);
  const row = Math.floor(i / 3), col = i % 3;
  const erow = Math.floor(emptyIndex / 3), ecol = emptyIndex % 3;
  const adjacent = (Math.abs(row - erow) + Math.abs(col - ecol)) === 1;
  if (!adjacent) return;
  [tiles[i], tiles[emptyIndex]] = [tiles[emptyIndex], tiles[i]];
  render();
  checkWin();
}

function checkWin() {
  if (tiles.every((v, i) => v === SOLVED[i])) {
    statusEl.textContent = 'Lo resolviste!';
  } else {
    statusEl.textContent = 'Ordena del 1 al 8';
  }
}

function isSolvable(arr) {
  const flat = arr.filter(v => v !== 0);
  let inversions = 0;
  for (let i = 0; i < flat.length; i++) {
    for (let j = i + 1; j < flat.length; j++) {
      if (flat[i] > flat[j]) inversions++;
    }
  }
  return inversions % 2 === 0;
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
  render();
  statusEl.textContent = 'Ordena del 1 al 8';
}

resetBtn.addEventListener('click', shuffle);
shuffle();