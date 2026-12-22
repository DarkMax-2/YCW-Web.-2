/* ==========================================================
   YCW IKEJA DEANERY  |  script.js

   CONTENTS
   01  Shared helpers
   02  Loading screen + page transition
   03  Mobile menu
   04  Smart navigation
   05  Hero parallax
   06  Vision parallax
   07  Scroll reveal
   08  Count-up numbers
   09  Card hover
   10  Hero picture slider
   11  Programmes filter
   12  About: leader photo cycle
   13  Pop-up viewer
   14  Members 3D deck
   15  Centres showcase
   16  Start-up
   ========================================================== */

(() => {
  'use strict';

  /* ==========================================================
     01  SHARED HELPERS
     ========================================================== */

  const root = document.documentElement;
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const EASE_OUT = 'cubic-bezier(.16, 1, .3, 1)';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const pad = (n) => String(n).padStart(2, '0');

  const replayClass = (el, className, alsoRemove = []) => {
    el.classList.remove(className, ...alsoRemove);
    void el.offsetWidth;
    el.classList.add(className);
  };

  const onScrollFrame = (update) => {
    let waiting = false;
    window.addEventListener('scroll', () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(() => { update(); waiting = false; });
    }, { passive: true });
  };

  const onceInView = (elements, callback, threshold) => {
    if (!('IntersectionObserver' in window)) { elements.forEach(callback); return; }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        callback(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold });
    elements.forEach((el) => observer.observe(el));
  };

  const whenLoaded = (callback) => {
    if (root.classList.contains('is-loaded')) { callback(); return; }
    const watcher = new MutationObserver(() => {
      if (!root.classList.contains('is-loaded')) return;
      watcher.disconnect();
      callback();
    });
    watcher.observe(root, { attributes: true, attributeFilter: ['class'] });
  };

  const injectStyles = (css) => {
    const tag = document.createElement('style');
    tag.textContent = css;
    document.head.appendChild(tag);
  };

  const addSwipe = (el, onSwipe, { distance = 50, ratio = 1, ignore = null, touch = false } = {}) => {
    let startX = 0, startY = 0, tracking = false, swiped = false;

    const finish = (x, y) => {
      const dx = x - startX, dy = y - startY;
      if (Math.abs(dx) > distance && Math.abs(dx) > Math.abs(dy) * ratio) {
        swiped = true;
        onSwipe(dx < 0 ? 1 : -1);
      }
    };

    if (touch) {
      el.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX; startY = e.touches[0].clientY; tracking = true;
      }, { passive: true });
      el.addEventListener('touchend', (e) => {
        if (!tracking) return;
        tracking = false;
        finish(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }, { passive: true });
      return;
    }

    el.addEventListener('pointerdown', (e) => {
      if (ignore && e.target.closest(ignore)) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      startX = e.clientX; startY = e.clientY; tracking = true; swiped = false;
    });
    window.addEventListener('pointerup', (e) => {
      if (!tracking) return;
      tracking = false;
      finish(e.clientX, e.clientY);
    });
    el.addEventListener('click', (e) => {
      if (!swiped) return;
      swiped = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    }, true);
  };

  const createAutoplay = ({ duration, bar, advance }) => {
    const holds = new Set();
    let timer = 0;

    const restart = () => {
      clearTimeout(timer);
      if (bar) { bar.classList.remove('run'); void bar.offsetWidth; }
      if (REDUCED_MOTION || holds.size) return;
      if (bar) bar.classList.add('run');
      timer = setTimeout(advance, duration);
    };

    const hold = (reason, on) => {
      if (on) holds.add(reason); else holds.delete(reason);
      restart();
    };

    return { restart, hold };
  };

  const pauseAutoplayWhenIdle = (autoplay, area, hoverAreas = [area]) => {
    hoverAreas.filter(Boolean).forEach((el) => {
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') autoplay.hold('hover', true); });
      el.addEventListener('pointerleave', () => autoplay.hold('hover', false));
    });
    document.addEventListener('visibilitychange', () => autoplay.hold('hidden', document.hidden));
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(
        ([entry]) => autoplay.hold('off', !entry.isIntersecting),
        { threshold: 0.25 }
      ).observe(area);
    }
  };

  const createCentresMap = (mapEl, cards, { anchorY = 41, flyZoom = 15, onSelect } = {}) => {
    if (!mapEl) return null;
    if (typeof L === 'undefined') {
      mapEl.innerHTML = '<p class="cp-map-msg">The map could not load. Please check your internet connection.</p>';
      return null;
    }

    const map = L.map(mapEl, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const icon = L.divIcon({
      className: '',
      html: '<span class="cp-pin"><i class="fa-solid fa-church"></i></span>',
      iconSize: [34, 34],
      iconAnchor: [17, anchorY],
      popupAnchor: [0, -(anchorY - 2)]
    });

    const markers = cards.map((card, i) => {
      const popup = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = card.dataset.name;
      popup.append(title, document.createElement('br'), document.createTextNode(card.dataset.place));

      return L.marker([parseFloat(card.dataset.lat), parseFloat(card.dataset.lng)], { icon: L.divIcon({ className: '', html: '<span class="cp-pin"><i>' + (i + 1) + '</i></span>', iconSize: [34, 34], iconAnchor: [17, anchorY], popupAnchor: [0, -(anchorY - 2)] }), title: card.dataset.name })
        .addTo(map)
        .bindPopup(popup)
        .on('click', () => { if (onSelect) onSelect(i); });
    });

    map.fitBounds(L.featureGroup(markers).getBounds().pad(0.3));
    window.addEventListener('resize', () => map.invalidateSize());
    window.addEventListener('load', () => map.invalidateSize());

    /* ---- Open in Maps -> Get directions (both open Google Maps, found by church name) ---- */
    const places = cards.map((card) => {
      const name = card.dataset.name || '';
      const place = card.dataset.place || '';
      const query = card.dataset.query || (name + (/church/i.test(name) ? '' : ' Catholic Church') + ', ' + place + ', Nigeria');
      const q = encodeURIComponent(query);
      return {
        name,
        place,
        open: 'https://www.google.com/maps/search/?api=1&query=' + q,
        directions: 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + q
      };
    });
    const mk = (tag, className, text) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text) node.textContent = text;
      return node;
    };
    const below = mk('div', 'cm-below');
    const info = mk('p', 'cm-actions__info');
    const infoPlace = mk('small');
    const infoName = mk('strong');
    info.append(infoPlace, infoName);
    const actions = mk('div', 'cm-actions');
    const openBtn = mk('a', 'cm-btn cm-btn--light', 'Open in Maps');
    const arrow = mk('span', 'cm-actions__arrow', '\u2192');
    arrow.setAttribute('aria-hidden', 'true');
    const dirBtn = mk('a', 'cm-btn cm-btn--dark', 'Get directions');
    [openBtn, dirBtn].forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
    actions.append(openBtn, arrow, dirBtn);
    below.append(info, actions);
    mapEl.insertAdjacentElement('afterend', below);
    const showLinks = (index) => {
      const p = places[index];
      if (!p) return;
      infoPlace.textContent = p.place;
      infoName.textContent = p.name;
      openBtn.href = p.open;
      dirBtn.href = p.directions;
    };
    showLinks(0);

    return {
      setActive(index) {
        markers.forEach((marker, k) => {
          const pin = marker.getElement() && $('.cp-pin', marker.getElement());
          if (pin) pin.classList.toggle('is-active', k === index);
        });
        showLinks(index);
      },
      show(index) {
        const section = document.getElementById('map');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => {
          map.flyTo(markers[index].getLatLng(), flyZoom, { duration: 1.2 });
          markers[index].openPopup();
        }, 450);
      }
    };
  };


  /* ==========================================================
     02  LOADING SCREEN + PAGE TRANSITION  (unchanged)
     ========================================================== */

  function initLoader() {
    const loader = document.getElementById('preloader');
    const MIN_TIME = REDUCED_MOTION ? 0 : (root.classList.contains('is-return') ? 380 : 2600);
    const MAX_TIME = 9000;

    setTimeout(() => root.classList.add('is-loaded', 'force-show'), 14000);

    if (!loader) { root.classList.add('is-loaded'); return; }

    const returning = root.classList.contains('is-return');
    const ring = $('.pl-ring .fg', loader);
    const startTime = performance.now();
    let pageLoaded = document.readyState === 'complete';
    let finished = false;
    let shown = 0;

    window.addEventListener('load', () => { pageLoaded = true; });

    const paint = (progress) => {
      if (ring) ring.style.strokeDashoffset = String(100 - progress * 100);
    };

    const finish = () => {
      if (finished) return;
      finished = true;
      try { sessionStorage.setItem('ycwSeen', '1'); } catch (err) { }
      loader.style.animation = 'none';
      paint(1);

      if (returning || REDUCED_MOTION) {
        requestAnimationFrame(() => loader.classList.add('is-done'));
        setTimeout(() => root.classList.add('is-loaded'), REDUCED_MOTION ? 0 : 380);
      } else {
        loader.classList.add('is-name', 'is-frame');
        setTimeout(() => loader.classList.add('is-expand'), 600);
        setTimeout(() => root.classList.add('is-loaded'), 1150);
        setTimeout(() => loader.classList.add('is-done'), 1950);
      }
      setTimeout(() => $$('[data-anim]').forEach((el) => el.removeAttribute('data-anim')), 5200);
    };

    const tick = (now) => {
      if (finished) return;
      const elapsed = now - startTime;
      const timeProgress = MIN_TIME ? Math.min(elapsed / MIN_TIME, 1) : 1;
      const target = pageLoaded ? timeProgress : Math.min(timeProgress, 0.9);
      shown += (target - shown) * 0.14;
      paint(shown);
      if (shown > 0.55) loader.classList.add('is-name');
      if ((pageLoaded && timeProgress >= 1 && shown > 0.985) || elapsed > MAX_TIME) finish();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest && e.target.closest('a[href]');
      if (!link) return;
      if ((link.target && link.target !== '_self') || link.hasAttribute('download')) return;

      const href = link.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|sms:|javascript:)/i.test(href)) return;

      let url;
      try { url = new URL(link.href, location.href); } catch (err) { return; }
      if (url.protocol !== location.protocol || url.host !== location.host) return;

      if (url.pathname === location.pathname && url.search === location.search) {
        if (url.hash) return;
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      e.preventDefault();
      if (REDUCED_MOTION) { location.href = link.href; return; }
      loader.style.animation = 'none';
      loader.classList.remove('is-done');
      loader.classList.add('is-leaving');
      setTimeout(() => { location.href = link.href; }, 600);
    });

    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      loader.classList.remove('is-leaving');
      loader.classList.add('is-done');
      root.classList.add('is-loaded');
    });
  }


  /* ==========================================================
     03  MOBILE MENU
     ========================================================== */

  function initMobileMenu() {
    const menuBtn = document.getElementById('menuBtn');
    const nav = document.getElementById('nav');
    if (!menuBtn || !nav) return;

    const setMenu = (open) => {
      const rect = menuBtn.getBoundingClientRect();
      nav.style.setProperty('--mx', (rect.left + rect.width / 2) + 'px');
      nav.style.setProperty('--my', (rect.top + rect.height / 2) + 'px');
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', () => setMenu(false));
  }


  /* ==========================================================
     04  SMART NAVIGATION  (hides on scroll down, returns on scroll up)
     ========================================================== */

  function initSmartNav() {
    const bar = $('.topbar');
    const nav = document.getElementById('nav');
    if (!bar) return;

    const SOLID_AFTER = 40;
    const HIDE_AFTER = 120;
    const SENSITIVITY = 6;
    let lastY = Math.max(window.scrollY, 0);
    let hidden = false;

    injectStyles(`
      .hero .topbar {
        position: fixed;
        top: 0;
        transition: top .55s ${EASE_OUT};
      }
      .hero .topbar::before {
        content: "";
        position: absolute;
        inset: 0;
        z-index: -2;
        border-bottom: 1px solid rgba(201, 169, 97, .35);
        background: rgba(11, 16, 32, .72);
        -webkit-backdrop-filter: blur(14px) saturate(1.3);
        backdrop-filter: blur(14px) saturate(1.3);
        opacity: 0;
        pointer-events: none;
        transition: opacity .4s ease;
      }
      .hero .topbar.is-solid::before { opacity: 1; }
      .hero .topbar.is-tucked { top: var(--tuck, -120px); }
    `);

    const show = () => {
      if (!hidden) return;
      hidden = false;
      bar.classList.remove('is-tucked');
    };

    const hide = () => {
      if (hidden) return;
      bar.style.setProperty('--tuck', -(bar.offsetHeight + 24) + 'px');
      hidden = true;
      bar.classList.add('is-tucked');
    };

    const update = () => {
      const y = Math.max(window.scrollY, 0);
      bar.classList.toggle('is-solid', y > SOLID_AFTER);

      if ((nav && nav.classList.contains('is-open')) || y < HIDE_AFTER) {
        show();
        lastY = y;
        return;
      }

      const delta = y - lastY;
      if (Math.abs(delta) < SENSITIVITY) return;
      if (delta > 0) hide(); else show();
      lastY = y;
    };

    onScrollFrame(update);
    bar.addEventListener('focusin', show);
    if (nav) new MutationObserver(update).observe(nav, { attributes: true, attributeFilter: ['class'] });
    update();
  }


  /* ==========================================================
     05  HERO PARALLAX
     ========================================================== */

  function initHeroParallax() {
    const content = $('.hero__content') || $('.hh');
    if (!content || REDUCED_MOTION) return;

    onScrollFrame(() => {
      const y = Math.min(window.scrollY, window.innerHeight);
      content.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0)`;
    });
  }


  /* ==========================================================
     06  VISION PARALLAX
     ========================================================== */

  function initVisionParallax() {
    const strip = $('.vision-strip');
    const background = $('.vision-bg');
    if (!strip || !background || REDUCED_MOTION || innerWidth < 901) return;

    const update = () => {
      const rect = strip.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom <= 0 || rect.top >= vh) return;
      const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
      background.style.transform = `translateY(${progress * -30}px) scale(1.2)`;
    };

    onScrollFrame(update);
    update();
  }


  /* ==========================================================
     07  SCROLL REVEAL
     ========================================================== */

  function initScrollReveal() {
    const GROUPS = [
      ['.features .feature', 'card'],
      ['.intro-image', 'zoom'], ['.intro-text > *', 'rise'],
      ['.vision-strip', 'zoom'], ['.vision-text > *', 'rise'],
      ['.centres-head > *', 'rise'], ['.centre-card', 'card'],
      ['.growth-text > *', 'rise'], ['.growth-point', 'card'],
      ['.programmes-head > *', 'rise'], ['.programmes .p-card', 'card'],
      ['.impact .container > .eyebrow', 'rise'], ['.impact .container > h2', 'rise'], ['.impact-card', 'card'],
      ['.join-strip', 'zoom'],

      ['.pp .section-head > *', 'rise'], ['.pp .filters', 'rise'],
      ['.medical-card', 'lift'], ['.med-item', 'card'], ['.pp-grid .p-card', 'card'],

      ['.about__media', 'zoom'], ['.about__text > *', 'rise'],
      ['.objectives__band .container > *', 'rise'], ['.objective', 'card'],
      ['.approach__text > *', 'rise'], ['.approach__list li', 'card'],
      ['.team .container > .eyebrow', 'rise'], ['.team .container > h2', 'rise'], ['.team__grid', 'lift'],

      ['.cx-screen', 'zoom'], ['.cx-cards', 'lift'], ['.cx-info', 'lift'],
      ['.cm__head > *', 'rise'], ['.cm-map', 'zoom'],

      ['.jx-why__text > *', 'rise'], ['.jx-card', 'card'],
      ['.jx-head > *', 'rise'], ['.jx-step', 'card'],
      ['.jx-panel', 'zoom'], ['.jx-row', 'slide'],

      ['.footer-grid > *', 'rise']
    ];

    const VARIANTS = {
      rise: {
        duration: 950,
        frames: [
          { opacity: 0, clipPath: 'inset(100% -60px -60px -60px)', transform: 'translateY(34px)' },
          { opacity: 1, offset: 0.3 },
          { opacity: 1, clipPath: 'inset(-60px -60px -60px -60px)', transform: 'translateY(0)' }
        ]
      },
      card: {
        duration: 1100,
        frames: [
          { opacity: 0, transform: 'perspective(900px) translateY(72px) rotateX(-16deg) scale(.92)' },
          { opacity: 1, offset: 0.35 },
          { opacity: 1, transform: 'perspective(900px) translateY(0) rotateX(0deg) scale(1)' }
        ]
      },
      zoom: {
        duration: 1200,
        frames: [
          { opacity: 0, clipPath: 'inset(14% 14% 14% 14% round 14px)', transform: 'scale(.9)' },
          { opacity: 1, offset: 0.3 },
          { opacity: 1, clipPath: 'inset(-40px -40px -40px -40px round 0px)', transform: 'scale(1)' }
        ]
      },
      lift: {
        duration: 1000,
        frames: [
          { opacity: 0, transform: 'translateY(56px)' },
          { opacity: 1, offset: 0.35 },
          { opacity: 1, transform: 'translateY(0)' }
        ]
      },
      slide: {
        duration: 900,
        frames: [
          { opacity: 0, transform: 'translateX(56px)' },
          { opacity: 1, offset: 0.35 },
          { opacity: 1, transform: 'translateX(0)' }
        ]
      }
    };

    $$('.jx-reveal').forEach((el) => el.classList.remove('jx-reveal'));
    $$('[data-reveal]').forEach((el) => el.removeAttribute('data-reveal'));

    const canAnimate = typeof Element.prototype.animate === 'function' && 'IntersectionObserver' in window;
    return; /* section entrance effects off */

    const variantOf = new Map();
    GROUPS.forEach(([selector, variant]) => {
      $$(selector).forEach((el) => {
        if (variantOf.has(el)) return;
        variantOf.set(el, variant);
        el.style.opacity = '0';
      });
    });

    const waiting = [];
    let armed = false;

    const play = (el, delay) => {
      const { frames, duration } = VARIANTS[variantOf.get(el)];
      el.animate(frames, { duration, delay, easing: EASE_OUT, fill: 'backwards' });
      el.style.removeProperty('opacity');
    };

    const flush = () => {
      waiting
        .splice(0)
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .sort((a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left)
        .forEach(({ el }, j) => play(el, Math.min(j * 90, 450)));
    };

    const arm = () => {
      if (armed) return;
      armed = true;
      whenLoaded(() => { armed = false; flush(); });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        waiting.push(entry.target);
        observer.unobserve(entry.target);
      });
      if (waiting.length) arm();
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });

    variantOf.forEach((variant, el) => observer.observe(el));
  }


  /* ==========================================================
     08  COUNT-UP NUMBERS
     ========================================================== */

  function initCountUp() {
    const headings = $$('.impact-card h3').filter((h) => /^\d+/.test(h.textContent.trim()));
    if (!headings.length || REDUCED_MOTION) return;

    headings.forEach((heading) => {
      const label = heading.textContent.trim();
      const [, count, rest] = /^(\d+)(.*)$/.exec(label);
      heading.setAttribute('aria-label', label);
      heading.dataset.count = count;
      heading.dataset.rest = rest;
      heading.textContent = '0' + rest;
    });

    onceInView(headings, (heading) => whenLoaded(() => {
      const target = parseInt(heading.dataset.count, 10);
      const startTime = performance.now();

      const step = (now) => {
        const t = Math.min((now - startTime) / 1300, 1);
        heading.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))) + heading.dataset.rest;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), 0.6);
  }


  /* ==========================================================
     09  CARD HOVER  (light follows the pointer, card tilts and lifts, icons float forward)
     ========================================================== */

  function initCardHover() {
    const SETS = [
      { selector: '.centre-card, .programmes .p-card', classes: ['fx-card'], tilt: 7 },
      { selector: '.x-none', classes: ['fx-card', 'fx-soft'], tilt: 5 },
      { selector: '.x-none2', classes: ['fx-card', 'fx-soft'], tilt: 0 }
    ];
    const DEPTH = 'img, .objective__icon, .growth-num, .jx-ico, .jx-num';
    const SETTLE = 'transform .8s cubic-bezier(.22, 1, .36, 1), box-shadow .4s ease';
    const FOLLOW = 'transform .18s ease-out, box-shadow .4s ease';
    const LAYER_MOTION = 'transform .55s cubic-bezier(.22, 1, .36, 1), translate .5s cubic-bezier(.22, 1, .36, 1)';

    SETS.forEach(({ selector, classes, tilt }) => {
      $$(selector).forEach((card) => {
        card.classList.add(...classes);
        if (!FINE_POINTER) return;

        const flat = getComputedStyle(card).overflow !== 'visible';
        const layers = (tilt && !flat) ? Array.from(card.children).filter((child) => child.matches(DEPTH)) : [];
        if (layers.length) {
          card.style.transformStyle = 'preserve-3d';
          layers.forEach((layer) => { layer.style.transition = LAYER_MOTION; });
        }

        let pointer = null;
        let frame = 0;

        card.addEventListener('pointermove', (e) => {
          pointer = e;
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            if (!pointer) return;
            const rect = card.getBoundingClientRect();
            const x = pointer.clientX - rect.left;
            const y = pointer.clientY - rect.top;
            card.style.setProperty('--mx', x + 'px');
            card.style.setProperty('--my', y + 'px');
            if (!tilt || REDUCED_MOTION) return;

            const rotateX = ((0.5 - y / rect.height) * tilt * 2).toFixed(2);
            const rotateY = ((x / rect.width - 0.5) * tilt * 2).toFixed(2);
            card.style.transition = FOLLOW;
            card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-10px) scale(1.02)`;
            layers.forEach((layer) => { layer.style.translate = '0 0 46px'; });
          });
        });

        card.addEventListener('pointerleave', () => {
          pointer = null;
          if (frame) { cancelAnimationFrame(frame); frame = 0; }
          if (!tilt) return;
          card.style.transition = SETTLE;
          card.style.transform = '';
          layers.forEach((layer) => { layer.style.translate = ''; });
        });
      });
    });
  }


  /* ==========================================================
     10  HERO PICTURE SLIDER
     ========================================================== */

  function initHeroSlider() {
    const slides = $$('.hero__slide');
    if (!slides.length || REDUCED_MOTION) return;

    const GAP = 7000;
    let current = 0;

    const drift = (slide) => {
      const picture = $('img', slide);
      if (!picture || typeof picture.animate !== 'function') return;
      picture.animate(
        [{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }],
        { duration: GAP + 2400, easing: 'cubic-bezier(.3, .1, .3, 1)', fill: 'both' }
      );
    };

    whenLoaded(() => drift(slides[0]));
    if (slides.length < 2) return;

    const next = () => {
      const leaving = slides[current];
      const index = (current + 1) % slides.length;
      const entering = slides[index];

      entering.classList.add('no-anim');
      entering.classList.remove('is-prev', 'is-active');
      void entering.offsetWidth;
      entering.classList.remove('no-anim');

      leaving.classList.remove('is-active');
      leaving.classList.add('is-prev');
      entering.classList.add('is-active');
      drift(entering);
      current = index;
    };

    setInterval(() => { if (!document.hidden) next(); }, GAP);
  }


  /* ==========================================================
     11  PROGRAMMES FILTER
     ========================================================== */

  function initProgrammesFilter() {
    const pills = $$('.pp .pill');
    const items = $$('.pp [data-category]');
    if (!pills.length) return;

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const filter = pill.dataset.filter;

        pills.forEach((p) => {
          p.classList.toggle('active', p === pill);
          p.setAttribute('aria-pressed', String(p === pill));
        });

        items.forEach((item) => {
          const show = filter === 'all' || item.dataset.category === filter || item.dataset.category === 'all';
          const wasHidden = item.classList.contains('is-hidden');
          item.classList.toggle('is-hidden', !show);

          if (show && wasHidden) {
            replayClass(item, 'is-pop');
            item.addEventListener('animationend', () => item.classList.remove('is-pop'), { once: true });
          }
        });
      });
    });
  }


  /* ==========================================================
     12  ABOUT: LEADER PHOTO CYCLE
     ========================================================== */

  function initAboutPhotoCycle() {
    const button = document.getElementById('aboutPhotoBtn');
    const photo = document.getElementById('aboutPhoto');
    const nameEl = document.getElementById('aboutName');
    const roleEl = document.getElementById('aboutRole');
    const dotsEl = document.getElementById('aboutDots');
    if (!button || !photo) return;

    const people = $$('#teamGrid .member').map((member) => {
      const picture = $('img', member);
      const roleLine = $('p', member);
      const job = $('.member__job', member);
      let role = roleLine ? roleLine.textContent.trim() : '';
      if (/^\[.*\]$/.test(role) && job) role = job.textContent.trim();
      return {
        src: picture.getAttribute('src'),
        alt: picture.getAttribute('alt') || '',
        name: $('h3', member).textContent.trim(),
        role
      };
    });
    if (people.length < 2) return;

    let index = 0;
    let busy = false;

    const dots = people.map((person, i) => {
      const dot = document.createElement('span');
      if (i === 0) dot.classList.add('is-active');
      if (dotsEl) dotsEl.appendChild(dot);
      return dot;
    });

    const apply = (n) => {
      const person = people[n];
      photo.src = person.src;
      photo.alt = person.alt;
      if (nameEl) nameEl.textContent = person.name;
      if (roleEl) roleEl.textContent = person.role;
      dots.forEach((dot, i) => dot.classList.toggle('is-active', i === n));
    };

    const show = (n) => {
      if (busy) return;
      busy = true;
      index = (n + people.length) % people.length;

      const preload = new Image();
      let swapped = false;

      const swap = () => {
        if (swapped) return;
        swapped = true;
        apply(index);
        photo.style.transition = 'none';
        photo.style.clipPath = 'inset(0 100% 0 0)';
        void photo.offsetWidth;
        photo.style.transition = 'clip-path .5s cubic-bezier(.22,1,.36,1)';
        photo.style.clipPath = 'inset(0)';
        setTimeout(() => { photo.style.transition = ''; photo.style.clipPath = ''; busy = false; }, 520);
      };

      photo.style.transition = 'clip-path .28s ease-in';
      photo.style.clipPath = 'inset(0 0 0 100%)';
      const started = performance.now();
      preload.onload = preload.onerror = () => setTimeout(swap, Math.max(0, 300 - (performance.now() - started)));
      preload.src = people[index].src;
      setTimeout(swap, 900);
    };

    button.addEventListener('click', () => show(index + 1));
  }


  /* ==========================================================
     13  POP-UP VIEWER
     ========================================================== */

  function initPopupViewer() {
    const cards = $$('.x-no-popup');
    if (!cards.length) return;

    const viewer = document.createElement('div');
    viewer.className = 'viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-hidden', 'true');
    viewer.innerHTML =
      '<div class="viewer__card">' +
        '<button class="viewer__close" type="button" aria-label="Close">&times;</button>' +
        '<div class="viewer__body"></div>' +
      '</div>';
    document.body.appendChild(viewer);

    const body = $('.viewer__body', viewer);
    const closeBtn = $('.viewer__close', viewer);
    let lastCard = null;

    const open = (card) => {
      lastCard = card;
      body.innerHTML = '';
      Array.from(card.children).forEach((child) => {
        const copy = child.cloneNode(true);
        if (copy.tagName === 'IMG') copy.removeAttribute('loading');
        body.appendChild(copy);
      });
      viewer.classList.toggle('viewer--member', card.classList.contains('member'));
      viewer.classList.toggle('viewer--objective', card.classList.contains('objective'));
      viewer.setAttribute('aria-hidden', 'false');
      viewer.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    };

    const close = () => {
      viewer.classList.remove('is-open');
      viewer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lastCard) lastCard.focus();
    };

    cards.forEach((card) => {
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.addEventListener('click', () => open(card));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card); }
      });
    });

    closeBtn.addEventListener('click', close);
    viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && viewer.classList.contains('is-open')) close();
    });
  }


  /* ==========================================================
     14  MEMBERS 3D DECK
     ========================================================== */

  function initMembersDeck() {
    const grid = document.getElementById('teamGrid');
    if (!grid) return;
    const members = $$('.member', grid);
    if (members.length < 2) return;

    const last = members.length - 1;
    let active = 0;
    let wheelLockedAt = 0;

    grid.classList.add('deck');
    grid.setAttribute('role', 'region');
    grid.setAttribute('aria-roledescription', 'carousel');
    grid.setAttribute('aria-label', 'Our leadership');

    const track = document.createElement('div');
    track.className = 'deck__track';
    const cards = members.map((member) => {
      const card = document.createElement('div');
      card.className = 'deck__card';
      const picture = $('img', member);
      if (picture) picture.draggable = false;
      card.appendChild(member);
      track.appendChild(card);
      return card;
    });

    const ui = document.createElement('div');
    ui.className = 'deck__ui';
    ui.innerHTML =
      '<p class="deck__count" aria-live="polite"><b></b> / <span></span></p>' +
      '<div class="deck__bar"><div class="deck__dashes"></div></div>' +
      '<p class="deck__hint">Drag &middot; Swipe &middot; Arrows</p>';

    const nav = document.createElement('div');
    nav.className = 'deck-nav';
    nav.innerHTML =
      '<div class="deck-nav__row">' +
        '<button type="button" class="deck-nav__btn" aria-label="Previous member"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<h3 class="deck-nav__name"></h3>' +
        '<button type="button" class="deck-nav__btn deck-nav__btn--next" aria-label="Next member"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>' +
      '</div>' +
      '<p class="deck-nav__role"></p>' +
      '<p class="deck-nav__job"></p>';

    grid.append(track, nav, ui);

    const countNow = $('.deck__count b', ui);
    $('.deck__count span', ui).textContent = pad(cards.length);

    const dashes = cards.map((card, i) => {
      const dash = document.createElement('button');
      dash.type = 'button';
      dash.className = 'deck__dash';
      const picture = $('img', card);
      dash.setAttribute('aria-label', 'Show ' + (picture ? picture.alt : 'leader ' + (i + 1)));
      dash.addEventListener('click', () => goTo(i));
      $('.deck__dashes', ui).appendChild(dash);
      return dash;
    });

    const [prevBtn, nextBtn] = $$('.deck-nav__btn', nav);
    const nameEl = $('.deck-nav__name', nav);
    const roleEl = $('.deck-nav__role', nav);
    const jobEl = $('.deck-nav__job', nav);

    const showCaption = () => {
      const member = members[active];
      const role = $('p', member);
      const job = $('.member__job', member);
      nameEl.textContent = $('h3', member).textContent;
      roleEl.textContent = role ? role.textContent : '';
      jobEl.textContent = job ? job.textContent : '';
      jobEl.style.display = job ? '' : 'none';
      replayClass(nav, 'is-in');
    };

    const render = () => {
      cards.forEach((card, i) => {
        const offset = i - active;
        const distance = Math.abs(offset);
        card.style.setProperty('--o', Math.max(-3, Math.min(3, offset)));
        card.style.setProperty('--a', Math.min(distance, 3));
        card.style.zIndex = String(50 - distance);
        card.classList.toggle('is-active', offset === 0);
        card.classList.toggle('is-hidden', distance > 3);
        dashes[i].classList.toggle('is-active', offset === 0);
      });
      countNow.textContent = pad(active + 1);
      prevBtn.disabled = active === 0;
      nextBtn.disabled = active === last;
    };

    function goTo(n) {
      n = Math.max(0, Math.min(last, n));
      if (n === active) return;
      const direction = n > active ? 'next' : 'prev';
      active = n;
      render();
      showCaption();
      replayClass(cards[active].firstElementChild, 'flip-' + direction, ['flip-next', 'flip-prev']);
    }

    prevBtn.addEventListener('click', () => goTo(active - 1));
    nextBtn.addEventListener('click', () => goTo(active + 1));

    addSwipe(grid, (direction) => goTo(active + direction), { ignore: '.deck__ui' });

    const bringToFront = (e) => {
      const card = e.target.closest && e.target.closest('.deck__card');
      if (!card || card.classList.contains('is-active')) return false;
      e.stopPropagation();
      e.preventDefault();
      goTo(cards.indexOf(card));
      return true;
    };
    grid.addEventListener('click', bringToFront, true);

    grid.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active - 1); }
      else if (e.key === 'Enter' || e.key === ' ') bringToFront(e);
    }, true);

    grid.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) <= 20) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockedAt < 600) return;
      wheelLockedAt = now;
      goTo(active + (e.deltaX > 0 ? 1 : -1));
    }, { passive: false });

    render();
    showCaption();
    const start = members.findIndex((m) => m.hasAttribute('data-start'));
    if (start > 0) goTo(start);
  }


  /* ==========================================================
     15  CENTRES SHOWCASE
     ========================================================== */

  function initCentresScreen() {
    const screen = document.getElementById('cxScreen');
    if (!screen) return;

    const slides = $$('.cx-slide', screen);
    const cards = $$('.cx-card');
    const panels = $$('.cx-panel');
    const counter = document.getElementById('cxNum');
    const progress = $('.cx-prog i', screen);
    const total = slides.length;
    const half = Math.floor(total / 2);
    const DURATION = 6500;
    const previousOffset = [];
    let current = 0;
    let mapApi = null;

    if (progress) progress.style.setProperty('--dur', DURATION + 'ms');
    const autoplay = createAutoplay({ duration: DURATION, bar: progress, advance: () => go(current + 1) });

    const setRatio = () => {
      const picture = $('.cx-slide__img', slides[current]);
      if (picture && picture.naturalWidth) {
        screen.style.setProperty('--ar', (picture.naturalWidth / picture.naturalHeight).toFixed(4));
      }
    };
    slides.forEach((slide) => {
      const picture = $('.cx-slide__img', slide);
      if (picture) picture.addEventListener('load', () => { if (slide.classList.contains('is-active')) setRatio(); });
    });

    function go(index) {
      current = (index + total) % total;
      slides.forEach((slide, k) => slide.classList.toggle('is-active', k === current));
      setRatio();

      cards.forEach((card, k) => {
        const offset = ((k - current + half + total) % total) - half;
        const jumped = previousOffset[k] !== undefined && Math.abs(offset - previousOffset[k]) > 2;
        if (jumped) card.style.transition = 'none';
        card.classList.toggle('is-active', offset === 0);
        card.classList.toggle('is-far', Math.abs(offset) > 2);
        card.style.setProperty('--o', offset);
        card.style.setProperty('--s', offset === 0 ? 0 : (offset < 0 ? 1 : -1));
        card.style.setProperty('--d', Math.min(Math.abs(offset), 3));
        card.setAttribute('aria-current', String(k === current));
        if (jumped) { void card.offsetWidth; card.style.transition = ''; }
        previousOffset[k] = offset;
      });

      panels.forEach((panel, k) => {
        panel.classList.toggle('is-active', k === current);
        panel.setAttribute('aria-hidden', String(k !== current));
      });
      if (counter) counter.textContent = pad(current + 1);
      if (mapApi) mapApi.setActive(current);
      autoplay.restart();
    }

    cards.forEach((card, k) => card.addEventListener('click', () => go(k)));
    const prev = $('.cx-prev', screen);
    const next = $('.cx-next', screen);
    if (prev) prev.addEventListener('click', () => go(current - 1));
    if (next) next.addEventListener('click', () => go(current + 1));

    addSwipe(screen, (direction) => go(current + direction), { distance: 45, touch: true });

    const list = document.getElementById('centres-list');
    if (list) {
      list.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') go(current + 1);
        if (e.key === 'ArrowLeft') go(current - 1);
      });
    }

    pauseAutoplayWhenIdle(autoplay, screen, [screen, document.getElementById('cxCards')]);

    mapApi = createCentresMap(document.getElementById('csMap'), cards, { anchorY: 41, flyZoom: 16, onSelect: go });
    $$('.cx-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.getAttribute('data-map'), 10);
        if (mapApi && cards[index]) mapApi.show(index);
      });
    });

    go(0);
  }


  /* ==========================================================
     16  START-UP
     ========================================================== */

  const FEATURES = [
    initLoader,
    initMobileMenu,
    initSmartNav,
    initVisionParallax,
    initScrollReveal,
    initCountUp,
    initHeroSlider,
    initProgrammesFilter,
    initAboutPhotoCycle,
    initPopupViewer,
    initMembersDeck,
    initCentresScreen
  ];

  const start = () => {
    FEATURES.forEach((init) => {
      try { init(); }
      catch (error) { console.error(`[YCW] ${init.name} failed:`, error); }
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();


/* Calendar 2027 */
(() => {
  'use strict';

  const stage = document.getElementById('calStage');
  const deck = document.getElementById('calDeck');
  const screen = document.getElementById('calScreen');
  const ev = document.getElementById('calEv');
  if (!stage || !deck || !screen || !ev) return;

  const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const TONE = { 1: '#CFDBE6', 2: '#E9CDD0', 4: '#CFDDC6', 5: '#EFD3BC', 6: '#D8D0E6', 7: '#C6DDE8', 8: '#D9C08A', 9: '#E3D193', 10: '#E2BFA6', 11: '#CBD0A8', 12: '#B9CCD6' };
  const DATA = {
    1: [[23, 'Beginning the Year with the Lord', 0, 'Iju', '9:00 AM']],
    2: [[21, 'Deanery Meeting', 0, 'St. Benjamin Olowoira'], [28, 'ADC General Meeting', 0, 'Festac Deanery']],
    4: [[19, 'Space for Open Conversation', 0, 'St. Timothy Ojodu'], [25, 'ADC General Meeting', 0, 'Ikeja Deanery']],
    5: [[1, 'May Day Celebrations', 1, 'Ipaje Deanery'], [29, 'Intermediate Training', 0, 'Isolo Deanery']],
    6: [[3, 'Feast of Charles Lwanga', 1], [21, 'Deanery Meeting', 0, 'Our Lady Ogba'], [25, 'YCW Annual Retreat ADC (ADC and Deanery Executives)', 0, 'Apapa Deanery']],
    7: [[18, 'Quiz Competition', 0, 'St. Peter Claver Ajao Estate'], [25, 'ADC General Meeting', 0, 'Lekki Deanery']],
    8: [[15, 'Deanery Meeting', 0, 'St. Jude Mafoluku'], [21, 'Intermediate Training', 0, 'Yaba Deanery']],
    9: [[22, 'Novena to St. Theresa of the Child Jesus', 1, '', '', 30]],
    10: [[1, 'Picnic Day Celebration', 1], [24, 'ADC General Meeting', 0, 'Ikorodu Deanery']],
    11: [[21, 'Deanery AGM', 0, 'Catholic Church of the Holy Spirit Omole']],
    12: [[5, 'ADC AGM', 1, 'Surulere Deanery']]
  };

  const lap = window.matchMedia('(min-width: 900px)');
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (ms) => (REDUCED ? 10 : ms);
  const $ = (selector) => document.querySelector(selector);
  const pad = (n) => String(n).padStart(2, '0');
  const ord = (d) => d + (d % 10 === 1 && d !== 11 ? 'st' : d % 10 === 2 && d !== 12 ? 'nd' : d % 10 === 3 && d !== 13 ? 'rd' : 'th');
  const keys = Object.keys(DATA);
  const total = keys.length;
  const half = Math.floor(total / 2);
  const tilt = (i) => (i % 2 ? 10 : -10);
  let active = 0;
  let busy = false;
  let cur = {};
  let startX = null;
  let startY = 0;
  let swiped = false;

  keys.forEach((m) => DATA[m].sort((x, y) => x[0] - y[0]));

  const cards = keys.map((m) => {
    const list = DATA[m];
    const mo = MN[m - 1];
    const s = list.length > 1 ? 's' : '';
    const rows = list.filter((e) => !e[2]).map((e) => `<li><span class="cal-pill">${e[0]} ${mo.slice(0, 3)}</span><b>${e[1]}</b><span class="cal-go cal-scrib">↗</span></li>`).join('');
    const notes = list.filter((e) => e[2]).map((e) => `<p class="cal-note">★ ${e[0]} ${mo.slice(0, 3)} · ${e[1]}</p>`).join('');
    deck.insertAdjacentHTML('beforeend',
      `<article class="cal-card" style="--c:${TONE[m]}" data-m="${m}" role="button" tabindex="0" aria-label="${mo}, ${list.length} event${s}">
        <div class="cal-top"><span>No. ${pad(m)}</span><span>${list.length} event${s}</span></div>
        <p class="cal-org">The Young Christian Workers Movement of Nigeria · Ikeja Deanery</p>
        <div class="cal-stamp">2027<br>${mo.slice(0, 3).toUpperCase()}</div>
        <ul class="cal-rows">${rows}</ul>${notes}
        <div class="cal-name"><h3>${mo}</h3><span>${pad(m)}/12</span></div>
      </article>`);
    return deck.lastElementChild;
  });

  const offsetOf = (i) => ((i - active + total + half) % total) - half;
  const fixLayers = () => cards.forEach((c, i) => { c.style.zIndex = 50 - Math.abs(offsetOf(i)); });

  function place(prev) {
  cards.forEach((c, i) => {
    const o = offsetOf(i);
    c.style.setProperty('--o', Math.max(-3, Math.min(3, o)));
    c.style.setProperty('--ad', Math.min(Math.abs(o), 3));
    c.classList.toggle('far', Math.abs(o) > 3);
    c.tabIndex = o === 0 ? 0 : -1;
  });
  fixLayers();
  const count = DATA[keys[active]].length;
  $('#calTitle').textContent = MN[keys[active] - 1] + ' events';
  $('#calCount').textContent = count + ' event' + (count > 1 ? 's' : '') + ' · ' + pad(active + 1) + ' of ' + pad(total);
  if (prev === undefined || prev === active) return;
  const leaving = cards[prev];
  const dir = offsetOf(prev) < 0 ? 1 : -1;
  const vertical = lap.matches;
  leaving.style.zIndex = 60;
  leaving.animate(
    vertical
      ? [{ translate: '0 0', scale: 1 }, { translate: `0 ${-dir * 75}%`, scale: 1.04, offset: .45 }, { translate: '0 0', scale: 1 }]
      : [{ translate: '0 0' }, { translate: `${-dir * 62}% 0`, offset: .45 }, { translate: '0 0' }],
    { duration: T(720), easing: 'ease-in-out' }
  );
  setTimeout(fixLayers, T(340));
}

  function go(n) {
    if (busy) return;
    const prev = active;
    active = (n + total) % total;
    place(prev);
  }

  deck.addEventListener('pointerdown', (e) => { startX = e.clientX; startY = e.clientY; swiped = false; });
  window.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const along = lap.matches ? e.clientY - startY : e.clientX - startX;
    const across = lap.matches ? e.clientX - startX : e.clientY - startY;
    startX = null;
    if (Math.abs(along) > 40 && Math.abs(along) > Math.abs(across)) { swiped = true; go(active + (along < 0 ? 1 : -1)); }
  });
  deck.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    const card = e.target.closest('.cal-card');
    if (!card) return;
    if (card === cards[active]) open(card); else go(cards.indexOf(card));
  });
  stage.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === cards[active]) { e.preventDefault(); open(cards[active]); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(active - 1); }
  });
  $('#calPrev').addEventListener('click', () => go(active - 1));
  $('#calNext').addEventListener('click', () => go(active + 1));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && screen.classList.contains('on')) close(); });
  lap.addEventListener('change', () => place());

  function renderEvent() {
    const list = DATA[cur.m];
    const e = list[cur.k];
    const weekday = new Date(2027, cur.m - 1, e[0]).toLocaleDateString('en-GB', { weekday: 'long' });
    const items = [
      ['event', 'Event', e[1], '✦'],
      ['place', 'Location', e[3] || 'To be confirmed', '⌖'],
      ['time', 'Time', e[4] || 'To be announced', '◷']
    ];
    ev.innerHTML =
      `<div class="cal-piece cal-date" style="--c:${TONE[cur.m]}">
        <span class="cal-num" aria-hidden="true">${e[0]}</span>
        <div class="cal-mo"><small>${weekday} · 2027</small><b>${MN[cur.m - 1]}</b><em>${ord(e[0])}${e[5] ? ' – ' + ord(e[5]) : ''}</em></div>
        ${e[2] ? '<span class="cal-sticker">Not to miss</span>' : ''}
      </div>
      <div class="cal-stairs">${items.map((x, i) =>
        `<div class="cal-piece cal-cardx" style="--k:${i}">
          <span class="cal-slot" data-g="${x[3]}"><img src="images/3d-${x[0]}.png" alt="" onerror="this.remove()"></span>
          <div><small>${x[1]}</small><b class="${i === 2 && !e[4] ? 'tba' : ''}">${x[2]}</b></div>
        </div>`).join('')}</div>
      ${list.length > 1 ? `<button class="cal-more" id="calMore" type="button"><span><small>Event ${cur.k + 1} of ${list.length}</small>See next event</span><i class="cal-scrib">→</i></button>` : ''}`;
  }

  function shoot(origin, base) {
    const ox = origin.left + origin.width / 2;
    const oy = origin.top + origin.height / 2;
    ev.querySelectorAll('.cal-piece').forEach((piece, i) => {
      const r = piece.getBoundingClientRect();
      piece.animate(
        [{ transform: `translate(${ox - r.left - r.width / 2}px, ${oy - r.top - r.height / 2}px) scale(.15) rotate(${tilt(i)}deg)` }, { transform: 'none' }],
        { duration: T(780), delay: T(base + i * 110), easing: 'cubic-bezier(.3,1.45,.5,1)', fill: 'backwards' }
      );
    });
  }

  const ghostTo = (g, frames, options) => {
    g.getAnimations().forEach((a) => a.cancel());
    return g.animate(frames, { fill: 'forwards', ...options });
  };

  function open(card) {
  if (busy) return;
  busy = true;
  const r = card.getBoundingClientRect();
  const scale = lap.matches ? 1.04 : 1.1;
  const dx = innerWidth / 2 - (r.left + r.width / 2);
  const dy = innerHeight / 2 - (r.top + r.height / 2);
  const up = `translate(${dx}px, ${dy}px) scale(${scale})`;
  const back = `translate(${dx}px, ${dy}px) scale(${scale * 1.12})`;
  const lift = lap.matches
    ? `translate(0, ${-r.height * .35}px) rotate(-4deg) scale(1.03)`
    : `translate(${r.width * .12}px, ${-r.height * .3}px) rotate(5deg) scale(1.04)`;
  const ghost = card.cloneNode(true);
  ghost.classList.add('cal-ghost');
  ghost.removeAttribute('tabindex');
  Object.assign(ghost.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 9100, opacity: 1 });
  document.body.appendChild(ghost);
  cur = { m: +card.dataset.m, k: 0, card, ghost, up, back, lift };
  card.style.visibility = 'hidden';
  renderEvent();
  ev.style.visibility = 'hidden';
  screen.scrollTop = 0;
  // 1. card is pulled out of the stack, lifted, then carried to the centre
  ghostTo(ghost, [
    { transform: 'none', boxShadow: '0 14px 24px -16px rgba(14,21,48,.3)' },
    { transform: lift, boxShadow: '0 40px 50px -20px rgba(14,21,48,.5)', offset: .4 },
    { transform: up, boxShadow: '0 30px 40px -20px rgba(14,21,48,.45)' }
  ], { duration: T(760), easing: 'cubic-bezier(.3,.8,.3,1)' });
  // 2. it swells, blurs behind, and the date + 3 cards burst out of it
  setTimeout(() => {
    screen.classList.add('on');
    screen.setAttribute('aria-hidden', 'false');
    ghost.style.zIndex = 8999;
    ghostTo(ghost, [
      { transform: up, filter: 'blur(0px)', opacity: 1 },
      { transform: back, filter: 'blur(12px)', opacity: .6 }
    ], { duration: T(650), easing: 'ease-out' });
    ev.style.visibility = '';
    shoot(new DOMRect(innerWidth / 2, innerHeight / 2, 0, 0), 120);
  }, T(780));
  setTimeout(() => { busy = false; $('#calClose').focus({ preventScroll: true }); }, T(1900));
}

  function close() {
  if (busy) return;
  busy = true;
  const { ghost, up, back, lift, card } = cur;
  const pieces = Array.from(ev.querySelectorAll('.cal-piece'));
  const ox = innerWidth / 2;
  const oy = innerHeight / 2;
  pieces.forEach((piece, i) => {
    const r = piece.getBoundingClientRect();
    piece.animate(
      [{ transform: 'none' }, { transform: `translate(${ox - r.left - r.width / 2}px, ${oy - r.top - r.height / 2}px) scale(.15) rotate(${i % 2 ? 10 : -10}deg)` }],
      { duration: T(440), delay: T((pieces.length - 1 - i) * 70), easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }
    );
  });
  setTimeout(() => {
    ghost.style.zIndex = 9100;
    ghostTo(ghost, [{ transform: back, filter: 'blur(12px)', opacity: .6 }, { transform: up, filter: 'blur(0px)', opacity: 1 }], { duration: T(380) });
  }, T(480));
  setTimeout(() => {
    screen.classList.remove('on');
    screen.setAttribute('aria-hidden', 'true');
    ghostTo(ghost, [{ transform: up }, { transform: lift, offset: .5 }, { transform: 'none' }], { duration: T(700), easing: 'cubic-bezier(.3,1.1,.5,1)' });
  }, T(900));
  setTimeout(() => {
    ghost.remove();
    card.style.visibility = '';
    ev.innerHTML = '';
    busy = false;
    card.focus({ preventScroll: true });
  }, T(1650));
}

  function nextEvent() {
    if (busy) return;
    busy = true;
    const origin = $('#calMore').getBoundingClientRect();
    ev.querySelectorAll('.cal-piece').forEach((piece, i) => piece.animate(
      [{ transform: 'none', opacity: 1 }, { transform: 'translate(60px, 50px) scale(.7) rotate(6deg)', opacity: 0 }],
      { duration: T(320), delay: T(i * 50), easing: 'ease-in', fill: 'forwards' }
    ));
    setTimeout(() => {
      cur.k = (cur.k + 1) % DATA[cur.m].length;
      renderEvent();
      shoot(origin, 0);
      setTimeout(() => { busy = false; }, T(900));
    }, T(520));
  }

  ev.addEventListener('click', (e) => { if (e.target.closest('#calMore')) nextEvent(); });
  $('#calClose').addEventListener('click', close);
  place();
})();
/* Modern layer: vision words, hero rail, next-event chip */
(() => {
  'use strict';
  const R = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = document.querySelector('.vision-statement');
  if (st && !R) {
    const words = [];
    (function walk(n) {
      Array.from(n.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) f.append(t);
            else { const s = document.createElement('span'); s.className = 'vw'; s.textContent = t; words.push(s); f.append(s); }
          });
          c.replaceWith(f);
        } else if (c.nodeType === 1) walk(c);
      });
    })(st);
    const upd = () => {
      const r = st.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (vh * .55 + r.height * .4)));
      words.forEach((w, i) => { w.style.opacity = (.28 + .72 * Math.min(1, Math.max(0, p * words.length * 1.15 - i) / 1.5)).toFixed(2); });
    };
    addEventListener('scroll', upd, { passive: true });
    upd();
  }
  const slides = Array.from(document.querySelectorAll('.hero__slide'));
  const frame = document.querySelector('.hero--home .hero__frame');
  if (slides.length && frame) {
    const rail = document.createElement('div');
    rail.className = 'hero-rail';
    rail.setAttribute('aria-hidden', 'true');
    rail.innerHTML = '<b>01</b><i></i><span>0' + slides.length + '</span>';
    frame.append(rail);
    const n = rail.querySelector('b');
    const sync = () => { n.textContent = '0' + (slides.findIndex((s) => s.classList.contains('is-active')) + 1); };
    slides.forEach((s) => new MutationObserver(sync).observe(s, { attributes: true, attributeFilter: ['class'] }));
  }
  const info = document.querySelector('.cal-info');
  if (info) {
    const d = Math.ceil((new Date(2027, 0, 23) - new Date()) / 864e5);
    if (d > 0) { const chip = document.createElement('p'); chip.className = 'cal-next'; chip.textContent = 'Next: 23 Jan · ' + d + ' days to go'; info.append(chip); }
  }
})();

/* V2: filter reflow, magnetic buttons, reading bar */
(() => {
  'use strict';
  const R = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = Array.from(document.querySelectorAll('.pp [data-category]'));
  document.querySelectorAll('.pp .pill').forEach((pill) => {
    let first = null;
    pill.addEventListener('click', () => {
      first = new Map(items.filter((i) => !i.classList.contains('is-hidden')).map((i) => [i, i.getBoundingClientRect()]));
    }, true);
    pill.addEventListener('click', () => {
      if (R || !first) return;
      items.forEach((i) => {
        if (i.classList.contains('is-hidden')) return;
        const a = first.get(i);
        if (!a) return;
        const b = i.getBoundingClientRect();
        const dx = a.left - b.left, dy = a.top - b.top;
        if (dx || dy) i.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
      });
    });
  });
  if (!R && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.btn--gold, .cx-btn').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * .15) + 'px ' + ((e.clientY - r.top - r.height / 2) * .25) + 'px';
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }
})();

/* V3: sliding nav pill, text-roll buttons */
(() => {
  'use strict';
  [].forEach((btn) => {
    const t = Array.from(btn.childNodes).find((n) => n.nodeType === 3 && n.textContent.trim());
    if (!t) return;
    const label = t.textContent.trim();
    const roll = document.createElement('span');
    roll.className = 'roll';
    roll.innerHTML = '<span class="roll__in"><span></span><span aria-hidden="true"></span></span>';
    roll.querySelectorAll('span span').forEach((s) => { s.textContent = label; });
    t.replaceWith(roll);
  });
  const list = document.querySelector('.nav__list');
  if (list && matchMedia('(min-width: 901px)').matches) {
    const pill = document.createElement('span');
    pill.className = 'nav-pill';
    list.prepend(pill);
    const links = Array.from(list.querySelectorAll('a'));
    const cur = links.find((a) => a.getAttribute('aria-current')) || null;
    const to = (a) => {
      if (!a) { pill.style.opacity = '0'; return; }
      pill.style.opacity = '1';
      pill.style.left = a.offsetLeft + 'px';
      pill.style.width = a.offsetWidth + 'px';
    };
    links.forEach((a) => { a.addEventListener('mouseenter', () => to(a)); a.addEventListener('focus', () => to(a)); });
    list.addEventListener('mouseleave', () => to(cur));
    addEventListener('resize', () => to(cur));
    to(cur);
    document.fonts && document.fonts.ready.then(() => to(cur));
  }
})();
/* Three.js hero: photos flow into one another. Falls back to the normal slideshow. */
function initHero3D() {
  'use strict';
  const box = document.querySelector('.hero--home .hero__slides');
  if (!box || !window.THREE || !window.gsap) return;
  const slides = Array.from(box.querySelectorAll('.hero__slide'));
  const imgs = slides.map((s) => s.querySelector('img'));
  Promise.all(imgs.map((i) => i.decode())).then(() => {
    const renderer = new THREE.WebGLRenderer();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const tex = imgs.map((img) => {
      const t = new THREE.Texture(img);
      t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
      return t;
    });
    const ratio = (i) => imgs[i].naturalWidth / imgs[i].naturalHeight;
    let cur = Math.max(0, slides.findIndex((s) => s.classList.contains('is-active')));
    const u = { a: { value: tex[cur] }, b: { value: tex[cur] }, ra: { value: ratio(cur) }, rb: { value: ratio(cur) }, p: { value: 0 }, z: { value: 1 }, box: { value: 1 }, mo: { value: new THREE.Vector2(.5, .5) }, k: { value: 0 }, t: { value: 0 } };
    const scene = new THREE.Scene();
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position, 1.0); }',
      fragmentShader: `
        uniform sampler2D a, b; uniform float ra, rb, p, z, box, k, t; uniform vec2 mo; varying vec2 v;
        vec2 cover(vec2 uv, float r){
          vec2 s = box > r ? vec2(1.0, r / box) : vec2(box / r, 1.0);
          return (uv - 0.5) * s / z + vec2(0.5, 0.5 + (1.0 - s.y) * 0.2);
        }
        void main(){
          float wave = sin(v.y * 9.0 + p * 6.0) * 0.5 + sin(v.x * 13.0 - p * 4.0) * 0.5;
          float m = smoothstep(0.0, 1.0, clamp(p * 1.8 - v.x * 0.8 + wave * 0.12 * sin(p * 3.1416), 0.0, 1.0));
          vec2 d = vec2(wave * 0.06, wave * 0.025);
          vec2 q = (v - mo) * vec2(box, 1.0); float r = length(q);
          vec2 w = v + normalize(q + 0.0001) * sin(r * 45.0 - t) * 0.012 * k * smoothstep(0.35, 0.0, r);
          gl_FragColor = mix(texture2D(a, cover(w + d * m, ra)), texture2D(b, cover(w - d * (1.0 - m), rb)), m);
        }`
    })));
    let seen = true;
    const draw = () => { if (seen) renderer.render(scene, cam); };
    const size = () => { renderer.setSize(box.clientWidth, box.clientHeight, false); u.box.value = box.clientWidth / box.clientHeight; draw(); };
    size();
    box.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', () => renderer.domElement.remove());
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(box);
    box.closest('.hero').addEventListener('pointermove', (e) => {
      const r = box.getBoundingClientRect();
      u.mo.value.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
      gsap.fromTo(u.k, { value: 1 }, { value: 0, duration: 1.4, overwrite: true, onUpdate: () => { u.t.value += .35; draw(); } });
    });
    addEventListener('resize', size);
    const zoom = () => gsap.fromTo(u.z, { value: 1 }, { value: 1.07, duration: 7, ease: 'none', onUpdate: draw });
    zoom();
    slides.forEach((slide, i) => new MutationObserver(() => {
      if (!slide.classList.contains('is-active') || i === cur) return;
      gsap.killTweensOf([u.p, u.z]);
      u.a.value = tex[cur]; u.ra.value = ratio(cur); u.b.value = tex[i]; u.rb.value = ratio(i); u.p.value = 0; u.z.value = 1;
      cur = i;
      gsap.to(u.p, { value: 1, duration: 1.8, ease: 'power2.inOut', onUpdate: draw, onComplete: () => {
        u.a.value = tex[i]; u.ra.value = ratio(i); u.p.value = 0; zoom();
      } });
    }).observe(slide, { attributes: true, attributeFilter: ['class'] }));
  }).catch((err) => console.warn('[YCW] 3D hero off:', err.message));
}

/* Device split: laptops get the full show, phones get light CSS fades and download no animation libraries */
(() => {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const forced = /[?&]laptop/.test(location.search);
  const heavy = forced || (matchMedia('(min-width: 641px)').matches && (navigator.hardwareConcurrency || 4) >= 4);
  const all = (s) => Array.from(document.querySelectorAll(s));

  if (!heavy) {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (e.isIntersecting) { const t = e.target.__fx || e.target; t.classList.add('in'); io.unobserve(e.target); setTimeout(() => t.classList.remove('fxm', 'fx-wipe', 'fx-curtain', 'fx-pop', 'in'), 1600); }
    }), { rootMargin: '0px 0px -8% 0px' });
    const FX = { 'main h2': 'wipe', '.intro-image, .join-img, .med-photo': 'curtain', '.centre-card, .prog-tile, .impact-card:not(.impact-strip), .objective, .p-card': 'pop', '.impact-strip__media': 'curtain', '.impact-strip__text > *': 'wipe', '.approach__list li, .growth-point, .jx-step, .jx-row': 'wipe' };
    Object.entries(FX).forEach(([sel, fx]) => all(sel).forEach((el) => {
      el.style.setProperty('--fd', Math.min(Array.from(el.parentElement.children).indexOf(el), 5) * 70 + 'ms');
      el.classList.add('fxm', 'fx-' + fx); if (fx === 'curtain' && el.parentElement) { el.parentElement.__fx = el; io.observe(el.parentElement); } else io.observe(el);
    }));
    return;
  }

  const load = (path) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/' + path;
    s.onload = ok; s.onerror = no; document.head.append(s);
  });
  load('gsap/3.12.5/gsap.min.js').then(() => load('gsap/3.12.5/ScrollTrigger.min.js')).then(() => {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('fx-heavy');
    const once = (el) => ({ trigger: el, start: 'top 88%', once: true });

    /* each section gets its own entrance (few, different) */
    const wipe = (sel, from) => all(sel).forEach((el) => gsap.from(el, { clipPath: from, duration: 1.2, ease: 'expo.out', clearProps: 'clipPath', scrollTrigger: once(el) }));
    wipe('.intro h2, .growth h2, .cm__head h2, .about h2, .approach h2', 'inset(0 100% 0 0)');
    wipe('.centres h2, .programmes h2, .objectives h2, .team h2, .pp .section-head h2', 'inset(100% 0 0 0)');
    wipe('.impact h2, .join h2, .ft h2, .jx h2', 'inset(0 0 0 100%)');
    const grp = (sel, vars, trig) => {
      const els = all(sel); if (!els.length) return;
      const t = trig ? document.querySelector(trig) : els[0].parentElement;
      gsap.from(els, { duration: 1, ease: 'power3.out', clearProps: 'transform,clipPath', ...vars, scrollTrigger: { trigger: t, start: 'top 85%', once: true } });
    };
    all('.intro-image, .med-photo, .join-img').forEach((el) => gsap.fromTo(el, { clipPath: 'inset(18% 16% 18% 16%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 30%', scrub: .6 } }));
    grp('.ft__item', { x: -60, clipPath: 'inset(0 100% 0 0)', stagger: .12 });
    grp('.centre-card', { clipPath: 'inset(100% 0 0 0)', stagger: .12, duration: 1.1 });
    grp('.prog-tile', { scale: .85, y: 60, rotate: (i) => (i % 2 ? 3 : -3), stagger: { each: .08, from: 'center' }, ease: 'back.out(1.4)' });
    grp('.growth-point', { x: 80, clipPath: 'inset(0 0 0 100%)', stagger: .15 });
    grp('.impact-card:not(.impact-strip)', { rotationY: -90, transformPerspective: 800, transformOrigin: 'left center', stagger: .12 }, '.impact-card:nth-child(2)');
    all('.impact-strip').forEach((strip) => {
      const tl = gsap.timeline({ scrollTrigger: once(strip), defaults: { ease: 'expo.out' } });
      tl.fromTo(strip.querySelector('.impact-strip__media'), { clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0%)', duration: 1.3, clearProps: 'clipPath' })
        .from(strip.querySelector('img'), { scale: 1.25, duration: 1.8, clearProps: 'transform' }, 0)
        .from(strip.querySelectorAll('.impact-strip__text > :not(ul)'), { x: -60, opacity: 0, duration: .9, stagger: .1, clearProps: 'transform,opacity' }, .15)
        .from(strip.querySelectorAll('.impact-strip__tags li'), { y: 24, opacity: 0, duration: .7, stagger: .07, clearProps: 'transform,opacity' }, .55);
    });
    grp('.objective', { x: (i) => (i < 5 ? -70 : 70), stagger: .08 }, '.objectives__grid');
    grp('.approach__list li', { xPercent: -6, clipPath: 'inset(0 0 100% 0)', stagger: .14 });
    grp('.jx-step', { y: 100, rotationX: -25, transformPerspective: 900, stagger: .15 });
    grp('.jx-row', { x: 60, stagger: .1 }, '.jx-panel__list');
    grp('.pp-grid .p-card', { scale: .9, stagger: .08 });
    grp('.med-item', { y: 40, stagger: .08 });
    const copy = document.querySelector('.hh, .hero__content');
    if (copy) gsap.to(copy, { yPercent: -22, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 25%', scrub: true } });
    const page = document.querySelector('.hero--page .hero__frame');
    if (page) gsap.fromTo(page, { backgroundPosition: '50% 30%' }, { backgroundPosition: '50% 75%', ease: 'none', scrollTrigger: { trigger: page, start: 'top top', end: 'bottom top', scrub: true } });

    const dot = document.createElement('div');
    dot.className = 'fx-dot'; dot.setAttribute('aria-hidden', 'true'); document.body.append(dot);
    const x = gsap.quickTo(dot, 'x', { duration: .35 }), y = gsap.quickTo(dot, 'y', { duration: .35 });
    addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); dot.classList.toggle('big', !!e.target.closest('a, button, .centre-card, .p-card, .prog-tile')); });
    addEventListener('load', () => ScrollTrigger.refresh());
    ScrollTrigger.refresh();

    if (document.querySelector('.hero--home')) load('three.js/r128/three.min.js').then(initHero3D);
  }).catch(() => console.warn('[YCW] animation libraries did not load'));
})();

/* ROUND 4: touch ripples on the 3D hero, reading bar, glow + press ripples, light phone motion */
(() => {
  'use strict';
  const heroEl = document.querySelector('.hero--home');
  if (heroEl) {
    const f = (e) => { const t = e.touches[0]; if (!t) return; heroEl.dispatchEvent(new PointerEvent('pointermove', { clientX: t.clientX, clientY: t.clientY, bubbles: true })); };
    heroEl.addEventListener('touchstart', f, { passive: true });
    heroEl.addEventListener('touchmove', f, { passive: true });
  }
  const bar = document.createElement('div');
  bar.className = 'read-bar';
  document.body.append(bar);
  const upd = () => { const h = document.documentElement; bar.style.transform = 'scaleX(' + (scrollY / Math.max(1, h.scrollHeight - innerHeight)).toFixed(4) + ')'; };
  addEventListener('scroll', upd, { passive: true }); upd();

  const R = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 641px)').matches;
  document.querySelectorAll('.objective, .impact-card, .centre-card, .prog-tile, .jx-step, .jx-row').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  if (R) return;
  document.querySelectorAll('.objective, .btn').forEach((c) => {
    c.addEventListener('pointerdown', (e) => {
      const r = c.getBoundingClientRect();
      const s = document.createElement('span');
      s.className = 'rip';
      s.style.left = (e.clientX - r.left) + 'px';
      s.style.top = (e.clientY - r.top) + 'px';
      c.append(s);
      s.animate([{ transform: 'scale(1)', opacity: .7 }, { transform: 'scale(16)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => s.remove();
    });
  });
  if (wide) {
    document.querySelectorAll('.objective').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = 'perspective(800px) rotateX(' + (-y * 7).toFixed(2) + 'deg) rotateY(' + (x * 7).toFixed(2) + 'deg) translateY(-4px)';
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
  } else {
    const photos = document.querySelector('.hero--home .hero__slides');
    if (photos) addEventListener('scroll', () => { void 0; }, { passive: true });
  }
})();


/* Home: "why YCW" image tabs (hover / tap / keys) */
(() => {
  'use strict';
  const list = document.querySelector('.ft__list'); if (!list) return;
  const items = Array.from(list.querySelectorAll('.ft__item'));
  const strip = document.querySelector('.ft__strip'), bar = list.querySelector('.ft__bar');
  let cur = 0;
  const bars = () => { bar.style.setProperty('--by', items[cur].offsetTop + 'px'); bar.style.setProperty('--bh', items[cur].offsetHeight + 'px'); };
  const set = (i) => {
    cur = i;
    items.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
    strip.style.transform = 'translateY(-' + (i * 25) + '%)';
    bars(); setTimeout(bars, 480);
  };
  items.forEach((b, i) => {
    b.addEventListener('click', () => set(i));
    b.addEventListener('focus', () => set(i));
    
    b.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return; e.preventDefault(); const n = (i + d + items.length) % items.length; items[n].focus();
    });
  });
  addEventListener('resize', bars);
  set(0);
  /* scroll drives the active item: first is sharp, the rest soften, then it passes on as you scroll */
  const track = document.querySelector('.ft__track');
  if (track && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addEventListener('scroll', () => {
      const r = track.getBoundingClientRect(), span = r.height - innerHeight;
      if (span <= 0) return;
      const p = Math.min(1, Math.max(0, -r.top / span));
      const n = Math.min(items.length - 1, Math.floor(p * items.length));
      if (n !== cur) set(n);
    }, { passive: true });
  }
})();


/* Back to top: small round button, only appears once the footer is reached */
(() => {
  'use strict';
  const foot = document.querySelector('.footer'); if (!foot) return;
  const b = document.createElement('button');
  b.className = 'to-top'; b.type = 'button'; b.setAttribute('aria-label', 'Back to top');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.append(b);
  b.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  const set = (on) => b.classList.toggle('is-on', on);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => set(e.isIntersecting), { threshold: 0 }).observe(foot);
  else addEventListener('scroll', () => set(foot.getBoundingClientRect().top < innerHeight), { passive: true });
})();


/* Lists of 3-4 rows: the row nearest the middle of the screen is sharp, the others soften (like the vision text) */
(() => {
  'use strict';
  ['.growth-points', '.jx-list', '.approach__list'].forEach((sel) => {
    const ul = document.querySelector(sel); if (!ul) return;
    const items = Array.from(ul.children);
    items.forEach((it) => it.classList.add('fl'));
    let tick = false;
    const upd = () => {
      tick = false;
      const mid = innerHeight * .5, box = ul.getBoundingClientRect();
      const on = box.bottom > 0 && box.top < innerHeight;
      let best = 0, bd = 1e9;
      items.forEach((it, k) => { const r = it.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = k; } });
      items.forEach((it, k) => it.classList.toggle('is-dim', on && k !== best));
    };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  });
})();

/* lead paragraphs fill in word by word as you scroll, like the vision statement */
(() => {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.intro-lead, .growth-lead').forEach((st) => {
    const words = [];
    (function walk(n) {
      Array.from(n.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) f.append(t);
            else { const s = document.createElement('span'); s.className = 'vw'; s.textContent = t; words.push(s); f.append(s); }
          });
          c.replaceWith(f);
        } else if (c.nodeType === 1) walk(c);
      });
    })(st);
    const upd = () => {
      const r = st.getBoundingClientRect(), vh = innerHeight;
      const p = Math.min(1, Math.max(0, (vh * .9 - r.top) / (vh * .5 + r.height * .4)));
      words.forEach((w, i) => { w.style.opacity = (.3 + .7 * Math.min(1, Math.max(0, p * words.length * 1.15 - i) / 1.5)).toFixed(2); });
    };
    addEventListener('scroll', upd, { passive: true });
    upd();
  });
})();
