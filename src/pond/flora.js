import { hash3 } from "./glyphs.js";

// Layout as fractions of the pond; anything that lands on the name block is dropped.
const PADS_DESKTOP = [
  { fx: 0.09, fy: 0.2, r: 3.4, lotus: true },
  { fx: 0.9, fy: 0.15, r: 2.6 },
  { fx: 0.84, fy: 0.8, r: 3.8, lotus: true },
  { fx: 0.14, fy: 0.84, r: 2.5 },
  { fx: 0.58, fy: 0.92, r: 2.0 },
  { fx: 0.42, fy: 0.08, r: 1.8 },
];
const LOTUS_DESKTOP = [
  { fx: 0.27, fy: 0.68 },
  { fx: 0.72, fy: 0.3 },
];
const PADS_MOBILE = [
  { fx: 0.12, fy: 0.12, r: 2.4, lotus: true },
  { fx: 0.88, fy: 0.88, r: 2.8, lotus: true },
  { fx: 0.86, fy: 0.14, r: 1.8 },
];

function veinGlyph(angle) {
  const a = ((angle % Math.PI) + Math.PI) % Math.PI;
  const k = Math.round(a / (Math.PI / 4)) % 4;
  return ["-", "\\", "|", "/"][k];
}

function padCells(r, notch, seed) {
  const cells = [];
  const R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++) {
    for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      const ang = Math.atan2(dy, dx);
      let da = Math.abs(ang - notch);
      if (da > Math.PI) da = Math.PI * 2 - da;
      if (d > 0.4 && da < 0.38) continue; // the classic lily-pad notch
      const rim = d > r - 1;
      const onVein = d > 0.6 && Math.abs(Math.sin(ang * 3.5)) < 0.22;
      let glyph;
      if (d < 0.6) glyph = "*";
      else if (rim) glyph = hash3(dx, dy, seed) > 0.5 ? "~" : "=";
      else if (onVein) glyph = veinGlyph(ang);
      else glyph = hash3(dx, dy, seed + 3) > 0.6 ? "·" : " ";
      cells.push({ dx, dy, glyph, kind: rim ? "padRim" : "pad" });
    }
  }
  return cells;
}

function lotusCells() {
  // Hand-placed: tips, petals, golden heart.
  const cells = [];
  const tips = [
    [0, -2, "^"],
    [-2, -1, "("],
    [2, -1, ")"],
    [-2, 1, "("],
    [2, 1, ")"],
  ];
  const petals = [
    [-1, -1, "("],
    [0, -1, "v"],
    [1, -1, ")"],
    [-1, 0, "{"],
    [1, 0, "}"],
    [-1, 1, "("],
    [0, 1, "w"],
    [1, 1, ")"],
  ];
  for (const [dx, dy, g] of tips) cells.push({ dx, dy, glyph: g, kind: "petalTip" });
  for (const [dx, dy, g] of petals) cells.push({ dx, dy, glyph: g, kind: "petal" });
  cells.push({ dx: 0, dy: 0, glyph: "*", kind: "heart" });
  return cells;
}

export class Flora {
  constructor({ x, y, cells, seed }) {
    this.x = x;
    this.y = y;
    this.cells = cells;
    this.seed = seed;
    this.bobAt = -10;
    this.radius = Math.max(...cells.map((c) => Math.hypot(c.dx, c.dy))) + 1;
  }

  bob(now) {
    if (now - this.bobAt > 0.6) this.bobAt = now;
  }

  offset(now, cell, motion) {
    const idle = motion > 0.5 ? Math.sin(now * 0.6 + this.seed) * cell * 0.08 : 0;
    const age = now - this.bobAt;
    const bob = age < 2.5 ? Math.sin(age * 9) * cell * 0.28 * Math.exp(-age * 2.2) : 0;
    return { x: idle * 0.6, y: idle + bob };
  }
}

export function layoutFlora(w, h, cell, exclusion, mobile) {
  const out = [];
  const pads = mobile ? PADS_MOBILE : PADS_DESKTOP;
  const lotuses = mobile ? [] : LOTUS_DESKTOP;

  const clear = (x, y, r) => {
    if (!exclusion) return true;
    const pad = r * cell;
    return !(
      x + pad > exclusion.x &&
      x - pad < exclusion.x + exclusion.w &&
      y + pad > exclusion.y &&
      y - pad < exclusion.y + exclusion.h
    );
  };

  pads.forEach((p, i) => {
    const x = Math.round((p.fx * w) / cell) * cell;
    const y = Math.round((p.fy * h) / cell) * cell;
    if (!clear(x, y, p.r)) return;
    const notch = hash3(i, 1, 9) * Math.PI * 2 - Math.PI;
    const cells = padCells(p.r, notch, i);
    if (p.lotus) {
      // Lotus sits on the pad, nudged off-centre.
      const ox = Math.round(Math.cos(notch + Math.PI) * p.r * 0.3);
      const oy = Math.round(Math.sin(notch + Math.PI) * p.r * 0.3);
      for (const c of lotusCells()) {
        const idx = cells.findIndex((pc) => pc.dx === c.dx + ox && pc.dy === c.dy + oy);
        const placed = { ...c, dx: c.dx + ox, dy: c.dy + oy };
        if (idx >= 0) cells[idx] = placed;
        else cells.push(placed);
      }
    }
    out.push(new Flora({ x, y, cells, seed: i * 1.7 }));
  });

  lotuses.forEach((l, i) => {
    const x = Math.round((l.fx * w) / cell) * cell;
    const y = Math.round((l.fy * h) / cell) * cell;
    if (!clear(x, y, 2.5)) return;
    out.push(new Flora({ x, y, cells: lotusCells(), seed: 20 + i }));
  });

  return out;
}
