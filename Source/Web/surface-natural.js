// SPDX-License-Identifier: MIT
// Second drawing of the surfaces. A layer uses it when its source says make: 2; older projects keep the first drawing.
// Everything here repeats at the tile edge and runs in the worker as well as the page.
const NaturalSurface = (() => {
  const E = MaterialEngine, C = E.clamp, T = Math.PI * 2, mod = (v, n) => ((v % n) + n) % n;
  const step = (a, b, x) => { const t = C((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (x, y, s) => { let a = Math.imul(x + 374761393, 1540483477) ^ Math.imul(y + 668265263, 2246822519) ^ s; a = Math.imul(a ^ (a >>> 13), 1274126177); a = Math.imul(a ^ (a >>> 15), 2246822519); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
  // Sloped noise has no visible squares. nx and ny may differ, which gives streaks. Result is about -1 to 1.
  const grids = new Map();
  let held = 0;
  function grid(nx, ny, s) {
    nx = Math.max(1, Math.round(nx)); ny = Math.max(1, Math.round(ny));
    const key = nx + ':' + ny + ':' + s;
    let g = grids.get(key);
    if (!g) {
      if (held + nx * ny > 1.5e6) { grids.clear(); held = 0; }
      g = new Float32Array(nx * ny * 2);
      for (let k = 0; k < nx * ny; k++) { const a = hash(k % nx, (k / nx) | 0, s) * T; g[k * 2] = Math.cos(a) * 1.55; g[k * 2 + 1] = Math.sin(a) * 1.55; }
      grids.set(key, g); held += nx * ny;
    }
    return (u, v) => {
      const x = u * nx, y = v * ny, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
      let x0 = ix % nx, y0 = iy % ny; if (x0 < 0) x0 += nx; if (y0 < 0) y0 += ny;
      const a = fx * fx * fx * (fx * (fx * 6 - 15) + 10), b = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
      const x1 = x0 + 1 === nx ? 0 : x0 + 1, y1 = y0 + 1 === ny ? 0 : (y0 + 1) * nx; y0 *= nx;
      const p = (y0 + x0) * 2, q = (y0 + x1) * 2, r = (y1 + x0) * 2, w = (y1 + x1) * 2;
      const m = g[p] * fx + g[p + 1] * fy, n = g[q] * (fx - 1) + g[q + 1] * fy, o = g[r] * fx + g[r + 1] * (fy - 1), t = g[w] * (fx - 1) + g[w + 1] * (fy - 1);
      return (m + (n - m) * a) * (1 - b) + (o + (t - o) * a) * b;
    };
  }
  function layers(nx, ny, count, s, fall = 0.5) {
    const parts = []; let total = 0;
    for (let k = 0; k < count; k++) { const a = fall ** k; parts.push([grid(nx * 2 ** k, ny * 2 ** k, s + k * 17), a]); total += a; }
    // Stacked noise bunches around zero, so it is stretched back out.
    const lift = 1.35 / total ** 0.75;
    const [a, b, c, d, e, f] = parts.map((q) => q[0]), [, B, D, F, G, H] = parts.map((q) => q[1] * lift);
    if (count === 1) return (u, v) => a(u, v) * lift;
    if (count === 2) return (u, v) => a(u, v) * lift + b(u, v) * B;
    if (count === 3) return (u, v) => a(u, v) * lift + b(u, v) * B + c(u, v) * D;
    if (count === 4) return (u, v) => a(u, v) * lift + b(u, v) * B + c(u, v) * D + d(u, v) * F;
    if (count === 5) return (u, v) => a(u, v) * lift + b(u, v) * B + c(u, v) * D + d(u, v) * F + e(u, v) * G;
    return (u, v) => a(u, v) * lift + b(u, v) * B + c(u, v) * D + d(u, v) * F + e(u, v) * G + f(u, v) * H;
  }
  // Water asks for dozens of sines per point, so they come from a table fine enough to be exact in 8 bits.
  const turns = 16384, wave = new Float32Array(turns);
  for (let k = 0; k < turns; k++) wave[k] = Math.sin((k / turns) * T);
  // Distance into a rounded block: negative outside, in the same units as dx and dy.
  const inside = (dx, dy, r) => (dx < r && dy < r ? r - Math.sqrt((r - dx) * (r - dx) + (r - dy) * (r - dy)) : Math.min(dx, dy));

  const make = {
    paper(p, s) {
      const cloud = layers(3, 3, 3, s), tooth = layers(p.fibres * 1.2, p.fibres * 1.2, 2, s + 40), long = layers(5, 5, 2, s + 60), a = grid(p.fibres * 0.36, p.fibres * 0.36, s + 70), b = grid(p.fibres * 0.5, p.fibres * 0.5, s + 80), c = grid(9, 9, s + 90), speck = grid(150, 150, s + 95);
      return (u, v) => {
        const wu = u + long(u, v) * 0.045, wv = v + long(v, u) * 0.045, clump = c(u, v);
        const one = C(1 - Math.abs(a(wu, wv)) * 15) * step(0, 0.35, clump), two = C(1 - Math.abs(b(wv, wu)) * 13) * step(0, 0.35, -clump), strand = Math.max(one, two), t = tooth(u, v), d = step(0.4, 0.62, speck(u, v)) * p.flecks;
        return { height: 0.5 + t * p.tooth * 0.2 + strand * p.tooth * 0.12, tone: 0.8 + cloud(u, v) * p.cloud * 0.3 + t * p.tooth * 0.07 + strand * p.tooth * 0.1 - d * 0.32, roughness: 0.92 - strand * 0.06, metallic: 0, edge: 0, warm: d * 0.05 };
      };
    },
    stone(p, s) {
      const n = Math.round(p.cells), rough = layers(n * 2, n * 2, 4, s + 11), rough2 = layers(n * 2, n * 2, 4, s + 23), cleft = layers(3, 5, 5, s + 31), stain = layers(3, 3, 3, s + 47), grit = layers(90, 90, 2, s + 53), fleck = grid(210, 210, s + 61), lay = layers(5, 5, 3, s + 71);
      return (u, v) => {
        const bend = (0.05 + p.chips * 0.17) / n, a = SurfaceCore.cell(u + rough(u, v) * bend, v + rough2(u, v) * bend, n, s), k = a.id * 7.13;
        const body = cleft(u + a.id * 0.37, v + k), shelf = lay(u + k, v + a.id * 0.61) * 2.4, near = shelf - Math.floor(shelf), split = (Math.floor(shelf) + step(0.4, 0.52, near)) * 0.09, lip = step(0.4, 0.46, near) * (1 - step(0.46, 0.56, near));
        const gap = p.cracks * 0.34 + 0.003, wall = a.edge - Math.max(0, rough2(v, u)) * p.chips * 0.06, face = step(gap * 0.45, gap + 0.035 + p.chips * 0.03, wall), g = grit(u, v), f = step(0.45, 0.75, fleck(u, v)) * p.flecks, iron = step(0.12, 0.75, stain(u, v)) * 0.5;
        const tone = 0.34 + a.id * 0.36 + body * 0.13 + split * 0.28 + lip * 0.035 + g * 0.05 + f * 0.24;
        return { height: C(0.12 + g * 0.05 + face * (0.42 + a.id * 0.1 + body * 0.1 + split * 0.7)), tone: C(0.12 + g * 0.09) * (1 - face) + C(tone) * face, roughness: 0.84 + g * 0.08 - f * 0.25, metallic: 0, edge: 1 - face, warm: iron * face * 0.16 };
      };
    },
    marble(p, s) {
      const n = Math.max(1, Math.round(p.veins / 2)), w1 = layers(2, 2, 5, s + 5), w2 = layers(2, 2, 5, s + 37), main = grid(n, 1, s + 51), second = grid(n * 2, n, s + 63), hair = grid(n * 4, n * 5, s + 75), swell = layers(4, 4, 2, s + 83), cloud = layers(2, 3, 5, s + 91), crystal = layers(150, 150, 2, s + 97);
      return (u, v) => {
        const q = p.warp * 0.17, x = u + v + w1(u, v) * q, y = v - u + w2(u, v) * q, sw = 0.55 + swell(u, v) * 0.75, line = (g, wide) => C(1 - Math.abs(g) / Math.max(0.004, wide)) ** 1.4;
        const wide = p.width * 0.85, m = main(x, y), a = line(m, wide * C(sw, 0.06, 1.4)), smoke = C(1 - Math.abs(m) / (wide * 4.5)) ** 2, b = line(second(x, y), wide * 0.34 * C(sw + 0.1, 0, 1.2)) * step(0.1, 0.6, sw), c = line(hair(x, y), wide * 0.3) * step(0.35, 0.9, 1.1 - sw) * p.branching, fog = cloud(u + w1(u, v) * 0.08, v);
        const g = crystal(u, v), t = 0.83 + fog * 0.13 - smoke * 0.22 - a * 0.5 - b * (0.25 + p.branching * 0.2) - c * 0.24 + g * p.flecks * 0.07;
        return { height: 0.55 - a * 0.035 - b * 0.015 + g * p.flecks * 0.015, tone: C(t), roughness: 0.17 + a * 0.12 + g * 0.03, metallic: 0, edge: 0, warm: a * 0.05 + fog * 0.02 };
      };
    },
    weave(p, s) {
      const n = Math.max(8, Math.round(p.threads / 4) * 4), twill = p.twill >= 0.5, over = twill ? (i, j) => mod(i - j, 4) < 2 : (i, j) => mod(i + j, 2) === 0, crush = layers(4, 4, 3, s + 7), thick = grid(n, 7, s + 13), thick2 = grid(7, n, s + 17), nub = grid(n, 26, s + 19), nub2 = grid(26, n, s + 23), fuzz = layers(200, 200, 1, s + 29);
      const line = (k, seed) => hash(mod(k, n), 5, seed) - 0.5;
      return (u, v) => {
        const wave = p.irregularity * 0.35, x = u * n + thick2(u, v) * wave, y = v * n + thick(u, v) * wave, i = Math.floor(x), j = Math.floor(y), tx = x - i, ty = y - j, up = over(i, j), across = up ? tx : ty, along = up ? ty : tx;
        const slub = (up ? thick(u, v) + nub(u, v) * 0.7 : thick2(u, v) + nub2(u, v) * 0.7) * p.irregularity, half = 0.46 + slub * 0.14, off = Math.abs(across - 0.5) / half, round = off < 1 ? Math.sqrt(1 - off * off) : 0;
        const before = up ? over(i, j - 1) : !over(i - 1, j), after = up ? over(i, j + 1) : !over(i + 1, j), dip = (along < 0.5 && !before ? Math.sin(along * Math.PI) : 1) * (along >= 0.5 && !after ? Math.sin(along * Math.PI) : 1), lift = round * (0.3 + 0.7 * dip), ply = Math.sin((along * 1.6 + across * 1.1) * T) * round, soft = crush(u, v), worn = p.wear * step(-0.1, 0.9, soft) * lift;
        const own = line(up ? i : j, s + (up ? 3 : 4)) * (0.1 + p.irregularity * 0.4);
        return { height: 0.24 + lift * (0.16 + p.rib * 0.4) + ply * 0.02 + soft * p.wear * 0.05, tone: C(0.36 + lift * 0.34 + own + slub * 0.12 + ply * 0.05 + fuzz(u, v) * 0.045 + worn * 0.16), roughness: 0.9 - lift * 0.06, metallic: 0, edge: 1 - round, warm: 0 };
      };
    },
    brick(p, s) {
      const rows = Math.ceil(p.rows / 2) * 2, bond = Math.round(p.bond), long = Math.max(2, Math.round(p.aspect)), fold = bond === 3, m = fold ? Math.max(1, Math.round(rows / long)) * long * 2 : rows, cols = Math.max(1, Math.round(rows / p.aspect)), size = fold ? m : rows;
      const wob = layers(size * 2, size * 2, 3, s + 11), wob2 = layers(size * 2, size * 2, 3, s + 13), skin = layers(size * 2, size * 3, 4, s + 21), drag = grid(size * 3, size * 14, s + 31), pit = layers(size * 9, size * 9, 1, s + 37), sand = layers(230, 230, 1, s + 41), soot = layers(3, 3, 3, s + 51);
      return (u, v) => {
        if (bond === 2) [u, v] = [u + v, v - u];
        let dx, dy, id, id2, lengthwise = true;
        const x0 = u * (fold ? m : cols), y0 = v * (fold ? m : rows), jitter = 0.035 + p.chips * 0.07, wx = wob(u, v) * jitter, wy = wob2(u, v) * jitter;
        if (fold) {
          const i = Math.floor(x0), j = Math.floor(y0), d = mod(i - j, long * 2), fx = x0 - i, fy = y0 - j;
          if (d < long) { dx = Math.min(d + fx, long - d - fx); dy = Math.min(fy, 1 - fy); id = hash(mod(i - d, m), mod(j, m), s); id2 = hash(mod(i - d, m), mod(j, m), s + 9); }
          else { const e = long * 2 - 1 - d; dx = Math.min(fx, 1 - fx); dy = Math.min(e + fy, long - e - fy); id = hash(mod(i, m), mod(j - e, m), s + 3); id2 = hash(mod(i, m), mod(j - e, m), s + 12); lengthwise = false; }
        } else {
          const row = Math.floor(y0), x = x0 + (bond === 1 ? 0 : mod(row, 2) * 0.5), col = Math.floor(x), fx = x - col, fy = y0 - row, wide = rows / cols;
          dx = Math.min(fx, 1 - fx) * wide; dy = Math.min(fy, 1 - fy); id = hash(mod(col, cols), mod(row, rows), s); id2 = hash(mod(col, cols), mod(row, rows), s + 9);
        }
        const gap = p.mortar * 0.95, chip = step(0.25, 0.8, wob(v, u)) * p.chips * 0.1, d = inside(dx + wx - gap, dy + wy - gap, 0.1) - chip, face = step(-0.012, 0.045, d), k = id * 3.7;
        const body = skin(u + k, v + id2 * 2.3), lines = lengthwise ? drag(u, v) : drag(v, u), hole = step(0.42, 0.75, pit(u + k, v)) * p.chips, g = sand(u, v), dark = step(0.8 - p.variation * 0.16, 0.97, id2) * p.variation;
        const tone = 0.76 + (id - 0.5) * p.variation * 0.62 + body * 0.13 + lines * 0.05 * (1 - p.chips * 0.4) + g * 0.05 - hole * 0.22 - dark * 0.3, mortar = C(0.03 + g * 0.05 + body * 0.05);
        return { height: C(0.2 + g * 0.035 + face * (0.4 + body * 0.06 + lines * 0.02 + (id - 0.5) * 0.07 - hole * 0.16)), tone: mortar * (1 - face) + C(tone, 0.16, 1) * face, roughness: 0.86 + g * 0.06, metallic: 0, edge: 1 - face, warm: ((id2 - 0.5) * p.variation * 0.14 - dark * 0.06) * face, dark: C((soot(u, v) - 0.3) * 0.18) + dark * 0.24 * face };
      };
    },
    metal(p, s) {
      const n = p.brushing, a = grid(n * 1.6, 2, s + 5), b = grid(n * 4.5, 3, s + 7), c = grid(n * 9, 6, s + 9), sheen = layers(3, 2, 3, s + 15), cut = grid(70, 3, s + 21), cut2 = grid(26, 5, s + 25), where = layers(7, 7, 2, s + 27), wx = layers(3, 3, 3, s + 31), wy = layers(3, 3, 3, s + 33), rot = layers(4, 4, 6, s + 35, 0.58), pit = grid(120, 120, s + 41), pit2 = grid(47, 47, s + 43), bang = layers(9, 9, 2, s + 47), bang2 = bang, crumb = layers(110, 110, 2, s + 53);
      return (u, v) => {
        const brush = a(u, v) * 0.3 + b(u, v) * 0.42 + c(u, v) * 0.4, dull = 1 - p.polish, w = where(u, v), line = (g, d) => C(1 - Math.abs(g) * d), scratch = Math.max(line(cut(u * 2 + v, v), 22) * step(-0.05, 0.4, w), line(cut2(v * 3 - u, u), 36) * step(0, 0.4, -w)) * p.scratches;
        const field = rot(u + wx(u, v) * 0.05, v + wy(u, v) * 0.05) * 0.5 + 0.5, level = 1.08 - p.corrosion * 0.74, over = p.corrosion > 0 ? field - level : -1, crust = step(0, 0.1, over), stain = step(-0.22, 0.02, over) * (1 - crust), grain = crumb(u, v);
        const hole = Math.max(step(0.45, 0.7, pit(u, v)) * 0.6, step(0.5, 0.75, pit2(u, v))) * p.pitting, dent = bang(u, v) * p.hammering, shine = sheen(u, v);
        let height = 0.5 + brush * 0.016 * dull - scratch * 0.05 - hole * 0.12 + dent * 0.16, tone = 0.6 + brush * (0.05 + dull * 0.12) + shine * 0.05 - scratch * 0.2 - hole * 0.16 + (dent - bang2(u + 0.012, v + 0.012) * p.hammering) * 0.6, rough = 0.52 - p.polish * 0.42 + brush * 0.09 * dull + scratch * 0.18 + hole * 0.25;
        if (p.dimples > 0) { const hu = u + wx(u, v) * 0.012, hv = v + wy(u, v) * 0.012, q = SurfaceCore.cell(hu, hv, 14, s + 123), slope = SurfaceCore.cell(hu + 0.012, hv + 0.012, 14, s + 123).distance - q.distance, bowl = C(1 - q.edge * 3.2); height += (C(q.distance * 1.2) * 0.16 - 0.08) * p.dimples; tone += (slope * 1.15 + bowl ** 4 * 0.07 + (q.id - 0.5) * 0.07) * p.dimples; rough += bowl * 0.05 * p.dimples; }
        height += crust * (0.05 + grain * 0.09 + over * 0.12); tone = tone * (1 - crust) + (0.5 + grain * 0.2) * crust - stain * 0.16; rough = rough * (1 - crust) + 0.9 * crust + stain * 0.22;
        return { height: C(height), tone: C(tone), roughness: C(rough), metallic: 1 - crust, edge: 0, warm: stain * (p.oxidation > 0.5 ? -0.05 : 0.2) };
      };
    },
    leather(p, s, source) {
      // Grain is a density for wood but an amount here, so it is read before the size setting scales it.
      p = { ...p, grain: C(source.details?.grain ?? 0.6) };
      const n = Math.round(p.pores), wx = layers(9, 9, 3, s + 5), wy = layers(9, 9, 3, s + 7), size = layers(5, 5, 2, s + 11), fold1 = layers(3, 5, 3, s + 17), fold2 = layers(4, 3, 3, s + 19), rub = layers(3, 3, 3, s + 23), fine = layers(170, 170, 1, s + 29), pore = grid(n * 2.4, n * 2.4, s + 31);
      return (u, v) => {
        const loose = 0.004 + p.grain * 0.012, a = SurfaceCore.cell(u + wx(u, v) * loose, v + wy(u, v) * loose, n, s + 133), swell = 1 + size(u, v) * p.grain * 0.9, dome = C(a.edge * 3.4 * C(swell, 0.45, 2)) ** 0.62, smooth = 0.86 - step(0.4, 0.7, pore(u, v)) * 0.4, bump = smooth * (1 - p.pebble) + dome * p.pebble;
        const crease = Math.max(C(1 - Math.abs(fold1(u, v)) * 20) * step(0, 0.5, size(v, u)), C(1 - Math.abs(fold2(u, v)) * 26) * 0.7 * step(0, 0.5, -size(v, u))) ** 1.5 * p.creases, worn = rub(u, v), f = fine(u, v);
        return { height: C(0.32 + bump * 0.32 - crease * 0.2 + f * 0.02), tone: C(0.24 + bump * 0.36 + (a.id - 0.5) * 0.07 * p.pebble + worn * 0.1 + f * 0.05 - crease * 0.2 + step(0.2, 0.9, worn) * bump * 0.1), roughness: 0.62 - bump * 0.14 + crease * 0.14 - worn * 0.05, metallic: 0, edge: crease, warm: worn * 0.03 };
      };
    },
    sand(p, s) {
      const n = Math.round(p.ripples), more = n + Math.max(1, Math.round(n * 0.3)), slow = layers(2, 3, 2, s + 5), mid = layers(4, 7, 2, s + 9), slow2 = layers(3, 2, 2, s + 13), swap = layers(3, 4, 2, s + 17), grit = grid(256, 256, s + 21), grit2 = grid(330, 330, s + 25), pale = layers(3, 3, 2, s + 29);
      // A gentle windward slope, a sharp crest and a short, darker lee side.
      const ripple = (q) => { const x = q - Math.floor(q); return x < 0.68 ? [step(0, 0.68, x), 0] : [1 - step(0.68, 1, x), Math.sin(((x - 0.68) / 0.32) * Math.PI)]; };
      return (u, v, time) => {
        const w = p.warp, drift = slow(u, v) * w * 1.1 + mid(u, v) * w * 0.4, a = ripple(u * n + drift + time), b = ripple(u * more + slow2(u, v) * w * 1.1 + mid(u, v) * w * 0.35 + 0.4 + time), k = step(-0.12, 0.12, swap(u, v)) * C(w * 4), h = a[0] * (1 - k) + b[0] * k, lee = a[1] * (1 - k) + b[1] * k;
        const g = grit(u, v) * 0.6 + grit2(u, v) * 0.6, dark = step(0.55, 0.85, grit(v, u)) * p.grains, ease = 0.75 + slow2(v, u) * 0.4;
        return { height: C(0.32 + h * 0.36 * ease + g * p.grains * 0.06), tone: C(0.56 + h * 0.2 * ease - lee * 0.27 * ease + pale(u, v) * 0.07 + g * p.grains * 0.13 - dark * 0.2), roughness: 0.94, metallic: 0, edge: 0, warm: lee * 0.02 };
      };
    },
    water(p, s) {
      // Waves crossing at whole numbers per tile, so both the tile and the loop close. Light on the bottom is two drifting nets, bright where both agree.
      const waves = [], base = Math.max(1, Math.round(p.ripples)) * 0.55, add = (len, spread, k, size) => { const a = (hash(k, 1, s) - 0.5) * spread + 0.35, kx = Math.round(Math.cos(a) * len), ky = Math.round(Math.sin(a) * len); if (kx || ky) { const m = Math.hypot(kx, ky); waves.push([kx * turns, ky * turns, (hash(k, 2, s) + 8) * turns, size, m, Math.max(1, Math.round(Math.sqrt(m) * 0.75)) * turns]); } };
      for (let k = 0; k < 16; k++) { const len = base * 1.24 ** (k * 0.62); add(len, 0.9 + p.cross * 4.6, k, 1 / len ** 1.25); }
      for (let k = 0; k < 7; k++) { const len = base * (4.2 + k * 0.8); add(len, 5.5, k + 40, (p.capillary * 0.8) / len ** 1.25); }
      const flatWaves = new Float64Array(waves.flat()); let sum = 0; for (const w of waves) sum += w[3] * w[3];
      const size = 0.7 / Math.sqrt(sum), wx = layers(3, 3, 2, s + 5), wy = layers(3, 3, 2, s + 7), lace = layers(26, 26, 3, s + 9), patch = layers(4, 4, 2, s + 11), deep = layers(2, 2, 3, s + 13);
      const net = (n, seed) => { const at = new Float32Array(n * n * 3); for (let k = 0; k < n * n; k++) { at[k * 3] = hash(k, 3, seed); at[k * 3 + 1] = hash(k, 5, seed); at[k * 3 + 2] = hash(k, 7, seed); }
        let moved = null, when = -1; return (u, v, time) => {
          if (when !== time) { when = time; moved = new Float32Array(n * n * 2); for (let k = 0; k < n * n; k++) { const a = (time * (at[k * 3 + 2] > 0.5 ? 1 : -1) + at[k * 3 + 2]) * T; moved[k * 2] = 0.2 + at[k * 3] * 0.6 + Math.cos(a) * 0.2; moved[k * 2 + 1] = 0.2 + at[k * 3 + 1] * 0.6 + Math.sin(a) * 0.2; } }
          const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y); let a = 99, b = 99; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (mod(iy + j, n) * n + mod(ix + i, n)) * 2, p = x - ix - i - moved[k], q = y - iy - j - moved[k + 1], d = p * p + q * q; if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.sqrt(b) - Math.sqrt(a); }; };
      const webs = Math.max(2, Math.round(p.ripples * 0.75)), one = net(webs, s + 201), two = net(webs + 1, s + 203), sx = layers(webs, webs, 2, s + 205), sy = layers(webs, webs, 2, s + 207);
      return (u, v, time) => {
        const q = p.turbulence * 0.05, x = u + wx(u, v) * q, y = v + wy(u, v) * q; let h = 0, slope = 0;
        for (let i = 0; i < flatWaves.length; i += 6) { const a = x * flatWaves[i] + y * flatWaves[i + 1] + flatWaves[i + 2] + time * flatWaves[i + 5], at = a | 0; h += wave[at & 16383] * flatWaves[i + 3]; slope += wave[(at + 4096) & 16383] * flatWaves[i + 3] * flatWaves[i + 4]; }
        h *= size; slope *= size / base;
        const crest = h > 0 ? h * (1 + h * 0.35) : h * 0.85, lx = u + sx(x, y) * 0.16 / webs + slope * 0.012, ly = v + sy(x, y) * 0.16 / webs + h * 0.01, n1 = p.caustics > 0 ? one(lx, ly, time) : 0, n2 = p.caustics > 0 ? two(lx + 0.31, ly + 0.17, time) : 0, light = p.caustics > 0 ? C(Math.exp(-n1 * 8) * 0.75 + Math.exp(-n2 * 8) * 0.55 + Math.exp(-(n1 + n2) * 5) * 0.6 - 0.06) * p.caustics : 0, froth = C((h * 0.8 + patch(u, v) * 0.7 - 0.55 + lace(u, v) * 0.8) * 3) * p.foam;
        return { height: C(0.48 + crest * 0.13 + froth * 0.05), tone: C(0.36 + deep(u, v) * 0.1 + crest * 0.16 + slope * 0.1 + light * 0.62 + froth * 0.6), roughness: 0.07 + froth * 0.6, metallic: 0, edge: 0, warm: -light * 0.02 };
      };
    },
    bark(p, s) {
      const n = Math.max(3, Math.round(p.ridges * 0.6)), ny = Math.max(2, Math.round(n / 3.2)), wx = layers(5, 4, 4, s + 5), wy = layers(6, 5, 3, s + 7), strand = layers(n * 5, 5, 3, s + 11), flake = layers(n * 1.5, n, 4, s + 13), fine = layers(120, 60, 2, s + 17), moss = layers(3, 3, 3, s + 19);
      return (u, v) => {
        const x = u + wx(u, v) * p.warp * 0.055, y = v + wy(u, v) * p.warp * 0.06, a = SurfaceCore.longCell(x, y, n, ny, s + 144), k = p.plates, wide = 0.05 + p.cracks * 0.17, gap = C(1 - a.edge / wide) ** 1.3, ridge = C(Math.abs(strand(x, y * 0.5 + v * 0.5)) * 1.5), split = gap * k + (1 - ridge) ** 2.2 * (1 - k), f = flake(x + a.id * 0.3, y), layer = step(-0.05, 0.1, f), t = fine(u, v);
        const st = strand(x + a.id * 0.21, y);
        return { height: C(0.6 - split * p.cracks * 0.52 + st * 0.07 + layer * 0.07 + (a.id - 0.5) * 0.1 * k + t * 0.03), tone: C(0.5 - split * 0.45 + (a.id - 0.5) * 0.2 * k + st * 0.13 + layer * 0.1 + f * 0.06 + t * 0.09), roughness: 0.94, metallic: 0, edge: split, warm: moss(u, v) * 0.035 };
      };
    },
    ceramic(p, s) {
      const n = Math.round(p.tiles), gap = Math.max(0.0001, p.grout) * 0.72, glaze = layers(n * 1.5, n * 1.5, 3, s + 5), pool = layers(4, 4, 3, s + 9), wob = layers(n * 3, n * 3, 2, s + 13), wob2 = layers(n * 3, n * 3, 2, s + 17), grit = layers(170, 170, 2, s + 21), wx = layers(12, 12, 2, s + 25), speck = grid(150, 150, s + 29);
      return (u, v) => {
        const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, id = hash(mod(i, n), mod(j, n), s), id2 = hash(mod(i, n), mod(j, n), s + 7), hand = 0.01, d = p.grout > 0 ? inside(Math.min(fx, 1 - fx) + wob(u, v) * hand - gap, Math.min(fy, 1 - fy) + wob2(u, v) * hand - gap, 0.07) : 0.5, face = step(-0.006, 0.014, d), rim = 1 - step(0, 0.09, d);
        const crackle = SurfaceCore.cell(u + wx(u, v) * 0.012, v + wx(v, u) * 0.012, Math.max(12, n * 5), s + 51), fine = C(1 - crackle.edge / 0.022) * p.crazing * face, g = grit(u, v), mottle = glaze(u, v) * 0.7 + pool(u, v) * 0.5, tilt = ((fx - 0.5) * (id - 0.5) + (fy - 0.5) * (id2 - 0.5)) * 0.16;
        const tone = 0.76 - ((i + j) % 2) * p.checker * 0.66 + (id - 0.5) * 0.13 + mottle * p.glaze * 0.2 - rim * 0.13 * (0.4 + p.glaze) - fine * 0.34 - step(0.62, 0.8, speck(u, v)) * p.glaze * 0.12;
        return { height: C(0.26 + g * 0.05 + face * (0.34 + tilt - rim * 0.12 - fine * 0.05 + mottle * p.glaze * 0.025)), tone: C(0.1 + g * 0.1) * (1 - face) + C(tone) * face, roughness: (0.86 + g * 0.08) * (1 - face) + (0.13 + fine * 0.3 + C(mottle) * p.glaze * 0.08) * face, metallic: 0, edge: 1 - face, warm: 0 };
      };
    },
    noise(p, s, source) {
      const n = Math.round(source.scale || 6), body = layers(n / 1.5, n / 1.5, Math.round(p.octaves || 4), s), wx = layers(n / 2, n / 2, 3, s + 91), wy = layers(n / 2, n / 2, 3, s + 95);
      return (u, v, time) => {
        const a = time * T, x = u + wx(u + Math.sin(a) * 0.05, v) * 0.09 + Math.cos(a) * 0.035, y = v + wy(u, v + Math.cos(a) * 0.05) * 0.09 + Math.sin(a) * 0.035, q = body(x, y), t = C((q * 0.5 * (1 - p.ridge) + (0.42 - Math.abs(q) * 1.25) * p.ridge) * p.contrast + 0.5);
        return { height: t, tone: t, roughness: 0.8, metallic: 0, edge: 0, warm: 0 };
      };
    },
    wood(p, s, source) {
      // The rings are the first drawing's; pores, fibres and rays are new and run with the grain.
      const old = { ...source, make: undefined, direction: 'vertical' }, q = { ...p, vessels: 0, knots: p.knots * 1.35 }, fibre = layers(170, 4, 2, s + 5), pore = grid(260, 16, s + 7), pore2 = grid(150, 9, s + 9), ray = grid(60, 34, s + 11), silk = layers(5, 2, 3, s + 13), curl = layers(2, 11, 2, s + 15), dust = layers(200, 90, 1, s + 17);
      return (u, v) => {
        const r = SurfaceCore.sample(u, v, old, q, s), f = fibre(u, v), hole = Math.max(step(0.4, 0.68, pore(u, v)), step(0.48, 0.72, pore2(u, v)) * 0.8) * p.vessels, flame = curl(u, v) * p.figure, k = 1 - r.edge;
        return { height: C(r.height + (f * 0.022 - hole * 0.07) * k), tone: C(r.tone + (f * 0.055 + dust(u, v) * 0.02 - hole * 0.2 + silk(u, v) * 0.06 + flame * 0.07 + step(0.5, 0.75, ray(u, v)) * 0.05 * p.figure) * k), roughness: C(r.roughness + hole * 0.15 - flame * 0.06), metallic: 0, edge: r.edge, warm: silk(v, u) * 0.03 };
      };
    }
  };
  const kinds = Object.keys(make);
  const uses = (source, p) => !!make[source.kind] && (NaturalSurface.more?.[source.kind] ? true : source.make === 2 ? !(source.kind === 'weave' && p.cloth >= 0.5) : source.kind === 'brick' && p.bond > 2.5);
  let last = null;
  function sample(u, v, source, p, s) {
    if (!last || last.source !== source || last.p !== p || last.s !== s) last = { source, p, s, time: source.time || 0, at: make[source.kind](p, s, source) };
    return last.at(u, v, last.time);
  }

  /* ---------- Weather that follows the shape ---------- */
  function blur(from, n, r) {
    // Three box passes each way, wrapped at the tile edge.
    let a = from, b = new Float32Array(n * n);
    r = Math.max(1, Math.min((n / 2 - 1) | 0, Math.round(r)));
    for (let pass = 0; pass < 4; pass++) {
      const side = pass % 2;
      for (let k = 0; k < n; k++) {
        const at = side ? (i) => i * n + k : (i) => k * n + i; let t = 0;
        for (let i = -r; i <= r; i++) t += a[at(mod(i, n))];
        for (let i = 0; i < n; i++) { b[at(i)] = t / (r * 2 + 1); t += a[at((i + r + 1) % n)] - a[at((i - r + n) % n)]; }
      }
      a = a === from ? new Float32Array(b) : a.set(b) || a;
    }
    return a;
  }
  const weatherControls = [['wear', 'Worn edges', 0], ['dirt', 'Dirt in the hollows', 0], ['rain', 'Rain streaks', 0], ['growth', 'Moss, lichen or snow', 0]];
  const weathered = (w) => !!w && weatherControls.some(([k]) => w[k] > 0 || w.paint?.[k]);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  function weather(out, n, source, s) {
    // Painting adds to or takes from a slider: untouched areas sit at half, where the slider decides alone.
    const set = source.weather, maps = source.weatherMaps || {}, w = { growthColour: set.growthColour }; for (const [k] of weatherControls) w[k] = maps[k] ? Math.max(set[k] || 0, 0.7) : set[k] || 0;
    const painted = weatherControls.filter(([k]) => maps[k]).map(([k]) => [k, maps[k], set[k] || 0]), count = n * n, H = new Float32Array(count); let low = 1, high = 0;
    for (let i = 0; i < count; i++) H[i] = out.height[i * 4] / 255;
    const near = blur(H, n, n * 0.004), wide = blur(near, n, n * 0.03), close = w.wear > 0 ? blur(near, n, n * 0.009) : near; let spread = 0;
    for (let i = 0; i < count; i++) { const d = near[i] - wide[i]; spread += d * d; }
    // Shallow and deep reliefs should weather alike, so hollows are measured against this surface's own depth.
    const unit = 1 / Math.max(0.012, Math.sqrt(spread / count)), across = source.direction === 'horizontal';
    const big = layers(3, 3, 4, s + 301), small = layers(18, 18, 4, s + 305), fine = layers(70, 70, 3, s + 309), drip = layers(14, 1, 3, s + 313), drip2 = grid(46, 7, s + 317), drip3 = grid(120, 5, s + 319), sway = layers(4, 5, 2, s + 321);
    const run = w.rain > 0 ? new Float32Array(count) : null;
    if (run) {
      // Water gathers where the surface steps down, then thins as it runs. Two passes join the tile's top and bottom.
            for (let y = 0; y < n * 2; y++) { const r = (y % n) * n, up = ((y + n - 1) % n) * n; for (let x = 0; x < n; x++) { const drop = C((near[up + x] - near[r + x]) * unit * 0.9), ux = x / n, vy = (y % n) / n, feed = step(0.05, 0.75, drip2(ux, vy) + drip3(ux, vy) * 0.35), keep = Math.exp(-1 / (n * (0.02 + w.rain * 0.16 * C(0.6 + drip(ux, 0) * 0.6, 0.1, 1)))); run[r + x] = run[up + x] * keep + (drop * 0.2 + 4 / n) * feed; } }
    }
    const grow = rgb(w.growthColour || '#6f7f3a'), mud = [52, 43, 33], bright = rgb(source.light), oxide = source.kind === 'metal' ? ((source.details?.oxidation || 0) > 0.5 ? [58, 120, 100] : [122, 62, 28]) : [48, 42, 36], pale = (grow[0] + grow[1] + grow[2]) / 765 > 0.72;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, k = i * 4, u = x / n, v = y / n, d = (near[i] - wide[i]) * unit, b = big(u, v), m = small(u, v), f = fine(u, v), c = [out.colour[k], out.colour[k + 1], out.colour[k + 2]]; let h = H[i], r = out.roughness[k] / 255, metal = out.metallic[k] / 255;
      for (const [name, map, at] of painted) { const p = map[i] / 127.5, q = p - 1; w[name] = map[i] === 127 || map[i] === 128 ? at : q > 0 ? at + (1 - at) * C(q * 1.15 - (1 - q * 0.6) * C(0.42 + m * 0.95 + f * 0.8) * 0.9) : at * p; }
      const lay = (to, a) => { for (let q = 0; q < 3; q++) c[q] += (to[q] - c[q]) * a; };
      if (w.wear > 0) { const e = (near[i] - close[i]) * unit, a = C((e * 2.6 - 1.25 + w.wear * 0.95 + m * 0.5 + f * 0.3 + b * 0.3) * 2.6) * C(w.wear * 1.6) * step(0.25 - w.wear * 0.9, 0.75 - w.wear * 0.9, b * 0.8 + m * 0.5); if (a > 0) { lay(bright.map((q) => q * 0.6 + 255 * 0.4), a * 0.62); r += (source.kind === 'metal' ? -0.25 : 0.08) * a; h -= a * 0.02; } }
      if (w.dirt > 0) { const a = C(C(-d * 0.6 - 0.3 + w.dirt * 0.25 + m * 0.12) + C(b * 0.3 + f * 0.1 - 0.02) * w.dirt * 0.55) * C(w.dirt * 1.25); lay(mud, a * 0.88); r += (0.95 - r) * a; metal *= 1 - a * 0.9; }
      if (run) { const sx = mod(Math.round(x + sway(u, v) * n * 0.006), n), a = (1 - Math.exp(-run[y * n + sx] * 1.7)) * C(0.8 + f * 0.3 + b * 0.35) * w.rain; lay(oxide, a * 0.8); r += (0.8 - r) * a * 0.6; metal *= 1 - a * 0.5; }
      if (w.growth > 0) {
        const rise = w.growth * 2.5 - 1.5, a = step(0, 0.3, rise + b * 0.75 + m * 0.42 + f * 0.22 + (pale ? d * 0.12 : -d * 0.3));
        if (a > 0) { const rim = a * (1 - step(0.55, 1, a)), t = pale ? 1 + f * 0.05 + m * 0.03 : 0.78 + f * 0.3 + m * 0.2 + rim * 0.25; lay(grow.map((q, z) => q * t * (pale ? 1 : 1 + b * [0.12, 0.05, -0.1][z])), a * (pale ? 0.97 : 0.92)); h += a * (pale ? 0.07 + m * 0.015 : 0.05 + f * 0.05 + m * 0.03); r += ((pale ? 0.62 : 0.97) - r) * a; metal *= 1 - a; }
      }
      for (let q = 0; q < 3; q++) { out.colour[k + q] = c[q]; out.height[k + q] = C(h) * 255; out.roughness[k + q] = C(r) * 255; out.metallic[k + q] = C(metal) * 255; }
    }
    return out;
  }
  const checkWeather = (w) => { if (typeof w !== 'object' || !w) throw Error('Invalid weather'); for (const [k] of weatherControls) if (w[k] !== undefined && !(Number.isFinite(w[k]) && w[k] >= 0 && w[k] <= 1)) throw Error('Invalid weather'); if (w.growthColour !== undefined && !/^#[0-9a-f]{6}$/i.test(w.growthColour)) throw Error('Invalid weather colour'); };
  // These can move as themselves; `time` runs 0 to 1 over the loop.
  const flows = ['water', 'noise', 'sand'];
  return { make, inside, kinds, uses, sample, grid, layers, step, hash, weather, weathered, weatherControls, checkWeather, flows };
})();
