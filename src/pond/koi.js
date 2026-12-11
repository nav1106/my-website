import { KOI_COLORS, BODY_CORE, BODY_MID, BODY_EDGE, FIN, hash3, pick } from "./glyphs.js";

export const VARIETIES = ["kohaku", "ogon", "sanke", "showa", "tancho"];

const SEGMENTS = 12;
const TAU = Math.PI * 2;

function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

// Body half-width (in cells) along t in [0,1], head -> tail.
function profile(t) {
  if (t < 0.08) return 0.75 + (t / 0.08) * 0.55; // rounded snout
  if (t < 0.35) return 1.3 + Math.sin(((t - 0.08) / 0.27) * Math.PI * 0.5) * 0.45;
  if (t < 0.84) return 1.75 - ((t - 0.35) / 0.49) * 1.45; // taper to the peduncle
  return 0.3 + ((t - 0.84) / 0.16) * 1.15; // tail fan
}

export class Koi {
  constructor({ id, variety, x, y, angle, cell, rand }) {
    this.id = id;
    this.variety = variety;
    this.rand = rand;
    this.cell = cell;
    this.len = cell * 12;
    this.seg = this.len / SEGMENTS;
    this.angle = angle;
    this.speed = 0;
    this.baseSpeed = 36 + rand() * 20;
    this.wander = 0;
    this.phase = rand() * TAU;
    this.state = "swim";
    this.stateUntil = 0;
    this.nextBurst = 4 + rand() * 8;
    this.burstUntil = 0;
    this.nextBubble = 2 + rand() * 6;
    this.startleFrom = null;
    this.cells = new Map();

    this.points = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      this.points.push({
        x: x - Math.cos(angle) * this.seg * i,
        y: y - Math.sin(angle) * this.seg * i,
      });
    }

    // Colour patches for kohaku / sanke / showa.
    this.patches = [];
    const count = 2 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      this.patches.push({
        c: 0.14 + rand() * 0.6,
        w: 0.07 + rand() * 0.08,
        side: (rand() - 0.5) * 0.9,
      });
    }
  }

  get head() {
    return this.points[0];
  }

  // Mouth position in pond coordinates.
  get mouth() {
    const h = this.points[0];
    return { x: h.x + Math.cos(this.angle) * this.cell * 0.6, y: h.y + Math.sin(this.angle) * this.cell * 0.6 };
  }

  update(dt, world, now) {
    const h = this.points[0];
    const dirX = Math.cos(this.angle);
    const dirY = Math.sin(this.angle);
    const motion = world.motionScale;

    // --- state transitions ---
    if (this.state === "startle" && now > this.stateUntil) this.state = "swim";

    const ptr = world.pointer;
    const curiousTarget = world.curiousIds && world.curiousIds.has(this.id) && ptr ? ptr : null;
    if (this.state !== "startle") {
      if (curiousTarget) {
        const m = this.mouth;
        const d = Math.hypot(curiousTarget.x - m.x, curiousTarget.y - m.y);
        this.state = d < this.cell * 1.6 ? "nibble" : "approach";
      } else if (this.state === "approach" || this.state === "nibble") {
        this.state = "swim";
      }
    }

    // --- steering forces ---
    this.wander += (world.rand() - 0.5) * dt * 2.4;
    this.wander *= 0.995;
    this.wander = Math.max(-1.1, Math.min(1.1, this.wander));
    let fx = Math.cos(this.angle + this.wander);
    let fy = Math.sin(this.angle + this.wander);

    // Stay inside the pond.
    const m = this.len * 0.9;
    if (h.x < m) fx += ((m - h.x) / m) * 3;
    if (h.x > world.w - m) fx -= ((h.x - (world.w - m)) / m) * 3;
    if (h.y < m) fy += ((m - h.y) / m) * 3;
    if (h.y > world.h - m) fy -= ((h.y - (world.h - m)) / m) * 3;

    // Never swim over the name block: probe the head and a look-ahead point.
    const ex = world.exclusion;
    if (ex) {
      const probes = [h, { x: h.x + dirX * this.len * 0.8, y: h.y + dirY * this.len * 0.8 }];
      for (let k = 0; k < probes.length; k++) {
        const p = probes[k];
        if (p.x > ex.x && p.x < ex.x + ex.w && p.y > ex.y && p.y < ex.y + ex.h) {
          const left = p.x - ex.x;
          const right = ex.x + ex.w - p.x;
          const top = p.y - ex.y;
          const bottom = ex.y + ex.h - p.y;
          const minX = Math.min(left, right);
          const minY = Math.min(top, bottom);
          const strength = k === 0 ? 7 : 4;
          if (minX < minY) fx += (left < right ? -1 : 1) * strength;
          else fy += (top < bottom ? -1 : 1) * strength;
        }
      }
    }

    // Personal space.
    for (const other of world.koi) {
      if (other === this) continue;
      const dx = h.x - other.head.x;
      const dy = h.y - other.head.y;
      const d = Math.hypot(dx, dy);
      const r = this.len * 0.9;
      if (d > 0 && d < r) {
        fx += (dx / d) * 1.4 * (1 - d / r);
        fy += (dy / d) * 1.4 * (1 - d / r);
      }
    }

    let turnRate = 1.5;
    let targetSpeed;

    if (this.state === "approach" || this.state === "nibble") {
      const mo = this.mouth;
      const dx = curiousTarget.x - mo.x;
      const dy = curiousTarget.y - mo.y;
      const d = Math.hypot(dx, dy) || 1;
      fx = fx * 0.3 + (dx / d) * 3;
      fy = fy * 0.3 + (dy / d) * 3;
      targetSpeed = this.state === "nibble" ? 4 : Math.min(this.baseSpeed, 18 + d * 0.12);
      turnRate = 2.2;
    } else if (this.state === "startle" && this.startleFrom) {
      const dx = h.x - this.startleFrom.x;
      const dy = h.y - this.startleFrom.y;
      const d = Math.hypot(dx, dy) || 1;
      fx += (dx / d) * 6;
      fy += (dy / d) * 6;
      targetSpeed = 230;
      turnRate = 5;
    } else {
      // Occasional bursts and glides give each fish some personality.
      if (now > this.nextBurst) {
        this.burstUntil = now + 0.7 + world.rand() * 0.5;
        this.nextBurst = now + 7 + world.rand() * 9;
      }
      if (now < this.burstUntil) {
        targetSpeed = this.baseSpeed * 2.3;
        turnRate = 2.2;
      } else {
        targetSpeed = this.baseSpeed * (0.75 + 0.35 * Math.sin(now * 0.4 + this.phase));
      }
    }

    targetSpeed *= motion;
    const desired = Math.atan2(fy, fx);
    const diff = angleDiff(this.angle, desired);
    const maxTurn = turnRate * dt * Math.max(0.35, motion);
    this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 2.5);

    h.x += Math.cos(this.angle) * this.speed * dt;
    h.y += Math.sin(this.angle) * this.speed * dt;

    // Follow-the-leader spine.
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      b.x = a.x + (dx / d) * this.seg;
      b.y = a.y + (dy / d) * this.seg;
    }

    const wiggleSpeed = this.state === "nibble" ? 3 : 2.2 + this.speed * 0.05;
    this.phase += dt * wiggleSpeed * Math.max(0.4, motion);

    // Bubbles.
    if (world.bubbles && now > this.nextBubble) {
      this.nextBubble = now + (this.state === "nibble" ? 0.9 : 4 + world.rand() * 6);
      world.spawnBubble(this.mouth.x, this.mouth.y);
    }
  }

  startle(from, now) {
    this.state = "startle";
    this.startleFrom = { x: from.x, y: from.y };
    this.stateUntil = now + 0.8;
  }

  // Which koi colour sits at body position t (0 head .. 1 tail) and side s (-1..1)?
  colorAt(t, s, region, cx, cy, theme) {
    const white = theme === "day" ? KOI_COLORS.whiteDay : KOI_COLORS.white;
    if (region === "fin") {
      return this.variety === "ogon" ? KOI_COLORS.goldPale : white;
    }
    const inPatch = () =>
      this.patches.some((p) => Math.abs(t - p.c) < p.w * (1.15 - 0.45 * Math.abs(s - p.side)));

    switch (this.variety) {
      case "ogon":
        return Math.abs(s) < 0.3 ? KOI_COLORS.goldPale : KOI_COLORS.gold;
      case "tancho":
        return t > 0.04 && t < 0.17 && Math.abs(s) < 0.75 ? KOI_COLORS.red : white;
      case "sanke":
        if (t > 0.22 && t < 0.8 && hash3(cx, cy, this.id + 7) > 0.86) return KOI_COLORS.black;
        return inPatch() ? KOI_COLORS.red : white;
      case "showa":
        if (inPatch()) return KOI_COLORS.red;
        return t < 0.12 || hash3(Math.floor(t * 9), Math.round(s * 2), this.id) > 0.72 ? white : KOI_COLORS.black;
      case "kohaku":
      default:
        return inPatch() ? KOI_COLORS.red : white;
    }
  }

  // Turn the spine into grid cells: Map(key -> {col,row,glyph,fg,bg,alpha}).
  raster(cell, theme, now) {
    const cells = this.cells;
    cells.clear();
    const pts = this.points;
    const n = pts.length - 1;
    const amp = cell * 0.45;
    const steps = Math.ceil((this.len / cell) * 2.6);

    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const fi = t * n;
      const i0 = Math.min(n - 1, Math.floor(fi));
      const f = fi - i0;
      const a = pts[i0];
      const b = pts[i0 + 1];
      let cx = a.x + (b.x - a.x) * f;
      let cy = a.y + (b.y - a.y) * f;
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      const dl = Math.hypot(dx, dy) || 1;
      dx /= dl;
      dy /= dl;
      const nx = -dy;
      const ny = dx;

      // Tail wiggle grows toward the tail.
      const w = Math.sin(this.phase - t * 5.2) * amp * Math.pow(t, 1.4);
      cx += nx * w;
      cy += ny * w;

      let hw = profile(t) * 1.18;
      let region = t > 0.86 ? "fin" : "body";
      // Pectoral fins.
      const finT = t > 0.2 && t < 0.3;
      const finW = finT ? hw + 1.1 * Math.sin(((t - 0.2) / 0.1) * Math.PI) * (0.75 + 0.25 * Math.sin(this.phase * 1.3)) : hw;

      const reach = finW * cell;
      const stepL = cell * 0.42;
      for (let k = -reach; k <= reach + 0.001; k += stepL) {
        const s = k / (hw * cell);
        const px = cx + nx * k;
        const py = cy + ny * k;
        const col = Math.floor(px / cell);
        const row = Math.floor(py / cell);
        const key = col * 10007 + row;
        const absS = Math.abs(s);
        const cellRegion = absS > 1 ? "fin" : region;
        const existing = cells.get(key);
        if (existing && existing.absS <= absS) continue;

        const color = this.colorAt(t, Math.max(-1, Math.min(1, s)), cellRegion, col, row, theme);
        const r = hash3(Math.floor(t * 24), Math.round(s * 3), this.id);
        let glyph;
        let alpha = 1;
        if (cellRegion === "fin") {
          glyph = pick(FIN, r);
          alpha = theme === "day" ? 0.75 : 0.55;
        } else if (absS < 0.45) glyph = pick(BODY_CORE, r);
        else if (absS < 0.8) glyph = pick(BODY_MID, r);
        else {
          glyph = pick(BODY_EDGE, r);
          alpha = 0.88;
        }
        let fg = color.fg;
        // Eyes.
        if (t > 0.07 && t < 0.13 && absS > 0.45 && absS < 0.95) {
          glyph = "•";
          fg = "#111111";
          alpha = 1;
        }
        cells.set(key, { col, row, glyph, fg, bg: color.bg, alpha, absS, t });
      }
    }

    // Mouth: a little "o" that nibbles.
    const mo = this.mouth;
    const mc = Math.floor(mo.x / cell);
    const mr = Math.floor(mo.y / cell);
    const mkey = mc * 10007 + mr;
    if (!cells.has(mkey)) {
      const glyph = this.state === "nibble" ? "oO·o"[Math.floor(now * 7) % 4] : "o";
      const fg = theme === "day" ? "#0A3323" : "#F7F4D5";
      cells.set(mkey, { col: mc, row: mr, glyph, fg, bg: null, alpha: 0.85, absS: 0, t: 0 });
    } else if (this.state === "nibble") {
      const c = cells.get(mkey);
      c.glyph = "oO·o"[Math.floor(now * 7) % 4];
    }
    return cells;
  }

  hit(col, row) {
    for (const c of this.cells.values()) {
      if (Math.abs(c.col - col) <= 1 && Math.abs(c.row - row) <= 1) return true;
    }
    return false;
  }
}
