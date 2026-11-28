(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var EN = window.POLLAN_EN || {};
  var VI_RUNTIME = window.POLLAN_VI_RUNTIME || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------
     1. Language (VI source text lives in the HTML; EN comes from i18n.js)
     ------------------------------------------------------------------ */
  var VI = Object.assign({}, VI_RUNTIME);
  var textNodes = Array.prototype.slice.call(doc.querySelectorAll('[data-i18n]'));
  var attrNodes = Array.prototype.slice.call(doc.querySelectorAll('[data-i18n-attr]'));

  textNodes.forEach(function (el) { VI[el.dataset.i18n] = el.textContent.trim(); });
  attrNodes.forEach(function (el) {
    el.dataset.i18nAttr.split(';').forEach(function (pair) {
      var p = pair.split(':');
      VI[p[1]] = el.getAttribute(p[0]);
    });
  });

  var lang = 'vi';
  function t(key) {
    if (lang === 'en' && EN[key] != null) return EN[key];
    return VI[key] != null ? VI[key] : (EN[key] || key);
  }

  function readInitialLang() {
    var fromUrl = new URLSearchParams(location.search).get('lang');
    if (fromUrl === 'en' || fromUrl === 'vi') return fromUrl;
    try { var saved = localStorage.getItem('pollan-lang'); if (saved === 'en' || saved === 'vi') return saved; } catch (e) {}
    return 'vi';
  }

  function applyLang(next, opts) {
    opts = opts || {};
    lang = next;
    root.lang = next;
    textNodes.forEach(function (el) {
      if (el.hasAttribute('data-split')) return;
      el.textContent = t(el.dataset.i18n);
    });
    attrNodes.forEach(function (el) {
      el.dataset.i18nAttr.split(';').forEach(function (pair) {
        var p = pair.split(':');
        el.setAttribute(p[0], t(p[1]));
      });
    });
    doc.querySelectorAll('.lang-switch button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.lang === next));
    });
    updateMenuLabel();
    refreshFormErrors();
    if (!opts.skipTitle) swapHeadline(t('hero.title'), opts.animate);
    try { localStorage.setItem('pollan-lang', next); } catch (e) {}
    if (opts.updateUrl) {
      var url = new URL(location.href);
      if (next === 'vi') url.searchParams.delete('lang'); else url.searchParams.set('lang', next);
      try { history.replaceState(null, '', url); } catch (e) {}
    }
  }

  doc.querySelectorAll('.lang-switch button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.lang === lang) return;
      applyLang(btn.dataset.lang, { animate: true, updateUrl: true });
    });
  });

  /* ------------------------------------------------------------------
     2. Headline: split into masked words, animate in on load and on
        language change (motion answers the visitor's action)
     ------------------------------------------------------------------ */
  var title = doc.querySelector('.hero-title');
  var hero = doc.querySelector('.hero');
  var swapToken = 0;

  function buildWords(el, text) {
    el.textContent = '';
    text.split(/\s+/).forEach(function (word, i, arr) {
      var outer = doc.createElement('span');
      outer.className = 'w';
      var inner = doc.createElement('span');
      inner.style.setProperty('--i', i);
      inner.textContent = word;
      outer.appendChild(inner);
      el.appendChild(outer);
      if (i < arr.length - 1) el.appendChild(doc.createTextNode(' '));
    });
    return text.split(/\s+/).length;
  }

  function swapHeadline(text, animate) {
    if (!title) return;
    var token = ++swapToken;
    var heroVisible = hero && hero.getBoundingClientRect().bottom > 0;
    if (!animate || reduceMotion.matches || !heroVisible || !title.classList.contains('is-in')) {
      buildWords(title, text);
      return;
    }
    var count = title.querySelectorAll('.w').length;
    title.classList.add('is-out');
    title.classList.remove('is-in');
    window.setTimeout(function () {
      if (token !== swapToken) return;
      buildWords(title, text);
      title.classList.remove('is-out');
      title.classList.add('is-swap');
      void title.offsetWidth; // commit start position
      title.classList.remove('is-swap');
      title.classList.add('is-in');
    }, 260 + count * 22);
  }

  function playIntro() {
    if (!hero) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        hero.classList.add('is-in');
        if (title) title.classList.add('is-in');
      });
    });
  }

  /* ------------------------------------------------------------------
     3. Header: border on scroll, mobile menu, active section
     ------------------------------------------------------------------ */
  var header = doc.querySelector('.site-header');
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      updateToTop();
      ticking = false;
    });
  }, { passive: true });

  var toTop = doc.getElementById('to-top');
  function updateToTop() {
    if (!toTop) return;
    var show = window.scrollY > window.innerHeight * 0.9;
    if (show === toTop.classList.contains('is-visible')) return;
    toTop.classList.toggle('is-visible', show);
    toTop.setAttribute('aria-hidden', String(!show));
    toTop.tabIndex = show ? 0 : -1;
  }
  if (toTop) {
    toTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      var brand = doc.querySelector('.brand');
      if (brand) brand.focus({ preventScroll: true });
    });
    updateToTop();
  }

  var nav = doc.getElementById('main-nav');
  var toggle = doc.querySelector('.menu-toggle');
  function updateMenuLabel() {
    if (!toggle) return;
    var open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.querySelector('.visually-hidden').textContent = t(open ? 'nav.menuClose' : 'nav.menu');
  }
  function setMenu(open, returnFocus) {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    doc.body.classList.toggle('nav-open', open);
    updateMenuLabel();
    if (open) {
      var first = nav.querySelector('a');
      if (first) first.focus({ preventScroll: true });
    } else if (returnFocus) {
      toggle.focus();
    }
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && nav.classList.contains('is-open')) setMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false, true);
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (mq) {
      if (mq.matches && nav.classList.contains('is-open')) setMenu(false);
    });
  }

  if ('IntersectionObserver' in window) {
    var navLinks = {};
    doc.querySelectorAll('.main-nav ul a').forEach(function (a) { navLinks[a.hash.slice(1)] = a; });
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = navLinks[entry.target.id];
        if (!link) return;
        if (entry.isIntersecting) {
          Object.keys(navLinks).forEach(function (k) { navLinks[k].removeAttribute('aria-current'); });
          link.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(navLinks).forEach(function (id) {
      var s = doc.getElementById(id);
      if (s) sectionObserver.observe(s);
    });
  }

  /* ------------------------------------------------------------------
     4. Course tabs (WAI-ARIA tabs pattern, arrow keys + Home/End)
     ------------------------------------------------------------------ */
  var tabs = Array.prototype.slice.call(doc.querySelectorAll('.course-tabs [role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (tb) {
      var selected = tb === tab;
      tb.setAttribute('aria-selected', String(selected));
      tb.tabIndex = selected ? 0 : -1;
      var panel = doc.getElementById(tb.getAttribute('aria-controls'));
      if (!panel) return;
      if (selected) {
        if (panel.hidden) {
          panel.hidden = false;
          panel.classList.remove('is-entering');
          void panel.offsetWidth;
          panel.classList.add('is-entering');
        }
      } else {
        panel.hidden = true;
      }
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* ------------------------------------------------------------------
     5. Journey line draws once when the steps scroll into view
     ------------------------------------------------------------------ */
  var steps = doc.querySelector('.steps');
  if (steps) {
    if ('IntersectionObserver' in window) {
      var stepObserver = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { steps.classList.add('is-drawn'); stepObserver.disconnect(); }
      }, { threshold: 0.35 });
      stepObserver.observe(steps);
    } else {
      steps.classList.add('is-drawn');
    }
  }

  /* ------------------------------------------------------------------
     6. Mobile sticky booking bar: shown after the hero button scrolls
        away, hidden again once the booking form is on screen
     ------------------------------------------------------------------ */
  var sticky = doc.getElementById('sticky-cta');
  var heroCta = doc.getElementById('hero-cta');
  var bookSection = doc.getElementById('book');
  if (sticky && heroCta && bookSection && 'IntersectionObserver' in window) {
    var pastHero = false, atBook = false;
    var stickyLink = sticky.querySelector('a');
    var renderSticky = function () {
      var show = pastHero && !atBook;
      sticky.classList.toggle('is-visible', show);
      sticky.setAttribute('aria-hidden', String(!show));
      stickyLink.tabIndex = show ? 0 : -1;
    };
    new IntersectionObserver(function (entries) {
      var e = entries[0];
      pastHero = !e.isIntersecting && e.boundingClientRect.top < 0;
      renderSticky();
    }).observe(heroCta);
    new IntersectionObserver(function (entries) {
      atBook = entries[0].isIntersecting;
      renderSticky();
    }, { rootMargin: '0px 0px -20% 0px' }).observe(bookSection);
  }

  /* ------------------------------------------------------------------
     7. Map loads only when asked (keeps the page light on mobile data)
     ------------------------------------------------------------------ */
  var mapBtn = doc.querySelector('.map-btn');
  if (mapBtn) {
    mapBtn.addEventListener('click', function () {
      var frame = doc.createElement('iframe');
      // Pin from the centre's Google Maps listing (10.256218, 105.9300407).
      frame.src = 'https://www.google.com/maps?q=10.256218,105.9300407&z=17&hl=' + lang + '&output=embed';
      frame.title = lang === 'en' ? 'Map to Pollan Academy' : 'Bản đồ đến Pollan Academy';
      frame.loading = 'lazy';
      frame.referrerPolicy = 'no-referrer-when-downgrade';
      doc.getElementById('map').appendChild(frame);
      mapBtn.remove();
      frame.focus();
    });
  }

  /* ------------------------------------------------------------------
     8. Booking form: validate on blur, error summary on submit
     ------------------------------------------------------------------ */
  var form = doc.getElementById('booking-form');
  var success = doc.getElementById('form-success');
  var summary = doc.getElementById('error-summary');
  var submitBtn = doc.getElementById('submit-btn');
  var statusEl = doc.getElementById('form-status');
  var errors = {}; // field name -> i18n key
  var touched = {};

  var rules = {
    name: function (v) { return v.trim().length >= 2 ? null : 'form.errName'; },
    phone: function (v) { return /^0\d{9}$/.test(normalisePhone(v)) ? null : 'form.errPhone'; },
    course: function (v) { return v ? null : 'form.errCourse'; }
  };

  function normalisePhone(v) {
    var digits = v.replace(/[\s.\-()]/g, '');
    if (digits.indexOf('+84') === 0) digits = '0' + digits.slice(3);
    else if (digits.indexOf('84') === 0 && digits.length === 11) digits = '0' + digits.slice(2);
    return digits;
  }

  function validateField(name) {
    var field = form.elements[name];
    var key = rules[name](field.value);
    errors[name] = key;
    var errEl = form.querySelector('[data-err-for="' + name + '"]');
    errEl.textContent = key ? t(key) : '';
    if (key) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
    return !key;
  }

  function refreshFormErrors() {
    if (!form) return;
    Object.keys(errors).forEach(function (name) {
      var errEl = form.querySelector('[data-err-for="' + name + '"]');
      if (errEl) errEl.textContent = errors[name] ? t(errors[name]) : '';
    });
    if (!summary.hidden) renderSummary();
    if (submitBtn && submitBtn.getAttribute('aria-busy') === 'true') {
      submitBtn.querySelector('.btn-label').textContent = t('form.sending');
    }
  }

  function renderSummary() {
    var list = summary.querySelector('ul');
    list.textContent = '';
    var bad = Object.keys(rules).filter(function (n) { return errors[n]; });
    if (!bad.length) { summary.hidden = true; return; }
    bad.forEach(function (n) {
      var li = doc.createElement('li');
      var a = doc.createElement('a');
      a.href = '#' + form.elements[n].id;
      a.textContent = t(errors[n]);
      a.addEventListener('click', function (e) { e.preventDefault(); form.elements[n].focus(); });
      li.appendChild(a);
      list.appendChild(li);
    });
    summary.hidden = false;
  }

  /* No form service connected (e.g. GitHub Pages without Formspree)?
     Show Call / Zalo buttons instead of a form whose requests would be lost.
     Set data-endpoint on the form (Formspree URL) to bring the form back. */
  var isDev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var onNetlify = /\.netlify\.app$/.test(location.hostname) || (form && form.dataset.live === 'true');
  if (form && !form.dataset.endpoint && !onNetlify && !isDev) {
    form.hidden = true;
    var card = doc.getElementById('contact-card');
    if (card) card.hidden = false;
  }

  if (form) {
    Object.keys(rules).forEach(function (name) {
      var field = form.elements[name];
      field.addEventListener('blur', function () {
        if (field.value || touched[name]) { touched[name] = true; validateField(name); }
      });
      field.addEventListener(name === 'course' ? 'change' : 'input', function () {
        if (touched[name] && errors[name]) { validateField(name); if (!summary.hidden) renderSummary(); }
      });
    });

    doc.querySelectorAll('[data-prefill]').forEach(function (link) {
      link.addEventListener('click', function () {
        form.elements.course.value = link.dataset.prefill;
        if (touched.course) validateField('course');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      statusEl.textContent = '';
      var ok = Object.keys(rules).map(function (n) { touched[n] = true; return validateField(n); }).every(Boolean);
      if (!ok) { renderSummary(); summary.focus(); return; }
      summary.hidden = true;

      var data = {
        name: form.elements.name.value.trim(),
        phone: normalisePhone(form.elements.phone.value),
        course: form.elements.course.value,
        age: form.elements.age.value,
        time: (form.querySelector('input[name="time"]:checked') || {}).value,
        note: form.elements.note.value.trim(),
        lang: lang,
        submittedAt: new Date().toISOString()
      };

      setBusy(true);
      send(data).then(function () {
        setBusy(false);
        form.hidden = true;
        success.hidden = false;
        success.focus();
      }).catch(function () {
        setBusy(false);
        statusEl.textContent = t('form.errNetwork');
      });
    });

    doc.getElementById('form-again').addEventListener('click', function () {
      form.reset();
      errors = {}; touched = {};
      form.querySelectorAll('[aria-invalid]').forEach(function (f) { f.removeAttribute('aria-invalid'); });
      form.querySelectorAll('.err').forEach(function (el) { el.textContent = ''; });
      success.hidden = true;
      form.hidden = false;
      form.elements.name.focus();
    });
  }

  function setBusy(busy) {
    submitBtn.disabled = busy;
    submitBtn.setAttribute('aria-busy', String(busy));
    submitBtn.querySelector('.btn-label').textContent = t(busy ? 'form.sending' : 'form.submit');
  }

  /* Where bookings go. Set data-endpoint on the <form> to a Formspree URL,
     a Google Apps Script web app, or your own API that accepts JSON. */
  function send(data) {
    var endpoint = form.dataset.endpoint;
    // On Netlify (*.netlify.app, or set data-live="true" on the form for a custom domain),
    // bookings go to Netlify Forms and appear in the Netlify dashboard / email notifications.
    if (!endpoint && form.hasAttribute('data-netlify') &&
        (/\.netlify\.app$/.test(location.hostname) || form.dataset.live === 'true')) {
      var body = new URLSearchParams();
      body.append('form-name', 'booking');
      body.append('company', form.elements.company ? form.elements.company.value : '');
      Object.keys(data).forEach(function (k) { body.append(k, data[k] == null ? '' : data[k]); });
      return fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString()
      }).then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); });
    }
    if (!endpoint) {
      // Demo mode: no backend configured yet. Keep a local copy so nothing is lost while testing.
      return new Promise(function (resolve) {
        try {
          var list = JSON.parse(localStorage.getItem('pollan-bookings') || '[]');
          list.push(data);
          localStorage.setItem('pollan-bookings', JSON.stringify(list));
        } catch (e) {}
        console.info('[Pollan] Demo booking (no endpoint set):', data);
        window.setTimeout(resolve, 900);
      });
    }
    var controller = 'AbortController' in window ? new AbortController() : null;
    var timer = controller ? window.setTimeout(function () { controller.abort(); }, 15000) : null;
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timer) window.clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
    });
  }

  /* ------------------------------------------------------------------
     9. Start
     ------------------------------------------------------------------ */
  if (new URLSearchParams(location.search).get('review') === '1') root.classList.add('review-mode');

  var initial = readInitialLang();
  if (initial !== 'vi') applyLang(initial, { animate: false });
  else buildWords(title, t('hero.title'));

  // Start the intro once fonts are ready (so words don't reflow mid-animation), but never wait long.
  var started = false;
  var start = function () { if (!started) { started = true; playIntro(); } };
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(start);
  window.setTimeout(start, 500);
})();
