const S = window.CajonShared;
const pads = [
  document.getElementById('tl'),
  document.getElementById('tr'),
  document.getElementById('bl'),
  document.getElementById('br')
];
const statusEl = document.getElementById('status');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('start');
const stageEl = document.getElementById('stage');
const modeBadge = document.getElementById('modeBadge');
const gameScoreBtn = document.getElementById('gameScoreBtn');

const rawMode = S.getQueryParam('mode');
const isNormalMode = rawMode === 'normal' || rawMode === 'fast';
const mode = isNormalMode ? 'normal' : 'easy';
const LIGHT_MS = isNormalMode ? 220 : 400;
const GAP_MS = isNormalMode ? 90 : 150;
const MULTIPLIER = isNormalMode ? 1.5 : 1;

modeBadge.textContent = isNormalMode ? 'Normal x1.5' : 'Fácil';
modeBadge.dataset.tier = isNormalMode ? 'normal' : 'easy';
S.attachModeSwitcher(modeBadge, 'simonsays', mode);

let sequence = [];
let userStep = 0;
let accepting = false;
let runId = 0;

function lightUp(i, duration = LIGHT_MS, gap = GAP_MS) {
  return new Promise((resolve) => {
    pads[i].classList.add('lit');
    S.sfx.play('simon' + i);
    setTimeout(() => {
      pads[i].classList.remove('lit');
      setTimeout(resolve, gap);
    }, duration);
  });
}

async function playSequence() {
  const myRun = runId;
  accepting = false;
  statusEl.textContent = 'Observa la secuencia...';
  await new Promise((r) => setTimeout(r, isNormalMode ? 320 : 500));
  if (myRun !== runId) return;

  for (const step of sequence) {
    if (myRun !== runId) return;
    await lightUp(step, LIGHT_MS, GAP_MS);
  }
  if (myRun !== runId) return;

  userStep = 0;
  accepting = true;
  statusEl.textContent = '¡Tu turno!';
}

function nextRound() {
  sequence.push(Math.floor(Math.random() * 4));
  scoreEl.textContent = `Ronda: ${sequence.length}`;
  playSequence();
}

function startNewGame() {
  runId++;
  sequence = [];
  userStep = 0;
  accepting = false;
  startBtn.textContent = 'Reiniciar';
  pads.forEach((p) => p.classList.remove('lit'));
  stageEl.classList.remove('is-shaking');
  nextRound();
}

async function handlePad(i) {
  if (!accepting) return;
  lightUp(i, Math.min(200, LIGHT_MS), 60);

  if (sequence[userStep] !== i) {
    accepting = false;
    const completedRounds = Math.max(0, sequence.length - 1);
    const points = Math.round(completedRounds * 100 * MULTIPLIER);

    stageEl.classList.remove('is-shaking');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-shaking');
    statusEl.textContent = '¡Fallaste!';

    const saved = await S.recordScore('simonsays', points, { mode });
    setTimeout(() => {
      S.showEndModal({
        game: 'simonsays',
        outcome: completedRounds > 0 ? 'win' : 'lose',
        title: completedRounds > 0 ? `¡Llegaste a la ronda ${sequence.length}!` : '¡Fallaste!',
        subtitle: `Superaste ${completedRounds} ronda${completedRounds === 1 ? '' : 's'}.`,
        score: points,
        isNewRecord: saved.isNewRecord,
        onReplay: startNewGame
      });
    }, 420);
    return;
  }

  userStep++;
  if (userStep === sequence.length) {
    accepting = false;
    statusEl.textContent = '¡Bien hecho!';
    const myRun = runId;
    setTimeout(() => {
      if (myRun === runId) nextRound();
    }, isNormalMode ? 600 : 850);
  }
}

pads.forEach((pad, i) => pad.addEventListener('click', () => handlePad(i)));
startBtn.addEventListener('click', startNewGame);
gameScoreBtn.addEventListener('click', () => {
  S.showScoreboardModal({ initialGame: 'simonsays', initialTab: 'global', singleGame: true });
});
