/* Pollan aquarium: photo or drawing -> swimming fish. Everything stays on the device. */
(function () {
  'use strict';

  /* ---------- language ---------- */
  var lang = 'vi';
  try { var q = new URLSearchParams(location.search).get('lang'); var s = localStorage.getItem('pollan-lang'); lang = (q === 'en' || q === 'vi') ? q : (s === 'en' ? 'en' : 'vi'); } catch (e) {}
  var EN = {
    back: '← Home', title: 'Pollan Aquarium',
    lead: 'Draw a fish on paper, take a photo and drop it into the tank. Tap the water to feed the fish, tap a fish to see its name.',
    release: 'Release', add: 'Add a fish from a photo', save: 'Save tank picture',
    t1h: '1. Draw', t1: 'Draw a fish on white paper with its head facing right. Bold colours look best.',
    t2h: '2. Snap', t2: 'Shoot straight down in good light, with white paper all around the fish.',
    t3h: '3. Drop', t3: 'Name your fish and drop it in. A class tank is seen only by that class\'s teachers and parents. The on-device tank never uploads anything.',
    spawnBtn: 'Add a sea creature', pickTitle: 'Choose a sea creature', pickName: 'Name (optional)', drawBtn: 'Draw a fish', boardTitle: 'Biggest fish in the tank', boardNote: 'Tap the water to drop food. The more a fish eats, the bigger it grows.',
    drawTitle: 'Draw your fish', padHint: 'Draw the fish facing right →', thin: 'Thin', thick: 'Medium', fat: 'Thick', undo: 'Undo', clear: 'Clear',
    classTank: 'Class tank', localNote: 'This tank lives only on this device.', loginLink: 'Log in to open your class tank →', full: 'Full screen',
    newFish: 'Your new fish', busy: 'Working…', modeCut: 'Cut out paper', modeShape: 'Fish frame',
    modeNote: 'Drawing on paper: choose "Cut out paper". Any other photo: choose "Fish frame".',
    flip: 'Flip direction', name: 'Fish name (optional)', cancel: 'Cancel', drop: 'Drop in tank',
    erase: 'Erase', water: 'Water colour:', thDay: 'Day', thSunset: 'Sunset', thNight: 'Night', thMint: 'Mint'
  };
  var VI_TXT = { count: '{n} chú cá', tank: 'Bể cá', fish: 'Cá', saved: 'bo-ca-pollan.png', err: 'Không đọc được ảnh này. Hãy thử ảnh khác.', upErr: 'Chưa thả được cá vào bể lớp. Kiểm tra mạng rồi thử lại.', meals: '{n} lần ăn', noMeals: 'Chưa có cá nào được cho ăn.', empty: 'Hãy vẽ một chú cá trước nhé!' };
  var EN_TXT = { count: '{n} fish', tank: 'Fish tank', fish: 'Fish', saved: 'pollan-aquarium.png', err: 'Could not read this photo. Please try another.', upErr: 'Could not add the fish to the class tank. Check your connection and try again.', meals: '{n} meals', noMeals: 'No fish has been fed yet.', empty: 'Draw a fish first!' };
  VI_TXT.grew = 'Tiến hoá:'; VI_TXT.stages = ['Bé sơ sinh', 'Bé con', 'Nhóc tì', 'Thiếu niên', 'Thanh niên', 'Trưởng thành', 'Dũng sĩ', 'Cao thủ', 'Huyền thoại', 'Vua đại dương'];
  VI_TXT.prog = '{a}/{b} bữa'; VI_TXT.maxed = 'Cấp cao nhất!';
  EN_TXT.grew = 'Evolved:'; EN_TXT.stages = ['Newborn', 'Baby', 'Kid', 'Teen', 'Young', 'Adult', 'Hero', 'Master', 'Legend', 'Ocean King'];
  EN_TXT.prog = '{a}/{b} meals'; EN_TXT.maxed = 'Top level!';
  VI_TXT.pickName = 'Tên (không bắt buộc)'; EN_TXT.pickName = 'Name (optional)';
  VI_TXT.emptyA = 'Bể đang trống!'; VI_TXT.emptyB = 'Bấm “Thêm sinh vật biển” hoặc “Vẽ cá” bên dưới';
  EN_TXT.emptyA = 'The tank is empty!'; EN_TXT.emptyB = 'Tap “Add a sea creature” or “Draw a fish” below';
  var TXT = lang === 'en' ? EN_TXT : VI_TXT;
  /* 10 growth stages: size jumps only at these meal counts. From stage 5 a fish glows,
     from 8 it leaves sparkles, 9 wears a silver crown, 10 (Ocean King) a gold crown and rainbow glow. */
  var STAGE_AT = [0, 3, 8, 15, 25, 40, 60, 90, 130, 200], STAGE_SIZE = [1, 1.12, 1.25, 1.4, 1.55, 1.7, 1.85, 2, 2.2, 2.45];
  var MAX_FED = STAGE_AT[STAGE_AT.length - 1];
  function stageOf(fed) { var s = 0; for (var i = 1; i < STAGE_AT.length; i++) if ((fed || 0) >= STAGE_AT[i]) s = i; return s; }
  if (lang === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'Pollan Aquarium | Pollan Academy';
    document.querySelectorAll('[data-t]').forEach(function (el) { var k = el.getAttribute('data-t'); if (EN[k]) el.textContent = EN[k]; });
  }

  /* ---------- canvas setup ---------- */
  var cv = document.getElementById('tank'), ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  cv.setAttribute('aria-label', TXT.tank);

  var weeds = [], bubbles = [], pellets = [], fish = [], rays = [];
  function resize() {
    var r = cv.getBoundingClientRect();
    W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    weeds = []; scene = null;
    var n = Math.max(4, Math.round(W / 110));
    for (var i = 0; i < n; i++) weeds.push({ x: (i + .5) * W / n + (Math.random() - .5) * 40, h: H * (.18 + Math.random() * .22), ph: Math.random() * 6, c: Math.random() < .5 ? '#2E8B57' : '#3FA266' });
    rays = [0, 1, 2, 3].map(function (i) { return { x: W * (.1 + i * .27), w: 40 + Math.random() * 60, ph: Math.random() * 6 }; });
    fish.forEach(function (f) { sizeFish(f); f.x = Math.min(f.x, W - 20); f.y = Math.min(f.y, H * .8); });
  }

  /* ---------- fish ---------- */
  var SAND = function () { return H - Math.max(26, H * .07); };
  function sizeFish(f) {
    /* every fish starts small and grows in stages (see STAGE_AT) */
    var base = Math.max(46, Math.min(72, W * .12)) * STAGE_SIZE[stageOf(f.fed)];
    var ar = f.img.height / f.img.width;
    f.w = base; f.h = base * ar;
    if (f.h > base * .9) { f.h = base * .9; f.w = f.h / ar; }
  }
  function makeFish(img, name, id, fed, kind) {
    var sprite = shade(sticker(img));
    var f = { img: sprite, rig: rig(sprite), kind: kind || 'swim', name: name || '', id: id || null, fed: fed || 0,
      x: Math.random() * (W || 300), y: 60 + Math.random() * ((H || 300) * .6),
      vx: 0, vy: 0, dir: Math.random() < .5 ? 1 : -1, ph: Math.random() * 6, finPh: Math.random() * 6,
      tx: 0, ty: 0, t: 0, pulse: 0, beat: .3,
      /* personality: every creature swims a little differently */
      cruise: 24 + Math.random() * 36, agility: .7 + Math.random() * .8, kickEvery: 1 + Math.random() * 2.4,
      kick: 0, kickT: Math.random() * 2, jp: Math.random() * 6, zone: Math.random() };
    f.yaw = f.dir > 0 ? 0 : Math.PI; f.depth = Math.random(); f.tdepth = f.depth; f.ds = 1;
    if (f.kind === 'fast') { f.agility *= 1.4; f.kickEvery *= .7; }
    if (f.kind === 'slow' || f.kind === 'upright') { f.kickEvery *= 1.8; f.agility *= .7; }
    sizeFish(f); pickTarget(f);
    return f;
  }
  function pickTarget(f) {
    var hover = Math.random() < .2;          /* sometimes just hang around nearby */
    f.tx = hover ? f.x + (Math.random() - .5) * 80 : 40 + Math.random() * Math.max(40, W - 80);
    f.ty = hover ? f.y + (Math.random() - .5) * 40 : 40 + ((f.zone != null ? f.zone : .5) * .65 + Math.random() * .35) * Math.max(40, SAND() - 80 - f.h);
    f.t = 3 + Math.random() * 5;
    f.tdepth = Math.random();
  }

  /* Rig a drawing automatically: cut it into vertical slices, find the body outline,
     the tail (behind the narrowest point of the back half) and fins (bits sticking out
     above or below the smoothed body). Head is on the right. */
  var NS = 14;
  /* swimming styles: fast hunters, slow cruisers, bottom walkers, pulsing jellies, surface floaters, upright drifters */
  var KIND_SPEED = { fast: 1.7, slow: .55, bottom: .45, jelly: .35, float: .6, upright: .3 };
  var KIND_VY = { bottom: 0, float: 0, jelly: .5, upright: .9, slow: .6 };
  function rig(c) {
    var w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    var top = [], bot = [], i, x, y;
    for (i = 0; i < NS; i++) {
      var x0 = Math.floor(i * w / NS), x1 = Math.max(x0 + 1, Math.floor((i + 1) * w / NS)), t = h, b = -1;
      for (x = x0; x < x1; x++) {
        for (y = 0; y < t; y++) if (d[(y * w + x) * 4 + 3] > 60) { t = y; break; }
        for (y = h - 1; y > b; y--) if (d[(y * w + x) * 4 + 3] > 60) { b = y; break; }
      }
      if (b < t) { t = h / 2; b = h / 2; }
      top.push(t); bot.push(b);
    }
    function med(a, i) { var s = a.slice(Math.max(0, i - 3), i + 4).sort(function (p, q) { return p - q; }); return s[s.length >> 1]; }
    var cTop = [], cBot = [], hgt = [];
    for (i = 0; i < NS; i++) {
      var ct = Math.max(top[i], med(top, i)), cb = Math.min(bot[i], med(bot, i));
      if (ct - top[i] < h * .06) ct = top[i];
      if (bot[i] - cb < h * .06) cb = bot[i];
      if (cb < ct) { ct = top[i]; cb = bot[i]; }
      cTop.push(ct); cBot.push(cb); hgt.push(cb - ct);
    }
    var maxH = Math.max.apply(null, hgt), tail = Math.round(NS * .3), minH = 1e9;
    for (i = 1; i < Math.floor(NS * .55); i++) if (hgt[i] < minH) { minH = hgt[i]; tail = i; }
    if (minH > maxH * .62) tail = Math.round(NS * .3);
    for (i = 0; i < tail; i++) { cTop[i] = top[i]; cBot[i] = bot[i]; }   /* the tail fin swings as one piece */
    return { cTop: cTop, cBot: cBot, tail: tail, sw: w / NS };
  }
  /* starter fish, drawn in code so the tank is never empty */
  function starter(body, belly, fin) {
    var c = document.createElement('canvas'); c.width = 240; c.height = 150;
    var g = c.getContext('2d');
    g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#153F27';
    g.fillStyle = fin;
    g.beginPath(); g.moveTo(70, 75); g.quadraticCurveTo(30, 30, 8, 22); g.quadraticCurveTo(28, 75, 8, 128); g.quadraticCurveTo(30, 120, 70, 75); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(110, 30); g.quadraticCurveTo(140, 2, 175, 30); g.fill(); g.stroke();
    var gr = g.createLinearGradient(0, 25, 0, 125); gr.addColorStop(0, body); gr.addColorStop(1, belly);
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(140, 75, 90, 48, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(21,63,39,.35)'; g.lineWidth = 3;
    g.beginPath(); g.arc(150, 75, 34, -1.1, 1.1); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(194, 62, 12, 0, 7); g.fill();
    g.fillStyle = '#153F27'; g.beginPath(); g.arc(198, 62, 6, 0, 7); g.fill();
    return c;
  }

  /* ---------- storage ---------- */
  var KEY = 'pollan-aquarium';
  function loadSaved() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function writeSaved(list) {
    while (list.length) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); return; } catch (e) { list.shift(); }
    }
    try { localStorage.removeItem(KEY); } catch (e) {}
  }
  function imgFromData(url) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = url; }); }

  var starters = [];
  function addStarters() { /* the tank now starts empty and shows a hint instead */ }
  function oldStarters() {
    starters = [starter('#5DAE72', '#D7EEDD', '#1A7D3D'), starter('#F4A340', '#FFE2A8', '#E0662E'), starter('#5AA9E6', '#D6ECFF', '#2F6FB2')]
      .map(function (c, i) { var f = makeFish(c, ['Pollan', 'Cam', 'Bơ'][i]); f.starter = true; return f; });
    fish = fish.concat(starters);
  }
  function removeStarters() { fish = fish.filter(function (f) { return !f.starter; }); }

  /* ---------- drawing ---------- */
  /* Living animation: the body follows a bending spine. A travelling wave runs from head to tail
     in the picture plane, the tail also sweeps toward/away from the viewer (perspective), the tail
     fin swings harder behind its joint, and fins above/below the body flap on their own rhythm. */
  function drawFish(f, time) {
    var img = f.img, R = f.rig, w = f.w, h = f.h, sy = h / img.height, IH = img.height;
    var ds = .6 + .5 * f.depth; f.ds = ds;
    var pul = 1 + f.pulse * .15;
    var left = Math.cos(f.yaw) < 0, yaw = left ? Math.PI - f.yaw : f.yaw, cyw = Math.cos(yaw), syw = Math.sin(yaw);
    var swim = f.kind !== 'bottom' && f.kind !== 'jelly' && f.kind !== 'upright';
    var amp = swim ? h * (.035 + .085 * f.beat) * (f.kind === 'float' ? .4 : 1) : h * .015;
    var lat = swim ? w * (.04 + .07 * f.beat) : 0;
    var F = w * 3.2, LAM = 5.2, i, j, P = [];
    for (j = 0; j <= NS; j++) {
      var u = j / NS, k = Math.pow(Math.max(0, (.7 - u) / .7), 1.5);
      if (j <= R.tail) k = Math.min(1.5, k * 1.3 + .12);
      var wave = f.ph - u * LAM;
      var xl = (u - .5) * w, yl = Math.sin(wave) * amp * k, zl = Math.cos(wave) * lat * k;
      var X = xl * cyw - zl * syw, Z = xl * syw + zl * cyw, p = F / (F - Z);
      P.push([X * p, yl * p, p]);
    }
    ctx.save();
    ctx.globalAlpha = .55 + .45 * f.depth;
    ctx.translate(f.x, f.y);
    if (f.kind === 'bottom') { ctx.translate(0, -Math.abs(Math.sin(f.ph * .9)) * 2.5); ctx.rotate(Math.sin(f.ph * .9) * .05); }
    ctx.scale((left ? -1 : 1) * ds * pul, ds * pul);
    if (f.kind === 'jelly') { var sq = Math.sin(f.jp); ctx.scale(1 + sq * .07, 1 - sq * .1); }
    else if (f.kind === 'upright') ctx.rotate(Math.sin(f.ph * .35) * .1);
    else ctx.rotate(Math.max(-.35, Math.min(.35, Math.atan2(f.vy, Math.abs(f.vx) + 20) * .8)));
    var finA = f.kind === 'jelly' ? .3 : .22;
    for (i = 0; i < NS; i++) {
      var a = P[i], b = P[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), pm = (a[2] + b[2]) / 2;
      var th = Math.atan2(b[1] - a[1], b[0] - a[0]), sx0 = i * R.sw;
      var ct = R.cTop[i], cb = R.cBot[i];
      ctx.save();
      ctx.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); ctx.rotate(th);
      var dw = Math.max(.4, len) + 1.4, hx = -dw / 2, k2 = sy * pm, y0 = (ct - IH / 2) * k2, y1 = (cb - IH / 2) * k2;
      if (cb > ct) ctx.drawImage(img, sx0, ct, R.sw + .5, cb - ct, hx, y0, dw, y1 - y0);
      if (ct > 0.5) {                                   /* fin above the body */
        var fs = 1 + finA * Math.sin(f.finPh + i * .7), sk = .22 * Math.sin(f.finPh + i * .5);
        ctx.save(); ctx.translate(0, y0); ctx.transform(1, 0, -sk, 1, 0, 0); ctx.scale(1, fs);
        ctx.drawImage(img, sx0, 0, R.sw + .5, ct, hx, -ct * k2, dw, ct * k2 + .8); ctx.restore();
      }
      if (cb < IH - .5) {                               /* fin / legs / tentacles below */
        var fs2 = 1 + finA * Math.sin(f.finPh + i * .7 + Math.PI), sk2 = .22 * Math.sin(f.finPh + i * .5 + 1.5);
        ctx.save(); ctx.translate(0, y1); ctx.transform(1, 0, sk2, 1, 0, 0); ctx.scale(1, fs2);
        ctx.drawImage(img, sx0, cb, R.sw + .5, IH - cb, hx, -.8, dw, (IH - cb) * k2 + .8); ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function drawShadows() {
    var sy = SAND();
    fish.forEach(function (f) {
      var ds = f.ds || 1, up = Math.max(0, Math.min(1, (sy - f.y) / (sy * .9)));
      var r = f.w * ds * (.48 - .22 * up);
      ctx.fillStyle = 'rgba(15,45,70,' + (.26 * (1 - up * .65) * (.45 + .55 * f.depth)).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(f.x, sy + 10 - (1 - f.depth) * 6, r, r * .16, 0, 0, 7); ctx.fill();
    });
  }
  /* rounded look: light from above, darker belly, soft highlight */
  function shade(c) {
    var g = c.getContext('2d'), W2 = c.width, H2 = c.height;
    g.globalCompositeOperation = 'source-atop';
    var gr = g.createLinearGradient(0, 0, 0, H2);
    gr.addColorStop(0, 'rgba(255,255,255,.30)'); gr.addColorStop(.4, 'rgba(255,255,255,0)');
    gr.addColorStop(.6, 'rgba(0,25,55,0)'); gr.addColorStop(1, 'rgba(0,25,55,.34)');
    g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
    var rg = g.createRadialGradient(W2 * .62, H2 * .32, 1, W2 * .62, H2 * .32, Math.max(W2, H2) * .35);
    rg.addColorStop(0, 'rgba(255,255,255,.25)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W2, H2);
    g.globalCompositeOperation = 'source-over';
    return c;
  }

  /* Pollan Lagoon: sunny water, shimmering light, kelp, coral, plankton */
  var scene = null, fx = [];
  /* water colour themes the player can pick */
  var THEMES = {
    day: ['#9BE7EF', '#45B8D2', '#1E78A6', '#155B85', '#F6E3B0', '#E2C688'],
    sunset: ['#FFD6A0', '#F59E8B', '#9B5FA8', '#4B3A80', '#F7D9B5', '#D9A982'],
    night: ['#3A6FB0', '#24508F', '#163A70', '#0C2148', '#C9C2A8', '#9C947A'],
    mint: ['#C8F5DC', '#7FD6B0', '#2F9E86', '#1B6B66', '#F3EBC8', '#D8C99A']
  };
  var theme = 'day';
  try { theme = localStorage.getItem('pollan-tank-theme') || 'day'; } catch (e) {}
  if (!THEMES[theme]) theme = 'day';
  var themeBtns = document.querySelectorAll('[data-theme]');
  function showTheme() { themeBtns.forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-theme') === theme ? 'true' : 'false'); }); }
  themeBtns.forEach(function (b) { b.addEventListener('click', function () { theme = b.getAttribute('data-theme'); showTheme(); try { localStorage.setItem('pollan-tank-theme', theme); } catch (e) {} }); });
  showTheme();
  function buildScene() {
    var sy = SAND(), i;
    scene = { kelp: [], coral: [], plankton: [], dots: [], hills: [] };
    var nk = Math.max(3, Math.round(W / 150));
    for (i = 0; i < nk; i++) scene.kelp.push({ x: (i + .3 + Math.random() * .4) * W / nk, h: H * (.3 + Math.random() * .25), ph: Math.random() * 6, c: ['#2E9E5B', '#5DAE72', '#1A7D3D'][i % 3] });
    var nc = Math.max(2, Math.round(W / 220));
    for (i = 0; i < nc; i++) scene.coral.push({ x: (i + .5) * W / nc + (Math.random() - .5) * 60, s: .7 + Math.random() * .6, c: ['#F2857A', '#F7B05B', '#E86FA0'][i % 3] });
    for (i = 0; i < Math.round(W * H / 9000); i++) scene.plankton.push({ x: Math.random() * W, y: Math.random() * sy, r: .8 + Math.random() * 1.8, ph: Math.random() * 6 });
    for (i = 0; i < Math.round(W / 12); i++) scene.dots.push({ x: Math.random() * W, y: sy + 8 + Math.random() * (H - sy - 10) });
    for (i = 0; i <= 8; i++) scene.hills.push(Math.random());
  }
  function drawScene(time) {
    if (!scene) buildScene();
    var sy = SAND(), i;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    var TH = THEMES[theme] || THEMES.day;
    g.addColorStop(0, TH[0]); g.addColorStop(.3, TH[1]); g.addColorStop(.75, TH[2]); g.addColorStop(1, TH[3]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* sun beams */
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 4; i++) {
      var bx = W * (.15 + i * .25) + Math.sin(time * .3 + i * 2) * 25;
      var bg = ctx.createLinearGradient(0, 0, 0, H * .85);
      bg.addColorStop(0, 'rgba(255,255,240,.16)'); bg.addColorStop(1, 'rgba(255,255,240,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(bx - 18, 0); ctx.lineTo(bx + 30, 0); ctx.lineTo(bx + 120, H * .85); ctx.lineTo(bx + 20, H * .85); ctx.fill();
    }
    /* shimmering caustic lines near the surface */
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (i = 0; i < 6; i++) {
      var y0 = 14 + i * 22;
      ctx.strokeStyle = 'rgba(255,255,255,' + (.18 - i * .025) + ')';
      ctx.beginPath();
      for (var x = -20; x <= W + 20; x += 16) {
        var yy = y0 + Math.sin(x * .025 + time * 1.4 + i) * 5 + Math.sin(x * .061 - time * .9 + i * 3) * 3;
        if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
    /* far hills */
    ctx.fillStyle = 'rgba(16,72,108,.45)';
    ctx.beginPath(); ctx.moveTo(0, H);
    for (i = 0; i <= 8; i++) ctx.lineTo(W * i / 8, sy - 24 - scene.hills[i] * H * .12);
    ctx.lineTo(W, H); ctx.fill();
    /* plankton */
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    scene.plankton.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p.x + Math.sin(time * .5 + p.ph) * 6, p.y + Math.cos(time * .4 + p.ph) * 4, p.r, 0, 7); ctx.fill();
    });
    /* kelp: leaves along a swaying stem */
    scene.kelp.forEach(function (k) {
      var segs = 9, px = k.x, py = sy + 6;
      for (var j = 1; j <= segs; j++) {
        var nx = k.x + Math.sin(time * 1.1 + k.ph + j * .55) * j * 2.6, ny = sy + 6 - k.h * j / segs;
        ctx.strokeStyle = k.c; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(nx, ny); ctx.stroke();
        ctx.fillStyle = k.c;
        ctx.beginPath(); ctx.ellipse(nx + (j % 2 ? 9 : -9), ny + 4, 11 - j * .6, 5, j % 2 ? .5 : -.5, 0, 7); ctx.fill();
        px = nx; py = ny;
      }
    });
    /* coral */
    scene.coral.forEach(function (c) {
      ctx.save(); ctx.translate(c.x, sy + 4); ctx.scale(c.s, c.s);
      ctx.strokeStyle = c.c; ctx.lineWidth = 9; ctx.lineCap = 'round';
      [[-22, -46], [0, -62], [20, -40], [-34, -26], [34, -22]].forEach(function (b) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(b[0] * .3, b[1] * .6, b[0], b[1]); ctx.stroke();
        ctx.fillStyle = c.c; ctx.beginPath(); ctx.arc(b[0], b[1], 7, 0, 7); ctx.fill();
      });
      ctx.restore();
    });
    /* sand */
    var sg = ctx.createLinearGradient(0, sy, 0, H);
    sg.addColorStop(0, TH[4]); sg.addColorStop(1, TH[5]);
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (i = 0; i <= 24; i++) ctx.lineTo(W * i / 24, sy + Math.sin(i * 1.3) * 4 + Math.sin(i * .5) * 3);
    ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = 'rgba(160,120,60,.35)';
    scene.dots.forEach(function (d) { ctx.fillRect(d.x, d.y, 2, 2); });
  }

  /* evolved looks: a soft glow from stage 5, crowns at the top two stages */
  var GLOW = ['', '', '', '', '120,220,255', '140,255,200', '255,200,120', '255,140,220', '200,170,255'];
  function drawGlow(f, t, st) {
    var ds = f.ds || 1, r = Math.max(f.w, f.h) * ds * .85, a = .42 + .12 * Math.sin(t * 2 + (f.ph || 0) * .1);
    var col = st >= 9 ? 'hsla(' + Math.round(t * 70 % 360) + ',95%,70%,' : 'rgba(' + GLOW[st] + ',';
    var g = ctx.createRadialGradient(f.x, f.y, r * .15, f.x, f.y, r);
    g.addColorStop(0, col + a + ')'); g.addColorStop(1, col + '0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill();
  }
  /* fantasy evolution: fairy wings from stage 7 (Hero) that flap as it swims */
  function drawWings(f, t, st) {
    var ds = f.ds || 1, s = Math.cos(f.yaw) < 0 ? -1 : 1, wl = Math.max(22, f.w * ds * .55), flap = Math.sin(t * 7 + (f.ph || 0) * .2);
    var bx = f.x - s * f.w * ds * .05, by = f.y - f.h * ds * .3;
    var col = st >= 9 ? 'hsla(' + Math.round(t * 70 % 360) + ',95%,82%,.9)' : 'rgba(225,245,255,.9)';
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(31,59,43,.55)'; ctx.fillStyle = col;
    [[.95, 1], [.45, .78]].forEach(function (w) {
      ctx.save(); ctx.translate(bx, by); ctx.scale(s, 1); ctx.rotate(w[0] + flap * .4);
      ctx.beginPath(); ctx.ellipse(-wl * .5 * w[1], 0, wl * .55 * w[1], wl * .24 * w[1], 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-wl * .12, 0); ctx.lineTo(-wl * .85 * w[1], 0); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
  function drawCrown(f, t, st) {
    var ds = f.ds || 1, cw = Math.max(16, f.w * ds * .26), ch = cw * .62;
    var x = f.x + Math.cos(f.yaw) * f.w * ds * .12, y = f.y - f.h * ds * .5 - ch * .5 + Math.sin(t * 2.4) * 2;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.7) * .08);
    ctx.beginPath(); ctx.moveTo(-cw / 2, ch / 2); ctx.lineTo(-cw / 2, -ch / 4); ctx.lineTo(-cw / 4, ch / 8); ctx.lineTo(0, -ch / 2); ctx.lineTo(cw / 4, ch / 8); ctx.lineTo(cw / 2, -ch / 4); ctx.lineTo(cw / 2, ch / 2); ctx.closePath();
    ctx.fillStyle = st >= 9 ? '#FFD447' : '#DDE5EC'; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = 2.2; ctx.strokeStyle = '#1F3B2B'; ctx.stroke();
    ctx.fillStyle = st >= 9 ? '#E8476A' : '#5AA9E6'; ctx.beginPath(); ctx.arc(0, ch * .2, cw * .09, 0, 7); ctx.fill();
    ctx.restore();
  }
  /* friendly hint while the tank has no creatures */
  function drawEmptyHint(t) {
    var a = TXT.emptyA, b = TXT.emptyB, fs = Math.max(13, Math.min(17, W / 30));
    ctx.save();
    ctx.font = '700 ' + Math.round(fs * 1.35) + 'px "Bricolage Grotesque","Be Vietnam Pro",sans-serif';
    var wa = ctx.measureText(a).width;
    ctx.font = '500 ' + Math.round(fs) + 'px "Be Vietnam Pro",sans-serif';
    var wb = Math.min(ctx.measureText(b).width, W - 64);
    var bw = Math.max(wa, wb) + 40, bh = fs * 4.2, x = W / 2 - bw / 2, y = H * .4 - bh / 2 + Math.sin(t * 1.6) * 4, r = 18;
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.shadowColor = 'rgba(10,50,80,.25)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + bw, y, x + bw, y + bh, r); ctx.arcTo(x + bw, y + bh, x, y + bh, r); ctx.arcTo(x, y + bh, x, y, r); ctx.arcTo(x, y, x + bw, y, r); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#153F27';
    ctx.font = '700 ' + Math.round(fs * 1.35) + 'px "Bricolage Grotesque","Be Vietnam Pro",sans-serif';
    ctx.fillText(a, W / 2, y + bh * .36);
    ctx.font = '500 ' + Math.round(fs) + 'px "Be Vietnam Pro",sans-serif'; ctx.fillStyle = '#1A7D3D';
    ctx.fillText(b, W / 2, y + bh * .7, W - 64);
    ctx.restore();
  }
  function drawOverlay() {
    bubbles.forEach(function (b) {
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .28, 0, 7); ctx.fill();
    });
    pellets.forEach(function (p) {
      var pg2 = ctx.createRadialGradient(p.x - 1.5, p.y - 1.5, .5, p.x, p.y, 6);
      pg2.addColorStop(0, '#FFF3B0'); pg2.addColorStop(.5, '#F7B733'); pg2.addColorStop(1, '#E0662E');
      ctx.fillStyle = pg2; ctx.beginPath(); ctx.arc(p.x, p.y, 5.5, 0, 7); ctx.fill();
    });
    fx.forEach(function (e) {
      var a = Math.max(0, e.life);
      if (e.type === 'ring') {
        ctx.strokeStyle = 'rgba(255,255,255,' + a * .8 + ')'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(e.x, e.y, (1 - a) * 34 + 4, ((1 - a) * 34 + 4) * .45, 0, 0, 7); ctx.stroke();
      } else if (e.type === 'spark') {
        ctx.fillStyle = 'rgba(255,240,150,' + a + ')';
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot);
        ctx.beginPath();
        for (var k = 0; k < 8; k++) { var rr = k % 2 ? 1.6 : 5; ctx.lineTo(Math.cos(k * Math.PI / 4) * rr * (.6 + a * .6), Math.sin(k * Math.PI / 4) * rr * (.6 + a * .6)); }
        ctx.fill(); ctx.restore();
      } else if (e.type === 'grew') {
        ctx.font = '800 18px "Bricolage Grotesque", sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(21,63,39,' + Math.min(1, a) + ')'; ctx.strokeText(e.text, e.x, e.y);
        ctx.fillStyle = 'rgba(255,230,120,' + Math.min(1, a) + ')'; ctx.fillText(e.text, e.x, e.y);
      } else if (e.type === 'plus') {
        ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
        ctx.font = '700 16px "Bricolage Grotesque", sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('+1', e.x, e.y);
      }
    });
  }
  function stepFx(dt) {
    fx.forEach(function (e) { e.life -= dt * (e.type === 'ring' ? 1.6 : 1.3); e.x += (e.vx || 0) * dt; e.y += (e.vy || 0) * dt; if (e.type === 'spark') e.rot += dt * 4; });
    fx = fx.filter(function (e) { return e.life > 0; });
  }
  function burst(x, y) {
    for (var i = 0; i < 9; i++) { var a = Math.random() * 6.28, s = 30 + Math.random() * 60; fx.push({ type: 'spark', x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, rot: Math.random() * 6 }); }
    fx.push({ type: 'plus', x: x, y: y - 10, vy: -40, life: 1 });
  }
  /* white sticker edge so any drawing reads clearly on the water */
  function sticker(img) {
    var pad = 7, c = document.createElement('canvas');
    c.width = img.width + pad * 2; c.height = img.height + pad * 2;
    var g = c.getContext('2d');
    for (var a = 0; a < 16; a++) g.drawImage(img, pad + Math.cos(a * Math.PI / 8) * 5, pad + Math.sin(a * Math.PI / 8) * 5);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-over'; g.drawImage(img, pad, pad);
    return c;
  }

  /* ---------- feeding makes fish grow ---------- */
  function feed(f) {
    if (f.fed >= MAX_FED) return;
    var before = stageOf(f.fed);
    f.fed++; sizeFish(f); updateBoard(); if (pop.fish === f) showPopInfo(f);
    if (stageOf(f.fed) > before) {
      f.pulse = 1;
      for (var k = 0; k < 3 + stageOf(f.fed); k++) burst(f.x + (Math.random() - .5) * f.w, f.y + (Math.random() - .5) * f.h);
      fx.push({ type: 'grew', x: f.x, y: f.y - f.h / 2 - 10, vy: -26, life: 1.6, text: TXT.grew + ' ' + TXT.stages[stageOf(f.fed)] });
    }
    if (f.cloud) cloud.sb.rpc('feed_fish', { f: f.id }).then(function () {});
    else if (f.id) {
      var list = loadSaved();
      list.forEach(function (s) { if (s.id === f.id) s.fed = f.fed; });
      writeSaved(list);
    }
  }
  function updateBoard() {
    var ol = document.getElementById('board'); if (!ol) return;
    var top = fish.filter(function (f) { return f.fed > 0; }).sort(function (a, b) { return b.fed - a.fed; }).slice(0, 5);
    ol.innerHTML = '';
    if (!top.length) { var li0 = document.createElement('li'); li0.textContent = TXT.noMeals; li0.style.listStyle = 'none'; ol.appendChild(li0); return; }
    top.forEach(function (f) {
      var li = document.createElement('li'), sp = document.createElement('span');
      li.textContent = (f.name || TXT.fish) + ' ';
      sp.textContent = '· ' + TXT.stages[stageOf(f.fed)] + ' · ' + TXT.meals.replace('{n}', f.fed);
      li.appendChild(sp); ol.appendChild(li);
    });
  }

  /* ---------- simulation ---------- */
  var last = 0, running = true;
  function step(dt, time) {
    if (!reduce && Math.random() < dt * 2.2) bubbles.push({ x: Math.random() * W, y: H, r: 2 + Math.random() * 4, v: 30 + Math.random() * 40 });
    bubbles.forEach(function (b) { b.y -= b.v * dt; b.x += Math.sin(b.y * .05) * .3; });
    bubbles = bubbles.filter(function (b) { return b.y > -10; });
    var floor = SAND();
    pellets.forEach(function (p) { if (p.y < floor - 4) p.y += 34 * dt; p.x += Math.sin(time * 2 + p.s) * .25; p.age += dt; });
    pellets = pellets.filter(function (p) { return p.age < 14; });
    stepFx(dt);

    var sight = Math.max(W, H) * .75;
    fish.forEach(function (f) {
      var target = null, best = 1e9, excited = false, tx, ty;
      if (f.kind !== 'float') pellets.forEach(function (p) { var d = Math.hypot(p.x - f.x, p.y - f.y); if (d < best && d < sight) { best = d; target = p; } });
      if (target) { tx = target.x; ty = target.y; excited = true; f.tdepth = .85; }
      else { f.t -= dt; if (f.t <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 24) pickTarget(f); tx = f.tx; ty = f.ty; }
      var hh = f.h * (f.ds || 1);
      if (f.kind === 'bottom') ty = floor - hh * .4;
      if (f.kind === 'float') ty = 26 + hh * .3;
      var dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      /* keep a little personal space */
      fish.forEach(function (o) {
        if (o === f || Math.abs(f.depth - o.depth) > .35) return;
        var ox = f.x - o.x, oy = f.y - o.y, od = Math.hypot(ox, oy) || 1, rr = (f.w * (f.ds || 1) + o.w * (o.ds || 1)) * .42;
        if (od < rr) { var push = (rr - od) / rr * 1.5; ux += ox / od * push; uy += oy / od * push; }
      });
      if (f.x < 30) ux += .8; if (f.x > W - 30) ux -= .8;
      var n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n;
      /* burst-and-glide: short kicks of the tail, then coasting */
      f.kickT -= dt;
      if (f.kickT <= 0) { f.kick = .3 + Math.random() * .35; f.kickT = (excited ? .45 : f.kickEvery) * (.7 + Math.random() * .6); }
      f.kick = Math.max(0, f.kick - dt);
      var thrust = f.kick > 0 ? 1 : 0;
      var maxS = f.cruise * (excited ? 2.3 : 1) * (KIND_SPEED[f.kind] || 1);
      var want = maxS * (.45 + .75 * thrust) * (excited ? 1 : .35 + .65 * Math.min(1, d / 80));
      var acc = (thrust ? 2.2 : .7) * f.agility;
      var vyScale = KIND_VY[f.kind] != null ? KIND_VY[f.kind] : .7;
      f.vx += (ux * want - f.vx) * Math.min(1, dt * acc);
      f.vy += (uy * want * vyScale - f.vy) * Math.min(1, dt * acc);
      if (f.kind === 'jelly') {                         /* pulse upward, then drift down */
        f.jp += dt * 2.2;
        if (Math.sin(f.jp) > .95 && !f.jUp) { f.vy -= excited ? 30 : 20; f.jUp = true; }
        if (Math.sin(f.jp) < 0) f.jUp = false;
        f.vy += 7 * dt;
      }
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.kind === 'bottom' || f.kind === 'float') f.y += (ty - f.y) * Math.min(1, dt * 3);
      f.y = Math.max(hh / 2 + 12, Math.min(floor - hh * .35, f.y));
      f.x = Math.max(-20, Math.min(W + 20, f.x));
      /* smooth turns: the body rotates through the turn, slowing down while it does */
      if (Math.abs(f.vx) > 8 && f.kind !== 'jelly') f.dir = f.vx > 0 ? 1 : -1;
      f.yaw += ((f.dir > 0 ? 0 : Math.PI) - f.yaw) * Math.min(1, dt * 2.4 * f.agility);
      var mid = Math.abs(Math.sin(f.yaw));
      f.vx *= 1 - mid * dt * 2;
      /* tail beat follows effort: faster when kicking, turning or chasing food, slow idle wave otherwise */
      var spd = Math.hypot(f.vx, f.vy) / Math.max(1, f.cruise);
      f.beat += ((thrust ? 1 : .25) * Math.min(1.4, .4 + spd) + mid * .6 - f.beat) * Math.min(1, dt * 4);
      f.ph += dt * (2.2 + 7 * f.beat);
      f.finPh += dt * (3 + 2.5 * f.beat);
      f.depth += (f.tdepth - f.depth) * Math.min(1, dt * .35);
      f.pulse = Math.max(0, f.pulse - dt * 2);
      if (target && Math.hypot(target.x - f.x - f.dir * f.w * f.ds * .35, target.y - f.y) < hh * .55 + 8) {
        pellets.splice(pellets.indexOf(target), 1); f.pulse = 1; burst(f.x + f.dir * f.w * f.ds * .4, f.y); feed(f);
      }
    });
  }
  function frame(ts) {
    if (!running) return;
    var t = ts / 1000, dt = Math.min(.05, last ? t - last : 0); last = t;
    step(dt, t);
    drawScene(t);
    drawShadows();
    fish.slice().sort(function (a, b) { return a.depth - b.depth; }).forEach(function (f) {
      var st = stageOf(f.fed);
      if (st >= 4) drawGlow(f, t, st);
      if (st >= 6) drawWings(f, t, st);
      drawFish(f, t);
      if (st >= 8) drawCrown(f, t, st);
      if (st >= 7 && !reduce && Math.random() < dt * 5) {
        fx.push({ type: 'spark', x: f.x - Math.cos(f.yaw) * f.w * (f.ds || 1) * .45, y: f.y + (Math.random() - .5) * f.h * .4, vx: (Math.random() - .5) * 20, vy: -10 - Math.random() * 15, life: .8, rot: 0 });
      }
    });
    drawOverlay();
    if (!fish.length) drawEmptyHint(t);
    if (pop.fish) placePop();
    requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden; last = 0;
    if (running) requestAnimationFrame(frame);
  });

  /* ---------- tap: feed or inspect ---------- */
  var pop = document.getElementById('pop'), popName = document.getElementById('pop-name');
  function placePop() {
    var f = pop.fish;
    if (fish.indexOf(f) < 0) { hidePop(); return; }
    var x = Math.max(90, Math.min(W - 90, f.x)), y = Math.max(56, f.y - f.h / 2 - 6);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  function hidePop() { pop.hidden = true; pop.fish = null; }
  function showPopInfo(f) {
    var s = stageOf(f.fed), more = s < STAGE_AT.length - 1 ? TXT.prog.replace('{a}', f.fed).replace('{b}', STAGE_AT[s + 1]) : TXT.maxed;
    var sm = document.createElement('small');
    sm.textContent = TXT.stages[s] + ' · ' + more;
    popName.textContent = f.name || TXT.fish; popName.appendChild(sm);
  }
  cv.addEventListener('click', function (e) {
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (var i = fish.length - 1; i >= 0; i--) {
      var f = fish[i];
      if (Math.abs(x - f.x) < f.w * (f.ds || 1) / 2 + 8 && Math.abs(y - f.y) < f.h * (f.ds || 1) / 2 + 8) {
        pop.fish = f; pop.hidden = false; showPopInfo(f); placePop();
        document.getElementById('pop-remove').hidden = f.canDelete === false;
        f.pulse = 1; f.vx += f.dir * 140; return;
      }
    }
    hidePop();
    pellets.push({ x: x, y: Math.min(y, SAND() - 6), s: Math.random() * 6, age: 0 });
    fx.push({ type: 'ring', x: x, y: y, life: 1 });
  });
  document.getElementById('pop-remove').addEventListener('click', function () {
    var f = pop.fish; if (!f) return;
    fish.splice(fish.indexOf(f), 1);
    if (f.cloud) cloud.sb.from('aquarium_fish').delete().eq('id', f.id).then(function () {});
    else if (f.id) writeSaved(loadSaved().filter(function (s) { return s.id !== f.id; }));
    hidePop();
    if (!fish.length) addStarters();
    updateCount();
  });
  function updateCount() { document.getElementById('count').textContent = TXT.count.replace('{n}', fish.length); updateBoard(); }

  /* ---------- photo -> fish ---------- */
  var dlg = document.getElementById('dlg'), pv = document.getElementById('pv'), busy = document.getElementById('busy');
  var input = document.getElementById('photo'), nameIn = document.getElementById('fname');
  var srcCanvas = null, result = null, flipped = false;

  function readFile(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(file); }).catch(function () { return viaImg(file); });
    }
    return viaImg(file);
  }
  function viaImg(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), i = new Image();
      i.onload = function () { URL.revokeObjectURL(u); res(i); };
      i.onerror = function () { URL.revokeObjectURL(u); rej(); };
      i.src = u;
    });
  }
  function toCanvas(img, max) {
    var w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  /* Remove the paper: flood-fill from the edges through anything paper-coloured. */
  function cutOut(src) {
    var w = src.width, h = src.height, g = src.getContext('2d');
    var id = g.getImageData(0, 0, w, h), d = id.data, n = w * h;
    var br = 0, bg = 0, bb = 0, cnt = 0, i, p;
    function addB(p) { br += d[p * 4]; bg += d[p * 4 + 1]; bb += d[p * 4 + 2]; cnt++; }
    for (i = 0; i < w; i++) { addB(i); addB((h - 1) * w + i); }
    for (i = 0; i < h; i++) { addB(i * w); addB(i * w + w - 1); }
    br /= cnt; bg /= cnt; bb /= cnt;
    var bl = .299 * br + .587 * bg + .114 * bb;
    function paper(p) {
      var r = d[p * 4], gg = d[p * 4 + 1], b = d[p * 4 + 2];
      var dist = Math.abs(r - br) + Math.abs(gg - bg) + Math.abs(b - bb);
      if (dist < 70) return true;
      var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = .299 * r + .587 * gg + .114 * b;
      return (mx - mn) < 34 && l > bl * .72;            // greyish shadow of the paper
    }
    var removed = new Uint8Array(n), stack = new Int32Array(n), top = 0;
    function push(p) { if (!removed[p] && paper(p)) { removed[p] = 1; stack[top++] = p; } }
    for (i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
    for (i = 0; i < h; i++) { push(i * w); push(i * w + w - 1); }
    while (top) {
      p = stack[--top]; var x = p % w;
      if (x > 0) push(p - 1); if (x < w - 1) push(p + 1);
      if (p >= w) push(p - w); if (p < n - w) push(p + w);
    }
    var kept = 0, rows = new Int32Array(h), cols = new Int32Array(w);
    for (p = 0; p < n; p++) {
      if (removed[p]) { d[p * 4 + 3] = 0; continue; }
      kept++; rows[(p / w) | 0]++; cols[p % w]++;
    }
    var frac = kept / n;
    if (frac < .015 || frac > .92) return null;           // nothing (or everything) left: not a drawing on paper
    /* soften the edge one pixel deep */
    for (p = 0; p < n; p++) {
      if (removed[p]) continue; var xx = p % w;
      if ((xx > 0 && removed[p - 1]) || (xx < w - 1 && removed[p + 1]) || (p >= w && removed[p - w]) || (p < n - w && removed[p + w])) d[p * 4 + 3] = 150;
    }
    g.putImageData(id, 0, 0);
    var minR = Math.max(2, w * .01), minC = Math.max(2, h * .01), y0 = 0, y1 = h - 1, x0 = 0, x1 = w - 1;
    while (y0 < h && rows[y0] < minR) y0++; while (y1 > y0 && rows[y1] < minR) y1--;
    while (x0 < w && cols[x0] < minC) x0++; while (x1 > x0 && cols[x1] < minC) x1--;
    if (x1 - x0 < 10 || y1 - y0 < 10) return null;
    var out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }

  /* Any photo: fill a fish-shaped frame with it. */
  function fishShape(g) {
    g.beginPath();
    g.moveTo(92, 110);
    g.quadraticCurveTo(48, 52, 10, 36); g.quadraticCurveTo(36, 110, 10, 184); g.quadraticCurveTo(48, 168, 92, 110);
    g.closePath();
    g.moveTo(330, 110);
    g.ellipse(205, 110, 125, 82, 0, 0, Math.PI * 2);
  }
  function framed(src) {
    var c = document.createElement('canvas'); c.width = 340; c.height = 220;
    var g = c.getContext('2d');
    g.save(); fishShape(g); g.clip();
    var k = Math.max(330 / src.width, 220 / src.height);
    g.drawImage(src, (340 - src.width * k) / 2 + 10, (220 - src.height * k) / 2, src.width * k, src.height * k);
    g.restore();
    g.lineJoin = 'round';
    fishShape(g); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke();
    fishShape(g); g.lineWidth = 3; g.strokeStyle = '#153F27'; g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(284, 92, 15, 0, 7); g.fill();
    g.lineWidth = 3; g.stroke();
    g.fillStyle = '#153F27'; g.beginPath(); g.arc(289, 92, 7, 0, 7); g.fill();
    return c;
  }

  function mode() { return dlg.querySelector('input[name=mode]:checked').value; }
  function setMode(v) { dlg.querySelector('input[name=mode][value=' + v + ']').checked = true; }
  function build() {
    var src = document.createElement('canvas'); src.width = srcCanvas.width; src.height = srcCanvas.height;
    src.getContext('2d').drawImage(srcCanvas, 0, 0);
    var out = null;
    if (mode() === 'cut') { out = cutOut(src); if (!out) setMode('shape'); }
    if (!out) out = framed(srcCanvas);
    if (flipped) {
      var f = document.createElement('canvas'); f.width = out.width; f.height = out.height;
      var g = f.getContext('2d'); g.translate(f.width, 0); g.scale(-1, 1); g.drawImage(out, 0, 0); out = f;
    }
    result = out;
    pv.width = out.width; pv.height = out.height;
    pv.getContext('2d').drawImage(out, 0, 0);
  }

  input.addEventListener('change', function () {
    var file = input.files && input.files[0]; input.value = '';
    if (!file) return;
    flipped = false; nameIn.value = ''; setMode('cut');
    busy.hidden = false;
    pv.width = 1; pv.height = 1;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    readFile(file).then(function (img) {
      srcCanvas = toCanvas(img, 520);
      if (img.close) img.close();
      setTimeout(function () { build(); busy.hidden = true; }, 30);
    }).catch(function () { dlg.close(); alert(TXT.err); });
  });
  dlg.querySelectorAll('input[name=mode]').forEach(function (r) { r.addEventListener('change', build); });
  document.getElementById('flip').addEventListener('click', function () { flipped = !flipped; build(); });
  document.getElementById('drop').addEventListener('click', function () { if (result) dropFish(result, nameIn.value, this, dlg); });
  function dropFish(result, rawName, btnEl, dlg, kind) {
    kind = kind || 'swim';
    var name = rawName.trim().slice(0, 20), id = 'f' + Date.now();
    if (cloud && cloud.current) {
      var btn = btnEl; btn.disabled = true;
      var data = packImage(result);
      cloud.sb.from('aquarium_fish').insert({ class_id: cloud.current, name: name, image: data, kind: kind }).select('id,name,image,created_by,fed,kind').single()
        .then(function (r) {
          btn.disabled = false;
          if (r.error) { alert(TXT.upErr); return; }
          return imgFromData(r.data.image).then(function (img) {
            removeStarters();
            var f = cloudFish(r.data, img); f.x = 40 + Math.random() * Math.max(10, W - 80); f.y = 44; f.pulse = 1;
            fish.push(f); updateCount(); dlg.close();
          });
        }, function () { btn.disabled = false; alert(TXT.upErr); });
      return;
    }
    var small = toCanvas(result, 260);
    removeStarters();
    var f = makeFish(small, name, id, 0, kind);
    f.x = 40 + Math.random() * Math.max(10, W - 80); f.y = 44; f.pulse = 1;
    fish.push(f);
    var list = loadSaved();
    list.push({ id: id, name: name, kind: kind, img: small.toDataURL('image/png') });
    if (list.length > 24) list = list.slice(-24);
    writeSaved(list);
    if (fish.length > 24) fish.shift();
    updateCount();
    dlg.close();
  }

  /* ---------- draw a fish on the page ---------- */
  var drawDlg = document.getElementById('draw-dlg'), pad = document.getElementById('pad'), pg = pad.getContext('2d');
  var COLORS = ['#1F3B2B', '#E8443A', '#F08A24', '#F2C230', '#5DAE72', '#2FA3D6', '#3A5BD9', '#8E44E8', '#F06BA8', '#8A5A2B', '#FFFFFF'];
  var sw = document.getElementById('swatches'), penColor = COLORS[0], strokes = [], cur = null;
  COLORS.forEach(function (c, i) {
    var l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span');
    r.type = 'radio'; r.name = 'color'; r.value = c; r.checked = i === 0; r.setAttribute('aria-label', c);
    s.style.background = c;
    r.addEventListener('change', function () { penColor = c; setErase(false); });
    l.appendChild(r); l.appendChild(s); sw.appendChild(l);
  });
  function brush() { return +drawDlg.querySelector('input[name=brush]:checked').value; }
  function paintStroke(st) {
    pg.globalCompositeOperation = st.e ? 'destination-out' : 'source-over';
    paintInk(st);
    pg.globalCompositeOperation = 'source-over';
  }
  function paintInk(st) {
    pg.strokeStyle = st.c; pg.fillStyle = st.c; pg.lineWidth = st.w; pg.lineCap = 'round'; pg.lineJoin = 'round';
    if (st.p.length === 1) { pg.beginPath(); pg.arc(st.p[0][0], st.p[0][1], st.w / 2, 0, 7); pg.fill(); return; }
    pg.beginPath(); pg.moveTo(st.p[0][0], st.p[0][1]);
    for (var i = 1; i < st.p.length; i++) pg.lineTo(st.p[i][0], st.p[i][1]);
    pg.stroke();
  }
  function repaint() {
    pg.clearRect(0, 0, pad.width, pad.height);
    strokes.forEach(paintStroke);
    document.getElementById('pad-hint').hidden = strokes.length > 0;
  }
  function padPoint(e) {
    var r = pad.getBoundingClientRect();
    return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height];
  }
  pad.addEventListener('pointerdown', function (e) {
    e.preventDefault(); pad.setPointerCapture(e.pointerId);
    cur = { c: penColor, w: brush() * pad.width / 640 * (erasing ? 1.8 : 1), p: [padPoint(e)], e: erasing }; strokes.push(cur); repaint();
  });
  pad.addEventListener('pointermove', function (e) {
    if (!cur) return;
    var p = padPoint(e), q = cur.p[cur.p.length - 1];
    if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1.5) return;
    cur.p.push(p);
    pg.globalCompositeOperation = cur.e ? 'destination-out' : 'source-over';
    pg.strokeStyle = cur.c; pg.lineWidth = cur.w; pg.lineCap = 'round';
    pg.beginPath(); pg.moveTo(q[0], q[1]); pg.lineTo(p[0], p[1]); pg.stroke();
    pg.globalCompositeOperation = 'source-over';
  });
  /* eraser: rubs out ink; picking a colour switches back to the pen */
  var erasing = false, eraseBtn = document.getElementById('pad-erase');
  function setErase(on) { erasing = on; eraseBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  eraseBtn.addEventListener('click', function () { setErase(!erasing); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { pad.addEventListener(ev, function () { cur = null; }); });
  document.getElementById('pad-undo').addEventListener('click', function () { strokes.pop(); repaint(); });
  document.getElementById('pad-clear').addEventListener('click', function () { strokes = []; repaint(); });
  document.getElementById('draw-open').addEventListener('click', function () {
    strokes = []; repaint(); document.getElementById('dname').value = '';
    if (typeof drawDlg.showModal === 'function') drawDlg.showModal(); else drawDlg.setAttribute('open', '');
  });
  document.getElementById('draw-drop').addEventListener('click', function () {
    if (!strokes.length) { alert(TXT.empty); return; }
    /* crop to what was drawn, with a little room for thick lines */
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    strokes.forEach(function (st) { st.p.forEach(function (p) {
      x0 = Math.min(x0, p[0] - st.w); y0 = Math.min(y0, p[1] - st.w); x1 = Math.max(x1, p[0] + st.w); y1 = Math.max(y1, p[1] + st.w);
    }); });
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0));
    x1 = Math.min(pad.width, Math.ceil(x1)); y1 = Math.min(pad.height, Math.ceil(y1));
    var out = document.createElement('canvas'); out.width = Math.max(20, x1 - x0); out.height = Math.max(12, y1 - y0);
    out.getContext('2d').drawImage(pad, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    dropFish(out, document.getElementById('dname').value, this, drawDlg);
  });

  /* ---------- release a ready-made fish (random colours, shape and pattern) ---------- */
  var FISH_NAMES = lang === 'en'
    ? ['Mango', 'Kiwi', 'Peach', 'Berry', 'Lemon', 'Plum', 'Coco', 'Pepper', 'Mint', 'Bean', 'Pip', 'Sunny']
    : ['Xoài', 'Mít', 'Cam', 'Bơ', 'Ổi', 'Na', 'Mận', 'Dừa', 'Chanh', 'Nho', 'Đào', 'Kiwi'];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function randomFish(o) {
    o = o || {};
    var c = document.createElement('canvas'); c.width = 240; c.height = 170;
    var g = c.getContext('2d'), hue = o.hue != null ? o.hue : Math.floor(rnd(0, 360)), hue2 = o.hue2 != null ? o.hue2 : (hue + rnd(30, 180)) % 360;
    var body = 'hsl(' + hue + ',75%,58%)', belly = 'hsl(' + hue + ',85%,86%)', fin = 'hsl(' + hue2 + ',70%,55%)';
    var rx = o.rx || rnd(72, 96), ry = o.ry || rnd(36, 54), cx = 142, cy = 85;
    g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1F3B2B';
    /* tail: forked or round */
    g.fillStyle = fin; g.beginPath();
    var tx = cx - rx + 8;
    if (o.fork != null ? o.fork : Math.random() < .5) { g.moveTo(tx, cy); g.lineTo(10, cy - ry * .95); g.lineTo(36, cy); g.lineTo(10, cy + ry * .95); }
    else { g.moveTo(tx, cy); g.quadraticCurveTo(0, cy - ry * 1.3, 14, cy); g.quadraticCurveTo(0, cy + ry * 1.3, tx, cy); }
    g.closePath(); g.fill(); g.stroke();
    /* top fin */
    g.beginPath(); g.moveTo(cx - 30, cy - ry + 6); g.quadraticCurveTo(cx - 5, cy - ry - rnd(18, 32), cx + 30, cy - ry + 8); g.fill(); g.stroke();
    /* body */
    var gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, body); gr.addColorStop(1, belly);
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
    /* pattern, clipped to the body */
    g.save(); g.clip();
    var pat = o.pat != null ? o.pat : Math.floor(rnd(0, 3)); g.fillStyle = o.patColor || fin; g.strokeStyle = o.patColor || fin;
    if (pat === 0) { g.lineWidth = 9; for (var s = -1; s <= 1; s++) { g.beginPath(); g.moveTo(cx + s * 34, cy - ry); g.quadraticCurveTo(cx + s * 34 + 10, cy, cx + s * 34, cy + ry); g.stroke(); } }
    else if (pat === 1) { for (var d = 0; d < 7; d++) { g.beginPath(); g.arc(rnd(cx - rx * .6, cx + rx * .5), rnd(cy - ry * .7, cy + ry * .3), rnd(5, 10), 0, 7); g.fill(); } }
    g.restore();
    g.lineWidth = 5; g.strokeStyle = '#1F3B2B'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke();
    /* gill, eye, smile */
    g.lineWidth = 3; g.strokeStyle = 'rgba(31,59,43,.45)'; g.beginPath(); g.arc(cx + rx * .35, cy, ry * .55, -1.1, 1.1); g.stroke();
    var ex = cx + rx * .62, ey = cy - ry * .25;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 11, 0, 7); g.fill();
    g.lineWidth = 2.5; g.strokeStyle = '#1F3B2B'; g.stroke();
    g.fillStyle = '#1F3B2B'; g.beginPath(); g.arc(ex + 3, ey, 5.5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 5, ey - 2.5, 1.8, 0, 7); g.fill();
    g.strokeStyle = '#1F3B2B'; g.lineWidth = 3; g.beginPath(); g.arc(cx + rx * .82, cy + ry * .2, 7, .2, 1.6); g.stroke();
    return c;
  }
  /* ---------- sea creature picker ---------- */
  function seahorse() {
    var c = document.createElement('canvas'); c.width = 150; c.height = 230;
    var g = c.getContext('2d'), hue = Math.floor(rnd(20, 60)) + (Math.random() < .4 ? 250 : 0);
    var gr = g.createLinearGradient(40, 0, 120, 0);
    gr.addColorStop(0, 'hsl(' + hue + ',80%,62%)'); gr.addColorStop(1, 'hsl(' + hue + ',85%,80%)');
    g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 5; g.strokeStyle = '#1F3B2B';
    /* back fin */
    g.fillStyle = 'hsl(' + ((hue + 40) % 360) + ',75%,70%)';
    g.beginPath(); g.moveTo(58, 100); g.quadraticCurveTo(22, 112, 34, 140); g.quadraticCurveTo(48, 132, 60, 128); g.closePath(); g.fill(); g.stroke();
    /* body: head, snout, belly, curled tail */
    g.fillStyle = gr; g.beginPath();
    g.moveTo(70, 42); g.quadraticCurveTo(100, 26, 114, 52); g.lineTo(140, 60); g.lineTo(138, 74); g.lineTo(110, 74);
    g.quadraticCurveTo(98, 92, 102, 114); g.quadraticCurveTo(110, 156, 86, 176);
    g.quadraticCurveTo(66, 196, 74, 212); g.quadraticCurveTo(90, 224, 98, 206); g.quadraticCurveTo(100, 194, 86, 196);
    g.quadraticCurveTo(76, 186, 66, 160); g.quadraticCurveTo(50, 118, 62, 84); g.quadraticCurveTo(60, 58, 70, 42);
    g.closePath(); g.fill(); g.stroke();
    /* crown spikes and belly ridges */
    g.fillStyle = 'hsl(' + hue + ',80%,62%)';
    g.beginPath(); g.moveTo(74, 40); g.lineTo(80, 22); g.lineTo(88, 34); g.lineTo(94, 20); g.lineTo(100, 34); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(31,59,43,.45)';
    for (var r = 0; r < 5; r++) { g.beginPath(); g.moveTo(102 - r * 2, 96 + r * 15); g.lineTo(84 - r * 3, 100 + r * 15); g.stroke(); }
    /* eye */
    g.fillStyle = '#fff'; g.beginPath(); g.arc(98, 52, 10, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#1F3B2B'; g.stroke();
    g.fillStyle = '#1F3B2B'; g.beginPath(); g.arc(101, 52, 5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(103, 50, 1.6, 0, 7); g.fill();
    return c;
  }
  /* ---------- 50 sea creatures, drawn in code in Pollan's own cartoon style ----------
     Side-view creatures face right with a clear tail joint so the body rig can bend them. */
  var INK2 = '#1F3B2B';
  function newArt(w, h) {
    var c = document.createElement('canvas'); c.width = w || 360; c.height = h || 260;
    var g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK2; g.lineWidth = 4.5;
    return [c, g];
  }
  function trimArt(c) {
    var w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return c;
    var o = document.createElement('canvas'); o.width = x1 - x0 + 5; o.height = y1 - y0 + 5;
    o.getContext('2d').drawImage(c, x0 - 2, y0 - 2, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  function smoothPath(g, pts, close) {
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    if (close) g.closePath();
  }
  function blob(g, pts, fill) { g.fillStyle = fill; g.beginPath(); smoothPath(g, pts, true); g.fill(); g.stroke(); }
  function eyeAt(g, x, y, r) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK2; g.stroke();
    g.fillStyle = INK2; g.beginPath(); g.arc(x + r * .25, y, r * .55, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * .45, y - r * .3, r * .2, 0, 7); g.fill();
    g.lineWidth = 4.5;
  }

  /* one flexible builder for fish, sharks and whales */
  function fishArt(S) {
    var a = newArt(), c = a[0], g = a[1];
    var L = S.L || 200, Ht = S.H || 80, p = S.p || 1, q = S.q || .6, top = S.top || .52;
    var x0 = 95, cy = 130, T = (S.ts || .75) * Ht, fin = S.fin || S.c1;
    var mx = Math.pow(p / (p + q), p) * Math.pow(q / (p + q), q);
    function th(u) { return Ht * (.14 * Math.sqrt(Math.max(0, 1 - u)) + .86 * Math.pow(u, p) * Math.pow(1 - u, q) / mx); }
    function X(u) { return x0 + u * L; }
    function TY(u) { return cy - th(u) * top; }
    function BY(u) { return cy + th(u) * (1 - top); }
    var s = Math.max(5, th(0) * .5);
    /* tail */
    var tt = S.tail || 'fork', ax = x0 + 8;
    if (tt !== 'none') {
      g.fillStyle = S.tailC || fin; g.beginPath();
      if (tt === 'fork') { g.moveTo(ax, cy - s); g.quadraticCurveTo(x0 - T * .4, cy - T * .5, x0 - T * .95, cy - T * .85); g.quadraticCurveTo(x0 - T * .5, cy, x0 - T * .95, cy + T * .85); g.quadraticCurveTo(x0 - T * .4, cy + T * .5, ax, cy + s); }
      else if (tt === 'crescent') { g.moveTo(ax, cy - s); g.quadraticCurveTo(x0 - T * .2, cy - T * .4, x0 - T * .75, cy - T * 1.05); g.quadraticCurveTo(x0 - T * .3, cy, x0 - T * .75, cy + T * 1.05); g.quadraticCurveTo(x0 - T * .2, cy + T * .4, ax, cy + s); }
      else if (tt === 'round') { g.moveTo(ax, cy - s); g.bezierCurveTo(x0 - T * .6, cy - T * 1.1, x0 - T * 1.2, cy - T * .5, x0 - T, cy); g.bezierCurveTo(x0 - T * 1.2, cy + T * .5, x0 - T * .6, cy + T * 1.1, ax, cy + s); }
      else if (tt === 'shark') { g.moveTo(ax, cy - s); g.quadraticCurveTo(x0 - T * .3, cy - T * .5, x0 - T * .9, cy - T * 1.15); g.quadraticCurveTo(x0 - T * .45, cy - T * .1, x0 - T * .35, cy + T * .05); g.quadraticCurveTo(x0 - T * .45, cy + T * .35, x0 - T * .55, cy + T * .6); g.quadraticCurveTo(x0 - T * .1, cy + T * .3, ax, cy + s); }
      else if (tt === 'fluke') { g.moveTo(ax, cy - s); g.quadraticCurveTo(x0 - T * .3, cy - T * .25, x0 - T * .85, cy - T * .55); g.quadraticCurveTo(x0 - T * .45, cy, x0 - T * .85, cy + T * .55); g.quadraticCurveTo(x0 - T * .3, cy + T * .25, ax, cy + s); }
      else { g.moveTo(ax, cy - s); g.lineTo(x0 - T, cy - T * .9); g.quadraticCurveTo(x0 - T * 1.25, cy, x0 - T, cy + T * .9); g.lineTo(ax, cy + s); }
      g.closePath(); g.fill(); g.stroke();
    }
    /* fins behind the body */
    function vfin(type, up, col) {
      if (!type) return;
      var E = up ? TY : BY, sg = up ? -1 : 1, A, B, h2, pts;
      if (type === 'spiky') {
        g.fillStyle = col;
        for (var k = 0; k < 8; k++) { var u = .3 + k * .06, bx = X(u), by = E(u) + 4 * -sg, hh = Ht * (.95 - k * .07);
          g.beginPath(); g.moveTo(bx - 5, by); g.lineTo(bx - 10, by + sg * hh); g.lineTo(bx + 5, by); g.closePath(); g.fill(); g.stroke(); }
        return;
      }
      if (type === 'low') { A = .35; B = .72; h2 = Ht * .28; pts = [[X(B), E(B) - sg * 4], [X(B - .06), E(B - .06) + sg * h2 * .7], [X(A + .08), E(A + .08) + sg * h2], [X(A), E(A) - sg * 4]]; }
      else if (type === 'tall') { A = .3; B = .62; h2 = Ht * .8; pts = [[X(B), E(B) - sg * 4], [X(B - .1), E(B - .1) + sg * h2 * .6], [X(A - .14), E(A) + sg * h2], [X(A - .02), E(A) + sg * h2 * .3], [X(A), E(A) - sg * 4]]; }
      else if (type === 'shark') { A = .42; B = .62; h2 = Ht * (up ? .62 : .3); pts = [[X(B), E(B) - sg * 4], [X(B - .07), E(B - .07) + sg * h2 * .5], [X(A - .05), E(A) + sg * h2], [X(A + .02), E(A + .02) + sg * h2 * .3], [X(A), E(A) - sg * 4]]; }
      else if (type === 'sail') { A = .15; B = .82; h2 = Ht * 1.1; pts = [[X(B), E(B) - sg * 4], [X(B - .05), E(B) + sg * h2 * .9], [X(.5), E(.5) + sg * h2], [X(A + .05), E(A) + sg * h2 * .5], [X(A), E(A) - sg * 4]]; }
      else { A = .06; B = .82; h2 = Ht * .22; pts = [[X(B), E(B) - sg * 4], [X(B - .05), E(B - .05) + sg * h2], [X(.4), E(.4) + sg * h2], [X(A), E(A) + sg * h2 * .6], [X(A - .02), E(A) - sg * 4]]; }
      blob(g, pts, col);
    }
    vfin(S.dorsal, true, S.finC || fin); vfin(S.anal, false, S.finC || fin);
    if (S.beak) blob(g, [[X(.93), cy - Ht * .02], [X(1) + L * .1, cy - Ht * .02], [X(1) + L * .11, cy + Ht * .12], [X(.93), cy + Ht * .16]], S.c1);
    /* body */
    var up = [], dn = [], i;
    for (i = 0; i <= 22; i++) { var u2 = i / 22; up.push([X(u2), TY(u2)]); dn.push([X(u2), BY(u2)]); }
    var pts = up.concat(dn.reverse());
    function bodyPath() { g.beginPath(); smoothPath(g, pts, true); }
    var gr = g.createLinearGradient(0, cy - Ht * top, 0, cy + Ht * (1 - top));
    gr.addColorStop(0, S.c1); gr.addColorStop(S.split || .55, S.c1); gr.addColorStop(Math.min(1, (S.split || .55) + .15), S.c2 || S.c1); gr.addColorStop(1, S.c2 || S.c1);
    bodyPath(); g.fillStyle = gr; g.fill();
    /* patterns, clipped to the body */
    g.save(); bodyPath(); g.clip();
    var pc = S.pc || INK2, pats = [].concat(S.pat || []);
    pats.forEach(function (pt) {
      g.fillStyle = pc; g.strokeStyle = pc;
      if (pt === 'bands') (S.bands || [.75, .45, .15]).forEach(function (u) { var w = Ht * .2; g.fillStyle = S.bandC || '#fff'; g.fillRect(X(u) - w / 2, 0, w, 260); g.strokeStyle = INK2; g.lineWidth = 3; g.strokeRect(X(u) - w / 2, -5, w, 270); });
      else if (pt === 'vbars') { g.lineWidth = 5; for (var u = .08; u < 1; u += .075) { g.beginPath(); g.moveTo(X(u), 0); g.lineTo(X(u) - 6, 260); g.stroke(); } }
      else if (pt === 'stripes') { for (var k = 1; k <= 3; k++) g.fillRect(0, cy - Ht * top + k * Ht / 4 - 3, 360, 6); }
      else if (pt === 'spots') { for (var k2 = 0; k2 < 34; k2++) { g.beginPath(); g.arc(X(rnd(.05, .95)), rnd(cy - Ht * .5, cy + Ht * .4), rnd(2.5, 6), 0, 7); g.fill(); } }
      else if (pt === 'tiger') { g.lineWidth = 5; for (var u3 = .15; u3 < .85; u3 += .07) { g.beginPath(); g.moveTo(X(u3), TY(u3)); g.lineTo(X(u3) - 4, TY(u3) + Ht * .35); g.stroke(); } }
      else if (pt === 'wavy') { g.lineWidth = 3.5; for (var u4 = .1; u4 < .85; u4 += .07) { g.beginPath(); g.moveTo(X(u4), TY(u4)); g.quadraticCurveTo(X(u4) + 10, cy - Ht * .2, X(u4) - 2, cy - Ht * .05); g.stroke(); } }
      else if (pt === 'patch') { g.fillStyle = '#F5F7FA'; g.beginPath(); g.ellipse(X(.55), cy + Ht * .38, L * .38, Ht * .32, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(X(.84), TY(.84) + Ht * .2, Ht * .2, Ht * .09, -.2, 0, 7); g.fill(); }
      else if (pt === 'grooves') { g.lineWidth = 2.5; g.strokeStyle = 'rgba(31,59,43,.4)'; for (var k3 = 0; k3 < 4; k3++) { g.beginPath(); g.moveTo(X(.55), BY(.55) - 6 - k3 * 6); g.lineTo(X(.97), BY(.97) - 2 - k3 * 4); g.stroke(); } }
      else if (pt === 'mask') { g.fillRect(X(S.eyeU || .84) - Ht * .1, 0, Ht * .2, 260); }
      else if (pt === 'eyespot') { g.beginPath(); g.arc(X(.22), cy - Ht * .08, Ht * .13, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); }
      else if (pt === 'tang') { g.beginPath(); g.moveTo(X(.85), TY(.85) + 6); g.quadraticCurveTo(X(.5), cy + Ht * .25, X(.1), TY(.1) + 4); g.quadraticCurveTo(X(.45), cy - Ht * .05, X(.85), TY(.85) + 6); g.fill(); }
      else if (pt === 'dotline') { for (var u5 = .2; u5 < .9; u5 += .07) { g.beginPath(); g.arc(X(u5), cy - Ht * .12, 3, 0, 7); g.fill(); } }
    });
    g.restore();
    bodyPath(); g.lineWidth = 4.5; g.strokeStyle = INK2; g.stroke();
    /* extras */
    if (S.spikes) { g.fillStyle = S.c2 || S.c1; for (i = 2; i < up.length - 2; i += 2) { var pp = up[i], pd = dn[dn.length - 1 - i];
      [[pp, -1], [pd, 1]].forEach(function (z) { g.beginPath(); g.moveTo(z[0][0] - 4, z[0][1]); g.lineTo(z[0][0] - 2, z[0][1] + z[1] * 11); g.lineTo(z[0][0] + 4, z[0][1]); g.fill(); g.stroke(); }); } }
    if (S.hump) blob(g, [[X(.78), TY(.78) + 6], [X(.84), TY(.9) - Ht * .2], [X(.95), TY(.95) - Ht * .05], [X(.96), TY(.96) + 6]], S.c1);
    if (S.sword) { g.fillStyle = S.c1; g.beginPath(); g.moveTo(X(.97), cy - th(.97) * .5); g.lineTo(X(1) + L * S.sword, cy - 2); g.lineTo(X(.97), cy + th(.97) * .2); g.closePath(); g.fill(); g.stroke(); }
    if (S.tusk) { g.lineWidth = 6; g.strokeStyle = '#F4EBD0'; g.beginPath(); g.moveTo(X(.98), cy - 6); g.lineTo(X(1) + L * .5, cy - 22); g.stroke(); g.lineWidth = 2; g.strokeStyle = INK2; g.stroke(); g.lineWidth = 4.5; }
    if (S.hammer) { blob(g, [[X(.95), cy - Ht * .6], [X(1) + 6, cy - Ht * .62], [X(1) + 8, cy + Ht * .15], [X(.95), cy + Ht * .12]], S.c1); }
    if (S.lure) { g.lineWidth = 3; g.beginPath(); g.moveTo(X(.82), TY(.82) + 4); g.quadraticCurveTo(X(.95), TY(.82) - Ht * .7, X(1) + 18, TY(.9) - Ht * .25); g.stroke();
      g.fillStyle = '#FFF27A'; g.beginPath(); g.arc(X(1) + 18, TY(.9) - Ht * .25, 9, 0, 7); g.fill(); g.lineWidth = 2.5; g.stroke(); g.lineWidth = 4.5; }
    if (S.pect) {
      var pcx = X(S.pect === 'wing' ? .5 : .66), pcy = cy + Ht * (S.pect === 'long' ? .3 : .08);
      g.save(); g.translate(pcx, pcy); g.rotate(S.pect === 'wing' ? -.12 : S.pect === 'long' ? .55 : .5);
      var prx = S.pect === 'wing' ? L * .42 : S.pect === 'long' ? L * .3 : Ht * .24, pry = S.pect === 'wing' ? Ht * .28 : Ht * .1;
      g.fillStyle = S.pectC || S.finC || fin; g.beginPath(); g.ellipse(-prx * .55, 0, prx, pry, 0, 0, 7); g.fill(); g.stroke(); g.restore();
    }
    if (S.gills) { g.lineWidth = 2.5; for (i = 0; i < S.gills; i++) { g.beginPath(); g.moveTo(X(.72 - i * .025), cy - Ht * .15); g.lineTo(X(.71 - i * .025), cy + Ht * .1); g.stroke(); } g.lineWidth = 4.5; }
    else { g.lineWidth = 3; g.strokeStyle = 'rgba(31,59,43,.45)'; g.beginPath(); g.arc(X(.68), cy, th(.68) * .35, -1.1, 1.1); g.stroke(); g.strokeStyle = INK2; g.lineWidth = 4.5; }
    if (S.blow) { g.lineWidth = 3; g.beginPath(); g.arc(X(.8), TY(.8) + 5, 5, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.lineWidth = 4.5; }
    /* face */
    var eu = S.eyeU || .84, er = S.eye || Ht * .1;
    if (S.eyeTop) { eyeAt(g, X(.82), TY(.82) + er * .9, er); eyeAt(g, X(.9), TY(.9) + er * 1.1, er * .85); }
    else if (S.hammer) { eyeAt(g, X(1) + 1, cy - Ht * .5, er * .8); }
    else eyeAt(g, X(eu), cy - th(eu) * top * .38, er);
    var mxp = S.beak ? X(1) + L * .1 : X(.985), myp = cy + th(.97) * .15;
    g.lineWidth = 3;
    if (S.mouth === 'teeth') { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(mxp - 22, myp); for (i = 0; i < 4; i++) { g.lineTo(mxp - 19 + i * 6, myp + 6); g.lineTo(mxp - 16 + i * 6, myp); } g.closePath(); g.fill(); g.stroke(); }
    else if (S.mouth === 'lips') { g.fillStyle = '#E8838C'; g.beginPath(); g.ellipse(mxp - 2, myp, 7, 5, 0, 0, 7); g.fill(); g.stroke(); }
    else if (S.mouth === 'parrot') { g.fillStyle = '#F2F2F2'; g.beginPath(); g.moveTo(mxp - 14, myp - 9); g.quadraticCurveTo(mxp + 10, myp - 6, mxp + 4, myp + 6); g.quadraticCurveTo(mxp - 8, myp + 6, mxp - 14, myp + 2); g.closePath(); g.fill(); g.stroke(); }
    else { g.beginPath(); g.arc(mxp - 12, myp - 4, 8, .3, 1.5); g.stroke(); }
    g.lineWidth = 4.5;
    return trimArt(c);
  }

  /* special creatures */
  function jellyArt(col, longT) {
    var a = newArt(240, longT ? 330 : 280), c = a[0], g = a[1];
    g.lineWidth = 5;
    var tcol = col.replace('62%)', '48%)');
    for (var t = 0; t < 6; t++) { var x = 55 + t * 26; g.strokeStyle = tcol; g.beginPath(); g.moveTo(x, 118);
      for (var y = 118; y < (longT ? 320 : 250); y += 22) g.quadraticCurveTo(x + (t % 2 ? 12 : -12), y + 11, x, y + 22); g.stroke(); }
    g.strokeStyle = INK2; g.lineWidth = 4.5;
    g.fillStyle = col.replace('62%)', '80%)');
    [[100, 118], [140, 118]].forEach(function (o) { g.beginPath(); g.moveTo(o[0] - 10, o[1]); g.bezierCurveTo(o[0] - 26, o[1] + 50, o[0] + 20, o[1] + 70, o[0] - 2, o[1] + 120); g.bezierCurveTo(o[0] + 30, o[1] + 70, o[0] + 2, o[1] + 40, o[0] + 12, o[1]); g.closePath(); g.fill(); g.stroke(); });
    var gr = g.createRadialGradient(110, 60, 10, 120, 90, 100); gr.addColorStop(0, col.replace('62%)', '86%)')); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.moveTo(28, 120); g.bezierCurveTo(28, 10, 212, 10, 212, 120);
    for (var k = 0; k < 6; k++) { var xa = 212 - k * 30.7; g.quadraticCurveTo(xa - 15, 136, xa - 30.7, 120); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(85, 55, 26, 12, -.5, 0, 7); g.fill();
    eyeAt(g, 98, 88, 9); eyeAt(g, 146, 88, 9);
    g.lineWidth = 3; g.beginPath(); g.arc(122, 98, 10, .3, 2.8); g.stroke();
    return trimArt(c);
  }
  function octopusArt(col) {
    var a = newArt(300, 280), c = a[0], g = a[1];
    g.lineWidth = 16; g.strokeStyle = col;
    for (var k = 0; k < 8; k++) { var bx = 90 + k * 17, dir = k < 4 ? -1 : 1, len = 90 + (k % 3) * 18;
      g.beginPath(); g.moveTo(bx, 140); g.bezierCurveTo(bx + dir * 20, 140 + len * .5, bx - dir * 30, 140 + len * .8, bx + dir * 25, 140 + len); g.stroke(); }
    g.lineWidth = 2.5; g.strokeStyle = INK2;
    for (var k2 = 0; k2 < 8; k2++) { var bx2 = 90 + k2 * 17; g.fillStyle = '#FFE0E6'; for (var s = 0; s < 3; s++) { g.beginPath(); g.arc(bx2 + (k2 < 4 ? -4 : 4), 170 + s * 22, 3.5, 0, 7); g.fill(); } }
    g.lineWidth = 4.5;
    var gr = g.createRadialGradient(140, 70, 10, 150, 100, 100); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, col); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.ellipse(150, 90, 72, 66, 0, 0, 7); g.fill(); g.stroke();
    eyeAt(g, 128, 110, 12); eyeAt(g, 176, 110, 12);
    g.lineWidth = 3; g.beginPath(); g.arc(152, 126, 9, .3, 2.8); g.stroke();
    return trimArt(c);
  }
  function squidArt(col, cuttle) {
    var a = newArt(380, 220), c = a[0], g = a[1];
    g.lineWidth = 6; g.strokeStyle = col;
    for (var k = 0; k < 8; k++) { var y = 92 + k * 6; g.beginPath(); g.moveTo(100, y); g.quadraticCurveTo(60, y + (k % 2 ? 14 : -14), cuttle ? 55 : 25 - (k === 3 || k === 4 ? 25 : 0), y + (k - 3.5) * 4); g.stroke(); }
    g.strokeStyle = INK2; g.lineWidth = 4.5;
    if (cuttle) { blob(g, [[110, 70], [200, 52], [300, 70], [320, 110], [300, 150], [200, 168], [110, 150], [100, 110]], col.replace('55%)', '72%)')); }
    else blob(g, [[300, 110], [345, 70], [330, 110], [345, 150]], col.replace('55%)', '70%)'));
    var gr = g.createLinearGradient(0, 70, 0, 150); gr.addColorStop(0, col); gr.addColorStop(1, col.replace('55%)', '80%)'));
    g.fillStyle = gr; g.beginPath();
    if (cuttle) g.ellipse(210, 110, 95, 40, 0, 0, 7); else { g.moveTo(95, 85); g.quadraticCurveTo(250, 70, 335, 110); g.quadraticCurveTo(250, 150, 95, 135); g.closePath(); }
    g.fill(); g.stroke();
    if (cuttle) { g.lineWidth = 3; g.strokeStyle = 'rgba(31,59,43,.4)'; for (var z = 0; z < 6; z++) { g.beginPath(); g.moveTo(150 + z * 22, 78); g.quadraticCurveTo(160 + z * 22, 100, 150 + z * 22, 118); g.stroke(); } g.strokeStyle = INK2; g.lineWidth = 4.5; }
    g.fillStyle = col; g.beginPath(); g.ellipse(105, 110, 24, 26, 0, 0, 7); g.fill(); g.stroke();
    eyeAt(g, 110, 102, 10);
    return trimArt(c);
  }
  function crabArt(col) {
    var a = newArt(320, 240), c = a[0], g = a[1];
    g.lineWidth = 9; g.strokeStyle = col;
    for (var k = 0; k < 3; k++) { [-1, 1].forEach(function (sd) { var bx = 160 + sd * 50; g.beginPath(); g.moveTo(bx, 150 + k * 10); g.quadraticCurveTo(bx + sd * 50, 140 + k * 14, bx + sd * 62, 190 + k * 12); g.stroke(); }); }
    g.strokeStyle = INK2; g.lineWidth = 4.5;
    [-1, 1].forEach(function (sd) {
      g.lineWidth = 10; g.strokeStyle = col; g.beginPath(); g.moveTo(160 + sd * 60, 125); g.quadraticCurveTo(160 + sd * 95, 110, 160 + sd * 100, 80); g.stroke();
      g.strokeStyle = INK2; g.lineWidth = 4.5;
      blob(g, [[160 + sd * 88, 92], [160 + sd * 128, 48], [160 + sd * 112, 72], [160 + sd * 136, 82], [160 + sd * 108, 104]], col);
      g.lineWidth = 4; g.beginPath(); g.moveTo(160 + sd * 25, 100); g.lineTo(160 + sd * 30, 70); g.stroke(); g.lineWidth = 4.5;
      eyeAt(g, 160 + sd * 30, 64, 10);
    });
    var gr = g.createRadialGradient(150, 115, 10, 160, 135, 90); gr.addColorStop(0, '#fff'); gr.addColorStop(.2, col); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.ellipse(160, 140, 74, 46, 0, 0, 7); g.fill(); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(160, 146, 12, .3, 2.8); g.stroke();
    return trimArt(c);
  }
  function lobsterArt(col) {
    var a = newArt(400, 220), c = a[0], g = a[1];
    g.lineWidth = 3; g.beginPath(); g.moveTo(300, 92); g.quadraticCurveTo(360, 40, 395, 60); g.moveTo(300, 96); g.quadraticCurveTo(350, 70, 390, 96); g.stroke(); g.lineWidth = 4.5;
    g.lineWidth = 5; g.strokeStyle = col; for (var k = 0; k < 4; k++) { g.beginPath(); g.moveTo(200 + k * 20, 128); g.lineTo(190 + k * 20, 160); g.stroke(); } g.strokeStyle = INK2; g.lineWidth = 4.5;
    blob(g, [[45, 100], [12, 70], [20, 110], [12, 150], [45, 120]], col);
    for (var s = 0; s < 5; s++) { g.fillStyle = col; g.beginPath(); g.ellipse(70 + s * 26, 110, 18, 26 - s, 0, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = col; g.beginPath(); g.ellipse(240, 108, 70, 34, 0, 0, 7); g.fill(); g.stroke();
    g.lineWidth = 9; g.strokeStyle = col; g.beginPath(); g.moveTo(290, 120); g.quadraticCurveTo(320, 140, 335, 130); g.stroke(); g.strokeStyle = INK2; g.lineWidth = 4.5;
    blob(g, [[325, 118], [380, 108], [362, 128], [384, 142], [330, 146]], col);
    eyeAt(g, 292, 92, 9);
    return trimArt(c);
  }
  function shrimpArt(col) {
    var a = newArt(340, 220), c = a[0], g = a[1];
    g.lineWidth = 2.5; g.beginPath(); g.moveTo(270, 80); g.quadraticCurveTo(320, 30, 338, 60); g.moveTo(272, 84); g.quadraticCurveTo(330, 70, 336, 100); g.stroke(); g.lineWidth = 4.5;
    g.lineWidth = 4; g.strokeStyle = col; for (var k = 0; k < 5; k++) { g.beginPath(); g.moveTo(150 + k * 22, 140); g.lineTo(142 + k * 22, 168); g.stroke(); } g.strokeStyle = INK2; g.lineWidth = 4.5;
    blob(g, [[62, 140], [20, 120], [30, 150], [20, 176], [62, 152]], col);
    var segs = [[80, 140, 20], [105, 125, 24], [135, 114, 27], [168, 108, 29], [200, 106, 30], [235, 104, 32]];
    segs.forEach(function (sg) { g.fillStyle = col; g.beginPath(); g.ellipse(sg[0], sg[1], sg[2] * .8, sg[2], 0, 0, 7); g.fill(); g.stroke(); });
    g.fillStyle = col; g.beginPath(); g.ellipse(262, 100, 30, 26, -.2, 0, 7); g.fill(); g.stroke();
    eyeAt(g, 270, 90, 8);
    return trimArt(c);
  }
  function starArt(col) {
    var a = newArt(260, 260), c = a[0], g = a[1], pts = [];
    for (var k = 0; k < 10; k++) { var ang = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 42 : 112; pts.push([130 + Math.cos(ang) * r, 135 + Math.sin(ang) * r]); }
    var gr = g.createRadialGradient(130, 120, 10, 130, 135, 110); gr.addColorStop(0, '#FFE3B3'); gr.addColorStop(.4, col); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (k = 1; k <= 10; k++) { var pq = pts[k % 10], pr = pts[(k - 1) % 10]; g.quadraticCurveTo(pr[0], pr[1], (pr[0] + pq[0]) / 2, (pr[1] + pq[1]) / 2); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.7)'; for (var d = 0; d < 20; d++) { var aa = rnd(0, 6.28), rr = rnd(20, 80); g.beginPath(); g.arc(130 + Math.cos(aa) * rr, 135 + Math.sin(aa) * rr, 3, 0, 7); g.fill(); }
    eyeAt(g, 115, 125, 9); eyeAt(g, 147, 125, 9);
    g.lineWidth = 3; g.beginPath(); g.arc(131, 138, 9, .3, 2.8); g.stroke();
    return trimArt(c);
  }
  function urchinArt(col) {
    var a = newArt(260, 260), c = a[0], g = a[1];
    g.lineWidth = 5; for (var k = 0; k < 36; k++) { var ang = k / 36 * 6.28; g.strokeStyle = k % 2 ? col : INK2; g.beginPath(); g.moveTo(130 + Math.cos(ang) * 50, 140 + Math.sin(ang) * 44); g.lineTo(130 + Math.cos(ang) * 105, 140 + Math.sin(ang) * 95); g.stroke(); }
    g.strokeStyle = INK2; g.lineWidth = 4.5;
    var gr = g.createRadialGradient(115, 120, 6, 130, 140, 70); gr.addColorStop(0, '#E9D5FF'); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.ellipse(130, 140, 62, 54, 0, 0, 7); g.fill(); g.stroke();
    eyeAt(g, 112, 136, 10); eyeAt(g, 148, 136, 10);
    return trimArt(c);
  }
  function turtleArt(shell, skin) {
    var a = newArt(380, 240), c = a[0], g = a[1];
    blob(g, [[100, 150], [60, 170], [70, 185], [110, 165]], skin);
    blob(g, [[230, 150], [300, 200], [312, 190], [250, 140]], skin);
    blob(g, [[250, 118], [290, 95], [325, 92], [340, 112], [320, 132], [280, 134]], skin);
    eyeAt(g, 318, 106, 8); g.lineWidth = 3; g.beginPath(); g.arc(328, 118, 7, .4, 1.6); g.stroke(); g.lineWidth = 4.5;
    var gr = g.createLinearGradient(0, 50, 0, 160); gr.addColorStop(0, shell.replace('40%)', '55%)')); gr.addColorStop(1, shell);
    g.fillStyle = gr; g.beginPath(); g.moveTo(70, 150); g.bezierCurveTo(80, 40, 250, 30, 270, 150); g.quadraticCurveTo(170, 168, 70, 150); g.fill(); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(31,59,43,.55)';
    [[130, 100], [175, 85], [220, 100], [150, 135], [200, 135]].forEach(function (h) { g.beginPath(); for (var k = 0; k < 6; k++) { var an = k / 6 * 6.28; g.lineTo(h[0] + Math.cos(an) * 20, h[1] + Math.sin(an) * 17); } g.closePath(); g.stroke(); });
    g.strokeStyle = INK2; g.lineWidth = 4.5;
    return trimArt(c);
  }
  function mantaArt(col) {
    var a = newArt(380, 260), c = a[0], g = a[1];
    g.lineWidth = 4; g.beginPath(); g.moveTo(120, 130); g.quadraticCurveTo(60, 140, 8, 122); g.stroke(); g.lineWidth = 4.5;
    var gr = g.createLinearGradient(0, 20, 0, 240); gr.addColorStop(0, col); gr.addColorStop(.5, col.replace('35%)', '50%)')); gr.addColorStop(1, col);
    g.fillStyle = gr; g.beginPath(); g.moveTo(320, 120); g.quadraticCurveTo(270, 60, 210, 18); g.quadraticCurveTo(190, 90, 110, 130);
    g.quadraticCurveTo(190, 170, 210, 242); g.quadraticCurveTo(270, 180, 320, 140); g.closePath(); g.fill(); g.stroke();
    blob(g, [[318, 112], [350, 100], [340, 120]], col); blob(g, [[318, 148], [350, 160], [340, 140]], col);
    g.fillStyle = 'rgba(255,255,255,.45)'; for (var k = 0; k < 10; k++) { g.beginPath(); g.arc(rnd(170, 290), rnd(90, 170), rnd(3, 6), 0, 7); g.fill(); }
    eyeAt(g, 300, 108, 8); eyeAt(g, 300, 152, 8);
    return trimArt(c);
  }
  function nautilusArt() {
    var a = newArt(340, 260), c = a[0], g = a[1];
    g.lineWidth = 5; g.strokeStyle = '#E8A87C'; for (var k = 0; k < 7; k++) { g.beginPath(); g.moveTo(200, 120 + k * 6); g.quadraticCurveTo(250, 118 + k * 8, 300 + (k % 3) * 10, 128 + k * 8); g.stroke(); }
    g.strokeStyle = INK2; g.lineWidth = 4.5;
    blob(g, [[190, 100], [240, 96], [252, 130], [230, 160], [190, 160]], '#F0B48A');
    eyeAt(g, 228, 120, 9);
    g.fillStyle = '#FBF1E1'; g.beginPath(); g.arc(130, 130, 95, 0, 7); g.fill(); g.stroke();
    g.save(); g.beginPath(); g.arc(130, 130, 95, 0, 7); g.clip();
    g.strokeStyle = '#C0703B'; g.lineWidth = 12; for (var s = 0; s < 7; s++) { var an = -2.4 + s * .45; g.beginPath(); g.moveTo(130 + Math.cos(an) * 40, 130 + Math.sin(an) * 40); g.quadraticCurveTo(130 + Math.cos(an + .3) * 80, 130 + Math.sin(an + .3) * 80, 130 + Math.cos(an + .15) * 100, 130 + Math.sin(an + .15) * 100); g.stroke(); }
    g.restore(); g.strokeStyle = INK2; g.lineWidth = 4;
    g.beginPath(); for (var t = 0; t < 40; t++) { var an2 = t * .32, rr = 6 + t * 1.6; g.lineTo(130 + Math.cos(an2) * rr * .55, 130 + Math.sin(an2) * rr * .55); } g.stroke();
    return trimArt(c);
  }

  /* the collection: [Vietnamese name, English name, art, swim style] */
  var SPECIES = [
    ['Cá hề', 'Clownfish', function () { return fishArt({ L: 170, H: 85, p: .9, q: .55, c1: '#FF8A2A', c2: '#FFB566', tail: 'round', dorsal: 'low', anal: 'low', pect: 'small', pat: 'bands', bands: [.8, .5, .14], eye: 9 }); }, 'swim'],
    ['Cá đuôi gai xanh', 'Blue tang', function () { return fishArt({ L: 180, H: 95, q: .7, c1: '#2F6FE0', c2: '#5A9BF0', tail: 'fan', tailC: '#F7D038', dorsal: 'long', anal: 'long', pect: 'small', pectC: '#F7D038', pat: 'tang', eye: 9 }); }, 'swim'],
    ['Cá thần tiên', 'Angelfish', function () { return fishArt({ L: 130, H: 110, q: .8, c1: '#F4D35E', c2: '#FFF2B0', tail: 'fan', dorsal: 'tall', anal: 'tall', pat: 'bands', bandC: '#3A3550', bands: [.7, .42], eye: 9 }); }, 'slow'],
    ['Cá bướm', 'Butterflyfish', function () { return fishArt({ L: 140, H: 115, q: 1.2, c1: '#FFE14D', c2: '#FFF3A6', tail: 'round', dorsal: 'long', anal: 'long', pat: ['mask', 'eyespot'], eye: 8 }); }, 'swim'],
    ['Cá nóc', 'Pufferfish', function () { return fishArt({ L: 150, H: 125, p: .8, q: .5, c1: '#E9C46A', c2: '#FFF1C9', tail: 'round', ts: .45, dorsal: 'low', pat: 'spots', pc: '#8C6A3F', spikes: 1, eye: 13, mouth: 'lips' }); }, 'slow'],
    ['Cá nóc hòm', 'Boxfish', function () { return fishArt({ L: 150, H: 95, p: .25, q: .25, c1: '#FFD23F', c2: '#FFE98A', tail: 'round', ts: .5, pat: 'spots', eye: 10, mouth: 'lips' }); }, 'slow'],
    ['Cá mao tiên', 'Lionfish', function () { return fishArt({ L: 170, H: 85, c1: '#F2A07B', c2: '#FFE3D3', fin: '#F6B596', tail: 'round', dorsal: 'spiky', anal: 'low', pect: 'wing', pat: 'vbars', pc: '#B8432C', eye: 8 }); }, 'slow'],
    ['Cá vẹt', 'Parrotfish', function () { return fishArt({ L: 190, H: 90, q: .5, c1: '#2EC4B6', c2: '#9BF1E6', fin: '#FF6FA8', tail: 'crescent', dorsal: 'long', anal: 'long', pect: 'small', pat: 'wavy', pc: '#FF6FA8', mouth: 'parrot', eye: 8 }); }, 'swim'],
    ['Cá bò', 'Triggerfish', function () { return fishArt({ L: 170, H: 100, q: .9, c1: '#3D5A80', c2: '#98C1D9', fin: '#EE6C4D', tail: 'fan', dorsal: 'shark', anal: 'low', pat: 'stripes', pc: '#E0FBFC', eye: 9 }); }, 'swim'],
    ['Cá mú', 'Grouper', function () { return fishArt({ L: 210, H: 95, q: .55, c1: '#8D6E52', c2: '#D9C2A3', tail: 'round', dorsal: 'long', anal: 'low', pect: 'small', pat: 'spots', pc: '#5A4330', mouth: 'lips', eye: 8 }); }, 'slow'],
    ['Cá hồng', 'Red snapper', function () { return fishArt({ L: 200, H: 85, q: .7, c1: '#E4572E', c2: '#FFB199', tail: 'fork', dorsal: 'long', anal: 'low', pect: 'small', eye: 9 }); }, 'swim'],
    ['Cá thu', 'Mackerel', function () { return fishArt({ L: 220, H: 60, p: 1.2, q: .8, c1: '#2B6E8F', c2: '#E6F1F5', split: .45, tail: 'fork', dorsal: 'low', anal: 'low', pat: 'wavy', eye: 7 }); }, 'fast'],
    ['Cá mòi', 'Sardine', function () { return fishArt({ L: 190, H: 50, p: 1.1, q: .9, c1: '#5B7DA8', c2: '#E8EEF5', split: .45, tail: 'fork', dorsal: 'low', pat: 'dotline', eye: 7 }); }, 'swim'],
    ['Cá ngừ', 'Tuna', function () { return fishArt({ L: 230, H: 85, p: 1.4, q: .9, c1: '#1F4E79', c2: '#DDE6EE', split: .45, fin: '#F2C230', tail: 'crescent', dorsal: 'shark', anal: 'low', pect: 'small', eye: 8 }); }, 'fast'],
    ['Cá kiếm', 'Swordfish', function () { return fishArt({ L: 220, H: 70, p: 1.3, q: .9, c1: '#3E5C76', c2: '#C9D6E3', tail: 'crescent', dorsal: 'shark', pect: 'small', sword: .45, eye: 8 }); }, 'fast'],
    ['Cá cờ', 'Sailfish', function () { return fishArt({ L: 220, H: 65, p: 1.3, q: .9, c1: '#2C5F8A', c2: '#D3E2EE', fin: '#3E7CB1', tail: 'crescent', dorsal: 'sail', pat: 'vbars', pc: 'rgba(255,255,255,.45)', sword: .3, eye: 7 }); }, 'fast'],
    ['Cá nhồng', 'Barracuda', function () { return fishArt({ L: 260, H: 45, p: 1.2, q: 1.1, c1: '#7A8B99', c2: '#E5E9EC', tail: 'fork', dorsal: 'low', anal: 'low', pat: 'tiger', pc: '#4A5560', mouth: 'teeth', eye: 7 }); }, 'fast'],
    ['Cá chình', 'Moray eel', function () { return fishArt({ L: 290, H: 46, p: .6, q: .4, c1: '#4E7D3A', c2: '#9CC47C', tail: 'none', dorsal: 'long', anal: 'long', pat: 'spots', pc: '#F2D16B', mouth: 'teeth', eye: 7 }); }, 'swim'],
    ['Cá lồng đèn', 'Anglerfish', function () { return fishArt({ L: 170, H: 110, p: .7, q: .35, c1: '#4B3F72', c2: '#7E6BA8', tail: 'round', ts: .5, lure: 1, mouth: 'teeth', eye: 7 }); }, 'slow'],
    ['Cá chuồn', 'Flying fish', function () { return fishArt({ L: 200, H: 55, c1: '#3B7DD8', c2: '#E3EEFA', split: .45, tail: 'fork', dorsal: 'low', pect: 'wing', pectC: '#8FC1F2', eye: 8 }); }, 'fast'],
    ['Cá mặt trăng', 'Ocean sunfish', function () { return fishArt({ L: 150, H: 140, p: .15, q: .5, c1: '#A9B4C2', c2: '#E4E9EF', tail: 'fan', ts: .35, dorsal: 'tall', anal: 'tall', eye: 10 }); }, 'slow'],
    ['Cá bơn', 'Flounder', function () { return fishArt({ L: 170, H: 80, p: .9, c1: '#B08A5C', c2: '#D9C09A', tail: 'round', dorsal: 'long', anal: 'long', pat: 'spots', pc: '#7A5C3A', eyeTop: 1, eye: 8 }); }, 'bottom'],
    ['Cá mập trắng', 'Great white shark', function () { return fishArt({ L: 240, H: 80, p: 1.2, q: .9, c1: '#7F8C99', c2: '#F2F4F6', split: .5, tail: 'shark', dorsal: 'shark', anal: 'shark', pect: 'small', gills: 3, mouth: 'teeth', eye: 6 }); }, 'fast'],
    ['Cá mập búa', 'Hammerhead shark', function () { return fishArt({ L: 240, H: 75, p: 1.2, q: .9, c1: '#8A9AA8', c2: '#EEF1F4', split: .5, tail: 'shark', dorsal: 'shark', pect: 'small', gills: 3, hammer: 1, eye: 7 }); }, 'fast'],
    ['Cá mập hổ', 'Tiger shark', function () { return fishArt({ L: 240, H: 80, p: 1.2, q: .9, c1: '#8C8F7A', c2: '#F0EFE6', split: .5, tail: 'shark', dorsal: 'shark', pect: 'small', gills: 3, pat: 'tiger', pc: '#55584A', eye: 6 }); }, 'fast'],
    ['Cá mập voi', 'Whale shark', function () { return fishArt({ L: 260, H: 85, q: .5, c1: '#3F5E7A', c2: '#DCE6EE', split: .5, tail: 'shark', dorsal: 'shark', pect: 'small', gills: 4, pat: 'spots', pc: '#FFFFFF', eye: 6 }); }, 'slow'],
    ['Cá kèn', 'Trumpetfish', function () { return fishArt({ L: 290, H: 32, p: .8, q: 1.6, c1: '#D9A441', c2: '#F5E0A8', tail: 'fan', ts: 1.1, dorsal: 'low', eye: 6 }); }, 'swim'],
    ['Cá Napoleon', 'Humphead wrasse', function () { return fishArt({ L: 200, H: 100, q: .5, c1: '#3FA796', c2: '#9BE0D2', tail: 'round', dorsal: 'long', anal: 'long', pect: 'small', pat: 'wavy', pc: '#2C6E63', hump: 1, mouth: 'lips', eye: 8 }); }, 'slow'],
    ['Cá hồi', 'Salmon', function () { return fishArt({ L: 210, H: 70, p: 1.1, q: .8, c1: '#8A9BA8', c2: '#F2B5A0', split: .45, tail: 'fork', dorsal: 'low', anal: 'low', pat: 'spots', pc: '#5A6670', eye: 8 }); }, 'swim'],
    ['Cá chim', 'Pomfret', function () { return fishArt({ L: 140, H: 110, q: .8, c1: '#C8D0D8', c2: '#F2F4F6', tail: 'fork', ts: .9, dorsal: 'tall', anal: 'tall', eye: 9 }); }, 'swim'],
    ['Cá heo', 'Dolphin', function () { return fishArt({ L: 220, H: 70, p: 1.2, q: .9, c1: '#6C8EAD', c2: '#E9EEF2', split: .5, tail: 'fluke', dorsal: 'shark', pect: 'small', beak: 1, blow: 1, eye: 7 }); }, 'fast'],
    ['Cá voi xanh', 'Blue whale', function () { return fishArt({ L: 280, H: 75, q: .6, c1: '#4A6D8C', c2: '#B8CAD8', split: .55, tail: 'fluke', dorsal: 'low', pect: 'small', pat: 'grooves', blow: 1, eye: 6 }); }, 'slow'],
    ['Cá voi sát thủ', 'Orca', function () { return fishArt({ L: 230, H: 80, p: 1.1, q: .7, c1: '#1E1E24', c2: '#1E1E24', tail: 'fluke', dorsal: 'shark', pect: 'small', pat: 'patch', blow: 1, eye: 6 }); }, 'fast'],
    ['Cá voi trắng', 'Beluga', function () { return fishArt({ L: 210, H: 80, q: .35, c1: '#EEF2F5', c2: '#D8E1E8', tail: 'fluke', pect: 'small', blow: 1, eye: 7 }); }, 'slow'],
    ['Kỳ lân biển', 'Narwhal', function () { return fishArt({ L: 220, H: 70, q: .5, c1: '#8C9BA6', c2: '#E5EBEF', tail: 'fluke', pect: 'small', pat: 'spots', pc: '#5F6D77', tusk: 1, eye: 7 }); }, 'swim'],
    ['Cá voi lưng gù', 'Humpback whale', function () { return fishArt({ L: 260, H: 80, q: .6, c1: '#2F3E4C', c2: '#DDE3E8', split: .55, tail: 'fluke', dorsal: 'low', pect: 'long', pectC: '#EEF2F5', pat: 'grooves', blow: 1, eye: 6 }); }, 'slow'],
    ['Sứa hồng', 'Pink jellyfish', function () { return jellyArt('hsl(330,80%,62%)'); }, 'jelly'],
    ['Sứa bờm sư tử', 'Lion\'s mane jellyfish', function () { return jellyArt('hsl(28,85%,62%)', 1); }, 'jelly'],
    ['Sứa mặt trăng', 'Moon jellyfish', function () { return jellyArt('hsl(205,70%,62%)'); }, 'jelly'],
    ['Bạch tuộc', 'Octopus', function () { return octopusArt('#E76F8A'); }, 'jelly'],
    ['Mực ống', 'Squid', function () { return squidArt('hsl(350,70%,55%)'); }, 'swim'],
    ['Mực nang', 'Cuttlefish', function () { return squidArt('hsl(30,55%,55%)', 1); }, 'slow'],
    ['Cua', 'Crab', function () { return crabArt('#E4572E'); }, 'bottom'],
    ['Tôm hùm', 'Lobster', function () { return lobsterArt('#D7442B'); }, 'bottom'],
    ['Tôm', 'Shrimp', function () { return shrimpArt('#F7A072'); }, 'swim'],
    ['Sao biển', 'Starfish', function () { return starArt('#F28C38'); }, 'bottom'],
    ['Nhím biển', 'Sea urchin', function () { return urchinArt('#7B4FA8'); }, 'bottom'],
    ['Rùa biển', 'Sea turtle', function () { return turtleArt('hsl(100,35%,40%)', '#9CC47C'); }, 'slow'],
    ['Cá ngựa', 'Seahorse', seahorse, 'upright'],
    ['Cá đuối manta', 'Manta ray', function () { return mantaArt('hsl(210,30%,35%)'); }, 'slow'],
    ['Ốc anh vũ', 'Nautilus', nautilusArt, 'slow']
  ];

  var pickDlg = document.getElementById('pick-dlg'), picker = document.getElementById('picker'), built = false;
  function addTile(label, art, onPick) {
    var b = document.createElement('button'), em = document.createElement('span'), nm = document.createElement('span');
    b.type = 'button'; b.className = 'pick';
    em.className = 'em'; em.setAttribute('aria-hidden', 'true');
    art.style.maxWidth = '64px'; art.style.maxHeight = '46px'; art.style.width = 'auto'; art.style.height = 'auto';
    em.appendChild(art); nm.textContent = label;
    b.appendChild(em); b.appendChild(nm);
    b.addEventListener('click', function () { onPick(b); });
    picker.appendChild(b);
  }
  function buildPicker() {
    if (built) return; built = true;
    SPECIES.forEach(function (sp) {
      var label = lang === 'en' ? sp[1] : sp[0];
      addTile(label, sp[2](), function (b) {
        var typed = document.getElementById('pname').value.trim();
        dropFish(sp[2](), typed || label, b, pickDlg, sp[3]);
      });
    });
    addTile(lang === 'en' ? 'Surprise fish' : 'Cá bất ngờ', randomFish(), function (b) {
      var typed = document.getElementById('pname').value.trim();
      dropFish(randomFish(), typed || FISH_NAMES[Math.floor(Math.random() * FISH_NAMES.length)], b, pickDlg, 'swim');
    });
  }
  document.getElementById('spawn').addEventListener('click', function () {
    buildPicker();
    document.getElementById('pname').value = '';
    if (typeof pickDlg.showModal === 'function') pickDlg.showModal(); else pickDlg.setAttribute('open', '');
  });

  /* ---------- save picture ---------- */
  document.getElementById('save').addEventListener('click', function () {
    cv.toBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], TXT.saved, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Pollan' }).catch(function () {});
        return;
      }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = TXT.saved;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, 'image/png');
  });

  /* ---------- full screen (classroom TV) ---------- */
  var wrap = document.querySelector('.tank-wrap'), fullBtn = document.getElementById('full');
  if (wrap.requestFullscreen) {
    fullBtn.hidden = false;
    fullBtn.addEventListener('click', function () { wrap.requestFullscreen().catch(function () {}); });
    document.addEventListener('fullscreenchange', function () { setTimeout(resize, 50); });
  }

  /* ---------- class tanks (portal login) ---------- */
  var SB_URL = 'https://tdnhmpcyfnhgbnfgengk.supabase.co';
  var SB_KEY = 'sb_publishable__AwIQp-2I9ihm8pLJ3Lakg_e8Yplq0x'; // public key: the database rules decide what it can see
  var cloud = null;
  function packImage(c) {
    var s = toCanvas(c, 240), url = s.toDataURL('image/webp', .85);
    if (url.indexOf('data:image/webp') !== 0) url = s.toDataURL('image/png');
    if (url.length > 150000) { s = toCanvas(c, 160); url = s.toDataURL('image/png'); }
    return url;
  }
  function cloudFish(row, img) {
    var f = makeFish(img, row.name, row.id, row.fed, row.kind);
    f.cloud = true; f.canDelete = cloud.manage || row.created_by === cloud.uid;
    return f;
  }
  function loadLocal() {
    return Promise.all(loadSaved().map(function (s) { return imgFromData(s.img).then(function (i) { return i ? makeFish(i, s.name, s.id, s.fed, s.kind) : null; }); }))
      .then(function (list) { return list.filter(Boolean); });
  }
  function loadClass(cid) {
    return cloud.sb.from('aquarium_fish').select('id,name,image,created_by,fed,kind').eq('class_id', cid).order('created_at')
      .then(function (r) {
        if (r.error) return [];
        return Promise.all(r.data.map(function (row) { return imgFromData(row.image).then(function (i) { return i ? cloudFish(row, i) : null; }); }));
      }).then(function (list) { return list.filter(Boolean); });
  }
  function show(list) {
    hidePop();
    fish = list;
    if (!fish.length) addStarters();
    updateCount();
  }
  function openClass(cid) {
    cloud.current = cid;
    var t = cloud.tanks.filter(function (x) { return x.id === cid; })[0];
    cloud.manage = !!(t && t.can_manage);
    try { localStorage.setItem('pollan-tank', cid); } catch (e) {}
    return loadClass(cid).then(function (list) { if (cloud.current === cid) show(list); });
  }
  /* pick up fish added from other phones (e.g. parents at home while the tank is on the classroom screen) */
  function poll() {
    if (!cloud || !cloud.current || document.hidden) return;
    var cid = cloud.current;
    cloud.sb.from('aquarium_fish').select('id,fed').eq('class_id', cid).then(function (r) {
      if (r.error || cloud.current !== cid) return;
      var ids = r.data.map(function (x) { return x.id; });
      var fedOf = {}; r.data.forEach(function (x) { fedOf[x.id] = x.fed; });
      fish.forEach(function (f) { if (f.cloud && fedOf[f.id] > f.fed) { f.fed = fedOf[f.id]; sizeFish(f); } });
      var have = {}; fish.forEach(function (f) { if (f.cloud) have[f.id] = 1; });
      fish = fish.filter(function (f) { return !f.cloud || ids.indexOf(f.id) >= 0; });
      var missing = ids.filter(function (id) { return !have[id]; });
      if (!missing.length) { if (!fish.length) addStarters(); updateCount(); return; }
      cloud.sb.from('aquarium_fish').select('id,name,image,created_by,fed,kind').in('id', missing).then(function (r2) {
        if (r2.error || cloud.current !== cid) return;
        Promise.all(r2.data.map(function (row) { return imgFromData(row.image).then(function (i) { return i ? cloudFish(row, i) : null; }); }))
          .then(function (list) {
            list = list.filter(Boolean); if (!list.length) return;
            removeStarters();
            list.forEach(function (f) { f.x = 40 + Math.random() * Math.max(10, W - 80); f.y = 44; f.pulse = 1; fish.push(f); });
            updateCount();
          });
      });
    });
  }
  function initCloud() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('sb-tdnhmpcyfnhgbnfgengk-auth-token') || 'null'); } catch (e) {}
    if (!saved || !saved.refresh_token) return Promise.resolve(false);
    return import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(function (mod) {
      var sb = mod.createClient(SB_URL, SB_KEY);
      return sb.auth.getSession().then(function (s) {
        var session = s.data && s.data.session;
        if (!session) return false;
        return sb.rpc('my_tanks').then(function (r) {
          if (r.error || !r.data || !r.data.length) return false;
          cloud = { sb: sb, uid: session.user.id, tanks: r.data, current: null, manage: false };
          var sel = document.getElementById('tank-class');
          r.data.forEach(function (t) { var o = document.createElement('option'); o.value = t.id; o.textContent = t.name; sel.appendChild(o); });
          var want = new URLSearchParams(location.search).get('class');
          try { want = want || localStorage.getItem('pollan-tank'); } catch (e) {}
          if (!r.data.some(function (t) { return t.id === want; })) want = r.data[0].id;
          sel.value = want;
          sel.addEventListener('change', function () { openClass(sel.value); });
          document.getElementById('tankbar').hidden = false;
          setInterval(poll, 20000);
          return openClass(want).then(function () { return true; });
        });
      });
    }).catch(function () { return false; });
  }

  /* ---------- start ---------- */
  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(frame);
  initCloud().then(function (ok) {
    if (ok) return;
    document.getElementById('login-note').hidden = false;
    return loadLocal().then(show);
  });
})();
