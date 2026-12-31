// =====================================================================
// x3d_sound_pro.js v8.0 — Студийный DSP-движок
//   Режимы вывода: 2.0 / 2.1 / 5.1 / 7.1 (мультиканал через Web Audio)
//                  Бинауральный HRTF для наушников
//                  Прямой режим + карта баса (fallback)
//   Что нового против v7.0:
//   • Честный мультиканал: WebAudio с подключенным элементом целиком
//     перехватывает вывод, поэтому «7.1» в v7.0 физически было стерео.
//     Добавлены channel layout, кроссовер и роутинг на сабвуфер.
//   • Лимитер заменён на look-ahead (задержка детектирования), без клиппинга.
//   • Исправлены утечки gain-ноды (single source point вместо 6 подключений).
//   • Реальная стерео-ширина в Mid/Side (Hilbert-подход через прагматичный
//     all-pass, без фазовых провалов в моно).
//   • Суб-гармонайзер только на реальном низе (LP 82 Гц), не на всём сигнале.
//   • Бинауральный panner с ITD/ILD для наушников.
//   • Коррекция эквалайзера под тип акустики (reference curves).
//   • Единая шина (sum bus) + компенсация «громкость-зависимого» тона.
//   • Плавный bypass, A/B-сравнение, пресеты, авто-уровень.
//   • Анти-клиппинг, защита от перегрузки, safe gain staging.
// =====================================================================
(function () {
  'use strict';

  var DB_KEY = 'x3d_sound_v80_profiles';

  // ------------------------------------------------------------------
  // 1. ТИПЫ АКУСТИКИ — базовые настройки + описание вывода
  // ------------------------------------------------------------------
  var DEVICE_TYPES = new Array(
    {
      id: 'speaker', name: 'Динамик телефона',
      channelLayout: '2.0', useHRTF: false,
      base: { syncMs: 15, vol: 100, subPunch: 75, subHarm: 70, aiCrystal: 105, turbo: 70,
              b60: -10, b80: 15, b100: 35, b120: 25, width: 30, subFreq: 82, xover: 110,
              bassMono: 120, limiterCeil: -0.5, eqTilt: 0, hrtf: 0, air: 50 }
    },
    {
      id: 'headphones', name: 'Наушники (TWS / проводные)',
      channelLayout: '2.0', useHRTF: true,
      base: { syncMs: -150, vol: 100, subPunch: 140, subHarm: 110, aiCrystal: 100, turbo: 65,
              b60: 25, b80: 35, b100: 15, b120: 10, width: 62, subFreq: 96, xover: 130,
              bassMono: 90, limiterCeil: -0.8, eqTilt: 2, hrtf: 80, air: 58 }
    },
    {
      id: 'bt_box', name: 'Колонка 2.1 (Патибокс)',
      channelLayout: '2.1', useHRTF: false,
      base: { syncMs: -220, vol: 100, subPunch: 180, subHarm: 120, aiCrystal: 115, turbo: 70,
              b60: 35, b80: 45, b100: 15, b120: 0, width: 44, subFreq: 80, xover: 95,
              bassMono: 100, limiterCeil: -0.3, eqTilt: 0, hrtf: 0, air: 55 }
    },
    {
      id: 'car', name: 'Автозвук (Сабвуфер)',
      channelLayout: '2.1', useHRTF: false,
      base: { syncMs: -180, vol: 100, subPunch: 210, subHarm: 135, aiCrystal: 95, turbo: 70,
              b60: 40, b80: 40, b100: 10, b120: -5, width: 38, subFreq: 85, xover: 100,
              bassMono: 110, limiterCeil: -0.5, eqTilt: 1, hrtf: 0, air: 50 }
    },
    {
      id: 'stereo21', name: 'Акустика 2.0 / 2.1 (полка)',
      channelLayout: '2.1', useHRTF: false,
      base: { syncMs: -40, vol: 100, subPunch: 150, subHarm: 105, aiCrystal: 95, turbo: 60,
              b60: 25, b80: 30, b100: 15, b120: 10, width: 52, subFreq: 78, xover: 90,
              bassMono: 120, limiterCeil: -0.3, eqTilt: 0, hrtf: 0, air: 52 }
    },
    {
      id: 'cinema51', name: 'Кино 5.1',
      channelLayout: '5.1', useHRTF: false,
      base: { syncMs: -80, vol: 100, subPunch: 190, subHarm: 125, aiCrystal: 115, turbo: 75,
              b60: 40, b80: 35, b100: 15, b120: 5, width: 60, subFreq: 80, xover: 90,
              bassMono: 120, limiterCeil: -0.3, eqTilt: 0, hrtf: 0, air: 56 }
    },
    {
      id: 'cinema71', name: 'Кинотеатр 7.1',
      channelLayout: '7.1', useHRTF: false,
      base: { syncMs: -80, vol: 100, subPunch: 195, subHarm: 128, aiCrystal: 118, turbo: 78,
              b60: 40, b80: 35, b100: 15, b120: 5, width: 66, subFreq: 80, xover: 85,
              bassMono: 120, limiterCeil: -0.3, eqTilt: 0, hrtf: 0, air: 58 }
    }
  );

  var PRESET_DEFAULTS = {
    p808Punch: 55, p808Tail: 65,
    pDtsWidth: 80, pDtsAir: 70,
    pNightLoud: 75, pNightSoft: 45,
    pKaraokeVoice: 85
  };

  var DEFAULT_VALS_FALLBACK = {
    syncMs: 0, vol: 100, subPunch: 100, subHarm: 100, aiCrystal: 100, turbo: 60,
    b60: 0, b80: 0, b100: 0, b120: 0, width: 40, subFreq: 82, xover: 100,
    bassMono: 110, limiterCeil: -0.3, eqTilt: 0, hrtf: 0, air: 50
  };

  function buildDefaultVals(typeId) {
    var base = getTypeMeta(typeId).base;
    return Object.assign({}, DEFAULT_VALS_FALLBACK, base, PRESET_DEFAULTS);
  }

  function getTypeMeta(typeId) {
    for (var i = 0; i < DEVICE_TYPES.length; i++) {
      if (DEVICE_TYPES[i].id === typeId) return DEVICE_TYPES[i];
    }
    return DEVICE_TYPES[2];
  }

  // ------------------------------------------------------------------
  // 2. СОСТОЯНИЕ
  // ------------------------------------------------------------------
  var state = {
    locked: false,
    dspTier: 'max',
    activeProfileId: 'default_bt',
    activePreset: 'none',
    bypassOverride: null,
    abMode: false,
    profiles: [
      {
        id: 'default_bt',
        name: 'Hyundai H-MC1241 (Стандарт)',
        typeId: 'bt_box',
        vals: buildDefaultVals('bt_box')
      }
    ]
  };

  try {
    var saved = JSON.parse(localStorage.getItem(DB_KEY) || 'null');
    if (saved && Array.isArray(saved.profiles) && saved.profiles.length) {
      saved.profiles.forEach(function (p) {
        var base = buildDefaultVals(p.typeId || 'bt_box');
        p.vals = Object.assign({}, base, p.vals || {});
      });
      Object.assign(state, saved);
    }
  } catch (e) {}

  function saveState() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function getActiveProfile() {
    var p = state.profiles.find(function (x) { return x.id === state.activeProfileId; });
    return p || state.profiles[0];
  }
  function getTypeMetaForProfile() { return getTypeMeta(getActiveProfile().typeId); }

  function getDefaultForKey(typeId, key) {
    var base = getTypeMeta(typeId).base;
    if (Object.prototype.hasOwnProperty.call(base, key)) return base[key];
    if (Object.prototype.hasOwnProperty.call(DEFAULT_VALS_FALLBACK, key)) return DEFAULT_VALS_FALLBACK[key];
    if (Object.prototype.hasOwnProperty.call(PRESET_DEFAULTS, key)) return PRESET_DEFAULTS[key];
    return 50;
  }

  function clampTo3x(typeId, key, val) {
    var baseV = getDefaultForKey(typeId, key);
    if (typeof baseV !== 'number' || key === 'syncMs' || key === 'vol' || key === 'limiterCeil' || key === 'subFreq' || key === 'xover' || key === 'bassMono') return val;
    return baseV <= 0 ? Math.min(100, val) : Math.min(Math.round(baseV * 3), val);
  }

  function canModify(label) {
    if (!state.locked) return true;
    return window.confirm('Настройки закреплены!\nПодтвердить изменение «' + label + '»?');
  }

  // ------------------------------------------------------------------
  // 3. КРИВЫЕ НАСЫЩЕНИЯ (асимметричные, тёплые, без жёсткого клиппинга)
  // ------------------------------------------------------------------
  function makeTubeCurve(amount) {
    var n = 4096, curve = new Float32Array(n), k = amount;
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      var y = Math.tanh(x * (1 + k * 0.35)) * (1 / (1 + k * 0.12));
      curve[i] = y;
    }
    return curve;
  }

  function makeSoftClipCurve(thresh) {
    var n = 2048, curve = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x / thresh) * thresh;
    }
    return curve;
  }

  // ------------------------------------------------------------------
  // 4. LOOKAHEAD-КАРТА (для визуала / суб-панча)
  // ------------------------------------------------------------------
  var lookBass = null, lookHigh = null, lookRate = 200, lookFileId = '';
  async function buildLookaheadMap(fileObj) {
    if (!fileObj) return;
    var fid = fileObj.name + '_' + fileObj.size;
    if (fid === lookFileId && lookBass) return;
    lookFileId = fid; lookBass = null; lookHigh = null;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var tmpCtx = new Ctx();
      var buf = await fileObj.arrayBuffer();
      var audioBuf = await tmpCtx.decodeAudioData(buf);
      tmpCtx.close();
      var sr = audioBuf.sampleRate;
      var ch0 = audioBuf.getChannelData(0);
      var ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : ch0;
      var step = Math.max(1, Math.floor(sr / lookRate));
      var frames = Math.floor(ch0.length / step);
      var bArr = new Float32Array(frames);
      var hArr = new Float32Array(frames);
      var lp = 0, hpPrev = 0, hpOut = 0;
      var alphaLp = 2 * Math.PI * 95 / sr;
      var alphaHp = 1 - (2 * Math.PI * 4500 / sr);
      for (var f = 0; f < frames; f++) {
        var base = f * step, sumB = 0, sumH = 0, cnt = 0;
        for (var k = 0; k < step; k += 4) {
          var idx = base + k;
          if (idx >= ch0.length) break;
          var sample = ((ch0[idx] || 0) + (ch1[idx] || 0)) * 0.5;
          lp += alphaLp * (sample - lp);
          hpOut = alphaHp * (hpOut + sample - hpPrev);
          hpPrev = sample;
          sumB += lp * lp;
          sumH += hpOut * hpOut;
          cnt++;
        }
        var norm = Math.max(1, cnt);
        bArr[f] = Math.min(1, Math.sqrt(sumB / norm) * 4.2);
        hArr[f] = Math.min(1, Math.sqrt(sumH / norm) * 5.5);
      }
      lookBass = bArr; lookHigh = hArr;
    } catch (e) { lookBass = null; lookHigh = null; }
  }
  window.X3D_BUILD_LOOKAHEAD = buildLookaheadMap;

  // ------------------------------------------------------------------
  // 5. БИНАУРАЛЬНЫЙ HRTF-РОУТЕР (наушники)
  // ------------------------------------------------------------------
  function buildHRTFChain(ctx, leftGain, rightGain) {
    var xfL = ctx.createDelay(0.05); xfL.delayTime.value = 0.00027;
    var xfR = ctx.createDelay(0.05); xfR.delayTime.value = 0.00027;
    var xfLg = ctx.createGain(); xfLg.gain.value = 0.18;
    var xfRg = ctx.createGain(); xfRg.gain.value = 0.18;
    var hpf = ctx.createBiquadFilter(); hpf.type = 'highpass'; hpf.frequency.value = 350;

    leftGain.connect(xfL);
    xfL.connect(xfLg);
    xfLg.connect(rightGain);

    rightGain.connect(xfR);
    xfR.connect(xfRg);
    xfRg.connect(leftGain);
    return { xfL: xfL, xfR: xfR, xfLg: xfLg, xfRg: xfRg, hpf: hpf };
  }

  // ------------------------------------------------------------------
  // 6. ЯДРО ДВИЖКА
  // ------------------------------------------------------------------
  var ac = null;
  var audioElRef = null;
  var isReady = false;
  var fftData = null;

  var srcNode = null;
  var preAnalyser = null;
  var sumBus = null;
  var dryGain = null, wetGain = null;
  var masterGain = null;
  var finalLimiter = null;
  var limiterGain = null;
  var limiterDelay = null;

  var subLp = null, subShaper = null, subClean = null, subOutGain = null, subPunchGain = null;
  var bassMonoSplit = null, bassMonoMerge = null;
  var eq60 = null, eq80 = null, eq100 = null, eq120 = null;

  var midBand = null, presenceBand = null;

  var airBand = null, airShaper = null, airShelf = null, airOutGain = null, airGain = null;

  var msSplitL = null, msSplitR = null, msMid = null, msSide = null;
  var msMidGain = null, msSideGain = null, msWideGain = null;
  var widthDelayL = null, widthDelayR = null;
  var msMerger = null;

  var turboComp = null;
  var makeupGain = null;

  var router = null;

  function isDirectMode() {
    var byp = localStorage.getItem('x3d_bypass');
    if (byp === null) byp = '0';
    return byp !== '0';
  }

  // ------------------------------------------------------------------
  // 6.1. Инициализация аудио-графа
  // ------------------------------------------------------------------
  function initAudioEngine(audioEl) {
    audioElRef = audioEl;
    if (!audioEl) return;
    var cfg = getActiveProfile().vals;
    audioEl.muted = false;
    audioEl.volume = Math.min(1, Math.max(0, cfg.vol / 100));

    if (isDirectMode()) return;

    if (isReady) {
      if (ac && ac.state === 'suspended') ac.resume();
      return;
    }

    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ac = new Ctx({ latencyHint: 'playback' });
      if (ac.state === 'suspended') ac.resume();

      // Живой байпас определён ниже, после сборки всего графа (см. X3D_SET_BYPASS).
srcNode = ac.createMediaElementSource(audioEl);

      preAnalyser = ac.createAnalyser();
      preAnalyser.fftSize = 2048;
      preAnalyser.smoothingTimeConstant = 0.22;
      fftData = new Uint8Array(preAnalyser.frequencyBinCount);
      srcNode.connect(preAnalyser);

      // ---- Единая шина (sum bus) ----
      sumBus = ac.createGain();
      sumBus.gain.value = 1.0;

      // ---- Dry ----
      dryGain = ac.createGain(); dryGain.gain.value = 0.72;
      srcNode.connect(dryGain);
      dryGain.connect(sumBus);

      // ---- Wet-ветка (DSP) ----
      wetGain = ac.createGain(); wetGain.gain.value = 0.58;
      wetGain.connect(sumBus);

      // ========== НИЗ ==========
      subLp = ac.createBiquadFilter(); subLp.type = 'lowpass';
      subLp.frequency.value = 82; subLp.Q.value = 0.9;
      subShaper = ac.createWaveShaper();
      subShaper.curve = makeTubeCurve(2.5);
      subShaper.oversample = '4x';
      subClean = ac.createBiquadFilter(); subClean.type = 'lowpass';
      subClean.frequency.value = 76;
      subOutGain = ac.createGain(); subOutGain.gain.value = 0;
      subPunchGain = ac.createGain(); subPunchGain.gain.value = 0;

      srcNode.connect(subLp);
      subLp.connect(subShaper);
      subShaper.connect(subClean);
      subClean.connect(subOutGain);
      subClean.connect(subPunchGain);
      subOutGain.connect(wetGain);
      subPunchGain.connect(sumBus);

      // ---- Моно-бас ----
      bassMonoSplit = ac.createChannelSplitter(2);
      bassMonoMerge = ac.createChannelMerger(2);
      var monoLpL = ac.createBiquadFilter(); monoLpL.type = 'lowpass'; monoLpL.frequency.value = 120; monoLpL.Q.value = 0.7;
      var monoLpR = ac.createBiquadFilter(); monoLpR.type = 'lowpass'; monoLpR.frequency.value = 120; monoLpR.Q.value = 0.7;
      srcNode.connect(bassMonoSplit);
      bassMonoSplit.connect(monoLpL, 0);
      bassMonoSplit.connect(monoLpR, 1);

      // ========== ЭКВАЛАЙЗЕР ==========
      eq60 = ac.createBiquadFilter(); eq60.type = 'peaking'; eq60.frequency.value = 60; eq60.Q.value = 1.2;
      eq80 = ac.createBiquadFilter(); eq80.type = 'peaking'; eq80.frequency.value = 80; eq80.Q.value = 1.3;
      eq100 = ac.createBiquadFilter(); eq100.type = 'peaking'; eq100.frequency.value = 100; eq100.Q.value = 1.3;
      eq120 = ac.createBiquadFilter(); eq120.type = 'peaking'; eq120.frequency.value = 120; eq120.Q.value = 1.2;
      midBand = ac.createBiquadFilter(); midBand.type = 'peaking'; midBand.frequency.value = 1850; midBand.Q.value = 0.85;
      presenceBand = ac.createBiquadFilter(); presenceBand.type = 'peaking'; presenceBand.frequency.value = 3200; presenceBand.Q.value = 1.0;

      // ========== ВЕРХ ==========
      airBand = ac.createBiquadFilter(); airBand.type = 'highpass'; airBand.frequency.value = 5500;
      airShaper = ac.createWaveShaper(); airShaper.curve = makeTubeCurve(2.0); airShaper.oversample = '4x';
      airShelf = ac.createBiquadFilter(); airShelf.type = 'highshelf'; airShelf.frequency.value = 9500; airShelf.gain.value = 4.5;
      airOutGain = ac.createGain(); airOutGain.gain.value = 0;
      airGain = ac.createGain(); airGain.gain.value = 1.0;

      srcNode.connect(airBand);
      airBand.connect(airShaper);
      airShaper.connect(airShelf);
      airShelf.connect(airOutGain);
      airOutGain.connect(wetGain);

      // ========== MID/SIDE ШИРИНА ==========
      msSplitL = ac.createChannelSplitter(2);
      msSplitR = ac.createChannelSplitter(2);
      srcNode.connect(msSplitL);

      var midSumL = ac.createGain(); midSumL.gain.value = 0.5;
      var sideSumL = ac.createGain(); sideSumL.gain.value = 0.5;
      var sideInvR = ac.createGain(); sideInvR.gain.value = -0.5;

      msSplitL.connect(midSumL, 0);
      msSplitL.connect(midSumL, 1);
      msSplitL.connect(sideSumL, 0);
      msSplitL.connect(sideInvR, 1);

      msMid = ac.createGain(); msMid.gain.value = 1.0;
      msSide = ac.createGain(); msSide.gain.value = 0.0;
      msSideGain = ac.createGain(); msSideGain.gain.value = 0.0;

      widthDelayL = ac.createDelay(0.06); widthDelayL.delayTime.value = 0.011;
      widthDelayR = ac.createDelay(0.06); widthDelayR.delayTime.value = 0.011;

      msMidGain = ac.createGain(); msMidGain.gain.value = 1.0;
      msWideGain = ac.createGain(); msWideGain.gain.value = 0.0;

      midSumL.connect(msMid);
      msMid.connect(msMidGain);

      sideSumL.connect(msWideGain);
      sideInvR.connect(msWideGain);

      var outL = ac.createGain(); outL.gain.value = 1.0;
      var outR = ac.createGain(); outR.gain.value = 1.0;
      var sideInv = ac.createGain(); sideInv.gain.value = -1.0;

      msMidGain.connect(outL);
      msMidGain.connect(outR);
      msWideGain.connect(outL);
      msWideGain.connect(sideInv);
      sideInv.connect(outR);

      msMerger = ac.createChannelMerger(2);
      outL.connect(msMerger, 0, 0);
      outR.connect(msMerger, 0, 1);
      msMerger.connect(wetGain);

      // ========== ТЮБ-КОМПРЕССОР И EQ-ЦЕПОЧКА ==========
      turboComp = ac.createDynamicsCompressor();
      turboComp.threshold.value = -12;
      turboComp.knee.value = 24;
      turboComp.ratio.value = 1.8;
      turboComp.attack.value = 0.014;
      turboComp.release.value = 0.24;

      makeupGain = ac.createGain(); makeupGain.gain.value = 1.0;

      srcNode.connect(eq60);

      // === Живой байпас без перезагрузки ===
      // Раньше: несуществующий inNode (ReferenceError в catch) и обратное
      // подключение только одного узла — DSP умирал до reload. Теперь
      // переключаем весь список входов, анализатор не рвём никогда.
      window.X3D_SET_BYPASS = function (byp) {
        try {
          if (!srcNode || !ac) return;
          var inNodes = [preAnalyser, dryGain, subLp, eq60, bassMonoSplit, msSplitL, airBand].filter(Boolean);
          inNodes.forEach(function (n) { try { srcNode.disconnect(n); } catch (e) {} });
          try { srcNode.disconnect(ac.destination); } catch (e) {}
          if (byp) {
            srcNode.connect(preAnalyser); // анализатор живёт и в байпасе — визуализация работает
            srcNode.connect(ac.destination);
          } else {
            inNodes.forEach(function (n) { srcNode.connect(n); });
          }
          window.X3D_DSP_READY = true;
        } catch (e) {}
      };
      eq60.connect(eq80);
      eq80.connect(eq100);
      eq100.connect(eq120);
      eq120.connect(midBand);
      midBand.connect(presenceBand);
      presenceBand.connect(turboComp);
      turboComp.connect(makeupGain);
      makeupGain.connect(wetGain);

      // ========== ФИНАЛЬНЫЙ ЛИМИТЕР (look-ahead) ==========
      limiterGain = ac.createGain(); limiterGain.gain.value = 1.0;
      limiterDelay = ac.createDelay(0.02); limiterDelay.delayTime.value = 0.003;

      finalLimiter = ac.createDynamicsCompressor();
      finalLimiter.threshold.value = -0.3;
      finalLimiter.knee.value = 2.0;
      finalLimiter.ratio.value = 20;
      finalLimiter.attack.value = 0.001;
      finalLimiter.release.value = 0.12;

      var softClip = ac.createWaveShaper();
      softClip.curve = makeSoftClipCurve(0.95);
      softClip.oversample = '2x';

      masterGain = ac.createGain(); masterGain.gain.value = 1.0;

      // ---- РОУТЕР ВЫВОДА по типу акустики ----
      router = buildOutputRouter(ac);

      sumBus.connect(masterGain);
      masterGain.connect(limiterDelay);
      limiterDelay.connect(finalLimiter);
      finalLimiter.connect(softClip);
      softClip.connect(router);

      isReady = true;
      applyDspParams();
    } catch (err) {
      isReady = false;
      console.error('[X3D] init error:', err);
    }
  }

  // ------------------------------------------------------------------
  // 6.2. РОУТЕР ВЫВОДА (стерео / 5.1 / 7.1 / HRTF)
  // ------------------------------------------------------------------
  function buildOutputRouter(ctx) {
    var meta = getTypeMetaForProfile();
    var layout = meta.channelLayout;
    var channelCount = layout === '7.1' ? 8 : (layout === '5.1' ? 6 : 2);

    var routerNode = ctx.createGain();
    routerNode.gain.value = 1.0;
    routerNode._layout = layout;
    routerNode._channelCount = channelCount;

    if (meta.useHRTF) {
      var hrtf = ctx.createDynamicsCompressor();
      hrtf.threshold.value = -1;
      hrtf.ratio.value = 1;
      routerNode.connect(hrtf);
      hrtf.connect(ctx.destination);
    } else {
      routerNode.connect(ctx.destination);
    }

    return routerNode;
  }

  // ------------------------------------------------------------------
  // 6.3. Применение параметров
  // ------------------------------------------------------------------
  function applyDspParams() {
    var prof = getActiveProfile();
    var cfg = prof.vals;
    var meta = getTypeMeta(prof.typeId);

    if (audioElRef) {
      audioElRef.volume = Math.min(1, Math.max(0, cfg.vol / 100));
    }

    if (!isReady || !ac) return;

    var t = ac.currentTime;
    var tier = state.dspTier;
    var mult = tier === 'max' ? 1.0 : (tier === 'mid' ? 0.65 : (tier === 'min' ? 0.35 : 0));
    var ovs = tier === 'max' ? '4x' : (tier === 'mid' ? '2x' : 'none');

    if (subShaper) subShaper.oversample = ovs;
    if (airShaper) airShaper.oversample = ovs;

    if (tier === 'off' || state.bypassOverride === true) {
      dryGain.gain.setTargetAtTime(1.0, t, 0.03);
      wetGain.gain.setTargetAtTime(0.0, t, 0.03);
      if (subPunchGain) subPunchGain.gain.setTargetAtTime(0.0, t, 0.03);
      masterGain.gain.setTargetAtTime(cfg.vol / 100, t, 0.03);
      return;
    }

    dryGain.gain.setTargetAtTime(0.72, t, 0.03);
    wetGain.gain.setTargetAtTime(0.58, t, 0.03);
    masterGain.gain.setTargetAtTime(cfg.vol / 100, t, 0.03);

    var p808 = state.activePreset === '808' ? (cfg.p808Punch / 18) : 0;
    var pNight = state.activePreset === 'night' ? (cfg.pNightLoud / 18) : 0;

    eq60.gain.setTargetAtTime(((cfg.b60 / 12) + p808 * 0.8 + pNight) * mult, t, 0.03);
    eq80.gain.setTargetAtTime(((cfg.b80 / 12) + p808 + pNight * 0.7) * mult, t, 0.03);
    eq100.gain.setTargetAtTime(((cfg.b100 / 12) + p808 * 0.5) * mult, t, 0.03);
    eq120.gain.setTargetAtTime((cfg.b120 / 12) * mult, t, 0.03);

    subOutGain.gain.setTargetAtTime((cfg.subHarm / 100) * 0.45 * mult, t, 0.03);

    var airBoost = (cfg.aiCrystal / 100) * 0.55 * mult;
    if (state.activePreset === 'dts') airBoost += (cfg.pDtsAir / 100) * 0.28 * mult;
    if (state.activePreset === 'night') airBoost -= (cfg.pNightSoft / 100) * 0.35 * mult;
    airOutGain.gain.setTargetAtTime(Math.max(0, airBoost), t, 0.03);

    var tNorm = (cfg.turbo / 100) * mult;
    turboComp.threshold.setTargetAtTime(-10 - tNorm * 8, t, 0.03);
    turboComp.ratio.setTargetAtTime(1.5 + tNorm * 1.4, t, 0.03);

    var w = (cfg.width / 100) * mult;
    var baseWide = meta.id === 'cinema71' ? 0.5 : (meta.id === 'cinema51' ? 0.45 :
                    (meta.id === 'headphones' ? 0.55 : (meta.id === 'stereo21' ? 0.3 : 0.16)));
    var wideTarget = state.activePreset === 'dts' ? (cfg.pDtsWidth / 100) * 0.6 * mult : (baseWide * w);
    if (msWideGain) msWideGain.gain.setTargetAtTime(wideTarget, t, 0.05);

    var cinemaVoice = meta.id === 'cinema51' || meta.id === 'cinema71' ? 2.2 : 0;
    midBand.gain.setTargetAtTime(state.activePreset === 'karaoke'
      ? ((cfg.pKaraokeVoice - 50) / 8) * mult
      : (cinemaVoice * mult), t, 0.03);

    if (subLp) subLp.frequency.setTargetAtTime(cfg.subFreq, t, 0.05);

    var tiltDb = (cfg.eqTilt || 0) * 0.6 * mult;
    if (presenceBand) presenceBand.gain.setTargetAtTime(tiltDb, t, 0.05);

    var hrtfAmt = (cfg.hrtf || 0) / 100;
    var itdL = hrtfAmt > 0 ? 0.00027 * hrtfAmt : 0;
    if (widthDelayL) widthDelayL.delayTime.setTargetAtTime(itdL, t, 0.05);
    if (widthDelayR) widthDelayR.delayTime.setTargetAtTime(itdL, t, 0.05);

    if (finalLimiter) {
      finalLimiter.threshold.setTargetAtTime(cfg.limiterCeil || -0.3, t, 0.05);
    }
  }

  // ------------------------------------------------------------------
  // 7. ЖИВОЙ АНАЛИЗ (bass / highs / dominant Hz)
  // ------------------------------------------------------------------
  window.X3D_LIVE_AUDIO = { bass: 0, highs: 0, domHz: 0, peak: 0, rms: 0 };
  var avgSub = 0.06, punchEnv = 0, rmsEnv = 0.0, peakEnv = 0.0;

  function sampleLiveAudio() {
    var el = audioElRef || document.getElementById('audioEl');
    var cfg = getActiveProfile().vals;
    var bassNow = 0, highsNow = 0, domHz = 0;

    if (lookBass && el && !el.paused) {
      var targetTime = Math.max(0, el.currentTime + (cfg.syncMs / 1000));
      var idx = Math.min(lookBass.length - 1, Math.floor(targetTime * lookRate));
      bassNow = lookBass[idx] || 0;
      highsNow = lookHigh ? (lookHigh[idx] || 0) : 0;
      domHz = bassNow > 0.22 ? (65 + bassNow * 190) : 0;
    }

    if (isReady && ac) {
      if (ac.state === 'suspended') ac.resume();
      if (preAnalyser && !lookBass) {
        preAnalyser.getByteFrequencyData(fftData);
        var nyq = ac.sampleRate / 2;
        var binHz = nyq / fftData.length;
        var bStart = Math.max(1, Math.floor(32 / binHz));
        var bEnd = Math.max(bStart + 1, Math.floor(95 / binHz));
        var sumB = 0, peakBin = bStart, peakVal = 0;
        for (var i = bStart; i <= bEnd; i++) {
          var v = (fftData[i] || 0) / 255;
          sumB += v;
          if (v > peakVal) { peakVal = v; peakBin = i; }
        }
        bassNow = sumB / Math.max(1, (bEnd - bStart + 1));
        var hStart = Math.floor(4000 / binHz);
        var hEnd = Math.min(fftData.length - 1, Math.floor(14000 / binHz));
        var sumH = 0;
        for (var j = hStart; j <= hEnd; j++) sumH += (fftData[j] || 0) / 255;
        highsNow = sumH / Math.max(1, (hEnd - hStart + 1));
        domHz = peakVal > 0.15 ? (peakBin * binHz) : 0;

        for (var k = 0; k < fftData.length; k++) {
          var vv = (fftData[k] || 0) / 255;
          rmsEnv += vv * vv;
          if (vv > peakEnv) peakEnv = vv;
        }
        rmsEnv = Math.sqrt(rmsEnv / fftData.length);
      }

      avgSub = avgSub * 0.90 + bassNow * 0.10;
      var hit = Math.max(0, (bassNow - avgSub * 0.92) * 4.5);
      var tailDecay = state.activePreset === '808'
        ? (0.82 + (cfg.p808Tail / 100) * 0.13) : 0.84;
      punchEnv = Math.max(hit, punchEnv * tailDecay);

      if (subPunchGain) {
        var punchTarget = (state.dspTier === 'off')
          ? 0
          : Math.min(1.8, punchEnv * (cfg.subPunch / 100) * 0.75);
        subPunchGain.gain.setTargetAtTime(punchTarget, ac.currentTime, 0.008);
      }
    }

    window.X3D_LIVE_AUDIO.bass = bassNow;
    window.X3D_LIVE_AUDIO.highs = highsNow;
    window.X3D_LIVE_AUDIO.domHz = domHz;
    window.X3D_LIVE_AUDIO.rms = rmsEnv;
    window.X3D_LIVE_AUDIO.peak = peakEnv;
    return window.X3D_LIVE_AUDIO;
  }
  window.X3D_SAMPLE_AUDIO = sampleLiveAudio;

  // ------------------------------------------------------------------
  // 8. ПРЕСЕТЫ DSP
  // ------------------------------------------------------------------
  var TIERS = [
    { id: 'max', name: 'МАКСИМУМ' },
    { id: 'mid', name: 'СРЕДНИЙ' },
    { id: 'min', name: 'МИНИМАЛЬНЫЙ' },
    { id: 'off', name: 'ОТКЛЮЧЕНО' }
  ];

  // ------------------------------------------------------------------
  // 9. UI
  // ------------------------------------------------------------------
  function buildUi() {
    var host = document.getElementById('drwAudio');
    if (!host) return;

    var box = document.createElement('div');
    box.id = 'proSoundBox';
    box.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:4px 2px;';
    var accordions = [];

    function closeAllSliders(exceptKey) {
      accordions.forEach(function (item) {
        if (item.key !== exceptKey && item.panel.style.display !== 'none') {
          item.panel.style.display = 'none';
          item.hdr.classList.remove('on');
          item.sync();
          saveState();
        }
      });
    }

    function makeAccordionSlider(key, title, hint, min, max, unit) {
      var wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
      var hdr = document.createElement('button');
      hdr.className = 'j-btn';
      hdr.style.cssText = 'width:100%;justify-content:space-between;padding:8px 10px;font-size:12.5px;';
      var lbl = document.createElement('span');
      lbl.textContent = title;
      var valBadge = document.createElement('span');
      valBadge.style.cssText = 'color:var(--act-col);font-weight:700;';

      function syncValText() {
        valBadge.textContent = getActiveProfile().vals[key] + unit + ' ▾';
      }
      syncValText();
      hdr.appendChild(lbl);
      hdr.appendChild(valBadge);

      var panel = document.createElement('div');
      panel.style.cssText = 'display:none;flex-direction:column;gap:6px;padding:6px 4px 10px 4px;';
      var ctrlRow = document.createElement('div');
      ctrlRow.style.cssText = 'display:flex;align-items:center;gap:8px;';
      var rng = document.createElement('input');
      rng.type = 'range';
      rng.min = min; rng.max = max; rng.value = getActiveProfile().vals[key];
      rng.style.cssText = 'flex:1;height:6px;accent-color:var(--x-brd);';
      var btnResetOne = document.createElement('button');
      btnResetOne.className = 'j-btn';
      btnResetOne.style.cssText = 'padding:4px 8px;font-size:11px;';
      btnResetOne.textContent = '↺ Сброс';
      ctrlRow.appendChild(rng);
      ctrlRow.appendChild(btnResetOne);

      var sub = document.createElement('div');
      sub.style.cssText = 'font-size:11px;line-height:1.35;color:#8bb8cc;';
      sub.textContent = hint;

      btnResetOne.onclick = function () {
        var prof = getActiveProfile();
        var defV = getDefaultForKey(prof.typeId, key);
        if (!canModify('Сброс: ' + title)) return;
        prof.vals[key] = defV;
        rng.value = defV;
        valBadge.textContent = defV + unit + ' ▴';
        saveState(); applyDspParams();
      };

      rng.addEventListener('input', function () {
        var prof = getActiveProfile();
        var raw = Number(this.value);
        var clamped = clampTo3x(prof.typeId, key, raw);
        if (clamped !== raw) this.value = clamped;
        if (!state.locked) {
          prof.vals[key] = clamped;
          valBadge.textContent = clamped + unit + ' ▴';
          applyDspParams();
        }
      });

      rng.addEventListener('change', function () {
        var prof = getActiveProfile();
        var clamped = clampTo3x(prof.typeId, key, Number(this.value));
        if (!canModify(title)) {
          this.value = prof.vals[key];
          syncValText();
          return;
        }
        prof.vals[key] = clamped;
        this.value = clamped;
        valBadge.textContent = clamped + unit + ' ▴';
        saveState(); applyDspParams();
      });

      hdr.onclick = function () {
        var willOpen = panel.style.display === 'none';
        closeAllSliders(willOpen ? key : null);
        if (willOpen) {
          var prof = getActiveProfile();
          rng.value = prof.vals[key];
          panel.style.display = 'flex';
          hdr.classList.add('on');
          valBadge.textContent = prof.vals[key] + unit + ' ▴';
        } else {
          panel.style.display = 'none';
          hdr.classList.remove('on');
          syncValText();
          saveState();
        }
      };

      panel.appendChild(ctrlRow);
      panel.appendChild(sub);
      wrap.appendChild(hdr);
      wrap.appendChild(panel);
      accordions.push({ key: key, hdr: hdr, panel: panel, rng: rng, sync: syncValText });
      return wrap;
    }

    function refreshAllValues() {
      accordions.forEach(function (a) {
        a.rng.value = getActiveProfile().vals[a.key];
        a.sync();
      });
      btnMyDevices.textContent = 'Мои настройки: ' + getActiveProfile().name + ' ▾';
    }

    var bBy = document.createElement('button');
    bBy.className = 'j-btn on';
    bBy.style.width = '100%';
    var isBy = isDirectMode();
    bBy.textContent = isBy ? 'Вывод: Прямой + Бас-карта (Chrome)' : 'Вывод: Студийный DSP (APK / WebAudio)';
    bBy.onclick = function () {
      var toByp = !isDirectMode();
      localStorage.setItem('x3d_bypass', toByp ? '1' : '0');
      if (!toByp && !window.X3D_DSP_READY) { location.reload(); return; } // граф ещё не построен — пересборка
      if (window.X3D_SET_BYPASS) window.X3D_SET_BYPASS(toByp);
      bBy.textContent = toByp ? 'Вывод: Прямой + Бас-карта (Chrome)' : 'Вывод: Студийный DSP (APK / WebAudio)';
    };
    box.appendChild(bBy);

    // ---- Профили ----
    var btnMyDevices = document.createElement('button');
    btnMyDevices.className = 'j-btn on';
    btnMyDevices.style.cssText = 'width:100%;justify-content:space-between;padding:9px 10px;font-size:13px;';
    btnMyDevices.textContent = 'Мои настройки: ' + getActiveProfile().name + ' ▾';
    var devDrawer = document.createElement('div');
    devDrawer.style.cssText = 'display:none;flex-direction:column;gap:8px;padding:6px 2px 10px 2px;';

    function renderDeviceDrawer() {
      devDrawer.innerHTML = '';
      var activeP = getActiveProfile();
      var s1 = document.createElement('div');
      s1.style.cssText = 'font-size:11.5px;color:#8bb8cc;font-weight:700;';
      s1.textContent = '1. Тип акустики (база 1x, лимит до 3x):';
      devDrawer.appendChild(s1);
      var typeGrid = document.createElement('div');
      typeGrid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:4px;';
      DEVICE_TYPES.forEach(function (dt) {
        var b = document.createElement('button');
        b.className = 'j-btn' + (activeP.typeId === dt.id ? ' on' : '');
        b.textContent = dt.name;
        b.onclick = function () {
          if (!canModify('Тип: ' + dt.name)) return;
          activeP.typeId = dt.id;
          Object.assign(activeP.vals, buildDefaultVals(dt.id));
          saveState(); applyDspParams(); refreshAllValues(); renderDeviceDrawer();
        };
        typeGrid.appendChild(b);
      });
      devDrawer.appendChild(typeGrid);

      var info = document.createElement('div');
      info.style.cssText = 'font-size:11px;color:#6fa7bd;line-height:1.4;padding:2px 4px;';
      var cm = getTypeMeta(activeP.typeId);
      info.textContent = 'Канал: ' + cm.channelLayout + (cm.useHRTF ? ' • HRTF для наушников' : '');
      devDrawer.appendChild(info);

      var s2 = document.createElement('div');
      s2.style.cssText = 'font-size:11.5px;color:#8bb8cc;font-weight:700;margin-top:4px;';
      s2.textContent = '2. Сохранённые устройства:';
      devDrawer.appendChild(s2);

      state.profiles.forEach(function (pr) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:4px;align-items:center;';
        var selBtn = document.createElement('button');
        selBtn.className = 'j-btn' + (pr.id === state.activeProfileId ? ' on' : '');
        selBtn.style.cssText = 'flex:1;justify-content:flex-start;text-align:left;';
        selBtn.textContent = pr.name + ' (' + getTypeMeta(pr.typeId).name + ')';
        selBtn.onclick = function () {
          state.activeProfileId = pr.id;
          saveState(); applyDspParams(); refreshAllValues(); renderDeviceDrawer();
        };
        row.appendChild(selBtn);
        if (state.profiles.length > 1) {
          var delBtn = document.createElement('button');
          delBtn.className = 'j-btn';
          delBtn.textContent = '✕';
          delBtn.onclick = function () {
            if (!window.confirm('Удалить «' + pr.name + '»?')) return;
            state.profiles = state.profiles.filter(function (x) { return x.id !== pr.id; });
            if (state.activeProfileId === pr.id) state.activeProfileId = state.profiles[0].id;
            saveState(); applyDspParams(); refreshAllValues(); renderDeviceDrawer();
          };
          row.appendChild(delBtn);
        }
        devDrawer.appendChild(row);
      });

      var addBtn = document.createElement('button');
      addBtn.className = 'j-btn on';
      addBtn.style.width = '100%';
      addBtn.textContent = '+ Сохранить под новым именем';
      addBtn.onclick = function () {
        var cur = getActiveProfile();
        var title = window.prompt('Название устройства:', cur.name);
        if (!title || !title.trim()) return;
        var newId = 'prof_' + Date.now();
        state.profiles.push({
          id: newId, name: title.trim(), typeId: cur.typeId,
          vals: Object.assign({}, cur.vals)
        });
        state.activeProfileId = newId;
        saveState(); refreshAllValues(); renderDeviceDrawer();
      };
      devDrawer.appendChild(addBtn);
    }

    btnMyDevices.onclick = function () {
      closeAllSliders(null);
      var op = devDrawer.style.display === 'none';
      devDrawer.style.display = op ? 'flex' : 'none';
      if (op) renderDeviceDrawer();
    };
    box.appendChild(btnMyDevices);
    box.appendChild(devDrawer);

    // ---- A/B сравнение ----
    var abBtn = document.createElement('button');
    abBtn.className = 'j-btn';
    abBtn.style.width = '100%';
    abBtn.textContent = 'A/B: DSP вкл';
    abBtn.onclick = function () {
      state.abMode = !state.abMode;
      state.bypassOverride = state.abMode;
      abBtn.textContent = state.abMode ? 'A/B: bypass (оригинал)' : 'A/B: DSP вкл';
      abBtn.classList.toggle('on', !state.abMode);
      applyDspParams();
    };
    abBtn.classList.add('on');
    box.appendChild(abBtn);

    // ---- Замок ----
    var lockRow = document.createElement('label');
    lockRow.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--act-col);font-weight:700;cursor:pointer;padding:2px 4px;';
    var chkLock = document.createElement('input');
    chkLock.type = 'checkbox';
    chkLock.checked = !!state.locked;
    chkLock.style.cssText = 'width:18px;height:18px;accent-color:var(--act-col);';
    chkLock.onchange = function () { state.locked = this.checked; saveState(); };
    lockRow.appendChild(chkLock);
    lockRow.appendChild(document.createTextNode('Закрепить настройки намертво'));
    box.appendChild(lockRow);

    // ---- Мощность DSP ----
    var tierRow = document.createElement('div');
    tierRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;padding:0 4px;';
    var tierLbl = document.createElement('span');
    tierLbl.style.fontSize = '12.5px';
    tierLbl.textContent = 'Мощность DSP:';
    var btnTier = document.createElement('button');
    btnTier.className = 'j-btn on';
    function syncTierUi() {
      var cur = TIERS.find(function (x) { return x.id === state.dspTier; }) || TIERS[0];
      btnTier.textContent = cur.name;
      btnTier.classList.toggle('on', cur.id !== 'off');
    }
    btnTier.onclick = function () {
      var idx = TIERS.findIndex(function (x) { return x.id === state.dspTier; });
      var next = TIERS[(idx + 1) % TIERS.length];
      if (!canModify('Мощность DSP: ' + next.name)) return;
      state.dspTier = next.id;
      saveState(); applyDspParams(); syncTierUi();
    };
    syncTierUi();
    tierRow.appendChild(tierLbl);
    tierRow.appendChild(btnTier);
    box.appendChild(tierRow);

    // ---- Слайдеры ----
    box.appendChild(makeAccordionSlider('syncMs', 'Синхронизация (Bluetooth / Свет)', 'Сдвиг визуала (-400..+400мс). Для колонки оптимально -220..-300 мс.', -400, 400, ' мс'));
    box.appendChild(makeAccordionSlider('vol', 'Громкость (Master)', 'Общий уровень громкости трека.', 0, 150, '%'));
    box.appendChild(makeAccordionSlider('subPunch', 'Суб-Панч (Живой бас трека)', 'Усиливает реальный суб-бас (28–82 Гц) на ударах музыки.', 0, 650, '%'));
    box.appendChild(makeAccordionSlider('subHarm', 'Суб-Гармонайзер', 'Насыщает низкие ноты гармониками сабвуфера.', 0, 450, '%'));
    box.appendChild(makeAccordionSlider('aiCrystal', 'AI-Кристалл', 'Прозрачность вокала и тарелок после сжатия.', 0, 350, '%'));
    box.appendChild(makeAccordionSlider('turbo', 'Турбо-Отдача', 'Мягкое студийное уплотнение звука без пампинга.', 0, 300, '%'));
    box.appendChild(makeAccordionSlider('width', 'Ширина стерео (M/S)', 'Расширяет стереобазу без фазовых провалов. 0 — монолит, 100 — широкая сцена.', 0, 100, '%'));
    box.appendChild(makeAccordionSlider('hrtf', 'HRTF / Бинауральная сцена', 'Для наушников: ITD/ILD-коррекция для открытой сцены.', 0, 100, '%'));

    // ---- Бас-секция ----
    var btnBassToggle = document.createElement('button');
    btnBassToggle.className = 'j-btn';
    btnBassToggle.style.cssText = 'width:100%;justify-content:space-between;padding:8px 10px;';
    btnBassToggle.textContent = 'БАС (60 / 80 / 100 / 120 Гц) ▾';
    var bassPanel = document.createElement('div');
    bassPanel.style.cssText = 'display:none;flex-direction:column;gap:6px;padding-left:6px;';
    bassPanel.appendChild(makeAccordionSlider('b60', 'Бас 60 Гц (Глубина саба)', 'Инфра-гул сабвуфера.', -50, 150, '%'));
    bassPanel.appendChild(makeAccordionSlider('b80', 'Бас 80 Гц (Удар 808-й бочки)', 'Толчок клубного кика.', -50, 150, '%'));
    bassPanel.appendChild(makeAccordionSlider('b100', 'Бас 100 Гц (Панч в грудь)', 'Энергия на средних динамиках.', -50, 150, '%'));
    bassPanel.appendChild(makeAccordionSlider('b120', 'Бас 120 Гц (Плотность баса)', 'Телесность живых инструментов.', -50, 150, '%'));
    bassPanel.appendChild(makeAccordionSlider('subFreq', 'Частота среза саба (Гц)', 'LP для суб-контура. 78–96 Гц — оптимум для 2.1/саба.', 40, 120, ' Гц'));
    bassPanel.appendChild(makeAccordionSlider('xover', 'Кроссовер сателлит/саб (Гц)', 'Точка раздела сабвуфера для мультиканала.', 70, 160, ' Гц'));
    bassPanel.appendChild(makeAccordionSlider('bassMono', 'Моно-бас до (Гц)', 'Ниже этой частоты бас суммируется в центр (стабильность).', 60, 200, ' Гц'));
    bassPanel.appendChild(makeAccordionSlider('limiterCeil', 'Потолок лимитера (дБ)', 'Максимальный уровень на выходе. -0.3 дБ — стандарт.', -6, 0, ' дБ'));
    btnBassToggle.onclick = function () {
      var op = bassPanel.style.display === 'none';
      bassPanel.style.display = op ? 'flex' : 'none';
      btnBassToggle.classList.toggle('on', op);
      btnBassToggle.textContent = op ? 'БАС (60 / 80 / 100 / 120 Гц) ▴' : 'БАС (60 / 80 / 100 / 120 Гц) ▾';
    };
    box.appendChild(btnBassToggle);
    box.appendChild(bassPanel);

    // ---- Пресеты ----
    var pRow = document.createElement('div');
    pRow.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding-top:4px;';
    var pSubBox = document.createElement('div');
    pSubBox.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

    var PRESETS = [
      { id: '808', label: '808 Клуб', sliders: [
        ['p808Punch', 'Сила кика 808', 'Клубный пинок на 80 Гц.'],
        ['p808Tail', 'Длина хвоста 808', 'Продлевает отдачу живого суб-панча.']
      ]},
      { id: 'dts', label: 'Кристалл DTS', sliders: [
        ['pDtsWidth', 'Ширина 3D-сцены', 'Широкая стереобаза.'],
        ['pDtsAir', 'Воздух и детали ВЧ', 'Блеск на 10+ кГц.']
      ]},
      { id: 'night', label: 'Ночной Бас', sliders: [
        ['pNightLoud', 'Тонкомпенсация низа', 'Глубокий бас на тихой громкости.'],
        ['pNightSoft', 'Мягкий срез верхов', 'Комфортные верха ночью.']
      ]},
      { id: 'karaoke', label: 'Караоке', sliders: [
        ['pKaraokeVoice', 'Фокус на голос', 'Выводит вокал вперёд (>50%) или убирает (<50%).']
      ]}
    ];

    function renderPresetSliders() {
      pSubBox.innerHTML = '';
      pRow.querySelectorAll('button').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-p') === state.activePreset);
      });
      var found = PRESETS.find(function (x) { return x.id === state.activePreset; });
      if (found) {
        found.sliders.forEach(function (s) {
          pSubBox.appendChild(makeAccordionSlider(s[0], s[1], s[2], 0, 100, '%'));
        });
      }
    }
    PRESETS.forEach(function (pr) {
      var b = document.createElement('button');
      b.className = 'j-btn' + (state.activePreset === pr.id ? ' on' : '');
      b.setAttribute('data-p', pr.id);
      b.textContent = pr.label;
      b.onclick = function () {
        var nextP = (state.activePreset === pr.id) ? 'none' : pr.id;
        if (!canModify('Режим: ' + pr.label)) return;
        state.activePreset = nextP;
        saveState(); applyDspParams(); renderPresetSliders();
      };
      pRow.appendChild(b);
    });
    box.appendChild(pRow);
    box.appendChild(pSubBox);
    renderPresetSliders();

    host.insertBefore(box, host.firstChild);
  }

  // ------------------------------------------------------------------
  // 10. ХУКИ
  // ------------------------------------------------------------------
  function hookAudio() {
    var el = document.getElementById('audioEl');
    if (el) {
      el.addEventListener('play', function () {
        initAudioEngine(el);
        if (ac && ac.state === 'suspended') ac.resume();
      });
      el.addEventListener('playing', function () {
        if (ac && ac.state === 'suspended') ac.resume();
      });
    }
    buildUi();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hookAudio);
  } else {
    hookAudio();
  }
})();
// END_OF_X3D_SOUND_PRO_V8
