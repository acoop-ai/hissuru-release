// 年間計画（計画実行）をヒッスルの中で動かすための継ぎ目。計画の部品（room.js・cand.js・alloc.js・app.js ほか）は
//   「計画実行システム\dev\app\web」の写しで、ここでは書き換えない（原本はあちら・togo\tools\copy_plan.js で写す）。
//   ・窓口のアドレスはヒッスル（親）の CONFIG から受け取る（書く所は1か所）
//   ・ログインは親の Google の窓を使う（枠の中では Google のログインの画面を出せない）
//   ・部門は親と持ち合う。戻るは、枠の中に戻る先が無ければ親で戻る
(function () {
  'use strict';
  var up = null;
  try { up = window.parent !== window && window.parent.hissuruPlan ? window.parent.hissuruPlan : null; } catch (_) { up = null; }
  if (!up) { location.replace('../?sys=plan'); return; }        // このページだけを開いた＝ヒッスルの年間計画へ
  if (!window.APP_CONFIG) window.APP_CONFIG = Object.freeze({ gasUrl: up.url, oauthRedirectUri: '', clientId: '', dev: false });
  var $ = function (id) { return document.getElementById(id); };
  var room = function () { var k = window.KeikakuRoom; return k && k.state ? k.state() : null; };
  window.PlanIn = {
    /** 部門を親に合わせる（サイドの部門を押すのと同じ道。無い部門は何もしない） */
    dept: function (d) {
      var R = room(); if (!R || !d || R.dept === d) return false;
      var a = Array.prototype.filter.call(document.querySelectorAll('#depts a[data-dept]'), function (x) { return x.dataset.dept === d; })[0];
      if (!a) return false;
      a.click(); return true;
    },
    now: function () { var R = room(); return R ? { dept: R.dept, view: R.view } : null; },
    unsaved: function () { var k = window.KeikakuRoom; return !!(k && room() && k.unsaved()); },
    flush: function () { var k = window.KeikakuRoom; return k && room() ? k.flush() : null; }
  };
  document.addEventListener('DOMContentLoaded', function () {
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
