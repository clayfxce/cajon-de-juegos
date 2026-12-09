(function (global) {
  'use strict';

  const APP_VERSION = 'v2.7.1';
  const PROFILE_KEY = 'cajon_profile_v1';
  const SCORES_KEY = 'cajon_scores_v1';
  const THEME_KEY = 'cajon_theme_v1';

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

    const SIZES = [1.1, 1.75, 2.5]; // diámetros ~2.2px, 3.5px, 5px
    if (snowFlakes.length === 0) {
      for (let i = 0; i < 46; i++) {
        snowFlakes.push({
          x: Math.random() * snowCanvas.width,
          y: Math.random() * snowCanvas.height,
          r: SIZES[i % 3],
          alpha: 0.3 + Math.random() * 0.55,
          vy: 0.35 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          swayAmp: 0.25 + Math.random() * 0.4,
          swayFreq: 0.012 + Math.random() * 0.014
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

  const AVATAR_COLORS = [
    '#3b82f6', '#ef4444', '#22c55e', '#f59e0b',
    '#06b6d4', '#ec4899', '#8b5cf6', '#14b8a6'
  ];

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

  async function recordScore(game, score, meta = {}) {
    const cleanScore = Math.max(0, Math.round(Number(score) || 0));
    const data = getLocalScoresData();
    const prevBest = Number(data.best[game]) || 0;
    const isNewRecord = cleanScore > 0 && cleanScore > prevBest;
    const nextBest = Math.max(prevBest, cleanScore);

    data.best[game] = nextBest;
    const list = Array.isArray(data.history[game]) ? data.history[game] : [];
    if (cleanScore > 0) {
      list.unshift({
        score: cleanScore,
        mode: meta.mode || 'normal',
        date: Date.now()
      });
      data.history[game] = list.slice(0, 10);
    }

    try {
      localStorage.setItem(SCORES_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }

    if (cleanScore > 0) {
      const profile = getProfile();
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
            score: cleanScore
          })
        });
      } catch {
        /* fallback silencioso a localStorage */
      }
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
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.hidden = true;
    }
    if (lastFocusedBeforeModal && lastFocusedBeforeModal.isConnected && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }

  function openSharedModal({ titleHtml, bodyHtml, accentColor, lockClose = false }) {
    const backdrop = ensureModalRoot();
    if (backdrop.hidden && document.activeElement instanceof HTMLElement) {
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

  function showEndModal({ game, outcome, title, subtitle, score, isNewRecord, onReplay, homeUrl = '../../index.html' }) {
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
            score: Math.round(Number(score))
          })
        }).catch(() => {})
      )
    );
  }

  // Intercepta botones de regreso en pantallas de juego, inicia nieve si aplica y sincroniza puntajes
  document.addEventListener('DOMContentLoaded', () => {
    if (getTheme() === 'christmas') {
      startSnow();
    }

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
    AVATAR_ICONS,
    AVATAR_COLORS,
    getTheme,
    applyTheme,
    toggleTheme,
    getProfile,
    saveProfile,
    getLocalScoresData,
    recordScore,
    fetchGlobalScores,
    syncLocalScoresToServer,
    openSharedModal,
    closeSharedModal,
    showEndModal,
    showScoreboardModal,
    navigateTo,
    getQueryParam,
    escapeHtml
  };
})(window);
