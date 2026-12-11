// Ripples (expanding rings that warp the grid) and glyph particles (bubbles, hearts).

const RIPPLE_LIFE = 2.4;
const RING_DELAYS = [0, 0.22, 0.44];
const MAX_RIPPLES = 8;

export class Ripples {
  constructor() {
    this.list = [];
  }

  add(x, y, now, strength = 1) {
    this.list.push({ x, y, born: now, strength, hit: new Set() });
    if (this.list.length > MAX_RIPPLES) this.list.shift();
  }

  update(now) {
    this.list = this.list.filter((r) => now - r.born < RIPPLE_LIFE);
  }

  speed(cell) {
    return cell * 15;
  }

  // Radial displacement (px) at a point: makes glyphs bulge as a ring passes.
  displace(x, y, now, cell) {
    let ox = 0;
    let oy = 0;
    const sp = this.speed(cell);
    for (const r of this.list) {
      const age = now - r.born;
      const radius = age * sp;
      const dx = x - r.x;
      const dy = y - r.y;
      const d = Math.hypot(dx, dy) || 1;
      const g = Math.exp(-(((d - radius) / (cell * 1.4)) ** 2));
      if (g < 0.02) continue;
      const amp = cell * 0.5 * r.strength * (1 - age / RIPPLE_LIFE) * g;
      ox += (dx / d) * amp;
      oy += (dy / d) * amp;
    }
    return { x: ox, y: oy };
  }

  // Tint grid cells along each ring.
  draw(ctx, now, cell, tint, offY) {
    const sp = this.speed(cell);
    for (const r of this.list) {
      const age = now - r.born;
      const life = 1 - age / RIPPLE_LIFE;
      RING_DELAYS.forEach((delay, k) => {
        const a = age - delay;
        if (a <= 0) return;
        const radius = a * sp;
        const alpha = 0.42 * life * r.strength * (1 - k * 0.3);
        if (alpha <= 0.01) return;
        const steps = Math.max(12, Math.ceil((Math.PI * 2 * radius) / cell));
        ctx.fillStyle = `rgba(${tint},${alpha.toFixed(3)})`;
        let lastKey = null;
        for (let i = 0; i < steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const col = Math.floor((r.x + Math.cos(ang) * radius) / cell);
          const row = Math.floor((r.y + Math.sin(ang) * radius) / cell);
          const key = col * 10007 + row;
          if (key === lastKey) continue;
          lastKey = key;
          ctx.fillRect(col * cell + 1, row * cell + 1 + offY, cell - 2, cell - 2);
        }
      });
    }
  }

  // Ring radius for flora "bob" checks.
  forEachRing(now, cell, fn) {
    const sp = this.speed(cell);
    for (const r of this.list) fn(r, (now - r.born) * sp);
  }
}

export class Particles {
  constructor() {
    this.list = [];
  }

  bubble(x, y, now, rand) {
    this.list.push({
      kind: "bubble",
      x,
      y,
      vx: (rand() - 0.5) * 6,
      vy: -14 - rand() * 8,
      born: now,
      life: 2.2 + rand() * 0.8,
      wob: rand() * 6,
    });
    if (this.list.length > 60) this.list.shift();
  }

  heart(x, y, now, rand) {
    const glyph = rand() > 0.35 ? "♥" : "✦";
    this.list.push({ kind: "heart", glyph, x, y, vx: (rand() - 0.5) * 12, vy: -34, born: now, life: 1.3, wob: 0 });
  }

  update(dt, now, motion) {
    for (const p of this.list) {
      p.x += (p.vx + Math.sin(now * 3 + p.wob) * 4) * dt * motion;
      p.y += p.vy * dt * Math.max(0.3, motion);
    }
    this.list = this.list.filter((p) => now - p.born < p.life);
  }

  draw(ctx, now, cell, colors, offY) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of this.list) {
      const t = (now - p.born) / p.life;
      if (p.kind === "bubble") {
        const glyph = t < 0.25 ? "·" : t < 0.55 ? "°" : t < 0.9 ? "o" : "O";
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.6);
        ctx.fillStyle = colors.bubble;
        ctx.font = `400 ${Math.round(cell * 0.7)}px "JetBrains Mono", monospace`;
        ctx.fillText(glyph, p.x, p.y + offY);
      } else {
        const pop = t < 0.15 ? t / 0.15 : 1;
        ctx.globalAlpha = 1 - t * t;
        ctx.fillStyle = colors.heart;
        ctx.font = `600 ${Math.round(cell * (0.7 + pop * 0.5))}px "JetBrains Mono", system-ui, sans-serif`;
        ctx.fillText(p.glyph, p.x, p.y + offY);
      }
    }
    ctx.globalAlpha = 1;
  }
}
