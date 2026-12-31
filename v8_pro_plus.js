// =====================================================================
// v8_pro_plus.js v13 — внешний вид, неон, сердечко
// v13: убран мёртвый дубль пульса сердечка (scale(NaN)).
// v12: защита от битого хранилища, убран мёртвый дубль BG_SLEEP (в нём
// звался несуществующий drawSeek — цикл падал при уходе в фон),
// сохранение последнего трека передано index.html (x3d_session_v1),
// кнопку звука создаёт core_fix_v9, добавлена регистрация service worker.
// =====================================================================
(function(){
  'use strict';
  var K='x3d_pro_plus_v1';
  function pJSON(k,def){
    try{var v=JSON.parse(localStorage.getItem(k)||'null');return (v&&typeof v==='object')?v:def;}catch(e){return def;}
  }
  var cfg=Object.assign({txtScale:1,btnScale:1,neonRad:26,neonDens:0.75,neonMode:'rainbow',neonHue:195,heartMode:'accent',heartHue:340},pJSON(K,{}));
  function save(){localStorage.setItem(K,JSON.stringify(cfg));}
  var st=document.createElement('style');
  st.textContent='svg,svg *{vector-effect:non-scaling-stroke!important;stroke-width:1px!important;} #seekBar{-webkit-appearance:none;appearance:none;height:5px;border-radius:4px;background:rgba(255,255,255,0.12);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid rgba(255,255,255,0.18);} #seekBar::-webkit-slider-thumb{-webkit-appearance:none;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff,0 0 14px var(--act-col,#00f2fe),0 0 24px var(--act-col,#00f2fe);cursor:pointer;} .x-btn,.j-btn{position:relative;overflow:visible!important;} .x-glow{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;z-index:0;}';
  document.head.appendChild(st);
  function applyVisual(){
    var kW=Math.min(1.35,innerWidth/380), ts=cfg.txtScale*Math.min(1.15,kW), bs=cfg.btnScale*Math.min(1.2,kW);
    document.documentElement.style.setProperty('--x-ts',ts.toFixed(2)); if(!document.getElementById('xTxtCss')){var tc=document.createElement('style');tc.id='xTxtCss';tc.textContent='.tr-title,.tr-sub,.tr-item,.drw-title,.x-btn span{font-size:calc(11px * var(--x-ts,1))!important;white-space:nowrap!important;} .j-btn,.sub-acc-head,#trTitle,#trArtist,#lookContent span,#proSoundBox span{font-size:calc(13px * var(--x-ts,1))!important;max-width:100%;word-break:break-word;}';document.head.appendChild(tc);}
    document.querySelectorAll('.x-btn svg,.j-btn svg').forEach(function(g){g.style.width=(20*bs).toFixed(1)+'px';g.style.height=(20*bs).toFixed(1)+'px';});
    document.querySelectorAll('.x-btn,.j-btn').forEach(function(b){
      var gl=b.querySelector('.x-glow');if(!gl){gl=document.createElement('span');gl.className='x-glow';b.insertBefore(gl,b.firstChild);}
      var d=(cfg.neonRad*2)+'px';gl.style.width=d;gl.style.height=d;gl.style.opacity=cfg.neonDens;
    });
  }
  var hue=0;
  function tick(){
    if(window.X3D_BG_SLEEP){setTimeout(function(){requestAnimationFrame(tick);},600);return;} var a0=document.querySelector('audio'),is1=document.body.classList.contains('mode-1px')||localStorage.getItem('x3d_mode')==='1px';
    if(is1||(a0&&a0.paused)){setTimeout(function(){requestAnimationFrame(tick);},350);return;}
    hue=(hue+0.7)%360;
    var h=cfg.neonMode==='rainbow'?Math.round(hue):(cfg.neonHue||195);
    var bg='radial-gradient(circle, rgba(255,255,255,0.95) 0%, hsla('+h+',100%,60%,0.85) 3%, hsla('+h+',100%,50%,0.35) 32%, transparent 72%)';
    document.querySelectorAll('.x-glow').forEach(function(g){g.style.background=bg;});
    var hb=document.getElementById('btnFav')||document.querySelector('[data-act="fav"]');
    if(hb){
      // Пульс сердечка ставит только index.html (с учётом X3D_HEART_CFG);
      // здесь раньше умножался объект вместо числа — transform был scale(NaN).
      if(cfg.heartMode==='custom')hb.style.color='hsl('+(cfg.heartHue||340)+',100%,60%)';
      else if(cfg.heartMode==='rainbow')hb.style.color='hsl('+Math.round(hue)+',100%,60%)';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  var lookBox=document.querySelector('#lookContent .sub-acc-body')||document.getElementById('lookContent');
  if(lookBox){
    var uiRows=[['txtScale','Размер текста (1px)',70,150],['btnScale','Размер кнопок (1px)',70,160],['neonRad','Радиус точечного неона',1,60],['neonDens','Плотность неона',0,100]];
    uiRows.forEach(function(r){
      var val=r[0]==='neonRad'?cfg[r[0]]:Math.round((cfg[r[0]]!=null?cfg[r[0]]:1)*100);
      var d=document.createElement('div'); d.style.cssText='display:flex;flex-direction:column;gap:3px;font-size:12px;margin-top:4px;';
      d.innerHTML='<div style="display:flex;justify-content:space-between;"><span>'+r[1]+'</span><b>'+val+(r[0]==='neonRad'?'px':'%')+'</b></div><input type="range" min="'+r[2]+'" max="'+r[3]+'" value="'+val+'" style="width:100%;height:3px;">';
      d.querySelector('input').oninput=function(){var n=Number(this.value);cfg[r[0]]=r[0]==='neonRad'?n:n/100;d.querySelector('b').textContent=n+(r[0]==='neonRad'?'px':'%');save();applyVisual();};
      lookBox.appendChild(d);
    });
    var cDiv=document.createElement('div'); cDiv.style.cssText='display:flex;flex-direction:column;gap:5px;font-size:12px;margin-top:6px;';
    cDiv.innerHTML='<div style="display:flex;justify-content:space-between;"><span>Неон кнопок:</span><button class="j-btn" id="bNMode">'+(cfg.neonMode==='rainbow'?'🌈 Радуга RGB':'🎨 Свой цвет')+'</button></div><input type="range" id="sNHue" min="0" max="360" value="'+cfg.neonHue+'" style="width:100%;height:3px;"><div style="display:flex;justify-content:space-between;"><span>Цвет сердечка:</span><button class="j-btn" id="bHMode">'+(cfg.heartMode==='rainbow'?'🌈 RGB':(cfg.heartMode==='custom'?'🎨 Свой':'✨ Тема'))+'</button></div><input type="range" id="sHHue" min="0" max="360" value="'+cfg.heartHue+'" style="width:100%;height:3px;">';
    lookBox.appendChild(cDiv);
    document.getElementById('bNMode').onclick=function(){cfg.neonMode=cfg.neonMode==='rainbow'?'custom':'rainbow';this.textContent=cfg.neonMode==='rainbow'?'🌈 Радуга RGB':'🎨 Свой цвет';save();};
    document.getElementById('sNHue').oninput=function(){cfg.neonHue=Number(this.value);cfg.neonMode='custom';document.getElementById('bNMode').textContent='🎨 Свой цвет';save();};
    document.getElementById('bHMode').onclick=function(){cfg.heartMode=cfg.heartMode==='accent'?'custom':(cfg.heartMode==='custom'?'rainbow':'accent');this.textContent=cfg.heartMode==='rainbow'?'🌈 RGB':(cfg.heartMode==='custom'?'🎨 Свой':'✨ Тема');save();};
    document.getElementById('sHHue').oninput=function(){cfg.heartHue=Number(this.value);cfg.heartMode='custom';document.getElementById('bHMode').textContent='🎨 Свой';save();};
  }
  window.addEventListener('resize',applyVisual); applyVisual();

  // Офлайн-кэш: регистрируем service worker (только https или localhost)
  try {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(function(){});
    }
  } catch (e) {}
})();
