// diff-speed: a fast drop-in for makefun-diff 1.0.0 (MIT).
// run({ old, new }) returns make.fun's patch of the two texts, a string,
// identical to makefun-diff 1.0.0's answer for the same input.
// Method: lines are interned to small integers (id = part id * 2 + has-newline),
// the common prefix and suffix are trimmed, then Myers's greedy search runs
// on integer arrays with its V rows kept for an exact backtrack that follows
// make.fun's tie-break (a deletion wins when both reach the same point).
// The patch is then written straight from the runs: 3 kept lines of context
// around each change run, runs at most 6 kept lines apart sharing a hunk.

/** Myers's greedy search on integer line arrays; returns its depth and V rows.
 *  Each V row is padded with -1 on both ends so the neighbours of the edge
 *  diagonals read as "no path" with no bounds checks. */
function myers(a, b, n, m) {
  const Vs = [];
  let x = 0;
  let y = 0;
  const lim0 = n < m ? n : m;
  while (x < lim0 && a[x] === b[x]) { x++; y++; }
  const v0 = new Int32Array(5);
  v0[0] = -1; v0[1] = -1; v0[3] = -1; v0[4] = -1;
  v0[2] = x;
  Vs.push(v0);
  if (x >= n && y >= m) return { D: 0, Vs };
  for (let d = 1; d <= n + m; d++) {
    const V = new Int32Array(2 * d + 5);
    V[0] = -1; V[1] = -1; V[2 * d + 3] = -1; V[2 * d + 4] = -1;
    const Vp = Vs[d - 1];
    for (let k = -d; k <= d; k += 2) {
      const pd = Vp[k + d];
      const pi = Vp[k + d + 2];
      const cd = pd >= 0 && pd < n;
      const ci = pi >= 0 && pi - k <= m;
      if (!cd && !ci) { V[k + d + 2] = -1; continue; }
      const ds = cd ? pd + 1 : -1;
      const is = ci ? pi : -1;
      let xx = ds >= is ? pd + 1 : pi;
      const lim = n < m + k ? n : m + k;
      while (xx < lim && a[xx] === b[xx - k]) xx++;
      const yy = xx - k;
      V[k + d + 2] = xx;
      if (xx >= n && yy >= m) { Vs.push(V); return { D: d, Vs }; }
    }
    Vs.push(V);
  }
  throw new Error('diff-speed: search ended without reaching both ends');
}

/** makefun-diff 1.0.0's answer for one case's input. */
export function run(input) {
  const pa = input.old.split('\n');
  const pb = input.new.split('\n');
  const ka = pa.length - 1;
  const kb = pb.length - 1;
  const n = ka + (pa[ka] !== '' ? 1 : 0);
  const m = kb + (pb[kb] !== '' ? 1 : 0);
  const mp = new Map();
  let ids = 0;
  const ia = new Int32Array(n);
  const ib = new Int32Array(m);
  for (let i = 0; i < n; i++) {
    const s = pa[i];
    let id = mp.get(s);
    if (id === undefined) { id = ids++; mp.set(s, id); }
    ia[i] = id * 2 + (i < ka ? 1 : 0);
  }
  for (let j = 0; j < m; j++) {
    const s = pb[j];
    let id = mp.get(s);
    if (id === undefined) { id = ids++; mp.set(s, id); }
    ib[j] = id * 2 + (j < kb ? 1 : 0);
  }
  let p = 0;
  while (p < n && p < m && ia[p] === ib[p]) p++;
  let s = 0;
  while (s < n - p && s < m - p && ia[n - 1 - s] === ib[m - 1 - s]) s++;
  const runs = [];
  const add = (k, c) => {
    if (c <= 0) return;
    const l = runs[runs.length - 1];
    if (l !== undefined && l[0] === k) l[1] += c;
    else runs.push([k, c]);
  };
  add(0, p);
  const n2 = n - p - s;
  const m2 = m - p - s;
  if (n2 === 0 && m2 === 0) {
    // nothing between the prefix and the suffix
  } else if (n2 === 0) add(2, m2);
  else if (m2 === 0) add(1, n2);
  else {
    const a = ia.subarray(p, n - s);
    const b = ib.subarray(p, m - s);
    const { D, Vs } = myers(a, b, n2, m2);
    const snakes = new Int32Array(D + 1);
    const moves = new Uint8Array(D + 1);
    let x = n2;
    let y = m2;
    for (let d = D; d >= 1; d--) {
      const Vp = Vs[d - 1];
      const k = x - y;
      const pd = Vp[k + d];
      const pi = Vp[k + d + 2];
      const cd = pd >= 0 && pd < n2;
      const ci = pi >= 0 && pi - k <= m2;
      const ds = cd ? pd + 1 : -1;
      const is = ci ? pi : -1;
      let x0;
      if (ds >= is) { moves[d] = 0; x0 = pd + 1; }
      else { moves[d] = 1; x0 = pi; }
      const y0 = x0 - k;
      snakes[d] = x - x0;
      if (moves[d] === 0) { x = x0 - 1; y = y0; }
      else { x = x0; y = y0 - 1; }
    }
    snakes[0] = x;
    add(0, snakes[0]);
    for (let d = 1; d <= D; d++) {
      add(moves[d] === 0 ? 1 : 2, 1);
      add(0, snakes[d]);
    }
  }
  add(0, s);
  const ch = [];
  let o = 0;
  let pp = 0;
  let del = 0;
  let ins = 0;
  for (const r of runs) {
    const k = r[0];
    const c = r[1];
    if (k === 0) { o += c; pp += c; continue; }
    let cur = ch[ch.length - 1];
    if (cur === undefined || cur.o + cur.dels !== o || cur.p + cur.ins !== pp) {
      cur = { o, p: pp, dels: 0, ins: 0 };
      ch.push(cur);
    }
    if (k === 1) { cur.dels += c; o += c; del += c; }
    else { cur.ins += c; pp += c; ins += c; }
  }
  const hunks = [];
  for (const c of ch) {
    const h = hunks[hunks.length - 1];
    const prev = h !== undefined ? h[h.length - 1] : undefined;
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 6) h.push(c);
    else hunks.push([c]);
  }
  const out = [`makefun-diff/1 old=${n} new=${m} hunks=${hunks.length} deleted=${del} inserted=${ins}\n`];
  for (const h of hunks) {
    const f = h[0];
    const l = h[h.length - 1];
    const os = Math.max(0, f.o - 3);
    const ns = f.p - (f.o - os);
    const af = Math.min(3, n - (l.o + l.dels));
    const oe = l.o + l.dels + af;
    const ne = l.p + l.ins + af;
    out.push(`@ ${os + 1} ${oe - os} ${ns + 1} ${ne - ns}\n`);
    let at = os;
    for (const c of h) {
      for (; at < c.o; at++) out.push('=', pa[at], at < ka ? '\n' : '\n%\n');
      for (let i = 0; i < c.dels; i++) out.push('-', pa[c.o + i], c.o + i < ka ? '\n' : '\n%\n');
      for (let i = 0; i < c.ins; i++) out.push('+', pb[c.p + i], c.p + i < kb ? '\n' : '\n%\n');
      at = c.o + c.dels;
    }
    for (; at < oe; at++) out.push('=', pa[at], at < ka ? '\n' : '\n%\n');
  }
  return out.join('');
}
