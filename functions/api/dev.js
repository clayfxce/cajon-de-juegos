const VALID_GAMES = [
  'tictactoe', 'simonsays', 'memorama', 'puzzle', 'wordle',
  'snake', 'whacamole', 'pong'
];
const ANALYTICS_KEY = 'stats:analytics';
const DEFAULT_DEV_PIN = '0670';

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function getExpectedPin(env) {
  const configured = env && typeof env.DEV_PIN === 'string' ? env.DEV_PIN.trim() : '';
  return configured || DEFAULT_DEV_PIN;
}

function isAuthorized(request, env) {
  const provided = (request.headers.get('X-Dev-Pin') || '').trim();
  const expected = getExpectedPin(env);
  return provided.length > 0 && provided === expected;
}

function emptyAnalytics() {
  return {
    totalPlays: 0,
    months: {},
    games: {},
    players: {},
    recent: []
  };
}

export async function onRequestGet(context) {
  if (!isAuthorized(context.request, context.env)) {
    return jsonResponse({ ok: false, error: 'PIN incorrecto' }, 401);
  }

  const kv = context.env && context.env.SCORES_KV;
  if (!kv) {
    return jsonResponse({
      ok: true,
      configured: false,
      serverTime: Date.now(),
      analytics: emptyAnalytics(),
      scores: Object.fromEntries(VALID_GAMES.map((g) => [g, []]))
    });
  }

  try {
    const [analyticsRaw, ...gameLists] = await Promise.all([
      kv.get(ANALYTICS_KEY, 'json'),
      ...VALID_GAMES.map((g) => kv.get(`scores:${g}`, 'json'))
    ]);

    const scores = {};
    VALID_GAMES.forEach((g, idx) => {
      scores[g] = Array.isArray(gameLists[idx]) ? gameLists[idx] : [];
    });

    const analytics = analyticsRaw && typeof analyticsRaw === 'object'
      ? {
          totalPlays: Number(analyticsRaw.totalPlays) || 0,
          months: analyticsRaw.months || {},
          games: analyticsRaw.games || {},
          players: analyticsRaw.players || {},
          recent: Array.isArray(analyticsRaw.recent) ? analyticsRaw.recent : []
        }
      : emptyAnalytics();

    return jsonResponse({
      ok: true,
      configured: true,
      serverTime: Date.now(),
      analytics,
      scores
    });
  } catch {
    return jsonResponse({ ok: false, error: 'Error al leer datos de KV' }, 500);
  }
}

export async function onRequestPost(context) {
  if (!isAuthorized(context.request, context.env)) {
    return jsonResponse({ ok: false, error: 'PIN incorrecto' }, 401);
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'JSON inválido' }, 400);
  }

  const action = body && body.action;
  const kv = context.env && context.env.SCORES_KV;

  if (action === 'verify') {
    return jsonResponse({ ok: true, configured: Boolean(kv) });
  }

  if (!kv) {
    return jsonResponse({ ok: false, configured: false, error: 'SCORES_KV no configurado' }, 503);
  }

  try {
    if (action === 'delete_score') {
      const game = body.game;
      const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
      if (!VALID_GAMES.includes(game) || !userId) {
        return jsonResponse({ ok: false, error: 'Parámetros inválidos' }, 400);
      }
      const key = `scores:${game}`;
      const list = (await kv.get(key, 'json')) || [];
      const next = list.filter((item) => item && item.userId !== userId);
      await kv.put(key, JSON.stringify(next));
      return jsonResponse({ ok: true, game, scores: next });
    }

    if (action === 'reset_game_scores') {
      const game = body.game;
      if (!VALID_GAMES.includes(game)) {
        return jsonResponse({ ok: false, error: 'Juego no válido' }, 400);
      }
      await kv.put(`scores:${game}`, JSON.stringify([]));
      return jsonResponse({ ok: true, game, scores: [] });
    }

    if (action === 'reset_analytics') {
      const clean = emptyAnalytics();
      await kv.put(ANALYTICS_KEY, JSON.stringify(clean));
      return jsonResponse({ ok: true, analytics: clean });
    }

    return jsonResponse({ ok: false, error: 'Acción no reconocida' }, 400);
  } catch {
    return jsonResponse({ ok: false, error: 'Error al actualizar KV' }, 500);
  }
}
