(function(){
  'use strict';
  var K='x3d_shake_v1';
  function safeParse(s){ try { var v = JSON.parse(s); return (v && typeof v === 'object') ? v : {}; } catch(e){ return {}; } }
  var cfg=Object.assign({on:true,sens:0.55},safeParse(localStorage.getItem(K)));
  function sv(){ try { localStorage.setItem(K,JSON.stringify(cfg)); } catch(e){} }
  var ov=document.createElement('div');
  ov.style.cssText='display:none;position:fixed;inset:0;z-index:9999;background:#000;align-items:flex-end;justify-content:center;padding-bottom:38px;';
  ov.innerHTML='<button id="btnRelaxExit" style="background:transparent;border:none;color:rgba(255,255,255,0.28);font-size:14px;letter-spacing:3px;padding:14px 28px;text-transform:uppercase;">Выход</button>';
  document.body.appendChild(ov);
  var was1px=false; // был ли режим 1px включён до релакса
  function setRelax(on){
    if(on){
      was1px=document.body.classList.contains('mode-1px');
      document.body.classList.add('is-relax');
      document.body.classList.add('mode-1px');
      ov.style.display='flex';
      document.querySelectorAll('.drawer.open').forEach(function(d){d.classList.remove('open');});
    } else {
      document.body.classList.remove('is-relax');
      document.body.classList.remove('mode-1px');
      if(was1px)document.body.classList.add('mode-1px'); // вернуть то, что было до релакса
      ov.style.display='none';
      if(typeof window.X3D_WAKE==='function'){ try{ window.X3D_WAKE(); }catch(e){} }
    }
  }
  document.getElementById('btnRelaxExit').onclick=function(){setRelax(false);};
  var rBtn=Array.from(document.querySelectorAll('.x-btn')).find(function(b){return /Релакс/i.test(b.textContent);});
  if(rBtn)rBtn.onclick=function(){setRelax(true);};
  var lastPeak=0, lastTrigger=0;
  window.addEventListener('devicemotion',function(e){
    if(!cfg.on)return;
    var a=e.acceleration||e.accelerationIncludingGravity;if(!a)return;
    var mag=Math.sqrt((a.x||0)*(a.x||0)+(a.y||0)*(a.y||0)+(a.z||0)*(a.z||0));
    if(!e.acceleration)mag=Math.abs(mag-9.81);
    var thr=24-(cfg.sens*15), now=performance.now();
    if(mag>thr){
      if(now-lastPeak>70&&now-lastPeak<380&&now-lastTrigger>1500){
        lastTrigger=now;lastPeak=0;
        var nxt=document.getElementById('btnNext')||document.querySelector('[data-act="next"]');
        if(nxt)nxt.click();
      }else if(now-lastPeak>=380){lastPeak=now;}
    }
  });
  var look=document.querySelector('#lookContent .sub-acc-body')||document.getElementById('lookContent');
  if(look){
    var v=Math.round(cfg.sens*100), d=document.createElement('div');
    d.style.cssText='display:flex;flex-direction:column;gap:4px;font-size:12px;margin-top:8px;';
    d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;"><span>Встряхивание (защита):</span><button class="j-btn" id="bShkOn">'+(cfg.on?'Вкл':'Выкл')+'</button></div><div style="display:flex;justify-content:space-between;"><span>Чувствительность:</span><b id="vShk">'+v+'%</b></div><input type="range" id="sShk" min="10" max="100" value="'+v+'" style="width:100%;height:3px;">';
    look.appendChild(d);
    document.getElementById('bShkOn').onclick=function(){cfg.on=!cfg.on;this.textContent=cfg.on?'Вкл':'Выкл';sv();};
    document.getElementById('sShk').oninput=function(){cfg.sens=Number(this.value)/100;document.getElementById('vShk').textContent=this.value+'%';sv();};
  }
})();
