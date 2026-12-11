# spotify-now-playing

A small Cloudflare Worker behind the "now playing" pill in the site's hero. It reads your **Last.fm** history, which logs every song you play on Spotify. Everything here is free: no Spotify Premium and no Spotify developer app needed. It returns:

```json
{ "isPlaying": true, "title": "…", "artist": "…", "album": "…", "albumArt": "https://…", "url": "https://www.last.fm/music/…", "playedAt": null }
```

When nothing is playing, `isPlaying` is `false` and `playedAt` is the last-played time. Responses are cached at the edge for 15s.

## One-time setup (about 5 minutes)

1. **Make a free Last.fm account** at https://www.last.fm/join.

2. **Connect Spotify to it:** on Last.fm open **Settings → Applications**, find **Spotify scrobbling** and select **Connect**. Play a song on Spotify; within a minute it should show on your Last.fm profile as "Scrobbling now".

3. **Get a free API key:** go to https://www.last.fm/api/account/create.
   - Application name: anything, for example `my website`.
   - Leave callback URL and homepage empty.
   - Copy the **API key**. You don't need the shared secret.

4. **Deploy the worker** (from this folder, `my-website\spotify-now-playing`):

   ```bash
   npx wrangler secret put LASTFM_API_KEY
   npx wrangler secret put LASTFM_USER
   npx wrangler deploy
   ```

   `LASTFM_USER` is your Last.fm username. The worker keeps its URL, `https://spotify-now-playing.<you>.workers.dev`.

5. **Point the site at it.** The endpoint is `<worker-url>/now-playing`.
   - Local: create `my-website/.env.local` with
     `VITE_NOW_PLAYING_URL=https://spotify-now-playing.<you>.workers.dev/now-playing`
   - Deploys: add the same value as a GitHub Actions secret named `VITE_NOW_PLAYING_URL`. The Firebase workflows pass it to `npm run build`.

Check it by opening `<worker-url>/now-playing` in a browser. An error like `lastfm 6: User not found` means the username is wrong; `lastfm 10` means the API key is wrong.

If you add a custom domain to the site, add it to `ALLOWED_ORIGINS` in `wrangler.toml` and redeploy.

Until this is set up, the pill stays hidden and nothing breaks.
