const WORDS = [
  'PLAYA','LIBRO','CARRO'.slice(0,5),'NUBES','PIANO','TIGRE',
  'VERDE','LUCES','PUNTO','FRUTA','ARBOL'.slice(0,5),'RATON','CIELO',
  'DULCE','FUEGO','MUSEO','LLAVE','PERRO','GATOS','VIAJE','CAMPO','FLORA','NORTE','HUMOR',
  'TORRE','LUNAR', 'PAPUS'
];
const ANSWER = WORDS[Math.floor(Math.random() * WORDS.length)];
const ROWS = 6, COLS = 5;
let currentRow = 0, currentCol = 0, over = false;
const board = Array.from({length: ROWS}, () => Array(COLS).fill(''));

const gridEl = document.getElementById('grid');
const statusEl = document.getElementById('status');
const keyboardEl = document.getElementById('keyboard');

function buildGrid() {
  for (let r = 0; r < ROWS; r++) {
    const row = document.createElement('div');
    row.className = 'row';
    row.id = 'row-' + r;
    for (let c = 0; c < COLS; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.id = `tile-${r}-${c}`;
      row.appendChild(tile);
    }
    gridEl.appendChild(row);
  }
}

const LAYOUT = ['QWERTYUIOP','ASDFGHJKLÑ','ZXCVBNM'];
function buildKeyboard() {
  LAYOUT.forEach((rowLetters, i) => {
    const krow = document.createElement('div');
    krow.className = 'krow';
    if (i === 2) krow.appendChild(makeKey('ENTER', true));
    [...rowLetters].forEach(letter => krow.appendChild(makeKey(letter)));
    if (i === 2) krow.appendChild(makeKey('⌫', true));
    keyboardEl.appendChild(krow);
  });
}
function makeKey(label, wide = false) {
  const btn = document.createElement('button');
  btn.className = 'key' + (wide ? ' wide' : '');
  btn.textContent = label;
  btn.id = 'key-' + label;
  btn.addEventListener('click', () => handleKey(label));
  return btn;
}

function handleKey(label) {
  if (over) return;
  if (label === 'ENTER') return submitRow();
  if (label === '⌫') return backspace();
  if (currentCol < COLS) {
    const letter = label === 'Ñ' ? 'N' : label; // normaliza para comparar sin acentos/ñ
    board[currentRow][currentCol] = letter;
    const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
    tile.textContent = label;
    tile.classList.add('filled');
    currentCol++;
  }
}

function backspace() {
  if (currentCol > 0) {
    currentCol--;
    board[currentRow][currentCol] = '';
    const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
    tile.textContent = '';
    tile.classList.remove('filled');
  }
}

function submitRow() {
  if (currentCol < COLS) {
    statusEl.textContent = 'Faltan letras';
    return;
  }
  const guess = board[currentRow].join('');
  const answerLetters = ANSWER.split('');
  const result = Array(COLS).fill('absent');
  const used = Array(COLS).fill(false);

  for (let i = 0; i < COLS; i++) {
    if (guess[i] === answerLetters[i]) {
      result[i] = 'correct';
      used[i] = true;
    }
  }
  for (let i = 0; i < COLS; i++) {
    if (result[i] === 'correct') continue;
    const idx = answerLetters.findIndex((l, j) => l === guess[i] && !used[j]);
    if (idx !== -1) {
      result[i] = 'present';
      used[idx] = true;
    }
  }

  for (let i = 0; i < COLS; i++) {
    const tile = document.getElementById(`tile-${currentRow}-${i}`);
    tile.classList.add(result[i]);
    const keyId = 'key-' + guess[i];
    const keyEl = document.getElementById(keyId) || document.getElementById('key-Ñ');
    if (keyEl && !keyEl.classList.contains('correct')) {
      keyEl.classList.remove('present', 'absent');
      keyEl.classList.add(result[i]);
    }
  }

  if (guess === ANSWER) {
    statusEl.textContent = `¡Correcto! Era ${ANSWER}`;
    over = true;
    return;
  }
  currentRow++;
  currentCol = 0;
  if (currentRow === ROWS) {
    statusEl.textContent = `Se acabaron los intentos. Era ${ANSWER}`;
    over = true;
  } else {
    statusEl.textContent = 'Adivina la palabra de 5 letras';
  }
}

document.addEventListener('keydown', (e) => {
  if (over) return;
  const k = e.key.toUpperCase();
  if (k === 'ENTER') handleKey('ENTER');
  else if (k === 'BACKSPACE') handleKey('⌫');
  else if (/^[A-ZÑ]$/.test(k)) handleKey(k);
});

buildGrid();
buildKeyboard();