// SPDX-License-Identifier: MIT
// Ten further surfaces. Each has a dark, a light and a third colour; all repeat at the tile edge.
{
  const S = NaturalSurface, { layers, grid, step, hash, make, inside } = S, C = MaterialEngine.clamp, T = Math.PI * 2, mod = (v, n) => ((v % n) + n) % n, cell = (...a) => SurfaceCore.cell(...a);
  const line = (g, sharp) => C(1 - Math.abs(g) * sharp);
  // Tapered strands on a jittered grid; the nearest to the viewer wins. Used for fur and grass.
  function strands(n, s, reach) {
    const wide = Math.ceil(reach);
    return (u, v, lean, bend, half) => {
      const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y); let top = -1, along = 0, id = 0, side = 0;
      for (let j = -wide; j <= wide; j++) for (let i = -wide; i <= wide; i++) {
        const gx = mod(ix + i, n), gy = mod(iy + j, n), r = hash(gx, gy, s), rx = x - ix - i - hash(gx, gy, s + 3), ry = y - iy - j - hash(gx, gy, s + 5), a = lean + (r - 0.5) * bend, dx = Math.sin(a), dy = -Math.cos(a), len = reach * (0.55 + hash(gx, gy, s + 7) * 0.45), t = (rx * dx + ry * dy) / len;
        if (t <= 0 || t >= 1) continue;
        const off = rx * dy - ry * dx - (r - 0.5) * bend * 0.5 * t * t * len, w = half * (1 - t * t * 0.92);
        if (Math.abs(off) > w) continue;
        const near = t * 0.55 + r * 0.45; if (near > top) { top = near; along = t; id = hash(gx, gy, s + 9); side = off / w; }
      }
      return top < 0 ? null : { top, along, id, side };
    };
  }
  const add = {
    concrete(p, s) {
      const cloud = layers(2, 2, 5, s + 3), wx = layers(3, 3, 3, s + 5), skin = layers(18, 18, 4, s + 7), grit = layers(190, 190, 2, s + 9), sweep = layers(3, 22, 3, s + 11), hair = layers(3, 3, 5, s + 13), hair2 = grid(5, 5, s + 15), boards = Math.round(p.slabs), wood = layers(4, 90, 3, s + 17), run = layers(24, 2, 3, s + 19);
      return (u, v) => {
        const c = cloud(u, v), g = grit(u, v), x = u + wx(u, v) * 0.05, y = v + wx(v, u) * 0.05; let height = 0.56 + skin(u, v) * 0.025 + g * 0.015, tone = 0.62 + c * p.cloud * 0.3 + skin(u, v) * 0.05 + g * 0.045;
        const tr = sweep(x + v * 0, y) * p.trowel; tone += tr * 0.1; height += tr * 0.03;
        for (const [n, size, k] of [[9, 0.3, 0], [23, 0.33, 40]]) { const a = cell(u, v, n, s + 21 + k), r = a.id < p.holes * 0.5 ? size * 0.8 * (0.25 + hash(Math.round(a.id * 1e6), k, s) * 0.75) : 0, hole = r ? step(0, 0.03, r - a.distance + g * 0.012) : 0, deep = hole * C(0.55 + (r - a.distance) * 2.5); height -= deep * 0.26; tone -= deep * 0.34 - (r ? step(-0.05, 0, r - a.distance) * (1 - hole) * 0.06 : 0); }
        const crack = Math.max(line(hair(x, y), 55), line(hair2(u + hair(u, v) * 0.09, v + hair(v, u) * 0.09), 34) * 0.8) * step(0.95 - p.cracks, 1.15 - p.cracks, cloud(v, u) * 0.5 + 0.62); height -= crack * 0.12; tone -= crack * 0.3;
        let stone = 0, id = 0; if (p.aggregate > 0) { const a = cell(u + wx(u, v) * 0.01, v + wx(v, u) * 0.01, 26, s + 61); id = a.id; stone = step(0.04, 0.13, a.edge) * step(1.02 - p.aggregate, 1.06 - p.aggregate, hash(Math.round(id * 1e6), 5, s)); height += stone * (0.1 + a.edge * 0.2); tone = tone * (1 - stone) + (0.25 + id * 0.7) * stone; }
        if (boards > 0) { const at = v * boards, row = Math.floor(at), f = at - row, r = hash(mod(row, boards), 3, s), seam = 1 - step(0, 0.035, Math.min(f, 1 - f)), w = wood(u + r, v); height += w * 0.05 + (r - 0.5) * 0.08 + seam * 0.1; tone += w * 0.11 + (r - 0.5) * 0.24 - seam * 0.2; }
        const damp = step(0.2, 1, run(u, v) + c * 0.4) * p.cloud * 0.3;
        return { height: C(height), tone: C(tone - damp * 0.16), roughness: 0.86 - stone * 0.3 + g * 0.05, metallic: 0, edge: crack, warm: c * 0.02, accent: stone * step(0.55, 0.6, id) * 0.7 };
      };
    },
    paint(p, s) {
      const n = Math.round(p.flakes), n2 = n * 3, broad = layers(2, 2, 5, s + 3), wx = layers(n, n, 4, s + 5), wy = layers(n, n, 4, s + 7), under = layers(3, 3, 4, s + 9), hairs = grid(n * 22, 5, s + 11), hairs2 = grid(n * 9, 3, s + 13), wood = layers(60, 3, 4, s + 15), ring = layers(7, 1, 3, s + 17), rust = layers(6, 6, 5, s + 19), dust = layers(150, 150, 2, s + 21), base = Math.round(p.ground);
      return (u, v) => {
        const k = 0.16 / n, x = u + wx(u, v) * k, y = v + wy(u, v) * k, big = cell(x, y, n, s + 31), small = cell(x + 0.13, y + 0.27, n2, s + 33), wear = broad(u, v) * 0.62 + (big.id - 0.5) * 0.4 + (small.id - 0.5) * 0.34, cut = p.coverage * 1.7 - 0.85, coat = step(-0.012, 0.012, cut - wear), second = step(-0.012, 0.012, cut + 0.12 + p.undercoat * 0.75 - wear - under(u, v) * 0.2) * step(0, 0.02, p.undercoat), lip = Math.min(big.edge * 1.2, small.edge * 1.2 + 0.03), close = step(0.42, -0.02, cut - wear);
        const curl = Math.exp(-lip * 16) * p.curl * coat * close, crack = (1 - step(0.006, 0.03, big.edge)) * p.crackle, crack2 = (1 - step(0.01, 0.05, small.edge)) * p.crackle * step(0.2, 0.7, close + 0.15), b = (hairs(u, v) * 0.6 + hairs2(u, v) * 0.5) * p.brush, d = dust(u, v);
        const w = wood(u, v), r = rust(u, v), bare = base === 0 ? C(0.34 + w * 0.26 + ring(u + w * 0.004, v) * 0.14) : base === 1 ? C(0.3 + r * 0.3 + d * 0.1) : C(0.44 + r * 0.12 + d * 0.08), low = base === 0 ? 0.3 + w * 0.05 : 0.3 + r * 0.045, chips = Math.max(coat, second), split = Math.max(crack, crack2) * coat;
        return { height: C(low * (1 - chips) + (0.42 + coat * 0.14 + curl * 0.24 + b * 0.02 - split * 0.13) * chips + d * 0.006), tone: C(coat * (0.88 + b * 0.05 + broad(v, u) * 0.05 - split * 0.6 + curl * 0.1 + d * 0.015) + (1 - coat) * bare), roughness: C(coat * (0.42 + b * 0.04 + split * 0.4) + (1 - coat) * (second ? 0.66 : 0.9)), metallic: base === 1 ? (1 - chips) * C(0.5 - r) : 0, edge: split, warm: (1 - chips) * r * (base === 1 ? 0.12 : 0.03), accent: second * (1 - coat), shade: 0.92 + b * 0.06 + d * 0.03 };
      };
    },
    terrazzo(p, s) {
      const n = Math.round(p.pieces), wx = layers(n * 1.6, n * 1.6, 2, s + 3), wy = layers(n * 1.6, n * 1.6, 2, s + 5), vein = layers(n * 2, n * 2, 4, s + 7), grit = layers(170, 170, 2, s + 9), pit = grid(90, 90, s + 11);
      return (u, v) => {
        const k = (0.1 + p.jagged * 0.3) / n; let chip = 0, id = 0, kind = 0;
        for (const [q, keep, gap, ds] of [[n * 4, p.fine, 0.13, 50], [Math.round(n * 1.9), p.density, 0.1, 30], [n, p.density * 0.9, 0.075, 10]]) { const a = cell(u + wx(u, v) * k, v + wy(u, v) * k, q, s + ds), r = hash(Math.round(a.id * 1e6), ds, s), on = r < keep ? step(gap, gap + 0.022, a.edge) : 0; if (on > 0.001) { chip = chip * (1 - on) + on; if (on > 0.5) { id = a.id; kind = hash(Math.round(a.id * 1e6), ds + 1, s); } } }
        const g = grit(u, v), m = vein(u + id * 3.1, v + id * 5.7), hole = step(0.55, 0.75, pit(u, v)) * (1 - p.polish) * 0.6;
        return { height: C(0.56 + chip * 0.02 * (1.2 - p.polish) - hole * 0.1 + g * 0.006), tone: C((0.9 + g * 0.05) * (1 - chip) + (kind < 0.36 ? 0.04 + id * 0.16 : kind < 0.62 ? 0.42 + id * 0.18 : 0.98) * chip + m * chip * 0.12 - hole * 0.2), roughness: C(0.6 - p.polish * 0.5 + (1 - chip) * 0.06 + hole * 0.3), metallic: 0, edge: 0, warm: 0, accent: chip * (kind > 0.8 ? 0.9 : 0), shade: 0.92 + m * 0.16 };
      };
    },
    endgrain(p, s) {
      const n = Math.max(1, Math.round(p.slabs)), wob = layers(n * 2, n * 2, 4, s + 3), pore = grid(210, 210, s + 5), pore2 = grid(130, 130, s + 7), saw = layers(5, 60, 2, s + 9), stain = layers(3, 3, 4, s + 11), fine = layers(120, 120, 1, s + 13);
      return (u, v) => {
        const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = mod(i, n), b = mod(j, n), id = hash(a, b, s), id2 = hash(a, b, s + 1), fx = x - i - 0.5, fy = y - j - 0.5, far = p.offcentre * (n > 1 ? 1.15 : 0.32), ang = id * T, cx = Math.cos(ang) * far * (0.5 + id2 * 0.5), cy = Math.sin(ang) * far * (0.5 + id2 * 0.5), wx = fx - cx, wy = fy - cy, dx = n > 1 ? wx : wx - Math.round(wx), dy = n > 1 ? wy : wy - Math.round(wy), r0 = Math.sqrt(dx * dx + dy * dy), around = Math.atan2(dy, dx), r = r0 * (1 + wob(u, v) * p.wobble * 0.16), q = r * p.rings * 1.4, f = q - Math.floor(q), seasonal = hash(Math.floor(q), a + b * 7, s + 2), late = step(0.35 + seasonal * 0.25, 0.97, f) * (1 - step(0.97, 1, f));
        // Splits open outwards from the heart and close again before the edge.
        let split = 0; for (let k = 0; k < 7; k++) { const at = hash(k, a * 3 + b * 11, s + 4) * T, d = Math.abs(Math.atan2(Math.sin(around - at + wob(v, u) * 0.12), Math.cos(around - at + wob(v, u) * 0.12))), from = hash(k, 2, s + id * 99) * 0.2, w = 0.006 + 0.05 * p.splits * hash(k, 9, s); if (k < p.splits * 7 + 0.5 && p.splits > 0) split = Math.max(split, (1 - step(0.3, 1, (d * r0) / (w * C((r0 - from) * 6) * C((0.55 - r0 + from) * 3) + 0.0005))) * step(from, from + 0.03, r0) * (1 - step(0.45 + from, 0.56 + from, r0))); }
        const rays = line(Math.sin(around * 90 + wob(u, v) * 3), 1) * 0.0 + (Math.sin(around * 140 + wob(u, v) * 5) * 0.5 + 0.5) ** 6 * 0.05, hole = Math.max(step(0.42, 0.65, pore(u, v)), step(0.5, 0.7, pore2(u, v))) * (1 - late) * p.holes, joint = n > 1 ? 1 - step(0.0012 * n, 0.0045 * n, Math.min(0.5 - Math.abs(fx), 0.5 - Math.abs(fy))) : 0, heart = Math.exp(-r0 * 5) * 0.2, g = fine(u, v), sw = saw(u, v) * p.saw;
        return { height: C(0.58 - split * 0.42 - hole * 0.06 + late * 0.03 + sw * 0.035 - joint * 0.14 + (id2 - 0.5) * 0.02), tone: C(0.76 - late * 0.36 - heart - hole * 0.22 + rays - split * 0.75 + (id2 - 0.5) * 0.2 * (n > 1) + stain(u, v) * 0.06 + g * 0.03 + sw * 0.05 - joint * 0.4), roughness: 0.7 + late * 0.06 + split * 0.2, metallic: 0, edge: split, warm: stain(v, u) * 0.03, accent: 0 };
      };
    },
    fur(p, s) {
      const n = Math.round(p.blades), long = strands(n, s + 3, 1 + p.length * 1.8), under = strands(Math.round(n * 1.3), s + 23, 1.6), flow = layers(2, 2, 3, s + 5), clump = layers(5, 5, 3, s + 7), clumpAt = layers(9, 9, 2, s + 9), patch = layers(3, 3, 2, s + 11), spotX = layers(6, 6, 3, s + 13), fine = layers(200, 200, 1, s + 15);
      return (u, v) => {
        const c = clump(u, v), lean = Math.PI + flow(u, v) * (0.35 + p.curl * 1.5) + clumpAt(u, v) * p.clumps * 0.9, a = long(u, v, lean, 0.25 + p.curl * 0.9, 0.2), b = a ? null : under(u, v, lean + 0.12, 0.4, 0.34), k = 0.02 + p.spots * 0.03, spot = p.spots > 0 ? cell(u + spotX(u, v) * k, v + spotX(v, u) * k, 7, s + 17) : null, mark = spot ? step(0.03, 0.09, spot.edge) * step(0.1, 0.2, spot.id) * p.spots * (1 - step(0.34, 0.44, spot.distance)) * (spot.id > 0.3 ? 0.36 + 0.64 * step(0.17, 0.24, spot.distance + clumpAt(v, u) * 0.07) : 1) * step(-0.55, -0.35, spotX(v + 0.3, u)) : 0, f = fine(u, v);
        const t = a ? 0.3 + a.along * 0.46 + (a.id - 0.5) * 0.24 - Math.abs(a.side) ** 2 * 0.16 : b ? 0.12 + b.along * 0.24 + (b.id - 0.5) * 0.12 : 0.05, h = a ? 0.42 + a.top * 0.34 : b ? 0.24 + b.top * 0.16 : 0.18;
        return { height: C(h + c * p.clumps * 0.1), tone: C(t + c * p.clumps * 0.16 + patch(u, v) * 0.08 + f * 0.03), roughness: 0.72 - (a ? a.along * 0.14 : 0), metallic: 0, edge: 0, warm: 0, accent: mark * 0.92, shade: 0.45 + t * 0.95 };
      };
    },
    ice(p, s) {
      const n = Math.round(p.slabs), wx = layers(3, 3, 4, s + 3), wy = layers(3, 3, 4, s + 5), deep = layers(2, 2, 5, s + 7), milk = layers(4, 4, 6, s + 9, 0.6), c1 = layers(n, n, 3, s + 11), c2 = layers(n * 2, n * 1.4, 3, s + 13), feather = layers(11, 60, 4, s + 15), feather2 = layers(60, 11, 4, s + 17), spark = grid(240, 240, s + 19), scr = grid(60, 4, s + 21), where = layers(4, 4, 3, s + 23);
      return (u, v) => {
        const x = u + wx(u, v) * 0.045, y = v + wy(u, v) * 0.045, big = cell(x, y, n, s + 31), fine = cell(x + 0.2, y + 0.1, n * 3, s + 33), w = where(u, v), one = Math.exp(-big.edge * 60) * p.cracks, one2 = Math.exp(-big.edge * 7) * p.cracks * C(0.5 + c1(u, v) * 0.9), two = Math.exp(-fine.edge * 40) * p.cracks * step(-0.1, 0.5, w) * 0.6, sheet = Math.exp(-Math.abs(c2(x, y)) * 9) * p.cracks * 0.28 * step(0, 0.5, -w); let bubble = 0, rim = 0;
        for (const [q, k] of [[13, 0], [31, 9]]) { const a = cell(u, v, q, s + 41 + k), r = a.id < p.bubbles * 0.7 ? 0.08 + hash(Math.round(a.id * 1e6), k, s) * 0.24 : 0; if (r) { const d = a.distance / r; bubble = Math.max(bubble, C(1 - d)); rim = Math.max(rim, C(1 - Math.abs(d - 0.88) * 6)); } }
        const patch = cell(x, y, 6, s + 51), way = Math.floor(patch.id * 5.99), f = Math.abs(way === 0 ? feather(u, v) : way === 1 ? feather2(u, v) : way === 2 ? feather(u + v, v - u) : way === 3 ? feather2(u + v, v - u) : way === 4 ? feather(u * 2 + v, v - u) : feather2(u + v, v * 2 - u)) * step(0, 0.08, patch.edge) * 1.25, frost = step(1.15 - p.frost * 1.5, 1.75 - p.frost * 1.5, milk(u, v) * 0.7 + 0.7 + f * 0.35), scratch = line(scr(u * 2 + v, v), 40) * step(0.1, 0.5, w) * 0.3, white = C(one * 0.95 + one2 * 0.42 + two + sheet + rim * 0.55 + scratch * p.frost + frost * (0.7 + f * 0.3));
        return { height: C(0.55 - one * 0.09 - two * 0.03 + frost * (0.05 + f * 0.07) + deep(u, v) * 0.03), tone: C(0.42 + deep(u, v) * 0.36 + milk(u, v) * 0.1 - bubble * 0.12), roughness: C(0.05 + frost * 0.62 + one * 0.35 + two * 0.2), metallic: 0, edge: one, warm: 0, accent: white * 0.9, shade: 0.93 + f * 0.08 + step(0.6, 0.8, spark(u, v)) * 0.1 * frost };
      };
    },
    lava(p, s) {
      const n = Math.round(p.slabs), wx = layers(3, 3, 4, s + 3), wy = layers(3, 3, 4, s + 5), rope = layers(2, 3, 4, s + 7), ripple = layers(5, 5, 3, s + 9), crust = layers(16, 16, 5, s + 11, 0.6), heat = layers(2, 2, 3, s + 13), bub = grid(75, 75, s + 15);
      return (u, v, time) => {
        const a = time * T, x = u + wx(u, v) * 0.07, y = v + wy(u, v) * 0.07, big = cell(x, y, n, s + 31), small = cell(x + 0.17, y + 0.09, n * 3, s + 33), pulse = heat(u + Math.cos(a) * 0.09, v + Math.sin(a) * 0.09), hot = p.heat * (0.72 + pulse * 0.65), gap = big.edge / (0.02 + p.gaps * 0.24 * C(0.75 + pulse * 0.35, 0.2, 1.4)), open = Math.exp(-gap * gap * 1.4), thin = Math.exp(-small.edge * 42) * step(0.25, 0.75, hot + 0.1) * 0.55, c = crust(u, v), fold = Math.abs(Math.sin((rope(x, y) * 3.2 + ripple(u, v) * 0.25 + big.id * 3) * Math.PI)) ** 0.7 * p.ropes, glow = C((open * 1.25 + thin) * (0.35 + hot) + Math.exp(-gap * 0.7) * 0.22 * hot), core = C((open - 0.45) * 1.9) * C(hot * 1.15), hole = step(0.45, 0.7, bub(u, v)) * 0.5;
        const skin = 0.06 + c * 0.045 + fold * 0.05 - hole * 0.03;
        return { height: C(0.62 - open * 0.34 + (fold * 0.1 + c * 0.06 - hole * 0.05) * (1 - open) - thin * 0.04), tone: C(skin * (1 - glow) + glow * 0.96), roughness: C(0.9 - open * 0.5), metallic: 0, edge: open, warm: 0, accent: core, shade: 1 };
      };
    },
    soil(p, s) {
      const n = Math.round(p.pebbles), lump = layers(7, 7, 6, s + 3, 0.62), crumb = layers(38, 38, 4, s + 5, 0.62), fine = layers(160, 160, 2, s + 7), wx = layers(n * 2, n * 2, 3, s + 9), damp = layers(3, 3, 3, s + 11), skin = layers(60, 60, 3, s + 13), root = layers(4, 4, 3, s + 15), band = grid(9, 30, s + 17);
      return (u, v) => {
        const l = lump(u, v), c = crumb(u, v), f = fine(u, v); let height = 0.34 + l * 0.12 + c * 0.1 + f * 0.02, tone = 0.4 + l * 0.14 + c * 0.17 + f * 0.07 - step(-0.1, 0.9, damp(u, v)) * 0.12, stone = 0, id = 0, shade = 1;
        for (const [q, gap, k] of [[n * 3, 0.06, 70], [Math.round(n * 1.7), 0.05, 50], [n, 0.04, 30]]) { const jag = 0.06 / q, a = cell(u + wx(u, v) * jag, v + wx(v, u) * jag, q, s + k), r = hash(Math.round(a.id * 1e6), k, s); if (r > p.stones) continue; const dome = C((Math.min(a.edge, (0.56 - a.distance) * 0.85) - gap - r * 0.06) * 4.6) ** 0.5; if (dome > 0) { const h = 0.36 + dome * (0.16 + 0.8 / Math.sqrt(q)), on = step(0, 0.35, dome); if (h > height || dome > 0.4) { height = height * (1 - on) + h * on; stone = stone * (1 - on) + on; id = hash(Math.round(a.id * 1e6), k + 1, s); shade = 0.62 + dome * 0.3 + (id - 0.5) * 0.36 + skin(u + id, v) * 0.1 + band(u + id * 3, v + id * 7) * 0.07; } } else { height -= 0.02; tone -= 0.05; } }
        const twig = p.roots > 0 ? Math.max(line(root(u + wx(u, v) * 0.004, v), 26), line(root(v + 0.31, u + wx(v, u) * 0.004), 34)) * step(-0.35, 0.15, damp(v, u)) * p.roots * (1 - stone) : 0;
        return { height: C(height + twig * 0.1), tone: C(tone + twig * 0.45), roughness: 0.95 - stone * 0.35, metallic: 0, edge: 0, warm: (id - 0.5) * stone * 0.1, accent: stone * 0.93, shade };
      };
    },
    grass(p, s) {
      const n = Math.round(p.blades), a = strands(n, s + 3, 1.2 + p.length * 1.6), b = strands(Math.round(n * 0.75), s + 23, 1.1 + p.length * 1.7), wind = layers(2, 2, 3, s + 5), tuft = layers(6, 6, 3, s + 7), dry = layers(3, 3, 4, s + 9), dirt = layers(40, 40, 3, s + 11);
      return (u, v, time) => {
        const t = time * T, sway = Math.sin(t + (u + v) * T) * 0.2 + Math.sin(t * 2 + (u - v) * T) * 0.08, lean = (wind(u, v) * 0.9 + tuft(u, v) * 0.7) * p.lean * 1.4 + sway * (time ? 1 : 0), top = a(u, v, lean, 1.4, 0.15), low = b(u + 0.37, v + 0.21, lean - 0.5, 1.9, 0.2), q = top || low, c = tuft(v, u); let flower = 0, heart = 0, lit = 1;
        if (p.flowers > 0) { const fx = u * 9, fy = v * 9, i = Math.floor(fx) % 9, j = Math.floor(fy) % 9, r = hash(i, j, s + 41); if (r < p.flowers * 0.6) { const dx = fx - Math.floor(fx) - 0.3 - hash(i, j, s + 43) * 0.4, dy = fy - Math.floor(fy) - 0.3 - hash(i, j, s + 45) * 0.4, d = Math.sqrt(dx * dx + dy * dy) / (0.2 + r * 0.12), turn = Math.atan2(dy, dx) * 6.5 + r * 40, petal = 0.8 + 0.22 * Math.sqrt(Math.abs(Math.cos(turn))) - (Math.abs(Math.cos(turn)) < 0.25 ? 0.25 : 0); flower = step(0, 0.08, petal - d); heart = step(0, 0.08, 0.3 - d); lit = 0.86 + 0.14 * Math.abs(Math.cos(turn)) - Math.max(0, 0.45 - d) * 0.3; } }
        const mown = q ? (top ? 0.3 : 0.12) + q.along * 0.42 + (q.id - 0.5) * 0.24 + (1 - Math.abs(q.side)) * 0.1 : 0.04 + dirt(u, v) * 0.04, straw = q ? step(0.98 - p.dry * 1.1, 1.05 - p.dry * 0.9, q.id * 0.7 + dry(u, v) * 0.4 + 0.2) : 0;
        return { height: C(flower ? 0.92 : q ? (top ? 0.36 : 0.2) + q.along * 0.3 + q.top * 0.14 : 0.1), tone: C(flower ? 1 : mown + c * 0.1), roughness: 0.66, metallic: 0, edge: 0, warm: heart ? 0 : (q ? (q.id - 0.5) * 0.08 : 0), accent: C(straw * 0.85 + heart), shade: heart ? 1 : 0.4 + mown * 0.95, bleach: flower * (1 - heart) * lit };
      };
    },
    scales(p, s) {
      const n = Math.round(p.rows / 2) * 2, cols = Math.max(2, Math.round(n / 1.25)), wx = layers(4, 4, 2, s + 3), wy = layers(4, 4, 2, s + 5), body = layers(3, 3, 3, s + 7), grain = layers(n * 3, n * 5, 3, s + 9), lines = grid(cols * 9, n, s + 11), fine = layers(170, 170, 1, s + 13), r = 0.62 + p.overlap * 0.22;
      return (u, v) => {
        const wob = p.variety * 0.3, x = u * cols + wx(u, v) * wob, y = v * n + wy(u, v) * wob, base = Math.floor(y); let hit = null;
        for (let k = 2; k >= 0 && !hit; k--) { const row = base - k, shift = mod(row, 2) * 0.5; for (const off of [0, 1]) { const col = Math.floor(x - shift + 0.5) + off - (x - shift + 0.5 - Math.floor(x - shift + 0.5) < 0.5 ? 1 : 0), dx = x - shift - col, dy = (y - row) / 1.62, point = 1 + p.pointed * 0.9 * Math.abs(dx) - p.pointed * 0.18, d = Math.sqrt(dx * dx + dy * dy) * point; if (d < r && (!hit || d < hit.d)) hit = { d, dx, dy, id: hash(mod(col, cols), mod(row, n), s) }; } }
        if (!hit) return { height: 0.18, tone: 0.05, roughness: 0.8, metallic: 0, edge: 1, warm: 0, accent: 0 };
        const e = hit.d / r, rim = step(0.84, 0.97, e), keel = Math.exp(-((hit.dx * 9) ** 2)) * p.keel, down = C(hit.dy / r), g = grain(u, v), l = lines(u, v), f = fine(u, v), sh = body(u, v);
        return { height: C(0.26 + down * 0.3 + (1 - e * e) * 0.16 + keel * 0.13 + g * 0.02 - rim * 0.06), tone: C(0.2 + down * 0.42 + (hit.id - 0.5) * 0.3 * p.variety + sh * 0.12 + keel * 0.13 + g * 0.06 + l * 0.04 + f * 0.02 - rim * 0.16), roughness: C(0.62 - p.shine * 0.45 + g * 0.05 + rim * 0.1), metallic: p.shine * 0.35, edge: rim, warm: sh * 0.03, accent: C(p.tips * step(0.35, 0.95, down) * (0.75 + sh * 0.3)), shade: 0.55 + down * 0.45 + keel * 0.1 - rim * 0.2 };
      };
    }
  };
  Object.assign(make, add); S.kinds.push(...Object.keys(add)); S.flows.push('lava', 'grass');
  // name, dark, light, third colour, what the third colour is
  S.more = {
    concrete: ['Concrete & plaster', '#55544f', '#c9c6bd', '#a5664a', 'Coloured stones'],
    paint: ['Peeling paint', '#4a3527', '#7fb0a6', '#d9c9a0', 'Undercoat'],
    terrazzo: ['Terrazzo', '#3d4a4c', '#efe8da', '#c9714f', 'Accent chips'],
    endgrain: ['Wood end grain', '#5b3820', '#dcb988', '#8a5a34', ''],
    fur: ['Fur', '#2f2118', '#c79a68', '#1d1512', 'Markings'],
    ice: ['Ice', '#1d5f78', '#a9d9e2', '#f6fbfd', 'Frost & cracks'],
    lava: ['Lava', '#17110f', '#e2470f', '#ffb03a', 'Hottest rock'],
    soil: ['Soil & pebbles', '#2a1d14', '#8a6a4c', '#a59f94', 'Pebbles'],
    grass: ['Grass', '#1d3312', '#83a83c', '#cdb56a', 'Dry blades'],
    scales: ['Scales', '#0f2f2c', '#4f9a78', '#d9a94a', 'Tips']
  };
  S.moreControls = {
    concrete: [['cloud', 'Patchy tone', 0, 1, 0.5], ['holes', 'Air holes', 0, 1, 0.35], ['cracks', 'Hairline cracks', 0, 1, 0.3], ['trowel', 'Trowel marks', 0, 1, 0.35], ['aggregate', 'Exposed stones', 0, 1, 0], ['slabs', 'Board marks', 0, 10, 0]],
    paint: [['coverage', 'Paint left', 0, 1, 0.62], ['flakes', 'Flake count', 3, 20, 8], ['curl', 'Lifted edges', 0, 1, 0.55], ['crackle', 'Crackle', 0, 1, 0.6], ['undercoat', 'Undercoat showing', 0, 1, 0.35], ['brush', 'Brush marks', 0, 1, 0.45], ['ground', 'Painted on', 0, 2, 0, ['Wood', 'Metal', 'Plaster']]],
    terrazzo: [['pieces', 'Chip size / count', 3, 20, 8], ['density', 'Large chips', 0, 1, 0.6], ['fine', 'Small chips', 0, 1, 0.45], ['jagged', 'Irregular chips', 0, 1, 0.5], ['polish', 'Polish', 0, 1, 0.8]],
    endgrain: [['rings', 'Growth rings', 4, 40, 17], ['slabs', 'Blocks across', 1, 8, 1], ['offcentre', 'Heart off centre', 0, 1, 0.35], ['wobble', 'Ring irregularity', 0, 1, 0.5], ['splits', 'Drying splits', 0, 1, 0.45], ['holes', 'Pores', 0, 1, 0.5], ['saw', 'Saw marks', 0, 1, 0.25]],
    fur: [['blades', 'Hair count', 16, 90, 44], ['length', 'Length', 0, 1, 0.6], ['curl', 'Curl & tousle', 0, 1, 0.3], ['clumps', 'Clumping', 0, 1, 0.5], ['spots', 'Spotted markings', 0, 1, 0]],
    ice: [['slabs', 'Crack count', 1, 8, 3], ['cracks', 'Cracks', 0, 1, 0.75], ['bubbles', 'Trapped bubbles', 0, 1, 0.35], ['frost', 'Frost', 0, 1, 0.3]],
    lava: [['slabs', 'Crust pieces', 2, 12, 5], ['gaps', 'Open cracks', 0, 1, 0.45], ['heat', 'Heat', 0, 1, 0.75], ['ropes', 'Folded crust', 0, 1, 0.5]],
    soil: [['pebbles', 'Pebble size / count', 3, 16, 6], ['stones', 'Pebble amount', 0, 1, 0.35], ['roots', 'Fine roots', 0, 1, 0.2]],
    grass: [['blades', 'Blade count', 10, 60, 26], ['length', 'Length', 0, 1, 0.65], ['lean', 'Windblown', 0, 1, 0.5], ['dry', 'Dry blades', 0, 1, 0.2], ['flowers', 'Daisies', 0, 1, 0]],
    scales: [['rows', 'Rows', 6, 30, 12], ['overlap', 'Overlap', 0, 1, 0.5], ['pointed', 'Pointed', 0, 1, 0.3], ['keel', 'Centre ridge', 0, 1, 0.35], ['variety', 'Variation', 0, 1, 0.45], ['shine', 'Shine', 0, 1, 0.5], ['tips', 'Coloured tips', 0, 1, 0.25]]
  };
}
