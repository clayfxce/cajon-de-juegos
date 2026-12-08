const S = window.CajonShared;
const canvas = document.getElementById('snakeCanvas');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const stageEl = document.getElementById('stage');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const mode = S.getQueryParam('mode') === 'fast' ? 'fast' : 'normal';
const TICK_MS = mode === 'fast' ? 95 : 145;
const PTS_PER_APPLE = mode === 'fast' ? 15 : 10;
const GRID = 16;
const CELL = canvas.width / GRID;

modeBadge.textContent = mode === 'fast' ? 'Rápido' : 'Normal';

let snake = [];
let dir = { x: 1, y: 0 };
let nextDir = { x: 1, y: 0 };
let apple = { x: 10, y: 8 };
let score = 0;
let apples = 0;
let timer = null;
let over = false;

function spawnApple() {
  const occupied = new Set(snake.map((s) => `${s.x},${s.y}`));
  const free = [];
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function draw() {
  // Tablero ajedrezado sutil
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#064e3b' : '#053e2f';
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }

  // Manzana
  if (apple) {
    const ax = apple.x * CELL + CELL / 2;
    const ay = apple.y * CELL + CELL / 2;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(ax, ay, CELL * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#86efac';
    ctx.fillRect(ax - 1.5, ay - CELL * 0.44, 3, 5);
  }

  // Serpiente
  snake.forEach((seg, idx) => {
    ctx.fillStyle = idx === 0 ? '#4ade80' : '#22c55e';
    const pad = idx === 0 ? 1.5 : 2.5;
    ctx.beginPath();
    ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5);
    ctx.fill();

    if (idx === 0) {
      ctx.fillStyle = '#052e16';
      const ex1 = seg.x * CELL + CELL * 0.35;
      const ex2 = seg.x * CELL + CELL * 0.65;
      const ey = seg.y * CELL + CELL * 0.38;
      ctx.beginPath();
      ctx.arc(ex1, ey, 2.2, 0, Math.PI * 2);
      ctx.arc(ex2, ey, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

async function finishGame(wonAll = false) {
  over = true;
  clearInterval(timer);
  const finalScore = wonAll ? score + 100 : score;

  if (!wonAll) {
    stageEl.classList.remove('is-shaking');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-shaking');
  }

  statusEl.textContent = wonAll ? `¡Tablero completo! ${finalScore} pts` : `Fin del juego · ${finalScore} pts`;
  const saved = await S.recordScore('snake', finalScore, { mode });

  setTimeout(() => {
    S.showEndModal({
      game: 'snake',
      outcome: finalScore > 0 ? 'win' : 'lose',
      title: wonAll ? '¡Maestro Snake!' : '¡Chocaste!',
      subtitle: `Manzanas comidas: ${apples}`,
      score: finalScore,
      isNewRecord: saved.isNewRecord,
      onReplay: initGame
    });
  }, 380);
}

function step() {
  if (over) return;
  dir = nextDir;
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
    finishGame(false);
    return;
  }

  const hitsSelf = snake.some((seg, i) => i < snake.length - 1 && seg.x === head.x && seg.y === head.y);
  if (hitsSelf) {
    finishGame(false);
    return;
  }

  snake.unshift(head);
  if (apple && head.x === apple.x && head.y === apple.y) {
    apples++;
    score += PTS_PER_APPLE;
    statusEl.textContent = `Puntos: ${score} · Manzanas: ${apples}`;
    apple = spawnApple();
    if (!apple) {
      draw();
      finishGame(true);
      return;
    }
  } else {
    snake.pop();
  }

  draw();
}

function setDirection(name) {
  if (over) return;
  const map = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const d = map[name];
  if (!d) return;
  if (d.x === -dir.x && d.y === -dir.y) return;
  nextDir = d;
}

function initGame() {
  clearInterval(timer);
  snake = [
    { x: 6, y: 8 },
    { x: 5, y: 8 },
    { x: 4, y: 8 }
  ];
  dir = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  score = 0;
  apples = 0;
  over = false;
  apple = spawnApple();
  stageEl.classList.remove('is-shaking');
  statusEl.textContent = 'Puntos: 0 · Desliza o usa la cruceta';
  draw();
  timer = setInterval(step, TICK_MS);
}

document.querySelectorAll('.dpad-btn').forEach((btn) => {
  btn.addEventListener('click', () => setDirection(btn.dataset.dir));
});

document.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') setDirection('up');
  else if (k === 'arrowdown' || k === 's') setDirection('down');
  else if (k === 'arrowleft' || k === 'a') setDirection('left');
  else if (k === 'arrowright' || k === 'd') setDirection('right');
});

// Gestos swipe en el canvas
let touchStartX = 0;
let touchStartY = 0;
canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
  if (!touchStartX && !touchStartY) return;
  const t = e.touches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    setDirection(dx > 0 ? 'right' : 'left');
  } else {
    setDirection(dy > 0 ? 'down' : 'up');
  }
  touchStartX = t.clientX;
  touchStartY = t.clientY;
}, { passive: true });

gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'snake', initialTab: 'global', singleGame: true });
});

initGame();
