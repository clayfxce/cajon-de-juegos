const S = window.CajonShared;
const gridEl = document.getElementById('moleGrid');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const stageEl = document.getElementById('stage');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const mode = S.getQueryParam('mode') === 'frenzy' ? 'frenzy' : 'normal';
const GAME_SECONDS = 30;
const SPAWN_MS = mode === 'frenzy' ? 460 : 720;
const STAY_MS = mode === 'frenzy' ? 680 : 980;

modeBadge.textContent = mode === 'frenzy' ? 'Frenético 30s' : 'Normal 30s';

let holes = [];
let score = 0;
let hits = 0;
let timeLeft = GAME_SECONDS;
let active = false;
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
        <div class="mole-nose"></div>
      </div>
    `;
    hole.addEventListener('pointerdown', () => whack(i));
    gridEl.appendChild(hole);
    holes.push({ el: hole, up: false, gold: false, hideTimer: null });
  }
}

function updateStatus() {
  statusEl.textContent = `Tiempo: ${timeLeft}s · Puntos: ${score}`;
}

function hideHole(idx) {
  const h = holes[idx];
  if (!h) return;
  clearTimeout(h.hideTimer);
  h.up = false;
  h.gold = false;
  h.el.classList.remove('is-up', 'is-gold', 'is-whacked');
}

function popRandomMole() {
  if (!active) return;
  const downIndices = holes.map((h, i) => (!h.up ? i : -1)).filter((i) => i !== -1);
  if (downIndices.length === 0) return;

  const idx = downIndices[Math.floor(Math.random() * downIndices.length)];
  const h = holes[idx];
  h.up = true;
  h.gold = Math.random() < 0.16;
  h.el.classList.remove('is-whacked');
  h.el.classList.toggle('is-gold', h.gold);
  h.el.classList.add('is-up');

  h.hideTimer = setTimeout(() => {
    hideHole(idx);
  }, STAY_MS);
}

function whack(idx) {
  if (!active) return;
  const h = holes[idx];
  if (!h.up) {
    stageEl.classList.remove('is-shaking');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-shaking');
    return;
  }

  const pts = h.gold ? 30 : 10;
  score += pts;
  hits++;
  h.up = false;
  h.el.classList.add('is-whacked');
  updateStatus();

  clearTimeout(h.hideTimer);
  setTimeout(() => hideHole(idx), 110);
}

async function endGame() {
  active = false;
  clearInterval(spawnTimer);
  clearInterval(countdownTimer);
  holes.forEach((_, i) => hideHole(i));
  startBtn.textContent = 'Reiniciar';

  const saved = await S.recordScore('whacamole', score, { mode });
  setTimeout(() => {
    S.showEndModal({
      game: 'whacamole',
      outcome: score > 0 ? 'win' : 'lose',
      title: '¡Tiempo terminado!',
      subtitle: `Topos golpeados: ${hits}`,
      score,
      isNewRecord: saved.isNewRecord,
      onReplay: startGame
    });
  }, 260);
}

function startGame() {
  clearInterval(spawnTimer);
  clearInterval(countdownTimer);
  holes.forEach((_, i) => hideHole(i));

  score = 0;
  hits = 0;
  timeLeft = GAME_SECONDS;
  active = true;
  startBtn.textContent = 'Reiniciar';
  updateStatus();

  popRandomMole();
  spawnTimer = setInterval(popRandomMole, SPAWN_MS);
  countdownTimer = setInterval(() => {
    timeLeft--;
    updateStatus();
    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

startBtn.addEventListener('click', startGame);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'whacamole', initialTab: 'global', singleGame: true });
});

buildHoles();
