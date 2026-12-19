const VALID_GAMES = [
  'tictactoe', 'simonsays', 'memorama', 'puzzle', 'wordle',
  'snake', 'whacamole', 'pong'
];
const MAX_SCORE_BY_GAME = {
  tictactoe: 5000,
  simonsays: 50000,
  memorama: 2000,
  puzzle: 2500,
  wordle: 10000,
  snake: 10000,
  whacamole: 5000,
  pong: 1000
};
const MAX_STORED_PER_GAME = 50;
const TOP_LIMIT = 10;
const ANALYTICS_KEY = 'stats:analytics';
const MAX_MONTHS = 12;
const MAX_PLAYERS = 200;
const MAX_RECENT = 40;

function getMonthKey(ts) {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

async function recordAnalytics(kv, { userId, username, avatar, color, game, mode, score, ts }) {
  try {
    const raw = (await kv.get(ANALYTICS_KEY, 'json')) || {};
    const analytics = {
      totalPlays: Number(raw.totalPlays) || 0,
      months: raw.months && typeof raw.months === 'object' ? raw.months : {},
      games: raw.games && typeof raw.games === 'object' ? raw.games : {},
      players: raw.players && typeof raw.players === 'object' ? raw.players : {},
      recent: Array.isArray(raw.recent) ? raw.recent : []
    };

    const monthKey = getMonthKey(ts);
    analytics.totalPlays += 1;
    analytics.games[game] = (Number(analytics.games[game]) || 0) + 1;

    if (!analytics.months[monthKey]) {
      analytics.months[monthKey] = { plays: 0, games: {}, users: {} };
    }
    const mBucket = analytics.months[monthKey];
    mBucket.plays = (Number(mBucket.plays) || 0) + 1;
    mBucket.games = mBucket.games || {};
    mBucket.users = mBucket.users || {};
    mBucket.games[game] = (Number(mBucket.games[game]) || 0) + 1;
    mBucket.users[userId] = (Number(mBucket.users[userId]) || 0) + 1;

    // Mantener solo los últimos 12 meses ordenados
    const monthKeys = Object.keys(analytics.months).sort();
    if (monthKeys.length > MAX_MONTHS) {
      monthKeys.slice(0, monthKeys.length - MAX_MONTHS).forEach((oldKey) => {
        delete analytics.months[oldKey];
      });
    }

    const prevPlayer = analytics.players[userId] || { plays: 0, games: {} };
    const nextGames = prevPlayer.games && typeof prevPlayer.games === 'object' ? prevPlayer.games : {};
    nextGames[game] = (Number(nextGames[game]) || 0) + 1;
    analytics.players[userId] = {
      userId,
      username,
      avatar,
      color,
      plays: (Number(prevPlayer.plays) || 0) + 1,
      lastSeen: ts,
      lastGame: game,
      games: nextGames
    };

    // Limitar mapa de jugadores a los 200 más recientes/activos
    const playerIds = Object.keys(analytics.players);
    if (playerIds.length > MAX_PLAYERS) {
      playerIds
        .sort((a, b) => (analytics.players[b].lastSeen || 0) - (analytics.players[a].lastSeen || 0))
        .slice(MAX_PLAYERS)
        .forEach((oldId) => {
          delete analytics.players[oldId];
        });
    }

    analytics.recent.unshift({
      ts,
      userId,
      username,
      avatar,
      color,
      game,
      mode: mode || 'normal',
      score
    });
    analytics.recent = analytics.recent.slice(0, MAX_RECENT);

    await kv.put(ANALYTICS_KEY, JSON.stringify(analytics));
  } catch {
    /* La analítica nunca debe interrumpir el guardado del scoreboard */
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function sanitizeText(value, maxLen, fallback) {
  if (typeof value !== 'string') return fallback;
  const clean = value.trim().slice(0, maxLen);
  return clean || fallback;
}

export async function onRequestGet(context) {
  const kv = context.env && context.env.SCORES_KV;
  const url = new URL(context.request.url);
  const game = url.searchParams.get('game');

  if (!kv) {
    return jsonResponse({ ok: false, configured: false, scores: game ? [] : {} });
  }

  try {
    if (game) {
      if (!VALID_GAMES.includes(game)) {
        return jsonResponse({ ok: false, error: 'Juego no válido' }, 400);
      }
      const list = (await kv.get(`scores:${game}`, 'json')) || [];
      return jsonResponse({ ok: true, game, scores: list.slice(0, TOP_LIMIT) });
    }

    const result = {};
    await Promise.all(
      VALID_GAMES.map(async (g) => {
        const list = (await kv.get(`scores:${g}`, 'json')) || [];
        result[g] = list.slice(0, TOP_LIMIT);
      })
    );
    return jsonResponse({ ok: true, scores: result });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Error al leer puntajes' }, 500);
  }
}

export async function onRequestPost(context) {
  const kv = context.env && context.env.SCORES_KV;
  if (!kv) {
    return jsonResponse({ ok: false, configured: false });
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido' }, 400);
  }

  const game = body && body.game;
  const userId = sanitizeText(body && body.userId, 64, '');
  const username = sanitizeText(body && body.username, 14, 'Invitado');
  const rawAvatar = sanitizeText(body && body.avatar, 40, 'fa-gamepad');
  const avatar = /^fa-[a-z0-9-]+$/.test(rawAvatar) ? rawAvatar : 'fa-gamepad';
  const rawColor = sanitizeText(body && body.color, 32, '#3b82f6');
  const color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : '#3b82f6';
  const mode = sanitizeText(body && body.mode, 24, 'normal');
  const isSyncOnly = Boolean(body && body.syncOnly);
  const score = Number(body && body.score);
  const maxAllowed = MAX_SCORE_BY_GAME[game] || 10000;

  if (!VALID_GAMES.includes(game) || !userId || !Number.isFinite(score) || score < 0 || score > maxAllowed) {
    return jsonResponse({ ok: false, error: 'Datos incompletos o inválidos' }, 400);
  }

  const cleanScore = Math.round(score);
  const now = Date.now();

  try {
    const key = `scores:${game}`;
    const list = (await kv.get(key, 'json')) || [];
    let isBest = false;
    let trimmed = list;

    if (cleanScore > 0) {
      const idx = list.findIndex((item) => item && item.userId === userId);
      if (idx >= 0) {
        const prev = list[idx];
        const nextScore = Math.max(Number(prev.score) || 0, cleanScore);
        isBest = cleanScore > (Number(prev.score) || 0);
        list[idx] = {
          userId,
          username,
          avatar,
          color,
          score: nextScore,
          updatedAt: now
        };
      } else {
        isBest = true;
        list.push({
          userId,
          username,
          avatar,
          color,
          score: cleanScore,
          updatedAt: now
        });
      }

      list.sort((a, b) => (b.score - a.score) || (a.updatedAt - b.updatedAt));
      trimmed = list.slice(0, MAX_STORED_PER_GAME);
      await kv.put(key, JSON.stringify(trimmed));
    }

    // Registra la partida en analítica (excepto en resincronizaciones automáticas de carga)
    if (!isSyncOnly) {
      await recordAnalytics(kv, {
        userId,
        username,
        avatar,
        color,
        game,
        mode,
        score: cleanScore,
        ts: now
      });
    }

    return jsonResponse({
      ok: true,
      game,
      isBest,
      scores: trimmed.slice(0, TOP_LIMIT)
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Error al guardar puntaje' }, 500);
  }
}
