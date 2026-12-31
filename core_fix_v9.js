  var sndBox = document.getElementById('proSoundBox') || document.getElementById('drwAudio');
  if (sndBox) {
    var abBtn = Array.from(sndBox.querySelectorAll('button')).find(function(b){ return /Звук:|Студия|Стандарт/i.test(b.textContent); });
    if (abBtn) {
      abBtn.onclick = function(e){
        e.stopImmediatePropagation();
        var byp = localStorage.getItem('x3d_sound_bypass') !== '1';
        localStorage.setItem('x3d_sound_bypass', byp ? '1' : '0');
        abBtn.textContent = byp ? '🔈 Звук: Стандарт Android (Чистый)' : '🔊 Звук: X3D Студия (Активен)';
        if (window.X3D_SET_BYPASS) window.X3D_SET_BYPASS(byp);
        var sl = Array.from(sndBox.querySelectorAll('input[type="range"]'));
        sl.forEach(function(r){ r.disabled = byp; r.style.opacity = byp ? '0.35' : '1'; });
      };
    }
  }
})();
  var sndBox = document.getElementById('proSoundBox') || document.getElementById('drwAudio');
  if (sndBox) {
    var abBtn = Array.from(sndBox.querySelectorAll('button')).find(function(b){ return /Звук:|Студия|Стандарт/i.test(b.textContent); });
    if (abBtn) {
      abBtn.onclick = function(e){
        e.stopImmediatePropagation();
        var byp = localStorage.getItem('x3d_sound_bypass') !== '1';
        localStorage.setItem('x3d_sound_bypass', byp ? '1' : '0');
        abBtn.textContent = byp ? '🔈 Звук: Стандарт Android (Чистый)' : '🔊 Звук: X3D Студия (Активен)';
        if (window.X3D_SET_BYPASS) window.X3D_SET_BYPASS(byp);
        var sl = Array.from(sndBox.querySelectorAll('input[type="range"]'));
        sl.forEach(function(r){ r.disabled = byp; r.style.opacity = byp ? '0.35' : '1'; });
      };
    }
  }
})();
