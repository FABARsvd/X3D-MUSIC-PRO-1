// =====================================================================
// core_fix_v9.js v21 — единая кнопка «Звук: Студия/Стандарт»
// v21: ключ сведён к x3d_bypass (тот, что читает движок), переключение
// живое через X3D_SET_BYPASS без перезагрузки; reload только если граф
// DSP ещё не построен. Текст движковой кнопки «Вывод» синхронизируется.
// =====================================================================
(function () {
  'use strict';
  var KEY = 'x3d_bypass';

  function bindBypassBtn() {
    var sndBox = document.getElementById('proSoundBox') || document.getElementById('drwAudio');
    if (!sndBox) return false;

    var abBtn = document.getElementById('x3dBypassBtn');
    if (!abBtn) {
      abBtn = document.createElement('button');
      abBtn.id = 'x3dBypassBtn';
      abBtn.className = 'j-btn';
      abBtn.style.cssText = 'width:100%;margin-bottom:8px;font-weight:700;';
      sndBox.insertBefore(abBtn, sndBox.firstChild);
    }
    if (abBtn.dataset.x3dBypassBound === '1') return true;
    abBtn.dataset.x3dBypassBound = '1';

    function isByp() { return localStorage.getItem(KEY) === '1'; }

    function paint() {
      var byp = isByp();
      abBtn.textContent = byp ? '🔈 Звук: Стандарт Android (Без DSP)' : '🔊 Звук: X3D Студия (Активен)';
      Array.from(sndBox.querySelectorAll('input[type="range"]')).forEach(function (r) {
        r.disabled = byp;
        r.style.opacity = byp ? '0.35' : '1';
      });
      var out = Array.from(sndBox.querySelectorAll('button')).find(function (b) {
        return /Вывод:/.test(b.textContent) && b !== abBtn;
      });
      if (out) out.textContent = byp ? 'Вывод: Прямой + Бас-карта (Chrome)' : 'Вывод: Студийный DSP (APK / WebAudio)';
    }
    paint();

    abBtn.onclick = function (e) {
      e.stopImmediatePropagation();
      var toByp = !isByp();
      localStorage.setItem(KEY, toByp ? '1' : '0');
      if (toByp) {
        if (window.X3D_SET_BYPASS) window.X3D_SET_BYPASS(true);
        paint();
      } else if (window.X3D_DSP_READY && window.X3D_SET_BYPASS) {
        window.X3D_SET_BYPASS(false);
        paint();
      } else {
        paint();
        location.reload(); // граф DSP ещё не построен — пересобираем
      }
    };
    return true;
  }

  if (!bindBypassBtn()) {
    var tries = 0;
    var iv = setInterval(function () {
      if (bindBypassBtn() || ++tries > 40) clearInterval(iv);
    }, 250);
  }
})();
