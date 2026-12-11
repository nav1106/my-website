import "./ThemeToggle.css";

const SunIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const MoonIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

export default function ThemeToggle({ theme, onToggle }) {
  const isNight = theme === "night";
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={isNight ? "Switch to day pond" : "Switch to night pond"}
      aria-pressed={isNight}
      title={isNight ? "Day pond" : "Night pond"}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onToggle(r.left + r.width / 2, r.top + r.height / 2);
      }}
    >
      {isNight ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
