const S = window.CajonShared;
const gridEl = document.getElementById('moleGrid');
const statusEl = document.getElementById('status');
const timeValEl = document.getElementById('timeVal');
const scoreValEl = document.getElementById('scoreVal');
const hudTimeEl = document.getElementById('hudTime');
const startBtn = document.getElementById('startBtn');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const rawMode = S.getQueryParam('mode');
const mode = ['easy', 'normal', 'hard'].includes(rawMode) ? rawMode : 'normal';
const MODE_CFG = {
  easy:   { label: 'Fácil',   spawn: 950, stay: 1350, bombProb: 0.10, tier: 'easy' },
  normal: { label: 'Normal',  spawn: 700, stay: 980,  bombProb: 0.18, tier: 'normal' },
  hard:   { label: 'Difícil', spawn: 480, stay: 700,  bombProb: 0.25, tier: 'hard' }
}[mode];

const GAME_SECONDS = 30;
modeBadge.textContent = MODE_CFG.label;
modeBadge.dataset.tier = MODE_CFG.tier;
S.attachModeSwitcher(modeBadge, 'whacamole', mode);

let holes = [];
let score = 0;
let hits = 0;
let bombsHit = 0;
let timeLeft = GAME_SECONDS;
let active = false;
let pausedBySystem = false;
let spawnTimer = null;
let countdownTimer = null;

function buildHoles() {
  gridEl.innerHTML = '';
  holes = [];
  for (let i = 0; i < 9; i++) {
    const hole = document.createElement('button');
    hole.type = 'button';
    hole.className = 'hole';
    hole.setAttribute('aria-label', `Hoyo ${i + 1}`);
    hole.innerHTML = `
      <div class="mole">
        <div class="mole-eyes"><span></span><span></span></div>
        <div class="mole-face-mid">
          <span class="mole-cheek"></span>
          <span class="mole-nose"></span>
          <span class="mole-cheek"></span>
        </div>
        <div class="mole-mouth"></div>
      </div>
      <div class="bomb"><i class="fa-solid fa-bomb"></i></div>
    `;
    hole.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      whack(i);
    });
    hole.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        whack(i);
      }
    });
    gridEl.appendChild(hole);
    holes.push({ el: hole, state: 'down', gold: false, hideTimer: null });
  }
}

function updateHud() {
  timeValEl.textContent = `${Math.max(0, timeLeft)}s`;
  scoreValEl.textContent = String(score);
  hudTimeEl.classList.toggle('is-danger', active && timeLeft <= 5);
  statusEl.textContent = `Tiempo: ${Math.max(0, timeLeft)}s · Puntos: ${score}`;
}

function shakeTimer(penalty) {
  timeLeft = Math.max(0, timeLeft - penalty);
  updateHud();
  hudTimeEl.classList.remove('is-shaking');
  void hudTimeEl.offsetWidth;
  hudTimeEl.classList.add('is-shaking');
  if (timeLeft <= 0) {
    endGame();
  }
}

function hideHole(idx) {
  const h = holes[idx];
  if (!h) return;
  clearTimeout(h.hideTimer);
  h.state = 'down';
  h.gold = false;
  h.el.classList.remove('is-up', 'is-gold', 'is-whacked', 'is-bomb', 'is-boom');
}

function popRandom() {
  if (!active) return;
  const downIndices = holes.map((h, i) => (h.state === 'down' ? i : -1)).filter((i) => i !== -1);
  if (downIndices.length === 0) return;

  const idx = downIndices[Math.floor(Math.random() * downIndices.length)];
  const h = holes[idx];

  if (Math.random() < MODE_CFG.bombProb) {
    h.state = 'bomb';
    h.el.classList.add('is-bomb');
  } else {
    h.state = 'mole';
    h.gold = Math.random() < 0.16;
    h.el.classList.toggle('is-gold', h.gold);
    h.el.classList.add('is-up');
  }

  h.hideTimer = setTimeout(() => {
    hideHole(idx);
  }, MODE_CFG.stay);
}

function showPop(holeEl, text, variant) {
  const pop = document.createElement('span');
  pop.className = `whack-pop whack-pop--${variant}`;
  pop.textContent = text;
  pop.setAttribute('aria-hidden', 'true');
  holeEl.appendChild(pop);
  setTimeout(() => pop.remove(), 540);
}

function whack(idx) {
  if (!active || pausedBySystem) return;
  const h = holes[idx];

  if (h.state === 'down') {
    // Tocar hoyo vacío quita 1s y tiembla solo el contador de tiempo
    S.sfx.play('miss');
    showPop(h.el, '-1s', 'minus');
    shakeTimer(1);
    return;
  }

  if (h.state === 'bomb') {
    bombsHit++;
    h.state = 'down';
    clearTimeout(h.hideTimer);
    h.el.classList.remove('is-bomb');
    h.el.classList.add('is-boom');
    S.sfx.play('bomb');
    showPop(h.el, '-3s', 'minus');
    h.hideTimer = setTimeout(() => hideHole(idx), 200);
    shakeTimer(3);
    return;
  }

  const isGold = h.gold;
  const pts = isGold ? 30 : 10;
  score += pts;
  hits++;
  h.state = 'down';
  h.el.classList.add('is-whacked');
  S.sfx.play(isGold ? 'gold' : 'whack');
  showPop(h.el, `+${pts}`, isGold ? 'gold' : 'plus');
  updateHud();

  clearTimeout(h.hideTimer);
  h.hideTimer = setTimeout(() => hideHole(idx), 110);
}

async function endGame() {
  if (!active) return;
  active = false;
  clearInterval(spawnTimer);
  clearInterval(countdownTimer);
  holes.forEach((_, i) => hideHole(i));
  startBtn.textContent = 'Reiniciar';
  updateHud();

  const saved = await S.recordScore('whacamole', score, { mode });
  setTimeout(() => {
    S.showEndModal({
      game: 'whacamole',
      outcome: score > 0 ? 'win' : 'lose',
      title: '¡Tiempo terminado!',
      subtitle: `Topos: ${hits}${bombsHit > 0 ? ` · Bombas: ${bombsHit}` : ''}`,
      score,
      isNewRecord: saved.isNewRecord,
      onReplay: startGame
    });
  }, 260);
}

function startTimers() {
  clearInterval(spawnTimer);
  clearInterval(countdownTimer);
  spawnTimer = setInterval(popRandom, MODE_CFG.spawn);
  countdownTimer = setInterval(() => {
    timeLeft--;
    updateHud();
    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function pauseGame() {
  if (!active) return;
  pausedBySystem = true;
  clearInterval(spawnTimer);
  clearInterval(countdownTimer);
}

function resumeGame() {
  if (!pausedBySystem) return;
  pausedBySystem = false;
  const bd = document.getElementById('cj-shared-modal-backdrop');
  if (active && (!bd || bd.hidden) && !document.hidden) {
    startTimers();
  }
}

function startGame() {
  clearInterval(spawnTimer);
  clearInterval(countdownTimer);
  holes.forEach((_, i) => hideHole(i));

  score = 0;
  hits = 0;
  bombsHit = 0;
  timeLeft = GAME_SECONDS;
  active = true;
  pausedBySystem = false;
  startBtn.textContent = 'Reiniciar';
  hudTimeEl.classList.remove('is-shaking', 'is-danger');
  updateHud();

  popRandom();
  startTimers();
}

window.addEventListener('cj:modal-open', pauseGame);
window.addEventListener('cj:modal-close', resumeGame);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseGame();
  else resumeGame();
});

startBtn.addEventListener('click', startGame);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'whacamole', initialTab: 'global', singleGame: true });
});

buildHoles();
updateHud();
