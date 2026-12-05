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
    classTank: 'Class tank', localNote: 'This tank lives only on this device.', loginLink: 'Log in to open your class tank →', full: 'Full screen',
    newFish: 'Your new fish', busy: 'Working…', modeCut: 'Cut out paper', modeShape: 'Fish frame',
    modeNote: 'Drawing on paper: choose "Cut out paper". Any other photo: choose "Fish frame".',
    flip: 'Flip direction', name: 'Fish name (optional)', cancel: 'Cancel', drop: 'Drop in tank'
  };
  var VI_TXT = { count: '{n} chú cá', tank: 'Bể cá', fish: 'Cá', saved: 'bo-ca-pollan.png', err: 'Không đọc được ảnh này. Hãy thử ảnh khác.', upErr: 'Chưa thả được cá vào bể lớp. Kiểm tra mạng rồi thử lại.' };
  var EN_TXT = { count: '{n} fish', tank: 'Fish tank', fish: 'Fish', saved: 'pollan-aquarium.png', err: 'Could not read this photo. Please try another.', upErr: 'Could not add the fish to the class tank. Check your connection and try again.' };
  var TXT = lang === 'en' ? EN_TXT : VI_TXT;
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
    weeds = [];
    var n = Math.max(4, Math.round(W / 110));
    for (var i = 0; i < n; i++) weeds.push({ x: (i + .5) * W / n + (Math.random() - .5) * 40, h: H * (.18 + Math.random() * .22), ph: Math.random() * 6, c: Math.random() < .5 ? '#2E8B57' : '#3FA266' });
    rays = [0, 1, 2, 3].map(function (i) { return { x: W * (.1 + i * .27), w: 40 + Math.random() * 60, ph: Math.random() * 6 }; });
    fish.forEach(function (f) { sizeFish(f); f.x = Math.min(f.x, W - 20); f.y = Math.min(f.y, H * .8); });
  }

  /* ---------- fish ---------- */
  var SAND = function () { return H - Math.max(26, H * .07); };
  function sizeFish(f) {
    var base = Math.max(96, Math.min(160, W * .3)) * f.scale;
    var ar = f.img.height / f.img.width;
    f.w = base; f.h = base * ar;
    if (f.h > base * .9) { f.h = base * .9; f.w = f.h / ar; }
  }
  function makeFish(img, name, id) {
    var f = { img: img, name: name || '', id: id || null, scale: .85 + Math.random() * .3,
      x: Math.random() * (W || 300), y: 60 + Math.random() * ((H || 300) * .6),
      vx: 0, vy: 0, dir: Math.random() < .5 ? 1 : -1, face: 1, ph: Math.random() * 6,
      tx: 0, ty: 0, t: 0, speed: 38 + Math.random() * 30, pulse: 0 };
    f.face = f.dir; sizeFish(f); pickTarget(f);
    return f;
  }
  function pickTarget(f) {
    f.tx = 40 + Math.random() * Math.max(40, W - 80);
    f.ty = 40 + Math.random() * Math.max(40, SAND() - 80 - f.h);
    f.t = 3 + Math.random() * 5;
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
  function drawFish(f, time) {
    var img = f.img, w = f.w, h = f.h;
    var amp = h * .07 * (1 + Math.min(1.5, Math.abs(f.vx) / 60));
    var strips = 14, sw = img.width / strips, dw = w / strips;
    var s = 1 + f.pulse * .18;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.face * s, s);
    ctx.rotate(Math.max(-.35, Math.min(.35, f.vy / 140)) * f.face);
    ctx.translate(-w / 2, -h / 2);
    for (var i = 0; i < strips; i++) {
      var k = 1 - (i + .5) / strips;          // 1 at tail (left), 0 at head (right)
      var off = Math.sin(f.ph - i * .45) * amp * k * k;
      ctx.drawImage(img, i * sw, 0, sw + .6, img.height, i * dw, off, dw + .6, h);
    }
    ctx.restore();
  }

  function drawScene(time) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3BB3B0'); g.addColorStop(.45, '#1B7F86'); g.addColorStop(1, '#0B4B57');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    rays.forEach(function (r) {
      var x = r.x + Math.sin(time * .25 + r.ph) * 30;
      var rg = ctx.createLinearGradient(0, 0, 0, H * .8);
      rg.addColorStop(0, 'rgba(255,255,255,.13)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + r.w, 0); ctx.lineTo(x + r.w * 2.2 + 60, H * .8); ctx.lineTo(x + 60, H * .8); ctx.fill();
    });
    ctx.restore();
    var sy = SAND();
    weeds.forEach(function (wd) {
      ctx.strokeStyle = wd.c; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(wd.x, sy + 6);
      for (var j = 1; j <= 6; j++) {
        var yy = sy + 6 - wd.h * j / 6;
        ctx.lineTo(wd.x + Math.sin(time * 1.1 + wd.ph + j * .7) * j * 3.2, yy);
      }
      ctx.stroke();
    });
    var sg = ctx.createLinearGradient(0, sy, 0, H);
    sg.addColorStop(0, '#E8D3A2'); sg.addColorStop(1, '#C9AE74');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(0, sy + 8);
    for (var x = 0; x <= W + 20; x += 20) ctx.lineTo(x, sy + Math.sin(x * .02) * 5);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  }

  function drawOverlay() {
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    bubbles.forEach(function (b) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#8A5A2B';
    pellets.forEach(function (p) { ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, 7); ctx.fill(); });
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

    fish.forEach(function (f) {
      var target = null, best = 1e9;
      pellets.forEach(function (p) { var d = Math.hypot(p.x - f.x, p.y - f.y); if (d < best) { best = d; target = p; } });
      var tx = f.tx, ty = f.ty, sp = f.speed;
      if (target && best < Math.max(W, H)) { tx = target.x; ty = target.y; sp = f.speed * 2.4; }
      else { f.t -= dt; if (f.t <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 20) pickTarget(f); }
      var dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1;
      var ax = dx / d * sp, ay = dy / d * sp * .6;
      f.vx += (ax - f.vx) * Math.min(1, dt * 1.4);
      f.vy += (ay - f.vy) * Math.min(1, dt * 1.4);
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.y = Math.max(f.h / 2 + 6, Math.min(floor - f.h / 2, f.y));
      if (Math.abs(f.vx) > 6) f.dir = f.vx > 0 ? 1 : -1;
      f.face += (f.dir - f.face) * Math.min(1, dt * 6);
      f.ph += dt * (4 + Math.abs(f.vx) / 12);
      f.pulse = Math.max(0, f.pulse - dt * 2);
      if (target && Math.hypot(target.x - f.x - f.dir * f.w * .35, target.y - f.y) < f.h * .55 + 6) {
        pellets.splice(pellets.indexOf(target), 1); f.pulse = 1;
      }
    });
  }
  function frame(ts) {
    if (!running) return;
    var t = ts / 1000, dt = Math.min(.05, last ? t - last : 0); last = t;
    step(dt, t);
    drawScene(t);
    fish.forEach(function (f) { drawFish(f, t); });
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
      if (Math.abs(x - f.x) < f.w / 2 + 6 && Math.abs(y - f.y) < f.h / 2 + 6) {
        pop.fish = f; popName.textContent = f.name || TXT.fish; pop.hidden = false; placePop();
        document.getElementById('pop-remove').hidden = f.canDelete === false;
        f.pulse = 1; f.vx += f.dir * 140; return;
      }
    }
    hidePop();
    pellets.push({ x: x, y: Math.min(y, SAND() - 6), s: Math.random() * 6, age: 0 });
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
  function updateCount() { document.getElementById('count').textContent = TXT.count.replace('{n}', fish.length); }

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
  document.getElementById('drop').addEventListener('click', function () {
    if (!result) return;
    var name = nameIn.value.trim().slice(0, 20), id = 'f' + Date.now();
    if (cloud && cloud.current) {
      var btn = this; btn.disabled = true;
      var data = packImage(result);
      cloud.sb.from('aquarium_fish').insert({ class_id: cloud.current, name: name, image: data }).select('id,name,image,created_by').single()
        .then(function (r) {
          btn.disabled = false;
          if (r.error) { alert(TXT.upErr); return; }
          return imgFromData(r.data.image).then(function (img) {
            removeStarters();
            var f = cloudFish(r.data, img); f.x = W / 2; f.y = 30; f.pulse = 1;
            fish.push(f); updateCount(); dlg.close();
          });
        }, function () { btn.disabled = false; alert(TXT.upErr); });
      return;
    }
    var small = toCanvas(result, 260);
    removeStarters();
    var f = makeFish(small, name, id);
    f.x = W / 2; f.y = 30; f.pulse = 1;
    fish.push(f);
    var list = loadSaved();
    list.push({ id: id, name: name, img: small.toDataURL('image/png') });
    if (list.length > 24) list = list.slice(-24);
    writeSaved(list);
    if (fish.length > 24) fish.shift();
    updateCount();
    dlg.close();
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
    var f = makeFish(img, row.name, row.id);
    f.cloud = true; f.canDelete = cloud.manage || row.created_by === cloud.uid;
    return f;
  }
  function loadLocal() {
    return Promise.all(loadSaved().map(function (s) { return imgFromData(s.img).then(function (i) { return i ? makeFish(i, s.name, s.id) : null; }); }))
      .then(function (list) { return list.filter(Boolean); });
  }
  function loadClass(cid) {
    return cloud.sb.from('aquarium_fish').select('id,name,image,created_by').eq('class_id', cid).order('created_at')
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
    cloud.sb.from('aquarium_fish').select('id').eq('class_id', cid).then(function (r) {
      if (r.error || cloud.current !== cid) return;
      var ids = r.data.map(function (x) { return x.id; });
      var have = {}; fish.forEach(function (f) { if (f.cloud) have[f.id] = 1; });
      fish = fish.filter(function (f) { return !f.cloud || ids.indexOf(f.id) >= 0; });
      var missing = ids.filter(function (id) { return !have[id]; });
      if (!missing.length) { if (!fish.length) addStarters(); updateCount(); return; }
      cloud.sb.from('aquarium_fish').select('id,name,image,created_by').in('id', missing).then(function (r2) {
        if (r2.error || cloud.current !== cid) return;
        Promise.all(r2.data.map(function (row) { return imgFromData(row.image).then(function (i) { return i ? cloudFish(row, i) : null; }); }))
          .then(function (list) {
            list = list.filter(Boolean); if (!list.length) return;
            removeStarters();
            list.forEach(function (f) { f.x = W / 2; f.y = 30; f.pulse = 1; fish.push(f); });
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
