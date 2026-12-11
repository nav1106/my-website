// Cloudflare Worker: GET /now-playing -> the track Navnita is playing (or last played).
// Reads Last.fm, which logs ("scrobbles") everything played on Spotify. Free; no Spotify Premium needed.
// Secrets (wrangler secret put): LASTFM_API_KEY, LASTFM_USER
// Var (wrangler.toml): ALLOWED_ORIGINS, comma-separated.

const API_URL = "https://ws.audioscrobbler.com/2.0/";
const CACHE_SECONDS = 15;
// Last.fm returns this grey star image when it has no album art.
const PLACEHOLDER_ART = "2a96cbd8b46e442fc41c2b86b821562f";

function albumArt(images) {
  if (!Array.isArray(images)) return null;
  const pick =
    images.find((i) => i.size === "large") || images.find((i) => i.size === "extralarge") || images[images.length - 1];
  const url = pick?.["#text"];
  return url && !url.includes(PLACEHOLDER_ART) ? url : null;
}

async function nowPlaying(env) {
  const params = new URLSearchParams({
    method: "user.getrecenttracks",
    user: env.LASTFM_USER,
    api_key: env.LASTFM_API_KEY,
    format: "json",
    limit: "1",
  });
  const res = await fetch(`${API_URL}?${params}`, { headers: { "User-Agent": "now-playing-worker/1.0" } });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.error) {
    throw new Error(`lastfm ${data?.error ?? res.status}${data?.message ? `: ${data.message}` : ""}`);
  }

  // With a song playing, Last.fm can return 2 tracks (now playing + last scrobble); the first is the newest.
  const raw = data.recenttracks?.track;
  const track = Array.isArray(raw) ? raw[0] : raw;
  if (!track) return null;

  const isPlaying = track["@attr"]?.nowplaying === "true";
  const uts = Number(track.date?.uts);
  return {
    isPlaying,
    title: track.name,
    artist: track.artist?.["#text"] ?? track.artist?.name ?? "",
    album: track.album?.["#text"] || null,
    albumArt: albumArt(track.image),
    url: track.url ?? null,
    playedAt: !isPlaying && uts ? new Date(uts * 1000).toISOString() : null,
  };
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

    // Edge cache shared by all visitors so traffic never hammers Last.fm.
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
