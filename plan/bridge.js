// 年間計画（計画実行）をヒッスルの中で動かすための継ぎ目。計画の部品（room.js・cand.js・alloc.js・app.js ほか）は
//   「計画実行システム\dev\app\web」の写しで、ここでは書き換えない（原本はあちら・togo\tools\copy_plan.js で写す）。
//   ・窓口のアドレスはヒッスル（親）の CONFIG から受け取る（書く所は1か所）
//   ・ログインは親の Google の窓を使う（枠の中では Google のログインの画面を出せない）
//   ・部門は親と持ち合う。戻るは、枠の中に戻る先が無ければ親で戻る
//   ・見た目は実績とそろえる（in.css）。表の読み方の字は「？ 見方」の小窓へ
(function () {
  'use strict';
  var up = null;
  try { up = window.parent !== window && window.parent.hissuruPlan ? window.parent.hissuruPlan : null; } catch (_) { up = null; }
  if (!up) { location.replace('../?sys=plan'); return; }        // このページだけを開いた＝ヒッスルの年間計画へ
  if (!window.APP_CONFIG) window.APP_CONFIG = Object.freeze({ gasUrl: up.url, oauthRedirectUri: '', clientId: '', dev: false });
  var $ = function (id) { return document.getElementById(id); };
  var all = function (q) { return Array.prototype.slice.call(document.querySelectorAll(q)); };
  var room = function () { var k = window.KeikakuRoom; return k && k.state ? k.state() : null; };
  window.PlanIn = {
    /** 部門を親に合わせる（サイドの部門を押すのと同じ道。無い部門は何もしない） */
    dept: function (d) {
      var R = room(); if (!R || !d || R.dept === d) return false;
      var a = all('#depts a[data-dept]').filter(function (x) { return x.dataset.dept === d; })[0];
      if (!a) return false;
      a.click(); return true;
    },
    now: function () { var R = room(); return R ? { dept: R.dept, view: R.view } : null; },
    unsaved: function () { var k = window.KeikakuRoom; return !!(k && room() && k.unsaved()); },
    flush: function () { var k = window.KeikakuRoom; return k && room() ? k.flush() : null; },
    /** 利用ガイド（ヒッスルの帯の「？ 利用ガイド」から開く） */
    guide: function () { $('guideBtn').click(); }
  };

  // ── 見た目を実績とそろえる ──
  var root = document.documentElement;
  try { if (localStorage.getItem('hissuru_sidemin') === '1') root.classList.add('sidemin'); } catch (_) { /* 覚えられない端末は、広いまま */ }
  var WAY = '#now .ph,#room .legend:not(:has(.sw.prep))>span,#room .legend:has(.sw.prep)>span:nth-child(n+5),#room p.wayhide';
  var NOW = null;
  function pop(b, o) { (window.popUnder || window.PopWin.open)(b, o); }
  /** 見出しの行: 番号を外し（左の目次にある）、「？ 見方」・並びの札・いまの時期を、題のすぐ横に1行で */
  function ways() {
    var h = document.querySelector('#room .tools h2'); if (!h || !window.PopWin) return;
    var r = room(); if (r) document.body.setAttribute('data-v', r.view);
    var m = /^[0-9]+[.] (.+)$/.exec(h.textContent); if (m) h.textContent = m[1];
    all('#room p.hint:not(.wayhide)').forEach(function (x) { if (/^部門を押すと/.test(x.textContent)) x.classList.add('wayhide'); });
    var b = document.querySelector('#room .waybtn'), c = document.querySelector('#room p.caution'), cb = document.querySelector('#room .caubtn');
    NOW = NOW || $('now');
    if (NOW && NOW.parentNode !== h.parentNode) h.parentNode.insertBefore(NOW, h.nextSibling);
    // 段取りの数は短く（部門と年度は、目次と上の帯にある）。年度の前は「今月」でなく、始まりの月（太い枠もその月に付く）
    var st = $('nowSteps') || (NOW && NOW.querySelector('#nowSteps')), k = st && /（[0-9]+年([0-9]+月)）/.exec(st.firstChild.nodeValue || '');
    if (k) {
      var mo = NOW.querySelector('.pill.before') ? k[1] : '今月';
      st.firstChild.nodeValue = mo + 'の段取り';
      if (mo !== '今月') all('#room .legend>span,#room .chip[data-sf-filter="month"]').forEach(function (x) { if (/^(太い枠＝)?今月/.test(x.textContent)) x.textContent = x.textContent.replace('今月', mo); });
    }
    var n = all(WAY).length;
    if (b && !n) b.remove();
    if (!b && n) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'stat waybtn'; b.textContent = '？ 見方';
      b.addEventListener('click', function () {
        pop(b, { html: '<h4>見方</h4><ul>' + all(WAY).map(function (x) { var c = x.cloneNode(true), p = c.classList.contains('ph') && c.querySelector('.pill'); if (p) p.outerHTML = '<b>' + p.textContent + '</b>　'; return '<li>' + c.innerHTML + '</li>'; }).join('') + '</ul>', label: '見方' });
      });
      h.parentNode.insertBefore(b, h.nextSibling);
    }
    if (c && !cb) {
      cb = document.createElement('button'); cb.type = 'button'; cb.className = 'stat warn caubtn'; cb.textContent = '⚠ 前年に売れた順';
      cb.addEventListener('click', function () { pop(cb, { cls: 'warn', html: c.innerHTML, label: '並びの読み方' }); });
      h.parentNode.insertBefore(cb, (b && b.isConnected ? b : h).nextSibling);
    }
  }
  /** 選んだ部門の面は、その部門の色で（計画の台本が印に付けた色を借りる） */
  function deptColors() {
    all('#depts a').forEach(function (a) {
      var n = a.querySelector('.no'); if (!n || !n.style.background) return;
      a.style.setProperty('--db', n.style.background); a.style.setProperty('--dc', n.style.color);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    new MutationObserver(ways).observe($('room'), { childList: true, subtree: true });
    new MutationObserver(deptColors).observe($('depts'), { childList: true });
    // ☰: 広い画面では、目次を印だけに細く・元に戻す（実績と同じ覚え）
    $('menu').addEventListener('click', function (e) {
      if (window.matchMedia('(max-width:900px)').matches) return;
      e.stopImmediatePropagation();
      var on = root.classList.toggle('sidemin');
      try { localStorage.setItem('hissuru_sidemin', on ? '1' : ''); } catch (_) { /* 覚えられなくても、いまは替わる */ }
      window.dispatchEvent(new Event('resize'));
    }, true);
    // ログイン: 親の Google の窓で受け取り、札を置いてから開き直す
    $('accounts').addEventListener('click', function (e) {
      var b = e.target.closest('#googleLogin'); if (!b) return;
      e.stopPropagation(); e.preventDefault();
      b.disabled = true; $('loginErr').textContent = '';
      up.login().then(function () { location.reload(); }, function (er) { b.disabled = false; $('loginErr').textContent = String(er && er.message || er); });
    }, true);
    // 戻る: 枠の中に戻る先が無いときは、親で戻る（釦はいつも押せる）
    var back = $('back');
    var on = function () { if (back.disabled) back.disabled = false; };
    new MutationObserver(on).observe(back, { attributes: true, attributeFilter: ['disabled'] }); on();
    back.addEventListener('click', function (e) {
      if ((history.state || {}).d > 0) return;                   // 枠の中で戻る（計画の作りのまま）
      e.stopImmediatePropagation(); up.back();
    }, true);
    // 最初の表が出たら、親へ（部門を合わせる）
    var n = 0, t = setInterval(function () { if (room()) { clearInterval(t); up.ready(); } else if (++n > 1200) clearInterval(t); }, 50);
  });
})();
