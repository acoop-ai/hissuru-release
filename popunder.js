/* 見出しの行の釦（？ 見方・速報）の小窓を、釦の真下に出す。実績と年間計画で同じ1枚。
   小窓そのもの（popwin.js・共通の部品の写し）は変えない。置き場だけを、CSS の変数（.pw.under）で決める */
(function () {
  'use strict';
  window.popUnder = function (el, o) {
    var b = window.PopWin.open(el, o); if (!b) return b;
    var box = b.parentNode, d = document.documentElement;
    function put() {
      if (!box.isConnected) { window.removeEventListener('scroll', put, true); window.removeEventListener('resize', put); return; }
      var a = window.PopWin.anchor(); if (!a) return;
      var r = a.getBoundingClientRect(), bar = document.querySelector('.bar2,header.top');
      var y = Math.max(r.bottom, bar ? bar.getBoundingClientRect().bottom : 0) + 8;
      box.style.setProperty('--px', Math.round(Math.max(8, Math.min(d.clientWidth - box.offsetWidth - 8, r.left))) + 'px');
      box.style.setProperty('--py', Math.round(y) + 'px');
    }
    box.classList.add('under'); put();
    window.addEventListener('scroll', put, true); window.addEventListener('resize', put);
    return b;
  };
  /* 小窓が開いているときに表の行を押した: 1回目は小窓を閉じるだけ（ほかの画面へ移らない） */
  var eat = false, GO = '#view [data-go],#view [data-wgo],#vbody [data-go]';
  document.addEventListener('pointerdown', function (e) {
    var a = window.PopWin && window.PopWin.anchor();
    eat = !!a && !a.contains(e.target) && !!(e.target.closest && e.target.closest(GO));
  }, true);
  document.addEventListener('click', function (e) { if (!eat) return; eat = false; e.stopPropagation(); e.preventDefault(); }, true);
})();
