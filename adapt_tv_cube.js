(function(){
  'use strict';
  var isTV = /TV|BRAVIA|AFT|MIBOX|SHIELD|SmartTV|Tizen|Web0S/i.test(navigator.userAgent) || (innerWidth >= 1200 && !('ontouchstart' in window));
  function syncLayout(){
    var land = innerWidth > innerHeight;
    document.body.classList.toggle('is-land', land);
    document.body.classList.toggle('is-tv', isTV);
  }
  window.addEventListener('resize', syncLayout); syncLayout();
  var st = document.createElement('style');
  st.textContent = 'body.is-land .drawer{max-width:560px;left:auto;right:12px;} body.is-tv .x-btn:focus,body.is-tv .j-btn:focus,body.is-tv input:focus{outline:2px solid var(--act-col,#ffd700)!important;box-shadow:0 0 12px var(--act-col,#ffd700);}';
  document.head.appendChild(st);
  document.addEventListener('keydown', function(e){
    var openD = document.querySelector('.drawer.open');
    if (e.key === 'Escape' || e.key === 'Backspace') { if (openD) { e.preventDefault(); openD.classList.remove('open'); } return; }
    if (!openD && e.key === 'ArrowLeft') { var r = document.getElementById('btnRew'); if (r) r.click(); }
    if (!openD && e.key === 'ArrowRight') { var f = document.getElementById('btnFwd'); if (f) f.click(); }
    if (!openD && (e.key === ' ' || e.key === 'MediaPlayPause')) { e.preventDefault(); var p = document.getElementById('btnPlay'); if (p) p.click(); }
  });
  var K = 'x3d_cube_fx_v8', def = { bassPower: 1.0, sparkPower: 1.0, steamPower: 1.0, ringWidth: 1.0, ringSparkSpread: 1.0, meteorBass: 1.2, ringMode: 'rainbow', ringHue: 195 };
  var fx = Object.assign({}, def, (function(){try{var v=JSON.parse(localStorage.getItem(K) || '{}');return (v&&typeof v==='object')?v:{};}catch(e){return{};}})());
  function applyFx(){
    if (window.Logo3DEngine && window.Logo3DEngine.params) Object.assign(window.Logo3DEngine.params, fx);
    localStorage.setItem(K, JSON.stringify(fx));
  }
  applyFx();
  var box = document.querySelectorAll('#lookContent .sub-acc-body')[1];
  if (box) {
    var rows = [
      ['bassPower','Сила реакции на басы',0,300],['sparkPower','Искры (площадь и шлейф)',0,300],
      ['steamPower','Сила пара (облако и шлейф)',0,300],['ringWidth','Ширина колец',30,300],
      ['ringSparkSpread','Искры колец и разлёт',0,300],['meteorBass','Голова метеорита (бас)',0,300]
    ];
    rows.forEach(function(r){
      var v = Math.round((fx[r[0]] != null ? fx[r[0]] : 1) * 100);
      var d = document.createElement('div'); d.style.cssText = 'display:flex;flex-direction:column;gap:3px;font-size:12px;';
      d.innerHTML = '<div style="display:flex;justify-content:space-between;"><span>' + r[1] + '</span><b style="color:var(--act-col);">' + v + '%</b></div><input type="range" min="' + r[2] + '" max="' + r[3] + '" value="' + v + '" style="width:100%;height:3px;accent-color:var(--act-col);">';
      d.querySelector('input').oninput = function(){ fx[r[0]] = Number(this.value) / 100; d.querySelector('b').textContent = this.value + '%'; applyFx(); };
      box.appendChild(d);
    });
    var cRow = document.createElement('div'); cRow.style.cssText = 'display:flex;flex-direction:column;gap:5px;font-size:12px;';
    cRow.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;"><span>Цвет колец:</span><button class="j-btn" id="btnRingMode">' + (fx.ringMode === 'rainbow' ? '🌈 Радуга' : '🎨 Оттенок') + '</button></div><input type="range" id="sRingHue" min="0" max="360" value="' + (fx.ringHue || 195) + '" style="width:100%;height:3px;accent-color:var(--act-col);">';
    box.appendChild(cRow);
    document.getElementById('btnRingMode').onclick = function(){ fx.ringMode = fx.ringMode === 'rainbow' ? 'custom' : 'rainbow'; this.textContent = fx.ringMode === 'rainbow' ? '🌈 Радуга' : '🎨 Оттенок'; applyFx(); };
    document.getElementById('sRingHue').oninput = function(){ fx.ringHue = Number(this.value); fx.ringMode = 'custom'; document.getElementById('btnRingMode').textContent = '🎨 Оттенок'; applyFx(); };
  }
})();
