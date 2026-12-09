const S = window.CajonShared;
const canvas = document.getElementById('snakeCanvas');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const scoreValEl = document.getElementById('scoreVal');
const applesValEl = document.getElementById('applesVal');
const stageEl = document.getElementById('stage');
const readyOverlay = document.getElementById('readyOverlay');
const modeBadge = document.getElementById('modeBadge');
const restartBtn = document.getElementById('restartBtn');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const rawMode = S.getQueryParam('mode');
const mode = ['easy', 'normal', 'hard'].includes(rawMode) ? rawMode : 'normal';
const MODE_CFG = {
  easy: { label: 'Fácil', tick: 195, pts: 10, tier: 'easy' },
  normal: { label: 'Normal', tick: 145, pts: 15, tier: 'normal' },
  hard: { label: 'Difícil', tick: 95, pts: 25, tier: 'hard' }
}[mode];

const TICK_MS = MODE_CFG.tick;
const PTS_PER_APPLE = MODE_CFG.pts;
const GRID = 16;
const CELL = canvas.width / GRID;

modeBadge.textContent = MODE_CFG.label;
modeBadge.dataset.tier = MODE_CFG.tier;
S.attachModeSwitcher(modeBadge, 'snake', mode);

let snake = [];
let dir = { x: 1, y: 0 };
let nextDir = { x: 1, y: 0 };
let apple = { x: 10, y: 8 };
let score = 0;
let apples = 0;
let timer = null;
let over = false;
let started = false;
let pausedBySystem = false;

function updateHud() {
  scoreValEl.textContent = String(score);
  applesValEl.textContent = String(apples);
}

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
  // Tablero verde suave con cuadrícula limpia
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#064e3b' : '#054434';
      ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
    }
  }

  // Manzana brillante con hoja y reflejo (margen seguro para fila 0)
  if (apple) {
    const ax = apple.x * CELL + CELL / 2;
    const ay = apple.y * CELL + CELL / 2 + 1.5;
    const r = CELL * 0.34;

    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ax, ay, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brillo
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(ax - r * 0.32, ay - r * 0.32, r * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Tallo y hoja
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.ellipse(ax + 2.5, ay - r + 0.5, 3.4, 1.8, -0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Conectores suaves entre segmentos para cuerpo continuo
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (snake.length > 1) {
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = CELL * 0.78;
    ctx.beginPath();
    snake.forEach((seg, i) => {
      const cx = seg.x * CELL + CELL / 2;
      const cy = seg.y * CELL + CELL / 2;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = CELL * 0.56;
    ctx.stroke();
  }

  // Cabeza cartoon con ojos direccionales y lengüita
  if (snake.length > 0) {
    const h = snake[0];
    const hx = h.x * CELL + CELL / 2;
    const hy = h.y * CELL + CELL / 2;

    // Lengüita roja en dirección de movimiento
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(hx + dir.x * (CELL * 0.36), hy + dir.y * (CELL * 0.36));
    ctx.lineTo(hx + dir.x * (CELL * 0.62), hy + dir.y * (CELL * 0.62));
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.strokeStyle = '#bbf7d0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, CELL * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ojos orientados según dir
    const perpX = -dir.y;
    const perpY = dir.x;
    const eyeDist = CELL * 0.2;
    const fwd = CELL * 0.12;
    const e1x = hx + dir.x * fwd + perpX * eyeDist;
    const e1y = hy + dir.y * fwd + perpY * eyeDist;
    const e2x = hx + dir.x * fwd - perpX * eyeDist;
    const e2y = hy + dir.y * fwd - perpY * eyeDist;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(e1x, e1y, 3.2, 0, Math.PI * 2);
    ctx.arc(e2x, e2y, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#052e16';
    ctx.beginPath();
    ctx.arc(e1x + dir.x * 1, e1y + dir.y * 1, 1.7, 0, Math.PI * 2);
    ctx.arc(e2x + dir.x * 1, e2y + dir.y * 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

async function finishGame(wonAll = false) {
  over = true;
  clearInterval(timer);
  const finalScore = wonAll ? score + 100 : score;
  score = finalScore;
  updateHud();

  if (!wonAll) {
    stageEl.classList.remove('is-shaking');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-shaking');
  }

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
    S.sfx.play('apple');
    updateHud();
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

function startLoop() {
  if (started || over) return;
  started = true;
  if (readyOverlay) readyOverlay.classList.add('is-hidden');
  clearInterval(timer);
  timer = setInterval(step, TICK_MS);
}

function pauseLoop() {
  pausedBySystem = true;
  clearInterval(timer);
  timer = null;
}

function resumeLoop() {
  if (!pausedBySystem) return;
  pausedBySystem = false;
  const bd = document.getElementById('cj-shared-modal-backdrop');
  if (started && !over && (!bd || bd.hidden) && !document.hidden) {
    clearInterval(timer);
    timer = setInterval(step, TICK_MS);
  }
}

function setDirection(name) {
  if (over || pausedBySystem) return;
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
  if (!started) startLoop();
}

function initGame() {
  clearInterval(timer);
  timer = null;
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
  started = false;
  pausedBySystem = false;
  apple = spawnApple();
  stageEl.classList.remove('is-shaking');
  if (readyOverlay) readyOverlay.classList.remove('is-hidden');
  updateHud();
  statusEl.textContent = 'Desliza o usa la cruceta';
  draw();
}

window.addEventListener('cj:modal-open', pauseLoop);
window.addEventListener('cj:modal-close', resumeLoop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseLoop();
  else resumeLoop();
});

canvas.addEventListener('click', () => {
  if (!started && !over) startLoop();
});

document.querySelectorAll('.dpad-btn').forEach((btn) => {
  btn.addEventListener('click', () => setDirection(btn.dataset.dir));
});

document.addEventListener('keydown', (e) => {
  const modalBackdrop = document.getElementById('cj-shared-modal-backdrop');
  if (modalBackdrop && !modalBackdrop.hidden) return;
  const k = e.key.toLowerCase();
  if (k === 'arrowup' || k === 'w') setDirection('up');
  else if (k === 'arrowdown' || k === 's') setDirection('down');
  else if (k === 'arrowleft' || k === 'a') setDirection('left');
  else if (k === 'arrowright' || k === 'd') setDirection('right');
});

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

restartBtn.addEventListener('click', initGame);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'snake', initialTab: 'global', singleGame: true });
});

initGame();
