const pads = [
  document.getElementById('tl'),
  document.getElementById('tr'),
  document.getElementById('bl'),
  document.getElementById('br')
];
const statusEl = document.getElementById('status');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('start');

let sequence = [];
let userStep = 0;
let accepting = false;

function lightUp(i, duration = 400) {
  return new Promise(resolve => {
    pads[i].classList.add('lit');
    setTimeout(() => {
      pads[i].classList.remove('lit');
      setTimeout(resolve, 150);
    }, duration);
  });
}

async function playSequence() {
  accepting = false;
  statusEl.textContent = 'Observa la secuencia...';
  await new Promise(r => setTimeout(r, 500));
  for (const step of sequence) {
    await lightUp(step);
  }
  userStep = 0;
  accepting = true;
  statusEl.textContent = 'Tu turno...';
}

function nextRound() {
  sequence.push(Math.floor(Math.random() * 4));
  scoreEl.textContent = `Ronda: ${sequence.length}`;
  playSequence();
}

function handlePad(i) {
  if (!accepting) return;
  lightUp(i, 200);
  if (sequence[userStep] !== i) {
    accepting = false;
    statusEl.textContent = `Fallaste :/`;
    sequence = [];
    scoreEl.textContent = 'Ronda: 0';
    return;
  }
  userStep++;
  if (userStep === sequence.length) {
    accepting = false;
    statusEl.textContent = 'Bien hecho.';
    setTimeout(nextRound, 900);
  }
}

pads.forEach((pad, i) => pad.addEventListener('click', () => handlePad(i)));
startBtn.addEventListener('click', () => {
  sequence = [];
  nextRound();
});