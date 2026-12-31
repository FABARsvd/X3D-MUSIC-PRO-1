(function(){
  'use strict';
  var K_URI = 'x3d_saved_tree_uri', K_LIST = 'x3d_saved_playlist_v1';
  var Cap = window.Capacitor, FS = Cap && Cap.Plugins && Cap.Plugins.Filesystem;
  function safeGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
  function safeSet(k,v){ try { localStorage.setItem(k,v); } catch(e){} }
  async function loadSavedFolder(){
    var uri = safeGet(K_URI);
    if (!uri || !FS) return;
    try {
      var res = await FS.readdir({ path: uri });
      var files = (res.files || []).filter(function(f){ return /\.(mp3|flac|wav|ogg|m4a|aac)$/i.test(f.name); });
      if (files.length && window.X3D_LOAD_NATIVE_LIST) {
        window.X3D_LOAD_NATIVE_LIST(files, uri);
        // Сигнал сессии: папка восстановлена — плеер может поднять последний трек и позицию
        try { document.dispatchEvent(new CustomEvent('x3d_folder_restored', { detail: { uri: uri, files: files } })); } catch(e){}
        if (typeof window.X3D_SESSION_RESUME === 'function') {
          try { window.X3D_SESSION_RESUME(uri, files); } catch(e){}
        }
      }
    } catch(e){}
  }
  var pickBtn = document.getElementById('btnPickDir') || Array.from(document.querySelectorAll('button')).find(function(b){ return /Папк|Выбрать/i.test(b.textContent); });
  if (pickBtn && FS && FS.pickDirectory) {
    pickBtn.addEventListener('click', async function(e){
      try {
        var r = await FS.pickDirectory();
        if (r && r.uri) { safeSet(K_URI, r.uri); await loadSavedFolder(); }
      } catch(err){}
    }, true);
  }
  window.addEventListener('load', function(){ setTimeout(loadSavedFolder, 400); });
})();
