import { Koi, VARIETIES } from "./koi.js";
import { layoutFlora } from "./flora.js";
import { Ripples, Particles } from "./effects.js";
import { TileCache, THEME_COLORS, FLORA_COLORS, mulberry32 } from "./glyphs.js";

const MOBILE_BREAKPOINT = 700;
const STILL_AFTER = 0.6; // seconds the pointer must rest before koi get curious
const STARTLE_SPEED = 1400; // px/s

// Plain-JS canvas engine. React only mounts it and feeds it inputs.
export function createPond(canvas, initial = {}) {
  const ctx = canvas.getContext("2d");
  const tiles = new TileCache();
  const ripples = new Ripples();
  const particles = new Particles();
  const rand = mulberry32(20261211);

  const s = {
    w: 0,
    h: 0,
    dpr: 1,
    cell: 16,
    mobile: false,
    theme: initial.theme || "night",
    reducedMotion: !!initial.reducedMotion,
    exclusion: null, // the name block, in canvas px
    exclusionPadded: null,
    scroll: 0,
    active: false,
    time: 0,
    last: 0,
    raf: 0,
    koi: [],
    flora: [],
    sparkles: [],
    pointer: null, // {x, y, movedAt, inside}
    curiousIds: null,
    lowPower: false,
    frameSamples: [],
  };

  const motionScale = () => (s.reducedMotion ? 0.22 : 1);

  function spawnKoi() {
    const count = s.mobile || s.lowPower ? 3 : 5;
    const varieties = s.mobile ? ["kohaku", "ogon", "showa"] : VARIETIES;
    s.koi = [];
    for (let i = 0; i < count; i++) {
      let x;
      let y;
      let tries = 0;
      do {
        x = s.w * (0.1 + rand() * 0.8);
        y = s.h * (0.1 + rand() * 0.8);
        tries++;
      } while (insidePadded(x, y) && tries < 40);
      s.koi.push(
        new Koi({ id: i + 1, variety: varieties[i % varieties.length], x, y, angle: rand() * Math.PI * 2, cell: s.cell, rand }),
      );
    }
  }

  function insidePadded(x, y) {
    const e = s.exclusionPadded;
    return !!e && x > e.x && x < e.x + e.w && y > e.y && y < e.y + e.h;
  }

  function layout() {
    s.flora = layoutFlora(s.w, s.h, s.cell, s.exclusionPadded, s.mobile);
    s.sparkles = [];
    const n = s.mobile ? 10 : 22;
    for (let i = 0; i < n; i++) {
      s.sparkles.push({
        x: Math.floor((rand() * s.w) / s.cell) * s.cell + s.cell / 2,
        y: Math.floor((rand() * s.h) / s.cell) * s.cell + s.cell / 2,
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.4,
        glyph: rand() > 0.7 ? "✦" : rand() > 0.5 ? "+" : "·",
      });
    }
  }

  function updateExclusionPadding() {
    const e = s.exclusion;
    const pad = s.cell * 2.5;
    s.exclusionPadded = e ? { x: e.x - pad, y: e.y - pad, w: e.w + pad * 2, h: e.h + pad * 2 } : null;
  }

  // ---------- input ----------
  function pointerMove(x, y) {
    const now = s.time;
    const p = s.pointer;
    if (p && !s.reducedMotion) {
      const dt = Math.max(0.008, now - p.movedAt);
      const v = Math.hypot(x - p.x, y - p.y) / dt;
      if (v > STARTLE_SPEED) {
        for (const k of s.koi) {
          const d = Math.hypot(k.head.x - x, k.head.y - y + koiOffset());
          if (d < 220 && k.state !== "startle") {
            k.startle({ x, y: y - koiOffset() }, now);
            if (ripples.list.length < 4) ripples.add(k.head.x, k.head.y, now, 0.45);
          }
        }
      }
    }
    s.pointer = { x, y, movedAt: now };
    s.curiousIds = null;
  }

  function pointerLeave() {
    s.pointer = null;
    s.curiousIds = null;
  }

  function click(x, y) {
    const now = s.time;
    const ky = koiOffset();
    const col = Math.floor(x / s.cell);
    const row = Math.floor((y - ky) / s.cell);
    const hitKoi = s.koi.find((k) => k.hit(col, row));
    if (hitKoi) {
      particles.heart(x, y - ky, now, rand);
      if (!s.reducedMotion) particles.heart(x + s.cell * 0.8, y - ky + s.cell * 0.3, now + 0.05, rand);
      return;
    }
    if (s.reducedMotion) return;
    ripples.add(x, y - ky, now, 1);
  }

  function updateCuriosity() {
    const p = s.pointer;
    if (!p || s.time - p.movedAt < STILL_AFTER || s.reducedMotion) {
      s.curiousIds = null;
      return;
    }
    if (s.curiousIds) return;
    const py = p.y - koiOffset();
    if (insidePadded(p.x, py)) {
      s.curiousIds = new Set();
      return;
    }
    const ranked = s.koi
      .map((k) => ({ k, d: Math.hypot(k.head.x - p.x, k.head.y - py) }))
      .filter((o) => o.d < Math.max(420, s.w * 0.35) && o.k.state !== "startle")
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    s.curiousIds = new Set(ranked.map((o) => o.k.id));
  }

  // ---------- parallax ----------
  const gridOffset = () => (s.reducedMotion ? 0 : s.scroll * s.h * 0.5);
  const koiOffset = () => (s.reducedMotion ? 0 : s.scroll * s.h * 0.3);
  const floraOffset = () => (s.reducedMotion ? 0 : s.scroll * s.h * 0.08);

  // ---------- simulation ----------
  function step(dt) {
    s.time += dt;
    const now = s.time;
    updateCuriosity();

    const world = {
      w: s.w,
      h: s.h,
      koi: s.koi,
      exclusion: s.exclusionPadded,
      pointer: s.pointer ? { x: s.pointer.x, y: s.pointer.y - koiOffset() } : null,
      curiousIds: s.curiousIds,
      motionScale: motionScale(),
      rand,
      bubbles: !s.reducedMotion,
      spawnBubble: (x, y) => particles.bubble(x, y, now, rand),
    };
    for (const k of s.koi) k.update(dt, world, now);

    ripples.update(now);
    particles.update(dt, now, motionScale());

    // A ring reaching a pad or lotus makes it bob.
    ripples.forEachRing(now, s.cell, (r, radius) => {
      for (const f of s.flora) {
        if (r.hit.has(f)) continue;
        const d = Math.hypot(f.x - r.x, f.y - r.y);
        if (Math.abs(d - radius) < s.cell * f.radius * 0.6) {
          r.hit.add(f);
          f.bob(now);
        }
      }
    });
  }

  // ---------- drawing ----------
  function drawCells(cells, baseX, baseY, warp) {
    const now = s.time;
    const c = s.cell;
    for (const cell of cells) {
      let x = baseX + cell.col * c;
      let y = baseY + cell.row * c;
      if (warp) {
        const d = ripples.displace(x + c / 2, y + c / 2 - baseY, now, c);
        x += d.x;
        y += d.y;
      }
      ctx.globalAlpha = cell.alpha;
      ctx.drawImage(tiles.get(cell.glyph, cell.fg, cell.bg), x, y, c, c);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    const now = s.time;
    const c = s.cell;
    const colors = THEME_COLORS[s.theme];
    const flora = FLORA_COLORS[s.theme];

    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, s.w, s.h);

    // Graph-paper water.
    const gy = gridOffset() % c;
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= s.w; x += c) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, s.h);
    }
    for (let y = gy - c; y <= s.h; y += c) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(s.w, y + 0.5);
    }
    ctx.stroke();

    // Night sparkles.
    if (s.theme === "night") {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `400 ${Math.round(c * 0.7)}px "JetBrains Mono", system-ui, monospace`;
      ctx.fillStyle = colors.sparkle;
      for (const sp of s.sparkles) {
        const tw = s.reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(now * sp.speed + sp.phase);
        ctx.globalAlpha = 0.08 + tw * 0.45;
        ctx.fillText(sp.glyph, sp.x, sp.y + gridOffset());
      }
      ctx.globalAlpha = 1;
    }

    const ky = koiOffset();
    ripples.draw(ctx, now, c, colors.rippleTint, ky);

    // Koi.
    const ex = s.exclusion;
    for (const k of s.koi) {
      const cells = k.raster(c, s.theme, now);
      const list = [];
      for (const cell of cells.values()) {
        // Final guard: never paint over the name block itself.
        if (ex) {
          const x = cell.col * c;
          const y = cell.row * c + ky;
          if (x + c > ex.x && x < ex.x + ex.w && y + c > ex.y && y < ex.y + ex.h) continue;
        }
        list.push(cell);
      }
      list.sort((a, b) => b.absS - a.absS);
      drawCells(list, 0, ky, ripples.list.length > 0);
    }

    // Lily pads & lotus float above the koi.
    const fy = floraOffset();
    for (const f of s.flora) {
      const off = f.offset(now, c, motionScale());
      const baseCol = Math.round(f.x / c);
      const baseRow = Math.round(f.y / c);
      const cells = f.cells.map((fc) => {
        const col = flora[fc.kind];
        return { col: baseCol + fc.dx, row: baseRow + fc.dy, glyph: fc.glyph, fg: col.fg, bg: col.bg, alpha: 1 };
      });
      drawCells(cells, off.x, off.y + fy, ripples.list.length > 0);
    }

    particles.draw(ctx, now, c, colors, ky);
  }

  function frame(t) {
    s.raf = requestAnimationFrame(frame);
    const dtRaw = s.last ? (t - s.last) / 1000 : 0.016;
    s.last = t;
    watchPerformance(dtRaw);
    step(Math.min(0.05, dtRaw));
    draw();
  }

  function watchPerformance(dt) {
    if (s.lowPower || s.mobile) return;
    s.frameSamples.push(dt);
    if (s.frameSamples.length < 120) return;
    const avg = s.frameSamples.reduce((a, b) => a + b, 0) / s.frameSamples.length;
    s.frameSamples = [];
    if (avg > 0.024 && s.time > 3) {
      s.lowPower = true;
      s.koi = s.koi.slice(0, 3);
    }
  }

  // ---------- public API ----------
  function resize(w, h) {
    const wasMobile = s.mobile;
    s.w = w;
    s.h = h;
    s.dpr = Math.min(2, window.devicePixelRatio || 1);
    s.mobile = w < MOBILE_BREAKPOINT;
    s.cell = s.mobile ? 20 : w > 1600 ? 17 : 15;
    canvas.width = Math.round(w * s.dpr);
    canvas.height = Math.round(h * s.dpr);
    tiles.configure(s.cell, s.dpr);
    updateExclusionPadding();
    layout();
    if (!s.koi.length || wasMobile !== s.mobile || s.koi[0].cell !== s.cell) spawnKoi();
    draw();
  }

  function setExclusion(rect) {
    s.exclusion = rect;
    updateExclusionPadding();
    layout();
    // Move any koi that ended up inside the block.
    for (const k of s.koi) {
      if (insidePadded(k.head.x, k.head.y)) {
        k.points.forEach((p) => {
          p.x = p.x < s.w / 2 ? s.w * 0.12 : s.w * 0.88;
        });
      }
    }
    if (!s.active) draw();
  }

  function setActive(active) {
    if (active === s.active) return;
    s.active = active;
    if (active) {
      s.last = 0;
      s.raf = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(s.raf);
    }
  }

  return {
    resize,
    setExclusion,
    setActive,
    setTheme(theme) {
      s.theme = theme;
      draw(); // repaint now so the theme transition captures the new pond
    },
    setReducedMotion(v) {
      s.reducedMotion = v;
    },
    setScroll(p) {
      s.scroll = Math.max(0, Math.min(1, p));
      if (!s.active) draw();
    },
    pointerMove,
    pointerLeave,
    click,
    destroy() {
      cancelAnimationFrame(s.raf);
      s.active = false;
    },
  };
}
