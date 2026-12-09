const S = window.CajonShared;
const cells = document.querySelectorAll('.cell');
const statusText = document.getElementById('status');
const resetBtn = document.getElementById('resetBtn');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const mode = S.getQueryParam('mode') === 'friend' ? 'friend' : 'bot';
const TTT_STREAK_KEY = 'cajon_ttt_streak';

function getBotStreak() {
  try {
    return Math.max(0, Number(localStorage.getItem(TTT_STREAK_KEY)) || 0);
  } catch {
    return 0;
  }
}

function setBotStreak(val) {
  try {
    localStorage.setItem(TTT_STREAK_KEY, String(Math.max(0, val)));
  } catch {
    /* ignore */
  }
}

modeBadge.innerHTML = mode === 'bot'
  ? '<i class="fa-solid fa-robot"></i> vs Bot'
  : '<i class="fa-solid fa-user-group"></i> vs Amigo';
modeBadge.dataset.tier = mode === 'bot' ? 'bot' : 'friend';
S.attachModeSwitcher(modeBadge, 'tictactoe', mode);

let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let isGameActive = true;
let botThinking = false;
let botTimer = null;

const winningConditions = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function checkBoardWinner(b) {
  for (const [a, c, d] of winningConditions) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) {
      return b[a];
    }
  }
  return b.includes('') ? null : 'DRAW';
}

function minimax(b, depth, isMax) {
  const res = checkBoardWinner(b);
  if (res === 'O') return 10 - depth;
  if (res === 'X') return depth - 10;
  if (res === 'DRAW') return 0;

  let best = isMax ? -Infinity : Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i] !== '') continue;
    b[i] = isMax ? 'O' : 'X';
    const val = minimax(b, depth + 1, !isMax);
    b[i] = '';
    best = isMax ? Math.max(best, val) : Math.min(best, val);
  }
  return best;
}

function pickBotMove() {
  const empty = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') empty.push(i);
  }
  if (empty.length === 0) return -1;

  // Pequeña probabilidad de error (20%) para que sea divertida y vencible
  if (Math.random() < 0.2) {
    return empty[Math.floor(Math.random() * empty.length)];
  }

  let bestScore = -Infinity;
  let bestMoves = [];
  for (const idx of empty) {
    board[idx] = 'O';
    const score = minimax(board, 0, false);
    board[idx] = '';
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

function placeMark(index, player) {
  board[index] = player;
  const cell = cells[index];
  cell.textContent = player;
  cell.setAttribute('aria-label', `Casilla ${index + 1}, ${player}`);
  cell.classList.add(player.toLowerCase(), 'pop');
  S.sfx.play('pop');
}

async function finishRound(result) {
  clearTimeout(botTimer);
  botTimer = null;
  isGameActive = false;
  botThinking = false;

  let outcome = 'draw';
  let title = '¡Empate!';
  let subtitle = 'Buen duelo, nadie cedió.';
  let points = 0;

  if (result === 'X') {
    outcome = 'win';
    title = mode === 'bot' ? '¡Ganaste!' : '¡Jugador X gana!';
    if (mode === 'bot') {
      const nextStreak = getBotStreak() + 1;
      setBotStreak(nextStreak);
      const streakBonus = (nextStreak - 1) * 30;
      points = 150 + streakBonus;
      subtitle = streakBonus > 0
        ? `Venciste a la IA · Racha x${nextStreak} (+${streakBonus} pts)`
        : 'Venciste a la IA.';
    } else {
      subtitle = 'Victoria en partida local.';
      points = 50;
    }
    statusText.textContent = title;
  } else if (result === 'O') {
    if (mode === 'bot') {
      setBotStreak(0);
      outcome = 'lose';
      title = 'Ganó el Bot';
      subtitle = 'Inténtalo de nuevo, ya casi lo tienes.';
      points = 0;
    } else {
      outcome = 'win';
      title = '¡Jugador O gana!';
      subtitle = 'Victoria en partida local.';
      points = 50;
    }
    statusText.textContent = title;
  } else {
    statusText.textContent = '¡Empate!';
  }

  const saved = await S.recordScore('tictactoe', points, { mode });
  setTimeout(() => {
    S.showEndModal({
      game: 'tictactoe',
      outcome,
      title,
      subtitle,
      score: points,
      isNewRecord: saved.isNewRecord,
      onReplay: resetGame
    });
  }, 360);
}

function handleCellClick(e) {
  const index = Number(e.currentTarget.getAttribute('data-index'));
  if (board[index] !== '' || !isGameActive || botThinking) return;

  placeMark(index, currentPlayer);
  const result = checkBoardWinner(board);
  if (result) {
    finishRound(result);
    return;
  }

  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  if (mode === 'bot' && currentPlayer === 'O') {
    botThinking = true;
    statusText.textContent = 'Turno del Bot...';
    clearTimeout(botTimer);
    botTimer = setTimeout(() => {
      botTimer = null;
      if (!isGameActive || !botThinking) return;
      const move = pickBotMove();
      if (move >= 0) placeMark(move, 'O');
      botThinking = false;
      const botResult = checkBoardWinner(board);
      if (botResult) {
        finishRound(botResult);
        return;
      }
      currentPlayer = 'X';
      statusText.textContent = 'Tu turno (X)';
    }, 320);
  } else {
    statusText.textContent = `Turno de: ${currentPlayer}`;
  }
}

function resetGame() {
  clearTimeout(botTimer);
  botTimer = null;
  board = ['', '', '', '', '', '', '', '', ''];
  isGameActive = true;
  botThinking = false;
  currentPlayer = 'X';
  statusText.textContent = mode === 'bot' ? 'Tu turno (X)' : 'Turno de: X';
  cells.forEach((cell, idx) => {
    cell.textContent = '';
    cell.setAttribute('aria-label', `Casilla ${idx + 1}`);
    cell.classList.remove('x', 'o', 'pop');
  });
}

cells.forEach((cell) => cell.addEventListener('click', handleCellClick));
resetBtn.addEventListener('click', resetGame);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'tictactoe', initialTab: 'global', singleGame: true });
});

resetGame();
