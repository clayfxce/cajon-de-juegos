const S = window.CajonShared;
const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const p1ScoreEl = document.getElementById('p1Score');
const p2ScoreEl = document.getElementById('p2Score');
const oppIconEl = document.getElementById('oppIcon');
const resetBtn = document.getElementById('resetBtn');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const rawMode = S.getQueryParam('mode');
const mode = ['bot-easy', 'bot-normal', 'bot-hard', 'friend'].includes(rawMode) ? rawMode : 'bot-normal';

const MODE_CFG = {
  'bot-easy':   { label: 'vs IA Fácil',   tier: 'easy',   botSpeed: 1.9, ballSpeed: 3.4, isFriend: false, winBase: 140 },
  'bot-normal': { label: 'vs IA Normal',  tier: 'normal', botSpeed: 2.8, ballSpeed: 4.2, isFriend: false, winBase: 200 },
  'bot-hard':   { label: 'vs IA Difícil', tier: 'hard',   botSpeed: 4.1, ballSpeed: 5.1, isFriend: false, winBase: 300 },
  'friend':     { label: 'vs Amigo',      tier: 'friend', botSpeed: 0,   ballSpeed: 4.2, isFriend: true,  winBase: 80 }
}[mode];

modeBadge.innerHTML = `<i class="fa-solid ${MODE_CFG.isFriend ? 'fa-user-group' : 'fa-robot'}"></i> ${S.escapeHtml(MODE_CFG.label)}`;
modeBadge.dataset.tier = MODE_CFG.tier;
oppIconEl.className = `fa-solid ${MODE_CFG.isFriend ? 'fa-user-group' : 'fa-robot'}`;

const W = canvas.width;
const H = canvas.height;
const PADDLE_W = 96;
const PADDLE_H = 14;
const PADDLE_MARGIN = 18;
const BALL_R = 9;
const WIN_GOALS = 5;

let topX = (W - PADDLE_W) / 2;
let botX = (W - PADDLE_W) / 2;
let topScore = 0;
let botScore = 0;
let ball = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
let paused = false;
let over = false;
let rafId = null;

const keys = {};

function clampPaddle(x) {
  return Math.max(8, Math.min(W - PADDLE_W - 8, x));
}

function updateStatus() {
  p1ScoreEl.textContent = String(botScore);
  p2ScoreEl.textContent = String(topScore);
  statusEl.textContent = MODE_CFG.isFriend
    ? `Abajo: ${botScore} · Arriba: ${topScore}`
    : `Tú: ${botScore} · Bot: ${topScore}`;
}

function resetBall(towardsBottom = Math.random() < 0.5) {
  ball.x = W / 2;
  ball.y = H / 2;
  const angle = Math.random() * 0.7 - 0.35;
  const speed = MODE_CFG.ballSpeed;
  ball.vx = Math.sin(angle) * speed;
  ball.vy = (towardsBottom ? 1 : -1) * Math.cos(angle) * speed;
}

function draw() {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(10, H / 2);
  ctx.lineTo(W - 10, H / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
  ctx.fillRect(W * 0.25, 0, W * 0.5, 6);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.fillRect(W * 0.25, H - 6, W * 0.5, 6);

  ctx.fillStyle = '#fb7185';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(topX, PADDLE_MARGIN, PADDLE_W, PADDLE_H, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(botX, H - PADDLE_MARGIN - PADDLE_H, PADDLE_W, PADDLE_H, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

async function finishMatch() {
  over = true;
  cancelAnimationFrame(rafId);

  const playerWon = botScore >= WIN_GOALS;
  let outcome = 'win';
  let title = '';
  const subtitle = `${botScore} - ${topScore}`;
  let points = 0;

  if (!MODE_CFG.isFriend) {
    if (playerWon) {
      outcome = 'win';
      title = '¡Ganaste la partida!';
      points = MODE_CFG.winBase + Math.max(0, botScore - topScore) * 20;
    } else {
      outcome = 'lose';
      title = 'Ganó el Bot';
      points = 0;
    }
  } else {
    outcome = 'win';
    title = playerWon ? '¡Gana jugador de abajo!' : '¡Gana jugador de arriba!';
    points = MODE_CFG.winBase + Math.abs(botScore - topScore) * 15;
  }

  const saved = await S.recordScore('pong', points, { mode });
  setTimeout(() => {
    S.showEndModal({
      game: 'pong',
      outcome,
      title,
      subtitle: `Marcador final: ${subtitle}`,
      score: points,
      isNewRecord: saved.isNewRecord,
      onReplay: initGame
    });
  }, 260);
}

function update() {
  if (over) return;

  if (keys['arrowleft']) botX = clampPaddle(botX - 5.5);
  if (keys['arrowright']) botX = clampPaddle(botX + 5.5);
  if (MODE_CFG.isFriend) {
    if (keys['a']) topX = clampPaddle(topX - 5.5);
    if (keys['d']) topX = clampPaddle(topX + 5.5);
  } else {
    const target = ball.x - PADDLE_W / 2;
    const diff = target - topX;
    if (Math.abs(diff) > 3) {
      topX = clampPaddle(topX + Math.sign(diff) * Math.min(MODE_CFG.botSpeed, Math.abs(diff)));
    }
  }

  if (paused) return;

  ball.x += ball.vx;
  ball.y += ball.vy;

  if (ball.x - BALL_R <= 0) {
    ball.x = BALL_R;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x + BALL_R >= W) {
    ball.x = W - BALL_R;
    ball.vx = -Math.abs(ball.vx);
  }

  const botTop = H - PADDLE_MARGIN - PADDLE_H;
  if (
    ball.vy > 0 &&
    ball.y + BALL_R >= botTop &&
    ball.y - BALL_R <= botTop + PADDLE_H &&
    ball.x + BALL_R >= botX &&
    ball.x - BALL_R <= botX + PADDLE_W
  ) {
    const hit = (ball.x - (botX + PADDLE_W / 2)) / (PADDLE_W / 2);
    const clampedHit = Math.max(-1, Math.min(1, hit));
    const speed = Math.min(7.5, Math.hypot(ball.vx, ball.vy) * 1.04);
    const angle = clampedHit * 1.05;
    ball.vx = Math.sin(angle) * speed;
    ball.vy = -Math.cos(angle) * speed;
    ball.y = botTop - BALL_R;
  }

  const topBottom = PADDLE_MARGIN + PADDLE_H;
  if (
    ball.vy < 0 &&
    ball.y - BALL_R <= topBottom &&
    ball.y + BALL_R >= PADDLE_MARGIN &&
    ball.x + BALL_R >= topX &&
    ball.x - BALL_R <= topX + PADDLE_W
  ) {
    const hit = (ball.x - (topX + PADDLE_W / 2)) / (PADDLE_W / 2);
    const clampedHit = Math.max(-1, Math.min(1, hit));
    const speed = Math.min(7.5, Math.hypot(ball.vx, ball.vy) * 1.04);
    const angle = clampedHit * 1.05;
    ball.vx = Math.sin(angle) * speed;
    ball.vy = Math.cos(angle) * speed;
    ball.y = topBottom + BALL_R;
  }

  if (ball.y < -BALL_R) {
    botScore++;
    updateStatus();
    if (botScore >= WIN_GOALS) {
      finishMatch();
      return;
    }
    paused = true;
    resetBall(false);
    setTimeout(() => { paused = false; }, 550);
  } else if (ball.y > H + BALL_R) {
    topScore++;
    updateStatus();
    if (topScore >= WIN_GOALS) {
      finishMatch();
      return;
    }
    paused = true;
    resetBall(true);
    setTimeout(() => { paused = false; }, 550);
  }
}

function loop() {
  update();
  draw();
  if (!over) {
    rafId = requestAnimationFrame(loop);
  }
}

function handlePointerAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * W;
  const y = ((clientY - rect.top) / rect.height) * H;
  if (MODE_CFG.isFriend && y < H / 2) {
    topX = clampPaddle(x - PADDLE_W / 2);
  } else {
    botX = clampPaddle(x - PADDLE_W / 2);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') handlePointerAt(e.clientX, e.clientY);
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch' && e.buttons > 0) {
    handlePointerAt(e.clientX, e.clientY);
  }
});

function handleTouches(e) {
  for (let i = 0; i < e.touches.length; i++) {
    handlePointerAt(e.touches[i].clientX, e.touches[i].clientY);
  }
}

canvas.addEventListener('touchstart', handleTouches, { passive: true });
canvas.addEventListener('touchmove', handleTouches, { passive: true });

document.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
});
document.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

function initGame() {
  cancelAnimationFrame(rafId);
  topX = (W - PADDLE_W) / 2;
  botX = (W - PADDLE_W) / 2;
  topScore = 0;
  botScore = 0;
  paused = false;
  over = false;
  updateStatus();
  resetBall();
  loop();
}

resetBtn.addEventListener('click', initGame);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'pong', initialTab: 'global', singleGame: true });
});

initGame();
