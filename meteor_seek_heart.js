// =====================================================================
// meteor_seek_heart.js v16 — сердечко: неон ×2, ползунок радиуса, один хозяин анимации
// v16: 1) неон сердечка (свечение) по умолчанию ×2 и завязан на ползунок
//      «Неон сердечка (радиус)»;
//      2) честный бас: X3D_SAMPLE_AUDIO() возвращает объект {bass,highs,...},
//      раньше файл умножал объект на число — получался NaN, и свечение не
//      работало вовсе;
//      3) масштаб пульса теперь ставит только index.html (единственный
//      владелец transform) — раньше три цикла дрались за одну кнопку;
//      4) свечениеseek-сердечка на полосе прогресса тоже умножается.
// =====================================================================
(function(){
  'use strict';
  var K='x3d_msh_v1';
  function safeParse(s){ try { var v=JSON.parse(s); return (v&&typeof v==='object')?v:{}; } catch(e){ return {}; } }
  var st=Object.assign({heartBass:1.5, heartGlow:2}, safeParse(localStorage.getItem(K)));
  function sv(){ try { localStorage.setItem(K, JSON.stringify(st)); } catch(e){} }
  function expose(){
    window.X3D_HEART_CFG = {
      bassForce: (st.heartBass!=null?st.heartBass:1.5),
      glow: (st.heartGlow!=null?st.heartGlow:2)
    };
  }
  expose();
  // Честный бас: делим объект X3D_LIVE_AUDIO на число
  function getBass(){
    var a = window.X3D_SAMPLE_AUDIO ? window.X3D_SAMPLE_AUDIO() : null;
    return (a && typeof a === 'object') ? (a.bass || 0) : 0;
  }
  function getGlow(){ return st.heartGlow!=null ? st.heartGlow : 2; }

  var sb=document.getElementById('seekBar');
  if(sb&&sb.parentElement){
    sb.style.opacity='0';sb.style.height='22px';sb.style.position='relative';sb.style.zIndex='3';
    var wrap=sb.parentElement;wrap.style.position='relative';
    var cv=document.createElement('canvas');cv.style.cssText='position:absolute;left:0;top:50%;transform:translateY(-50%);width:100%;height:26px;pointer-events:none;z-index:2;';
    wrap.insertBefore(cv,sb);var ctx=cv.getContext('2d'),sp=[];
    function drawSeek(){
      if(window.X3D_BG_SLEEP){setTimeout(function(){requestAnimationFrame(drawSeek);},600);return;} var a0=document.querySelector('audio'),is1=document.body.classList.contains('mode-1px')||document.body.classList.contains('is-relax');
      if(is1||(a0&&a0.paused)){setTimeout(function(){requestAnimationFrame(drawSeek);},350);return;}
      var W=cv.width=cv.offsetWidth*2,H=cv.height=52,mx=Number(sb.max)||100,p=mx>0?(Number(sb.value)||0)/mx:0;
      ctx.clearRect(0,0,W,H);var hx=14+p*(W-28),hy=H/2,bass=getBass();
      var col=getComputedStyle(document.documentElement).getPropertyValue('--act-col').trim()||'#00f2fe';
      ctx.strokeStyle=col;ctx.globalAlpha=0.22;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(14,hy);ctx.lineTo(hx,hy);ctx.stroke();ctx.globalAlpha=1;
      if(p>0.002&&Math.random()<0.65+bass*0.5){if(sp.length>55)sp.shift();sp.push({x:hx-Math.random()*18,y:hy+(Math.random()-0.5)*3,vx:-0.6-Math.random()*1.2,vy:(Math.random()-0.5)*0.7,l:1,r:1+Math.random()*1.6});}
      for(var i=sp.length-1;i>=0;i--){var q=sp[i];q.x+=q.vx;q.y+=q.vy;q.l-=0.035;if(q.l<=0||q.x<12){sp.splice(i,1);continue;}ctx.fillStyle=col;ctx.globalAlpha=q.l*0.85;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,6.28);ctx.fill();}
      ctx.globalAlpha=1;var mr=(5+bass*6.5)*getGlow(),g=ctx.createRadialGradient(hx,hy,0.5,hx,hy,mr*2.4);
      g.addColorStop(0,'#fff');g.addColorStop(0.35,col);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.beginPath();ctx.arc(hx,hy,mr*2.4,0,6.28);ctx.fill();
      requestAnimationFrame(drawSeek);
    }
    requestAnimationFrame(drawSeek);
  }
  var hb=document.getElementById('btnFav')||document.querySelector('[data-act="fav"]');
  if(hb){
    function hTick(){
      var a0=document.querySelector('audio'),is1=document.body.classList.contains('mode-1px')||document.body.classList.contains('is-relax');
      if(is1||(a0&&a0.paused)){setTimeout(function(){requestAnimationFrame(hTick);},350);return;}
      var bass=getBass(),glow=Math.round((5+bass*16)*getGlow());
      var col=hb.style.color||getComputedStyle(document.documentElement).getPropertyValue('--act-col').trim()||'#ff2a85';
      // Только неон. Пульсом (transform) управляет index.html — один хозяин.
      hb.style.filter='drop-shadow(0 0 2px #fff) drop-shadow(0 0 '+glow+'px '+col+') drop-shadow(0 0 '+(glow*2)+'px '+col+')';
      requestAnimationFrame(hTick);
    }
    requestAnimationFrame(hTick);
  }
  var look=document.querySelector('#lookContent .sub-acc-body')||document.getElementById('lookContent');
  if(look){
    var vB=Math.round((st.heartBass!=null?st.heartBass:1.5)*100),
        vG=Math.round(getGlow()*100),
        d=document.createElement('div');
    d.style.cssText='display:flex;flex-direction:column;gap:3px;font-size:12px;margin-top:6px;';
    d.innerHTML='<div style="display:flex;justify-content:space-between;"><span>Бас сердечка (сила):</span><b id="hB">'+vB+'%</b></div>'+
      '<input type="range" id="sHeartBass" min="0" max="300" value="'+vB+'" style="width:100%;height:3px;">'+
      '<div style="display:flex;justify-content:space-between;"><span>Неон сердечка (радиус):</span><b id="hG">'+vG+'%</b></div>'+
      '<input type="range" id="sHeartGlow" min="0" max="400" value="'+vG+'" style="width:100%;height:3px;">'+
      '<div style="font-size:10.5px;color:#8bb8cc;">100% — прежнее свечение, 200% — ×2 по размеру (×4 по площади).</div>';
    look.appendChild(d);
    document.getElementById('sHeartBass').oninput=function(){st.heartBass=Number(this.value)/100;document.getElementById('hB').textContent=this.value+'%';sv();expose();};
    document.getElementById('sHeartGlow').oninput=function(){st.heartGlow=Number(this.value)/100;document.getElementById('hG').textContent=this.value+'%';sv();expose();};
  }
  var cBox=document.querySelectorAll('#lookContent .sub-acc-body')[1];
  if(cBox&&window.Logo3DEngine&&window.Logo3DEngine.params){
    var rb=document.createElement('button');rb.className='j-btn';rb.style.cssText='width:100%;margin-top:6px;';
    var p=window.Logo3DEngine.params;rb.textContent=p.ringSparkRibbon?'Лента колец: ✨ Искры':'Лента колец: 〰️ Сплошная';
    rb.onclick=function(){p.ringSparkRibbon=!p.ringSparkRibbon;this.textContent=p.ringSparkRibbon?'Лента колец: ✨ Искры':'Лента колец: 〰️ Сплошная';};
    cBox.appendChild(rb);
  }
})();
