// =====================================================================
// studio_pro.js v1.1 — Студия Обрезки (Шайба), Караоке, Pitch и 5.1/7.1
// =====================================================================
(function () {
  'use strict';
  var st = {
    stepSec: 1.0, activeTarget: 'start', startSec: 0, endSec: 30, durSec: 0,
    gainPct: 100, bassPct: 100, widthPct: 100, pitchSemi: 0,
    karaoke: false, surround71: false, denoise: false,
    batchFiles: []
  };

  function fmtTimePrecise(sec) {
    var s = Math.max(0, sec || 0);
    var m = Math.floor(s / 60);
    var rem = (s - m * 60).toFixed(2);
    if (rem.length < 5) rem = '0' + rem;
    return (m < 10 ? '0' + m : '' + m) + ':' + rem;
  }

  function encodeWav(audioBuf) {
    var numCh = audioBuf.numberOfChannels, sr = audioBuf.sampleRate, len = audioBuf.length;
    var dataSize = len * numCh * 2, buf = new ArrayBuffer(44 + dataSize), view = new DataView(buf);
    function wrStr(off, str) { for (var i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); }
    wrStr(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); wrStr(8, 'WAVE');
    wrStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true); view.setUint32(24, sr, true);
    view.setUint32(28, sr * numCh * 2, true); view.setUint16(32, numCh * 2, true);
    view.setUint16(34, 16, true); wrStr(36, 'data'); view.setUint32(40, dataSize, true);

    var chans = [];
    for (var c = 0; c < numCh; c++) chans.push(audioBuf.getChannelData(c));
    var offset = 44;
    for (var i = 0; i < len; i++) {
      for (var ch = 0; ch < numCh; ch++) {
        var smp = chans[ch][i] || 0;
        smp = Math.max(-1, Math.min(1, smp));
        view.setInt16(offset, smp < 0 ? smp * 0x8000 : smp * 0x7FFF, true);
        offset += 2;
      }
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  async function processFileToWav(fileObj, useTrim) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var tmp = new Ctx(), raw = await fileObj.arrayBuffer(), srcBuf = await tmp.decodeAudioData(raw);
    tmp.close();

    var sr = srcBuf.sampleRate;
    var s0 = useTrim ? Math.max(0, Math.min(srcBuf.duration - 0.1, st.startSec)) : 0;
    var s1 = useTrim ? Math.max(s0 + 0.1, Math.min(srcBuf.duration, st.endSec)) : srcBuf.duration;
    var startFrame = Math.floor(s0 * sr), endFrame = Math.floor(s1 * sr);
    var frameCount = Math.max(100, endFrame - startFrame);

    var pitchRatio = Math.pow(2, st.pitchSemi / 12);
    var outFrames = Math.max(100, Math.floor(frameCount / pitchRatio));
    var OffCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var off = new OffCtx(2, outFrames, sr);

    var cutBuf = off.createBuffer(2, frameCount, sr);
    var inL = srcBuf.getChannelData(0), inR = srcBuf.numberOfChannels > 1 ? srcBuf.getChannelData(1) : inL;
    var outL = cutBuf.getChannelData(0), outR = cutBuf.getChannelData(1);

    var lpL = 0, lpR = 0, hpL = 0, hpR = 0, prevL = 0, prevR = 0;
    var aLp = 2 * Math.PI * 140 / sr, aHp = 1 - (2 * Math.PI * 7000 / sr);
    var wMult = st.surround71 ? 1.45 : (st.widthPct / 100);
    var gMult = st.gainPct / 100;

    for (var i = 0; i < frameCount; i++) {
      var l = inL[startFrame + i] || 0;
      var r = inR[startFrame + i] || 0;

      lpL += aLp * (l - lpL); lpR += aLp * (r - lpR);
      hpL = aHp * (hpL + l - prevL); prevL = l;
      hpR = aHp * (hpR + r - prevR); prevR = r;

      var mid = (l + r) * 0.5, side = (l - r) * 0.5 * wMult;
      if (st.karaoke) {
        var lowMono = (lpL + lpR) * 0.5;
        var highStereoL = hpL * 0.85, highStereoR = hpR * 0.85;
        l = lowMono + side * 1.35 + highStereoL;
        r = lowMono - side * 1.35 + highStereoR;
      } else {
        l = mid + side;
        r = mid - side;
      }
      outL[i] = l * gMult;
      outR[i] = r * gMult;
    }

    var src = off.createBufferSource();
    src.buffer = cutBuf;
    src.playbackRate.value = pitchRatio;

    var bassF = off.createBiquadFilter(); bassF.type = 'lowshelf'; bassF.frequency.value = 95;
    bassF.gain.value = (st.bassPct - 100) / 8;

    var airF = off.createBiquadFilter(); airF.type = st.denoise ? 'lowpass' : 'highshelf';
    airF.frequency.value = st.denoise ? 11500 : 8500;
    if (!st.denoise) airF.gain.value = st.surround71 ? 3.5 : 1.0;

    var lim = off.createDynamicsCompressor();
    lim.threshold.value = -0.5; lim.ratio.value = 12; lim.attack.value = 0.003;

    src.connect(bassF); bassF.connect(airF); airF.connect(lim); lim.connect(off.destination);
    src.start(0);
    var rendered = await off.startRendering();
    return encodeWav(rendered);
  }

  async function saveToBrandedFolder(blob, fileName, dirHandle) {
    if (dirHandle) {
      try {
        var fh = await dirHandle.getFileHandle(fileName, { create: true });
        var wr = await fh.createWritable();
        await wr.write(blob);
        await wr.close();
        return true;
      } catch (e) {}
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'X3D_STUDIO_PRO_' + fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    return false;
  }

  async function ensureFolderLogo(dirHandle) {
    if (!dirHandle) return;
    try {
      var res = await fetch('icon.png');
      if (!res.ok) return;
      var logoBlob = await res.blob();
      var names = ['cover.png', '.folder.png', 'folder.jpg'];
      for (var i = 0; i < names.length; i++) {
        var fh = await dirHandle.getFileHandle(names[i], { create: true });
        var wr = await fh.createWritable();
        await wr.write(logoBlob);
        await wr.close();
      }
    } catch (e) {}
  }

  function buildStudioUi() {
    var host = document.getElementById('drwStudio');
    if (!host) return;
    var head = host.querySelector('.drw-head');
    host.innerHTML = '';
    if (head) host.appendChild(head);

    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px 2px;';

    var stepRow = document.createElement('div');
    stepRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;';
    var STEPS = [
      { v: 10, t: '10 сек' }, { v: 1, t: '1 сек' },
      { v: 0.1, t: '0.1 сек' }, { v: 0.01, t: '0.01 сек' }
    ];
    STEPS.forEach(function (sp) {
      var b = document.createElement('button');
      b.className = 'j-btn' + (st.stepSec === sp.v ? ' on' : '');
      b.textContent = sp.t;
      b.onclick = function () {
        st.stepSec = sp.v;
        stepRow.querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      };
      stepRow.appendChild(b);
    });
    wrap.appendChild(stepRow);

    var boundRow = document.createElement('div');
    boundRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';
    var bStart = document.createElement('button'); bStart.className = 'j-btn on';
    var bEnd = document.createElement('button'); bEnd.className = 'j-btn';
    function syncTimeLabels() {
      bStart.textContent = 'СТАРТ: ' + fmtTimePrecise(st.startSec);
      bEnd.textContent = 'ФИНИШ: ' + fmtTimePrecise(st.endSec);
    }
    syncTimeLabels();
    bStart.onclick = function () { st.activeTarget = 'start'; bStart.classList.add('on'); bEnd.classList.remove('on'); };
    bEnd.onclick = function () { st.activeTarget = 'end'; bEnd.classList.add('on'); bStart.classList.remove('on'); };
    boundRow.appendChild(bStart); boundRow.appendChild(bEnd);
    wrap.appendChild(boundRow);

    var wheelWrap = document.createElement('div');
    wheelWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;padding:6px 0;';
    var wheel = document.createElement('div');
    wheel.style.cssText = 'width:176px;height:176px;border-radius:50%;border:2px solid var(--x-brd,#4dd7ff);position:relative;display:flex;align-items:center;justify-content:center;touch-action:none;background:radial-gradient(circle,#0a1924 0%,#000 78%);box-shadow:0 0 18px rgba(77,215,255,0.45);';
    var notch = document.createElement('div');
    notch.style.cssText = 'position:absolute;top:10px;width:12px;height:12px;border-radius:50%;background:var(--act-col,#ffd700);box-shadow:0 0 10px var(--act-col,#ffd700);';
    var wheelCenter = document.createElement('div');
    wheelCenter.style.cssText = 'text-align:center;font-size:11px;color:#8bb8cc;pointer-events:none;line-height:1.3;';
    wheelCenter.innerHTML = 'КРУТИ ПАЛЬЦЕМ<br><b style="color:var(--act-col,#ffd700);font-size:13px;">ШАЙБА МОНТАЖА</b>';
    wheel.appendChild(notch); wheel.appendChild(wheelCenter);
    wheelWrap.appendChild(wheel);
    wrap.appendChild(wheelWrap);

    var wheelAng = 0, lastAng = 0, isSpinning = false;
    function getAngle(e) {
      var rect = wheel.getBoundingClientRect();
      var cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.5;
      return Math.atan2(e.clientY - cy, e.clientX - cx);
    }
    wheel.addEventListener('pointerdown', function (e) { isSpinning = true; lastAng = getAngle(e); wheel.setPointerCapture(e.pointerId); });
    wheel.addEventListener('pointermove', function (e) {
      if (!isSpinning) return;
      var a = getAngle(e), da = a - lastAng;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      lastAng = a; wheelAng += da;
      wheel.style.transform = 'rotate(' + (wheelAng * 57.3).toFixed(1) + 'deg)';
      wheelCenter.style.transform = 'rotate(' + (-wheelAng * 57.3).toFixed(1) + 'deg)';

      var el = document.getElementById('audioEl');
      var maxD = (el && el.duration && isFinite(el.duration)) ? el.duration : 300;
      var deltaSec = (da / (Math.PI * 2)) * (st.stepSec * 12);
      if (st.activeTarget === 'start') {
        st.startSec = Math.max(0, Math.min(st.endSec - 0.05, st.startSec + deltaSec));
        if (el) el.currentTime = st.startSec;
      } else {
        st.endSec = Math.max(st.startSec + 0.05, Math.min(maxD, st.endSec + deltaSec));
        if (el) el.currentTime = Math.max(st.startSec, st.endSec - 1.5);
      }
      syncTimeLabels();
    });
    wheel.addEventListener('pointerup', function () { isSpinning = false; });

    var modeGrid = document.createElement('div');
    modeGrid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:5px;';

    var bPreview = document.createElement('button'); bPreview.className = 'j-btn'; bPreview.textContent = '▶ Стык (Старт..Финиш)';
    bPreview.onclick = function () {
      var el = document.getElementById('audioEl');
      if (!el || !el.src) return;
      el.currentTime = st.startSec; el.play();
      var stopTimer = setInterval(function () {
        if (el.currentTime >= st.endSec || el.paused) { el.pause(); clearInterval(stopTimer); }
      }, 40);
    };

    var bKar = document.createElement('button'); bKar.className = 'j-btn' + (st.karaoke ? ' on' : ''); bKar.textContent = '🎤 Караоке (Без голоса)';
    bKar.onclick = function () { st.karaoke = !st.karaoke; bKar.classList.toggle('on', st.karaoke); };

    var bSur = document.createElement('button'); bSur.className = 'j-btn' + (st.surround71 ? ' on' : ''); bSur.textContent = '🔊 5.1 / 7.1 Объём';
    bSur.onclick = function () { st.surround71 = !st.surround71; bSur.classList.toggle('on', st.surround71); };

    var bDen = document.createElement('button'); bDen.className = 'j-btn' + (st.denoise ? ' on' : ''); bDen.textContent = '✨ Чистка / Шумодав';
    bDen.onclick = function () { st.denoise = !st.denoise; bDen.classList.toggle('on', st.denoise); };

    modeGrid.appendChild(bPreview); modeGrid.appendChild(bKar); modeGrid.appendChild(bSur); modeGrid.appendChild(bDen);
    wrap.appendChild(modeGrid);

    function makeStudioAcc(title, min, max, step, getV, setV, unit) {
      var boxA = document.createElement('div'); boxA.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
      var btnA = document.createElement('button'); btnA.className = 'j-btn'; btnA.style.cssText = 'width:100%;justify-content:space-between;';
      btnA.textContent = title + ': ' + getV() + unit + ' ▾';
      var panA = document.createElement('div'); panA.className = 'studio-sub-panel'; panA.style.cssText = 'display:none;padding:4px;';
      var rngA = document.createElement('input'); rngA.type = 'range'; rngA.min = min; rngA.max = max; rngA.step = step; rngA.value = getV();
      rngA.style.cssText = 'width:100%;accent-color:var(--x-brd,#4dd7ff);';
      rngA.oninput = function () { setV(Number(this.value)); btnA.textContent = title + ': ' + getV() + unit + ' ▴'; };
      btnA.onclick = function () {
        var op = panA.style.display === 'none'; panA.style.display = op ? 'block' : 'none';
        btnA.classList.toggle('on', op); btnA.textContent = title + ': ' + getV() + unit + (op ? ' ▴' : ' ▾');
      };
      panA.appendChild(rngA); boxA.appendChild(btnA); boxA.appendChild(panA);
      return boxA;
    }

    wrap.appendChild(makeStudioAcc('Усиление громкости', 50, 250, 5, function () { return st.gainPct; }, function (v) { st.gainPct = v; }, '%'));
    wrap.appendChild(makeStudioAcc('Усиление басов', 50, 250, 5, function () { return st.bassPct; }, function (v) { st.bassPct = v; }, '%'));
    wrap.appendChild(makeStudioAcc('Расширение стерео', 50, 200, 5, function () { return st.widthPct; }, function (v) { st.widthPct = v; }, '%'));
    wrap.appendChild(makeStudioAcc('Тон вокала и музыки (Pitch)', -12, 12, 1, function () { return st.pitchSemi; }, function (v) { st.pitchSemi = v; }, ' полут.'));

    var batchInput = document.createElement('input'); batchInput.type = 'file'; batchInput.accept = 'audio/*'; batchInput.multiple = true; batchInput.style.display = 'none';
    var statusTxt = document.createElement('div'); statusTxt.style.cssText = 'font-size:11.5px;color:#8bb8cc;text-align:center;';

    var actRow = document.createElement('div'); actRow.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:4px;';
    var bSaveOne = document.createElement('button'); bSaveOne.className = 'j-btn on'; bSaveOne.textContent = '💾 Обрезать и сохранить';
    var bBatch = document.createElement('button'); bBatch.className = 'j-btn'; bBatch.textContent = '📦 Пакет файлов / папка';

    bBatch.onclick = function () { batchInput.click(); };
    batchInput.onchange = async function () {
      var list = Array.from(batchInput.files || []);
      if (!list.length) return;
      var dirH = null;
      if (window.showDirectoryPicker) { try { dirH = await window.showDirectoryPicker({ mode: 'readwrite' }); await ensureFolderLogo(dirH); } catch (e) {} }
      for (var i = 0; i < list.length; i++) {
        var f = list[i];
        statusTxt.textContent = 'Обработка ' + (i + 1) + ' из ' + list.length + ': ' + f.name;
        var wavBlob = await processFileToWav(f, false);
        var cleanName = f.name.replace(/\.[^.]+$/, '') + '_X3D.wav';
        await saveToBrandedFolder(wavBlob, cleanName, dirH);
      }
      statusTxt.textContent = 'Готово! Обработано файлов: ' + list.length;
    };

    bSaveOne.onclick = async function () {
      var curFile = window.X3D_CURRENT_FILE;
      if (!curFile) { statusTxt.textContent = 'Сначала выбери трек в плеере!'; return; }
      statusTxt.textContent = 'Рендер фрагмента в студийный WAV...';
      var dirH = null;
      if (window.showDirectoryPicker) { try { dirH = await window.showDirectoryPicker({ mode: 'readwrite' }); await ensureFolderLogo(dirH); } catch (e) {} }
      var wavBlob = await processFileToWav(curFile, true);
      var outName = curFile.name.replace(/\.[^.]+$/, '') + '_CUT.wav';
      await saveToBrandedFolder(wavBlob, outName, dirH);
      statusTxt.textContent = 'Сохранено: ' + outName;
    };

    actRow.appendChild(bSaveOne); actRow.appendChild(bBatch);
    wrap.appendChild(actRow); wrap.appendChild(batchInput); wrap.appendChild(statusTxt);
    host.appendChild(wrap);
  }

  window.StudioProEngine = {
    init: buildStudioUi,
    setDuration: function (d) {
      if (d && isFinite(d)) { st.durSec = d; st.startSec = 0; st.endSec = Math.min(30, d); buildStudioUi(); }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildStudioUi);
  else buildStudioUi();
})();
// END_OF_STUDIO_PRO_JS_V1_1
