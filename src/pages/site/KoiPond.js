import React, { useEffect, useRef } from "react";

// Pixel-art koi drifting behind the page. The canvas is drawn at a fraction of the screen's
// resolution and stretched with `image-rendering: pixelated`, so every fish is made of chunky
// square pixels. Each fish is a chain of spine points that follow the head, which gives the
// body its swimming wave without any sprite sheets.

const PIXEL = 5; // CSS pixels per canvas pixel: bigger = chunkier
// How far the fish move when the page scrolls, relative to the page itself. 1 moves them in step
// with the content; below 1 they lag a little, which reads as water sitting under the page.
const SCROLL_FOLLOW = 0.8;
const FISH = 7;
const SPACING = 1.35;
// body radius from head to tail, in canvas pixels: a blunt head, widest at the shoulders,
// then a long taper into a narrow tail stem, like a koi seen from above
const BODY = [1.9, 2.5, 2.8, 2.9, 2.9, 2.8, 2.6, 2.4, 2.1, 1.85, 1.6, 1.35, 1.15, 0.95, 0.8, 0.7];

const COLORS = {
  outline: "#6f7fb6",
  white: "#ffffff",
  orange: "#f2761d",
  blue: "#2457d6",
  eye: "#1d2440",
};
// fins are thin and see-through on real koi, so they get a paler version of the fish's main colour
const FIN = { orange: "#fbc59a", blue: "#a9bff2", white: "#e9eefb" };

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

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
  return { base: v.base, patches, tancho: !!v.tancho, fin: FIN[v.base === "white" ? pick(["orange", "blue", "white"]) : v.base] };
};

const makeFish = (w, h) => {
  const size = rand(0.8, 1.25);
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
    speed: rand(3.5, 6) / size, // canvas pixels per second: koi glide rather than dart
    phase: rand(0, 100),
    turnA: rand(0.12, 0.28),
    turnB: rand(0.35, 0.6),
    look: markings(),
  };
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

// swim off one edge, come back on the opposite one (the whole body moves, so nothing snaps)
const wrap = (f, w, h) => {
  const head = f.spine[0];
  const m = 40;
  let sx = 0;
  let sy = 0;
  if (head.x < -m) sx = w + 2 * m;
  else if (head.x > w + m) sx = -(w + 2 * m);
  if (head.y < -m) sy = h + 2 * m;
  else if (head.y > h + m) sy = -(h + 2 * m);
  if (sx || sy) f.spine.forEach((p) => { p.x += sx; p.y += sy; });
};

const drawFish = (ctx, f, t) => {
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

  // Fins, drawn first so the body sits on top of their roots.
  const fins = [];
  // big rounded pectoral fins behind the head, swept back, paddling slowly
  [-1, 1].forEach((side) => {
    const flap = 0.25 * Math.sin(t * 2.2 + f.phase + side);
    const ang = angleAt(3) + side * (2.25 + flap);
    [[2.6, 1.7], [4.0, 1.6], [5.2, 1.15]].forEach(([d, r]) => fins.push({ ...at(3, ang, d), r: r * size }));
  });
  // small pelvic fins mid-body
  [-1, 1].forEach((side) => {
    const ang = angleAt(8) + side * 2.5;
    [[2.0, 1.0], [3.0, 0.8]].forEach(([d, r]) => fins.push({ ...at(8, ang, d), r: r * size }));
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

  // outlines first, then fills, so every shape gets a one-pixel rim
  ctx.fillStyle = COLORS.outline;
  fins.forEach((p) => disc(ctx, p.x, p.y, p.r + 1));
  spine.forEach((p, i) => disc(ctx, p.x, p.y, BODY[i] * size + 1));

  ctx.fillStyle = look.fin;
  fins.forEach((p) => disc(ctx, p.x, p.y, p.r));

  ctx.fillStyle = COLORS[look.base];
  spine.forEach((p, i) => disc(ctx, p.x, p.y, BODY[i] * size));

  // patches: offset to one flank and kept inside the body outline
  look.patches.forEach((pt) => {
    ctx.fillStyle = COLORS[pt.color];
    for (let i = pt.from; i < Math.min(BODY.length - 1, pt.from + pt.len); i += 1) {
      const r = BODY[i] * size;
      const side = angleAt(i) + Math.PI / 2;
      disc(ctx, spine[i].x + Math.cos(side) * pt.side * r * 0.3, spine[i].y + Math.sin(side) * pt.side * r * 0.3, r * 0.72);
    }
  });
  if (look.tancho) {
    ctx.fillStyle = COLORS.orange;
    disc(ctx, spine[1].x, spine[1].y, 1.3 * size);
  }

  // eyes on the sides of the head
  const ha = angleAt(0);
  ctx.fillStyle = COLORS.eye;
  [-1, 1].forEach((side) => {
    const e = at(0, ha + side * 1.2, 1.7);
    ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
  });
};

export const KoiPond = () => {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let fish = [];
    let raf = 0;
    let last = performance.now();
    let scrollY = window.scrollY;

    const resize = () => {
      const nw = Math.ceil(window.innerWidth / PIXEL);
      const nh = Math.ceil(window.innerHeight / PIXEL);
      if (fish.length) {
        // keep fish where they are, proportionally, instead of respawning them
        fish.forEach((f) => f.spine.forEach((p) => { p.x *= nw / w; p.y *= nh / h; }));
      }
      w = nw;
      h = nh;
      canvas.width = w;
      canvas.height = h;
      ctx.imageSmoothingEnabled = false;
      if (!fish.length) fish = Array.from({ length: FISH }, () => makeFish(w, h));
      // resizing a canvas clears it; with motion off nothing else would redraw the still fish
      if (still) frame(performance.now());
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); // cap the step after a background tab
      last = now;
      const t = now / 1000;
      ctx.clearRect(0, 0, w, h);
      fish.forEach((f) => {
        if (!still) step(f, t, dt, w, h);
        drawFish(ctx, f, still ? 0 : t);
      });
      if (!still) raf = requestAnimationFrame(frame);
    };

    // carry the fish along with the page: scrolling down drifts them up, and they wrap round
    const onScroll = () => {
      // a menu link can jump thousands of pixels; only the remainder within one pond height matters
      const dy = (((window.scrollY - scrollY) * SCROLL_FOLLOW) / PIXEL) % (h + 48);
      scrollY = window.scrollY;
      fish.forEach((f) => {
        f.spine.forEach((p) => { p.y -= dy; });
        wrap(f, w, h);
      });
      if (still) frame(performance.now());
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    if (!still) raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return <canvas ref={ref} className="koi" aria-hidden="true" />;
};
