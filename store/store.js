/* うちの店（ヒッスルの店舗用の入口の中・読むだけ）。親の window.hissuruStore から店・部門・読む口を受け取る。
 *   着地・年度 … weekly/landing.json・landing_year.json（組み立ては land.js）
 *   すること・主役・ロス・品ぞろえ・行事 … storehome/<slug>.json（届くまで、その節は出さない）
 *   年間計画 … 計画の窓口の getPlan・getStores（節が見えたときに読む。店のアカウントは見るだけ） */
(function () {
  'use strict';
  var up = null; try { up = window.parent !== window && window.parent.hissuruStore ? window.parent.hissuruStore : null; } catch (_) { up = null; }
  if (!up) { location.replace('../?mode=viewer'); return; }       // このページだけを開いた＝店舗用の入口へ
  var SL = window.StoreLand, ALL = SL.ALL, sum = SL.sum, $ = function (id) { return document.getElementById(id); };
  var S = { slug: '', dept: ALL, kind: 'g', planAll: false }, D = { L: null, Y: null, ix: null, stores: [] }, J = null, C = null, HOME = {}, P = { state: 'idle', pl: null, got: {}, job: null, steps: [], tok: '' }, boot = '';
  var COL = { '農産': ['#2f855a', '#ecf6ee'], '畜産': ['#a8552e', '#fbefe8'], '水産': ['#0e7c86', '#e6f3f4'], '惣菜': ['#b7650b', '#fdf2df'], '日配': ['#6a4fb6', '#f0edfa'], 'グロッサリー': ['#77701d', '#f3f2e0'], 'ベーカリー': ['#8a6a3a', '#f7f0e4'] };   // 部門の色の正の表と同じ（試験で照らす）
  var WHO = { '農産': '農産の主任', '畜産': '畜産の主任', '水産': '水産の主任', '惣菜': '惣菜の主任', '日配': '日配の担当', 'グロッサリー': 'グロッサリーの担当' };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (n) { var s = String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, ','); return (Math.round(n) < 0 ? '−' : '') + s; };
  var sgn = function (n) { return (Math.round(n) > 0 ? '+' : '') + num(n); }, K = function (v) { return num(v / 1000); }, SK = function (v) { return sgn(v / 1000); };
  var pt = function (v) { return (v > 0.04 ? '+' : v < -0.04 ? '−' : '±') + Math.abs(v).toFixed(1); };
  var css = function (d) { var c = COL[d] || ['#475569', '#f1f5f9']; return '--dc:' + c[0] + ';--db:' + c[1]; };
  var day = function (s) { return new Date(s + 'T00:00:00'); }, wd = function (s) { return '日月火水木金土'[day(s).getDay()]; };
  var md = function (s) { var d = day(s); return (d.getMonth() + 1) + '/' + d.getDate(); }, mdw = function (s) { return md(s) + '（' + wd(s) + '）'; }, rng = function (a) { return md(a[0]) + '〜' + md(a[1]); };
  var inDept = function (n) { return S.dept === ALL || S.dept === n || (S.dept === '惣菜' && n === 'ベーカリー'); }, gb = function (v) { return v >= 0 ? 'good' : 'bad'; };
  var AI = function (t) { return ' <span class="ai">' + t + '</span>'; }, today = function () { return up.today ? up.today() : SL.iso(new Date()); };
  var st = function () { return D.stores.filter(function (x) { return x.slug === S.slug; })[0]; }, H = function () { return HOME[S.slug] && HOME[S.slug].j || null; };
  var waiting = function () { return !!(HOME[S.slug] && HOME[S.slug].wait); }, live = function () { return !!H() && H().win.to >= today(); }, week = function (w) { return w.name === 'これからの7日'; };
  var lyDays = function () { var w = H().win; return w.pairs.filter(function (p) { return w.miss.indexOf(p[0]) < 0; }).map(function (p) { return p[1]; }); };

  function calc() {
    var n = {}, all = live() ? H().acts.filter(function (a) { return inDept(a.d); }) : [];
    var acts = all.filter(function (a) { n[a.d] = (n[a.d] || 0) + 1; return S.dept !== ALL || n[a.d] <= 2; }).slice(0, 3);
    return { o: J.ok ? SL.lines(J, S.dept, S.kind, acts, H() && H().win, today()) : null, acts: acts, more: all.length - acts.length, back: sum(acts, function (a) { return a.eff; }) };
  }
  /* ---- 左の目次 ---- */
  function secs() {
    var h = H(), a = [['s1', '今月の着地']];
    if (h || waiting()) a.push(['s2', 'すること']);
    if (live()) a.push(['s3', '主役の品と数の目安']);
    a.push(['s8', '年間計画']);
    if (J.ok && J.year) a.push(['s6', '年度の着地']);
    if (h) a.push(['s4', 'ロス'], ['s7', '品ぞろえの見直し'], ['s5', '次の行事の準備']);
    return a;
  }
  function nav() {
    var it = function (n, nm, at, c, sty) { return '<button type="button" class="it' + c + '"' + (sty ? ' style="' + sty + '"' : '') + ' ' + at + ' title="' + nm + '"><span class="no">' + n + '</span><span class="nm">' + nm + '</span></button>'; };
    $('nav').innerHTML = '<h2>この画面</h2><div class="grp">' + secs().map(function (s, i) { return it(i + 1, s[1], 'data-sec="' + s[0] + '"', ''); }).join('') + '</div>' +
      '<h2>部門</h2><div class="grp">' + [ALL].concat(SL.DEPTS).map(function (n) { var on = S.dept === n; return it(n === ALL ? '全' : n.charAt(0), n, 'data-dept="' + n + '" aria-pressed="' + on + '"', ' dp' + (on ? ' on' : ''), n === ALL ? '' : css(n)); }).join('') + '</div>' +
      '<h2>くわしく見る</h2><div class="grp">' + it('表', '実績の表', 'data-table="1"', '') + '</div>';
  }
  /* ---- 今月の着地 ---- */
  function secTop() {
    var o = C.o, who = S.dept === ALL ? '' : S.dept + 'の';
    if (!J.ok || !o) return '<section id="s1"><div class="card"><div class="top"><h2>' + (J.ok ? S.dept + 'の着地は、この店にはありません' : '今月の着地は、まだ出せません') + '</h2></div><p class="nt">' + esc(J.ok ? 'この部門の受払がありません。' : J.why) + '</p></div></section>';
    var k = o.kind === 'g' ? '粗利' : '売上', h = J.m + '月の' + who + k + 'は <b>' + K(o.src.L) + '千円</b> ' + (J.est ? 'に着地する見込み。' : 'でした。');
    if (o.need != null) h += o.need <= 0 ? '目標を <b>' + K(-o.need) + '千円</b> ' + (J.est ? '上回ります' : '上回りました') : J.est ? '目標まで、あと <em>' + K(o.need) + '千円</em>' : '目標に <em>' + K(o.need) + '千円</em> 届きませんでした';
    // 足せるのは、着地の月に入る日の分だけ（月をまたぐ・年が明けて前の月の着地がまだ出ている間）
    var wp = C.acts.length ? H().win.pairs : [], wm = wp.filter(function (p) { return p[0].slice(0, 7).replace('-', '') === J.ym; }).length, wk = wm < wp.length;
    if (wm) h += '。下の' + C.acts.length + 'つで' + (wk ? '、今月は' : '') + (o.kind === 'g' ? '' : wk ? '粗利を' : '、粗利を') + ' <b>+' + K(C.back * wm / wp.length) + '千円</b>';
    var kp = function (l, v, a) { return '<div class="kpi"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + a.map(function (x) { return x ? '<div class="c">' + x[0] + ' <b class="' + gb(x[1]) + '">' + x[2] + '</b></div>' : ''; }).join('') + '</div>'; };
    var df = function (l, a, b) { return a != null && b ? [l, a - b, SK(a - b)] : null; }, end = J.est ? 'の着地' : '';
    var s = S.dept === ALL ? J.all.s : o.src, g = S.dept === ALL && o.hasG ? J.all.g : null, Yr = J.year, yg = Yr && S.dept === ALL && Yr.g.L != null, y = Yr ? (S.dept === ALL ? (yg ? Yr.g : Yr.s) : Yr.d[S.dept]) : null;
    var tg = g ? '<div class="segx" role="group" aria-label="見る数">' + [['g', '粗利'], ['s', '売上']].map(function (x) { var on = o.kind === x[0]; return '<button type="button" data-kind="' + x[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + x[1] + '</button>'; }).join('') + '</div>' : S.dept === ALL ? '' : '<span class="nt">部門の粗利は、棚卸しまでぶれるので売上で見ます</span>';
    var ln = function (c, t, da) { return '<span><i class="ln' + (da ? ' da' : '') + '" style="border-color:' + c + '"></i>' + t + '</span>'; }, fig = function (cap, body) { return '<figure><figcaption>' + cap + '</figcaption>' + body + '</figure>'; };
    var figs = '<div class="land">' + (o.act ? fig('<b>月末までの' + k + 'の積み上げ</b>（千円）' + tg, '<div class="ch" id="chA"></div><div class="key">' + ln('#1565c0', '実績') + (o.fc ? ln('#1565c0', '見込み', 1) : '') + (o.goal ? ln('#0f172a', '目標') : '') + (o.ly ? ln('#94a3b8', '去年') : '') + '</div>') +
      (o.goal ? fig('<b>目標との差</b>（千円・太い0の線が目標）', '<div class="ch" id="chB"></div><div class="key">' + (o.dFc ? ln('#64748b', o.dUp ? 'このまま' : '見込み', 1) : ln('#334155', '実績')) + (o.dUp ? ln('#1565c0', '下の' + C.acts.length + 'つをすると') : '') + '<button type="button" class="q" data-pop="line">線の作り方</button></div>') : '') : '') +
      fig('<b>どの部門が足りないか</b>（売上' + end + ' − 目標・千円）', deptBars()) + '</div>';
    return '<section id="s1"><div class="card"><div class="top"><h2>' + h + '</h2><div class="kpis">' +
      (g ? kp('粗利' + end + '（千円）', K(g.L), [df('目標と', g.L, g.B), df('去年と', g.L, g.P)]) : '') + kp('売上' + end + '（千円）', K(s.L), [df('目標と', s.L, s.B), J.est ? df('先週の見込みと', s.L, s.Lp) : df('去年と', s.L, s.P)]) + (y && y.L != null ? kp((yg ? '年度の粗利' : '年度の売上') + '（千円）', K(y.L), [df('予算と', y.L, y.B)]) : '') + '</div></div>' + figs + '</div></section>';
  }
  function deptBars() {
    var a = J.depts.filter(function (d) { return d.s.L != null && d.s.B; }).map(function (d) { return { n: d.n, v: d.s.L - d.s.B }; }), vs = a.map(function (x) { return x.v; }).concat([0]), hi = Math.max.apply(null, vs), lo = Math.min.apply(null, vs), W = (hi - lo) || 1, z = -lo / W * 100;
    if (!a.length) return '<p class="nt">部門ごとの目標がありません</p>';
    return '<div class="db">' + a.map(function (x) {
      var w = Math.abs(x.v) / W * 100, l = x.v < 0 ? z - w : z;
      return '<button type="button" data-dept="' + x.n + '" class="' + (S.dept === x.n ? 'on' : '') + '" style="' + css(x.n) + '"><span class="n">' + x.n + '</span><span class="b"><i style="left:' + l + '%;width:' + w + '%;background:' + (x.v < 0 ? 'var(--bad)' : 'var(--good)') + '"></i><u style="left:' + z + '%"></u></span><span class="r ' + gb(x.v) + '">' + SK(x.v) + '</span></button>';
    }).join('') + '</div><p class="nt">部門を押すと、その部門だけになります</p>';
  }
  /* ---- 線の図 ---- */
  function nice(v) { var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
  function chart(host, g) {
    var W = host.clientWidth, HH = host.clientHeight, o = C.o; if (W < 80 || HH < 80) return;   // 印刷中は箱の高さが無い＝前に描いた図のまま（紙の幅へは viewBox が縮める）
    var sm = W < 460, R = sm ? 108 : 140, T = 24, B = 30, ph = HH - T - B, all = [0], s = '', v, k, gp = 20;
    g.series.forEach(function (q) { q.p.forEach(function (p) { all.push(p[1]); }); });
    var hi = Math.max.apply(null, all), lo = Math.min.apply(null, all), pad = (hi - lo) * 0.08; if (g.zero) { hi += pad; lo -= pad; } else hi *= 1.04; if (hi - lo < 1) hi = lo + 1;
    var stp = nice((hi - lo) / 4), wd1 = 0; for (v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) wd1 = Math.max(wd1, (g.zero ? SK(v) : K(v)).length);
    var L = Math.max(sm ? 46 : 54, wd1 * 8 + 14), pw = W - L - R, X = function (d) { return L + d / J.days * pw; }, Y = function (n) { return T + (hi - n) / (hi - lo) * ph; };
    var tx = function (x, y, a, c, t, x2) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + a + '" class="' + c + '"' + (x2 || '') + '>' + t + '</text>'; };
    for (v = Math.ceil(lo / stp) * stp; v <= hi; v += stp) { var z0 = g.zero && Math.abs(v) < 1; s += '<line x1="' + L + '" x2="' + (L + pw) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + (z0 ? '#0f172a' : '#e2e8f0') + '" stroke-width="' + (z0 ? 2.5 : 1) + '"/>' + tx(L - 7, Y(v) + 5, 'end', 'ax', g.zero ? SK(v) : K(v)); }
    var tk = [1]; for (k = 2; k < J.days; k++) if (new Date(J.y, J.m - 1, k).getDay() === 0 && X(k) - X(tk[tk.length - 1]) > 30 && X(J.days) - X(k) > 34) tk.push(k); tk.push(J.days);   // 日付は、日曜の区切り
    tk.forEach(function (d) { s += tx(X(d), HH - 7, 'middle', 'ax', (d === 1 || d === J.days ? J.m + '/' : '') + d); });
    if (o.today != null && J.est) { var tl = o.today < 9; s += '<line x1="' + X(o.today) + '" x2="' + X(o.today) + '" y1="' + (T - 4) + '" y2="' + (T + ph) + '" stroke="#64748b" stroke-width="1.5"/>' + tx(X(o.today) + (tl ? 4 : -4), T - 7, tl ? 'start' : 'end', 'ax', 'きょう ' + o.today + '日'); }
    g.series.forEach(function (q) {
      s += '<polyline fill="none" stroke="' + q.c + '" stroke-width="' + (q.w || 2) + '" stroke-linejoin="round"' + (q.dash ? ' stroke-dasharray="6 5"' : '') + ' points="' + q.p.map(function (p) { return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '"/>';
      if (q.dots) q.p.forEach(function (p) { if (p[0]) s += '<circle cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="5" fill="' + q.c + '" stroke="#fff" stroke-width="2"/>'; });
      if (q.end) { var e = q.p[q.p.length - 1]; s += '<circle cx="' + X(e[0]) + '" cy="' + Y(e[1]) + '" r="5" fill="#fff" stroke="' + q.c + '" stroke-width="3"/>'; }
    });
    var lb = g.series.filter(function (q) { return q.lab; }).map(function (q) { return { y: Y(q.p[q.p.length - 1][1]), t: q.lab, c: q.tc || q.c, b: q.bold }; }).sort(function (a, b) { return a.y - b.y; });
    for (k = 1; k < lb.length; k++) lb[k].y = Math.max(lb[k].y, lb[k - 1].y + gp);   // 字が重ならないように、上下に離す
    if (lb.length) lb[lb.length - 1].y = Math.min(lb[lb.length - 1].y, T + ph - 6);
    for (k = lb.length - 2; k >= 0; k--) lb[k].y = Math.min(lb[k].y, lb[k + 1].y - gp);
    lb.forEach(function (q) { s += tx(L + pw + 10, q.y + 5, 'start', 'lb', q.t, ' fill="' + q.c + '"' + (q.b ? ' style="font-weight:700"' : '')); });
    host.innerHTML = '<svg width="' + W + '" height="' + HH + '" viewBox="0 0 ' + W + ' ' + HH + '" preserveAspectRatio="xMinYMid meet" role="img" aria-label="' + esc(g.label) + '">' + s + '<line class="hv" y1="' + T + '" y2="' + (T + ph) + '" stroke="#64748b" stroke-dasharray="2 3" visibility="hidden"/></svg><div class="tip" hidden></div>';
    var tip = host.querySelector('.tip'), hv = host.querySelector('.hv');
    host.onpointermove = host.onpointerdown = function (e) {
      var x = e.clientX - host.getBoundingClientRect().left, d = Math.max(1, Math.min(J.days, Math.round((x - L) / pw * J.days)));
      if (d < o.last || !o.fc) d = J.ptx.reduce(function (a, b) { return Math.abs(b - d) < Math.abs(a - d) ? b : a; });   // 実績のある日に寄せる
      hv.setAttribute('x1', X(d)); hv.setAttribute('x2', X(d)); hv.setAttribute('visibility', 'visible'); tip.hidden = false; tip.innerHTML = '<b>' + J.m + '/' + d + '</b>' + g.tip(d).map(function (r) { return '<div>' + r[0] + ' <b>' + r[1] + '</b></div>'; }).join('');
      tip.style.left = Math.max(0, X(d) + 12 + tip.offsetWidth > W ? X(d) - 12 - tip.offsetWidth : X(d) + 12) + 'px';
    };
    host.onpointerleave = function () { tip.hidden = true; hv.setAttribute('visibility', 'hidden'); };
  }
  function draw() {
    if (!C || !$('chA')) return; var o = C.o, sm = $('chA').clientWidth < 460, at = function (a, d) { if (a) for (var i = 0; i < a.length; i++) if (a[i][0] === d) return a[i][1]; return null; }, n = C.acts.length;
    chart($('chA'), { label: '月末の' + (J.est ? '着地' : '実績') + ' ' + K(o.src.L) + '千円' + (o.goal ? '・目標 ' + K(o.src.B) + '千円' : ''), series: (o.ly ? [{ p: o.ly, c: '#94a3b8', tc: '#56657a', lab: '去年 ' + K(o.src.P) }] : []).concat(o.goal ? [{ p: o.goal, c: '#0f172a', w: 1.6, lab: '目標 ' + K(o.src.B) }] : [], o.fc ? [{ p: o.fc, c: '#1565c0', w: 3, dash: 1, end: 1, bold: 1, lab: '着地 ' + K(o.src.L) }] : [], [{ p: o.act, c: '#1565c0', w: 3, dots: 1, lab: o.fc ? '' : '実績 ' + K(o.src.L), bold: 1 }]),
      tip: function (d) { var a = at(o.act, d), f = d > o.last ? at(o.fc, d) : null; return (a != null ? [['実績', K(a)]] : f != null ? [['見込み', K(f)]] : []).concat(o.goal ? [['目標', K(o.goal[d][1])]] : [], o.ly ? [['去年', K(o.ly[d][1])]] : []); } });
    if (!$('chB')) return;
    var z = o.dFc || o.dAct, e = z[z.length - 1][1], u = o.dUp ? o.dUp[o.dUp.length - 1][1] : null, ec = e < 0 ? '#c62828' : '#1565c0';
    chart($('chB'), { zero: 1, label: '目標との差は月末に ' + SK(e) + '千円', series: (o.dFc ? [{ p: o.dFc, c: '#64748b', w: 2.5, dash: 1, end: 1, lab: (sm ? '' : o.dUp ? 'このまま ' : '着地 ') + SK(e), tc: ec, bold: 1 }] : []).concat([{ p: o.dAct, c: '#334155', w: 3, dots: 1, lab: o.dFc ? '' : SK(e), tc: ec, bold: 1 }], o.dUp ? [{ p: o.dUp, c: '#1565c0', w: 3, end: 1, bold: 1, lab: (sm ? '' : n + 'つで ') + SK(u) }] : []),
      tip: function (d) { var a = at(o.dAct, d), f = d > o.last ? at(o.dFc, d) : null, g = at(o.dUp, d); return (a != null ? [['実績と目標の差', SK(a)]] : f != null ? [['見込みと目標の差', SK(f)]] : []).concat(g != null ? [[n + 'つをすると', SK(g)]] : []); } });
  }
  /* ---- すること ---- */
  var FIRST = { '惣菜': '1回目に作る数', '畜産': '朝に並べる数', '水産': '朝に並べる数', '農産': '朝に並べる数', '日配': '1日の発注', 'グロッサリー': '1日の発注' };
  var mini = function (h, rows) { return '<table class="mini"><thead><tr>' + h.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; };
  var on = function (x) { return '<small class="lyn">' + mdw(x.day) + '</small>'; };
  function upTable(a, n) { return mini(['増やす品<small>日</small>', '去年の数<small>売り終わり</small>', '今年の目安<small>個</small>'], a.up.items.slice(0, n).map(function (x) { return [esc(x.n) + on(x), num(x.ly) + '<small class="bad">' + esc(x.last) + '</small>', '<b>' + num(x.to) + '</b>']; })); }
  function dnTable(a, n) { return mini(['減らす品<small>日</small>', '去年の数<small>うち値引き</small>', '今年の目安<small>個</small>'], a.dn.items.filter(function (x) { return x.dm > 0; }).slice(0, n).map(function (x) { return [esc(x.n) + on(x), num(x.dq) + '<small style="color:#a83a75">' + num(x.dm) + '</small>', '<b>' + num(x.to) + '</b>']; })); }
  function actText(a) {
    var w = H().win, ly = lyDays(), nm = week(w) ? '7日分' : esc(w.name), by = mdw(w.from), lab = [a.up ? '増やす ' + a.up.n + '品' : '', a.dn ? '減らす ' + a.dn.n + '品' : ''].filter(Boolean).join('・');
    if (a.t === 'make') return {
      title: a.d + 'の' + nm + 'の数を直す（' + lab + '）',
      why: '去年の ' + rng([ly[0], ly[ly.length - 1]]) + ' に、' + [a.up ? a.up.n + '品が閉店の3時間より前に売り終わった' : '', a.dn ? a.dn.n + '品は3つに1つ以上が値引き・廃棄になった' : ''].filter(Boolean).join('。') + '。',
      how: (a.up ? upTable(a, 4) : '') + (a.dn ? dnTable(a, 3) : ''), cust: a.up ? '夕方に来ても、' + (week(w) ? 'ほしい品' : nm + 'の品') + 'が残っている' : '見切りの札が減り、新しい品が並ぶ', by: by + 'の仕込み・発注から' };
    var r = function (c, m, x) { return (c[m] + (c.wok ? c[x] : 0)).toFixed(1); };
    return { title: a.d + 'の見切りを、去年の率に戻す', why: '見切りと廃棄の率が、去年の同じ28日より高い。' + a.cats.map(function (c) { return c.c + ' ' + r(c, 'm', 'w') + '%（去年 ' + r(c, 'bm', 'bw') + '%）'; }).join('・') + '。',
      how: mini(['品<small>1日あたり</small>', '売れた数<small>うち定価で</small>', FIRST[a.d] + '<small>目安・個</small>'], a.items.slice(0, 4).map(function (x) { return [esc(x.n), x.day.toFixed(1) + '<small class="lyn">' + x.reg.toFixed(1) + '</small>', '<b>' + Math.max(1, Math.round(x.reg)) + '</b>']; })) + '<p class="nt">残りは、売れ方を見てから足す' + (a.mdh ? '（いまは ' + a.mdh + '時台から値引き）' : '') + '</p>',
      cust: '夕方も、できたて・切りたてが並ぶ', by: by + 'から' };
  }
  /** POS の記録が5日より前で止まっているときは、いつまでの記録で作った案かを出す（欠けている事は隠さない） */
  var stale = function () { return (day(today()) - day(H().pos)) / 864e5 > 5 ? '<div class="old">POS の記録が ' + mdw(H().pos) + 'までの案です</div>' : ''; };
  function secActs() {
    var h = H(), w = h && h.win;
    if (!h) return waiting() ? '<section id="s2"><h2>すること</h2><div class="card wt" id="hw"></div></section>' : '';
    if (!live()) return '<section id="s2"><h2>すること</h2><div class="card">新しい案は、まだ届いていません（前の案は ' + mdw(w.to) + 'まで）</div></section>';
    var ttl = week(w) ? 'これからの7日にすること' : w.name === '年末' ? '年末までにすること' : esc(w.name) + 'にすること';
    if (!C.acts.length) return '<section id="s2"><h2>' + ttl + '</h2>' + stale() + '<div class="card">' + (h.tenant.indexOf(S.dept) >= 0 ? S.dept + 'はテナントの売り場なので、することは出していません。' : 'この部門で、数の大きい手直しは見つかりませんでした。') + '</div></section>';
    return '<section id="s2"><h2>' + ttl + AI('AIの案・数は推定。店で決めて直す') + '</h2>' + stale() + '<div class="acts">' + C.acts.map(function (a, i) {
      var t = actText(a);
      return '<article class="act" style="' + css(a.d) + '"><div class="h"><span class="num">' + (i + 1) + '</span><span class="dp1">' + a.d + '</span></div><h3>' + esc(t.title) + '</h3>' +
        '<div class="eff"><span>粗利</span><b>+' + K(a.eff) + '千円</b><span>' + rng([w.from, w.to]) + ' の' + w.days + '日で</span>' + (a.year ? '<span>1年つづくと +' + K(a.year) + '千円</span>' : '') + '<button type="button" class="q" data-pop="why" data-i="' + i + '">計算</button></div>' +
        '<p class="wy"><b>なぜなら</b> ' + esc(t.why) + '</p>' + t.how + (a.t === 'make' && ((a.up && a.up.n > 4) || (a.dn && a.dn.n > 3)) ? '<div><button type="button" class="q" data-pop="more" data-i="' + i + '">ほかの品も見る</button></div>' : '') +
        '<p class="cu"><b>お客さまは</b> ' + t.cust + '</p><div class="f"><b>' + (WHO[a.d] || a.d) + '</b><span>' + t.by + '</span></div></article>';
    }).join('') + '</div>' + (C.more > 0 && S.dept === ALL ? '<p class="nt">ほかに ' + C.more + '件あります。左の「部門」で選ぶと出ます</p>' : '') + '</section>';
  }
  /* ---- 主役の品 ---- */
  function secStars() {
    if (!live()) return ''; var w = H().win, miss = w.miss, list = H().stars.map(function (x, i) { x.i = i; return x; }).filter(function (x) { return S.dept === ALL ? x.top : inDept(x.d); });
    if (!list.length) return '<section id="s3"><h2>' + esc(w.name) + 'の主役の品は、この部門では出していません</h2></section>';
    return '<section id="s3"><h2>' + esc(w.name) + 'の主役 ' + list.length + '品の、日ごとの数の目安' + AI('AIの案') + '</h2><div class="key"><span><b>太字</b>＝今年の目安（去年の数 × 今年の伸び）</span><span class="bad">◯時で終わり＝去年は早く売り切れた（足りなかった分を足した目安）</span>' + (miss.length ? '<span>' + miss.map(md).join('・') + ' は、去年の記録が無い</span>' : '') + '</div><div class="tw"><table class="st"><thead><tr><th>品</th>' + w.pairs.map(function (p) { return '<th>' + mdw(p[0]) + '<small>個・去年は' + wd(p[1]) + '</small></th>'; }).join('') + '<th>去年の粗利<small>' + (w.days - miss.length) + '日・千円</small></th><th>売価<small>円</small></th></tr></thead><tbody>' + list.map(function (x) {
      return '<tr style="' + css(x.d) + '" data-row="' + x.i + '"><td class="nm"><button type="button" data-pop="star" data-i="' + x.i + '">' + esc(x.n) + '</button><span class="d">' + x.d + '・' + esc(x.c) + '</span></td>' + x.days.map(function (d) { return d && d[0] ? '<td><b class="to">' + num(d[1]) + '</b><small class="lyn">去年 ' + num(d[0]) + '</small>' + (d[2] ? '<small class="bad">' + esc(d[2]) + 'で終わり</small>' : '') + '</td>' : '<td class="no0">—</td>'; }).join('') + '<td>' + num(x.gp) + '</td><td>' + num(x.p) + '</td></tr>';
    }).join('') + '</tbody></table></div></section>';
  }
  /* ---- 年間計画（本部が書いた計画の、この店の分・読むだけ） ---- */
  function nextIdx(pd) { var t = day(today()), n = t.getFullYear() * 12 + t.getMonth() + 1; for (var i = 0; i < pd.length; i++) if (pd[i].y * 12 + pd[i].m >= n) return i; return pd.length - 1; }
  function planBody() {
    if (P.state === 'login') return ['年間計画', '<div class="card"><p style="margin:0 0 10px">本部が決めた、この店の品と月ごとの数が見られます。</p><button type="button" class="btn" id="planLogin">年間計画を開く</button><p class="nt bad" id="planErr" role="alert">' + esc(P.err || '') + '</p></div>'];
    if (P.state !== 'ok') return ['年間計画', '<div class="card wt" id="planBox"></div>'];
    var o = SL.plan(P.pl, P.got, st(), codeOf(S.slug), window.AllocCore), it = o.items.filter(function (x) { return inDept(x.d); }), pd = o.period, nx = nextIdx(pd), who = S.dept === ALL ? 'この店' : S.dept, n0 = o.from, steps = stepBtns(o, nx);
    if (!it.length) return [esc(o.label) + 'の年間計画', '<div class="card">' + (o.noStore ? 'この店の割り振りは、まだありません。本部が入れると、月ごとの数がここに出ます。' : who + 'の品は、まだ本部が入れていません。入ると、月ごとの数がここに出ます。') + steps + '</div>'];
    var yen = pd.map(function (_, m) { return sum(it, function (x) { return x.p ? x.q[m] * x.p : 0; }); }), qty = pd.map(function (_, m) { return sum(it, function (x) { return x.q[m]; }); }), max = Math.max.apply(null, yen) * 1.04 || 1, list = S.planAll ? it : it.slice(0, 10), np = it.filter(function (x) { return !x.p; }).length;
    var cl = function (m) { return (m === nx ? ' nx' : '') + (m === n0 ? ' ys' : ''); }, ysum = function (a) { return sum(a.slice(n0), Number); };
    return [esc(o.label) + 'に、' + who + 'で売る計画の品は ' + it.length + '品。年に 売上 ' + K(ysum(yen)) + '千円', '<div class="card"><div class="key"><span><b>月ごとの計画の売上</b>（千円・品の数 × 売価）</span></div><div class="yr m15">' + yen.map(function (v, m) { return '<div class="c' + (m === nx ? ' cur' : '') + '"><span class="v">' + (v ? K(v) : '—') + '</span><div class="bx"><i style="height:' + (v / max * 100) + '%"></i></div><span>' + esc(pd[m].label) + '</span></div>'; }).join('') + '</div>' + (np ? '<p class="nt">売価がまだの ' + np + '品は、売上に入っていません</p>' : '') + steps + '</div>' +
      '<div class="tw wide" style="margin-top:14px"><table class="pl"><thead><tr><th>品<small>売る数・個</small></th>' + pd.map(function (p, m) { return '<th class="' + cl(m) + '">' + esc(p.label) + '</th>'; }).join('') + '<th class="ys">年の数</th><th>年の売上<small>千円</small></th></tr></thead><tbody>' + list.map(function (x) {
        return '<tr style="' + css(x.d) + '"><td class="nm"><b>' + esc(x.n) + '</b><span class="d">' + esc(x.d) + (x.c ? '・' + esc(x.c) : '') + (x.p ? '・' + num(x.p) + '円' : '') + '</span></td>' + x.q.map(function (v, m) { return '<td class="' + (v ? '' : 'no0') + cl(m) + '">' + (v ? num(v) : '—') + '</td>'; }).join('') + '<td class="ys"><b>' + num(x.yq) + '</b></td><td>' + (x.ya != null ? K(x.ya) : '—') + '</td></tr>';
      }).join('') + '<tr class="mfoot"><td>計（' + it.length + '品）</td>' + qty.map(function (v, m) { return '<td class="' + cl(m) + '">' + (v ? num(v) : '—') + '</td>'; }).join('') + '<td class="ys">' + num(ysum(qty)) + '</td><td>' + K(ysum(yen)) + '</td></tr></tbody></table></div>' +
      (it.length > 10 ? '<p class="nt"><button type="button" class="q" data-all="1">' + (S.planAll ? '10品だけにする' : 'ほかの ' + (it.length - 10) + '品も見る') + '</button></p>' : '') + (o.yet && S.dept === ALL ? '<p class="nt">店ごとの数がまだの品が、ほかに ' + o.yet + '品あります</p>' : '')];
  }
  /** 売場の予定: これから4か月のうちに本番の月が来る段取り（同じ名前は1つに） */
  function stepBtns(o, nx) {
    var seen = {}, a = [];
    o.steps.forEach(function (s) {
      if (!inDept(s.dept)) return; var m = (s.exec || []).filter(function (x) { return x >= nx && x <= nx + 3; })[0]; if (m == null) return;
      if (seen[s.name]) { if (seen[s.name].d.indexOf(s.dept) < 0) seen[s.name].d.push(s.dept); return; }
      a.push(seen[s.name] = { n: s.name.replace(/（[^）]*）$/, ''), g: s.guide, m: m, l: s.ef ? md(s.ef) + '〜' : o.period[m].label, d: [s.dept] });
    });
    P.steps = a.sort(function (x, y) { return x.m - y.m; });
    return a.length ? '<div class="ste"><b>売場の予定</b>' + a.map(function (x, i) { return '<button type="button" data-pop="step" data-i="' + i + '"><b>' + esc(x.l) + '</b>' + esc(x.n) + '</button>'; }).join('') + '</div>' : '';
  }
  function secPlan() { var b = planBody(); return '<section id="s8"><h2>' + b[0] + '</h2>' + b[1] + '</section>'; }
  function planWait() { if (P.state === 'load') waitIn('planBox', '年間計画を読んでいます…'); if (P.state === 'err') fail($('planBox'), P.e, '年間計画を読めませんでした', function () { P.state = 'idle'; loadPlan(); }); }
  function paintPlan() { var e = $('s8'); if (!e) return; e.outerHTML = secPlan(); planWait(); PopWin.place(); watchPlan(); spy(); }
  function api(action, arg, tok) {
    var ct = new AbortController(), t = setTimeout(function () { ct.abort(); }, 30000);
    return fetch(up.plan.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow', body: JSON.stringify({ action: action, args: [arg || {}], session: tok, requestId: 'req-' + Date.now().toString(36) + '-store' + Math.random().toString(36).slice(2, 7) }), signal: ct.signal })
      .then(function (r) { return r.json(); }).then(function (j) { if (j && j.error) { var e = new Error(j.error); e.code = j.code; throw e; } if (!j || !j.result) throw new Error('返事が読めませんでした'); return j.result; }).finally(function () { clearTimeout(t); });
  }
  function token() { return up.plan && up.plan.token ? up.plan.token() || '' : ''; }
  /** 親が計画の札を取っている間だけ待つ（取れなくても、長くても30秒で先へ） */
  function waitTok() { return Promise.race([Promise.resolve().then(function () { return up.plan.wait(); }).catch(function () { /* 札なし＝釦を出す */ }), new Promise(function (r) { setTimeout(r, 30000); })]); }
  /** 計画を読む: 計画の行 → 品のある部門だけ、店の割合（同時に2本まで＝朝いちばんに重ならないように） */
  function loadPlan() {
    if (P.job || P.state === 'ok') return P.job || Promise.resolve();
    var tok = token(); if (!tok && !(up.plan && up.plan.wait)) { P.state = 'login'; paintPlan(); return Promise.resolve(); }
    P.state = 'load'; paintPlan();
    return P.job = (up.plan && up.plan.wait ? waitTok() : Promise.resolve()).then(function () {   // 入った直後は、親が札を取り終わるまで待つ（それでも無ければ、釦を出す）
      tok = P.tok = token(); if (!tok) { var e = new Error(''); e.code = 'SESSION'; throw e; } return api('getPlan', {}, tok);
    }).then(function (pl) {
      var ds = pl.items.map(function (x) { return x.dept; }).filter(function (d, i, a) { return a.indexOf(d) === i; }), got = {}, i = 0;
      var next = function () { var d = ds[i++]; return d ? api('getStores', { dept: d }, tok).then(function (r) { got[d] = r; return next(); }) : null; };
      return Promise.all([next(), next()]).then(function () { P.pl = pl; P.got = got; P.state = 'ok'; });
    }).catch(function (e) { if (e.code === 'SESSION') { P.state = 'login'; P.err = ''; } else { P.state = 'err'; P.e = e; } }).then(function () { P.job = null; paintPlan(); });
  }
  /** 節が近づいたら読む（開いただけの人のぶんは、窓口を呼ばない）。送るたびの確かめは spy が呼ぶ */
  function watchPlan() { var e = $('s8'); if (P.state === 'idle' && e && e.getBoundingClientRect().top < innerHeight + 500) loadPlan(); }
  /* ---- 年度・ロス ---- */
  function secYear() {
    if (!J.ok || !J.year) return ''; var Yr = J.year, g = S.dept === ALL && Yr.g.v, y = S.dept === ALL ? (g ? Yr.g : Yr.s) : Yr.d[S.dept]; if (!y || !y.v || y.L == null) return '<section id="s6"><h2>年度の着地は、この部門にはありません</h2></section>';
    var kn = Yr.kinds, k = g ? '粗利' : '売上', max = Math.max.apply(null, y.v.concat(y.b || [], y.p || []).map(function (v) { return v || 0; })) * 1.04, d = y.B ? y.L - y.B : null;
    return '<section id="s6"><h2>' + Yr.fy + '年度の' + (S.dept === ALL ? '' : S.dept + 'の') + k + 'は ' + K(y.L) + '千円 の見込み。' + (d == null ? '' : '予算より <span class="' + gb(d) + '">' + SK(d) + '千円</span>') + '</h2><div class="card"><div class="key"><span><i style="background:#1565c0"></i>実績</span><span><i class="ht"></i>見込み</span><span><u></u>予算</span><span><i class="dt"></i>去年</span><span>千円</span></div><div class="yr">' + y.v.map(function (v, i) {
      var f = kn[i] !== 'a', b = (y.b || [])[i], p = (y.p || [])[i];
      return '<div class="c' + (kn[i] === 'e' ? ' cur' : '') + '"><span class="v">' + (v == null ? '—' : K(v)) + '</span><div class="bx"><i class="' + (f ? 'ht' : '') + '" style="height:' + ((v || 0) / max * 100) + '%"></i>' + (b ? '<u style="bottom:calc(' + (b / max * 100) + '% - 1px)"></u>' : '') + (p ? '<s style="bottom:calc(' + (p / max * 100) + '% - 5px)"></s>' : '') + '</div><span>' + ((i + 3) % 12 + 1) + '月</span><span class="' + (b && v != null ? gb(v - b) : '') + '">' + (b && v != null ? SK(v - b) : '') + '</span></div>';
    }).join('') + '</div><p class="nt">いちばん下の数は、予算との差</p></div></section>';
  }
  function secLoss() {
    if (!H()) return ''; var B = H().base, a = H().loss.filter(function (x) { return inDept(x.d); }).map(function (x) { return { x: x, n: x.m + (x.wok ? x.w : 0), l: x.bm + (x.wok ? x.bw : 0) }; }).sort(function (p, q) { return (q.n - q.l) - (p.n - p.l); });
    if (!a.length) return '<section id="s4"><h2>ロス</h2><div class="card">この部門は、比べられる記録が無いか、テナントの売り場です。</div></section>';
    var w = a[0], df = w.n - w.l, max = Math.max.apply(null, a.map(function (p) { return Math.max(p.n, p.l); })) * 1.1 || 1;
    return '<section id="s4"><h2>' + (df >= 0.5 ? w.x.d + 'のロスの率が、去年より ' + df.toFixed(1) + 'ポイント 高い' : 'ロスの率は、去年とほぼ同じか低い') + '</h2><div class="card"><div class="key"><span><i class="do" style="background:var(--mark)"></i>今年</span><span><i class="do" style="background:#fff;border:3px solid #64748b"></i>去年</span><span>見切り＋廃棄 ÷ 売上（%）・' + rng(B.md) + ' の28日と、去年の同じ曜日の28日</span></div><div class="ls">' + a.map(function (p) {
      var x1 = Math.min(p.n, p.l) / max * 100, x2 = Math.max(p.n, p.l) / max * 100;
      return '<button type="button" class="q" style="text-align:left;font-size:15px;font-weight:700" data-pop="loss" data-i="' + p.x.d + '">' + p.x.d + '</button><div class="b"><em style="left:' + x1 + '%;width:' + (x2 - x1) + '%"></em><i style="left:' + (p.l / max * 100) + '%;background:#fff;border:3px solid #64748b"></i><i style="left:' + (p.n / max * 100) + '%;background:var(--mark)"></i></div><div class="r"><b>' + p.n.toFixed(1) + '%</b>　<span class="' + gb(p.l - p.n + 0.049) + '">' + pt(p.n - p.l) + '</span></div>';
    }).join('') + '</div></div></section>';
  }
  /* ---- 品ぞろえ・行事 ---- */
  function secGap() {
    if (!H()) return ''; var w = H().win, dn = H().down.filter(function (x) { return inDept(x.d) && x.rs < 100; }).slice(0, 4), it = []; H().gap.forEach(function (g) { if (inDept(g.d)) g.items.forEach(function (x) { it.push({ d: g.d, x: x }); }); }); it.sort(function (a, b) { return b.x.e - a.x.e; }); it = it.slice(0, 8);
    if (!dn.length && !it.length) return '<section id="s7"><h2>品ぞろえは、エリアの店と比べて大きな差はありません</h2></section>';
    return '<section id="s7"><h2>' + (w.name === '年末' ? '年明けに見直す品ぞろえ' : '見直す品ぞろえ') + (dn.length ? '。まず' + dn[0].d + 'の「' + esc(dn[0].c) + '」' : '') + AI('AIの案') + '</h2><div class="two">' +
      (dn.length ? '<div class="card"><h3>エリアの店より、去年からの伸びが低い分類</h3>' + dn.map(function (x) {
        return '<div class="dg" style="' + css(x.d) + '"><div class="h"><span class="dp1">' + x.d + '</span><b>' + esc(x.c) + '</b><span>売上は去年の <b class="' + (x.rs < 100 ? 'bad' : '') + '">' + x.rs + '%</b>（エリアの店の真ん中は ' + x.ra + '%）</span><button type="button" class="q" data-pop="down" data-i="' + H().down.indexOf(x) + '">計算</button></div><div class="tx">減った品（28日の個数）: ' + x.items.slice(0, 3).map(function (v) { return esc(v.n) + ' ' + num(v.ly) + '→' + num(v.now); }).join('・') + '</div><div class="tx"><b>すること</b> ' + (x.new.length ? 'ほかの店で売れている「' + esc(x.new[0]) + '」' + (x.new.length > 1 ? 'など' + x.new.length + '品' : '') + 'を置くか決める。' : '減った品を戻すか、代わりの品を決める。') + 'エリアの真ん中まで戻ると、粗利は1か月 <b class="good">+' + K(x.mon) + '千円</b></div></div>';
      }).join('') + '</div>' : '') +
      (it.length ? '<div class="card"><h3>エリアの8割の店で売れていて、この店に無い品</h3>' + mini(['品', '売れている店', w.days + '日の数<small>見込み・個</small>', '売価<small>円</small>'], it.map(function (g) { return [esc(g.x.n) + '<small class="lyn">' + g.d + '</small>', g.x.k + ' / ' + g.x.ns + '店', num(g.x.q), num(g.x.p)]; })) + '<p class="nt">売り場の広さで置けないこともあります。置くか決めるための一覧です</p></div>' : '') + '</div></section>';
  }
  function evTip(e) {
    var gr = H().grow[e.d] || 100, a = [], diff = Math.round((day(e.dates[e.dates.length - 1]) - day(e.peak)) / 864e5), w = day(e.day); w.setDate(w.getDate() - diff);
    a.push((w.getMonth() + 1) + '/' + w.getDate() + ' の目安は <b>' + num(e.pq * gr / 100) + '個</b>（去年 ' + num(e.pq) + '個 × 今年の伸び ' + gr + '%）');
    if (e.half) a.push('去年は ' + e.half + '時台までに半分が売れた。<b>' + Math.max(9, e.half - 1) + '時までに、半分より多く並べる</b>');
    if (e.pm / e.pq >= 0.2) a.push('去年は ' + Math.round(e.pm / e.pq * 100) + '% が値引き。<b>夕方の追加は、残りを見てから</b>'); else if (e.last <= e.close - 3) a.push('去年は ' + e.last + '時台で売り終わった。<b>夕方の分を足す</b>');
    return a;
  }
  function secEv() {
    if (!H()) return ''; var a = H().events.filter(function (e) { return inDept(e.d) && e.day >= today(); }); if (!a.length) return '<section id="s5"><h2>近い行事の準備は、この部門にはありません</h2></section>';
    var by = function (e) { return e.by >= today() ? mdw(e.by) + 'までに' : 'いま'; };
    return '<section id="s5"><h2>次の行事は「' + esc(a[0].n) + '」。' + by(a[0]) + esc(a[0].what) + AI('AIの案') + '</h2><div class="evs">' + a.map(function (e) {
      var mx = Math.max.apply(null, e.q) || 1;
      return '<article class="act" style="' + css(e.d) + '"><div class="h"><b class="en">' + mdw(e.day) + ' ' + esc(e.n) + '</b><span class="dp1">' + e.d + '</span></div><p class="f0"><b>' + by(e) + '</b> ' + esc(e.what) + '</p><div class="eb">' + e.dates.map(function (d, i) { return '<div class="c"><span>' + (e.miss.indexOf(d) >= 0 ? '—' : num(e.q[i])) + '</span><div class="bx"><i style="height:' + ((e.q[i] - e.m[i]) / mx * 100) + '%"></i><i class="m" style="height:' + (e.m[i] / mx * 100) + '%;bottom:' + ((e.q[i] - e.m[i]) / mx * 100) + '%"></i></div><span>' + md(d) + '</span></div>'; }).join('') + '</div><div class="nt">去年この店で売れた数（個・<i class="sq"></i>うち値引き）</div><ul>' + evTip(e).map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><div><button type="button" class="q" data-pop="ev" data-i="' + H().events.indexOf(e) + '">よく売れた品</button></div></article>';
    }).join('') + '</div></section>';
  }
  /* ---- 描く ---- */
  /** keep＝場所を保つ（あとから数が届いた・見る数を替えた）。店か部門を替えたときは上から */
  function render(keep) {
    var y = scrollY, yl, ls; if (!keep) PopWin.close(); J = SL.land(D.L, D.Y, S.slug, today()); C = calc(); nav();
    $('upto').textContent = J.ok ? J.y + '年' + J.m + '月・' + (J.est ? md(J.asof) + ' までの実績' : '月末確定') : '';
    stamp(); yl = secYear(); ls = secLoss();
    $('main').className = ''; $('main').innerHTML = secTop() + secActs() + secStars() + secPlan() + (yl && ls ? '<div class="two">' + yl + ls + '</div>' : yl + ls) + secGap() + secEv();
    draw(); if ($('hw')) waitIn('hw', 'することの案を読んでいます…'); planWait();
    window.scrollTo(0, keep ? y : 0); PopWin.place(); watchPlan(); spy(); fkick();
  }
  function waitIn(id, text) { var e = $(id); if (!e) return { end: function () {} }; e.innerHTML = ''; return Mitsubachi.wait(e, { text: text }); }
  function fail(host, e, title, retry) { if (!host) return; host.innerHTML = ''; Mitsubachi.error(host, { title: title, text: e && e.name === 'AbortError' ? '30秒待ちましたが、返事がありませんでした。' : e && e.name === 'Error' ? e.message : '通信を確かめて、もう一度 押してください。', retryLabel: 'もう一度', onRetry: retry }); }
  /* ---- 小窓 ---- */
  var PW = {
    line: function () { var o = C.o; return ['線の作り方', '<h4>線の作り方</h4><p>点＝' + J.ptx.map(function (d) { return J.m + '/' + d; }).join('・') + ' までの実績。' + (J.est ? '月末の着地は、ヒッスルの「月末の着地」と同じ数です。</p><p>途中の線は、去年の' + J.m + '月に、売上が日ごとに積み上がった割合で引いています。' + (J.seas ? '12月・1月は年末年始で大きく動くので、目安です。' : '') : '') + '</p>' + (o.dUp ? '<p>「' + C.acts.length + 'つをすると」＝下の「すること」の粗利 ' + K(o.back1) + '千円 を、' + rng([H().win.from, H().win.to]) + ' の日に分けて足した線（推定）。</p>' : '')]; },
    why: function (i) {
      var a = C.acts[i], h, w = H().win, B = H().base;
      if (a.t === 'loss') h = '<h4>見切りを去年の率に戻すと</h4>' + a.cats.map(function (c) { return '<p>' + esc(c.c) + ': 率の差 ' + c.df.toFixed(1) + 'ポイント × ' + w.days + '日の売上の見込み ' + K(c.ws) + '千円' + (Math.abs(c.kk - 1) > 0.005 ? ' × ' + esc(w.name) + 'の値引きの出方 ' + c.kk.toFixed(2) : '') + ' ＝ <b>' + K(c.e) + '千円</b></p>'; }).join('') + '<p>率は、POS の記録で ' + rng(B.md) + '（廃棄は ' + rng(B.waste) + '）と、去年の同じ曜日の28日。朝から全部が割引の特売は入れていません。' + (a.cats[0].wok ? '' : '去年の廃棄の記録がほとんど無いので、廃棄は比べていません。') + '</p>';
      else h = '<h4>数を直すと</h4>' + (a.up ? '<p>足りなかった分 <b>' + K(a.up.e) + '千円</b>: 売り終わったあとに、同じ仲間の品が売れた割合から、足りなかった数を見立て（売れた数の3分の2まで）× 1個の粗利。特売や数量限定らしい品は外しています。</p>' : '') + (a.dn ? '<p>余った分 <b>' + K(a.dn.e) + '千円</b>: 値引きと廃棄 ' + K(a.dn.ls) + '千円 を、半分にできたとき。</p>' : '') + '<p>今年の伸び（着地 ÷ 去年）' + a.g + '% を掛けています。</p>';
      return ['計算のしかた', h + '<p>考えられる原因は、作る数・時間、天気、特売、人の手配など。記録だけでは決められないので、店で確かめてください。</p><p class="nt">POS は ' + md(H().pos) + ' までの記録</p>'];
    },
    more: function (i) { var a = C.acts[i]; return [a.d + 'の数', '<h4>' + a.d + 'の数（額の大きい順に6品ずつ）</h4>' + (a.up ? upTable(a, 6) : '') + (a.dn ? dnTable(a, 6) : '')]; },
    star: function (i) { var x = H().stars[i], w = H().win, g = H().grow[x.d]; return [x.n, '<h4>' + esc(x.n) + '（個）</h4><table><thead><tr><th>去年の日</th><th>売れた数</th><th>うち見切り</th><th>売り終わり</th><th>今年の目安</th></tr></thead><tbody>' + x.days.map(function (d, k) { return d ? '<tr><td>' + mdw(w.pairs[k][1]) + '</td><td>' + num(d[0]) + '</td><td>' + num(d[3]) + '</td><td>' + (d[2] ? esc(d[2]) + '台' : '—') + '</td><td><b>' + num(d[1]) + '</b></td></tr>' : ''; }).join('') + '</tbody></table><p>最近9日に売れた数: ' + (x.now ? num(x.now) + '個' : 'まだ無い（この時期だけの品か、コードが替わった品）') + '</p><p>今年の伸び: ' + x.d + ' ' + g + '%（売上の着地 ÷ 去年）</p>']; },
    loss: function (n) { var x = H().loss.filter(function (v) { return v.d === n; })[0], B = H().base, r = function (l, a, b, ok) { return '<tr><td>' + l + '</td><td>' + a.toFixed(1) + '</td><td>' + (ok ? b.toFixed(1) : '記録なし') + '</td><td>' + (ok ? pt(a - b) : '—') + '</td></tr>'; }; return [n + 'のロス', '<h4>' + n + 'のロスの率（売上に対する %）</h4><table><thead><tr><th></th><th>今年</th><th>去年</th><th>差</th></tr></thead><tbody>' + r('見切り', x.m, x.bm, 1) + r('廃棄', x.w, x.bw, x.wok) + '</tbody></table><p>POS の記録。見切りは ' + rng(B.md) + '、廃棄は ' + rng(B.waste) + ' の28日と、去年の同じ曜日の28日。朝から全部が割引の特売は入れていません。</p>']; },
    down: function (i) { var x = H().down[i]; return [x.c, '<h4>' + esc(x.c) + '（' + x.d + '）</h4><p>' + rng(H().base.md) + ' の売上 ' + K(x.now) + '千円・去年の同じ曜日の28日 ' + K(x.ly) + '千円 ＝ ' + x.rs + '%。同じエリアの店の真ん中は ' + x.ra + '%。</p><p>差 ' + (x.ra - x.rs) + 'ポイント × 去年の売上 × 粗利率 ' + x.u + '% ＝ 1か月 <b>' + K(x.mon) + '千円</b>（推定）</p>' + (x.new.length ? '<p>ほかの店で売れていて、この店に無い品: ' + x.new.map(esc).join('・') + '</p>' : '') + '<p>減った品には、品名やコードが替わっただけの物もあります。</p>']; },
    ev: function (i) { var e = H().events[i]; return [e.n, '<h4>' + esc(e.n) + '（去年 ' + rng([e.dates[0], e.dates[e.dates.length - 1]]) + '・個）</h4><table><thead><tr><th>品</th><th>売れた数</th><th>うち値引き</th></tr></thead><tbody>' + e.items.map(function (x) { return '<tr><td>' + esc(x.n) + '</td><td>' + num(x.q) + '</td><td>' + num(x.m) + '</td></tr>'; }).join('') + '</tbody></table><p>売上の計 ' + K(e.a) + '千円</p>']; },
    step: function (i) { var x = P.steps[i]; return [x.n, '<h4>' + esc(x.l + ' ' + x.n) + '</h4><p>' + x.d.map(esc).join('・') + '</p>' + (x.g ? '<p>' + esc(x.g) + '</p>' : '')]; }
  };
  function pop(el) {
    var p = el.dataset.pop, i = el.dataset.i || '', r = PW[p](/^\d+$/.test(i) ? +i : i);
    PopWin.open(el, { label: r[0], html: r[1], find: function () { return Array.prototype.filter.call(document.querySelectorAll('main [data-pop]'), function (b) { return b.dataset.pop === p && (b.dataset.i || '') === i; })[0] || null; } });
  }
  function spy() {
    var y = $('bar').offsetHeight + 40, cur = 's1', best = -1e9, a = secs();
    a.forEach(function (s) { var e = $(s[0]); if (!e) return; var t = e.getBoundingClientRect().top; if (t <= y && t > best) { best = t; cur = s[0]; } });
    if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = a[a.length - 1][0];   // いちばん下では、最後の節
    document.querySelectorAll('#nav [data-sec]').forEach(function (b) { var on = b.dataset.sec === cur; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  /* ---- 操作 ---- */
  function pickDept(n) { S.dept = n; $('nav').classList.remove('open'); render(); }
  function go(id) { var e = $(id); $('nav').classList.remove('open'); if (e) e.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pop],[data-dept],[data-kind],[data-table],[data-all],[data-row],[data-sec],#planLogin'); if (!b) return; var d = b.dataset;
    if (d.pop) pop(b);
    else if (d.dept) pickDept(S.dept === d.dept && b.closest('.db') ? ALL : d.dept);
    else if (d.kind) { S.kind = d.kind; render(true); }
    else if (d.table) up.table(S.dept);
    else if (d.all) { S.planAll = !S.planAll; paintPlan(); }
    else if (d.row != null) pop(b.querySelector('[data-pop]'));
    else if (d.sec) go(d.sec);
    else if (b.id === 'planLogin') { b.disabled = true; P.err = ''; Promise.resolve(up.plan.login()).then(function () { P.state = 'idle'; return loadPlan(); }).catch(function (er) { P.state = 'login'; P.err = String(er && er.message || er); paintPlan(); }); }
  });
  var codeOf = function (slug) { var x = D.ix && D.ix.stores.filter(function (s) { return s.slug === slug; })[0]; return x ? x.code : null; };
  /** 束の中の字から < と > を外す（品名に混ざっても、画面の部品として読まれないように） */
  function tidy(o) { if (typeof o === 'string') return o.replace(/</g, '＜').replace(/>/g, '＞'); if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { o[k] = tidy(o[k]); }); return o; }
  /** することの案（店ごとの1枚）。一覧（index）に無い店は取りに行かない。まだ届いていないときは、節を出さないだけ */
  function loadHome(slug) {
    if (HOME[slug] || D.ix === false || (D.ix && !codeOf(slug))) return; HOME[slug] = { wait: true, j: null };
    up.get('storehome/' + slug + '.json').then(function (j) { HOME[slug] = { j: j && j.v === 'storehome-1' && j.slug === slug ? tidy(j) : null }; }, function () { delete HOME[slug]; }).then(function () { if (slug === S.slug && J) render(true); });
  }
  var deptOf = function (d) { return SL.DEPTS.indexOf(d) >= 0 ? d : ALL; };
  /** 親で店・部門が替わった・ログインし直した。最初の読み込みに失敗したままなら、始めからやり直す */
  function show(o) {
    o = o || {}; if (boot === 'fail') { start(o); return; }
    var was = S.slug + S.dept; if (o.slug && o.slug !== S.slug) { S.slug = o.slug; $('store').value = o.slug; } if (o.dept) S.dept = deptOf(o.dept);
    loadHome(S.slug); if (P.state === 'login' && token() && token() !== P.tok) P.state = 'idle';   // 前に読めなかった物は、もう一度
    if (boot === 'ok') render(was === S.slug + S.dept);   // 同じ店・同じ部門なら、読んでいた所のまま
  }
  window.StoreIn = { show: show, now: function () { return { slug: S.slug, dept: S.dept }; } };
  $('store').addEventListener('change', function () { var v = this.value; show({ slug: v }); up.pick(v); });
  $('back').addEventListener('click', function () { if (S.dept !== ALL) pickDept(ALL); else up.back(); });
  $('totop').addEventListener('click', function () { window.scrollTo(0, 0); });
  $('print').addEventListener('click', function () { loadPlan().then(function () { window.print(); }); });
  $('menu').addEventListener('click', function () {
    if (matchMedia('(max-width:900px)').matches) { $('nav').classList.toggle('open'); return; }
    var on = document.documentElement.classList.toggle('sidemin'); try { localStorage.setItem('hissuru_sidemin', on ? '1' : ''); } catch (_) { /* 覚えられなくても、いまは替わる */ } draw();
  });
  try { if (localStorage.getItem('hissuru_sidemin') === '1') document.documentElement.classList.add('sidemin'); } catch (_) { /* 覚えられない端末は、広いまま */ }
  window.addEventListener('scroll', function () { spy(); watchPlan(); }, { passive: true });
  var fit = function () { document.documentElement.style.setProperty('--top', $('bar').offsetHeight + 'px'); }, rz = 0;   // 帯が折り返しても、目次と飛び先をその高さに合わせる
  window.addEventListener('resize', function () { fit(); cancelAnimationFrame(rz); rz = requestAnimationFrame(draw); fkick(); });
  /* ---- 始める ---- */
  /** 紙の頭の1行（画面では出さない）: 店・部門・いつまでの実績か・印刷した日時。上の帯は紙に出ないため */
  function stamp() {
    var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
    $('pt').innerHTML = '<b>' + esc((st() || {}).short || '') + '・' + S.dept + '</b>' + esc($('upto').textContent) + '　印刷 ' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.getHours() + ':' + z(d.getMinutes());
  }
  window.addEventListener('beforeprint', stamp);
  /* ---- 表の見出しの写し: 本物の見出しが上の帯の下へ隠れた間だけ出す。列の幅と横の位置は、本物を毎回写す ---- */
  var fraf = 0, fsrc = null, fkey = '';
  function fkick() { if (!fraf) fraf = requestAnimationFrame(fhead); }
  function fhead() {
    fraf = 0; var top = $('bar').getBoundingClientRect().bottom, box = $('fh'), hit = null;
    document.querySelectorAll('#main .tw').forEach(function (b) {
      if (hit || getComputedStyle(b).overflowX === 'visible') return;   // 枠の外へ出してよい幅では、本物が残る
      var tb = b.querySelector('table'), h = tb && tb.tHead && tb.tHead.rows[0]; if (!h) return;
      var c = h.cells[0].getBoundingClientRect(), r = b.getBoundingClientRect();
      if (c.top < top - 0.5 && r.bottom > top + c.height) hit = { b: b, t: tb, h: h, r: r };
    });
    if (!hit) { box.hidden = true; return; }
    if (fsrc !== hit.h) { fsrc = hit.h; fkey = ''; box.innerHTML = '<table class="' + hit.t.className + '"><thead>' + hit.t.tHead.innerHTML + '</thead></table>'; }
    var t = box.firstChild, w = [].map.call(hit.h.cells, function (c) { return c.getBoundingClientRect().width; }), x = hit.b.scrollLeft, k = w.join();
    if (k !== fkey) { fkey = k; t.style.width = hit.t.getBoundingClientRect().width + 'px'; [].forEach.call(t.rows[0].cells, function (c, i) { c.style.width = w[i] + 'px'; }); }
    box.style.top = top + 'px'; box.style.left = hit.r.left + hit.b.clientLeft + 'px'; box.style.width = hit.b.clientWidth + 'px';
    t.style.transform = 'translateX(' + -x + 'px)'; t.rows[0].cells[0].style.transform = 'translateX(' + x + 'px)'; box.hidden = false;
  }
  document.addEventListener('scroll', fkick, { passive: true, capture: true });   // ページと、表の枠の両方
  function start(o) {
    boot = 'load'; D.ix = null; $('main').className = 'big'; var w = waitIn('main', 'お店の数を読んでいます…'), n = up.now(); S.slug = o && o.slug || n.slug; S.dept = deptOf(o && o.dept || n.dept);
    up.get('storehome/index.json').then(function (j) { D.ix = j && j.v === 'storehome-1' ? j : false; }, function () { D.ix = false; });
    loadHome(S.slug);
    Promise.all([up.stores(), up.get('weekly/landing.json'), up.get('weekly/landing_year.json').catch(function () { return null; })]).then(function (r) {
      D.stores = r[0]; D.L = r[1]; D.Y = r[2] && r[2].build === r[1].build ? r[2] : null; var ar = [];   // 年度の束は、着地と同じ回の物だけ
      D.stores.forEach(function (s) { if (ar.indexOf(s.area) < 0) ar.push(s.area); });
      $('store').innerHTML = ar.map(function (a) { return '<optgroup label="' + esc(a) + '">' + D.stores.filter(function (s) { return s.area === a; }).map(function (s) { return '<option value="' + esc(s.slug) + '">' + esc(s.short) + '</option>'; }).join('') + '</optgroup>'; }).join('');
      $('store').value = S.slug; w.end(); fit(); boot = 'ok'; render(); up.ready();
    }).catch(function (e) { boot = 'fail'; w.end(); fail($('main'), e, 'お店の数を読めませんでした', function () { if (boot === 'fail') start(); }); up.ready(); });
  }
  window.STORE_HOME = { S: S, calc: function () { return C; }, land: function () { return J; }, home: H, plan: P, stores: function () { return D.stores; }, loadPlan: loadPlan };   // 試験用（読むだけ）
  start();
})();
