(function () {
  'use strict';

  const S = window.CajonShared;
  const DEV_PIN_SESSION_KEY = 'cajon_dev_pin_v1';
  const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const MODE_LABELS = {
    easy: 'Fácil',
    normal: 'Normal',
    hard: 'Difícil',
    classic: 'Clásico',
    '3x3': '3x3',
    '4x4': '4x4',
    bot: 'vs Bot',
    'bot-easy': 'IA Fácil',
    'bot-normal': 'IA Normal',
    'bot-hard': 'IA Difícil',
    friend: 'vs Amigo'
  };

  const SFX_LIST = [
    'click', 'pop', 'match', 'apple',
    'bounce', 'score', 'whack', 'gold',
    'bomb', 'miss', 'win', 'lose',
    'simon0', 'simon1', 'simon2', 'simon3'
  ];

  const devApp = document.getElementById('devApp');
  const kvDot = document.getElementById('devKvDot');
  const modeBanner = document.getElementById('devModeBanner');

  let activePin = '';
  let activeTab = 'analytics';
  let monthRange = 6;
  let liveFilterGame = 'all';
  let modActiveGame = 'tictactoe';
  let state = {
    online: false,
    configured: false,
    serverTime: Date.now(),
    analytics: { totalPlays: 0, months: {}, games: {}, players: {}, recent: [] },
    scores: {}
  };

  function getStoredPin() {
    try {
      return sessionStorage.getItem(DEV_PIN_SESSION_KEY) || '';
    } catch {
      return '';
    }
  }

  function clearStoredPin() {
    try {
      sessionStorage.removeItem(DEV_PIN_SESSION_KEY);
    } catch {
      /* ignore */
    }
  }

  function formatRelativeTime(ts) {
    if (!ts) return '—';
    const diffSec = Math.max(0, Math.round((Date.now() - Number(ts)) / 1000));
    if (diffSec < 60) return 'hace un momento';
    const min = Math.floor(diffSec / 60);
    if (min < 60) return `hace ${min} min`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `hace ${hr} h`;
    const days = Math.floor(hr / 24);
    if (days < 30) return `hace ${days} d`;
    const months = Math.floor(days / 30);
    return `hace ${months} mes${months === 1 ? '' : 'es'}`;
  }

  function getLastMonthKeys(count) {
    const keys = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth();
      keys.push({
        key: `${y}-${String(m + 1).padStart(2, '0')}`,
        label: MONTH_NAMES[m],
        year: y
      });
    }
    return keys;
  }

  function buildLocalFallbackState() {
    const localScores = S.getLocalScoresData();
    const profile = S.getProfile();
    const scores = {};
    Object.keys(S.GAMES).forEach((g) => {
      const best = Number(localScores.best[g]) || 0;
      scores[g] = best > 0
        ? [{
            userId: profile.userId,
            username: profile.username,
            avatar: profile.avatar,
            color: profile.color,
            score: best,
            updatedAt: Date.now()
          }]
        : [];
    });
    return {
      online: false,
      configured: false,
      serverTime: Date.now(),
      analytics: S.getLocalAnalyticsData(),
      scores
    };
  }

  async function loadDashboardData() {
    try {
      const res = await fetch('/api/dev', {
        headers: { 'X-Dev-Pin': activePin },
        cache: 'no-store'
      });
      if (res.status === 401) {
        clearStoredPin();
        promptGate();
        return false;
      }
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok) {
          state = {
            online: true,
            configured: Boolean(json.configured),
            serverTime: json.serverTime || Date.now(),
            analytics: json.analytics || { totalPlays: 0, months: {}, games: {}, players: {}, recent: [] },
            scores: json.scores || {}
          };
          renderAll();
          return true;
        }
      }
    } catch {
      /* fallback local */
    }
    state = buildLocalFallbackState();
    renderAll();
    return true;
  }

  function getMergedPlayers() {
    const map = {};
    const rawPlayers = (state.analytics && state.analytics.players) || {};
    Object.values(rawPlayers).forEach((p) => {
      if (!p || !p.userId) return;
      map[p.userId] = { ...p };
    });

    // Complementa con jugadores ya existentes en SCORES_KV aunque hayan jugado antes de v2.9.0
    Object.entries(state.scores || {}).forEach(([gameId, list]) => {
      if (!Array.isArray(list)) return;
      list.forEach((row) => {
        if (!row || !row.userId) return;
        if (!map[row.userId]) {
          map[row.userId] = {
            userId: row.userId,
            username: row.username || 'Invitado',
            avatar: row.avatar || 'fa-gamepad',
            color: row.color || '#3b82f6',
            plays: 0,
            rankedGames: 1,
            lastSeen: row.updatedAt || 0,
            lastGame: gameId,
            games: { [gameId]: 0 }
          };
        } else {
          map[row.userId].rankedGames = (map[row.userId].rankedGames || 0) + 1;
        }
      });
    });

    return Object.values(map).sort(
      (a, b) =>
        (Number(b.plays) || 0) - (Number(a.plays) || 0) ||
        (Number(b.rankedGames) || 0) - (Number(a.rankedGames) || 0) ||
        (Number(b.lastSeen) || 0) - (Number(a.lastSeen) || 0)
    );
  }

  function renderHeaderStatus() {
    kvDot.classList.toggle('is-online', state.online && state.configured);
    kvDot.classList.toggle('is-local', !(state.online && state.configured));
    kvDot.title = state.online && state.configured
      ? 'Cloudflare SCORES_KV conectado'
      : 'Modo local (sin SCORES_KV enlazado)';

    if (!state.online) {
      modeBanner.hidden = false;
      modeBanner.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Mostrando datos locales de este navegador (Cloudflare Functions /api/dev no disponible aquí).';
    } else if (!state.configured) {
      modeBanner.hidden = false;
      modeBanner.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> El servidor respondió, pero <code>SCORES_KV</code> no está enlazado en Cloudflare Pages.';
    } else {
      modeBanner.hidden = true;
    }
  }

  function renderKpis() {
    const a = state.analytics || {};
    const months = a.months || {};
    const now = new Date();
    const currentMonthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const thisMonthBucket = months[currentMonthKey] || { plays: 0, users: {} };
    const thisMonthUsers = Object.keys(thisMonthBucket.users || {}).length;

    const allPlayers = getMergedPlayers();
    const gamesCount = a.games || {};
    let topGameId = null;
    let topGamePlays = 0;
    Object.keys(S.GAMES).forEach((g) => {
      const n = Number(gamesCount[g]) || 0;
      if (n > topGamePlays) {
        topGamePlays = n;
        topGameId = g;
      }
    });
    const topGame = topGameId ? S.GAMES[topGameId] : null;

    document.getElementById('devKpiGrid').innerHTML = `
      <div class="dev-kpi">
        <span class="dev-kpi-label"><i class="fa-solid fa-gamepad" style="color:#2563eb"></i> Partidas totales</span>
        <span class="dev-kpi-value">${Number(a.totalPlays) || 0}</span>
        <span class="dev-kpi-sub">Desde activación de analítica</span>
      </div>
      <div class="dev-kpi">
        <span class="dev-kpi-label"><i class="fa-solid fa-calendar-check" style="color:#15803d"></i> Este mes</span>
        <span class="dev-kpi-value">${Number(thisMonthBucket.plays) || 0}</span>
        <span class="dev-kpi-sub">${thisMonthUsers} jugador${thisMonthUsers === 1 ? '' : 'es'} único${thisMonthUsers === 1 ? '' : 's'}</span>
      </div>
      <div class="dev-kpi">
        <span class="dev-kpi-label"><i class="fa-solid fa-users" style="color:#7c3aed"></i> Jugadores únicos</span>
        <span class="dev-kpi-value">${allPlayers.length}</span>
        <span class="dev-kpi-sub">Entre analítica y rankings</span>
      </div>
      <div class="dev-kpi">
        <span class="dev-kpi-label"><i class="fa-solid fa-crown" style="color:#d97706"></i> Juego #1</span>
        <span class="dev-kpi-value">${topGame ? S.escapeHtml(topGame.name) : '—'}</span>
        <span class="dev-kpi-sub">${topGame ? `${topGamePlays} partidas` : 'Aún sin partidas'}</span>
      </div>
    `;
  }

  function renderMonthlyChart() {
    const box = document.getElementById('monthlyChartBox');
    const sub = document.getElementById('monthlyChartSub');
    const keys = getLastMonthKeys(monthRange);
    const monthsData = (state.analytics && state.analytics.months) || {};

    const points = keys.map((k) => {
      const b = monthsData[k.key] || { plays: 0, users: {} };
      return {
        ...k,
        plays: Number(b.plays) || 0,
        users: Object.keys(b.users || {}).length
      };
    });

    const totalInRange = points.reduce((acc, p) => acc + p.plays, 0);
    sub.textContent = `${totalInRange} partidas en los últimos ${monthRange} meses`;

    const maxVal = Math.max(4, ...points.map((p) => p.plays));
    const W = 640;
    const H = 220;
    const padL = 22;
    const padR = 22;
    const padT = 28;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const step = plotW / points.length;
    const barW = Math.min(44, step * 0.56);

    const gridLines = [0, 0.5, 1].map((ratio) => {
      const y = padT + plotH * (1 - ratio);
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1.5" stroke-dasharray="${ratio === 0 ? '' : '4 4'}"/>`;
    }).join('');

    const bars = points.map((p, idx) => {
      const cx = padL + step * idx + step / 2;
      const barH = p.plays > 0 ? Math.max(8, (p.plays / maxVal) * plotH) : 3;
      const x = cx - barW / 2;
      const y = padT + plotH - barH;
      const isCurrent = idx === points.length - 1;
      const fill = p.plays === 0 ? '#cbd5e1' : isCurrent ? '#eab308' : '#2563eb';
      const stroke = p.plays === 0 ? '#94a3b8' : isCurrent ? '#b45309' : '#1d4ed8';

      return `
        <g>
          <title>${p.label} ${p.year}: ${p.plays} partidas (${p.users} jugadores)</title>
          <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
          <text x="${cx}" y="${y - 7}" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="12" font-weight="900" fill="${p.plays > 0 ? '#1e293b' : '#94a3b8'}">${p.plays}</text>
          <text x="${cx}" y="${H - 22}" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="12" font-weight="800" fill="#334155">${p.label}</text>
          <text x="${cx}" y="${H - 7}" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="10" font-weight="700" fill="#64748b">${p.users > 0 ? `${p.users} jug.` : ''}</text>
        </g>`;
    }).join('');

    box.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" class="dev-chart-svg" role="img" aria-label="Gráfica de partidas por mes">
        ${gridLines}
        ${bars}
      </svg>
    `;
  }

  function renderGamePopularity() {
    const listEl = document.getElementById('gamePopularityList');
    const gamesData = (state.analytics && state.analytics.games) || {};
    const rows = Object.values(S.GAMES)
      .map((g) => ({
        ...g,
        plays: Number(gamesData[g.id]) || 0
      }))
      .sort((a, b) => b.plays - a.plays);

    const total = rows.reduce((acc, r) => acc + r.plays, 0);
    const maxPlays = Math.max(1, rows[0].plays);

    listEl.innerHTML = rows.map((r) => {
      const pct = total > 0 ? Math.round((r.plays / total) * 100) : 0;
      const width = r.plays > 0 ? Math.max(6, Math.round((r.plays / maxPlays) * 100)) : 0;
      return `
        <div class="dev-bar-row">
          <div class="dev-bar-top">
            <span class="dev-bar-name">
              <i class="fa-solid ${r.icon}" style="color:${r.color}" aria-hidden="true"></i>
              ${S.escapeHtml(r.name)}
            </span>
            <span class="dev-bar-val">${r.plays} (${pct}%)</span>
          </div>
          <div class="dev-bar-track">
            <div class="dev-bar-fill" style="width:${width}%; background:${r.color};"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderActivePlayers() {
    const listEl = document.getElementById('activePlayersList');
    const players = getMergedPlayers().slice(0, 20);
    if (players.length === 0) {
      listEl.innerHTML = '<div class="dev-empty">Aún no hay jugadores registrados.</div>';
      return;
    }

    listEl.innerHTML = players.map((p, idx) => {
      let favGame = p.lastGame && S.GAMES[p.lastGame] ? S.GAMES[p.lastGame] : null;
      if (p.games && typeof p.games === 'object') {
        let bestCount = -1;
        Object.entries(p.games).forEach(([gId, cnt]) => {
          if (S.GAMES[gId] && Number(cnt) > bestCount) {
            bestCount = Number(cnt);
            favGame = S.GAMES[gId];
          }
        });
      }
      const statLabel = Number(p.plays) > 0
        ? `${p.plays} part.`
        : `${p.rankedGames || 1} en top`;
      return `
        <div class="dev-row ${idx === 0 ? 'is-first' : ''}">
          <span class="cj-avatar-badge" style="background:${S.escapeHtml(p.color || '#3b82f6')}">
            <i class="fa-solid ${S.escapeHtml(p.avatar || 'fa-gamepad')}" aria-hidden="true"></i>
          </span>
          <div class="dev-row-main">
            <span class="dev-row-title">${S.escapeHtml(p.username || 'Invitado')}</span>
            <span class="dev-row-meta">
              ${favGame ? `<span class="dev-chip" style="background:${favGame.color}"><i class="fa-solid ${favGame.icon}"></i> ${S.escapeHtml(favGame.shortName)}</span>` : ''}
              <span>${formatRelativeTime(p.lastSeen)}</span>
            </span>
          </div>
          <span class="dev-row-stat">${statLabel}</span>
        </div>
      `;
    }).join('');
  }

  function renderLiveFeed() {
    const filtersEl = document.getElementById('liveGameFilters');
    const listEl = document.getElementById('liveFeedList');
    const subEl = document.getElementById('liveCountSub');
    const recent = Array.isArray(state.analytics && state.analytics.recent) ? state.analytics.recent : [];

    filtersEl.innerHTML = [
      `<button type="button" class="dev-filter-pill ${liveFilterGame === 'all' ? 'is-active' : ''}" data-g="all">Todos (${recent.length})</button>`,
      ...Object.values(S.GAMES).map((g) => `
        <button type="button" class="dev-filter-pill ${liveFilterGame === g.id ? 'is-active' : ''}" data-g="${g.id}" style="--pill-color:${g.color}">
          <i class="fa-solid ${g.icon}" aria-hidden="true"></i> ${S.escapeHtml(g.shortName)}
        </button>`)
    ].join('');

    filtersEl.querySelectorAll('.dev-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        liveFilterGame = btn.dataset.g;
        renderLiveFeed();
      });
    });

    const filtered = liveFilterGame === 'all'
      ? recent
      : recent.filter((r) => r && r.game === liveFilterGame);

    subEl.textContent = `${filtered.length} partida${filtered.length === 1 ? '' : 's'} reciente${filtered.length === 1 ? '' : 's'}`;

    if (filtered.length === 0) {
      listEl.innerHTML = '<div class="dev-empty">Todavía no hay actividad registrada aquí. ¡Juega una partida para verla aparecer en vivo!</div>';
      return;
    }

    listEl.innerHTML = filtered.map((item) => {
      const g = S.GAMES[item.game] || { name: item.game, shortName: item.game, icon: 'fa-gamepad', color: '#3b82f6' };
      const modeText = MODE_LABELS[item.mode] || item.mode || 'Normal';
      return `
        <div class="dev-row">
          <span class="cj-avatar-badge" style="background:${S.escapeHtml(item.color || '#3b82f6')}">
            <i class="fa-solid ${S.escapeHtml(item.avatar || 'fa-gamepad')}" aria-hidden="true"></i>
          </span>
          <div class="dev-row-main">
            <span class="dev-row-title">${S.escapeHtml(item.username || 'Invitado')}</span>
            <span class="dev-row-meta">
              <span class="dev-chip" style="background:${g.color}"><i class="fa-solid ${g.icon}"></i> ${S.escapeHtml(g.name)}</span>
              <span>${S.escapeHtml(modeText)}</span>
              <span>· ${formatRelativeTime(item.ts)}</span>
            </span>
          </div>
          <span class="dev-row-stat">${Number(item.score) || 0} pts</span>
        </div>
      `;
    }).join('');
  }

  function confirmAction({ title, message, confirmLabel, onConfirm }) {
    const body = S.openSharedModal({
      titleHtml: `<i class="fa-solid fa-triangle-exclamation"></i> ${S.escapeHtml(title)}`,
      accentColor: '#b91c1c',
      bodyHtml: `
        <p class="cj-pin-hint" style="text-align:left; margin-bottom:1rem;">${S.escapeHtml(message)}</p>
        <div class="cj-modal-actions">
          <button type="button" class="cj-btn cj-btn--secondary" id="devConfirmCancel">Cancelar</button>
          <button type="button" class="cj-btn cj-btn--gold" id="devConfirmOk" style="background:#dc2626; color:#fff; border-color:#991b1b; box-shadow:0 4px 0 #991b1b;">${S.escapeHtml(confirmLabel)}</button>
        </div>
      `
    });
    body.querySelector('#devConfirmCancel').addEventListener('click', S.closeSharedModal);
    body.querySelector('#devConfirmOk').addEventListener('click', async () => {
      S.closeSharedModal();
      await onConfirm();
    });
  }

  async function runDevMutation(payload) {
    if (!state.online || !state.configured) {
      S.openSharedModal({
        titleHtml: '<i class="fa-solid fa-circle-info"></i> Modo local',
        accentColor: '#d97706',
        bodyHtml: '<p class="cj-pin-hint">Esta acción modifica <strong>SCORES_KV</strong> en Cloudflare Pages y no está disponible sin conexión al backend.</p>'
      });
      return null;
    }
    const res = await fetch('/api/dev', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Dev-Pin': activePin
      },
      body: JSON.stringify(payload)
    });
    if (res.status === 401) {
      clearStoredPin();
      promptGate();
      return null;
    }
    return res.json();
  }

  function renderModeration() {
    const tabsEl = document.getElementById('modGameTabs');
    const listEl = document.getElementById('modScoreList');
    const metaEl = document.getElementById('modGameMeta');
    const resetBtn = document.getElementById('modResetGameBtn');

    tabsEl.innerHTML = Object.values(S.GAMES).map((g) => {
      const cnt = Array.isArray(state.scores[g.id]) ? state.scores[g.id].length : 0;
      return `
        <button type="button" class="dev-filter-pill ${modActiveGame === g.id ? 'is-active' : ''}" data-g="${g.id}" style="--pill-color:${g.color}">
          <i class="fa-solid ${g.icon}" aria-hidden="true"></i> ${S.escapeHtml(g.shortName)} (${cnt})
        </button>`;
    }).join('');

    tabsEl.querySelectorAll('.dev-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        modActiveGame = btn.dataset.g;
        renderModeration();
      });
    });

    const gMeta = S.GAMES[modActiveGame];
    const rows = Array.isArray(state.scores[modActiveGame]) ? state.scores[modActiveGame] : [];
    metaEl.textContent = `${gMeta.name} · ${rows.length} registro${rows.length === 1 ? '' : 's'} en SCORES_KV`;
    resetBtn.innerHTML = `<i class="fa-solid fa-trash-can" aria-hidden="true"></i> Reiniciar ${S.escapeHtml(gMeta.name)}`;

    if (rows.length === 0) {
      listEl.innerHTML = `<div class="dev-empty">No hay puntajes guardados en ${S.escapeHtml(gMeta.name)}.</div>`;
      return;
    }

    listEl.innerHTML = rows.map((row, idx) => `
      <div class="dev-row ${idx === 0 ? 'is-first' : ''}">
        <span class="cj-score-rank">${idx === 0 ? '<i class="fa-solid fa-crown" style="color:#b45309"></i>' : `#${idx + 1}`}</span>
        <span class="cj-avatar-badge" style="background:${S.escapeHtml(row.color || '#3b82f6')}">
          <i class="fa-solid ${S.escapeHtml(row.avatar || 'fa-gamepad')}" aria-hidden="true"></i>
        </span>
        <div class="dev-row-main">
          <span class="dev-row-title">${S.escapeHtml(row.username || 'Invitado')}</span>
          <span class="dev-row-meta">
            <span>ID: ${S.escapeHtml(String(row.userId || '').slice(0, 12))}</span>
            ${row.updatedAt ? `<span>· ${formatRelativeTime(row.updatedAt)}</span>` : ''}
          </span>
        </div>
        <span class="dev-row-stat">${Number(row.score) || 0} pts</span>
        <button type="button" class="dev-del-icon" data-uid="${S.escapeHtml(row.userId || '')}" data-uname="${S.escapeHtml(row.username || 'Invitado')}" aria-label="Eliminar puntaje de ${S.escapeHtml(row.username || 'Invitado')}" title="Eliminar puntaje">
          <i class="fa-solid fa-trash" aria-hidden="true"></i>
        </button>
      </div>
    `).join('');

    listEl.querySelectorAll('.dev-del-icon').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.dataset.uid;
        const uname = btn.dataset.uname;
        confirmAction({
          title: 'Eliminar puntaje',
          message: `¿Seguro que quieres borrar el puntaje de "${uname}" en ${gMeta.name}?`,
          confirmLabel: 'Eliminar',
          onConfirm: async () => {
            const res = await runDevMutation({ action: 'delete_score', game: modActiveGame, userId: uid });
            if (res && res.ok) {
              state.scores[modActiveGame] = res.scores || [];
              S.sfx.play('click');
              renderAll();
            }
          }
        });
      });
    });
  }

  function renderTools() {
    const diagEl = document.getElementById('diagGrid');
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const profile = S.getProfile();

    diagEl.innerHTML = `
      <div class="dev-diag-item"><div class="dev-diag-k">Versión</div><div class="dev-diag-v">${S.escapeHtml(S.APP_VERSION)}</div></div>
      <div class="dev-diag-item"><div class="dev-diag-k">Cloudflare KV</div><div class="dev-diag-v">${state.online && state.configured ? 'Conectado' : 'Modo local'}</div></div>
      <div class="dev-diag-item"><div class="dev-diag-k">Modo PWA</div><div class="dev-diag-v">${isStandalone ? 'Standalone' : 'Navegador'}</div></div>
      <div class="dev-diag-item"><div class="dev-diag-k">Viewport</div><div class="dev-diag-v">${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio || 1}x</div></div>
      <div class="dev-diag-item"><div class="dev-diag-k">Tema activo</div><div class="dev-diag-v">${S.getTheme() === 'christmas' ? 'Navideño' : 'Original'}</div></div>
      <div class="dev-diag-item"><div class="dev-diag-k">Perfil local</div><div class="dev-diag-v">${S.escapeHtml(profile.username)}</div></div>
    `;

    const sfxEl = document.getElementById('sfxGrid');
    if (sfxEl.childElementCount === 0) {
      sfxEl.innerHTML = SFX_LIST.map((name) => `
        <button type="button" class="dev-sfx-btn" data-sfx="${name}">${name}</button>
      `).join('');
      sfxEl.querySelectorAll('.dev-sfx-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (S.sfx.isMuted()) S.sfx.toggleMute();
          S.sfx.play(btn.dataset.sfx);
        });
      });
    }

    const launcherEl = document.getElementById('launcherGrid');
    if (launcherEl.childElementCount === 0) {
      launcherEl.innerHTML = Object.values(S.GAMES).map((g) => {
        const modes = S.GAME_MODES[g.id] || [{ id: 'classic', label: 'Clásico' }];
        return `
          <div class="dev-launch-card">
            <div class="dev-launch-title">
              <i class="fa-solid ${g.icon}" style="color:${g.color}" aria-hidden="true"></i>
              <span>${S.escapeHtml(g.name)}</span>
            </div>
            <div class="dev-launch-modes">
              ${modes.map((m) => `
                <a class="dev-launch-link" href="../juegos/${g.id}/index.html?mode=${encodeURIComponent(m.id)}">
                  ${S.escapeHtml(m.label)}
                </a>`).join('')}
            </div>
          </div>
        `;
      }).join('');
    }
  }

  function renderAll() {
    renderHeaderStatus();
    renderKpis();
    renderMonthlyChart();
    renderGamePopularity();
    renderActivePlayers();
    renderLiveFeed();
    renderModeration();
    renderTools();
  }

  function exportBackupJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: S.APP_VERSION,
      source: state.online && state.configured ? 'cloudflare-kv' : 'local-storage',
      analytics: state.analytics,
      scores: state.scores
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `cajon-de-juegos-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    S.sfx.play('match');
  }

  function switchTab(nextTab) {
    activeTab = nextTab;
    document.querySelectorAll('#devTabs .dev-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === nextTab);
    });
    document.querySelectorAll('.dev-panel').forEach((panel) => {
      panel.hidden = panel.id !== `panel-${nextTab}`;
    });
    if (nextTab === 'tools') renderTools();
  }

  function promptGate() {
    devApp.hidden = true;
    S.openDevPinModal({
      lockClose: true,
      cancelUrl: '../index.html',
      onSuccess: async (pin) => {
        activePin = pin;
        devApp.hidden = false;
        await loadDashboardData();
      }
    });
  }

  // Event listeners
  document.querySelectorAll('#devTabs .dev-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('#monthRangeGroup .dev-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      monthRange = Number(btn.dataset.months) === 12 ? 12 : 6;
      document.querySelectorAll('#monthRangeGroup .dev-seg-btn').forEach((b) => {
        b.classList.toggle('is-active', Number(b.dataset.months) === monthRange);
      });
      renderMonthlyChart();
    });
  });

  document.getElementById('devRefreshBtn').addEventListener('click', () => {
    S.sfx.play('click');
    loadDashboardData();
  });
  document.getElementById('liveRefreshBtn').addEventListener('click', () => {
    S.sfx.play('click');
    loadDashboardData();
  });
  document.getElementById('devExportBtn').addEventListener('click', exportBackupJson);
  document.getElementById('modExportBtn').addEventListener('click', exportBackupJson);

  document.getElementById('devLockBtn').addEventListener('click', () => {
    clearStoredPin();
    activePin = '';
    S.navigateTo('../index.html');
  });

  document.getElementById('modResetGameBtn').addEventListener('click', () => {
    const gMeta = S.GAMES[modActiveGame];
    confirmAction({
      title: `Reiniciar ${gMeta.name}`,
      message: `Se borrarán TODOS los puntajes globales guardados de ${gMeta.name} en SCORES_KV. Esta acción no se puede deshacer.`,
      confirmLabel: 'Sí, reiniciar',
      onConfirm: async () => {
        const res = await runDevMutation({ action: 'reset_game_scores', game: modActiveGame });
        if (res && res.ok) {
          state.scores[modActiveGame] = [];
          S.sfx.play('bomb');
          renderAll();
        }
      }
    });
  });

  document.getElementById('modResetAnalyticsBtn').addEventListener('click', () => {
    confirmAction({
      title: 'Limpiar estadísticas',
      message: 'Se reiniciarán los contadores mensuales, popularidad por juego y feed en vivo (los rankings de puntajes NO se borran).',
      confirmLabel: 'Sí, limpiar',
      onConfirm: async () => {
        const res = await runDevMutation({ action: 'reset_analytics' });
        if (res && res.ok) {
          state.analytics = res.analytics;
          S.sfx.play('bomb');
          renderAll();
        }
      }
    });
  });

  document.getElementById('toolToggleThemeBtn').addEventListener('click', () => {
    S.toggleTheme();
    setTimeout(renderTools, 220);
  });

  document.getElementById('toolResetLocalBtn').addEventListener('click', () => {
    confirmAction({
      title: 'Reiniciar sesión local',
      message: 'Se borrarán tu perfil, récords locales y rachas guardados en este navegador para probar la primera visita.',
      confirmLabel: 'Borrar local',
      onConfirm: async () => {
        ['cajon_profile_v1', 'cajon_scores_v1', 'cajon_local_analytics_v1', 'cajon_ttt_streak', 'cajon_wordle_streak', 'cajon_wordle_last'].forEach((k) => {
          try { localStorage.removeItem(k); } catch {}
        });
        S.sfx.play('click');
        renderTools();
      }
    });
  });

  window.addEventListener('resize', () => {
    if (activeTab === 'tools') renderTools();
  });

  // Arranque seguro: valida sesión existente o solicita el PIN 0670
  async function bootstrap() {
    const savedPin = getStoredPin();
    if (savedPin) {
      const check = await S.verifyDevPin(savedPin);
      if (check.ok) {
        activePin = savedPin;
        devApp.hidden = false;
        await loadDashboardData();
        return;
      }
      clearStoredPin();
    }
    promptGate();
  }

  bootstrap();
})();
