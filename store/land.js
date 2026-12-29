/* うちの店の数の組み立て（画面にさわらない計算だけ・node でも動く）。
 *   landing.json・landing_year.json（ヒッスルの毎日の束）→ 今月と年度の着地・日ごとの線
 *   getPlan・getStores（年間計画の窓口）→ この店の月の数（AllocCore と同じ計算）
 * 数は、ここで作り直さない。ヒッスルの着地をそのまま出し、線の途中だけを、去年の積み上がり方（sh）で結ぶ。
 * 店の一覧の並びは、親（hissuruStore.stores＝正の表の順）のまま。ここでは並べ替えない。 */
(function (root) {
  'use strict';
  var ALL = '全部門', DEPTS = ['農産', '畜産', '水産', '惣菜', '日配', 'グロッサリー'];
  var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
  var sum = function (a, f) { return a.reduce(function (t, x) { return t + f(x); }, 0); };
  var ymOf = function (s) { return s.slice(0, 4) + s.slice(5, 7); };
  var days = function (ym) { return new Date(+ym.slice(0, 4), +ym.slice(4), 0).getDate(); };
  var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  var row = function (rows, s, d) { return (rows || []).filter(function (r) { return r.s === s && r.d === d; })[0] || null; };
  var arr = function (rows, s, d) { var r = (rows || []).filter(function (x) { return x[0] === s && x[1] === d; })[0]; return r ? r[2] : null; };
  var WHY = {
    wait: 'このエリアは、今月の受払がまだ届いていません。届くと、着地のグラフが出ます。',
    no_mult: '12月・1月の見込みに使う去年の売れ方が無いので、着地は出していません。',
    check: '数の確かめが合わなかったので、着地は出していません。',
    none: 'この店の着地は、まだありません。'
  };

  /** 店1つの着地 → { ok:true, … } か { ok:false, why } */
  function land(L, Y, slug, today) {
    var a = ((L && L.areas) || []).filter(function (x) { return (x.stores || []).some(function (s) { return s.slug === slug; }); })[0];
    if (!a) return { ok: false, why: WHY.none };
    if (a.state) return { ok: false, why: WHY[a.state] || WHY.wait };
    var ms = a.months || [], t = ymOf(today), m = ms.filter(function (x) { return x.ym === t; })[0] || ms[ms.length - 1];
    if (!m) return { ok: false, why: WHY.wait };
    if (m.state !== 'ok') return { ok: false, why: WHY[m.state] || WHY.check };
    var al = row(m.rows, slug, ALL); if (!al || al.L == null) return { ok: false, why: WHY.none };
    var ya = ((Y && Y.areas) || []).filter(function (x) { return x.area === a.area && x.state === 'ok'; })[0] || null;
    var ym = ya ? (ya.months || []).filter(function (x) { return x.ym === m.ym; })[0] : null, n = days(m.ym), asof = +m.t.slice(8);
    // 日ごとの点（実績）。無ければ、締めた日の累計の1点だけ
    var ptx = ym && arr(ym.rows, slug, ALL) ? ym.t.map(function (x) { return +x.slice(8); }) : [asof];
    var pts = function (d, g) { var v = ym && arr(g ? ym.g : ym.rows, slug, d); return v && v.length === ptx.length ? v : null; };
    var one = function (r) { return r.c != null && ptx.length === 1 ? [r.c] : null; };
    var flat = []; for (var i = 1; i <= n; i++) flat.push(i / n);
    var depts = DEPTS.map(function (d) {
      var r = row(m.rows, slug, d); if (!r) return null;
      return { n: d, s: r, g: r.g || {}, ps: pts(d) || one(r), sh: ym && ym.sh && ym.sh[d] && ym.sh[d].length === n ? ym.sh[d] : flat };
    }).filter(Boolean);
    var out = { ok: true, area: a.area, ym: m.ym, y: +m.ym.slice(0, 4), m: +m.ym.slice(4), days: n, asof: m.t, est: !!m.est, seas: m.mult === 'table', ptx: ptx, depts: depts,
      all: { s: al, g: al.g || {}, ps: pts(ALL) || one(al), pg: pts(ALL, true) }, year: null };
    if (ya) {
      var y = row(ya.rows, slug, ALL), k = {};
      ya.rows.forEach(function (r) { if (r.s === slug && r.d !== ALL) k[r.d] = r; });
      if (y) out.year = { fy: Y.fy, kinds: ya.kinds, s: y, g: y.g || {}, d: k };
    }
    return out;
  }

  /** 今月の線（部門か全部門・売上か粗利）。acts＝下に出す「すること」・win＝その期間 */
  function lines(J, dept, kind, acts, win, today) {
    var D = dept === ALL ? null : J.depts.filter(function (d) { return d.n === dept; })[0]; if (dept !== ALL && !D) return null;
    var g = dept === ALL && J.all.g.L != null && !!J.all.pg, k = g && kind === 'g' ? 'g' : 's', src = D ? D.s : J.all[k], ps = D ? D.ps : (k === 'g' ? J.all.pg : J.all.ps);
    var o = { kind: k, hasG: g, src: src, need: src.B ? src.B - src.L : null, last: J.ptx[J.ptx.length - 1], today: null, sh: [0], act: null, fc: null, goal: null, ly: null, dAct: null, dFc: null, dUp: null, back: 0, back1: 0 }, i;
    if (ymOf(today) === J.ym) o.today = +today.slice(8);
    o.back = sum(acts, function (a) { return a.eff; });
    if (!ps || src.L == null) return o;
    var wt = function (d) { return (k === 'g' ? d.g.B || d.g.P : d.s.B || d.s.P) || 0; }, W = sum(J.depts, wt);
    for (i = 0; i < J.days; i++) o.sh.push(D ? D.sh[i] : W ? sum(J.depts, function (d) { return d.sh[i] * wt(d); }) / W : (i + 1) / J.days);
    var c = ps[ps.length - 1], base = o.sh[o.last], rest = 1 - base;
    o.act = [[0, 0]].concat(J.ptx.map(function (x, n) { return [x, ps[n]]; }));
    if (J.est && rest > 1e-6) { o.fc = []; for (i = o.last; i <= J.days; i++) o.fc.push([i, c + (src.L - c) * (o.sh[i] - base) / rest]); }
    o.goal = src.B ? o.sh.map(function (v, n) { return [n, v * src.B]; }) : null;
    o.ly = src.P ? o.sh.map(function (v, n) { return [n, v * src.P]; }) : null;
    if (!o.goal) return o;
    var off = function (a) { return a.map(function (p) { return [p[0], p[1] - o.goal[p[0]][1]]; }); };
    o.dAct = off(o.act); o.dFc = o.fc ? off(o.fc) : null;
    // 「すること」の粗利は、その期間の日に、同じ数ずつ足す（月をまたぐ期間は、今月の日の分だけ）
    if (k === 'g' && acts.length && win && o.dFc && o.today != null) {
      var on = {}, d1 = win.pairs.map(function (p) { return p[0]; }).filter(function (x) { return ymOf(x) === J.ym; });
      d1.forEach(function (x) { on[+x.slice(8)] = 1; });
      if (d1.length) {
        var add = 0, st = Math.max(o.last, +d1[0].slice(8) - 1); o.dUp = [];
        o.dFc.forEach(function (p) { if (on[p[0]]) add += o.back / win.pairs.length; if (p[0] >= st) o.dUp.push([p[0], p[1] + add]); });
        o.back1 = add;
      }
    }
    return o;
  }

  /* ---- 年間計画 ---- */
  var nk = function (s) { return String(s).normalize('NFKC').replace(/薮/g, '藪').replace(/\s+|店$|^JAF?|^A&?コープ|^A&?COOP/gi, ''); };
  /** 計画の店の一覧から、この店の番号を見つける（店番号が分かっていれば、それ。無ければ同じエリアの同じ名前） */
  function storeNo(list, st, code) {
    if (code && list.some(function (x) { return String(x.no) === String(code); })) return Number(code);
    var a = list.filter(function (x) { return x.area === st.area; }), k = nk(st.short), h = a.filter(function (x) { return nk(x.name) === k; });
    if (!h.length) h = a.filter(function (x) { var n = nk(x.name); return n.length > 1 && k.length > 1 && (n.slice(-k.length) === k || k.slice(-n.length) === n); });
    return h.length === 1 ? h[0].no : null;
  }
  /** pl＝getPlan の返事・got＝{ 部門: getStores の返事 } → この店の品（年の売上の多い順）。割り振りがまだの品は数だけ */
  function plan(pl, got, st, code, core) {
    var from = pl.meta.opsFrom, out = { year: pl.meta.year, label: pl.meta.label, period: pl.meta.period, from: from, items: [], yet: 0, noStore: false, steps: pl.steps || [] }, by = {};
    Object.keys(got).forEach(function (d) {
      var G = got[d]; if (!G || G.wait) return;
      var no = storeNo(G.stores, st, code), ord = {}; if (no == null) { out.noStore = true; return; }
      G.stores.forEach(function (x) { ord[x.no] = x.order; });
      G.rows.forEach(function (r) { by[r.id] = { r: r, no: no, ord: ord }; });
    });
    pl.items.forEach(function (it) {
      if (it.area && it.area !== '全社' && it.area !== st.area) return;
      var h = by[it.id]; if (!h || !Object.keys(h.r.w || {}).length) { out.yet++; return; }
      var line = { months: it.months, w: h.r.w, fx: h.r.fx || {} }, q = it.months.map(function (_, m) { var x = core.monthOf(line, m, h.ord).q; return has(x, h.no) ? x[h.no] : 0; });
      if (!q.some(Boolean)) return;                                                     // この店では売らない品
      var yq = sum(q.slice(from), Number);
      out.items.push({ id: it.id, d: it.dept, n: it.name, c: it.cat, p: it.price, q: q, yq: yq, ya: it.price ? yq * it.price : null });
    });
    out.items.sort(function (a, b) { return (b.ya || 0) - (a.ya || 0) || b.yq - a.yq; });
    return out;
  }
  var api = { ALL: ALL, DEPTS: DEPTS, land: land, lines: lines, plan: plan, storeNo: storeNo, iso: iso, ymOf: ymOf, sum: sum, WHY: WHY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StoreLand = api;
})(typeof self !== 'undefined' ? self : this);
