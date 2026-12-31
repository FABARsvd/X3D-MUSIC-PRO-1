(function(){
  'use strict';
  var K_URI = 'x3d_saved_tree_uri', K_LIST = 'x3d_saved_playlist_v1';
  var Cap = window.Capacitor, FS = Cap && Cap.Plugins && Cap.Plugins.Filesystem;
  async function loadSavedFolder(){
    var uri = localStorage.getItem(K_URI);
    if (!uri || !FS) return;
    try {
      var res = await FS.readdir({ path: uri });
      var files = (res.files || []).filter(function(f){ return /\.(mp3|flac|wav|ogg|m4a|aac)$/i.test(f.name); });
      if (files.length && window.X3D_LOAD_NATIVE_LIST) window.X3D_LOAD_NATIVE_LIST(files, uri);
    } catch(e){}
  }
  var pickBtn = document.getElementById('btnPickDir') || Array.from(document.querySelectorAll('button')).find(function(b){ return /Папк|Выбрать/i.test(b.textContent); });
  if (pickBtn && FS && FS.pickDirectory) {
    pickBtn.addEventListener('click', async function(e){
      try {
        var r = await FS.pickDirectory();
        if (r && r.uri) { localStorage.setItem(K_URI, r.uri); await loadSavedFolder(); }
      } catch(err){}
    }, true);
  }
  window.addEventListener('load', function(){ setTimeout(loadSavedFolder, 400); });
})();
