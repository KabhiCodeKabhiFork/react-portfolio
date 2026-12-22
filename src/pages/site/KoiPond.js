import React, { useEffect, useRef } from "react";

// Koi drawn as dots on an invisible grid, over a plain background. Each fish carries a sparse halo
// of grey dots that shimmers as it swims. Koi swim straight under plain text; around the card
// blocks the dots fade out over a soft, rounded edge, so a koi dissolves as it passes under one.
//
// How it works: the koi (and their halos) are painted each frame into a tiny canvas with one pixel
// per grid cell. The visible canvas then walks the grid and, cell by cell, draws a dot or nothing.

const CELL = 6; // CSS pixels per grid cell
const FPS = 30; // the dots are deliberately steppy, so 30 frames a second is plenty
// How far the fish move when the page scrolls, relative to the page itself. 1 moves them in step
// with the content; below 1 they lag a little, which reads as water sitting under the page.
const SCROLL_FOLLOW = 0.8;
const FISH = 7;
// grey halo around each koi: how far it reaches (grid cells) and how many of its cells get a dot
const HALO = 2.6;
const HALO_DENSITY = 0.4;
const HALO_MARK = "#010101"; // marks halo cells in the grid canvas; never drawn as a colour
// Blocks the koi fade out under, and how soft that edge is (CSS pixels): fully clear this far
// inside the block, full density this far outside it. Plain text is left off the list, so the
// koi swim straight under headings and paragraphs.
const CLEAR = ".resume, .project, .job, .recs, .skills";
const FADE_IN = 10;
const FADE_OUT = 30;

const THEMES = {
  // moss and persimmon: stone paper, orange and indigo koi
  light: {
    round: false,
    dim: "#bdb6a6",
    koi: { outline: "#8c8573", white: "#fffdf7", orange: "#d06528", blue: "#33507f" },
    fin: { white: "#e7e1d2", orange: "#e9a77c", blue: "#93a3c2" },
  },
  // dusk pond: deep green water, amber and slate-blue koi
  dark: {
    round: true,
    dim: "#4a5c56",
    koi: { outline: "#0b1110", white: "#e8e4d8", orange: "#e08a4a", blue: "#5d7fae" },
    fin: { white: "#9aa59c", orange: "#a0623a", blue: "#3f5c7a" },
  },
};

const SPACING = 1.35;
// body radius from head to tail, in grid cells: a blunt head, widest at the shoulders,
// then a long taper into a narrow tail stem, like a koi seen from above
const BODY = [1.9, 2.5, 2.8, 2.9, 2.9, 2.8, 2.6, 2.4, 2.1, 1.85, 1.6, 1.35, 1.15, 0.95, 0.8, 0.7];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const smooth = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// stable pseudo-random number for a grid cell (and a time step)
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// 4x4 ordered-dither thresholds
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// a filled disc made of whole pixels, one rectangle per row
const disc = (ctx, cx, cy, r) => {
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  const n = Math.ceil(r);
  for (let y = -n; y <= n; y += 1) {
    if (r * r - y * y < 0) continue;
    const w = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(x0 - w, y0 + y, 2 * w + 1, 1);
  }
};

// Koi markings: a base colour plus a few big, off-centre patches that run over several body
// segments, loosely after real varieties (white with orange, white with orange and blue, etc.)
const VARIETIES = [
  { base: "white", patches: ["orange", "orange", "orange"] }, // kohaku: white with orange
  { base: "white", patches: ["orange", "blue", "orange"] }, // white with orange and blue
  { base: "orange", patches: ["blue", "white"] }, // orange with blue
  { base: "blue", patches: ["orange", "white", "orange"] }, // blue with orange
  { base: "white", patches: [], tancho: true }, // tancho: white with one orange spot on the head
];

const markings = () => {
  const v = pick(VARIETIES);
  const patches = [];
  const count = v.patches.length ? Math.floor(rand(2, 5)) : 0;
  for (let k = 0; k < count; k += 1) {
    patches.push({
      color: pick(v.patches),
      from: Math.floor(rand(1, BODY.length - 4)),
      len: Math.floor(rand(2, 5)),
      side: rand(-1, 1), // which flank the patch sits on
    });
  }
  return { base: v.base, patches, tancho: !!v.tancho, fin: v.base === "white" ? pick(["orange", "blue", "white"]) : v.base };
};

const makeFish = (w, h) => {
  const size = rand(0.85, 1.15);
  const x = rand(0, w);
  const y = rand(0, h);
  const heading = rand(0, Math.PI * 2);
  const spine = BODY.map((_, i) => ({
    x: x - Math.cos(heading) * i * SPACING * size,
    y: y - Math.sin(heading) * i * SPACING * size,
  }));
  return {
    spine,
    heading,
    size,
    speed: rand(2.6, 4.2), // grid cells per second: koi glide rather than dart
    phase: rand(0, 100),
    turnA: rand(0.12, 0.28),
    turnB: rand(0.35, 0.6),
    look: markings(),
  };
};

// swim off one edge, come back on the opposite one (the whole body moves, so nothing snaps)
const wrap = (f, w, h) => {
  const head = f.spine[0];
  const m = 24;
  let sx = 0;
  let sy = 0;
  if (head.x < -m) sx = w + 2 * m;
  else if (head.x > w + m) sx = -(w + 2 * m);
  if (head.y < -m) sy = h + 2 * m;
  else if (head.y > h + m) sy = -(h + 2 * m);
  if (sx || sy) f.spine.forEach((p) => { p.x += sx; p.y += sy; });
};

const step = (f, t, dt, w, h) => {
  // wander: two slow sine waves make a heading that drifts but never jitters
  const turn = Math.sin(t * f.turnA + f.phase) * 0.55 + Math.sin(t * f.turnB + f.phase * 1.7) * 0.3;
  f.heading += turn * dt;
  // the tail-beat sways the head side to side; the spine turns that into a travelling wave
  const swim = f.heading + Math.sin(t * 3.2 + f.phase) * 0.28;
  const head = f.spine[0];
  head.x += Math.cos(swim) * f.speed * dt;
  head.y += Math.sin(swim) * f.speed * dt;

  const gap = SPACING * f.size;
  for (let i = 1; i < f.spine.length; i += 1) {
    const a = f.spine[i - 1];
    const b = f.spine[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    b.x = a.x + (dx / d) * gap;
    b.y = a.y + (dy / d) * gap;
  }
  wrap(f, w, h);
};

// paint one koi into the grid-sized canvas, in the theme's colours
const drawFish = (ctx, f, t, theme) => {
  const { spine, size, look } = f;
  const angleAt = (i) => {
    const a = spine[Math.max(0, i - 1)];
    const b = spine[Math.min(spine.length - 1, i + 1)];
    return Math.atan2(a.y - b.y, a.x - b.x);
  };
  const at = (i, angle, dist) => ({
    x: spine[i].x + Math.cos(angle) * dist * size,
    y: spine[i].y + Math.sin(angle) * dist * size,
  });
  const sway = Math.sin(t * 3.2 + f.phase);

  const fins = [];
  // big rounded pectoral fins behind the head, swept back, paddling slowly
  [-1, 1].forEach((side) => {
    const ang = angleAt(3) + side * (2.25 + 0.25 * Math.sin(t * 2.2 + f.phase + side));
    [[2.6, 1.7], [4.0, 1.6], [5.2, 1.15]].forEach(([d, r]) => fins.push({ ...at(3, ang, d), r: r * size }));
  });
  // long tail in two lobes; each step along a lobe lags further behind the tail-beat, so it flows
  const lastI = spine.length - 1;
  const back = angleAt(lastI) + Math.PI;
  [-1, 1].forEach((side) => {
    let x = spine[lastI].x;
    let y = spine[lastI].y;
    [[1.4, 1.5], [1.4, 1.6], [1.3, 1.5], [1.3, 1.3], [1.2, 1.0]].forEach(([d, r], k) => {
      const ang = back + side * (0.32 + 0.07 * k) + sway * 0.18 * (k + 1);
      x += Math.cos(ang) * d * size;
      y += Math.sin(ang) * d * size;
      fins.push({ x, y, r: r * size });
    });
  });

  ctx.fillStyle = HALO_MARK;
  fins.forEach((p) => disc(ctx, p.x, p.y, p.r + HALO));
  spine.forEach((p, i) => disc(ctx, p.x, p.y, BODY[i] * size + HALO));
  ctx.fillStyle = theme.koi.outline;
  fins.forEach((p) => disc(ctx, p.x, p.y, p.r + 1));
  spine.forEach((p, i) => disc(ctx, p.x, p.y, BODY[i] * size + 1));
  ctx.fillStyle = theme.fin[look.fin];
  fins.forEach((p) => disc(ctx, p.x, p.y, p.r));
  ctx.fillStyle = theme.koi[look.base];
  spine.forEach((p, i) => disc(ctx, p.x, p.y, BODY[i] * size));
  look.patches.forEach((pt) => {
    ctx.fillStyle = theme.koi[pt.color];
    for (let i = pt.from; i < Math.min(BODY.length - 1, pt.from + pt.len); i += 1) {
      const r = BODY[i] * size;
      const side = angleAt(i) + Math.PI / 2;
      disc(ctx, spine[i].x + Math.cos(side) * pt.side * r * 0.3, spine[i].y + Math.sin(side) * pt.side * r * 0.3, r * 0.72);
    }
  });
  if (look.tancho) {
    ctx.fillStyle = theme.koi.orange;
    disc(ctx, spine[1].x, spine[1].y, 1.3 * size);
  }
};

// One small pre-drawn image per dot colour and size; stamping these is much faster than
// drawing thousands of circles every frame.
const makeSprites = (theme, dpr) => {
  const cache = new Map();
  return (color, r) => {
    const key = color + r;
    if (cache.has(key)) return cache.get(key);
    const px = Math.ceil(CELL * dpr);
    const c = document.createElement("canvas");
    c.width = px;
    c.height = px;
    const g = c.getContext("2d");
    g.fillStyle = color;
    const rr = r * dpr;
    if (theme.round) {
      g.beginPath();
      g.arc(px / 2, px / 2, rr, 0, Math.PI * 2);
      g.fill();
    } else {
      g.fillRect(Math.round(px / 2 - rr), Math.round(px / 2 - rr), Math.round(2 * rr), Math.round(2 * rr));
    }
    cache.set(key, c);
    return c;
  };
};

export const KoiPond = ({ theme = "light" }) => {
  const ref = useRef(null);
  const themeRef = useRef(theme);
  const redrawRef = useRef(() => {});

  useEffect(() => {
    themeRef.current = theme;
    redrawRef.current();
  }, [theme]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const field = document.createElement("canvas");
    const fctx = field.getContext("2d", { willReadFrequently: true });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0;
    let H = 0;
    let gw = 0;
    let gh = 0;
    let dpr = 1;
    let fish = [];
    let mask = new Float32Array(0);
    let sprites = null;
    let spriteTheme = null;
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let scrollY = window.scrollY;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      const nw = Math.ceil(W / CELL);
      const nh = Math.ceil(H / CELL);
      if (fish.length) fish.forEach((f) => f.spine.forEach((p) => { p.x *= nw / gw; p.y *= nh / gh; }));
      gw = nw;
      gh = nh;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      field.width = gw;
      field.height = gh;
      mask = new Float32Array(gw * gh);
      sprites = null;
      if (!fish.length) fish = Array.from({ length: FISH }, () => makeFish(gw, gh));
    };

    // 1 where dots may show, fading to 0 inside page content, with rounded, feathered corners
    const buildMask = () => {
      mask.fill(1);
      document.querySelectorAll(CLEAR).forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -FADE_OUT || r.top > H + FADE_OUT || r.width === 0) return;
        const x0 = Math.max(0, Math.floor((r.left - FADE_OUT) / CELL));
        const x1 = Math.min(gw - 1, Math.ceil((r.right + FADE_OUT) / CELL));
        const y0 = Math.max(0, Math.floor((r.top - FADE_OUT) / CELL));
        const y1 = Math.min(gh - 1, Math.ceil((r.bottom + FADE_OUT) / CELL));
        for (let y = y0; y <= y1; y += 1) {
          const cy = (y + 0.5) * CELL;
          const dy = Math.max(r.top - cy, cy - r.bottom);
          for (let x = x0; x <= x1; x += 1) {
            const cx = (x + 0.5) * CELL;
            const dx = Math.max(r.left - cx, cx - r.right);
            // signed distance to the rectangle: negative inside, rounded outside the corners
            const d = dx > 0 || dy > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) : Math.max(dx, dy);
            const m = smooth(-FADE_IN, FADE_OUT, d);
            const k = y * gw + x;
            if (m < mask[k]) mask[k] = m;
          }
        }
      });
    };

    const render = (t) => {
      const theme = THEMES[themeRef.current] || THEMES.light;
      if (!sprites || spriteTheme !== theme) {
        sprites = makeSprites(theme, dpr);
        spriteTheme = theme;
      }
      fctx.clearRect(0, 0, gw, gh);
      fish.forEach((f) => drawFish(fctx, f, t, theme));
      const px = fctx.getImageData(0, 0, gw, gh).data;
      buildMask();

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const tick = Math.floor(t * 3);
      const size = CELL * dpr;
      const stamp = (x, y, color, r) => ctx.drawImage(sprites(color, r), Math.round(x * size), Math.round(y * size));
      for (let y = 0; y < gh; y += 1) {
        for (let x = 0; x < gw; x += 1) {
          const k = y * gw + x;
          if (px[k * 4 + 3] === 0) continue; // open water: plain background
          const m = mask[k];
          if (m <= 0.01) continue;
          const r = px[k * 4];
          const g = px[k * 4 + 1];
          const b = px[k * 4 + 2];
          const flick = hash(x, y, tick + ((x + y) & 7));
          if (r === 1 && g === 1 && b === 1) {
            // halo: a sparse, shimmering ring of grey dots around the fish
            if (flick < HALO_DENSITY * m) stamp(x, y, theme.dim, theme.round ? CELL * 0.3 : CELL * 0.34);
            continue;
          }
          // koi dot; it thins out (disintegrates) where it swims under content
          if (flick > m) continue;
          const bayer = BAYER[(y & 3) * 4 + (x & 3)];
          if (bayer < 0.12) stamp(x, y, theme.dim, CELL * 0.34);
          else stamp(x, y, `rgb(${r},${g},${b})`, theme.round ? CELL * 0.44 : CELL * 0.42);
        }
      }
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (now - lastDraw < 1000 / FPS) return;
      lastDraw = now;
      const dt = Math.min(0.08, (now - last) / 1000); // cap the step after a background tab
      last = now;
      const t = now / 1000;
      fish.forEach((f) => step(f, t, dt, gw, gh));
      render(t);
    };

    // carry the fish along with the page: scrolling down drifts them up, and they wrap round
    const onScroll = () => {
      // a menu link can jump thousands of pixels; only the remainder within one pond height matters
      const dy = (((window.scrollY - scrollY) * SCROLL_FOLLOW) / CELL) % (gh + 48);
      scrollY = window.scrollY;
      fish.forEach((f) => {
        f.spine.forEach((p) => { p.y -= dy; });
        wrap(f, gw, gh);
      });
      if (still) render(0);
    };

    const onResize = () => {
      resize();
      render(still ? 0 : performance.now() / 1000);
    };

    resize();
    redrawRef.current = () => render(still ? 0 : performance.now() / 1000);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (still) render(0);
    else raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      redrawRef.current = () => {};
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <canvas ref={ref} className="koi" aria-hidden="true" />;
};
