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
    flip: 'Flip direction', name: 'Fish name (optional)', cancel: 'Cancel', drop: 'Drop in tank'
  };
  var VI_TXT = { count: '{n} chú cá', tank: 'Bể cá', fish: 'Cá', saved: 'bo-ca-pollan.png', err: 'Không đọc được ảnh này. Hãy thử ảnh khác.', upErr: 'Chưa thả được cá vào bể lớp. Kiểm tra mạng rồi thử lại.', meals: '{n} lần ăn', noMeals: 'Chưa có cá nào được cho ăn.', empty: 'Hãy vẽ một chú cá trước nhé!' };
  var EN_TXT = { count: '{n} fish', tank: 'Fish tank', fish: 'Fish', saved: 'pollan-aquarium.png', err: 'Could not read this photo. Please try another.', upErr: 'Could not add the fish to the class tank. Check your connection and try again.', meals: '{n} meals', noMeals: 'No fish has been fed yet.', empty: 'Draw a fish first!' };
  VI_TXT.grew = 'Lớn lên:'; VI_TXT.stages = ['Bé', 'Thiếu niên', 'Trưởng thành', 'Khổng lồ'];
  EN_TXT.grew = 'Grew up:'; EN_TXT.stages = ['Baby', 'Young', 'Adult', 'Giant'];
  VI_TXT.pickName = 'Tên (không bắt buộc)'; EN_TXT.pickName = 'Name (optional)';
  var TXT = lang === 'en' ? EN_TXT : VI_TXT;
  /* growth stages: size jumps only when a fish reaches 5, 15 and 30 meals */
  var STAGE_AT = [0, 5, 15, 30], STAGE_SIZE = [1, 1.45, 1.95, 2.5];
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
    /* every fish starts small and grows in stages: 5, 15 and 30 meals */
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
      kick: 0, kickT: Math.random() * 2, jp: Math.random() * 6 };
    f.yaw = f.dir > 0 ? 0 : Math.PI; f.depth = Math.random(); f.tdepth = f.depth; f.ds = 1;
    sizeFish(f); pickTarget(f);
    return f;
  }
  function pickTarget(f) {
    var hover = Math.random() < .2;          /* sometimes just hang around nearby */
    f.tx = hover ? f.x + (Math.random() - .5) * 80 : 40 + Math.random() * Math.max(40, W - 80);
    f.ty = hover ? f.y + (Math.random() - .5) * 40 : 40 + Math.random() * Math.max(40, SAND() - 80 - f.h);
    f.t = 3 + Math.random() * 5;
    f.tdepth = Math.random();
  }

  /* Rig a drawing automatically: cut it into vertical slices, find the body outline,
     the tail (behind the narrowest point of the back half) and fins (bits sticking out
     above or below the smoothed body). Head is on the right. */
  var NS = 14;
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
  function addStarters() {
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
    var swim = f.kind === 'swim' || f.kind === 'float';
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
    g.addColorStop(0, '#9BE7EF'); g.addColorStop(.3, '#45B8D2'); g.addColorStop(.75, '#1E78A6'); g.addColorStop(1, '#155B85');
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
    sg.addColorStop(0, '#F6E3B0'); sg.addColorStop(1, '#E2C688');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (i = 0; i <= 24; i++) ctx.lineTo(W * i / 24, sy + Math.sin(i * 1.3) * 4 + Math.sin(i * .5) * 3);
    ctx.lineTo(W, H); ctx.fill();
    ctx.fillStyle = 'rgba(160,120,60,.35)';
    scene.dots.forEach(function (d) { ctx.fillRect(d.x, d.y, 2, 2); });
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
    if (f.fed >= 30) return;
    var before = stageOf(f.fed);
    f.fed++; sizeFish(f); updateBoard();
    if (stageOf(f.fed) > before) {
      f.pulse = 1;
      for (var k = 0; k < 3; k++) burst(f.x + (Math.random() - .5) * f.w, f.y + (Math.random() - .5) * f.h);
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
      var maxS = f.cruise * (excited ? 2.3 : 1) * (f.kind === 'bottom' ? .45 : f.kind === 'jelly' ? .35 : f.kind === 'float' ? .6 : 1);
      var want = maxS * (.45 + .75 * thrust) * (excited ? 1 : .35 + .65 * Math.min(1, d / 80));
      var acc = (thrust ? 2.2 : .7) * f.agility;
      var vyScale = f.kind === 'swim' ? .7 : f.kind === 'jelly' ? .5 : 0;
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
    fish.slice().sort(function (a, b) { return a.depth - b.depth; }).forEach(function (f) { drawFish(f, t); });
    drawOverlay();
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
  cv.addEventListener('click', function (e) {
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (var i = fish.length - 1; i >= 0; i--) {
      var f = fish[i];
      if (Math.abs(x - f.x) < f.w * (f.ds || 1) / 2 + 8 && Math.abs(y - f.y) < f.h * (f.ds || 1) / 2 + 8) {
        pop.fish = f; popName.textContent = f.name || TXT.fish; pop.hidden = false; placePop();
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
    r.addEventListener('change', function () { penColor = c; });
    l.appendChild(r); l.appendChild(s); sw.appendChild(l);
  });
  function brush() { return +drawDlg.querySelector('input[name=brush]:checked').value; }
  function paintStroke(st) {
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
    cur = { c: penColor, w: brush() * pad.width / 640, p: [padPoint(e)] }; strokes.push(cur); repaint();
  });
  pad.addEventListener('pointermove', function (e) {
    if (!cur) return;
    var p = padPoint(e), q = cur.p[cur.p.length - 1];
    if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1.5) return;
    cur.p.push(p);
    pg.strokeStyle = cur.c; pg.lineWidth = cur.w; pg.lineCap = 'round';
    pg.beginPath(); pg.moveTo(q[0], q[1]); pg.lineTo(p[0], p[1]); pg.stroke();
  });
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
  function randomFish() {
    var c = document.createElement('canvas'); c.width = 240; c.height = 150;
    var g = c.getContext('2d'), hue = Math.floor(rnd(0, 360)), hue2 = (hue + rnd(30, 180)) % 360;
    var body = 'hsl(' + hue + ',75%,58%)', belly = 'hsl(' + hue + ',85%,86%)', fin = 'hsl(' + hue2 + ',70%,55%)';
    var rx = rnd(72, 96), ry = rnd(36, 54), cx = 142, cy = 75;
    g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#1F3B2B';
    /* tail: forked or round */
    g.fillStyle = fin; g.beginPath();
    var tx = cx - rx + 8;
    if (Math.random() < .5) { g.moveTo(tx, cy); g.lineTo(10, cy - ry * .95); g.lineTo(36, cy); g.lineTo(10, cy + ry * .95); }
    else { g.moveTo(tx, cy); g.quadraticCurveTo(0, cy - ry * 1.3, 14, cy); g.quadraticCurveTo(0, cy + ry * 1.3, tx, cy); }
    g.closePath(); g.fill(); g.stroke();
    /* top fin */
    g.beginPath(); g.moveTo(cx - 30, cy - ry + 6); g.quadraticCurveTo(cx - 5, cy - ry - rnd(18, 32), cx + 30, cy - ry + 8); g.fill(); g.stroke();
    /* body */
    var gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, body); gr.addColorStop(1, belly);
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
    /* pattern, clipped to the body */
    g.save(); g.clip();
    var pat = Math.floor(rnd(0, 3)); g.fillStyle = fin; g.strokeStyle = fin;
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
  var CREATURES = [
    ['random', 'Cá ngẫu nhiên', 'Random fish', 0],
    ['🐟', 'Cá xanh', 'Blue fish', 1], ['🐠', 'Cá nhiệt đới', 'Tropical fish', 1], ['🐡', 'Cá nóc', 'Pufferfish', 1],
    ['🦈', 'Cá mập', 'Shark', 1], ['🐬', 'Cá heo', 'Dolphin', 1], ['🐳', 'Cá voi phun nước', 'Spouting whale', 1],
    ['🐋', 'Cá voi xanh', 'Blue whale', 1], ['🐢', 'Rùa biển', 'Sea turtle', 1], ['🐙', 'Bạch tuộc', 'Octopus', 0, 'jelly'],
    ['🦑', 'Mực', 'Squid', 0], ['🦀', 'Cua', 'Crab', 0, 'bottom'], ['🦞', 'Tôm hùm', 'Lobster', 0, 'bottom'], ['🦐', 'Tôm', 'Shrimp', 1],
    ['🪼', 'Sứa', 'Jellyfish', 0, 'jelly'], ['🦭', 'Hải cẩu', 'Seal', 1], ['🦦', 'Rái cá', 'Otter', 1], ['🐧', 'Chim cánh cụt', 'Penguin', 0],
    ['🐊', 'Cá sấu', 'Crocodile', 1], ['🐸', 'Ếch', 'Frog', 0], ['🐚', 'Ốc biển', 'Sea shell', 0, 'bottom'], ['🦆', 'Vịt', 'Duck', 1, 'float']
  ];
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  function emojiCanvas(ch, faceLeft) {
    var c = document.createElement('canvas'); c.width = 230; c.height = 230;
    var g = c.getContext('2d');
    g.font = '180px ' + EMOJI_FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, 115, 125);
    var d = g.getImageData(0, 0, 230, 230).data, x0 = 230, y0 = 230, x1 = -1, y1 = -1;
    for (var y = 0; y < 230; y++) for (var x = 0; x < 230; x++) if (d[(y * 230 + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    var o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    var og = o.getContext('2d');
    if (faceLeft) { og.translate(o.width, 0); og.scale(-1, 1); }     /* our creatures swim facing right */
    og.drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }
  /* hide creatures this phone cannot draw (older phones lack the newest emoji) */
  function supported(ch) {
    var a = emojiCanvas(ch, 0), b = emojiCanvas('􏿽', 0);
    if (!a) return false;
    if (!b) return true;
    return a.width !== b.width || a.height !== b.height;
  }
  var pickDlg = document.getElementById('pick-dlg'), picker = document.getElementById('picker'), built = false;
  function buildPicker() {
    if (built) return; built = true;
    CREATURES.forEach(function (cr) {
      if (cr[0] !== 'random' && !supported(cr[0])) return;
      var b = document.createElement('button'), em = document.createElement('span'), nm = document.createElement('span');
      b.type = 'button'; b.className = 'pick';
      em.className = 'em'; em.setAttribute('aria-hidden', 'true');
      if (cr[0] === 'random') { var mini = randomFish(); mini.style.width = '46px'; mini.style.height = 'auto'; em.appendChild(mini); }
      else em.textContent = cr[0];
      nm.textContent = lang === 'en' ? cr[2] : cr[1];
      b.appendChild(em); b.appendChild(nm);
      b.addEventListener('click', function () {
        var art = cr[0] === 'random' ? randomFish() : emojiCanvas(cr[0], cr[3]);
        if (!art) return;
        var typed = document.getElementById('pname').value.trim();
        var name = typed || (cr[0] === 'random' ? FISH_NAMES[Math.floor(Math.random() * FISH_NAMES.length)] : nm.textContent);
        dropFish(art, name, b, pickDlg, cr[4] || 'swim');
      });
      picker.appendChild(b);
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
