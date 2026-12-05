// Shared behaviour for the client sites: header, mobile menu, scroll reveal, hero parallax,
// photo carousel + lightbox, area checker, problem finder and the quote form.
(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Smooth, weighted scrolling (desktop wheel/trackpad; touch keeps its native feel).
  var lenis = null;
  if (window.Lenis && !calm) {
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 1 });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      var el = a && a.getAttribute('href').length > 1 && d.querySelector(a.getAttribute('href'));
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -90, duration: 1.2 }); }
    });
  }
  var hold = function (on) { if (lenis) lenis[on ? 'stop' : 'start'](); };

  // Scroll-linked motion: solid header, progress bar, hero drift, photo parallax.
  var top = d.querySelector('.top'), bar = d.querySelector('.progress'), heroIn = d.querySelector('.hero .wrap');
  var plx = [].slice.call(d.querySelectorAll('[data-plx]')), ticking = false;
  var heroForm = d.getElementById('get-quote'), qtab = d.querySelector('.qtab'), mbar = d.querySelector('.mbar');

  // Slide-out quote form
  var qd = d.querySelector('dialog.qd');
  if (qd && qd.showModal) {
    d.querySelectorAll('[data-open-quote]').forEach(function (b) {
      b.addEventListener('click', function () {
        qd.showModal(); hold(true);
        if (window.innerWidth > 1040) setTimeout(function () { qd.querySelector('input').focus(); }, 350);
      });
    });
    qd.querySelector('.qd-x').addEventListener('click', function () { qd.close(); });
    qd.addEventListener('click', function (e) { if (e.target === qd) qd.close(); });
    qd.addEventListener('close', function () { hold(false); });
  }
  var onScroll = function () {
    var y = window.scrollY, vh = window.innerHeight;
    if (top) top.classList.toggle('scrolled', y > 20);
    // Quote tab / phone bar follow the visitor once the hero form has scrolled out of view.
    var follow = !heroForm || heroForm.getBoundingClientRect().bottom < 0;
    if (qtab) qtab.classList.toggle('on', follow);
    if (mbar) mbar.classList.toggle('on', follow || y > 300);
    if (!calm) {
      if (bar) bar.style.transform = 'scaleX(' + Math.min(1, y / Math.max(1, d.body.scrollHeight - vh)).toFixed(4) + ')';
      if (heroIn && window.innerWidth > 1040 && y < vh * 1.2) {
        heroIn.style.transform = 'translate3d(0,' + (y * 0.18).toFixed(1) + 'px,0)';
        heroIn.style.opacity = Math.max(0, 1 - y / (vh * 0.85)).toFixed(3);
      }
      plx.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) el.style.setProperty('--plx', (((r.top + r.height / 2) - vh / 2) * -0.06).toFixed(1) + 'px');
      });
    }
    ticking = false;
  };
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // Hero video: stay on the poster frame for visitors who ask for less motion or data saving.
  // Phones get the lighter portrait cut; nothing downloads for reduced-motion or data-saver visitors.
  var vid = d.querySelector('video.hero-bg');
  if (vid) {
    var small = window.matchMedia('(max-width: 700px)').matches;
    if (small && vid.dataset.posterM) vid.poster = vid.dataset.posterM;
    if (calm || (navigator.connection && navigator.connection.saveData)) vid.removeAttribute('autoplay');
    else {
      vid.src = small ? vid.dataset.srcM : vid.dataset.src;
      var p = vid.play();
      if (p && p.catch) p.catch(function () {});
    }
  }

  // Mobile menu
  var burger = d.querySelector('.burger'), mnav = d.querySelector('.mnav');
  if (burger && mnav) {
    var toggle = function (open) {
      mnav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open);
      d.body.style.overflow = open ? 'hidden' : '';
      hold(open);
    };
    burger.addEventListener('click', function () { toggle(!mnav.classList.contains('open')); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
  }

  // Scroll reveal
  var rv = d.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        io.unobserve(e.target);
        if (e.target.hasAttribute('data-plx')) setTimeout(function () { e.target.classList.add('settled'); }, 1700);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // Carousel arrows
  d.querySelectorAll('[data-rail]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var rail = d.querySelector('.rail');
      rail.scrollBy({ left: btn.dataset.rail * Math.min(rail.clientWidth * 0.8, 720), behavior: calm ? 'auto' : 'smooth' });
    });
  });

  // Lightbox
  var links = [].slice.call(d.querySelectorAll('a[data-lb]'));
  if (links.length && window.HTMLDialogElement) {
    var dlg = d.createElement('dialog'), idx = 0;
    dlg.className = 'lb';
    dlg.innerHTML = '<div class="lb-in"><img alt=""></div><button class="x" aria-label="Close">×</button>' +
      '<button class="p" aria-label="Previous photo">‹</button><button class="nx" aria-label="Next photo">›</button><div class="ct"></div>';
    d.body.appendChild(dlg);
    var img = dlg.querySelector('img'), ct = dlg.querySelector('.ct');
    var show = function (i) {
      idx = (i + links.length) % links.length;
      img.src = links[idx].href;
      img.alt = links[idx].querySelector('img').alt;
      ct.textContent = (idx + 1) + ' / ' + links.length;
    };
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) { e.preventDefault(); show(i); dlg.showModal(); hold(true); });
    });
    dlg.querySelector('.x').onclick = function () { dlg.close(); };
    dlg.querySelector('.p').onclick = function () { show(idx - 1); };
    dlg.querySelector('.nx').onclick = function () { show(idx + 1); };
    dlg.addEventListener('click', function (e) { if (e.target.classList.contains('lb-in')) dlg.close(); });
    dlg.addEventListener('close', function () { hold(false); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  // "Do we cover your area?" checker
  d.querySelectorAll('form[data-areas]').forEach(function (f) {
    var areas = JSON.parse(f.dataset.areas), out = f.querySelector('output');
    var plain = function (s) { return s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim(); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var q = plain(f.querySelector('input').value);
      if (q.length < 2) { out.className = ''; out.textContent = 'Type your town or area, for example ' + areas[1] + '.'; return; }
      var hit = areas.filter(function (a) { var p = plain(a); return p.indexOf(q) > -1 || q.indexOf(p) > -1; })[0];
      out.className = hit || /dublin|^d ?\d/.test(q) ? 'yes' : '';
      out.textContent = hit ? 'Yes, we cover ' + hit + '. Ring ' + f.dataset.phone + ' for a free quote.'
        : /dublin|^d ?\d/.test(q) ? 'Yes, we cover all of Dublin. Ring ' + f.dataset.phone + ' for a free quote.'
        : 'We cover all of Dublin and the surrounding areas. Ring ' + f.dataset.phone + ' and we will confirm straight away.';
    });
  });

  // Problem finder
  d.querySelectorAll('[data-finder]').forEach(function (box) {
    var items = JSON.parse(box.dataset.finder), ans = box.querySelector('.answer');
    var btns = [].slice.call(box.querySelectorAll('.opts button'));
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        var it = items[i];
        ans.querySelector('h3').textContent = it.title;
        ans.querySelector('p').textContent = it.text;
        ans.querySelector('.more').href = it.href;
        ans.querySelector('.ask').href = 'https://wa.me/' + box.dataset.wa + '?text=' +
          encodeURIComponent('Hi, I would like a free quote. Problem: ' + it.label + '.');
        ans.hidden = false;
      });
    });
  });

  // Conversion events for Google Ads / Analytics (picked up by gtag or Tag Manager when installed).
  var track = function (name, sendTo) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: name });
    if (typeof window.gtag === 'function') {
      window.gtag('event', name);
      if (sendTo) window.gtag('event', 'conversion', { send_to: sendTo });
    }
  };
  var ads = window.ADS || {};
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="tel:"],a[href*="wa.me"]');
    if (!a) return;
    if (a.href.indexOf('tel:') === 0) track('phone_click', ads.call);
    else track('whatsapp_click');
  });

  // Cookie banner: Accept / Decline updates Google Consent Mode and is remembered on this device.
  var cookie = d.querySelector('.cookie');
  var stored = null;
  try { stored = localStorage.getItem('cookie_consent'); } catch (err) {}
  var setConsent = function (v) {
    try { localStorage.setItem('cookie_consent', v); } catch (err) {}
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
      window.gtag('set', 'ads_data_redaction', v === 'denied');
    }
    cookie.hidden = true;
    d.body.classList.remove('has-cookie');
  };
  if (cookie) {
    if (!stored) { cookie.hidden = false; d.body.classList.add('has-cookie'); }
    cookie.querySelectorAll('[data-consent]').forEach(function (b) {
      b.addEventListener('click', function () { setConsent(b.dataset.consent); });
    });
    d.querySelectorAll('[data-cookie-settings]').forEach(function (b) {
      b.addEventListener('click', function () { cookie.hidden = false; d.body.classList.add('has-cookie'); });
    });
  }

  // Remember where the visitor came from (Google Ads click id and UTM tags) so it arrives with the lead.
  var src = {};
  try { src = JSON.parse(sessionStorage.getItem('lead_src') || '{}'); } catch (err) {}
  var qs = new URLSearchParams(location.search);
  ['gclid', 'utm_source', 'utm_campaign', 'utm_term'].forEach(function (k) { if (qs.get(k)) src[k] = qs.get(k); });
  if (!src.landing) src.landing = location.pathname;
  try { sessionStorage.setItem('lead_src', JSON.stringify(src)); } catch (err) {}

  // Quote form: sends to Web3Forms, then opens the thank-you page. Falls back to WhatsApp if sending fails.
  d.querySelectorAll('form[data-quote]').forEach(function (f) {
    // The browser checks type="email" before submit fires; show our own message instead of its bubble.
    var emailIn = f.elements.email;
    if (emailIn) emailIn.addEventListener('invalid', function (e) {
      if (f.querySelector(':invalid') !== emailIn) return;
      e.preventDefault();
      var err = f.querySelector('.form-err');
      emailIn.classList.add('bad');
      err.textContent = 'Please check your email address, or leave it blank.'; err.hidden = false;
      emailIn.focus();
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      // Name and phone are a must: block blanks, spaces only and made-up numbers before anything is sent.
      var nameEl = f.elements.name, phoneEl = f.elements.phone, emailEl = f.elements.email, err = f.querySelector('.form-err');
      [nameEl, phoneEl, emailEl].forEach(function (el) { if (el) el.classList.remove('bad'); });
      var nm = nameEl.value.trim().replace(/\s+/g, ' ');
      // Irish numbers: +353 is fixed, so we want the 9 digits after it (85 123 4567).
      // Also accept 085 123 4567 or +353 85 123 4567, and 8-digit Dublin landlines (1 234 5678).
      var digits = phoneEl.value.replace(/\D/g, '');
      if (digits.indexOf('00353') === 0) digits = digits.slice(5);
      else if (digits.indexOf('353') === 0 && digits.length > 10) digits = digits.slice(3);
      if (digits.charAt(0) === '0') digits = digits.slice(1);
      var okPhone = (digits.length === 9 || (digits.length === 8 && digits.charAt(0) === '1')) && !/^(\d)\1+$/.test(digits);
      // Email is optional: blank is fine, but if given it has to look like a real address.
      var em = emailEl ? emailEl.value.trim() : '';
      var problem = !/[A-Za-z\u00C0-\u024F]{2,}/.test(nm) ? [nameEl, 'Please enter your name.']
        : !okPhone ? [phoneEl, 'Please enter your 9-digit number after +353, e.g. 85 123 4567.']
        : em && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? [emailEl, 'Please check your email address, or leave it blank.']
        : null;
      if (problem) {
        problem[0].classList.add('bad');
        err.textContent = problem[1]; err.hidden = false;
        problem[0].focus();
        return;
      }
      err.hidden = true;
      nameEl.value = nm;
      if (emailEl) emailEl.value = em;
      var nice = digits.length === 9 ? digits.replace(/^(\d{2})(\d{3})(\d{4})$/, '$1 $2 $3') : digits.replace(/^(\d)(\d{3})(\d{4})$/, '$1 $2 $3');
      phoneEl.value = nice;
      var fullPhone = '+353 ' + nice;
      ['gclid', 'utm_source', 'utm_campaign', 'utm_term'].forEach(function (k) { if (f.elements[k]) f.elements[k].value = src[k] || ''; });
      if (f.elements.page) f.elements.page.value = location.href.split('?')[0] + (src.landing && src.landing !== location.pathname ? ' (landed on ' + src.landing + ')' : '');
      if (f.elements.subject) f.elements.subject.value = 'New lead: ' + nameEl.value + ' - ' + fullPhone + ' - ' + f.dataset.site;
      var v = new FormData(f), rows = ['Quote request from ' + f.dataset.site], ok = f.querySelector('.form-ok');
      Array.from(v.keys()).forEach(function (k) { if (k !== 'botcheck' && !String(v.get(k)).trim()) v.delete(k); });
      v.set('phone', fullPhone);
      var btn = f.querySelector('button.btn-primary'), label = btn.innerHTML;
      [['name', 'Name'], ['phone', 'Phone'], ['email', 'Email'], ['area', 'Area'], ['service', 'Service'], ['details', 'Details']]
        .forEach(function (p) { if (v.get(p[0])) rows.push(p[1] + ': ' + v.get(p[0])); });
      var done = function (msg) { ok.textContent = msg; ok.hidden = false; };
      var viaWhatsApp = function () {
        btn.disabled = false; btn.innerHTML = label;
        window.open('https://wa.me/' + f.dataset.wa + '?text=' + encodeURIComponent(rows.join('\n')), '_blank', 'noopener');
        done('We could not send the form just now, so it has opened in WhatsApp: press send there. Urgent? Call ' + f.dataset.phone + '.');
      };
      if (!f.dataset.endpoint) return viaWhatsApp();
      btn.disabled = true; btn.textContent = 'Sending…';
      fetch(f.dataset.endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: v })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.success) throw 0; }); })
        .then(function () {
          track('generate_lead');
          location.href = f.dataset.thanks;
        })
        .catch(viaWhatsApp);
    });
  });
})();
