# spotify-now-playing

A small Cloudflare Worker behind the "now playing" pill in the site's hero. It reads your **ListenBrainz** history (a free, non-profit service by MetaBrainz) which records what you play on Spotify. No API key, no Spotify Premium, no Last.fm Pro. It returns:

```json
{ "isPlaying": true, "title": "…", "artist": "…", "album": "…", "albumArt": "https://…", "url": "https://open.spotify.com/track/…", "playedAt": null }
```

When nothing is playing, `isPlaying` is `false` and `playedAt` is the last-played time. Responses are cached at the edge for 15s.

## One-time setup (about 5 minutes)

1. **Make a free ListenBrainz account** at https://listenbrainz.org (it signs you in with a free MusicBrainz account).

2. **Connect Spotify:** on ListenBrainz open **Settings → Connect services**, and under Spotify choose the option to record your listening. Play a song on Spotify, then check your ListenBrainz profile shows it as "Playing now".
   - ListenBrainz asks you to reconnect Spotify every 6 months.

3. **Deploy the worker** (from this folder, `my-website\spotify-now-playing`):

   ```bash
   npx wrangler secret put LISTENBRAINZ_USER
   npx wrangler deploy
   ```

   `LISTENBRAINZ_USER` is your ListenBrainz username. The worker keeps its URL, `https://spotify-now-playing.<you>.workers.dev`.

4. **Point the site at it.** The endpoint is `<worker-url>/now-playing`.
   - Local: create `my-website/.env.local` with
     `VITE_NOW_PLAYING_URL=https://spotify-now-playing.<you>.workers.dev/now-playing`
   - Deploys: add the same value as a GitHub Actions secret named `VITE_NOW_PLAYING_URL`. The Firebase workflows pass it to `npm run build`.

Check it by opening `<worker-url>/now-playing` in a browser. `listenbrainz 404` means the username is wrong; `null` means ListenBrainz has no listens recorded yet.

If you add a custom domain to the site, add it to `ALLOWED_ORIGINS` in `wrangler.toml` and redeploy.

Until this is set up, the pill stays hidden and nothing breaks.
