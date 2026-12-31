/* ============================================================
   X3D Player — режим Яндекс ТВ (4K), v2
   Подключать последним скриптом перед </body>:
   <script src="yandex_tv_opt.js?v=2"></script>
   На телефоне молчит. Активируется только на ТВ-браузерах.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. Определяем, ТВ ли это ---------- */

  var ua = navigator.userAgent || '';
  var isTV = false;
  if (/Android/i.test(ua) && !/Mobile|Tablet/i.test(ua)) isTV = true; // Android TV
  if (/SMART-TV|SmartTV|SMARTTV|HbbTV|NetCast|WebOS|webOS|Tizen|BRAVIA|AFT|GoogleTV|YandexTV/i.test(ua)) isTV = true;
  var noTouch = false;
  try {
    noTouch = (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: none)').matches)
              || (navigator.maxTouchPoints || 0) === 0;
  } catch (e) {}
  // Большой безтачскринный экран = ТВ-браузер
  var bigScreen = Math.min(window.innerWidth, window.innerHeight) >= 700;
  if (!isTV && !(noTouch && bigScreen)) return; // на телефоне не работаем вообще

  /* ---------- 2. Безопасные поля (overscan) ---------- */

  var style = document.createElement('style');
  style.id = 'x3d-tv-opt';
  document.documentElement.appendChild(style);

  function applyScale() {
    var w = window.innerWidth || 1920;
    var base = 22;               // база для обычного ТВ (1080p и ниже)
    if (w >= 3000) base = 30;    // честный 4K: интерфейс крупнее на диване
    else if (w >= 1800) base = 26;
    // Поля 3.5% по краям — страховка от срезания краёв кадра
    var pad = Math.round(w * 0.035);
    style.textContent =
      ':root{--tv-base:' + base + ';--tv-pad:' + pad + 'px;}' +
      'html.x3d-tv{padding:var(--tv-pad) !important;box-sizing:border-box;}' +
      'html.x3d-tv{font-size:var(--tv-base)px !important;}' +
      // Фокус-рамка: толстая золотая с неоном — видно с opposite конца комнаты
      '.x3d-tv .x3d-focus{outline:3px solid #ffd54a !important;' +
      'outline-offset:2px !important;' +
      'box-shadow:0 0 14px 2px rgba(255,213,74,.55) !important;}' +
      // Облегчение: без фоновых метеоров и blur, но неон сердечка сохраняем
      'html.x3d-lite .x3d-meteors,html.x3d-lite .meteors,html.x3d-lite .meteor{display:none !important;}' +
      'html.x3d-lite .x3d-decor-blur,html.x3d-lite [class*="blur"]{' +
      'filter:none !important;backdrop-filter:none !important;}' +
      // Крупнее кликабельное: тапов нет, есть только фокус
      'html.x3d-tv button,html.x3d-tv .btn,html.x3d-tv a,html.x3d-tv input,' +
      'html.x3d-tv select,html.x3d-tv [role="button"]{cursor:auto;}';
    document.documentElement.classList.add('x3d-tv');
  }
  applyScale();
  window.addEventListener('resize', applyScale);

  /* ---------- 3. Сбор кликабельных элементов ---------- */

  var SEL = 'button:not([disabled]),a[href],input:not([type=hidden]):not([disabled]),' +
            'select:not([disabled]),textarea:not([disabled]),[role="button"],[tabindex="0"]';

  function focusables() {
    var list = [];
    try {
      var nodes = document.querySelectorAll(SEL);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) list.push(el);
      }
    } catch (e) {}
    return list;
  }

  function markFocused(el) {
    var prev = document.querySelector('.x3d-focus');
    if (prev) prev.classList.remove('x3d-focus');
    if (!el) return;
    el.classList.add('x3d-focus');
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) {
      el.scrollIntoView(false);
    }
  }

  function center(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // Ближайший элемент в направлении dx, dy (например, 0,-1 = вверх)
  function nearestIn(dirX, dirY, fromEl) {
    var from = center(fromEl), best = null, bestScore = Infinity;
    var nodes = focusables();
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el === fromEl) continue;
      var c = center(el);
      var dx = c.x - from.x, dy = c.y - from.y;
      var along = dx * dirX + dy * dirY;      // проекция на направление
      if (along <= 1) continue;               // не в ту сторону
      var perp = Math.abs(dx * dirY - dy * dirX); // боковой увод
      var score = along + perp * 2.2;         // приоритет прямой линии
      if (score < bestScore) { bestScore = score; best = el; }
    }
    return best;
  }

  var current = null;
  function focusFirst() {
    var nodes = focusables();
    if (!nodes.length) return;
    current = nodes[0];
    markFocused(current);
  }

  /* ---------- 4. Навигация пультом ---------- */

  // Коды пультов: 13=OK, 37..40=стрелки, 461/10009/8=Back у разных прошивок
  function isBack(key) {
    return key === 'Backspace' || key === 'GoBack' || key === 'BrowserBack' ||
           key === 461 || key === 10009 || key === 8;
  }

  function closeTopMenu() {
    // Закрываем верхний открытый слой, если он есть
    var closers = document.querySelectorAll(
      '.modal.open,.modal.show,.popup.open,.popup.show,.drawer.open,.menu.open,' +
      '[data-x3d-close],[aria-expanded="true"]'
    );
    for (var i = closers.length - 1; i >= 0; i--) {
      var el = closers[i];
      // Не трогаем элементы, спрятанные целиком
      var r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (el.hasAttribute('aria-expanded')) el.setAttribute('aria-expanded', 'false');
      el.classList.remove('open', 'show');
      // Если есть родная кнопка закрытия — жмём её, поведение точно совпадёт
      var btn = el.querySelector('[data-close],[class*="close"]');
      if (btn) { try { btn.click(); } catch (e) {} }
      return true;
    }
    return false;
  }

  document.addEventListener('keydown', function (ev) {
    unlockAudio();

    var key = ev.key !== undefined ? ev.key : ev.keyCode;
    var k = typeof key === 'string' ? { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37,
      ArrowRight: 39, Enter: 13 }[key] : key;

    // «Назад»: сначала закрываем меню, и только потом даём системе выйти
    if (isBack(key)) {
      if (closeTopMenu()) { ev.preventDefault(); ev.stopPropagation(); return; }
      // ничего не закрывали — не перехватываем, пусть плеер решает сам
      return;
    }

    if (k === 38 || k === 40 || k === 37 || k === 39) {
      ev.preventDefault(); ev.stopPropagation();
      var target = current || (focusFirst(), current);
      if (!target) return;
      var dir = k === 38 ? [0, -1] : k === 40 ? [0, 1] : k === 37 ? [-1, 0] : [1, 0];
      var next = nearestIn(dir[0], dir[1], target);
      if (next) { current = next; markFocused(current); }
      return;
    }

    if (k === 13 || k === 32) { // OK или Play
      if (current && !isTextInput(current)) {
        ev.preventDefault();
        try { current.click(); } catch (e) {}
      }
      return;
    }
  }, true);

  function isTextInput(el) {
    var tag = (el.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' ||
           (el.isContentEditable === true);
  }

  // Следим за фокусом: клики мышью/пультом тоже двигают рамку
  document.addEventListener('focusin', function (ev) {
    if (ev.target && ev.target.classList) { current = ev.target; markFocused(ev.target); }
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest(SEL) : null;
    if (el) { current = el; markFocused(el); }
  }, true);

  /* ---------- 5. Разблокировка звука первым нажатием ---------- */

  var unlocked = false;
  function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    try {
      if (window.X3DUnlock) window.X3DUnlock();
    } catch (e) {}
    // Глушок беззвучного «прожатия» аудио-контекста, если движок его использует
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        if (!window.__x3dAC) window.__x3dAC = new AC();
        var ctx = window.__x3dAC;
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
      } catch (e) {}
    }
  }

  /* ---------- 6. Автотест FPS: 1,5 секунды, и решаем ---------- */

  var liteOn = false;
  function setLite(on) {
    if (on === liteOn) return;
    liteOn = on;
    document.documentElement.classList[on ? 'add' : 'remove']('x3d-lite');
  }

  function fpsTest() {
    var frames = 0, t0 = null, done = false;
    function tick(ts) {
      if (done) return;
      if (t0 === null) t0 = ts;
      frames++;
      if (ts - t0 < 1500) { requestAnimationFrame(tick); return; }
      done = true;
      var fps = frames * 1000 / (ts - t0);
      if (fps < 42) setLite(true); // прошивка проседает — снимаем тяжёлое, неон остаётся
    }
    requestAnimationFrame(tick);
  }

  // Ручной тумблер «Эконом» запоминается и имеет приоритет над автотестом
  try {
    if (localStorage.getItem('x3d_tv_lite') === '1') setLite(true);
  } catch (e) {}
  if (!liteOn) setTimeout(fpsTest, 600);

  /* ---------- 7. Пауза рендера, когда ТВ ушёл в сон ---------- */

  var hidden = false;
  document.addEventListener('visibilitychange', function () {
    hidden = document.hidden;
    document.documentElement.classList[hidden ? 'add' : 'remove']('x3d-sleep');
    try {
      if (window.X3DRenderPause) window.X3DRenderPause(hidden);
    } catch (e) {}
  });

  /* ---------- 8. Готовность: стартовый фокус ---------- */

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(focusFirst, 300);
  } else {
    window.addEventListener('DOMContentLoaded', function () { setTimeout(focusFirst, 300); });
  }

  // Наружу: плеер может дёрнуть X3DTVCmd для служебных действий
  window.X3DTVCmd = {
    isTV: true,
    focusFirst: focusFirst,
    lite: setLite,
    isLite: function () { return liteOn; }
  };
})();
