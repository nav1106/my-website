// Cloudflare Worker: GET /now-playing -> the track Navnita is playing (or last played).
// Secrets (wrangler secret put): SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN
// Var (wrangler.toml): ALLOWED_ORIGINS, comma-separated.

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const NOW_URL = "https://api.spotify.com/v1/me/player/currently-playing";
const RECENT_URL = "https://api.spotify.com/v1/me/player/recently-played?limit=1";
const CACHE_SECONDS = 15;

let cachedToken = null; // { value, expiresAt } — lives as long as the isolate

async function accessToken(env) {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) return cachedToken.value;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: "Basic " + btoa(`${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: env.SPOTIFY_REFRESH_TOKEN }),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const data = await res.json();
  cachedToken = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return cachedToken.value;
}

function shape(track, isPlaying, playedAt) {
  if (!track) return null;
  return {
    isPlaying,
    title: track.name,
    artist: (track.artists || []).map((a) => a.name).join(", "),
    album: track.album?.name ?? null,
    albumArt: track.album?.images?.[track.album.images.length > 1 ? 1 : 0]?.url ?? null,
    url: track.external_urls?.spotify ?? null,
    playedAt: playedAt ?? null,
  };
}

async function nowPlaying(env) {
  const token = await accessToken(env);
  const auth = { headers: { Authorization: `Bearer ${token}` } };

  const now = await fetch(NOW_URL, auth);
  if (now.status === 200) {
    const data = await now.json();
    // Podcasts/ads come through with item null or a non-track type; fall back to recent.
    if (data.is_playing && data.item && data.currently_playing_type === "track") {
      return shape(data.item, true, null);
    }
  } else if (now.status !== 204) {
    throw new Error(`now ${now.status}`);
  }

  const recent = await fetch(RECENT_URL, auth);
  if (!recent.ok) throw new Error(`recent ${recent.status}`);
  const data = await recent.json();
  const item = data.items?.[0];
  return item ? shape(item.track, false, item.played_at) : null;
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin");
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const headers = { Vary: "Origin" };
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
  }
  return headers;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET" || url.pathname !== "/now-playing") {
      return new Response("Not found", { status: 404, headers: cors });
    }

    // Edge cache shared by all visitors so traffic never hammers Spotify.
    const cache = caches.default;
    const cacheKey = new Request(url.origin + url.pathname, { method: "GET" });
    let cached = await cache.match(cacheKey);
    if (!cached) {
      let body;
      let status = 200;
      try {
        body = JSON.stringify(await nowPlaying(env));
      } catch (err) {
        status = 502;
        body = JSON.stringify({ error: String(err.message || err) });
      }
      cached = new Response(body, {
        status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${status === 200 ? CACHE_SECONDS : 5}`,
        },
      });
      if (status === 200) ctx.waitUntil(cache.put(cacheKey, cached.clone()));
    }

    const res = new Response(cached.body, cached);
    for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
    return res;
  },
};
