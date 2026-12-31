// =====================================================================
// logo3d_engine.js v8.0 — 3D-Куб в Океане + Орбитальный Рельеф Планет
// =====================================================================
(function () {
  'use strict';
  var cv = null, ctx = null, W = 360, H = 760, DPR = 2;
  var cfg = {
    ringMode: 'rainbow', ringSparkRibbon: true, ringHue: 195, bassReact: true, bassPower: 1.0, sparkPower: 1.0, steamPower: 1.0, ringWidth: 1.0, ringSparkSpread: 1.0, meteorBass: 1.2,
    cubeStyle: '3cm', cubeColorMode: 'google', cubeCustomHue: 210,
    cubeScale: 1.0, opticZoom: 1.0, flyZ: 0.0,
    camYaw: 0.0, camPitch: 0.0, targetYaw: 0.0, targetPitch: 0.0, targetZoom: 1.0, targetFly: 0.0,
    activeBody: 'cube'
  };

  var sparks = new Array(), smokeTrails = new Array(), steamClouds = new Array(), waterDrops = new Array(), waveRings = new Array();
  var deepStars = new Array(), milkyWay = new Array(), localFieldStars = new Array();

  var CONSTELLATIONS = new Array(
    { y: -0.45, p: 0.58, m: 1.8, c: '#dbeeff' }, { y: -0.36, p: 0.62, m: 2.2, c: '#ffffff' },
    { y: -0.28, p: 0.56, m: 2.4, c: '#ffffff' }, { y: -0.18, p: 0.55, m: 3.3, c: '#fff4d8' },
    { y: -0.16, p: 0.44, m: 2.3, c: '#ffffff' }, { y: -0.04, p: 0.43, m: 2.3, c: '#ffffff' },
    { y: 0.02, p: 0.54, m: 1.8, c: '#cfe6ff' }, { y: -0.12, p: 0.88, m: 2.0, c: '#fff5d6' },
    { y: 0.65, p: 0.36, m: 0.5, c: '#ff9d6c' }, { y: 0.82, p: 0.34, m: 1.6, c: '#cce4ff' },
    { y: 0.72, p: 0.24, m: 1.7, c: '#d6eaff' }, { y: 0.75, p: 0.22, m: 1.7, c: '#d6eaff' }, { y: 0.78, p: 0.20, m: 2.2, c: '#d6eaff' },
    { y: 0.68, p: 0.10, m: 2.0, c: '#d6eaff' }, { y: 0.85, p: 0.08, m: 0.1, c: '#b8dcff' },
    { y: -1.15, p: 0.72, m: 2.2, c: '#ffd9a8' }, { y: -1.05, p: 0.66, m: 2.3, c: '#ffffff' },
    { y: -0.95, p: 0.71, m: 2.4, c: '#cfe6ff' }, { y: -0.85, p: 0.64, m: 2.7, c: '#ffffff' },
    { y: -0.76, p: 0.70, m: 3.3, c: '#cfe6ff' }, { y: 1.45, p: 0.68, m: 0.03, c: '#cce6ff' }
  );

  var BODIES = {
    cube:    { name: '3D-Куб и Океан', y: 0.0,   p: 0.0,  z: 1.0,   fly: 0.0, r: 0 },
    moon:    { name: 'Луна',           y: 3.14,  p: 0.34, z: 45.0,  fly: 0.2, r: 0.022 },
    sun:     { name: 'Солнце',         y: -2.35, p: 0.42, z: 38.0,  fly: 0.4, r: 0.026 },
    mercury: { name: 'Меркурий',       y: -2.12, p: 0.36, z: 240.0, fly: 0.5, r: 0.004 },
    venus:   { name: 'Венера',         y: -1.85, p: 0.48, z: 140.0, fly: 0.5, r: 0.007 },
    mars:    { name: 'Марс',           y: 1.15,  p: 0.38, z: 170.0, fly: 0.5, r: 0.006 },
    jupiter: { name: 'Юпитер (БКП)',   y: 2.05,  p: 0.46, z: 90.0,  fly: 0.5, r: 0.012 },
    saturn:  { name: 'Сатурн (Кольца)',y: 2.55,  p: 0.32, z: 100.0, fly: 0.5, r: 0.010 },
    uranus:  { name: 'Уран',           y: -1.35, p: 0.28, z: 260.0, fly: 0.5, r: 0.004 },
    neptune: { name: 'Нептун',         y: 1.62,  p: 0.24, z: 300.0, fly: 0.5, r: 0.0038 }
  };

  var SPEC_COLS = new Array('#b5d6ff', '#dcebff', '#ffffff', '#fff6dc', '#ffd8a6', '#ffab78');
  for (var sIdx = 0; sIdx < 2400; sIdx++) {
    var colS = SPEC_COLS.slice(sIdx % SPEC_COLS.length, (sIdx % SPEC_COLS.length) + 1).pop() || '#ffffff';
    deepStars.push({ y: (Math.random() - 0.5) * Math.PI * 2, p: Math.asin(Math.random() * 1.15 - 0.15), mag: 1.5 + Math.pow(Math.random(), 0.55) * 11.5, col: colS, ph: Math.random() * 6.28, spd: 1.2 + Math.random() * 2.8 });
  }
  for (var lf = 0; lf < 360; lf++) {
    localFieldStars.push({ nx: Math.random(), ny: Math.random(), sz: 0.6 + Math.random() * 1.4, col: SPEC_COLS.slice(lf % SPEC_COLS.length, (lf % SPEC_COLS.length) + 1).pop(), ph: Math.random() * 6.28 });
  }
  for (var mIdx = 0; mIdx < 160; mIdx++) {
    var tM = Math.random();
    milkyWay.push({ y: -2.6 + tM * 5.2 + (Math.random() - 0.5) * 0.45, p: 0.12 + Math.sin(tM * 3.14) * 0.68 + (Math.random() - 0.5) * 0.18, rad: 0.06 + Math.random() * 0.09, hue: 210 + Math.random() * 45, a: 0.022 + Math.random() * 0.03 });
  }

  var MOON_MARIA = new Array(
    { x: -0.22, y: -0.28, rx: 0.36, ry: 0.28, a: 0.3 }, // Море Дождей
    { x: 0.24,  y: -0.12, rx: 0.26, ry: 0.20, a: -0.2 },// Море Спокойствия
    { x: 0.14,  y: -0.34, rx: 0.20, ry: 0.16, a: 0.1 }, // Море Ясности
    { x: -0.52, y: 0.05,  rx: 0.28, ry: 0.44, a: 0.15 },// Океан Бурь
    { x: 0.56,  y: -0.05, rx: 0.14, ry: 0.18, a: 0.0 }  // Море Кризисов
  );
  var MOON_CRATERS = new Array(
    { x: -0.18, y: 0.54, r: 0.11, rays: true }, { x: -0.34, y: -0.12, r: 0.13, rays: true },
    { x: 0.42, y: -0.28, r: 0.09, rays: false }, { x: -0.05, y: -0.45, r: 0.14, rays: false },
    { x: 0.25, y: 0.35, r: 0.12, rays: false }, { x: -0.52, y: 0.26, r: 0.10, rays: false },
    { x: 0.12, y: 0.05, r: 0.07, rays: false }, { x: -0.22, y: 0.22, r: 0.08, rays: false },
    { x: 0.48, y: 0.12, r: 0.11, rays: false }, { x: -0.44, y: -0.48, r: 0.09, rays: false },
    { x: 0.18, y: -0.64, r: 0.10, rays: false }, { x: -0.08, y: 0.72, r: 0.08, rays: false },
    { x: 0.36, y: 0.58, r: 0.07, rays: false }, { x: -0.62, y: -0.05, r: 0.08, rays: false },
    { x: 0.02, y: -0.18, r: 0.05, rays: false }, { x: -0.15, y: -0.68, r: 0.06, rays: false }
  );

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function projectSky(yaw, pitch, fovRad) {
    var dy = wrapAngle(yaw - cfg.camYaw);
    var dp = pitch - cfg.camPitch;
    if (Math.abs(dy) > fovRad * 1.4 || Math.abs(dp) > fovRad * 1.4) return null;
    var scale = (Math.min(W, H) * 0.5) / Math.tan(fovRad * 0.5);
    return { x: W * 0.5 + dy * scale * Math.cos(pitch * 0.4), y: H * 0.5 - dp * scale };
  }

  var PLANET_TEX = {};
  function hash2(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vNoise(x, y) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    var u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (hash2(ix, iy) * (1 - u) + hash2(ix + 1, iy) * u) * (1 - v) + (hash2(ix, iy + 1) * (1 - u) + hash2(ix + 1, iy + 1) * u) * v;
  }
  function fbm(x, y) {
    var val = 0, amp = 0.5;
    for (var i = 0; i < 5; i++) { val += amp * vNoise(x, y); x *= 2.05; y *= 2.05; amp *= 0.5; }
    return val;
  }
  function getPlanetTexture(id) {
    if (PLANET_TEX[id]) return PLANET_TEX[id];
    var sz = 256, cvT = document.createElement('canvas'); cvT.width = sz; cvT.height = sz;
    var cxT = cvT.getContext('2d'), img = cxT.createImageData(sz, sz), d = img.data;
    var craters = [];
    if (id === 'moon' || id === 'mercury') {
      for (var c = 0; c < 65; c++) craters.push({ x: (hash2(c, 1) - 0.5) * 1.7, y: (hash2(c, 2) - 0.5) * 1.7, r: 0.03 + Math.pow(hash2(c, 3), 2.2) * 0.16 });
    }
    for (var py = 0; py < sz; py++) {
      var ny = (py / sz) * 2 - 1;
      for (var px = 0; px < sz; px++) {
        var nx = (px / sz) * 2 - 1, dist = Math.hypot(nx, ny), idx = (py * sz + px) * 4;
        if (dist > 1.0) { d[idx + 3] = 0; continue; }
        var z = Math.sqrt(Math.max(0, 1 - dist * dist));
        var lon = Math.atan2(nx, z), lat = Math.asin(Math.max(-1, Math.min(1, ny)));
        var n1 = fbm(lon * 3.5 + 4.2, lat * 3.5 + 1.7), n2 = fbm(lon * 11.0, lat * 11.0);
        var r = 180, g = 180, b = 180;
        if (id === 'moon' || id === 'mercury') {
          var base = 148 + (n1 - 0.5) * 75 + (n2 - 0.5) * 38;
          if (id === 'moon' && n1 < 0.44 && ny < 0.35) base -= 48; // Базальтовые моря Луны
          for (var k = 0; k < craters.length; k++) {
            var cr = craters[k], dxC = nx - cr.x, dyC = ny - cr.y, dC = Math.hypot(dxC, dyC);
            if (dC < cr.r * 1.25) {
              var uC = dC / cr.r;
              if (uC < 0.88) base += (-26 * (1 - uC) + (dxC + dyC) / cr.r * 28);
              else base += 22 * (1 - Math.abs(uC - 1.0) * 4);
            }
          }
          r = base; g = base * 0.99; b = base * 0.96;
        } else if (id === 'mars') {
          var mBase = n1 * 0.7 + n2 * 0.3;
          r = 145 + mBase * 110; g = 55 + mBase * 65; b = 28 + mBase * 35;
          if (Math.abs(ny) > 0.84 + (n2 - 0.5) * 0.08) { r = 245; g = 248; b = 255; } // Ледяные шапки
        } else if (id === 'jupiter') {
          var turb = (fbm(lon * 4.5 + lat * 2, lat * 14) - 0.5) * 0.25;
          var band = Math.sin((lat + turb) * 18) * 0.5 + 0.5;
          r = 165 + band * 80 + (n2 - 0.5) * 25; g = 115 + band * 105 + (n2 - 0.5) * 20; b = 80 + band * 110;
          var dSpot = Math.hypot((nx - 0.15) * 0.85, (ny - 0.24) * 1.75);
          if (dSpot < 0.26) { var sw = Math.sin(dSpot * 38 + n2 * 6) * 18; r = 212 + sw; g = 68 + sw * 0.6; b = 42; }
        } else if (id === 'saturn') {
          var bS = Math.sin((lat + n1 * 0.12) * 16) * 0.5 + 0.5;
          r = 195 + bS * 50; g = 172 + bS * 48; b = 120 + bS * 42;
        } else if (id === 'venus') {
          var vSw = fbm(lon * 3 + Math.sin(lat * 4), lat * 5);
          r = 215 + vSw * 38; g = 170 + vSw * 45; b = 95 + vSw * 40;
        } else if (id === 'sun') {
          var gran = fbm(lon * 16, lat * 16) * 0.65 + n2 * 0.35;
          r = 255; g = 135 + gran * 115; b = 15 + gran * 95;
          if (gran < 0.26) { r = 110; g = 35; b = 5; } // Солнечные пятна
        } else {
          r = id === 'uranus' ? 120 + n1 * 45 : 48 + n1 * 45;
          g = id === 'uranus' ? 215 + n1 * 35 : 95 + n1 * 55;
          b = 245;
        }
        var shade = id === 'sun' ? 1.0 : Math.max(0.08, Math.min(1.15, (z * 0.85 - nx * 0.42 + 0.25)));
        d[idx] = Math.max(0, Math.min(255, r * shade));
        d[idx + 1] = Math.max(0, Math.min(255, g * shade));
        d[idx + 2] = Math.max(0, Math.min(255, b * shade));
        d[idx + 3] = 255;
      }
    }
    cxT.putImageData(img, 0, 0);
    PLANET_TEX[id] = cvT;
    return cvT;
  }
  function drawPlanetDetail(c, id, sx, sy, rad, t, bass) {
    if (rad < 1.5) {
      c.fillStyle = id === 'mars' ? '#ff7b54' : (id === 'jupiter' ? '#ffe5b8' : (id === 'saturn' ? '#ffd98e' : '#ffffff'));
      c.beginPath(); c.arc(sx, sy, Math.max(1.4, rad), 0, Math.PI * 2); c.fill();
      return;
    }
    c.save(); c.translate(sx, sy);
    if (id === 'sun') {
      var corG = c.createRadialGradient(0, 0, rad * 0.88, 0, 0, rad * (2.2 + bass * 0.35));
      corG.addColorStop(0, 'rgba(255, 225, 120, 0.85)'); corG.addColorStop(0.38, 'rgba(255, 120, 20, 0.32)'); corG.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = corG; c.beginPath(); c.arc(0, 0, rad * 2.3, 0, Math.PI * 2); c.fill();
    }
    if (id === 'saturn') {
      c.save(); c.rotate(-0.46);
      c.strokeStyle = 'rgba(225, 200, 150, 0.82)'; c.lineWidth = Math.max(1.5, rad * 0.36);
      c.beginPath(); c.ellipse(0, 0, rad * 2.3, rad * 0.64, 0, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(12, 10, 8, 0.88)'; c.lineWidth = Math.max(0.8, rad * 0.065);
      c.beginPath(); c.ellipse(0, 0, rad * 2.02, rad * 0.55, 0, 0, Math.PI * 2); c.stroke();
      c.restore();
    }
    var tex = getPlanetTexture(id);
    c.drawImage(tex, -rad, -rad, rad * 2, rad * 2);
    c.restore();
    if (id === 'jupiter' && rad > 4) {
      for (var m = 1; m <= 4; m++) {
        var mx = sx + Math.sin(t * (0.8 / m) + m * 1.5) * rad * (1.4 + m * 0.55);
        c.fillStyle = '#fff5e0'; c.beginPath(); c.arc(mx, sy - mx * 0.08 + sx * 0.08, Math.max(1.4, rad * 0.075), 0, Math.PI * 2); c.fill();
      }
    }
  }
  function hexToHue(hex) {
    var m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '');
    if (!m) return 195;
    var r = parseInt(m.slice(1, 2).pop(), 16) / 255, g = parseInt(m.slice(2, 3).pop(), 16) / 255, b = parseInt(m.slice(3, 4).pop(), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0;
    if (d !== 0) { h = max === r ? ((g - b) / d) % 6 : (max === g ? (b - r) / d + 2 : (r - g) / d + 4); h = Math.round(h * 60); if (h < 0) h += 360; }
    return h;
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return new Array(Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255));
  }

  function spawnSpark(x, y, hue, isTip, vxIn, vyIn, spreadMul) { var k=cfg.sparkPower||1, m=spreadMul||1; if (sparks.length > Math.round(220*Math.max(0.5,k))) sparks.shift(); var a = Math.random() * Math.PI * 2, sp = (isTip ? (0.12 + Math.random() * 0.35) : (0.25 + Math.random() * 0.7)) * (0.65 + k * 0.35) * m; sparks.push({ x: x, y: y, vx: (vxIn || 0) * (0.2 + k * 0.1) + Math.cos(a) * sp, vy: (vyIn || 0) * (0.2 + k * 0.1) + Math.sin(a) * sp, life: 1.0, decay: (isTip ? 0.045 : 0.055) / Math.max(0.45, 0.65 + k * 0.35), hue: hue, sz: (isTip ? 1.15 : 1.45) * (0.7 + k * 0.3) }); }
  function spawnSmoke(x, y, hue, r0) { if (smokeTrails.length > 140) smokeTrails.shift(); smokeTrails.push({ x: x, y: y, vx: (Math.random() - 0.5) * 0.18, vy: -0.08 - Math.random() * 0.14, life: 1.0, hue: hue, r: Math.max(2, r0) }); }
  function spawnSteam(x, y, hue, r0) { var stK=cfg.steamPower||1; if (stK<=0.02) return; if (steamClouds.length > Math.round(130*Math.max(0.5,stK))) steamClouds.shift(); steamClouds.push({ x: x + (Math.random() - 0.5) * 8 * DPR * (0.6+stK*0.4), y: y, vx: (Math.random() - 0.5) * 0.35 * (0.7+stK*0.3), vy: (-0.45 - Math.random() * 0.55) * (0.75+stK*0.3), life: 1.0, hue: hue, r: Math.max(3, r0 * (0.55 + stK * 0.55)), vis: Math.min(2.2, stK) }); }
  function spawnSplash(x, y, hue, vx, vy) { if (waterDrops.length > 160) waterDrops.shift(); waterDrops.push({ x: x, y: y, vx: vx, vy: vy, hue: hue, sz: 1.1 + Math.random() * 1.1, life: 1.0 }); }
  function spawnWaveRing(x, y, rx0, hue, vxPush) { if (waveRings.length > 48) waveRings.shift(); waveRings.push({ x: x, y: y, rx: Math.max(3, rx0), ry: Math.max(1, rx0 * 0.22), vx: vxPush * 0.4, life: 1.0, hue: hue }); }

  var PEAKS = new Array(new Array(-1,-1,-1),new Array(1,-1,-1),new Array(1,1,-1),new Array(-1,1,-1),new Array(-1,-1,1),new Array(1,-1,1),new Array(1,1,1),new Array(-1,1,1));
  var SIDE_HUES = new Array(8, 48, 138), prevTipPos = new Array(null,null,null,null,null,null,null,null), tipWet = new Array(0,0,0,0,0,0,0,0), TRIS = new Array();
  for (var pIdx = 0; pIdx < 8; pIdx++) {
    var pk = PEAKS.slice(pIdx, pIdx + 1).pop(), sx = pk.slice(0, 1).pop(), sy = pk.slice(1, 2).pop(), sz = pk.slice(2, 3).pop();
    var tip = new Array(sx * 1.58, sy * 1.58, sz * 1.58), fcX = new Array(sx * 0.88, 0, 0), fcY = new Array(0, sy * 0.88, 0), fcZ = new Array(0, 0, sz * 0.88);
    var edXY = new Array(sx * 0.94, sy * 0.94, 0), edYZ = new Array(0, sy * 0.94, sz * 0.94), edXZ = new Array(sx * 0.94, 0, sz * 0.94), isFourth = (pIdx === 3 || pIdx === 5);
    TRIS.push({ a: tip, b: fcX, c: edXY, col: pIdx, faceIdx: 0, rainCorner: isFourth }, { a: tip, b: edXY, c: fcY, col: pIdx, faceIdx: 1, rainCorner: isFourth }, { a: tip, b: fcY, c: edYZ, col: pIdx, faceIdx: 1, rainCorner: isFourth }, { a: tip, b: edYZ, c: fcZ, col: pIdx, faceIdx: 2, rainCorner: isFourth }, { a: tip, b: fcZ, c: edXZ, col: pIdx, faceIdx: 2, rainCorner: isFourth }, { a: tip, b: edXZ, c: fcX, col: pIdx, faceIdx: 0, rainCorner: isFourth });
  }

  function rotPt(v, cxA, sxA, cyA, syA, czA, szA, cx, cy, sc) {
    var x = v.slice(0, 1).pop(), y = v.slice(1, 2).pop(), z = v.slice(2, 3).pop();
    var y1 = y * cxA - z * sxA, z1 = y * sxA + z * cxA, x2 = x * cyA + z1 * syA, z2 = -x * syA + z1 * cyA;
    var x3 = x2 * czA - y1 * szA, y3 = x2 * szA + y1 * czA, f = 16.0 / (16.0 + z2);
    return { x: cx + x3 * sc * f, y: cy + y3 * sc * f, z: z2 };
  }

  var GRID_N = 96, waterY = new Array(), waterV = new Array();
  for (var g = 0; g < GRID_N; g++) { waterY.push(0); waterV.push(0); }
  function stepWaterField() {
    for (var i = 1; i < GRID_N - 1; i++) { var prevY = waterY.slice(i - 1, i).pop() || 0, nextY = waterY.slice(i + 1, i + 2).pop() || 0, curY = waterY.slice(i, i + 1).pop() || 0, curV = waterV.slice(i, i + 1).pop() || 0; waterV.splice(i, 1, (curV + ((prevY + nextY) * 0.5 - curY) * 0.28) * 0.965); }
    for (var j = 1; j < GRID_N - 1; j++) waterY.splice(j, 1, ((waterY.slice(j, j + 1).pop() || 0) + (waterV.slice(j, j + 1).pop() || 0)) * 0.99);
  }
  function getWaterOffsetAtX(x, w) { var idx = Math.max(1, Math.min(GRID_N - 2, Math.floor((x / Math.max(1, w)) * GRID_N))); return { dy: waterY.slice(idx, idx + 1).pop() || 0, vx: ((waterY.slice(idx + 1, idx + 2).pop() || 0) - (waterY.slice(idx - 1, idx).pop() || 0)) * 0.5 }; }
  function disturbWater(x, w, impulseY, pushX) { var center = Math.floor((x / Math.max(1, w)) * GRID_N); for (var k = -4; k <= 4; k++) { var idx = center + k; if (idx < 1 || idx >= GRID_N - 1) continue; var falloff = Math.exp(-(k * k) / 4.5); waterV.splice(idx, 1, (waterV.slice(idx, idx + 1).pop() || 0) + impulseY * falloff + (k * pushX * 0.08 * falloff)); } }

  function paintCrystalTri(c, item, isRefl, bass) {
    var pa = item.pa, pb = item.pb, pc = item.pc, wet = tipWet.slice(item.col, item.col + 1).pop() || 0;
    var baseHue = (cfg.cubeColorMode === 'custom') ? ((cfg.cubeCustomHue + item.faceIdx * 38) % 360) : (SIDE_HUES.slice(item.faceIdx % 3, (item.faceIdx % 3) + 1).pop() || 8);
    var rgb = hslToRgb(baseHue, 96, 56 + wet * 10), r = rgb.slice(0, 1).pop(), g = rgb.slice(1, 2).pop(), b = rgb.slice(2, 3).pop();
    var midX = (pb.x + pc.x) * 0.5, midY = (pb.y + pc.y) * 0.5;
    var ctrlABx = (pa.x + pb.x) * 0.5 + (midX - (pa.x + pb.x) * 0.5) * 0.58, ctrlABy = (pa.y + pb.y) * 0.5 + (midY - (pa.y + pb.y) * 0.5) * 0.58;
    var ctrlACx = (pa.x + pc.x) * 0.5 + (midX - (pa.x + pc.x) * 0.5) * 0.58, ctrlACy = (pa.y + pc.y) * 0.5 + (midY - (pa.y + pc.y) * 0.5) * 0.58;
    var grad = c.createLinearGradient(midX, midY, pa.x, pa.y), tipAlpha = isRefl ? 0.52 : Math.min(0.99, 0.94 + bass * 0.06);
    grad.addColorStop(0.0, 'rgba(' + r + ',' + g + ',' + b + ',0.0)'); grad.addColorStop(0.32, 'rgba(' + r + ',' + g + ',' + b + ',' + (tipAlpha * 0.14).toFixed(2) + ')');
    if (wet > 0.15) grad.addColorStop(0.76, 'rgba(210,245,255,' + (wet * 0.35).toFixed(2) + ')');
    if (item.rainCorner && cfg.cubeColorMode === 'google') { grad.addColorStop(0.55, 'rgba(234,67,53,' + (tipAlpha * 0.45).toFixed(2) + ')'); grad.addColorStop(0.78, 'rgba(251,188,5,' + (tipAlpha * 0.78).toFixed(2) + ')'); grad.addColorStop(1.0, 'rgba(52,168,83,' + tipAlpha.toFixed(2) + ')'); }
    else { grad.addColorStop(0.68, 'rgba(' + r + ',' + g + ',' + b + ',' + (tipAlpha * 0.62).toFixed(2) + ')'); grad.addColorStop(1.0, 'rgba(' + r + ',' + g + ',' + b + ',' + tipAlpha.toFixed(2) + ')'); }
    c.fillStyle = grad; c.beginPath(); c.moveTo(pa.x, pa.y); c.quadraticCurveTo(ctrlABx, ctrlABy, pb.x, pb.y); c.lineTo(pc.x, pc.y); c.quadraticCurveTo(ctrlACx, ctrlACy, pa.x, pa.y); c.closePath(); c.fill();
    var edgeGrad = c.createLinearGradient(midX, midY, pa.x, pa.y);
    edgeGrad.addColorStop(0.0, 'rgba(' + r + ',' + g + ',' + b + ',0.0)'); edgeGrad.addColorStop(0.55, 'rgba(' + r + ',' + g + ',' + b + ',' + (tipAlpha * 0.32 + wet * 0.25).toFixed(2) + ')'); edgeGrad.addColorStop(1.0, 'rgba(255,255,255,' + (tipAlpha * 0.78).toFixed(2) + ')');
    c.strokeStyle = edgeGrad; c.lineWidth = (0.85 + wet * 0.55) * DPR; c.beginPath(); c.moveTo(pb.x, pb.y); c.quadraticCurveTo(ctrlABx, ctrlABy, pa.x, pa.y); c.quadraticCurveTo(ctrlACx, ctrlACy, pc.x, pc.y); c.stroke();
  }

  function drawStarCube(c, cx, cy, R, t, bass, isRefl, horY) {
    var topBlend = Math.max(0, Math.min(1, cfg.flyZ * 0.75 + Math.max(0, -cfg.camPitch) * 0.8));
    var ax = t * 0.48 + topBlend * 1.15, ay = t * 0.72, az = t * 0.28;
    var cxA = Math.cos(ax), sxA = Math.sin(ax), cyA = Math.cos(ay), syA = Math.sin(ay), czA = Math.cos(az), szA = Math.sin(az);
    var projList = new Array(), mA = (cfg.cubeStyle === '3cm') ? (1.35 / 1.58) : 1.0;
    for (var i = 0; i < TRIS.length; i++) {
      var tr = TRIS.slice(i, i + 1).pop();
      var pa = rotPt(new Array(tr.a.slice(0, 1).pop() * mA, tr.a.slice(1, 2).pop() * mA, tr.a.slice(2, 3).pop() * mA), cxA, sxA, cyA, syA, czA, szA, cx, cy, R);
      var pb = rotPt(tr.b, cxA, sxA, cyA, syA, czA, szA, cx, cy, R), pc = rotPt(tr.c, cxA, sxA, cyA, syA, czA, szA, cx, cy, R);
      projList.push({ pa: pa, pb: pb, pc: pc, z: (pa.z + pb.z + pc.z) / 3, col: tr.col, faceIdx: tr.faceIdx, rainCorner: tr.rainCorner });
    }
    projList.sort(function (m, n) { return n.z - m.z; });
    for (var k = 0; k < projList.length; k++) if (projList.slice(k, k + 1).pop().z >= 0) paintCrystalTri(c, projList.slice(k, k + 1).pop(), isRefl, bass);
    var coreR = Math.max(4, R * (0.24 + bass * 0.09)), cg = c.createRadialGradient(cx, cy, 0.5, cx, cy, coreR * 1.7);
    cg.addColorStop(0, 'rgba(255,255,255,' + (isRefl ? 0.55 : 1.0) + ')'); cg.addColorStop(0.28, 'rgba(90,210,255,' + (isRefl ? 0.45 : 0.95) + ')'); cg.addColorStop(0.65, 'rgba(40,125,255,' + (isRefl ? 0.22 : 0.48) + ')'); cg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, coreR * 1.7, 0, Math.PI * 2); c.fill();
    for (var k2 = 0; k2 < projList.length; k2++) if (projList.slice(k2, k2 + 1).pop().z < 0) paintCrystalTri(c, projList.slice(k2, k2 + 1).pop(), isRefl, bass);
    var cmPx = Math.max(3, R * 0.14);
    for (var p = 0; p < 8; p++) {
      var pk = PEAKS.slice(p, p + 1).pop(), tipPt = rotPt(new Array(pk.slice(0, 1).pop() * 1.58 * mA, pk.slice(1, 2).pop() * 1.58 * mA, pk.slice(2, 3).pop() * 1.58 * mA), cxA, sxA, cyA, syA, czA, szA, cx, cy, R);
      var sideIdx = Math.floor(t * 2 + p) % 3, tipHue = (cfg.cubeColorMode === 'custom') ? ((cfg.cubeCustomHue + sideIdx * 35) % 360) : (SIDE_HUES.slice(sideIdx, sideIdx + 1).pop() || 8);
      var wState = getWaterOffsetAtX(tipPt.x, W), localSurfY = horY + wState.dy, subDepth = tipPt.y - localSurfY, wetNow = tipWet.slice(p, p + 1).pop() || 0;
      if (!isRefl && topBlend < 0.4) {
        var prev = prevTipPos.slice(p, p + 1).pop(), vx = prev ? (tipPt.x - prev.x) : 0, vy = prev ? (tipPt.y - prev.y) : 0; prevTipPos.splice(p, 1, { x: tipPt.x, y: tipPt.y });
        if (subDepth > 0) {
          var relSpeed = Math.hypot(vx - wState.vx, vy), wedgeWidth = Math.min(R * 0.9, subDepth * 0.75); wetNow = Math.min(1.0, wetNow + 0.18); disturbWater(tipPt.x, W, Math.min(4.5, vy * 0.35 + subDepth * 0.04), vx);
          if (Math.random() < (0.45 + relSpeed * 0.15)) spawnWaveRing(tipPt.x, localSurfY, Math.max(6 * DPR, wedgeWidth * 0.6), tipHue, vx);
          if (Math.random() < (0.55 + relSpeed * 0.2)) spawnSteam(tipPt.x + (Math.random() - 0.5) * wedgeWidth, localSurfY, tipHue, cmPx * (0.5 + subDepth / Math.max(1, R)));
          if (relSpeed > 0.8 && Math.random() < 0.65) spawnSplash(tipPt.x + (Math.random() - 0.5) * wedgeWidth, localSurfY, tipHue, (Math.random() - 0.5) * relSpeed * 1.4 + vx * 0.5, -Math.abs(relSpeed) * (0.8 + Math.random()));
        } else {
          if (wetNow > 0.05) { wetNow = Math.max(0, wetNow - 0.008); if (Math.random() < wetNow * 0.35) spawnSteam(tipPt.x, tipPt.y, tipHue, cmPx * 0.35); if (Math.random() < wetNow * 0.25) spawnSplash(tipPt.x, tipPt.y, tipHue, vx * 0.2, 0.4 + Math.random() * 0.8); }
          var spN=Math.min(4,Math.floor((0.55+bass*0.45)*(cfg.sparkPower||1)+Math.random()));for(var si=0;si<spN;si++)spawnSpark(tipPt.x-vx*Math.random()*2.2,tipPt.y-vy*Math.random()*2.2,tipHue,true,-vx,-vy,1);
          if (Math.random() < 0.42) spawnSmoke(tipPt.x - vx * 1.4, tipPt.y - vy * 1.4, tipHue, cmPx * 0.35);
        }
        tipWet.splice(p, 1, wetNow);
      }
      var radTip = Math.max(2, cmPx * (0.95 + bass * 0.45 + wetNow * 0.35)), tipG = c.createRadialGradient(tipPt.x, tipPt.y, 0.1, tipPt.x, tipPt.y, radTip);
      tipG.addColorStop(0, 'rgba(255,255,255,' + (isRefl ? 0.45 : 0.95) + ')'); tipG.addColorStop(0.35, 'hsla(' + tipHue + ',100%,65%,' + (isRefl ? 0.35 : 0.82) + ')'); tipG.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = tipG; c.beginPath(); c.arc(tipPt.x, tipPt.y, radTip, 0, Math.PI * 2); c.fill();
    }
  }

  function drawPhysicsParticles(c, isRefl, horY) {
    for (var w = waveRings.length - 1; w >= 0; w--) { var wr = waveRings.slice(w, w + 1).pop(); if (!isRefl) { wr.x += wr.vx * DPR; wr.rx += 1.45 * DPR; wr.ry += 0.32 * DPR; wr.life *= 0.945; if (wr.life < 0.04) { waveRings.splice(w, 1); continue; } } c.strokeStyle = 'hsla(' + wr.hue + ',100%,68%,' + (wr.life * (isRefl ? 0.25 : 0.55)).toFixed(2) + ')'; c.lineWidth = (0.6 + wr.life * 0.9) * DPR; c.beginPath(); c.ellipse(wr.x, wr.y, wr.rx, wr.ry, 0, 0, Math.PI * 2); c.stroke(); }
    for (var st = steamClouds.length - 1; st >= 0; st--) { var stm = steamClouds.slice(st, st + 1).pop(); if (!isRefl) { stm.x += stm.vx * DPR; stm.y += stm.vy * DPR; stm.r += 0.42 * DPR; stm.life *= 0.962; if (stm.life < 0.03) { steamClouds.splice(st, 1); continue; } } var py = isRefl ? (horY * 2 + 4 * DPR - stm.y * 0.78) : stm.y, stG = c.createRadialGradient(stm.x, py, 0.1, stm.x, py, Math.max(2, stm.r)); stG.addColorStop(0, 'hsla(' + stm.hue + ',85%,78%,' + Math.min(0.65, stm.life * (isRefl ? 0.10 : 0.22) * (stm.vis||1)).toFixed(3) + ')'); stG.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = stG; c.beginPath(); c.arc(stm.x, py, Math.max(2, stm.r), 0, Math.PI * 2); c.fill(); }
    for (var d = waterDrops.length - 1; d >= 0; d--) { var dr = waterDrops.slice(d, d + 1).pop(); if (!isRefl) { dr.x += dr.vx * DPR; dr.y += dr.vy * DPR; dr.vy += 0.16 * DPR; dr.life *= 0.965; if (dr.y > horY + 6 * DPR || dr.life < 0.04) { waterDrops.splice(d, 1); continue; } } var dy = isRefl ? (horY * 2 + 4 * DPR - dr.y * 0.78) : dr.y; c.fillStyle = 'hsla(' + dr.hue + ',100%,76%,' + (dr.life * (isRefl ? 0.45 : 0.92)).toFixed(2) + ')'; c.beginPath(); c.arc(dr.x, dy, dr.sz * DPR, 0, Math.PI * 2); c.fill(); }
    for (var s = smokeTrails.length - 1; s >= 0; s--) { var sm = smokeTrails.slice(s, s + 1).pop(); if (!isRefl) { sm.x += sm.vx * DPR; sm.y += sm.vy * DPR; sm.r += 0.28 * DPR; sm.life *= 0.945; if (sm.life < 0.03) { smokeTrails.splice(s, 1); continue; } } var smY = isRefl ? (horY * 2 + 4 * DPR - sm.y * 0.78) : sm.y, sg = c.createRadialGradient(sm.x, smY, 0.1, sm.x, smY, Math.max(2, sm.r)); sg.addColorStop(0, 'hsla(' + sm.hue + ',95%,62%,' + (sm.life * (isRefl ? 0.14 : 0.28)).toFixed(3) + ')'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.beginPath(); c.arc(sm.x, smY, Math.max(2, sm.r), 0, Math.PI * 2); c.fill(); }
    for (var i = sparks.length - 1; i >= 0; i--) { var sp = sparks.slice(i, i + 1).pop(); if (!isRefl) { sp.x += sp.vx * DPR; sp.y += sp.vy * DPR; sp.life -= sp.decay; if (sp.life <= 0.01) { sparks.splice(i, 1); continue; } } var spY = isRefl ? (horY * 2 + 4 * DPR - sp.y * 0.78) : sp.y; c.fillStyle = 'hsla(' + sp.hue + ',100%,68%,' + Math.max(0, sp.life * (isRefl ? 0.55 : 1.0)).toFixed(2) + ')'; c.beginPath(); c.arc(sp.x, spY, sp.sz * DPR * (0.4 + sp.life * 0.6), 0, Math.PI * 2); c.fill(); }
  }

  function drawCometRing(c, cx, cy, rx, ry, rotRad, headAng, dirSign, baseHue, isRainbow, bass, t, isRefl) {
    var segs = 42, arcSpan = Math.PI * 1.60; c.save(); c.translate(cx, cy); c.rotate(rotRad);
    for (var s = 0; s < segs; s++) {
      var frac = s / segs, a0 = headAng - dirSign * arcSpan * (1 - frac), a1 = a0 + dirSign * (arcSpan / segs) * 1.35, hue = isRainbow ? Math.round((baseHue + frac * 240 + t * 22) % 360) : baseHue;
      c.strokeStyle = 'hsla(' + hue + ',100%,64%,' + Math.min(1, Math.pow(frac, 1.9) * (isRefl ? 0.45 : (0.92 + bass * 0.2))).toFixed(2) + ')';
      c.lineWidth = (0.4 + Math.pow(frac, 1.4) * 3.1) * (cfg.ringWidth || 1.0) * DPR; c.beginPath(); if (dirSign > 0) c.ellipse(0, 0, rx, ry, 0, a0, a1); else c.ellipse(0, 0, rx, ry, 0, a1, a0); c.stroke();
    }
    var hx = Math.cos(headAng) * rx, hy = Math.sin(headAng) * ry, cosR = Math.cos(rotRad), sinR = Math.sin(rotRad), hHue = isRainbow ? Math.round((baseHue + 240 + t * 22) % 360) : baseHue, mK = cfg.meteorBass != null ? cfg.meteorBass : 1.2, rSp = cfg.ringSparkSpread != null ? cfg.ringSparkSpread : 1.0;
    var mRad = (2.4 + bass * 5.2 * mK) * (0.7 + (cfg.ringWidth || 1) * 0.3) * DPR;
    var mg = c.createRadialGradient(hx, hy, 0.2, hx, hy, mRad * 2.2); mg.addColorStop(0, 'rgba(255,255,255,0.98)'); mg.addColorStop(0.35, 'hsla(' + hHue + ',100%,68%,0.85)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = mg; c.beginPath(); c.arc(hx, hy, mRad * 2.2, 0, Math.PI * 2); c.fill();
    if (!isRefl && rSp > 0.02) { var cnt = Math.min(6, Math.floor((0.45 + bass * 1.35 * mK) * rSp + Math.random())); for (var q = 0; q < cnt; q++) { var tFrac = Math.pow(Math.random(), 1.4), angS = headAng - dirSign * arcSpan * tFrac, sx0 = Math.cos(angS) * rx, sy0 = Math.sin(angS) * ry, sHue = isRainbow ? Math.round((baseHue + (1 - tFrac) * 240 + t * 22) % 360) : baseHue; spawnSpark(cx + (sx0 * cosR - sy0 * sinR), cy + (sx0 * sinR + sy0 * cosR), sHue, false, 0, 0, 0.7 + rSp * 0.65); } }
    c.restore();
  }

  function drawCosmos(c, t, bass) {
    var fovRad = (70 / Math.max(1, cfg.opticZoom)) * (Math.PI / 180), magLimit = 6.0 + Math.log10(Math.max(1, cfg.opticZoom)) * 2.5, airTurb = Math.max(0, 1 - cfg.flyZ * 0.8);
    if (cfg.opticZoom > 1.8) {
      var denseAlpha = Math.min(0.95, Math.log10(cfg.opticZoom) * 0.45);
      for (var lf = 0; lf < localFieldStars.length; lf++) {
        var ls = localFieldStars.slice(lf, lf + 1).pop();
        var lx = ((ls.nx * 4000 - cfg.camYaw * 600 * Math.sqrt(cfg.opticZoom)) % W + W) % W, ly = ((ls.ny * 4000 + cfg.camPitch * 600 * Math.sqrt(cfg.opticZoom)) % H + H) % H;
        c.fillStyle = ls.col; c.globalAlpha = denseAlpha * (0.55 + 0.45 * Math.sin(t * 2.1 + ls.ph)); c.beginPath(); c.arc(lx, ly, ls.sz * DPR * 0.75, 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = 1;
    }
    for (var s = 0; s < deepStars.length; s++) {
      var st = deepStars.slice(s, s + 1).pop(); if (st.mag > magLimit) continue;
      var pt = projectSky(st.y, st.p, fovRad); if (!pt) continue;
      c.fillStyle = st.col; c.globalAlpha = Math.min(1, (magLimit - st.mag + 0.8) / 4.5) * (0.72 + 0.28 * Math.sin(t * st.spd + st.ph) * airTurb);
      c.beginPath(); c.arc(pt.x, pt.y, Math.max(0.65, (1.4 - st.mag * 0.08) * DPR), 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    var keys = Object.keys(BODIES);
    for (var b = 0; b < keys.length; b++) {
      var id = keys.slice(b, b + 1).pop(); if (id === 'cube') continue;
      var bd = BODIES.valueOf()[id], ptB = projectSky(bd.y, bd.p, fovRad); if (!ptB) continue;
      drawPlanetDetail(c, id, ptB.x, ptB.y, (bd.r / fovRad) * Math.min(W, H) * 0.5, t, bass);
    }
  }

  var centerBtn = null;
  function bindGestures(canvasEl) {
    if (!canvasEl || canvasEl._gBound) return; canvasEl._gBound = true;
    centerBtn = document.createElement('button');
    centerBtn.style.cssText = 'position:fixed;bottom:118px;right:14px;z-index:25;background:rgba(0,0,0,0.42);color:#bfe8ff;border:1px solid rgba(77,215,255,0.45);border-radius:50%;width:44px;height:44px;font-size:20px;display:none;align-items:center;justify-content:center;backdrop-filter:blur(4px);cursor:pointer;';
    centerBtn.textContent = '⌖';
    centerBtn.onclick = function () { var b = BODIES.valueOf()[cfg.activeBody] || BODIES.cube; cfg.targetYaw = b.y; cfg.targetPitch = b.p; };
    document.body.appendChild(centerBtn);

    var lastX = 0, lastY = 0, dragging = false, pinchDist0 = 0, pinchZoom0 = 1;
    canvasEl.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) { dragging = false; var t0 = e.touches.item(0), t1 = e.touches.item(1); pinchDist0 = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY); pinchZoom0 = cfg.targetZoom; }
      else if (e.touches.length === 1) { dragging = true; lastX = e.touches.item(0).clientX; lastY = e.touches.item(0).clientY; }
    }, { passive: true });
    canvasEl.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && pinchDist0 > 10) { var t0 = e.touches.item(0), t1 = e.touches.item(1); cfg.targetZoom = Math.max(1, Math.min(2000, pinchZoom0 * (Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY) / pinchDist0))); }
      else if (e.touches.length === 1 && dragging) { var dx = e.touches.item(0).clientX - lastX, dy = e.touches.item(0).clientY - lastY; lastX = e.touches.item(0).clientX; lastY = e.touches.item(0).clientY; var sens = 0.0045 / Math.sqrt(Math.max(1, cfg.opticZoom)); cfg.targetYaw = wrapAngle(cfg.targetYaw - dx * sens); cfg.targetPitch = Math.max(-1.45, Math.min(1.45, cfg.targetPitch + dy * sens)); }
    }, { passive: true });
    canvasEl.addEventListener('touchend', function () { dragging = false; pinchDist0 = 0; });
  }

  window.Logo3DEngine = {
    params: cfg, bodies: BODIES,
    setColor: function (mode, hex) { cfg.ringMode = mode; if (hex) cfg.ringHue = hexToHue(hex); },
    setCubeColor: function (mode, hex) { cfg.cubeColorMode = mode; if (hex) cfg.cubeCustomHue = hexToHue(hex); },
    goTo: function (bodyId) { var b = BODIES.valueOf()[bodyId] || BODIES.cube; cfg.activeBody = bodyId; cfg.targetYaw = b.y; cfg.targetPitch = b.p; cfg.targetZoom = b.z; cfg.targetFly = b.fly; },
    init: function (canvasEl) { cv = canvasEl; if (!cv) return; ctx = cv.getContext('2d'); DPR = Math.min(3, window.devicePixelRatio || 1); W = Math.max(320, cv.clientWidth || innerWidth) * DPR; H = Math.max(560, cv.clientHeight || innerHeight) * DPR; cv.width = W; cv.height = H; bindGestures(cv); },
    render: function (t, bassIn) {
      if (!ctx || !cv) return;
      var cw = Math.max(320, cv.clientWidth || innerWidth) * DPR, ch = Math.max(560, cv.clientHeight || innerHeight) * DPR;
      if (cv.width !== cw || cv.height !== ch) { cv.width = W = cw; cv.height = H = ch; }
      ctx.clearRect(0, 0, W, H);
      cfg.camYaw += wrapAngle(cfg.targetYaw - cfg.camYaw) * 0.08; cfg.camPitch += (cfg.targetPitch - cfg.camPitch) * 0.08;
      cfg.opticZoom += (cfg.targetZoom - cfg.opticZoom) * 0.08; cfg.flyZ += (cfg.targetFly - cfg.flyZ) * 0.08;
      if (centerBtn) centerBtn.style.display = ((window.X3D_ACTIVE_SCREEN || '3D') === '3D' && (cfg.activeBody !== 'cube' || cfg.opticZoom > 2.5)) ? 'flex' : 'none';
      var bass = cfg.bassReact ? Math.min(3.5, (bassIn || 0) * (cfg.bassPower != null ? cfg.bassPower : 1.0)) : 0;
      stepWaterField(); drawCosmos(ctx, t, bass);
      if (Math.abs(wrapAngle(cfg.camYaw)) < 1.35 && cfg.camPitch < 0.95) {
        var panX = -wrapAngle(cfg.camYaw) * W * 0.65, panY = cfg.camPitch * H * 0.65, flyScale = 1 + cfg.flyZ * 0.85;
        var horY = H * 0.52 + panY + cfg.flyZ * H * 0.18, figR = Math.min(W, H) * 0.175 * cfg.cubeScale * flyScale * (1 + bass * 0.14);
        var cx = W * 0.5 + panX, cy = horY - figR * (0.68 - Math.min(0.45, cfg.flyZ * 0.45));
        var isRain = cfg.ringMode === 'rainbow', baseH = cfg.ringHue, coreHue = isRain ? Math.round((t * 18) % 360) : baseH;
        drawStarCube(ctx, cx, cy, figR, t, bass, false, horY);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var rx = W * 0.44 * cfg.cubeScale * flyScale * (1 + bass * 0.10), ry = W * 0.135 * cfg.cubeScale * flyScale * (1 + bass * 0.10);
        drawCometRing(ctx, cx, cy, rx, ry, 0.40 + Math.sin(t * 0.22) * 0.16, t * 0.62, 1, baseH, isRain, bass, t, false);
        drawCometRing(ctx, cx, cy, rx, ry, -0.40 + Math.cos(t * 0.19) * 0.16, -t * 0.56 + 2.2, -1, (baseH + 145) % 360, isRain, bass, t, false);
        drawPhysicsParticles(ctx, false, horY); ctx.restore();
        if (horY < H) {
          ctx.save(); ctx.beginPath(); ctx.rect(0, Math.max(0, horY), W, H - Math.max(0, horY)); ctx.clip();
          ctx.save(); ctx.translate(0, horY * 2 + 4 * DPR); ctx.scale(1, -0.78); drawStarCube(ctx, cx, cy, figR, t, bass, true, horY); ctx.restore();
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; drawPhysicsParticles(ctx, true, horY); ctx.restore();
          var oceanH = Math.max(1, H - horY), strips = 48;
          for (var i = 0; i < strips; i++) {
            var p = i / strips, sy = horY + Math.pow(p, 1.35) * oceanH, sh = Math.max(1.5, (oceanH / strips) * (0.6 + p * 2.2));
            var wCell = getWaterOffsetAtX(cx + Math.sin(p * 12) * figR, W), wave = Math.sin(t * (2.6 + bass * 3.5) - p * 26) * (2.5 + p * 16) * (0.45 + bass * 0.85) + wCell.dy * 1.6;
            var shimmer = (0.12 + 0.14 * Math.sin(t * 4.2 + p * 34)) * (1 - p * 0.65) * (0.5 + bass * 0.8);
            var rg = ctx.createRadialGradient(cx + wave, sy, 0.1, cx + wave, sy, Math.max(2, figR * (1.4 + p * 2.5) + Math.abs(wave) * 2.5));
            rg.addColorStop(0, 'hsla(' + coreHue + ',100%,65%,' + shimmer.toFixed(3) + ')'); rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg; ctx.fillRect(0, sy, W, sh);
            if (i % 2 === 0) { ctx.fillStyle = 'rgba(0,0,0,' + (0.28 + 0.22 * Math.cos(t * 3.1 + p * 28)).toFixed(2) + ')'; ctx.fillRect(0, sy, W, sh * 0.52); }
          }
          ctx.restore();
        }
      }
    }
  };
})();
