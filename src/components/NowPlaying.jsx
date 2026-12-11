import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import "./NowPlaying.css";

const ENDPOINT = import.meta.env.VITE_NOW_PLAYING_URL;
const POLL_MS = 30_000;

function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (!Number.isFinite(diff) || diff < 0) return "";
  if (diff < 90) return "just now";
  const m = Math.round(diff / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

const Equalizer = () => (
  <span className="np-eq" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
);

/** "Now playing" pill (Spotify listening, via ListenBrainz). Hidden when no endpoint is configured or it fails. */
export default function NowPlaying() {
  const [track, setTrack] = useState(null);

  useEffect(() => {
    if (!ENDPOINT) return;
    let timer;
    let controller;

    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch(ENDPOINT, { signal: controller.signal });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        setTrack(data && data.title ? data : null);
      } catch (err) {
        if (err.name !== "AbortError") setTrack(null);
      }
    };

    const start = () => {
      clearInterval(timer);
      load();
      timer = setInterval(load, POLL_MS);
    };
    const onVisibility = () => (document.hidden ? clearInterval(timer) : start());

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="np-slot" aria-live="polite">
      <AnimatePresence mode="wait">
        {track && (
          <motion.a
            key={track.url || track.title}
            className={`np-pill${track.isPlaying ? " is-playing" : ""}`}
            href={track.url}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {track.isPlaying ? <Equalizer /> : <span className="np-label">last played</span>}
            <span className="np-text">
              <span className="np-title">{track.title}</span>
              <span className="np-sep"> — </span>
              <span className="np-artist">{track.artist}</span>
            </span>
            {!track.isPlaying && track.playedAt && <span className="np-when">{timeAgo(track.playedAt)}</span>}
          </motion.a>
        )}
      </AnimatePresence>
    </div>
  );
}
