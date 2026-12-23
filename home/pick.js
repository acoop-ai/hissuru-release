// ホームのアイコン: アドレスの字で、使う絵を替える（共通の部品の写し・手で直さない）
(function () {
  'use strict';
  var rows = [{"when":{"mode":"viewer"},"home":"home-store","v":"8593be5e","short":"店舗PDCA"}];
  var q = new URLSearchParams(location.search);
  var hit = rows.filter(function (r) { return Object.keys(r.when).every(function (k) { return q.get(k) === r.when[k]; }); })[0];
  if (!hit) return;
  document.querySelectorAll('link[data-home]').forEach(function (l) { l.href = hit.home + '/' + l.getAttribute('data-home') + '?v=' + hit.v; });
  var t = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (t) t.content = hit.short;
})();
