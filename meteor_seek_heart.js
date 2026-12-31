(function(){
  'use strict';
  var K='x3d_msh_v1', st=Object.assign({heartBass:1.5},JSON.parse(localStorage.getItem(K)||'{}'));
  function sv(){localStorage.setItem(K,JSON.stringify(st));}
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
      ctx.clearRect(0,0,W,H);var hx=14+p*(W-28),hy=H/2,bass=window.X3D_SAMPLE_AUDIO?window.X3D_SAMPLE_AUDIO():0;
      var col=getComputedStyle(document.documentElement).getPropertyValue('--act-col').trim()||'#00f2fe';
      ctx.strokeStyle=col;ctx.globalAlpha=0.22;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(14,hy);ctx.lineTo(hx,hy);ctx.stroke();ctx.globalAlpha=1;
      if(p>0.002&&Math.random()<0.65+bass*0.5){if(sp.length>55)sp.shift();sp.push({x:hx-Math.random()*18,y:hy+(Math.random()-0.5)*3,vx:-0.6-Math.random()*1.2,vy:(Math.random()-0.5)*0.7,l:1,r:1+Math.random()*1.6});}
      for(var i=sp.length-1;i>=0;i--){var q=sp[i];q.x+=q.vx;q.y+=q.vy;q.l-=0.035;if(q.l<=0||q.x<12){sp.splice(i,1);continue;}ctx.fillStyle=col;ctx.globalAlpha=q.l*0.85;ctx.beginPath();ctx.arc(q.x,q.y,q.r,0,6.28);ctx.fill();}
      ctx.globalAlpha=1;var mr=5+bass*6.5,g=ctx.createRadialGradient(hx,hy,0.5,hx,hy,mr*2.4);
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
      var bass=window.X3D_SAMPLE_AUDIO?window.X3D_SAMPLE_AUDIO():0,sc=1+Math.min(1.8,bass*(st.heartBass!=null?st.heartBass:1.5));
      var col=hb.style.color||getComputedStyle(document.documentElement).getPropertyValue('--act-col').trim()||'#ff2a85';
      var glow=Math.round(5+bass*16);
      hb.style.transform='scale('+sc.toFixed(2)+')';
      hb.style.filter='drop-shadow(0 0 2px #fff) drop-shadow(0 0 '+glow+'px '+col+') drop-shadow(0 0 '+(glow*2)+'px '+col+')';
      requestAnimationFrame(hTick);
    }
    requestAnimationFrame(hTick);
  }
  var look=document.querySelector('#lookContent .sub-acc-body')||document.getElementById('lookContent');
  if(look){
    var v=Math.round((st.heartBass!=null?st.heartBass:1.5)*100),d=document.createElement('div');
    d.style.cssText='display:flex;flex-direction:column;gap:3px;font-size:12px;margin-top:6px;';
    d.innerHTML='<div style="display:flex;justify-content:space-between;"><span>Бас сердечка (сила):</span><b>'+v+'%</b></div><input type="range" min="0" max="300" value="'+v+'" style="width:100%;height:3px;">';
    d.querySelector('input').oninput=function(){st.heartBass=Number(this.value)/100;d.querySelector('b').textContent=this.value+'%';sv();};
    look.appendChild(d);
  }
  var cBox=document.querySelectorAll('#lookContent .sub-acc-body')[1];
  if(cBox&&window.Logo3DEngine&&window.Logo3DEngine.params){
    var rb=document.createElement('button');rb.className='j-btn';rb.style.cssText='width:100%;margin-top:6px;';
    var p=window.Logo3DEngine.params;rb.textContent=p.ringSparkRibbon?'Лента колец: ✨ Искры':'Лента колец: 〰️ Сплошная';
    rb.onclick=function(){p.ringSparkRibbon=!p.ringSparkRibbon;this.textContent=p.ringSparkRibbon?'Лента колец: ✨ Искры':'Лента колец: 〰️ Сплошная';};
    cBox.appendChild(rb);
  }
})();
