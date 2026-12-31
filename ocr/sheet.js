/* 手書きタイムの読み取り係（プログラムの写真 → 組ごとのタイム）。画面とは別に動くので、計算中も画面は止まらない
   ① 写真を、アプリが作ったプログラムの紙（文字と線の位置）に重ねる ② 印刷の分を消して、手書きだけを残す
   ③ 組の範囲のどこに、どれだけ大きく書いてあっても、数字の並びを探す ④ 数字の部品（time-1.onnx）で読む
   計算はこの端末の中だけ。画像も結果も外へ送らない。長さの単位は mm（紙の中身 196×266） */
'use strict';
const PW = 196, PH = 266, S = 6, FW = PW * S, FH = PH * S;      // まっすぐに直した紙: 1mm を 6 点で
let T = [], ses = null, held = null;
// ---- 下ごしらえ
function gray(im) { const p = im.data, n = im.width * im.height, g = new Uint8Array(n); for (let i = 0, j = 0; i < n; i++, j += 4) g[i] = (p[j] * 77 + p[j + 1] * 150 + p[j + 2] * 29) >> 8; return g; }
function half(g, w, h, k) { const W = Math.floor(w / k), H = Math.floor(h / k), o = new Uint8Array(W * H), kk = k * k; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let v = 0; v < k; v++) { const r = (y * k + v) * w + x * k; for (let u = 0; u < k; u++) s += g[r + u]; } o[y * W + x] = s / kk; } return { g: o, w: W, h: H }; }
function integral(g, w, h) { const W1 = w + 1, I = new Float64Array(W1 * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * W1 + x + 1] = I[y * W1 + x + 1] + s; } } return I; }
function binar(g, w, h, R, k) { const W1 = w + 1, I = integral(g, w, h), b = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1), a = y0 * W1, c = y1 * W1; for (let x = 0; x < w; x++) { const l = Math.max(0, x - R), r = Math.min(w, x + R + 1); b[y * w + x] = g[y * w + x] < k * (I[c + r] - I[a + r] - I[c + l] + I[a + l]) / ((r - l) * (y1 - y0)) ? 1 : 0; } } return b; }
function blur(b, w, h, r) { const W1 = w + 1, I = integral(b, w, h), o = new Float32Array(w * h); for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), a = y0 * W1, c = y1 * W1; for (let x = 0; x < w; x++) { const l = Math.max(0, x - r), q = Math.min(w, x + r + 1); o[y * w + x] = (I[c + q] - I[a + q] - I[c + l] + I[a + l]) / ((q - l) * (y1 - y0)); } } return o; }
function grow(b, w, h, r) { if (r < 1) return b.slice(); const o = new Uint8Array(w * h), t = new Uint8Array(w * h); for (let y = 0; y < h; y++) { let e = -1; for (let x = 0; x < w; x++) { if (b[y * w + x]) e = x + r; if (e >= x) t[y * w + x] = 1; } e = 1e9; for (let x = w - 1; x >= 0; x--) { if (b[y * w + x]) e = x - r; if (e <= x) t[y * w + x] = 1; } } for (let x = 0; x < w; x++) { let e = -1; for (let y = 0; y < h; y++) { if (t[y * w + x]) e = y + r; if (e >= y) o[y * w + x] = 1; } e = 1e9; for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) e = y - r; if (e <= y) o[y * w + x] = 1; } } return o; }
function comps(b, w, h, min) {
  const lab = new Int32Array(w * h), st = new Int32Array(w * h), out = []; let id = 0;
  for (let s = 0; s < b.length; s++) { if (!b[s] || lab[s]) continue; id++; let top = 0; st[top++] = s; lab[s] = id; let x0 = w, x1 = 0, y0 = h, y1 = 0, n = 0, sx = 0, sy = 0, a = 1e9, c = -1e9, d = 1e9, e = -1e9, A = 0, C = 0, D = 0, E = 0;
    while (top) { const i = st[--top], x = i % w, y = (i - x) / w; n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; const p = x + y, q = x - y; if (p < a) { a = p; A = i; } if (p > c) { c = p; C = i; } if (q < d) { d = q; D = i; } if (q > e) { e = q; E = i; }
      for (let dy = -1; dy <= 1; dy++) { const yy = y + dy; if (yy < 0 || yy >= h) continue; for (let dx = -1; dx <= 1; dx++) { const xx = x + dx; if (xx < 0 || xx >= w) continue; const j = yy * w + xx; if (b[j] && !lab[j]) { lab[j] = id; st[top++] = j; } } } }
    if (n >= min) { const pt = i => [i % w + .5, Math.floor(i / w) + .5]; out.push({ id, n, x0, x1: x1 + 1, y0, y1: y1 + 1, cx: sx / n, cy: sy / n, q: [pt(A), pt(E), pt(C), pt(D)] }); } }
  return { lab, out };
}
function solve(A, b) { const n = b.length; for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; if (Math.abs(A[p][i]) < 1e-14) return null; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (f) { for (let k = i; k < n; k++) A[r][k] -= f * A[i][k]; b[r] -= f * b[i]; } } } const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let k = i + 1; k < n; k++) s -= A[i][k] * x[k]; x[i] = s / A[i][i]; } return x; }
function homo(src, dst, wt) {      // 紙(mm) → 写真(点)
  const M = Array.from({ length: 8 }, () => new Array(8).fill(0)), v = new Array(8).fill(0), K = 100, L = 1000;
  const add = (r, t, q) => { for (let i = 0; i < 8; i++) { if (!r[i]) continue; v[i] += q * r[i] * t; for (let j = 0; j < 8; j++) M[i][j] += q * r[i] * r[j]; } };
  src.forEach(([X, Y], i) => { const x = X / K, y = Y / K, u = dst[i][0] / L, w = dst[i][1] / L, q = wt ? wt[i] : 1; add([x, y, 1, 0, 0, 0, -u * x, -u * y], u, q); add([0, 0, 0, x, y, 1, -w * x, -w * y], w, q); });
  const h = solve(M, v); if (!h) return null;
  return [h[0] * L / K, h[1] * L / K, h[2] * L, h[3] * L / K, h[4] * L / K, h[5] * L, h[6] / K, h[7] / K];
}
// ---- 紙の四隅（まわりより明るい大きな四角）
function paper(g, w, h) {
  const k = Math.max(1, Math.round(w / 320)), s = half(g, w, h, k), W = s.w, H = s.h, hist = new Array(256).fill(0); for (const v of s.g) hist[v]++;
  let sum = 0, tot = W * H, sB = 0, wB = 0, mx = 0, th = 128; hist.forEach((n, i) => { sum += n * i; }); for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB || wB === tot) continue; sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / (tot - wB), v = wB * (tot - wB) * (mB - mF) * (mB - mF); if (v > mx) { mx = v; th = i; } }
  const b = new Uint8Array(W * H); for (let i = 0; i < b.length; i++) b[i] = s.g[i] > th ? 1 : 0; const c = comps(b, W, H, tot * .15).out.sort((a, z) => z.n - a.n)[0]; return c ? c.q.map(p => [p[0] * k, p[1] * k]) : null;
}
// ---- 写真を重ねる
const at = (D, w, h, H, x, y) => { const d = H[6] * x + H[7] * y + 1, u = (H[0] * x + H[1] * y + H[2]) / d | 0, v = (H[3] * x + H[4] * y + H[5]) / d | 0; return u >= 0 && v >= 0 && u < w && v < h ? D[v * w + u] : 0; };
const mean = (P, D, w, h, H, dx, dy, st) => { let s = 0, n = 0; for (let i = 0; i < P.length; i += 2 * st) { s += at(D, w, h, H, P[i] + dx, P[i + 1] + dy); n++; } return n ? s / n : 0; };
const scaleH = (H, k) => [H[0] * k, H[1] * k, H[2] * k, H[3] * k, H[4] * k, H[5] * k, H[6], H[7]];
const PAGE = [[-7, -15.5], [203, -15.5], [203, 281.5], [-7, 281.5]];      // A4 の四隅（中身から見た位置）
function starts(g, w, h) {
  const out = [], push = q => { for (let r = 0; r < 4; r++) { const d = [0, 1, 2, 3].map(i => q[(i + r) % 4]), a = Math.hypot(d[0][0] - d[1][0], d[0][1] - d[1][1]) + Math.hypot(d[3][0] - d[2][0], d[3][1] - d[2][1]), b = Math.hypot(d[1][0] - d[2][0], d[1][1] - d[2][1]) + Math.hypot(d[0][0] - d[3][0], d[0][1] - d[3][1]); if (b < a * .9) continue; const H = homo(PAGE, d); if (H) out.push(H); } };
  const q = paper(g, w, h); if (q) push(q); push([[0, 0], [w, 0], [w, h], [0, h]]); return out;
}
// 写真の中の長い横線（種目名の下・表の見出しの下の太い線）: [左, 上, 右, 上] を上から順に
function rules(g, w, h) {
  const b = binar(g, w, h, Math.round(Math.max(w, h) / 70), .8), k = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w;) { if (!b[y * w + x]) { x++; continue; } let e = x; while (e < w && b[y * w + e]) e++; if (e - x >= 7) for (let i = x; i < e; i++) { let v = 1; for (let j = 1; j < 9 && y - j >= 0 && b[(y - j) * w + i]; j++) v++; for (let j = 1; j < 9 && y + j < h && b[(y + j) * w + i]; j++) v++; if (v < 7) k[y * w + i] = 1; } x = e; }
  return comps(k, w, h, 60).out.filter(c => c.x1 - c.x0 > w * .3 && c.n < (c.x1 - c.x0) * 7 && c.y1 - c.y0 < (c.x1 - c.x0) * .35).map(c => { const l = c.q[0][0] < c.q[3][0] ? c.q[0] : c.q[3], r = c.q[1][0] > c.q[2][0] ? c.q[1] : c.q[2]; return [l[0], l[1], r[0], r[1]]; }).sort((a, z) => a[1] + a[3] - z[1] - z[3]).slice(0, 12);
}
// 小さな区画ごとに、いちばん合うずれを探す
function drift(t, D, w, h, H, R, st, pen) {
  const out = []; for (const c of t.cells) { let b = -1, bx = 0, by = 0, sum = 0, n = 0; for (let dy = -R; dy <= R + 1e-6; dy += st) for (let dx = -R; dx <= R + 1e-6; dx += st) { const v = mean(c.p, D, w, h, H, dx, dy, 1) - pen * (dx * dx + dy * dy) / (R * R); sum += v; n++; if (v > b) { b = v; bx = dx; by = dy; } } out.push({ c, dx: bx, dy: by, v: b, gap: b - sum / n }); } return out;
}
const pt = (H, x, y) => { const d = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / d, (H[3] * x + H[4] * y + H[5]) / d]; };
function fit(t, D, w, h, H, R, st, pen) {
  const L = drift(t, D, w, h, H, R, st, pen).filter(o => o.gap > .04); if (L.length < 8) return H;
  let W = L.map(o => o.gap * Math.min(1, o.c.p.length / 40)), G = H; const src = L.map(o => [o.c.x, o.c.y]), dst = L.map(o => pt(H, o.c.x + o.dx, o.c.y + o.dy)), px = Math.hypot(H[0], H[3]);
  for (let i = 0; i < 5; i++) { const N = homo(src, dst, W); if (!N) return G; G = N; const e = src.map((p, j) => { const q = pt(G, p[0], p[1]); return Math.hypot(q[0] - dst[j][0], q[1] - dst[j][1]) / px; }), m = Math.max(.25, e.slice().sort((a, b) => a - b)[e.length >> 1]); W = L.map((o, j) => o.gap * Math.min(1, o.c.p.length / 40) / (1 + (e[j] / (1.5 * m)) ** 4)); }
  return G;
}
// どのページか・どこに写っているか
function find(im, only) {
  const w0 = im.width, h0 = im.height, g0 = gray(im), k = Math.max(1, Math.round(Math.max(w0, h0) / 1000)), s = half(g0, w0, h0, k), { g, w, h } = s, u = Math.max(w, h) / 1000, ink = binar(g, w, h, Math.round(14 * u), .86), D1 = blur(blur(ink, w, h, Math.round(4 * u)), w, h, Math.round(3 * u)), D0 = blur(ink, w, h, Math.max(1, Math.round(1.5 * u)));
  let C = []; for (const H of starts(g, w, h)) T.forEach((t, i) => { if (only && !only.includes(i)) return; let b = null; for (let dy = -8; dy <= 8; dy += 2) for (let dx = -8; dx <= 8; dx += 2) { const v = mean(t.text, D1, w, h, H, dx, dy, 5) - mean(t.blank, D1, w, h, H, dx, dy, 3); if (!b || v > b.v) b = { v, dx, dy }; } C.push({ i, H, v: b.v, dx: b.dx, dy: b.dy }); });
  // 紙のふちが分からない写真でも、太い線2本の両はしが合えば位置が決まる
  const RL = rules(g, w, h), len = r => Math.hypot(r[2] - r[0], r[3] - r[1]); if (RL.length > 1) T.forEach((t, i) => { if (only && !only.includes(i) || t.rule.length < 2) return; let b = null; for (let a = 0; a < Math.min(3, RL.length - 1); a++) for (let z = a + 1; z < RL.length; z++) { const A = RL[a], Z = RL[z], q = len(A) / len(Z); if (q < .7 || q > 1.45) continue; const gap = ((Z[1] + Z[3]) - (A[1] + A[3])) / 2; for (let j = 1; j < t.rule.length; j++) { const P = t.rule[0], Q = t.rule[j], mm = (len(A) + len(Z)) / 2 / (P[2] - P[0]), dy = (Q[1] - P[1]) * mm; if (gap < dy * .6 || gap > dy * 1.5) continue; const H = homo([[P[0], P[1]], [P[2], P[1]], [Q[2], Q[1]], [Q[0], Q[1]]], [[A[0], A[1]], [A[2], A[3]], [Z[2], Z[3]], [Z[0], Z[1]]]); if (!H) continue; const v = mean(t.text, D1, w, h, H, 0, 0, 3) - mean(t.blank, D1, w, h, H, 0, 0, 3); if (!b || v > b.v) b = { i, H, v, dx: 0, dy: 0 }; } } if (b) C.push(b); });
  C.sort((a, b) => b.v - a.v); C = C.slice(0, 8);
  for (const c of C) { const t = T[c.i]; let H = c.H; const [ox, oy] = [c.dx, c.dy]; H = [H[0], H[1], H[2] + H[0] * ox + H[1] * oy, H[3], H[4], H[5] + H[3] * ox + H[4] * oy, H[6], H[7]]; const d = 1 + H[6] * ox + H[7] * oy; H = H.map(v => v / d); H = fit(t, D1, w, h, H, 5, 1, .03); H = fit(t, D0, w, h, H, 3, .75, .03); H = fit(t, D0, w, h, H, 1.5, .5, .02); c.H = H; c.v = mean(t.text, D0, w, h, H, 0, 0, 1) - mean(t.blank, D0, w, h, H, 0, 0, 1); c.q = c.v + .5 * (mean(t.ha, D0, w, h, H, 0, 0, 1) - mean(t.hb, D0, w, h, H, 0, 0, 1)); }
  C.sort((a, b) => b.v - a.v); if (!C.length) return null; const near = C.filter(c => c.v > C[0].v - .03).sort((a, z) => z.q - a.q), L = []; near.concat(C).forEach(c => { if (!L.some(o => o.i === c.i)) L.push(c); }); held = { g0, w0, h0, k }; const b = L[0];
  return { i: b.i, v: b.v, gap: b.v - (L[1] ? L[1].v : 0), H: scaleH(b.H, k), more: L.slice(1, 4).filter(c => c.v > b.v - .12).map(c => ({ i: c.i, v: c.v, H: scaleH(c.H, k) })) };
}
// まっすぐに直した紙（紙のそり・たわみの分も、区画ごとのずれで直す）
function flat(t, H) {
  const { g0, w0, h0 } = held, m = Math.max(1, Math.round(Math.hypot(H[0], H[3]) / 7)), s = m > 1 ? half(g0, w0, h0, m) : { g: g0, w: w0, h: h0 }; if (m > 1) H = scaleH(H, 1 / m); const { g, w, h } = s, mm = Math.hypot(H[0], H[3]);
  const ink = binar(g, w, h, Math.round(3.4 * mm), .85), D = blur(ink, w, h, Math.max(1, Math.round(.3 * mm))); H = fit(t, D, w, h, H, 1.2, .3, .02);
  // 残ったずれ: 区画 → なめらかな面
  const L = drift(t, D, w, h, H, 1.8, .3, .03).filter(o => o.gap > .05), nx = 9, ny = 12, F = new Float32Array(nx * ny * 2); { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const X = i * PW / (nx - 1), Y = j * PH / (ny - 1); let a = .15, dx = 0, dy = 0; for (const o of L) { const r = ((o.c.x - X) ** 2 + (o.c.y - Y) ** 2) / 900, q = o.gap * Math.exp(-r); a += q; dx += q * o.dx; dy += q * o.dy; } F[(j * nx + i) * 2] = dx / a; F[(j * nx + i) * 2 + 1] = dy / a; } }
  const o = new Uint8Array(FW * FH); for (let y = 0; y < FH; y++) { const Y = (y + .5) / S, fy = Y / PH * (ny - 1), j = Math.min(ny - 2, fy | 0), b = fy - j; for (let x = 0; x < FW; x++) { const X = (x + .5) / S, fx = X / PW * (nx - 1), i = Math.min(nx - 2, fx | 0), a = fx - i, p = (j * nx + i) * 2, q = p + nx * 2, A = (1 - a) * (1 - b), B = a * (1 - b), C = (1 - a) * b, E = a * b, xx = X + F[p] * A + F[p + 2] * B + F[q] * C + F[q + 2] * E, yy = Y + F[p + 1] * A + F[p + 3] * B + F[q + 1] * C + F[q + 3] * E, d = H[6] * xx + H[7] * yy + 1, u = (H[0] * xx + H[1] * yy + H[2]) / d - .5, v = (H[3] * xx + H[4] * yy + H[5]) / d - .5, u0 = Math.floor(u), v0 = Math.floor(v); if (u0 < 0 || v0 < 0 || u0 >= w - 1 || v0 >= h - 1) { o[y * FW + x] = 255; continue; } const f = u - u0, e = v - v0, z = v0 * w + u0; o[y * FW + x] = (g[z] * (1 - f) + g[z + 1] * f) * (1 - e) + (g[z + w] * (1 - f) + g[z + w + 1] * f) * e; } }
  return o;
}
// ---- 手書きだけを残す: 紙の白さを 0 とした濃さから、「印刷ならこの濃さのはず」を引く。線や文字の上を通った筆の跡も残る
function hand(g, tp, lines) {
  const N = FW * FH, W1 = FW + 1, ink = binar(g, FW, FH, 20, .86), nk = new Uint8Array(N), gm = new Uint8Array(N); { const fat = grow(ink, FW, FH, 1); for (let i = 0; i < N; i++) if (!fat[i]) { nk[i] = 1; gm[i] = g[i]; } }
  const A = integral(nk, FW, FH), B = integral(gm, FW, FH), s = new Float32Array(N), R = 13; for (let y = 0; y < FH; y++) { const a = Math.max(0, y - R) * W1, c = Math.min(FH, y + R + 1) * W1; for (let x = 0; x < FW; x++) { const l = Math.max(0, x - R), q = Math.min(FW, x + R + 1), n = A[c + q] - A[a + q] - A[c + l] + A[a + l], i = y * FW + x; if (n > 30) s[i] = Math.max(0, 1 - g[i] * n / (B[c + q] - B[a + q] - B[c + l] + B[a + l] + 1)); else s[i] = ink[i] ? .5 : 0; } }
  const e0 = blur(tp, FW, FH, 1), Q = []; for (let i = 0; i < N; i += 7) if (e0[i] > 150) Q.push(s[i] * 255 / e0[i]); Q.sort((a, z) => a - z); const k = Q.length > 50 ? Math.max(.5, Math.min(1.15, Q[Math.floor(Q.length * .6)])) : 1;
  // 印刷の文字: 小さな区画ごとに写真とのずれ（±3点）を測り、ずらした見本を引く
  const t = new Float32Array(N), e = new Float32Array(N), bands = [], BW = 48, BH = 30; for (let y0 = 0; y0 < FH; y0 += BH) for (let x0 = 0; x0 < FW; x0 += BW) {
    const y1 = Math.min(FH, y0 + BH), x1 = Math.min(FW, x0 + BW), L = []; let c = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = e0[y * FW + x]; if (v > 8) { L.push(y * FW + x); if (v > 90) c++; } } if (!L.length) continue;
    let bx = 0, by = 0; if (c > 30) { let m = -1e9; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const d = dy * FW + dx; let v = 0; for (let i = 0; i < L.length; i += 2) { const j = L[i] + d; if (j >= 0 && j < N) v += (e0[L[i]] - 70) * Math.min(k, s[j]); } v -= (dx * dx + dy * dy) * L.length * .12; if (v > m) { m = v; bx = dx; by = dy; } } }
    for (const i of L) { const x = i % FW + bx, y = (i / FW | 0) + by; if (x > 0 && y > 0 && x < FW && y < FH) { const j = y * FW + x; if (e0[i] > t[j]) t[j] = e0[i]; } } }
  for (let y = 1; y < FH - 1; y++) for (let x = 1; x < FW - 1; x++) { const i = y * FW + x; let m = 0; for (let v = -FW; v <= FW; v += FW) { const a = i + v; if (t[a - 1] > m) m = t[a - 1]; if (t[a] > m) m = t[a]; if (t[a + 1] > m) m = t[a + 1]; } e[i] = m * k * 1.12 / 255; }
  // 印刷の線: 8mm ごとに、線をまたぐ向きの濃さを写真から測って（まん中の値なので手書きに引きずられない）引く
  for (const [lx, ly, lw, lh] of lines || []) {
    const hz = lw >= lh, A = Math.round((hz ? lx : ly) * S), Z = Math.round((hz ? lx + lw : ly + lh) * S), c0 = Math.round((hz ? ly : lx) * S) - 5, c1 = Math.round((hz ? ly + lh : lx + lw) * S) + 5, U = hz ? 1 : FW, V = hz ? FW : 1, mx = hz ? FW : FH, my = hz ? FH : FW, n = Math.max(1, Math.round((Z - A) / 48));
    for (let q = 0; q < n; q++) { const a = Math.max(0, Math.round(A + (Z - A) * q / n) - (q ? 0 : 3)), z = Math.min(mx, Math.round(A + (Z - A) * (q + 1) / n) + (q === n - 1 ? 3 : 0)), M = []; for (let c = c0; c <= c1; c++) { if (c < 0 || c >= my) { M.push(0); continue; } const D = []; for (let u = a + 2; u < z - 2; u++) D.push(s[u * U + c * V]); D.sort((x, y) => x - y); M.push(D.length ? D[D.length >> 1] : 0); }
      const top = Math.max(...M), base = Math.min(...M); if (top - base < .05) continue; let f = -1, g2 = -1; for (let c = c0; c <= c1; c++) { if (c < 1 || c >= my - 1) continue; const i = c - c0, m = Math.max((M[i - 1] || 0) * .8, M[i], (M[i + 1] || 0) * .8); if (m - base < Math.max(.045, top * .16)) continue; if (f < 0) f = c; g2 = c; for (let u = a; u < z; u++) { const j = u * U + c * V; if (m * 1.12 + .02 > e[j]) e[j] = m * 1.12 + .02; } } if (f > 0) bands.push([hz, a, z, f, g2]); }
  }
  const r = new Float32Array(N); for (let i = 0; i < N; i++) r[i] = s[i] - e[i];
  // 手書きの濃さに合わせて、残す濃さを決める
  const cut = th => { const b = new Uint8Array(N); for (let i = 0; i < N; i++) b[i] = r[i] > th ? 1 : 0; return b; }; let b = cut(.2), H = []; { const c = comps(b, FW, FH, 60), ok = new Set(c.out.filter(o => o.y1 - o.y0 > 2 * S && o.x1 - o.x0 < 60 * S && o.x0 > 6 && o.x1 < FW - 6).map(o => o.id)); for (let i = 0; i < N; i += 3) if (b[i] && ok.has(c.lab[i])) H.push(r[i]); } H.sort((a, z) => a - z); const th = H.length > 40 ? Math.max(.13, Math.min(.32, H[Math.floor(H.length * .6)] * .45)) : .2; b = cut(th);
  // 濃い文字の上で消えた分: 上下（左右・ななめ）の両がわに手書きがある所はつなぐ
  const m = 7, o = b.slice(), D = [[1, 0], [0, 1], [1, 1], [1, -1]]; for (let y = m; y < FH - m; y++) for (let x = m; x < FW - m; x++) { const i = y * FW + x; if (b[i] || s[i] < th || e[i] < .15) continue; for (const [dx, dy] of D) { const q = dy * FW + dx; let u = 0, d = 0; for (let j = 1; j <= m && !u; j++) if (b[i - j * q]) u = j; if (!u) continue; for (let j = 1; j <= m + 1 - u && !d; j++) if (b[i + j * q]) d = j; if (d) { o[i] = 1; break; } } }
  // 印刷の線で切れた画をつなぐ: 線のすぐ両がわの筆あとを、いちばん近いどうしで結ぶ
  for (const [hz, a, z, f, g2] of bands) {
    const U = hz ? 1 : FW, V = hz ? FW : 1, my = hz ? FH : FW, gap = g2 - f + 1; if (gap > 11 || f < 3 || g2 > my - 4) continue; const runs = c => { const R = []; for (let u = a; u < z; u++) if (o[u * U + c * V] || o[u * U + (c + (c < f ? -1 : 1)) * V]) { const e2 = u; while (u < z && (o[u * U + c * V] || o[u * U + (c + (c < f ? -1 : 1)) * V])) u++; R.push([e2, u]); } return R; };
    const A = runs(f - 1), B = runs(g2 + 1), L = []; A.forEach((p, i) => B.forEach((q, j) => { const d = Math.abs((p[0] + p[1]) - (q[0] + q[1])) / 2, lap = Math.min(p[1], q[1]) - Math.max(p[0], q[0]); if (d <= gap * 1.3 + 2 || lap > 0) L.push([lap > 0 ? Math.min(d, 1) : d, i, j]); })); L.sort((x, y) => x[0] - y[0]); const ua = new Set(), ub = new Set();
    for (const [, i, j] of L) { if (ua.has(i) || ub.has(j)) continue; ua.add(i); ub.add(j); let [p0, p1] = A[i], [q0, q1] = B[j]; const w1 = p1 - p0, w2 = q1 - q0; if (w1 > w2 * 2 + 3) { const m = Math.max(p0, Math.min(p1 - w2, q0)); p0 = m; p1 = m + w2; } else if (w2 > w1 * 2 + 3) { const m = Math.max(q0, Math.min(q1 - w1, p0)); q0 = m; q1 = m + w1; } for (let c = f; c <= g2; c++) { const v = (c - f + 1) / (gap + 1), l = Math.round(p0 + (q0 - p0) * v), r2 = Math.round(p1 + (q1 - p1) * v); for (let u = l; u < Math.max(l + 1, r2); u++) if (u >= 0 && u < (hz ? FW : FH)) o[u * U + c * V] = 1; } }
  }
  const M = new Uint8Array(N); for (let i = 0; i < N; i++) M[i] = e[i] > .15 ? 1 : 0; return { b: o, s, e0, k, M };
}
// 氏名の欄に写っている字と、印刷したはずの字の似かた（1＝同じ）。1字ずつ比べ、いちばん似ていない所の値を返す。上を通った手書きは数えない
function same(q, names) {
  const s = Float32Array.from(q.s, v => Math.min(1, v / q.k)), D = blur(s, FW, FH, 1), E = blur(q.e0, FW, FH, 1);
  const ncc = (P, d) => { let sa = 0, aa = 0, sb = 0, bb = 0, ab = 0; const n = P.length; for (const i of P) { const e = E[i], v = D[i + d]; sa += e; aa += e * e; sb += v; bb += v * v; ab += v * e; } return (ab - sa * sb / n) / Math.sqrt((aa - sa * sa / n) * (bb - sb * sb / n) + 1e-9); };
  return (names || []).map(([z, l, x, y, w, h, ch, ox, oy]) => { const o = Math.round((oy || 0) * S) * FW + Math.round((ox || 0) * S), x0 = Math.max(8, Math.round(x * S)), x1 = Math.min(FW - 8, Math.round((x + w) * S)), y0 = Math.max(8, Math.round(y * S)), y1 = Math.min(FH - 8, Math.round((y + h) * S)), pick = (a, b, c, d) => { const P = []; for (let v = b; v < d; v++) for (let u = a; u < c; u++) { const i = v * FW + u; if (!q.b[i + o]) P.push(i); } return P; };
    const P = pick(x0, y0, x1, y1); if (P.length < 200) return [z, l, 1]; let m = -1, sx = 0, sy = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const c = ncc(P, o + dy * FW + dx); if (c > m) { m = c; sx = dx; sy = dy; } }
    const V = []; for (const [a, b, c, d] of ch || []) { const Q = pick(Math.round((a - .2) * S), Math.round((b + d * .1) * S), Math.round((a + c + .2) * S), Math.round((b + d * .95) * S)); if (Q.length < c * d * S * S * .5) continue; let g = -1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) g = Math.max(g, ncc(Q, o + (sy + dy) * FW + sx + dx)); V.push(g); } V.sort((a, b) => a - b); return [z, l, V.length ? Math.min(m, V[0]) : m]; });
}
// ---- 組の範囲から、タイムらしい数字の並びを探す
function groups(b, zones, rings) {
  const { lab, out } = comps(b, FW, FH, 9), Z = zones.map(() => []);
  // 線・紙のふち・大きすぎる物は外す
  const C = out.filter(c => { const w = c.x1 - c.x0, h = c.y1 - c.y0; if (w > 70 * S || h > 60 * S) return false; if (c.x0 <= 2 && h > 8 * S || c.x1 >= FW - 2 && h > 8 * S) return false; if (h < 1.1 * S && w > 7 * S || w < 1.1 * S && h > 32 * S) return false;
    // レーン番号を丸で囲んだ印は、数字の 0 ではない
    if (w > 4 * S && h > 4 * S && w < 17 * S && h < 15 * S && rings) for (let i = 0; i < rings.length; i += 2) if (Math.abs((c.x0 + c.x1) / 2 - rings[i] * S) < w * .28 && Math.abs((c.y0 + c.y1) / 2 - rings[i + 1] * S) < h * .28 && c.n < w * h * .45) return false; return true; });
  const P = C.map((_, i) => i), f = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; };
  // 近い点どうし（線で欠けた1文字）をまとめる
  const N = C.length, near = 1.1 * S; const ord = C.map((c, i) => i).sort((a, z) => C[a].x0 - C[z].x0);
  for (let a = 0; a < N; a++) for (let z = a + 1; z < N; z++) { const p = C[ord[a]], q = C[ord[z]]; if (q.x0 - p.x1 > near) { if (q.x0 - p.x0 > 72 * S) break; continue; } const gx = Math.max(p.x0, q.x0) - Math.min(p.x1, q.x1), gy = Math.max(p.y0, q.y0) - Math.min(p.y1, q.y1), ow = -gx / Math.min(p.x1 - p.x0, q.x1 - q.x0); if (gy <= near && (gx <= 2 || ow > .3) && gx <= near) P[f(ord[a])] = f(ord[z]); }
  const M = new Map(); C.forEach((c, i) => { const k = f(i), m = M.get(k); if (!m) M.set(k, { x0: c.x0, x1: c.x1, y0: c.y0, y1: c.y1, n: c.n, cx: c.cx * c.n, cy: c.cy * c.n, ids: [c.id] }); else { m.x0 = Math.min(m.x0, c.x0); m.x1 = Math.max(m.x1, c.x1); m.y0 = Math.min(m.y0, c.y0); m.y1 = Math.max(m.y1, c.y1); m.n += c.n; m.cx += c.cx * c.n; m.cy += c.cy * c.n; m.ids.push(c.id); } });
  const D = [...M.values()].map(m => Object.assign(m, { cx: m.cx / m.n, cy: m.cy / m.n, w: m.x1 - m.x0, h: m.y1 - m.y0 }));
  const big = D.filter(m => m.h >= 2.6 * S && m.h <= 48 * S && m.w <= m.h * 5), sm = D.filter(m => !big.includes(m)), Q = big.map((_, i) => i), t = i => { while (Q[i] !== i) i = Q[i] = Q[Q[i]]; return i; };
  for (let i = 0; i < big.length; i++) for (let j = i + 1; j < big.length; j++) { const p = big[i], q = big[j], H = Math.max(p.h, q.h), L = Math.min(p.h, q.h), gx = Math.max(p.x0, q.x0) - Math.min(p.x1, q.x1), oy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (gx < H * 1.7 && oy > L * .35 && L > H * .33) Q[t(i)] = t(j); }
  const G = new Map(); big.forEach((m, i) => { const k = t(i); (G.get(k) || G.set(k, []).get(k)).push(m); });
  const box = L => ({ x0: Math.min(...L.map(m => m.x0)), x1: Math.max(...L.map(m => m.x1)), y0: Math.min(...L.map(m => m.y0)), y1: Math.max(...L.map(m => m.y1)) }), high = L => { const hs = L.map(m => m.h).sort((a, z) => z - a); return hs[Math.min(hs.length - 1, Math.floor(hs.length * .3))]; };
  // 1つの組に書いてあるタイムは1つ: となりの切れはし・間をあけて書いた続きを、広がらなくなるまで足す
  let A = [...G.values()].map(L => ({ L, B: box(L), hd: high(L) })).sort((a, z) => z.L.length * z.hd - a.L.length * a.hd); const used = new Set();
  for (const g of A) { if (g.gone) continue; for (let go = 1; go;) { go = 0;
    for (const q of A) { if (q === g || q.gone) continue; const H = Math.max(g.hd, q.hd), l = Math.min(g.hd, q.hd), gx = Math.max(g.B.x0, q.B.x0) - Math.min(g.B.x1, q.B.x1), oy = Math.min(g.B.y1, q.B.y1) - Math.max(g.B.y0, q.B.y0), h = Math.min(g.B.y1 - g.B.y0, q.B.y1 - q.B.y0); if (gx < H * 2.4 && oy > h * .5 && l > H * (gx < H * .5 ? .22 : .38)) { q.gone = 1; g.L = g.L.concat(q.L); g.B = box(g.L); g.hd = high(g.L); go = 1; } }
    for (const m of sm) { if (used.has(m) || Math.max(m.w, m.h) < Math.max(g.hd * .15, 1.2 * S) || m.w > g.hd * 1.6) continue; const gx = Math.max(m.x0 - g.B.x1, g.B.x0 - m.x1); if (gx < g.hd * .7 && m.cy > g.B.y0 - g.hd * .15 && m.cy < g.B.y1 + g.hd * .15) { used.add(m); g.L.push(m); g.B = box(g.L); go = 1; } } } }
  for (const { L, B, hd, gone } of A) { if (gone) continue;
    const V = L.filter(m => m.h > hd * .5), wide = (B.x1 - B.x0) / hd, n = V.reduce((s, m) => s + Math.max(1, Math.round(m.w / (m.h * .95))), 0), cy = V.reduce((s, m) => s + m.cy, 0) / V.length;
    let zi = zones.findIndex(z => cy / S >= z[0] && cy / S < z[1]); if (zi < 0) zi = cy / S < zones[0][0] ? 0 : zones.length - 1;
    const e = hd * .35; sm.forEach(m => { if (!used.has(m) && m.cx > B.x0 - e && m.cx < B.x1 + e && m.cy > B.y0 - e && m.cy < B.y1 + e) { used.add(m); L.push(m); } });
    // すぐ横に、まとめきれなかった手書きが残っている → 桁が抜けているかもしれない
    const rest = out.some(c => { if (c.gone || c.y1 - c.y0 < hd * .4 || c.y1 - c.y0 > hd * 1.8 || L.some(m => m.ids.includes(c.id))) return false; const oy = Math.min(c.y1, B.y1) - Math.max(c.y0, B.y0), gx = Math.max(c.x0 - B.x1, B.x0 - c.x1); return oy > (c.y1 - c.y0) * .6 && gx < hd * 4 && C.includes(c); });
    Z[zi].push({ L, B, hd, n, wide, rest, score: Math.min(n, 6) * Math.sqrt(hd / S) * (wide > 1.3 ? 1 : .3) });
  }
  return { lab, Z: Z.map(z => z.sort((a, c) => c.score - a.score)) };
}
// ---- 数字の部品へ渡す形（24×176 を2枚: 手書き・印刷で隠れた所）。大きさ・線の太さ・傾きをそろえる
const IH = 24, IW = 176;
function strip(o, lab, va, IM) {
  const big = o.L.filter(m => m.h > o.hd * .5), n = big.length; let a = 0;
  // 行の傾き: 全体の高さがいちばん低くなる向き。字の大きさは、欠けて小さく見えないように行の高さとも比べる
  const ext = q => { const c = Math.cos(q), d = Math.sin(q); let l = 1e9, u = -1e9; big.forEach(m => { for (const x of [m.x0, m.x1]) for (const y of [m.y0, m.y1]) { const v = c * y - d * x; if (v < l) l = v; if (v > u) u = v; } }); return u - l; }; const e0 = ext(0); let em = e0 * .95; if (n > 2) for (let q = -.36; q < .37; q += .03) { const v = ext(q) * (1 + .2 * Math.abs(q)); if (v < em) { em = v; a = q; } } const hd = Math.max(o.hd, ext(a) * .85);
  const ids = new Set(o.L.flatMap(m => m.ids)), B = o.L.reduce((q, m) => ({ x0: Math.min(q.x0, m.x0), x1: Math.max(q.x1, m.x1), y0: Math.min(q.y0, m.y0), y1: Math.max(q.y1, m.y1) }), { x0: 1e9, x1: 0, y0: 1e9, y1: 0 }), pad = 8, w = B.x1 - B.x0 + pad * 2, h = B.y1 - B.y0 + pad * 2, b = new Uint8Array(w * h); let area = 0, edge = 0;
  for (let y = B.y0; y < B.y1; y++) for (let x = B.x0; x < B.x1; x++) if (ids.has(lab[y * FW + x])) b[(y - B.y0 + pad) * w + x - B.x0 + pad] = 1;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (b[i]) { area++; if (!b[i - 1] || !b[i + 1] || !b[i - w] || !b[i + w]) edge++; } }
  const sw = edge ? 2 * area / edge : 2, k0 = 17 / hd * va[1], r = Math.round(Math.max(0, (1.95 / k0 - sw) / 2 + va[2] / k0)), t = r ? grow(b, w, h, Math.min(r, 7)) : b, I = integral(t, w, h), W1 = w + 1;
  const ca = Math.cos(a), sa = Math.sin(a), cx = w / 2, cy = h / 2; let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; big.concat(o.L).forEach((m, i) => { for (const [x, y] of [[m.x0, m.y0], [m.x1, m.y0], [m.x0, m.y1], [m.x1, m.y1]]) { const X = x - B.x0 + pad - cx, Y = y - B.y0 + pad - cy, u = ca * X + sa * Y, v = -sa * X + ca * Y; u0 = Math.min(u0, u); u1 = Math.max(u1, u); if (i < n) { v0 = Math.min(v0, v); v1 = Math.max(v1, v); } } });
  const ky = k0, kx = Math.min(k0, (IW - 10) / (u1 - u0)), vm = (v0 + v1) / 2, out = new Float32Array(2 * IH * IW), WP = FW + 1, ox = B.x0 - pad, oy = B.y0 - pad, rx = .5 / kx, ry = .5 / ky;
  for (let y = 0; y < IH; y++) for (let x = 0; x < IW; x++) { const v = (y + .5 - IH / 2) / ky + vm, u = (x + .5 - 5) / kx + u0 - va[0] * (v - vm), X = ca * u - sa * v + cx, Y = sa * u + ca * v + cy, l = Math.max(0, Math.round(X - rx)), q = Math.min(w, Math.round(X + rx)), c = Math.max(0, Math.round(Y - ry)), d = Math.min(h, Math.round(Y + ry)); { const a0 = Math.max(0, Math.min(FW, Math.round(X - rx) + ox)), a1 = Math.max(0, Math.min(FW, Math.round(X + rx) + ox)), b0 = Math.max(0, Math.min(FH, Math.round(Y - ry) + oy)), b1 = Math.max(0, Math.min(FH, Math.round(Y + ry) + oy)); if (a1 > a0 && b1 > b0) out[IH * IW + y * IW + x] = (IM[b1 * WP + a1] - IM[b0 * WP + a1] - IM[b1 * WP + a0] + IM[b0 * WP + a0]) / ((a1 - a0) * (b1 - b0)); } if (q <= l || d <= c) continue; out[y * IW + x] = (I[d * W1 + q] - I[c * W1 + q] - I[d * W1 + l] + I[c * W1 + l]) / ((q - l) * (d - c)); }
  return out;
}
// ---- 数字の部品（出力 88 こま × 12: 0〜9・区切り・空き）
async function load() { if (ses) return; if (!self.ort) importScripts('ort.wasm.min.js'); ort.env.wasm.wasmPaths = self.location.href.replace(/[^/]*$/, ''); ort.env.wasm.numThreads = 1; ses = await ort.InferenceSession.create('time-1.onnx', { executionProviders: ['wasm'] }); }
async function logp(X) { const n = X.length, a = new Float32Array(n * 2 * IH * IW); X.forEach((x, i) => a.set(x, i * 2 * IH * IW)); const r = await ses.run({ x: new ort.Tensor('float32', a, [n, 2, IH, IW]) }), y = r.y, [, TT, K] = y.dims, o = []; for (let i = 0; i < n; i++) { const L = []; for (let t = 0; t < TT; t++) { const p = y.data.subarray((i * TT + t) * K, (i * TT + t + 1) * K), m = Math.max(...p); let s = 0; const e = Array.from(p, v => { const q = Math.exp(v - m); s += q; return q; }); L.push(e.map(v => v / s)); } o.push(L); } return o; }
// 同じ字を、かたむき・大きさ・太さを少し変えて5回読み、平均を取る（1回だけの思いこみを減らす）
const LOOK = [[0, 1, 0], [.16, 1, 0], [-.16, 1, 0], [0, .9, .25], [.06, 1.08, 0]];
function vote(Ls) { const M = new Map(); Ls.forEach(L => beam(L).forEach(o => { const k = o.cs === null ? '?' + o.raw : o.cs, m = M.get(k); if (m) { m.p += o.p / Ls.length; m.odd = Math.min(m.odd, o.odd); } else M.set(k, Object.assign({}, o, { p: o.p / Ls.length })); })); return [...M.values()].sort((a, z) => z.p * (z.cs === null ? .02 : 1) - a.p * (a.cs === null ? .02 : 1)).slice(0, 5); }
// いちばん確からしい並びと、その確かさ（タイムとして成り立つ物を優先する）
function beam(L) {
  let B = new Map([['', [1, 0]]]); for (const p of L) { const N = new Map(), add = (k, i, v) => { const q = N.get(k) || [0, 0]; q[i] += v; N.set(k, q); }; for (const [k, [b, n]] of B) { add(k, 0, (b + n) * p[11]); const l = k.length ? k.charCodeAt(k.length - 1) - 48 : -1; for (let c = 0; c < 11; c++) { if (p[c] < 1e-4) continue; if (c === l) { add(k, 1, n * p[c]); add(k + String.fromCharCode(48 + c), 1, b * p[c]); } else add(k + String.fromCharCode(48 + c), 1, (b + n) * p[c]); } } B = new Map([...N].sort((a, z) => z[1][0] + z[1][1] - a[1][0] - a[1][1]).slice(0, 14)); }
  const M = new Map(); let sum = 0; for (const [k, [b, n]] of B) { const v = b + n, q = toTime(k); sum += v; const key = q ? String(q.cs) : '?' + k.replace(/:/g, ''), o = M.get(key) || { cs: q ? q.cs : null, odd: q ? q.odd : 1, raw: k.replace(/:/g, '|'), p: 0 }; o.p += v; M.set(key, o); }
  return [...M.values()].map(o => Object.assign(o, { p: o.p / sum })).sort((a, z) => z.p * (z.cs === null ? .02 : 1) - a.p * (a.cs === null ? .02 : 1)).slice(0, 4);
}
// 並び（: が区切り）→ 1/100秒。odd: 形がめずらしいので確かめたい
function toTime(k) {
  const s = k.replace(/^:+|:+$/g, ''), d = s.replace(/:/g, ''), P = s.split(':'), n = d.length; if (n < 3 || n > 6) return null; let m = 0, sec, c, odd = 0;
  if (n === 3) { if (P.length === 2 && P[0].length === 2) { sec = +P[0]; c = +P[1] * 10; odd = 1; } else if (P.length === 2 && P[0].length === 1) { sec = +P[0]; c = +P[1]; } else return null; }
  else { c = +d.slice(-2); sec = +d.slice(-4, -2); m = +(d.slice(0, -4) || 0); if (P.length > 1 && P[P.length - 1].length !== 2) odd = 1; if (P.length === 3 && P[1].length !== 2) odd = 1; if (P.length === 2 && n > 4 && P[1].length !== 2 && P[1].length !== 4) odd = 1; }
  if (sec > 59) { if (m || sec > 99) return null; odd = 1; } if (m > 40) return null; return { cs: m * 6000 + sec * 100 + c, odd };
}
async function read(m) {
  const t = T[m.i], g = flat(t, m.H), q = hand(g, m.tp, t.lines), b = q.b, nm = same(q, m.names || t.names);
  // 下見: 氏名の合いかたと、印刷で説明できない黒の量だけを返す（そっくりなページのどちらかを決めるため）
  if (m.probe) { let ink = 0; for (let i = 0; i < b.length; i++) ink += b[i]; return { nm, ink }; }
  await load(); const IM = integral(q.M, FW, FH), { lab, Z } = groups(b, t.zones, t.rings), jobs = [], out = Z.map(z => ({ list: z.slice(0, 3).filter(o => o.n >= 2 || o.wide > 1.5) }));
  out.forEach(z => z.list.forEach(o => jobs.push(o))); if (jobs.length) { const V = m.one ? LOOK.slice(0, 1) : LOOK, n = V.length, L = await logp(jobs.flatMap(o => V.map(q => strip(o, lab, q, IM)))); jobs.forEach((o, i) => { o.c = vote(L.slice(i * n, i * n + n)); }); }
  const R = out.map((z, i) => { const L = z.list.map(o => ({ c: o.c, box: [o.B.x0 / S, o.B.y0 / S, o.B.x1 / S, o.B.y1 / S], hd: o.hd / S, n: Math.max(2, o.n), score: o.score, rest: o.rest, x: m.debug ? strip(o, lab, LOOK[0], IM) : null })).sort((a, q) => q.score * (q.c[0].cs === null ? .2 : .4 + q.c[0].p) - a.score * (a.c[0].cs === null ? .2 : .4 + a.c[0].p)); return { best: L[0] || null, more: L.slice(1).filter(o => o.n >= 3 && o.c[0].cs !== null && o.score > L[0].score * .5).length + (L[0] && L[0].rest ? 1 : 0), extra: Z[i].length }; });
  return { zones: R, nm, g, w: FW, h: FH, s: S, hand: m.debug ? b : null };
}
const J = { pages: m => { T = m.T; return T.length; }, load: async () => { await load(); return true; }, find: m => find(m.im, m.only), read };
let chain = Promise.resolve();
self.onmessage = e => { chain = chain.then(async () => { const m = e.data || {}; try { const res = await J[m.type](m), tr = res && res.g ? [res.g.buffer] : []; postMessage({ id: m.id, ok: true, res }, tr); } catch (x) { postMessage({ id: m.id, ok: false, err: String(x && x.message || x) }); } }); };
