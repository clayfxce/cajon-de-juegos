const S = window.CajonShared;

const WORDS = [
  'PLAYA', 'LIBRO', 'CARRO', 'NUBES', 'PIANO', 'TIGRE', 'VERDE', 'LUCES',
  'PUNTO', 'FRUTA', 'ARBOL', 'RATON', 'CIELO', 'DULCE', 'FUEGO', 'MUSEO',
  'LLAVE', 'PERRO', 'GATOS', 'VIAJE', 'CAMPO', 'FLORA', 'NORTE', 'HUMOR',
  'TORRE', 'LUNAR', 'MAGIA', 'RELOJ', 'SALTO', 'CARTA', 'SILLA', 'BARCO',
  'PLUMA', 'MONTE', 'SELVA', 'BRAVO', 'CLARO', 'CORAL', 'COSTA', 'DANZA',
  'ENANO', 'FAUNA', 'FIERA', 'FONDO', 'FORMA', 'FRESA', 'FUGAZ', 'GARRA',
  'GLOBO', 'GOLPE', 'GRANO', 'GRITO', 'GRUPO', 'GUAPA', 'HADAS', 'HIELO',
  'HOJAS', 'HONGO', 'HUESO', 'IDEAL', 'ISLAS', 'JABON', 'JARRA', 'JAULA',
  'JOVEN', 'JUEGO', 'JUNTA', 'LAPIZ', 'LARGO', 'LECHE', 'LENTO', 'LEONA',
  'LIMON', 'LINEA', 'LISTA', 'LLAMA', 'LLENO', 'LOBOS', 'LOGRO', 'LUCHA',
  'LUGAR', 'MADRE', 'MANGO', 'MANOS', 'MAPAS', 'MARCA', 'MARCO', 'MAREA',
  'MAYOR', 'MEDIO', 'MEJOR', 'MELON', 'MENOR', 'MENTE', 'METAL', 'METRO',
  'MIEDO', 'MIRAR', 'MISMO', 'MITAD', 'MODOS', 'MOLDE', 'MONJA', 'MORAL',
  'MOTOR', 'MOVIL', 'MUCHO', 'MUNDO', 'NACER', 'NADAR', 'NAVES', 'NEGRO',
  'NIEVE', 'NIVEL', 'NOCHE', 'NUEVO', 'OBRAS', 'OESTE', 'OLIVO', 'ONDAS',
  'OPERA', 'ORDEN', 'OVEJA', 'PADRE', 'PALMA', 'PANEL', 'PAPEL', 'PARED',
  'PARTE', 'PASAR', 'PASEO', 'PATIO', 'PAUSA', 'PECHO', 'PEDIR', 'PELEA',
  'PELOS', 'PENAS', 'PERLA', 'PESAR', 'PESCA', 'PULPO', 'PIEZA', 'PILAR',
  'PINAR', 'PINTA', 'PISTA', 'PIZZA', 'PLACA', 'PLANO', 'PLATA', 'PLATO',
  'PLAZA', 'POBRE', 'PODER', 'POEMA', 'POETA', 'POLAR', 'POLLO', 'POLVO',
  'PONER', 'PORTA', 'POSAR', 'PRADO', 'PRESA', 'PRIMA', 'PRIMO', 'PRISA',
  'PULSO', 'PUNAL', 'QUESO', 'RADIO', 'RAMAS', 'RANGO', 'RUBIO',
  'RAYOS', 'RAZON', 'REINA', 'REINO', 'REMAR', 'RENTA', 'RESTO', 'RETOS',
  'RIEGO', 'RIFLE', 'RIGOR', 'RITMO', 'ROBLE', 'ROCAS', 'RODEO', 'ROJOS',
  'ROMBO', 'RONDA', 'ROSAS', 'RUGBY', 'RUEDA', 'RUGIR', 'RUIDO',
  'RUMBO', 'RUTAS', 'SABER', 'SABIO', 'SABOR', 'SACAR', 'SALIR', 'SALSA',
  'SALUD', 'SALVA', 'SANTO', 'SAUCE', 'SECAR', 'SELLO', 'SENDA', 'SERIE',
  'SERIO', 'SIFON', 'SIGLO', 'SIGNO', 'SILBA', 'SITIO', 'SOBRA', 'SOCIO',
  'SOLAR', 'SOLOS', 'SOMOS', 'SONAR', 'SOPLA', 'SORDO', 'SUAVE', 'SUBIR',
  'SUCIO', 'SUDOR', 'SUELO', 'SUENO', 'SUERO', 'SUFRE', 'SUMAR', 'SUPER',
  'TABLA', 'TACOS', 'TALON', 'TANGO', 'TANTA', 'TAPAR', 'TARDE', 'TAREA',
  'TAZAS', 'TECHO', 'TECLA', 'TEJAS', 'TELAR', 'TEMAS', 'TEMOR', 'TENIS',
  'TERCO', 'TESIS', 'TEXTO', 'TIBIO', 'TIENE', 'TINTA', 'TIPOS', 'TIRAR',
  'TOCAR', 'TODOS', 'TOMAR', 'TONOS', 'TONTO', 'TOQUE', 'TOROS', 'TORTA',
  'TOSCO', 'TOTAL', 'TRAER', 'TRAGO', 'TRAMA', 'TRAMO', 'TRAPO', 'TRATO',
  'TRENO', 'TRIBU', 'TRIGO', 'TRIPA', 'TROPA', 'TROTE', 'TROZO', 'TRUCO',
  'TUMBA', 'TURNO', 'UNICO', 'UNION', 'UNTAR', 'URNAS', 'USADO', 'VACAS',
  'VAGAR', 'VAGON', 'VALER', 'VALLE', 'VALOR', 'VAPOR', 'VARON', 'VASOS',
  'VECES', 'VELAR', 'VELAS', 'VELOZ', 'VENAS', 'VENIR', 'VENTA', 'VERBO',
  'VERSO', 'VETAS', 'VIBRA', 'VICIO', 'VIDAS', 'VIDEO', 'VIEJO', 'VIENE',
  'VIGOR', 'VILLA', 'VINOS', 'VIRAL', 'VIRUS', 'VISTA', 'VITAL', 'VIVIR',
  'VOCAL', 'VOCES', 'VOLAR', 'VOTAR', 'VOTOS', 'YEGUA', 'YERBA', 'YOGUR',
  'ZANJA', 'ZARPA', 'ZORRO', 'ZURDO'
];

const LAST_WORD_KEY = 'cajon_wordle_last';
const STREAK_KEY = 'cajon_wordle_streak';
const ROWS = 6;
const COLS = 5;
const LAYOUT = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

const gridEl = document.getElementById('grid');
const statusEl = document.getElementById('status');
const keyboardEl = document.getElementById('keyboard');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

let answer = '';
let currentRow = 0;
let currentCol = 0;
let over = false;
let board = [];

function getStreak() {
  try {
    return Math.max(0, Number(localStorage.getItem(STREAK_KEY)) || 0);
  } catch {
    return 0;
  }
}

function setStreak(val) {
  try {
    localStorage.setItem(STREAK_KEY, String(val));
  } catch {
    /* ignore */
  }
  modeBadge.textContent = `Racha: ${val}`;
}

function pickRandomWord() {
  let last = '';
  try {
    last = localStorage.getItem(LAST_WORD_KEY) || '';
  } catch {
    /* ignore */
  }
  const pool = WORDS.filter((w) => w !== last);
  const chosen = pool[Math.floor(Math.random() * pool.length)] || WORDS[0];
  try {
    localStorage.setItem(LAST_WORD_KEY, chosen);
  } catch {
    /* ignore */
  }
  return chosen;
}

function buildGrid() {
  gridEl.innerHTML = '';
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

function buildKeyboard() {
  keyboardEl.innerHTML = '';
  LAYOUT.forEach((rowLetters, i) => {
    const krow = document.createElement('div');
    krow.className = 'krow';
    if (i === 2) krow.appendChild(makeKey('ENTER', true));
    [...rowLetters].forEach((letter) => krow.appendChild(makeKey(letter)));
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

function initGame() {
  answer = pickRandomWord();
  currentRow = 0;
  currentCol = 0;
  over = false;
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(''));
  statusEl.textContent = 'Adivina la palabra de 5 letras';
  setStreak(getStreak());
  buildGrid();
  buildKeyboard();
}

function handleKey(label) {
  if (over) return;
  if (label === 'ENTER') return submitRow();
  if (label === '⌫') return backspace();
  if (currentCol < COLS) {
    const letter = label === 'Ñ' ? 'N' : label;
    board[currentRow][currentCol] = letter;
    const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
    tile.textContent = letter;
    tile.classList.add('filled', 'pop');
    S.sfx.play('click');
    currentCol++;
  }
}

function backspace() {
  if (currentCol > 0) {
    currentCol--;
    board[currentRow][currentCol] = '';
    const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
    tile.textContent = '';
    tile.classList.remove('filled', 'pop');
    S.sfx.play('click');
  }
}

async function finishGame(won, attempts) {
  over = true;
  let points = 0;
  let outcome = 'lose';
  let title = 'Se acabaron los intentos';
  let subtitle = `La palabra era ${answer}`;

  if (won) {
    const nextStreak = getStreak() + 1;
    setStreak(nextStreak);
    const base = (7 - attempts) * 100; // 600 en 1er intento hasta 100 en 6to
    const streakBonus = (nextStreak - 1) * 50;
    points = base + streakBonus;
    outcome = 'win';
    title = `¡Correcto en ${attempts} intento${attempts === 1 ? '' : 's'}!`;
    subtitle = `Palabra: ${answer}${streakBonus > 0 ? ` · Bono racha +${streakBonus}` : ''}`;
    statusEl.textContent = `¡Correcto! Era ${answer}`;
  } else {
    setStreak(0);
    statusEl.textContent = `Se acabaron los intentos. Era ${answer}`;
  }

  const saved = await S.recordScore('wordle', points, { mode: 'classic' });
  setTimeout(() => {
    S.showEndModal({
      game: 'wordle',
      outcome,
      title,
      subtitle,
      score: points,
      isNewRecord: saved.isNewRecord,
      onReplay: initGame
    });
  }, 420);
}

function submitRow() {
  if (currentCol < COLS) {
    statusEl.textContent = 'Faltan letras';
    S.sfx.play('miss');
    const rowEl = document.getElementById('row-' + currentRow);
    rowEl.classList.remove('is-shaking');
    void rowEl.offsetWidth;
    rowEl.classList.add('is-shaking');
    return;
  }

  const guess = board[currentRow].join('');
  const answerLetters = answer.split('');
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

  const STATE_RANK = { absent: 1, present: 2, correct: 3 };
  for (let i = 0; i < COLS; i++) {
    const tile = document.getElementById(`tile-${currentRow}-${i}`);
    tile.classList.remove('pop');
    void tile.offsetWidth;
    tile.classList.add(result[i], 'pop');

    const keyEl = document.getElementById('key-' + guess[i]);
    if (keyEl) {
      const currentState = keyEl.classList.contains('correct')
        ? 'correct'
        : keyEl.classList.contains('present')
          ? 'present'
          : keyEl.classList.contains('absent')
            ? 'absent'
            : '';
      if ((STATE_RANK[result[i]] || 0) > (STATE_RANK[currentState] || 0)) {
        keyEl.classList.remove('present', 'absent', 'correct');
        keyEl.classList.add(result[i]);
      }
    }
  }

  if (guess === answer) {
    finishGame(true, currentRow + 1);
    return;
  }

  currentRow++;
  currentCol = 0;
  if (currentRow === ROWS) {
    finishGame(false, ROWS);
  } else {
    statusEl.textContent = 'Adivina la palabra de 5 letras';
  }
}

document.addEventListener('keydown', (e) => {
  if (over) return;
  const bd = document.getElementById('cj-shared-modal-backdrop');
  if (bd && !bd.hidden) return;
  const k = e.key.toUpperCase();
  if (k === 'ENTER') handleKey('ENTER');
  else if (k === 'BACKSPACE') handleKey('⌫');
  else if (/^[A-ZÑ]$/.test(k)) handleKey(k);
});

gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'wordle', initialTab: 'global', singleGame: true });
});

initGame();
