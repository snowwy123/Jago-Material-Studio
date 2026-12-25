// SPDX-License-Identifier: MIT
// Second drawing of ten finishes, used by finishes marked make: 2. Older projects keep the first drawing.
// Also: materials that move as themselves, light that sweeps over a surface, and the weather controls.
const NaturalFinish = (() => {
  const E = MaterialEngine, W = MaterialWorkshop, S = NaturalSurface, C = E.clamp, T = Math.PI * 2, { layers, grid, step, hash } = S, mod = (v, n) => ((v % n) + n) % n;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const pixels = (c) => c.getContext('2d').getImageData(0, 0, c.width, c.width);
  // A blur that wraps, so full tiles stay seamless.
  function soft(c, r) {
    const n = c.width, out = E.canvas(n), x = out.getContext('2d'); r = Math.max(0.3, r);
    const pad = Math.ceil(r * 3) + 2, big = E.canvas(n + pad * 2), g = big.getContext('2d');
    for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) g.drawImage(c, pad + dx, pad + dy);
    x.filter = 'blur(' + r + 'px)'; x.drawImage(big, -pad, -pad); x.filter = 'none'; return out;
  }
  const tones = (d) => { const f = new Float32Array(d.length / 4); for (let i = 0; i < f.length; i++) f[i] = (d[i * 4] * 0.2126 + d[i * 4 + 1] * 0.7152 + d[i * 4 + 2] * 0.0722) / 255; return f; };
  // Whole-number waves nearest to an angle keep lines joined at the tile edge.
  const heading = (count, degrees) => { const a = (degrees * Math.PI) / 180; return [Math.round(Math.cos(a) * count), Math.round(Math.sin(a) * count)]; };
  const make = {
    grain({ d, n, p, a, s }) {
      const size = C((p.density ?? 96) / 256, 0.03, 1), cells = Math.max(12, size * n * 0.62), one = layers(cells, cells, 2, s), clump = layers(cells / 7, cells / 7, 2, s + 5), hue = (p.colour || 0) > 0.5 ? [one, layers(cells, cells, 2, s + 7), layers(cells, cells, 2, s + 14)] : null, k = a * (p.contrast ?? 1) * 62;
      return (i, u, v) => { const lum = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, mid = 0.45 + 0.55 * Math.sin(C(lum, 0.08, 0.92) * Math.PI), g = one(u, v) + (hash((u * n) | 0, (v * n) | 0, s) - 0.5) * 0.7 * size + clump(u, v) * 0.25; for (let q = 0; q < 3; q++) d[i + q] += (hue ? hue[q](u, v) : g) * k * mid; };
    },
    engrave({ d, n, p, a, s }) {
      const count = p.lines || 40, [kx, ky] = heading(count, p.angle ?? 45), [cx, cy] = heading(count, (p.angle ?? 45) + 68), wob = layers(9, 9, 2, s), press = layers(26, 26, 2, s + 3), light = tones(d), wide = 0.5 + (p.width ?? 0.25) * 1.6;
      const px = (T * Math.hypot(kx, ky)) / n, line = (w, thick) => C((thick - Math.abs(Math.sin(w / 2)) * 1) / Math.max(0.05, px * 0.9) + 0.5);
      return (i, u, v) => {
        const dark = 1 - light[i / 4], b = wob(u, v) * 0.55, h = press(u, v) * 0.07, one = line((u * kx + v * ky) * T + b, C(dark * wide * 0.86 + h * dark, 0, 0.97)), two = dark > 0.42 ? line((u * cx + v * cy) * T + b * 1.2, C((dark - 0.42) * wide * 1.1 + h, 0, 0.9)) : 0, ink = Math.max(one, two);
        for (let q = 0; q < 3; q++) d[i + q] += (([244, 238, 224][q] * (0.93 + light[i / 4] * 0.07)) * (1 - ink) + (d[i + q] * 0.26 + [16, 16, 20][q]) * ink - d[i + q]) * a;
      };
    },
    stipple({ d, n, p, a, s }) {
      const count = Math.max(8, Math.round((p.dots || 80) * 1.1)), light = tones(d), gain = p.contrast ?? 1, aa = (count / n) * 0.9;
      return (i, u, v) => {
        const x = u * count, y = v * count, ix = Math.floor(x), iy = Math.floor(y); let ink = 0;
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const gx = mod(ix + k, count), gy = mod(iy + j, count), sx = 0.5 + (hash(gx, gy, s) - 0.5) * 0.62, sy = 0.5 + (hash(gx, gy, s + 9) - 0.5) * 0.62, px = mod(Math.floor(((ix + k + sx) / count) * n), n), py = mod(Math.floor(((iy + j + sy) / count) * n), n), dark = C((1 - light[py * n + px] - 0.06) * (0.6 + gain * 0.55)), r = Math.sqrt(dark) * 0.67 * (0.88 + hash(gx, gy, s + 13) * 0.24), at = Math.sqrt((x - ix - k - sx) ** 2 + (y - iy - j - sy) ** 2); if (dark > 0.02) ink = Math.max(ink, C((r - at) / aa + 0.5)); }
        for (let q = 0; q < 3; q++) d[i + q] += ([246, 241, 229][q] * (1 - ink) + (d[i + q] * 0.3 + [15, 15, 19][q]) * ink - d[i + q]) * a;
      };
    },
    contour({ c, d, n, p, a, s }) {
      // Rings follow light and dark, and echo inwards from an outline, so flat lettering is drawn rather than wiped.
      const far = pixels(soft(c, n * 0.028)).data, close = pixels(soft(c, Math.max(0.8, n * 0.0025))).data, shade = pixels(soft(c, n * 0.012)).data, F = new Float32Array(n * n); let open = false;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { open = true; break; }
      // Quiet pictures are stretched first, so a pale one still gets its share of lines.
      const seen = []; for (let k = 0; k < d.length; k += 4 * 37) if (d[k + 3] > 200) seen.push((shade[k] * 0.3 + shade[k + 1] * 0.59 + shade[k + 2] * 0.11) / 255); seen.sort((x, y) => x - y);
      const dim = seen[(seen.length * 0.02) | 0] || 0, range = (seen[(seen.length * 0.98) | 0] || 1) - dim, gain = range > 0.03 ? Math.min(6, 0.95 / range) : 0;
      const count = p.lines || 8, wide = (p.width ?? 0.1) * 9, ink0 = layers(20, 20, 2, s);
      for (let i = 0; i < n * n; i++) { const k = i * 4; F[i] = ((shade[k] * 0.3 + shade[k + 1] * 0.59 + shade[k + 2] * 0.11) / 255 - dim) * gain + (open ? (far[k + 3] / 255) * 0.8 : 0); }
      return (i, u, v, x, y) => {
        const o = i / 4, r = y * n, gx = (F[r + ((x + 1) % n)] - F[r + ((x + n - 1) % n)]) / 2, gy = (F[((y + 1) % n) * n + x] - F[((y + n - 1) % n) * n + x]) / 2, slope = Math.sqrt(gx * gx + gy * gy) * count, level = F[o] * count, off = Math.abs(level - Math.round(level)), px = n / 512, w = wide * px * (1 + ink0(u, v) * 0.35);
        const ring = slope > 0.004 ? C(w * 0.75 + 0.5 - off / slope) * C(slope * 90 / px) : 0, edge = open ? C((250 - close[i + 3]) / 70) : 0, ink = Math.max(ring, edge);
        for (let q = 0; q < 3; q++) d[i + q] += ([245, 240, 228][q] * 0.86 * (1 - ink) + d[i + q] * 0.14 * (1 - ink) + (d[i + q] * 0.34 + [14, 14, 18][q]) * ink - d[i + q]) * a;
      };
    },
    inkspread({ c, d, n, p, a, s }) {
      // Ink creeps into the paper's fibres, pools at its rim and settles unevenly inside.
      const r = n * (0.003 + (p.spread ?? 0.4) * 0.014) * (0.4 + a * 0.6), wideArt = soft(c, r), b = pixels(wideArt).data, inner = pixels(soft(c, r * 1.5)).data, rag = layers(38, 38, 4, s), fibre = grid(130, 60, s + 5), pool = layers(6, 6, 4, s + 9), q0 = p.irregularity ?? 0.5; let open = false;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { open = true; break; }
      return (i, u, v) => {
        const at = b[i + 3] / 255, rough = (rag(u, v) * 0.17 + fibre(u, v) * 0.09) * q0, grown = open ? step(0.3, 0.42, at + rough - (0.12 - 0.05 * a)) : 1, had = d[i + 3] / 255, cover = Math.max(had, grown), rim = open ? (1 - step(0.5, 0.86, inner[i + 3] / 255 + rough * 0.5)) * grown : 0;
        const wash = 1 + (pool(u, v) * 0.2 - rim * 0.42) * a, share = had > 0.6 ? 1 - a * 0.35 : 0;
        for (let q = 0; q < 3; q++) { const from = d[i + q] * share + b[i + q] * (1 - share); d[i + q] = from * wash + (wash > 1 ? (255 - from) * (wash - 1) * 0.6 : 0); }
        d[i + 3] = cover * 255;
      };
    },
    stamp({ c, d, n, p, a, s }) {
      const gaps = p.gaps ?? 0.4, press = p.pressure ?? 0.4, tooth = layers(95, 95, 3, s), blot = layers(22, 22, 4, s + 5), lean = layers(2, 2, 3, s + 9), rim = pixels(soft(c, n * 0.007)).data; let open = false;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { open = true; break; }
      return (i, u, v) => {
        const weight = 1 - press * (0.35 + lean(u, v) * 0.6), t = tooth(u, v) * 0.62 + blot(u, v) * 0.55, miss = step(0.62 - gaps * 0.72, 0.84 - gaps * 0.6, t + (1 - weight) * 0.55) * a, edge = open ? C((252 - rim[i + 3]) / 120) * d[i + 3] / 255 : 0, thin = C((1 - weight) * 0.42 + blot(v, u) * 0.06) * a;
        for (let q = 0; q < 3; q++) { d[i + q] = d[i + q] * (1 - edge * 0.2 * a); d[i + q] += (255 - d[i + q]) * thin * 0.35; }
        d[i + 3] *= 1 - miss * (1 - edge * 0.55);
      };
    },
    fabricwear({ d, n, p, a, s }) {
      const count = Math.max(8, Math.round((p.threads || 48) / 2) * 2), wear = p.wear ?? 0.4, patch = layers(5, 5, 5, s), wx = grid(count, 6, s + 5), wy = grid(6, count, s + 7), nub = layers(60, 60, 2, s + 9);
      return (i, u, v) => {
        const x = u * count + wy(u, v) * 0.16, y = v * count + wx(u, v) * 0.16, ix = Math.floor(x), iy = Math.floor(y), up = mod(ix + iy, 2) === 0, across = (up ? x - ix : y - iy) - 0.5, along = (up ? y - iy : x - ix) - 0.5, top = Math.sqrt(C(1 - across * across * 4)) * (0.55 + 0.45 * Math.cos(along * Math.PI)), rub = patch(u, v) * 0.55 + nub(u, v) * 0.3 + (up ? wx(u, v) : wy(u, v)) * 0.25;
        const lost = step(0.5, 0.95, rub + top * 0.62 + wear * 1.15 - 0.62) * a, deep = (1 - top) * a * 0.3;
        for (let q = 0; q < 3; q++) d[i + q] *= 1 - deep; d[i + 3] *= 1 - lost * 0.94;
      };
    },
    goldleaf({ d, n, p, a, s, tint, ch, mark }) {
      // Square sheets laid by hand: overlaps, torn seams, fine wrinkles and cracks that show the ground.
      const count = Math.round(p.sheetSize || 6), cover = p.coverage ?? 0.65, crinkle = p.crinkle ?? 0.45, breaks = p.breaks ?? 0.25, wx = layers(7, 7, 4, s + 3), wy = layers(7, 7, 4, s + 4), worn = layers(4, 4, 6, s + 5, 0.6), crease = layers(9, 9, 3, s + 7), crease2 = layers(16, 12, 3, s + 8), crack = layers(11, 11, 4, s + 11), fine = layers(80, 80, 2, s + 13), glow = layers(3, 3, 2, s + 17);
      return (i, u, v) => {
        const x = u * count + wx(u, v) * 0.07, y = v * count + wy(u, v) * 0.07, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, id = hash(mod(ix, count), mod(iy, count), s), seam = Math.min(fx, 1 - fx, fy, 1 - fy), w = worn(u, v), split = C(1 - Math.abs(crack(u, v)) * 26) * step(0.15 - breaks * 0.6, 0.6 - breaks * 0.6, w * 0.6 + 0.1), torn = (0.05 - seam) * 4.5 * breaks;
        const edge = 0.92 - cover * 1.5, leaf = step(edge - 0.03, edge + 0.03, w * 0.75 + (id - 0.5) * 0.28 - Math.max(0, torn) + fine(u, v) * 0.03) * (1 - split * C(breaks * 2.4)) * a * mark(i), k1 = crease(u, v), k2 = crease2(u, v), fold = (C(1 - Math.abs(k1) * 9) - C(1 - Math.abs(k1 - 0.09) * 9) + (C(1 - Math.abs(k2) * 11) - C(1 - Math.abs(k2 - 0.08) * 11)) * 0.7) * crinkle, lap = C((0.035 - Math.min(fx, fy)) * 60) * 0.12;
        const shade = 1 + (id - 0.5) * 0.12 + glow(u, v) * 0.13 + fold * 0.3 + lap + fine(u, v) * 0.03;
        for (let q = 0; q < 3; q++) { const o = d[i + q]; d[i + q] = ch === 'colour' ? o * (1 - leaf) + (tint[q] * Math.min(1, shade) + (255 - tint[q]) * C(shade - 1) * 0.9) * leaf : ch === 'metallic' ? o * (1 - leaf) + 255 * leaf : ch === 'roughness' ? o * (1 - leaf) + (46 + Math.abs(fold) * 70 + fine(u, v) * 9) * leaf : C(o / 255 + leaf * (0.03 + lap * 0.06 + fold * 0.03)) * 255; }
      };
    },
    patina({ d, n, p, a, s, tint, ch, mark, rim }) {
      const spread = p.spread ?? 0.5, pits = p.pits ?? 0.4, bias = p.edgeBias ?? 0.65, wx = layers(4, 4, 3, s + 3), wy = layers(4, 4, 3, s + 4), body = layers(4, 4, 6, s + 5, 0.6), powder = layers(26, 26, 4, s + 7), fine = layers(100, 100, 2, s + 9), hole = grid(85, 85, s + 11), run = layers(30, 2, 3, s + 13), dark = [tint[0] * 0.42, tint[1] * 0.6, tint[2] * 0.62], pale = tint.map((q) => q + (235 - q) * 0.42);
      return (i, u, v) => {
        const f = body(u + wx(u, v) * 0.05, v + wy(u, v) * 0.05) * 0.75 + run(u, v) * 0.12 + fine(u, v) * 0.05 + rim(i) * bias * 0.55 - (0.62 - spread * 1.15), k = step(0, 0.09, f) * a * mark(i), halo = step(-0.2, 0, f) * (1 - step(0, 0.09, f)) * a * mark(i), m = powder(u, v) * 0.5 + 0.5, thick = step(0.05, 0.6, f), pit = step(0.42, 0.7, hole(u, v)) * pits * k, bright = C(0.25 + m * 0.75 - thick * 0.25 + fine(u, v) * 0.16);
        for (let q = 0; q < 3; q++) { const o = d[i + q]; d[i + q] = ch === 'colour' ? (o * (1 - halo * 0.34)) * (1 - k) + (dark[q] * (1 - bright) + pale[q] * bright) * (1 - pit * 0.5) * k : ch === 'metallic' ? o * (1 - k) : ch === 'roughness' ? o * (1 - k) + (222 + fine(u, v) * 14) * k + halo * 30 : C(o / 255 + k * (0.02 + m * 0.045) - pit * 0.11) * 255; }
      };
    },
    dust({ d, n, p, a, s, tint, time }) {
      const count = Math.round((p.density || 45) * 0.8), size = Math.max(1 / n, (p.size ?? 0.006) * 0.75) * count, drift = (p.drift ?? 0.3) * 0.9, set = (count, s, big) => (u, v) => {
        const x = u * count, y = v * count, ix = Math.floor(x), iy = Math.floor(y); let t = 0;
        for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const gx = mod(ix + k, count), gy = mod(iy + j, count), r = hash(gx, gy, s); if (r > 0.55) continue; const ph = hash(gx, gy, s + 3) * T, far = Math.sin(ph * 3 + time) * 0.35 * drift, sx = hash(gx, gy, s + 5) + Math.cos(ph + time) * 0.4 * drift, sy = hash(gx, gy, s + 7) + Math.sin(ph + time) * 0.4 * drift + far * 0.3, own = big * (0.35 + hash(gx, gy, s + 9) ** 3 * 1.6), dx = x - ix - k - sx, dy = y - iy - j - sy, tw = 0.55 + 0.45 * Math.sin(ph + time * 2); t = Math.max(t, C((own - Math.sqrt(dx * dx + dy * dy)) / (own * 0.55 + 0.02)) * (0.6 + r * 0.7) * tw); }
        return t;
      };
      const near = set(count, s, size), tiny = set(Math.round(count * 2.3), s + 31, size * 0.9);
      return (i, u, v) => { const t = Math.max(near(u, v), tiny(u, v) * 0.55) * a; for (let q = 0; q < 3; q++) d[i + q] += (tint[q] - d[i + q]) * t; };
    },
    glow({ c, d, n, p, a, tint, time }) {
      const spread = p.spread ?? 0.4, pulse = 1 + Math.sin(time) * (p.pulse ?? 0.25) * 0.8, one = pixels(soft(c, n * (0.008 + spread * 0.03))).data, two = pixels(soft(c, n * (0.02 + spread * 0.09))).data, k = a * pulse;
      return (i) => {
        const had = d[i + 3] / 255, lum = (one[i] * 0.3 + one[i + 1] * 0.59 + one[i + 2] * 0.11) / 255, halo = C((one[i + 3] / 255) * 0.75 + (two[i + 3] / 255) * 0.7) * k * (1 - had), bloom = C(lum * lum * 0.75 + 0.06) * k * had;
        for (let q = 0; q < 3; q++) { const lit = 255 - (255 - d[i + q]) * (1 - (tint[q] / 255) * bloom); d[i + q] = had + halo > 0 ? (lit * had + (tint[q] * 0.7 + two[i + q] * 0.3) * halo) / (had + halo) : 0; }
        d[i + 3] = C(had + halo) * 255;
      };
    }
  };
  make.bleed = make.inkspread; make.distress = make.stamp;
  // Finishes that reach beyond the artwork's own outline.
  const spill = ['inkspread', 'bleed', 'glow'], mapped = ['goldleaf', 'patina'], colours = { goldleaf: '#d7ae57', patina: '#568b78', dust: '#eee1bd', glow: '#ffe9ac' };
  const before = W.process;
  W.process = async function (c, e, seed, channel = 'colour', ...rest) {
    if (e.make !== 2 || !make[e.kind]) return before(c, e, seed, channel, ...rest);
    if (channel !== 'colour' && !mapped.includes(e.kind)) return before(c, e, seed, channel, ...rest);
    const n = c.width, out = E.canvas(n), ctx = out.getContext('2d'); ctx.drawImage(c, 0, 0);
    const image = ctx.getImageData(0, 0, n, n), d = image.data, guide = e.markSource ? pixels(await W.input(e.markSource, n)).data : null, edge = e.kind === 'patina' ? pixels(soft(c, n * 0.012)).data : null, params = Object.fromEntries((W.effectControls[e.kind] || []).map(([k, , , , def]) => [k, def]));
    const at = make[e.kind]({ c, d, n, p: { ...params, ...(e.params || {}) }, a: C(e.amount), s: E.seed(seed + e.kind), tint: rgb(e.colour || colours[e.kind] || '#ffffff'), time: e.phase || 0, ch: channel, mark: guide ? (i) => guide[i + 3] / 255 : () => 1, rim: edge ? (i) => 1 - edge[i + 3] / 255 : () => 0 }), beyond = spill.includes(e.kind);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; if (d[i + 3] || beyond) at(i, x / n, y / n, x, y); }
    ctx.putImageData(image, 0, 0); return out;
  };
  // Marks finishes made from now on; finishes already in a project are left alone.
  const fresh = (l) => { for (const e of l.effects || []) if (make[e.kind] && e.make === undefined) e.make = 2; return l; };

  /* ---------- Light that travels over a surface ---------- */
  function sweep(colour, height, rough, metal, m, turn) {
    const n = colour.width, out = E.canvas(n), ctx = out.getContext('2d'); ctx.drawImage(colour, 0, 0);
    const image = ctx.getImageData(0, 0, n, n), d = image.data, h = pixels(height).data, r = pixels(rough).data, k = pixels(metal).data, a = turn * T, lx = Math.cos(a) * 0.62, ly = Math.sin(a) * 0.62, lz = 0.78, hx = lx, hy = ly, hz = lz + 1, hl = 1 / Math.sqrt(hx * hx + hy * hy + hz * hz), deep = 5 * (n / 512), amount = m.amount ?? 0.4;
    const at = (x, y) => h[(((y + n) % n) * n + ((x + n) % n)) * 4] / 255;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4; if (!d[i + 3]) continue;
      let gx = (at(x - 1, y) - at(x + 1, y)) * deep, gy = (at(x, y - 1) - at(x, y + 1)) * deep; const w = 1 / Math.sqrt(gx * gx + gy * gy + 1); gx *= w; gy *= w;
      const face = gx * lx + gy * ly + w * lz, rr = r[i] / 255, mm = k[i] / 255, shine = Math.max(0, (gx * hx + gy * hy + w * hz) * hl), tight = 4 + (1 - rr) ** 2 * 60;
      // A broad band crosses once per loop, so even smooth sheets show the light passing.
      const u = x / n - 0.5, v = y / n - 0.5, band = Math.exp(-(((u * Math.cos(0.5) + v * Math.sin(0.5) - Math.sin(a) * 0.75) * (3.2 + (1 - rr) * 5)) ** 2)), gloss = (1 - rr) * (0.35 + mm * 0.65), spec = (shine ** tight * 0.55 + band * 0.75) * gloss * amount * 1.5, body = 1 + (face - lz) * amount * (1.5 - mm * 0.5);
      for (let q = 0; q < 3; q++) { const lit = d[i + q] * body, tint = 255 * (1 - mm) + (d[i + q] * 1.25 + 60) * mm; d[i + q] = lit + (tint - lit * 0.4) * spec; }
    }
    ctx.putImageData(image, 0, 0); return out;
  }
  const flowing = (l) => l.motion?.kind === 'flow' && l.source.make === 2 && S.flows.includes(l.source.kind);
  // Where in the loop this moment falls, following the layer's own repeats, direction and offset.
  const turn = (m, time, seconds) => { const t = ((time / seconds) * (m.repeats || 1) + (m.offset || 0)) * (m.reverse ? -1 : 1); return ((t % 1) + 1) % 1; };
  return { make, kinds: Object.keys(make), fresh, sweep, flowing, turn };
})();

/* ---------- Ready-made weathered materials ---------- */
{
  const made = [
    ['Mossy garden path', 'brick', '#5d564a', '#b0603f', { bond: 3, rows: 10, aspect: 2, mortar: 0.05, chips: 0.6 }, { growth: 0.5, dirt: 0.35 }],
    ['Rain-streaked wall', 'brick', '#a79f8c', '#a65a3b', { rows: 8, chips: 0.5 }, { rain: 0.85, dirt: 0.3, wear: 0.25 }],
    ['Slate under snow', 'stone', '#2b3640', '#8f9ca0', { cells: 6 }, { growth: 0.62, growthColour: '#eef3f7' }],
    ['Lichen on granite', 'stone', '#474a4e', '#a9aaa8', { cells: 3, cracks: 0.02, flecks: 1, chips: 0.6 }, { growth: 0.42, growthColour: '#c2b26a', wear: 0.2 }],
    ['Clear shallow sea', 'water', '#0f6f86', '#c8f0df', { ripples: 5, caustics: 1, cross: 0.7, turbulence: 0.6, foam: 0 }, undefined]
  ];
  const plain = (kind) => { const m = NaturalSurface.more[kind]; return [m[0], kind, m[1], m[2], {}, undefined, m[3]]; };
  made.push(plain('concrete'), ['Board-marked concrete', 'concrete', '#4d4d4a', '#b9b6ab', { slabs: 5, holes: 0.5 }, { rain: 0.4 }], plain('paint'), ['Old harbour door', 'paint', '#4b3626', '#2f6687', { coverage: 0.5, undercoat: 0.6, flakes: 6 }, { dirt: 0.3 }, '#e6d8b4'], ['Rusting blue metal', 'paint', '#6b3517', '#3f7fa6', { ground: 1, coverage: 0.66, undercoat: 0.15, brush: 0.1 }, { rain: 0.45 }, '#d8d2c4'], plain('terrazzo'), plain('endgrain'), ['Butcher block', 'endgrain', '#6b4526', '#d9b27e', { slabs: 5, rings: 22, offcentre: 1, splits: 0.1 }], plain('fur'), ['Leopard fur', 'fur', '#8a5a26', '#edc583', { spots: 1, length: 0.4, blades: 56 }, undefined, '#20140d'], plain('ice'), ['Frozen lake', 'ice', '#0d3b52', '#5fa9bd', { slabs: 2, cracks: 1, bubbles: 0.7, frost: 0.12 }], plain('lava'), plain('soil'), ['River gravel', 'soil', '#38322b', '#7f7567', { stones: 1, pebbles: 7, roots: 0 }, undefined, '#aaa79c'], plain('grass'), ['Daisy lawn', 'grass', '#1f3a14', '#79ab3d', { flowers: 0.8, length: 0.5, dry: 0.05 }, undefined, '#f0c33c'], ['Fish scales', 'scales', '#274a5a', '#b9d3cf', { shine: 0.9, keel: 0, pointed: 0 }, undefined, '#e8b9a0'], ['Dragon hide', 'scales', '#1b1512', '#8f2f22', { pointed: 1, keel: 0.9, rows: 10, tips: 0.45, shine: 0.35, variety: 0.8 }, { wear: 0.35 }, '#e0a03c']);
  for (const [name, kind, dark, light, details, weather, accent] of made) PRESETS.push({ name, kind, dark, light, accent, scale: 6, details, weather });
  const build = layerFrom; layerFrom = function (p) { const l = build(p); if (p.details && made.some((m) => m[0] === p.name)) l.source.details = { ...p.details }; if (p.accent) l.source.accent = p.accent; if (p.weather) l.source.weather = { ...p.weather }; return l; };
  JagoMaterial.layerFrom = layerFrom;
  const words = (text, size) => { const l = layerFrom(PRESETS[0]); l.name = 'Lettering'; l.source = { kind: 'text', text, font: 'Georgia', light: '#ffffff', dark: '#000000', textSize: size, weight: 'bold' }; return l; }, preset = (name) => PRESETS.find((p) => p.name === name);
  CRAFT_RECIPES.push(
    { name: 'Shallow sea lettering', family: 'Water', note: 'Words filled with moving water. Press Play.', build: () => { const l = MaterialRefinement.applyMaterial(words('TIDE\nPOOL', 0.27), preset('Clear shallow sea')); l.name = 'Shallow sea lettering'; l.motion = { kind: 'flow', amount: 0.6 }; return l; } },
    { name: 'Forgotten garden stone', family: 'Stone & earth', note: 'Moss and rain follow the stone. Change them under Age and wear.', build: () => { const l = layerFrom(preset('Chalk limestone')); l.name = 'Mossy stone'; l.source.details = { cells: 2, cracks: 0.02, chips: 0.6, flecks: 0.3 }; l.source.seed = 'garden-3'; l.source.weather = { growth: 0.42, rain: 0.55, dirt: 0.4, wear: 0.3 }; l.effects = [{ id: uid(), kind: 'imprint', operation: 'deboss', enabled: true, amount: 1, colour: '#4a4a3c', params: { depth: 0.9, wear: 0.12, markScale: 1 }, imprintSource: { kind: 'text', text: 'THE OLD\nORCHARD', font: 'Georgia', light: '#ffffff', dark: '#000000', textSize: 0.15 } }]; return l; } },
    { name: 'Passing light on brass', family: 'Metal', note: 'Light travels over beaten metal. Press Play.', build: () => { const l = MaterialRefinement.applyMaterial(words('BRASS\nBAND', 0.25), preset('Hammered brass')); l.name = 'Passing light on brass'; l.motion = { kind: 'glint', amount: 0.75 }; return l; } }
  );
}

/* ---------- Controls ---------- */
{
  const S = NaturalSurface, uiBefore = renderInspector, controlBefore = setControl, bindBefore = bindControls;
  const target = () => current()?.source, brushes = [['growth', 'Growth'], ['dirt', 'Dirt'], ['rain', 'Rain'], ['wear', 'Wear']];
  const allUI = renderUI; renderUI = function () { allUI(); const found = brushes.find(([k]) => paintTarget === 'weather:' + k); if (found && $('brushTargetLabel')) $('brushTargetLabel').textContent = 'Painting ' + found[1].toLowerCase(); };
  setControl = function (k, v) { if (k.startsWith('weather:')) { const s = target(); s.weather = { ...(s.weather || {}), [k.slice(8)]: v }; } else controlBefore(k, v); };
  renderInspector = function () {
    uiBefore(); const l = current(); if (!l) return; const s = l.source;
    if (SurfaceCore.controls[s.kind]) {
      const wear = [...$('inspector').querySelectorAll('details')].find((d) => d.querySelector('summary')?.textContent === 'Condition & wear');
      if (wear) {
        const box = document.createElement('div'); box.className = 'weather-controls';
        box.innerHTML = S.weatherControls.map(([k, name]) => range(name, 'weather:' + k, s.weather?.[k] ?? 0, 0, 1)).join('') + '<label>Growth colour<select id="growthKind">' + [['#6f7f3a', 'Moss'], ['#c2b26a', 'Yellow lichen'], ['#8f9d8c', 'Grey lichen'], ['#eef3f7', 'Snow'], ['#b9a27a', 'Blown sand'], ['custom', 'Your own']].map(([v, name]) => '<option value="' + v + '"' + ((s.weather?.growthColour || '#6f7f3a') === v ? ' selected' : '') + '>' + name + '</option>').join('') + '</select></label><label>Exact growth colour<input id="growthColour" type="color" value="' + (s.weather?.growthColour || '#6f7f3a') + '"></label><h4>Paint it on by hand</h4><div class="row weather-paint">' + brushes.map(([k, name]) => '<button data-weather-paint="' + k + '" aria-pressed="' + (paintTarget === 'weather:' + k) + '">' + name + '</button>').join('') + '</div>' + (Object.keys(s.weather?.paint || {}).length ? '<button id="clearWeatherPaint" class="full">Remove painted weather</button>' : '') + '<p class="hint">Weather follows the shape of the surface: moss and dirt start in the joints, edges wear first, and rain runs down from each ledge.</p>';
        wear.querySelector('summary').after(box);
        if ($('sourceLight') || $('surfaceStyle')) { const m = S.more[s.kind]; if (m?.[4]) { const third = document.createElement('label'); third.innerHTML = m[4] + '<input id="accentColour" type="color" value="' + (s.accent || m[3]) + '">'; ($('surfaceStyle').closest('label') || $('surfaceStyle').parentElement.querySelector('label') || $('surfaceStyle')).before(third); $('accentColour').onchange = () => change(() => (s.accent = $('accentColour').value)); } }
        box.querySelectorAll('[data-weather-paint]').forEach((b) => (b.onclick = () => { const k = 'weather:' + b.dataset.weatherPaint; if (paintTarget === k) { endTools(); renderUI(); return; } brushMode = 'reveal'; brushRadius = Math.max(brushRadius, 0.09); brushHardness = Math.min(brushHardness, 0.1); activateMask(k); status('Paint on the picture. Reveal adds, Hide takes away. Escape to finish.'); }));
        if ($('clearWeatherPaint')) $('clearWeatherPaint').onclick = () => { endTools(); change(() => delete current().source.weather.paint); };
        const colour = s.weather?.growthColour || '#6f7f3a', pick = $('growthKind'); if (![...pick.options].some((o) => o.value === colour)) pick.value = 'custom';
        const set = (v) => change(() => (s.weather = { ...(s.weather || {}), growthColour: v }));
        pick.onchange = () => (pick.value === 'custom' ? $('growthColour').click() : set(pick.value)); $('growthColour').onchange = () => set($('growthColour').value);
      }
      if (s.make !== 2 && S.kinds.includes(s.kind)) {
        const b = document.createElement('button'); b.id = 'newerSurface'; b.className = 'full'; b.textContent = 'Redraw with the newer surface'; b.title = 'This layer uses the drawing it was saved with. Undo brings it back.';
        b.onclick = () => { change(() => (current().source.make = 2)); status('Redrawn with the newer surface. Undo brings the old one back.'); };
        ($('resetStructure')?.parentElement || $('surfaceStyle').parentElement).after(b);
      }
      // These two only do something on the newer drawing, or once rust is present.
      const off = (key, hide) => { const e = $('inspector').querySelector('[data-control="detail:' + key + '"]'); if (e && hide) (e.closest('label,.control') || e.parentElement).hidden = true; };
      off('caustics', s.kind === 'water' && s.make !== 2); off('oxidation', s.kind === 'metal' && !((s.details?.corrosion ?? 0.25) > 0)); off('wear', s.kind === 'weave' && s.make !== 2 && !(s.details?.cloth >= 1));
    }
    document.querySelectorAll('.effect').forEach((row) => { const e = l.effects.find((q) => q.id === row.dataset.treatmentId); if (!e || e.make === 2 || !NaturalFinish.make[e.kind]) return; const b = document.createElement('button'); b.className = 'newer-finish'; b.textContent = 'Use the newer drawing'; b.title = 'This finish keeps the look it was saved with. Undo brings it back.'; b.onclick = () => change(() => (current().effects.find((q) => q.id === e.id).make = 2)); row.append(b); });
    const move = $('layerMotion');
    if (move && !move.querySelector('[value=glint]')) {
      move.insertAdjacentHTML('beforeend', '<option value="glint">Light sweeps across</option>' + (s.make === 2 && S.flows.includes(s.kind) || l.motion?.kind === 'flow' ? '<option value="flow">' + ({ water: 'The water moves', lava: 'The heat moves', grass: 'The grass sways', noise: 'The mist drifts', sand: 'The sand creeps' }[s.kind] || 'The material moves') + '</option>' : ''));
      move.value = l.motion?.kind || 'none';
    }
  };
  const recipe = addCraft; addCraft = function (i) { const from = CRAFT_RECIPES[i]; if (!from.fresh) { const build = from.build, extra = from.extra; from.build = () => NaturalFinish.fresh(build()); if (extra) from.extra = () => NaturalFinish.fresh(extra()); from.fresh = true; } return recipe(i); };
  renderUI();
}
