(function (global) {
  'use strict';

  const APP_VERSION = 'v2.9.1';
  const PROFILE_KEY = 'cajon_profile_v1';
  const SCORES_KEY = 'cajon_scores_v1';
  const LOCAL_ANALYTICS_KEY = 'cajon_local_analytics_v1';
  const DEV_PIN_SESSION_KEY = 'cajon_dev_pin_v1';
  const THEME_KEY = 'cajon_theme_v1';
  const MUTE_KEY = 'cajon_muted_v1';

  /* ========================================================================
     Audio retro sintetizado con Web Audio API (cero archivos externos)
     ======================================================================== */
  let audioCtx = null;

  function isMuted() {
    try {
      return localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function setMuted(val) {
    try {
      localStorage.setItem(MUTE_KEY, val ? '1' : '0');
    } catch {
      /* ignore */
    }
    syncMuteButtons();
    return val;
  }

  function toggleMute() {
    const next = !isMuted();
    setMuted(next);
    if (!next) playTone(580, 0.06, 'triangle', 0.08);
    return next;
  }

  function syncMuteButtons() {
    const muted = isMuted();
    document.querySelectorAll('[data-cj-mute]').forEach((btn) => {
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('aria-label', muted ? 'Activar sonido' : 'Silenciar sonido');
      btn.title = muted ? 'Activar sonido' : 'Silenciar sonido';
      const icon = btn.querySelector('i');
      if (icon) {
        icon.className = muted ? 'fa-solid fa-volume-xmark' : 'fa-solid fa-volume-high';
      }
    });
  }

  function getAudioCtx() {
    if (isMuted()) return null;
    const Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) {
      try {
        audioCtx = new Ctx();
      } catch {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.09, type = 'sine', gainPeak = 0.1, delay = 0) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      /* ignore audio autoplay blocks */
    }
  }

  const sfx = {
    isMuted,
    toggleMute,
    play(name) {
      if (isMuted()) return;
      switch (name) {
        case 'click':
          playTone(520, 0.045, 'triangle', 0.06);
          break;
        case 'pop':
          playTone(440, 0.065, 'sine', 0.09);
          playTone(660, 0.065, 'sine', 0.07, 0.03);
          break;
        case 'match':
          playTone(523.25, 0.09, 'triangle', 0.1);
          playTone(659.25, 0.11, 'triangle', 0.1, 0.07);
          break;
        case 'apple':
          playTone(587.33, 0.07, 'triangle', 0.1);
          playTone(880, 0.1, 'triangle', 0.09, 0.05);
          break;
        case 'bounce':
          playTone(380, 0.055, 'square', 0.05);
          break;
        case 'score':
          playTone(493.88, 0.09, 'triangle', 0.09);
          playTone(739.99, 0.14, 'triangle', 0.09, 0.08);
          break;
        case 'whack':
          playTone(320, 0.07, 'triangle', 0.11);
          playTone(540, 0.07, 'sine', 0.08, 0.03);
          break;
        case 'gold':
          playTone(659.25, 0.08, 'triangle', 0.1);
          playTone(880, 0.09, 'triangle', 0.1, 0.06);
          playTone(1046.5, 0.14, 'triangle', 0.1, 0.12);
          break;
        case 'bomb':
          playTone(140, 0.18, 'sawtooth', 0.11);
          playTone(90, 0.22, 'sawtooth', 0.09, 0.08);
          break;
        case 'miss':
          playTone(200, 0.1, 'sawtooth', 0.06);
          break;
        case 'win':
          playTone(523.25, 0.1, 'triangle', 0.1);
          playTone(659.25, 0.1, 'triangle', 0.1, 0.09);
          playTone(783.99, 0.12, 'triangle', 0.1, 0.18);
          playTone(1046.5, 0.22, 'triangle', 0.11, 0.28);
          break;
        case 'lose':
          playTone(330, 0.12, 'triangle', 0.09);
          playTone(261.63, 0.14, 'triangle', 0.09, 0.11);
          playTone(196, 0.22, 'triangle', 0.08, 0.23);
          break;
        case 'simon0':
          playTone(329.63, 0.22, 'sine', 0.12);
          break;
        case 'simon1':
          playTone(261.63, 0.22, 'sine', 0.12);
          break;
        case 'simon2':
          playTone(220.0, 0.22, 'sine', 0.12);
          break;
        case 'simon3':
          playTone(164.81, 0.22, 'sine', 0.12);
          break;
        default:
          break;
      }
    }
  };

  let snowCanvas = null;
  let snowCtx = null;
  let snowRaf = null;
  let snowFlakes = [];

  function stopSnow() {
    if (snowRaf) {
      cancelAnimationFrame(snowRaf);
      snowRaf = null;
    }
    if (snowCanvas && snowCtx) {
      snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
      snowCanvas.style.display = 'none';
    }
  }

  function startSnow() {
    if (!document.body) return;
    if (!snowCanvas) {
      snowCanvas = document.createElement('canvas');
      snowCanvas.id = 'xmasSnowCanvas';
      snowCanvas.setAttribute('aria-hidden', 'true');
      snowCanvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;';
      document.body.prepend(snowCanvas);
      snowCtx = snowCanvas.getContext('2d');
      window.addEventListener('resize', () => {
        if (snowCanvas && snowCanvas.style.display !== 'none') {
          snowCanvas.width = window.innerWidth;
          snowCanvas.height = window.innerHeight;
        }
      });
    }

    snowCanvas.width = window.innerWidth;
    snowCanvas.height = window.innerHeight;
    snowCanvas.style.display = 'block';

    // Más nieve en el fondo: densidad según el área de la pantalla y 3 capas de profundidad
    if (snowFlakes.length === 0) {
      const area = snowCanvas.width * snowCanvas.height;
      const count = Math.round(Math.min(220, Math.max(90, area / 7000)));
      const LAYERS = [
        { r: [0.8, 1.3], alpha: [0.25, 0.5], vy: [0.25, 0.45] },  // lejos: pequeños y lentos
        { r: [1.4, 2.1], alpha: [0.45, 0.75], vy: [0.45, 0.75] }, // medio
        { r: [2.2, 3.0], alpha: [0.7, 0.95], vy: [0.75, 1.1] }    // cerca: grandes y rápidos
      ];
      const rand = (min, max) => min + Math.random() * (max - min);
      for (let i = 0; i < count; i++) {
        const layer = LAYERS[i % 5 === 0 ? 2 : i % 2 === 0 ? 1 : 0];
        snowFlakes.push({
          x: Math.random() * snowCanvas.width,
          y: Math.random() * snowCanvas.height,
          r: rand(layer.r[0], layer.r[1]),
          alpha: rand(layer.alpha[0], layer.alpha[1]),
          vy: rand(layer.vy[0], layer.vy[1]),
          phase: Math.random() * Math.PI * 2,
          swayAmp: 0.2 + Math.random() * 0.45,
          swayFreq: 0.01 + Math.random() * 0.016
        });
      }
    }

    if (snowRaf) cancelAnimationFrame(snowRaf);
    const tick = () => {
      if (document.documentElement.getAttribute('data-theme') !== 'christmas') {
        stopSnow();
        return;
      }
      const w = snowCanvas.width;
      const h = snowCanvas.height;
      snowCtx.clearRect(0, 0, w, h);

      for (const f of snowFlakes) {
        f.phase += f.swayFreq;
        f.y += f.vy;
        f.x += Math.sin(f.phase) * f.swayAmp;

        if (f.y > h + 6) {
          f.y = -6;
          f.x = Math.random() * w;
        }
        if (f.x > w + 6) f.x = -6;
        else if (f.x < -6) f.x = w + 6;

        snowCtx.globalAlpha = f.alpha;
        snowCtx.fillStyle = '#ffffff';
        snowCtx.beginPath();
        snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        snowCtx.fill();
      }
      snowCtx.globalAlpha = 1;
      snowRaf = requestAnimationFrame(tick);
    };
    snowRaf = requestAnimationFrame(tick);
  }

  function getTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'christmas' ? 'christmas' : 'original';
    } catch {
      return 'original';
    }
  }

  function applyTheme(theme) {
    const next = theme === 'christmas' ? 'christmas' : 'original';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore */
    }
    if (document.body) {
      if (next === 'christmas') startSnow();
      else stopSnow();
    }
    return next;
  }

  function toggleTheme() {
    const next = getTheme() === 'christmas' ? 'original' : 'christmas';
    document.body.classList.add('is-theme-switching');
    setTimeout(() => {
      applyTheme(next);
      requestAnimationFrame(() => {
        document.body.classList.remove('is-theme-switching');
      });
    }, 170);
    return next;
  }

  // Aplica el tema morado por defecto inmediatamente al cargar
  applyTheme(getTheme());

  const GAMES = {
    tictactoe: { id: 'tictactoe', name: 'Tic Tac Toe', shortName: 'Tic Tac', icon: 'fa-hashtag', color: '#2563eb' },
    simonsays: { id: 'simonsays', name: 'Simón dice', shortName: 'Simón', icon: 'fa-circle-dot', color: '#ef4444' },
    memorama: { id: 'memorama', name: 'Memorama', shortName: 'Memo', icon: 'fa-clone', color: '#db2777' },
    puzzle: { id: 'puzzle', name: 'Puzzle', shortName: 'Puzzle', icon: 'fa-puzzle-piece', color: '#d97706' },
    wordle: { id: 'wordle', name: 'Wordle', shortName: 'Wordle', icon: 'fa-font', color: '#0891b2' },
    snake: { id: 'snake', name: 'Snake', shortName: 'Snake', icon: 'fa-worm', color: '#15803d' },
    whacamole: { id: 'whacamole', name: 'Whac-A-Mole', shortName: 'Topos', icon: 'fa-hammer', color: '#ea580c' },
    pong: { id: 'pong', name: 'Air Pong', shortName: 'Pong', icon: 'fa-table-tennis-paddle-ball', color: '#0284c7' }
  };

  const AVATAR_ICONS = [
    'fa-ghost', 'fa-robot', 'fa-dragon', 'fa-cat',
    'fa-dog', 'fa-skull', 'fa-gamepad', 'fa-rocket',
    'fa-bolt', 'fa-crown', 'fa-fire', 'fa-user-astronaut',
    'fa-hat-wizard', 'fa-spider', 'fa-fish', 'fa-bug'
  ];

  const AVATAR_ICON_LABELS = {
    'fa-ghost': 'Fantasma',
    'fa-robot': 'Robot',
    'fa-dragon': 'Dragón',
    'fa-cat': 'Gato',
    'fa-dog': 'Perro',
    'fa-skull': 'Calavera',
    'fa-gamepad': 'Control',
    'fa-rocket': 'Cohete',
    'fa-bolt': 'Rayo',
    'fa-crown': 'Corona',
    'fa-fire': 'Fuego',
    'fa-user-astronaut': 'Astronauta',
    'fa-hat-wizard': 'Mago',
    'fa-spider': 'Araña',
    'fa-fish': 'Pez',
    'fa-bug': 'Bicho'
  };

  const AVATAR_COLORS = [
    '#3b82f6', '#ef4444', '#22c55e', '#f59e0b',
    '#06b6d4', '#ec4899', '#8b5cf6', '#14b8a6'
  ];

  const AVATAR_COLOR_LABELS = {
    '#3b82f6': 'Azul',
    '#ef4444': 'Rojo',
    '#22c55e': 'Verde',
    '#f59e0b': 'Ámbar',
    '#06b6d4': 'Cian',
    '#ec4899': 'Rosa',
    '#8b5cf6': 'Violeta',
    '#14b8a6': 'Turquesa'
  };

  const GAME_MODES = {
    tictactoe: [
      { id: 'bot', label: 'vs Bot (IA)', icon: 'fa-robot', tier: 'bot' },
      { id: 'friend', label: 'vs Amigo', icon: 'fa-user-group', tier: 'friend' }
    ],
    simonsays: [
      { id: 'easy', label: 'Fácil', icon: 'fa-seedling', tier: 'easy' },
      { id: 'normal', label: 'Normal (x1.5)', icon: 'fa-gauge', tier: 'normal' }
    ],
    memorama: [
      { id: 'easy', label: 'Fácil (4x4)', icon: 'fa-seedling', tier: 'easy' },
      { id: 'normal', label: 'Normal (4x5)', icon: 'fa-gauge', tier: 'normal' }
    ],
    puzzle: [
      { id: '3x3', label: 'Fácil (3x3)', icon: 'fa-seedling', tier: 'easy' },
      { id: '4x4', label: 'Normal (4x4)', icon: 'fa-gauge', tier: 'normal' }
    ],
    snake: [
      { id: 'easy', label: 'Fácil', icon: 'fa-seedling', tier: 'easy' },
      { id: 'normal', label: 'Normal', icon: 'fa-gauge', tier: 'normal' },
      { id: 'hard', label: 'Difícil', icon: 'fa-fire', tier: 'hard' }
    ],
    whacamole: [
      { id: 'easy', label: 'Fácil', icon: 'fa-seedling', tier: 'easy' },
      { id: 'normal', label: 'Normal', icon: 'fa-gauge', tier: 'normal' },
      { id: 'hard', label: 'Difícil', icon: 'fa-fire', tier: 'hard' }
    ],
    pong: [
      { id: 'bot-easy', label: 'IA Fácil', icon: 'fa-robot', tier: 'easy' },
      { id: 'bot-normal', label: 'IA Normal', icon: 'fa-robot', tier: 'normal' },
      { id: 'bot-hard', label: 'IA Difícil', icon: 'fa-robot', tier: 'hard' },
      { id: 'friend', label: 'vs Amigo', icon: 'fa-user-group', tier: 'friend' }
    ]
  };

  function createUserId() {
    return 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function getDefaultProfile() {
    return {
      userId: createUserId(),
      username: 'Invitado',
      avatar: 'fa-gamepad',
      color: '#3b82f6',
      firstVisitDone: false
    };
  }

  function getProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) {
        const def = getDefaultProfile();
        localStorage.setItem(PROFILE_KEY, JSON.stringify(def));
        return def;
      }
      const parsed = JSON.parse(raw);
      return {
        ...getDefaultProfile(),
        ...parsed,
        username: (parsed.username || 'Invitado').toString().trim().slice(0, 14) || 'Invitado'
      };
    } catch {
      return getDefaultProfile();
    }
  }

  function saveProfile(updates) {
    const current = getProfile();
    const next = {
      ...current,
      ...updates,
      username: (updates.username !== undefined ? updates.username : current.username)
        .toString()
        .trim()
        .slice(0, 14) || 'Invitado'
    };
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      /* ignore storage quota errors */
    }
    return next;
  }

  function getLocalScoresData() {
    const emptyBest = {
      tictactoe: 0, simonsays: 0, memorama: 0, puzzle: 0,
      wordle: 0, snake: 0, whacamole: 0, pong: 0
    };
    const emptyHistory = {
      tictactoe: [], simonsays: [], memorama: [], puzzle: [],
      wordle: [], snake: [], whacamole: [], pong: []
    };
    try {
      const raw = localStorage.getItem(SCORES_KEY);
      if (!raw) return { best: { ...emptyBest }, history: { ...emptyHistory } };
      const parsed = JSON.parse(raw);
      return {
        best: { ...emptyBest, ...(parsed.best || {}) },
        history: { ...emptyHistory, ...(parsed.history || {}) }
      };
    } catch {
      return { best: { ...emptyBest }, history: { ...emptyHistory } };
    }
  }

  function getLocalAnalyticsData() {
    const empty = { totalPlays: 0, months: {}, games: {}, players: {}, recent: [] };
    try {
      const raw = localStorage.getItem(LOCAL_ANALYTICS_KEY);
      if (!raw) return empty;
      const parsed = JSON.parse(raw);
      return {
        totalPlays: Number(parsed.totalPlays) || 0,
        months: parsed.months && typeof parsed.months === 'object' ? parsed.months : {},
        games: parsed.games && typeof parsed.games === 'object' ? parsed.games : {},
        players: parsed.players && typeof parsed.players === 'object' ? parsed.players : {},
        recent: Array.isArray(parsed.recent) ? parsed.recent : []
      };
    } catch {
      return empty;
    }
  }

  function recordLocalAnalytics({ profile, game, mode, score, ts }) {
    try {
      const a = getLocalAnalyticsData();
      const d = new Date(ts);
      const monthKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      a.totalPlays += 1;
      a.games[game] = (Number(a.games[game]) || 0) + 1;
      if (!a.months[monthKey]) a.months[monthKey] = { plays: 0, games: {}, users: {} };
      a.months[monthKey].plays = (Number(a.months[monthKey].plays) || 0) + 1;
      a.months[monthKey].games[game] = (Number(a.months[monthKey].games[game]) || 0) + 1;
      a.months[monthKey].users[profile.userId] = (Number(a.months[monthKey].users[profile.userId]) || 0) + 1;

      const prev = a.players[profile.userId] || { plays: 0, games: {} };
      prev.games = prev.games || {};
      prev.games[game] = (Number(prev.games[game]) || 0) + 1;
      a.players[profile.userId] = {
        userId: profile.userId,
        username: profile.username,
        avatar: profile.avatar,
        color: profile.color,
        plays: (Number(prev.plays) || 0) + 1,
        lastSeen: ts,
        lastGame: game,
        games: prev.games
      };

      a.recent.unshift({
        ts,
        userId: profile.userId,
        username: profile.username,
        avatar: profile.avatar,
        color: profile.color,
        game,
        mode: mode || 'normal',
        score
      });
      a.recent = a.recent.slice(0, 40);
      localStorage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(a));
    } catch {
      /* ignore */
    }
  }

  async function recordScore(game, score, meta = {}) {
    const cleanScore = Math.max(0, Math.round(Number(score) || 0));
    const data = getLocalScoresData();
    const prevBest = Number(data.best[game]) || 0;
    const isNewRecord = cleanScore > 0 && cleanScore > prevBest;
    const nextBest = Math.max(prevBest, cleanScore);
    const now = Date.now();
    const mode = meta.mode || 'normal';

    data.best[game] = nextBest;
    const list = Array.isArray(data.history[game]) ? data.history[game] : [];
    if (cleanScore > 0) {
      list.unshift({
        score: cleanScore,
        mode,
        date: now
      });
      data.history[game] = list.slice(0, 10);
    }

    try {
      localStorage.setItem(SCORES_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }

    const profile = getProfile();
    recordLocalAnalytics({ profile, game, mode, score: cleanScore, ts: now });

    try {
      await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: profile.userId,
          username: profile.username,
          avatar: profile.avatar,
          color: profile.color,
          game,
          mode,
          score: cleanScore
        })
      });
    } catch {
      /* fallback silencioso a localStorage */
    }

    return {
      score: cleanScore,
      previousBest: prevBest,
      best: nextBest,
      isNewRecord
    };
  }

  async function fetchGlobalScores(game) {
    try {
      const url = game ? `/api/scores?game=${encodeURIComponent(game)}` : '/api/scores';
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      if (json && json.ok && json.scores) {
        return { online: true, scores: json.scores };
      }
    } catch {
      /* fallback silencioso */
    }

    // Fallback local si no hay KV o red
    const profile = getProfile();
    const local = getLocalScoresData();
    const buildLocalEntry = (g) => {
      const s = Number(local.best[g]) || 0;
      return s > 0
        ? [{
            userId: profile.userId,
            username: profile.username,
            avatar: profile.avatar,
            color: profile.color,
            score: s
          }]
        : [];
    };

    if (game) {
      return { online: false, scores: buildLocalEntry(game) };
    }
    const map = {};
    Object.keys(GAMES).forEach((g) => {
      map[g] = buildLocalEntry(g);
    });
    return { online: false, scores: map };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let lastFocusedBeforeModal = null;
  let modalKeydownAttached = false;

  function ensureModalRoot() {
    let backdrop = document.getElementById('cj-shared-modal-backdrop');
    if (backdrop) return backdrop;

    backdrop = document.createElement('div');
    backdrop.id = 'cj-shared-modal-backdrop';
    backdrop.className = 'cj-modal-backdrop';
    backdrop.hidden = true;
    backdrop.innerHTML = `
      <div class="cj-modal" role="dialog" aria-modal="true" aria-labelledby="cj-modal-title" tabindex="-1">
        <div class="cj-modal-header">
          <h2 class="cj-modal-title" id="cj-modal-title"></h2>
          <button type="button" class="cj-modal-close" aria-label="Cerrar">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div class="cj-modal-body" id="cj-modal-body"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop && backdrop.dataset.lockClose !== 'true') {
        closeSharedModal();
      }
    });
    backdrop.querySelector('.cj-modal-close').addEventListener('click', () => {
      if (backdrop.dataset.lockClose !== 'true') {
        closeSharedModal();
      }
    });

    if (!modalKeydownAttached) {
      modalKeydownAttached = true;
      document.addEventListener('keydown', (e) => {
        const bd = document.getElementById('cj-shared-modal-backdrop');
        if (!bd || bd.hidden) return;
        if (e.key === 'Escape' && bd.dataset.lockClose !== 'true') {
          e.preventDefault();
          closeSharedModal();
          return;
        }
        if (e.key === 'Tab') {
          const modalEl = bd.querySelector('.cj-modal');
          const focusables = Array.from(
            modalEl.querySelectorAll(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null);
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
    }
    return backdrop;
  }

  function closeSharedModal() {
    const backdrop = document.getElementById('cj-shared-modal-backdrop');
    const wasOpen = backdrop && !backdrop.hidden;
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.hidden = true;
    }
    if (wasOpen) {
      global.dispatchEvent(new CustomEvent('cj:modal-close'));
    }
    if (lastFocusedBeforeModal && lastFocusedBeforeModal.isConnected && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }

  function openSharedModal({ titleHtml, bodyHtml, accentColor, lockClose = false }) {
    const backdrop = ensureModalRoot();
    const wasHidden = backdrop.hidden;
    if (wasHidden && document.activeElement instanceof HTMLElement) {
      lastFocusedBeforeModal = document.activeElement;
    }
    const modal = backdrop.querySelector('.cj-modal');
    const titleEl = backdrop.querySelector('#cj-modal-title');
    const bodyEl = backdrop.querySelector('#cj-modal-body');
    const closeBtn = backdrop.querySelector('.cj-modal-close');
    const existingTabs = modal.querySelector('.cj-folder-tabs');
    if (existingTabs) existingTabs.remove();
    modal.classList.remove('has-folder-tabs', 'is-scoreboard');

    backdrop.dataset.lockClose = lockClose ? 'true' : 'false';
    closeBtn.style.display = lockClose ? 'none' : 'inline-flex';
    modal.style.setProperty('--modal-accent', accentColor || '#5b21b6');
    titleEl.innerHTML = titleHtml;
    bodyEl.innerHTML = bodyHtml;
    backdrop.hidden = false;
    backdrop.classList.add('is-open');

    if (wasHidden) {
      global.dispatchEvent(new CustomEvent('cj:modal-open'));
    }

    // Reinicia la animación bounce
    modal.style.animation = 'none';
    void modal.offsetWidth;
    modal.style.animation = '';

    requestAnimationFrame(() => {
      const firstInputOrBtn = bodyEl.querySelector('input:not([readonly]), button:not([disabled])');
      if (firstInputOrBtn) {
        firstInputOrBtn.focus({ preventScroll: true });
      } else if (!lockClose) {
        closeBtn.focus({ preventScroll: true });
      } else {
        modal.focus({ preventScroll: true });
      }
    });
    return bodyEl;
  }

  function attachModeSwitcher(badgeEl, gameId, currentMode) {
    const modes = GAME_MODES[gameId];
    const gameMeta = GAMES[gameId];
    if (!badgeEl || !modes || modes.length < 2 || !gameMeta) return;

    badgeEl.classList.add('is-clickable');
    badgeEl.setAttribute('role', 'button');
    badgeEl.setAttribute('tabindex', '0');
    badgeEl.setAttribute('aria-label', 'Cambiar dificultad o modo');
    badgeEl.title = 'Toca para cambiar modo';

    if (!badgeEl.querySelector('.mode-pill-caret')) {
      const caret = document.createElement('i');
      caret.className = 'fa-solid fa-chevron-down mode-pill-caret';
      caret.setAttribute('aria-hidden', 'true');
      badgeEl.appendChild(caret);
    }

    const openPicker = () => {
      const body = openSharedModal({
        titleHtml: `<i class="fa-solid ${gameMeta.icon}"></i> Cambiar modo`,
        accentColor: gameMeta.color,
        bodyHtml: `
          <div class="cj-mode-switch-grid">
            ${modes
              .map(
                (m) => `
                  <button type="button" class="cj-mode-switch-btn ${m.id === currentMode ? 'is-current' : ''}" data-mode="${m.id}">
                    <span><i class="fa-solid ${m.icon}" aria-hidden="true"></i> ${escapeHtml(m.label)}</span>
                    ${m.id === currentMode ? '<i class="fa-solid fa-check" aria-hidden="true"></i>' : '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>'}
                  </button>`
              )
              .join('')}
          </div>
        `
      });

      body.querySelectorAll('.cj-mode-switch-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextMode = btn.dataset.mode;
          if (nextMode === currentMode) {
            closeSharedModal();
            return;
          }
          const url = new URL(window.location.href);
          url.searchParams.set('mode', nextMode);
          navigateTo(url.toString());
        });
      });
    };

    badgeEl.addEventListener('click', openPicker);
    badgeEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPicker();
      }
    });
  }

  function showEndModal({ game, outcome, title, subtitle, score, isNewRecord, onReplay, homeUrl = '../../index.html' }) {
    if (outcome === 'win') sfx.play('win');
    else if (outcome === 'lose') sfx.play('lose');
    const gameMeta = GAMES[game] || { name: 'Juego', color: '#5b21b6' };
    const iconClass = outcome === 'win'
      ? 'fa-trophy is-win'
      : outcome === 'draw'
        ? 'fa-handshake is-draw'
        : 'fa-rotate-left is-lose';

    const body = openSharedModal({
      titleHtml: `<i class="fa-solid ${gameMeta.icon}"></i> ${escapeHtml(gameMeta.name)}`,
      accentColor: gameMeta.color,
      lockClose: true,
      bodyHtml: `
        <div class="cj-end-hero">
          <div class="cj-end-icon ${iconClass}">
            <i class="fa-solid ${iconClass.split(' ')[0]}"></i>
          </div>
          <h3 style="margin:0; font-family:var(--font-display); font-size:1.35rem; font-weight:900;">
            ${escapeHtml(title)}
          </h3>
          <p class="cj-end-subtitle">${escapeHtml(subtitle || '')}</p>
          <div class="cj-end-points">
            <i class="fa-solid fa-star"></i> +${Number(score) || 0} pts
          </div>
          ${isNewRecord ? '<div><span class="cj-record-pill"><i class="fa-solid fa-crown"></i> ¡Nuevo récord personal!</span></div>' : ''}
        </div>
        <div class="cj-modal-actions">
          <button type="button" class="cj-btn cj-btn--gold" id="cj-end-replay">
            <i class="fa-solid fa-rotate-right"></i> Volver a jugar
          </button>
          <button type="button" class="cj-btn cj-btn--secondary" id="cj-end-home">
            <i class="fa-solid fa-house"></i> Menú
          </button>
        </div>
      `
    });

    body.querySelector('#cj-end-replay').addEventListener('click', () => {
      closeSharedModal();
      if (typeof onReplay === 'function') onReplay();
    });
    body.querySelector('#cj-end-home').addEventListener('click', () => {
      navigateTo(homeUrl);
    });
  }

  async function showScoreboardModal({ initialGame = 'tictactoe', initialTab = 'global', singleGame = false } = {}) {
    let activeGame = GAMES[initialGame] ? initialGame : 'tictactoe';
    let activeTab = initialTab === 'personal' ? 'personal' : 'global';

    const gameMeta = GAMES[activeGame];
    const bodyEl = openSharedModal({
      titleHtml: singleGame
        ? `<i class="fa-solid ${gameMeta.icon}"></i> Ranking · ${escapeHtml(gameMeta.name)}`
        : '<i class="fa-solid fa-trophy"></i> Ranking',
      accentColor: gameMeta.color,
      bodyHtml: `
        <div class="cj-sb-panel" id="cj-sb-panel">
          ${!singleGame ? `<div class="cj-sb-game-heading" id="cj-sb-game-heading"></div>` : ''}
          <div class="cj-tabs" id="cj-sb-scope">
            <button type="button" class="cj-tab ${activeTab === 'global' ? 'is-active' : ''}" data-scope="global">
              <i class="fa-solid fa-globe"></i> Global
            </button>
            <button type="button" class="cj-tab ${activeTab === 'personal' ? 'is-active' : ''}" data-scope="personal">
              <i class="fa-solid fa-user"></i> Personal
            </button>
          </div>
          <div class="cj-score-list" id="cj-sb-list"></div>
        </div>
      `
    });

    const backdrop = document.getElementById('cj-shared-modal-backdrop');
    const modal = backdrop.querySelector('.cj-modal');
    modal.classList.add('is-scoreboard');

    if (!singleGame) {
      modal.classList.add('has-folder-tabs');
      const folderBar = document.createElement('div');
      folderBar.className = 'cj-folder-tabs';
      folderBar.innerHTML = Object.values(GAMES)
        .map(
          (g) => `
            <button type="button" class="cj-folder-tab ${g.id === activeGame ? 'is-active' : ''}" data-game="${g.id}" aria-label="${escapeHtml(g.name)}" title="${escapeHtml(g.name)}">
              <i class="fa-solid ${g.icon}" aria-hidden="true"></i>
            </button>`
        )
        .join('');
      modal.insertBefore(folderBar, bodyEl);

      folderBar.querySelectorAll('.cj-folder-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (activeGame === btn.dataset.game) return;
          activeGame = btn.dataset.game;
          folderBar.querySelectorAll('.cj-folder-tab').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.game === activeGame);
          });
          modal.style.setProperty('--modal-accent', GAMES[activeGame].color);
          renderList(true);
        });
      });
    }

    bodyEl.querySelectorAll('#cj-sb-scope .cj-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeTab === btn.dataset.scope) return;
        activeTab = btn.dataset.scope;
        bodyEl.querySelectorAll('#cj-sb-scope .cj-tab').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.scope === activeTab);
        });
        renderList(true);
      });
    });

    async function renderList(animate) {
      const panelEl = bodyEl.querySelector('#cj-sb-panel');
      const listEl = bodyEl.querySelector('#cj-sb-list');
      const headingEl = bodyEl.querySelector('#cj-sb-game-heading');
      const currentMeta = GAMES[activeGame];

      if (headingEl && currentMeta) {
        headingEl.innerHTML = `<i class="fa-solid ${currentMeta.icon}" style="color:${currentMeta.color}"></i> ${escapeHtml(currentMeta.name)}`;
      }

      if (animate) {
        panelEl.classList.remove('is-animating');
        void panelEl.offsetWidth;
        panelEl.classList.add('is-animating');
      }

      listEl.innerHTML = `<div class="cj-empty"><i class="fa-solid fa-spinner fa-spin"></i> Cargando puntajes...</div>`;
      const profile = getProfile();

      if (activeTab === 'personal') {
        const MODE_LABELS = {
          easy: 'Fácil',
          normal: 'Normal',
          hard: 'Difícil',
          fast: 'Normal',
          classic: 'Clásico',
          '3x3': 'Fácil 3x3',
          '4x4': 'Normal 4x4',
          bot: 'vs Bot',
          'bot-easy': 'vs IA Fácil',
          'bot-normal': 'vs IA Normal',
          'bot-hard': 'vs IA Difícil',
          friend: 'vs Amigo'
        };
        const local = getLocalScoresData();
        const best = Number(local.best[activeGame]) || 0;
        const history = (local.history[activeGame] || []).filter((item) => item && Number(item.score) > 0);
        if (best === 0 && history.length === 0) {
          listEl.innerHTML = `<div class="cj-empty">Aún no tienes puntajes en ${escapeHtml(GAMES[activeGame].name)}.</div>`;
          return;
        }
        listEl.innerHTML = `
          <div class="cj-score-row is-first is-me">
            <span class="cj-score-rank"><i class="fa-solid fa-crown"></i></span>
            <span class="cj-avatar-badge" style="background:${escapeHtml(profile.color)}">
              <i class="fa-solid ${escapeHtml(profile.avatar)}"></i>
            </span>
            <span class="cj-score-name">${escapeHtml(profile.username)}</span>
            <span class="cj-score-pts">${best} pts</span>
          </div>
          ${history.length > 0 ? '<div class="cj-history-label">Tus últimas partidas</div>' : ''}
          ${history
            .map((item, idx) => {
              const modeLabel = MODE_LABELS[item.mode] || item.mode || 'Normal';
              return `
              <div class="cj-score-row">
                <span class="cj-score-rank">#${idx + 1}</span>
                <span class="cj-score-name">${escapeHtml(modeLabel)}</span>
                <span class="cj-score-pts">${item.score} pts</span>
              </div>`;
            })
            .join('')}
        `;
      } else {
        const { scores } = await fetchGlobalScores(activeGame);
        if (!scores || scores.length === 0) {
          listEl.innerHTML = `<div class="cj-empty">Todavía no hay puntajes registrados en ${escapeHtml(GAMES[activeGame].name)}.</div>`;
          return;
        }
        listEl.innerHTML = scores
          .map((row, idx) => {
            const isMe = row.userId === profile.userId;
            const isFirst = idx === 0;
            const rankLabel = isFirst ? '<i class="fa-solid fa-crown"></i>' : `#${idx + 1}`;
            return `
              <div class="cj-score-row ${isFirst ? 'is-first' : ''} ${isMe ? 'is-me' : ''}">
                <span class="cj-score-rank">${rankLabel}</span>
                <span class="cj-avatar-badge" style="background:${escapeHtml(row.color || '#3b82f6')}">
                  <i class="fa-solid ${escapeHtml(row.avatar || 'fa-gamepad')}"></i>
                </span>
                <span class="cj-score-name">${escapeHtml(row.username || 'Invitado')}</span>
                <span class="cj-score-pts">${Number(row.score) || 0} pts</span>
              </div>`;
          })
          .join('');
      }
    }

    renderList(false);
  }

  function navigateTo(url) {
    document.body.classList.add('is-leaving');
    setTimeout(() => {
      window.location.href = url;
    }, 145);
  }

  function getQueryParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  async function verifyDevPin(pin) {
    try {
      const res = await fetch('/api/dev', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Dev-Pin': pin
        },
        body: JSON.stringify({ action: 'verify' })
      });
      if (res.status === 401) return { ok: false, online: true };
      if (res.ok) {
        const json = await res.json();
        return { ok: Boolean(json && json.ok), online: true };
      }
    } catch {
      /* fallback local si se corre sin Cloudflare Functions */
    }
    return { ok: pin === '0670', online: false };
  }

  function openDevPinModal({ onSuccess, lockClose = false, cancelUrl = null } = {}) {
    let digits = '';
    let checking = false;

    const body = openSharedModal({
      titleHtml: '<i class="fa-solid fa-terminal"></i> Dev Mode',
      accentColor: '#1e293b',
      lockClose,
      bodyHtml: `
        <p class="cj-pin-hint">Ingresa el PIN de 4 dígitos para continuar.</p>
        <div class="cj-pin-dots" id="cjPinDots" aria-live="polite" aria-label="PIN ingresado">
          <span class="cj-pin-dot"></span>
          <span class="cj-pin-dot"></span>
          <span class="cj-pin-dot"></span>
          <span class="cj-pin-dot"></span>
        </div>
        <p class="cj-pin-error" id="cjPinError" aria-live="assertive"></p>
        <div class="cj-pin-pad" id="cjPinPad">
          <button type="button" class="cj-pin-key" data-k="1">1</button>
          <button type="button" class="cj-pin-key" data-k="2">2</button>
          <button type="button" class="cj-pin-key" data-k="3">3</button>
          <button type="button" class="cj-pin-key" data-k="4">4</button>
          <button type="button" class="cj-pin-key" data-k="5">5</button>
          <button type="button" class="cj-pin-key" data-k="6">6</button>
          <button type="button" class="cj-pin-key" data-k="7">7</button>
          <button type="button" class="cj-pin-key" data-k="8">8</button>
          <button type="button" class="cj-pin-key" data-k="9">9</button>
          <button type="button" class="cj-pin-key cj-pin-key--alt" data-k="C" aria-label="Limpiar">C</button>
          <button type="button" class="cj-pin-key" data-k="0">0</button>
          <button type="button" class="cj-pin-key cj-pin-key--alt" data-k="BACK" aria-label="Borrar"><i class="fa-solid fa-delete-left" aria-hidden="true"></i></button>
        </div>
        ${cancelUrl ? `<button type="button" class="cj-btn cj-btn--secondary cj-pin-cancel" id="cjPinCancel"><i class="fa-solid fa-arrow-left"></i> Volver al menú</button>` : ''}
      `
    });

    const dotsWrap = body.querySelector('#cjPinDots');
    const dots = Array.from(dotsWrap.querySelectorAll('.cj-pin-dot'));
    const errEl = body.querySelector('#cjPinError');
    const cancelBtn = body.querySelector('#cjPinCancel');

    if (cancelBtn && cancelUrl) {
      cancelBtn.addEventListener('click', () => navigateTo(cancelUrl));
    }

    function renderDots() {
      dots.forEach((dot, idx) => {
        dot.classList.toggle('is-filled', idx < digits.length);
      });
    }

    async function submitPin() {
      if (checking || digits.length !== 4) return;
      checking = true;
      errEl.textContent = 'Verificando...';
      const res = await verifyDevPin(digits);
      if (res.ok) {
        try {
          sessionStorage.setItem(DEV_PIN_SESSION_KEY, digits);
        } catch {
          /* ignore */
        }
        sfx.play('match');
        cleanup();
        closeSharedModal();
        if (typeof onSuccess === 'function') onSuccess(digits);
      } else {
        sfx.play('miss');
        errEl.textContent = 'PIN incorrecto';
        dotsWrap.classList.remove('is-shaking');
        void dotsWrap.offsetWidth;
        dotsWrap.classList.add('is-shaking');
        setTimeout(() => {
          digits = '';
          renderDots();
          checking = false;
        }, 360);
      }
    }

    function pushKey(k) {
      if (checking) return;
      errEl.textContent = '';
      if (k === 'C') {
        digits = '';
        renderDots();
        sfx.play('click');
        return;
      }
      if (k === 'BACK') {
        if (digits.length > 0) {
          digits = digits.slice(0, -1);
          renderDots();
          sfx.play('click');
        }
        return;
      }
      if (/^[0-9]$/.test(k) && digits.length < 4) {
        digits += k;
        renderDots();
        sfx.play('click');
        if (digits.length === 4) {
          submitPin();
        }
      }
    }

    body.querySelectorAll('.cj-pin-key').forEach((btn) => {
      btn.addEventListener('click', () => pushKey(btn.dataset.k));
    });

    const onKeyDown = (e) => {
      const bd = document.getElementById('cj-shared-modal-backdrop');
      if (!bd || bd.hidden) {
        cleanup();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pushKey(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        pushKey('BACK');
      } else if (e.key === 'Enter' && digits.length === 4) {
        e.preventDefault();
        submitPin();
      }
    };

    function cleanup() {
      document.removeEventListener('keydown', onKeyDown);
      global.removeEventListener('cj:modal-close', cleanup);
    }

    document.addEventListener('keydown', onKeyDown);
    global.addEventListener('cj:modal-close', cleanup);
  }

  async function syncLocalScoresToServer() {
    const profile = getProfile();
    const local = getLocalScoresData();
    const entries = Object.entries(local.best || {}).filter(
      ([game, score]) => GAMES[game] && Number(score) > 0
    );
    if (entries.length === 0) return;

    await Promise.allSettled(
      entries.map(([game, score]) =>
        fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: profile.userId,
            username: profile.username,
            avatar: profile.avatar,
            color: profile.color,
            game,
            score: Math.round(Number(score)),
            syncOnly: true
          })
        }).catch(() => {})
      )
    );
  }

  // Intercepta botones de regreso en pantallas de juego, inyecta botón mute, inicia nieve si aplica y sincroniza puntajes
  document.addEventListener('DOMContentLoaded', () => {
    if (getTheme() === 'christmas') {
      startSnow();
    }

    // Inyecta botón de silencio en la topbar de cada juego
    const gameTopbarRight = document.querySelector('.game-topbar-right');
    if (gameTopbarRight && !document.getElementById('cjMuteBtn')) {
      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.id = 'cjMuteBtn';
      muteBtn.className = 'btn-icon';
      muteBtn.setAttribute('data-cj-mute', 'true');
      muteBtn.innerHTML = '<i class="fa-solid fa-volume-high" aria-hidden="true"></i>';
      muteBtn.addEventListener('click', toggleMute);
      gameTopbarRight.appendChild(muteBtn);
    }

    document.querySelectorAll('[data-cj-mute]').forEach((btn) => {
      if (btn.id !== 'cjMuteBtn') {
        btn.addEventListener('click', toggleMute);
      }
    });
    syncMuteButtons();

    document.querySelectorAll('a.back').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigateTo(link.getAttribute('href'));
      });
    });

    syncLocalScoresToServer();
  });

  global.CajonShared = {
    APP_VERSION,
    GAMES,
    GAME_MODES,
    AVATAR_ICONS,
    AVATAR_ICON_LABELS,
    AVATAR_COLORS,
    AVATAR_COLOR_LABELS,
    sfx,
    getTheme,
    applyTheme,
    toggleTheme,
    getProfile,
    saveProfile,
    getLocalScoresData,
    getLocalAnalyticsData,
    recordScore,
    fetchGlobalScores,
    syncLocalScoresToServer,
    verifyDevPin,
    openDevPinModal,
    attachModeSwitcher,
    openSharedModal,
    closeSharedModal,
    showEndModal,
    showScoreboardModal,
    navigateTo,
    getQueryParam,
    escapeHtml
  };
})(window);
