
/* native_folder_persist.js — v4 (своя папка)
   Плеер получает СОБСТВЕННУЮ папку в приватном хранилище приложения:
   Android выдаёт её навсегда и без каких-либо разрешений.
   Разрешение на чужую папку музыки запрашивается ОДИН раз — чтобы
   скопировать треки внутрь своей папки. После этого плеер больше
   никогда ничего не спрашивает: при каждом запуске библиотека
   восстанавливается из своей папки автоматически. */
(function () {
  'use strict';
  if (window.__X3D_OWNFOLDER__) return;
  window.__X3D_OWNFOLDER__ = true;

  var DB_NAME = 'x3d_lib', STORE = 'tracks';
  var FOLDER_KEY = 'x3d_own_folder';   // имя назначенной «своей» папки
  var AUDIO_EXT = ['mp3','wav','ogg','oga','m4a','flac','aac','opus','webm','weba','mp4','3gp'];
  var BOUND = new WeakSet();

  /* --- служебные --- */
  function extOf(name) {
    var i = String(name).lastIndexOf('.');
    return i < 0 ? '' : String(name).slice(i + 1).toLowerCase();
  }
  function isAudio(file) {
    if ((file.type || '').indexOf('audio/') === 0) return true;
    return AUDIO_EXT.indexOf(extOf(file.name)) >= 0;
  }
  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  /* --- всплывающая плашка --- */
  var toastEl = null, toastTimer = null;
  function toast(msg, sticky) {
    try {
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.id = 'x3d-lib-toast';
        toastEl.style.cssText = 'position:fixed;left:50%;bottom:72px;transform:translateX(-50%);' +
          'z-index:2147483000;max-width:88vw;padding:10px 16px;border-radius:14px;' +
          'background:rgba(8,12,26,.92);color:#8ff0ff;font:13px/1.4 system-ui,sans-serif;' +
          'border:1px solid rgba(120,220,255,.35);box-shadow:0 4px 22px rgba(0,0,0,.55);' +
          'text-align:center;pointer-events:none;transition:opacity .3s;';
        (document.body || document.documentElement).appendChild(toastEl);
      }
      toastEl.textContent = msg;
      toastEl.style.opacity = '1';
      if (toastTimer) clearTimeout(toastTimer);
      if (!sticky) toastTimer = setTimeout(function () {
        if (toastEl) toastEl.style.opacity = '0';
      }, 2600);
    } catch (e) {}
  }

  /* --- база: своя папка плеера --- */
  function openDB() {
    return new Promise(function (res, rej) {
      var rq = indexedDB.open(DB_NAME, 1);
      rq.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains(STORE))
          db.createObjectStore(STORE, { keyPath: 'name' });
      };
      rq.onsuccess = function () { res(rq.result); };
      rq.onerror = function () { rej(rq.error); };
    });
  }
  function run(mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, mode);
        var out = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { db.close(); res(out && out.result !== undefined ? out.result : out); };
        tx.onerror = function () { db.close(); rej(tx.error); };
      });
    });
  }
  function putTrack(name, blob, type) {
    return run('readwrite', function (s) { s.put({ name: name, blob: blob, type: type || blob.type || '' }); });
  }
  function delTrack(name) {
    return run('readwrite', function (s) { s.delete(name); });
  }

  /* --- восстановление при каждом запуске --- */
  function restore() {
    return run('readonly', function (s) { return s.getAll(); }).then(function (rows) {
      if (!rows || !rows.length) return 0;
      var files = rows.map(function (r) {
        try { return new File([r.blob], r.name, { type: r.type || r.blob.type || 'audio/mpeg' }); }
        catch (e) { return new Blob([r.blob], { type: r.type || 'audio/mpeg' }); }
      });
      var folder = null;
      try { folder = localStorage.getItem(FOLDER_KEY); } catch (e) {}
      try {
        if (typeof window.X3D_ON_NATIVE_LIST === 'function') window.X3D_ON_NATIVE_LIST(files);
      } catch (e) {}
      try { window.dispatchEvent(new CustomEvent('x3d-library-loaded', { detail: { files: files, folder: folder } })); } catch (e) {}
      toast('Библиотека восстановлена: ' + fmt(files.length) + ' файл(ов)' + (folder ? ' — своя папка: ' + folder : ''), false);
      return files.length;
    });
  }

  /* --- импорт: копия в свою папку, без дублей --- */
  function importFiles(fileList) {
    var files = [];
    for (var i = 0; i < fileList.length; i++) {
      var f = fileList[i];
      if (f && isAudio(f)) files.push(f);
    }
    if (!files.length) { toast('В выбранной папке аудиофайлов не найдено'); return Promise.resolve(0); }
    return run('readonly', function (s) { return s.getAllKeys(); }).then(function (have) {
      var known = {}; (have || []).forEach(function (n) { known[n] = 1; });
      var added = 0, skipped = 0, i = 0;
      var queue = files.filter(function (f) {
        if (known[f.name]) { skipped++; return false; }
        return true;
      });
      function step() {
        if (i >= queue.length) return finish();
        var f = queue[i++];
        toast('Копирую библиотеку: ' + i + ' / ' + queue.length, true);
        return f.arrayBuffer().then(function (buf) {
          return putTrack(f.name, new Blob([buf], { type: f.type || 'audio/mpeg' }), f.type);
        }).then(step, function () { return step(); });
      }
      function finish() {
        var folder = files[0] && files[0].webkitRelativePath
          ? files[0].webkitRelativePath.split('/')[0] : 'выбранная папка';
        try { localStorage.setItem(FOLDER_KEY, folder); } catch (e) {}
        toast('Своя папка назначена: ' + folder + ' — треков: ' + fmt(queue.length + skipped) +
              (skipped ? ' (пропущено дублей: ' + skipped + ')' : ''), false);
        return restore().then(function () { return queue.length; });
      }
      return step();
    });
  }

  /* --- публичный API --- */
  window.X3D_LIBRARY = {
    list: function () { return run('readonly', function (s) { return s.getAllKeys(); }); },
    remove: delTrack,
    clear: function () {
      return run('readwrite', function (s) { s.clear(); }).then(function () {
        try { localStorage.removeItem(FOLDER_KEY); } catch (e) {}
        toast('Своя папка очищена');
      });
    },
    info: function () {
      return run('readonly', function (s) { return s.getAllKeys(); }).then(function (keys) {
        var folder = null;
        try { folder = localStorage.getItem(FOLDER_KEY); } catch (e) {}
        return { count: (keys || []).length, folder: folder };
      });
    },
    import: importFiles
  };

  /* --- постоянное хранилище: просим Android не чистить его никогда --- */
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) {}

  /* --- подписка на выбор папки (первый и единственный раз) --- */
  function bind(input) {
    if (!input || BOUND.has(input)) return;
    BOUND.add(input);
    input.addEventListener('change', function () {
      if (input.files && input.files.length) importFiles(input.files);
      input.value = '';
    });
  }
  function bindAll() {
    var inputs = document.querySelectorAll('input[type=file]');
    for (var i = 0; i < inputs.length; i++) bind(inputs[i]);
  }
  bindAll();
  try {
    new MutationObserver(bindAll).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { setTimeout(bindAll, 1500); }

  /* --- автозапуск: молча поднимаем свою папку --- */
  function boot() { restore(); }
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(boot, 400);
  } else {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 400); });
  }
})();
