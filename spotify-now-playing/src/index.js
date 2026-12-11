// Cloudflare Worker: GET /now-playing -> the track Navnita is playing (or last played).
// Reads ListenBrainz (free, non-profit), which records what you play on Spotify.
// No API key needed: listening history on ListenBrainz is public.
// Secret (wrangler secret put): LISTENBRAINZ_USER
// Var (wrangler.toml): ALLOWED_ORIGINS, comma-separated.

const API_URL = "https://api.listenbrainz.org/1/user/";
const CACHE_SECONDS = 15;

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "now-playing-worker/1.0" } });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(`listenbrainz ${res.status}${data?.error ? `: ${data.error}` : ""}`);
  return data;
}

function shape(listen, isPlaying) {
  const m = listen?.track_metadata;
  if (!m?.track_name) return null;
  const info = m.additional_info || {};
  const caa = m.mbid_mapping?.caa_release_mbid;
  const spotify = [info.origin_url, info.spotify_id].find((u) => typeof u === "string" && u.startsWith("https://open.spotify.com/"));
  return {
    isPlaying,
    title: m.track_name,
    artist: m.artist_name ?? "",
    album: m.release_name || null,
    albumArt: caa ? `https://coverartarchive.org/release/${caa}/front-250` : null,
    url: spotify || `https://open.spotify.com/search/${encodeURIComponent(`${m.track_name} ${m.artist_name ?? ""}`.trim())}`,
    playedAt: !isPlaying && listen.listened_at ? new Date(listen.listened_at * 1000).toISOString() : null,
  };
}

async function nowPlaying(env) {
  const user = encodeURIComponent(env.LISTENBRAINZ_USER || "");
  const now = await getJson(`${API_URL}${user}/playing-now`);
  const playing = shape(now.payload?.listens?.[0], true);
  if (playing) return playing;

  const recent = await getJson(`${API_URL}${user}/listens?count=1`);
  return shape(recent.payload?.listens?.[0], false);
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

    // Edge cache shared by all visitors so traffic never hammers ListenBrainz.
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
