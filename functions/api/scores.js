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
  const score = Number(body && body.score);
  const maxAllowed = MAX_SCORE_BY_GAME[game] || 10000;

  if (!VALID_GAMES.includes(game) || !userId || !Number.isFinite(score) || score < 0 || score > maxAllowed) {
    return jsonResponse({ ok: false, error: 'Datos incompletos o inválidos' }, 400);
  }

  const cleanScore = Math.round(score);

  try {
    const key = `scores:${game}`;
    const list = (await kv.get(key, 'json')) || [];
    const idx = list.findIndex((item) => item && item.userId === userId);
    let isBest = false;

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
        updatedAt: Date.now()
      };
    } else {
      isBest = cleanScore > 0;
      list.push({
        userId,
        username,
        avatar,
        color,
        score: cleanScore,
        updatedAt: Date.now()
      });
    }

    list.sort((a, b) => (b.score - a.score) || (a.updatedAt - b.updatedAt));
    const trimmed = list.slice(0, MAX_STORED_PER_GAME);
    await kv.put(key, JSON.stringify(trimmed));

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
