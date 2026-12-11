// Shared glyph sets, colours and a tile cache for the ASCII pond.

export const KOI_COLORS = {
  red: { bg: "#D9381E", fg: "#7A1606" },
  gold: { bg: "#E2A72E", fg: "#87560A" },
  goldPale: { bg: "#F0CC6A", fg: "#9A6E10" },
  black: { bg: "#1D1D1F", fg: "#77777C" },
  white: { bg: "#F4F1EA", fg: "#A39C8E" },
  // On the beige day pond pure white disappears, so use a soft stone grey.
  whiteDay: { bg: "#D8D0BE", fg: "#6E675A" },
};

export const FLORA_COLORS = {
  night: {
    pad: { bg: "#6F8A47", fg: "#2F4A1F" },
    padRim: { bg: "#5C7838", fg: "#24391A" },
    petal: { bg: "#E9A0B0", fg: "#9E4A5E" },
    petalTip: { bg: "#F6CBD3", fg: "#C07686" },
    heart: { bg: "#F2C65A", fg: "#9A6E10" },
  },
  day: {
    pad: { bg: "#839958", fg: "#3F5A2A" },
    padRim: { bg: "#6F8746", fg: "#304A20" },
    petal: { bg: "#E39AAA", fg: "#93404F" },
    petalTip: { bg: "#F2BFC9", fg: "#B5677A" },
    heart: { bg: "#EFBE4A", fg: "#8A5F08" },
  },
};

export const THEME_COLORS = {
  night: {
    bg: "#0A3323",
    grid: "rgba(247,244,213,0.055)",
    rippleTint: "247,244,213",
    sparkle: "#F7F4D5",
    heart: "#F07D98",
    bubble: "rgba(247,244,213,0.75)",
  },
  day: {
    bg: "#F7F4D5",
    grid: "rgba(10,51,35,0.07)",
    rippleTint: "16,86,102",
    sparkle: "#105666",
    heart: "#D94F70",
    bubble: "rgba(16,86,102,0.6)",
  },
};

export const BODY_CORE = "Z%X#@Z%X";
export const BODY_MID = "xz%+oXz*";
export const BODY_EDGE = ";:*'+;:.";
export const FIN = ".:'`,:'.";
export const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@$Zxzo~;:";

// Small deterministic hash -> [0, 1).
export function hash3(a, b, c) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function pick(str, r) {
  return str[Math.floor(r * str.length) % str.length];
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-renders each (glyph, fg, bg) tile once; drawing is then a single drawImage.
export class TileCache {
  constructor() {
    this.cache = new Map();
    this.cell = 16;
    this.dpr = 1;
  }

  configure(cell, dpr) {
    if (cell !== this.cell || dpr !== this.dpr) {
      this.cell = cell;
      this.dpr = dpr;
      this.cache.clear();
    }
  }

  get(glyph, fg, bg) {
    const key = glyph + "|" + fg + "|" + bg;
    let tile = this.cache.get(key);
    if (tile) return tile;

    const px = Math.ceil(this.cell * this.dpr);
    tile = document.createElement("canvas");
    tile.width = px;
    tile.height = px;
    const ctx = tile.getContext("2d");
    const inset = Math.max(1, px * 0.06);
    const r = px * 0.2;
    if (bg) {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(inset, inset, px - inset * 2, px - inset * 2, r);
      ctx.fill();
    }
    if (glyph && glyph !== " ") {
      ctx.fillStyle = fg;
      ctx.font = `600 ${Math.round(px * 0.66)}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(glyph, px / 2, px / 2 + px * 0.04);
    }
    this.cache.set(key, tile);
    return tile;
  }
}
