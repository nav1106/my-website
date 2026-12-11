# spotify-now-playing

A small Cloudflare Worker behind the "now playing" pill in the site's hero. It keeps the Spotify secrets on the server and returns:

```json
{ "isPlaying": true, "title": "…", "artist": "…", "album": "…", "albumArt": "https://…", "url": "https://open.spotify.com/track/…", "playedAt": null }
```

When nothing is playing, `isPlaying` is `false` and `playedAt` is the last-played time. Responses are cached at the edge for 15s.

## One-time setup (about 10 minutes)

1. **Create a Spotify app:** go to https://developer.spotify.com/dashboard and select **Create app**.
   - Redirect URI: `http://127.0.0.1:8888/callback`
   - API: Web API
   - Copy the **Client ID** and **Client Secret**.
   - Development mode is fine, because only your own account is used.

2. **Get a refresh token** (from this folder):

   ```bash
   SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node get-refresh-token.mjs
   ```

   Open the printed URL, approve, and copy the refresh token from the terminal.

3. **Deploy the worker** (free Cloudflare account):

   ```bash
   npx wrangler login
   npx wrangler secret put SPOTIFY_CLIENT_ID
   npx wrangler secret put SPOTIFY_CLIENT_SECRET
   npx wrangler secret put SPOTIFY_REFRESH_TOKEN
   npx wrangler deploy
   ```

   This prints a URL like `https://spotify-now-playing.<you>.workers.dev`.

4. **Point the site at it.** The endpoint is `<worker-url>/now-playing`.
   - Local: create `my-website/.env.local` with
     `VITE_NOW_PLAYING_URL=https://spotify-now-playing.<you>.workers.dev/now-playing`
   - Deploys: add the same value as a GitHub Actions secret named `VITE_NOW_PLAYING_URL`. The Firebase workflows pass it to `npm run build`.

If you add a custom domain to the site, add it to `ALLOWED_ORIGINS` in `wrangler.toml` and redeploy.

Until this is set up, the pill stays hidden and nothing breaks.
