// Shared motion for every page: nav behaviour, cursor, text and image reveals, parallax, page transitions.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const root = document.documentElement;
  root.classList.add('js');

  // ---- Clean address bar: /index.html -> /, /joi.html -> /joi (live site only)
  if (/aashishreddy\.in$/.test(location.hostname)) {
    const clean = location.pathname.replace(/index\.html$/, '').replace(/\.html$/, '');
    if (clean !== location.pathname) history.replaceState(null, '', clean + location.search + location.hash);
  }

  // ---- Internal pages: back button in place of the top nav
  if (document.querySelector('.nav .mark[href="/"]')) {
    const about = /^About/.test(document.title);
    const b = document.createElement('a'); b.className = 'backbtn';
    b.href = about ? '/' : '/#work';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span>' + (about ? 'Home' : 'All work') + '</span>';
    document.body.prepend(b);
    // Switch to a light-on-dark look over dark sections
    const tone = () => {
      const r = b.getBoundingClientRect();
      const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).find(e => e !== b && !b.contains(e));
      b.classList.toggle('ondark', !!(under && under.closest('.dark, .dyn, .stats, .lb.open')));
    };
    let tq = false;
    addEventListener('scroll', () => { if (tq) return; tq = true; setTimeout(() => requestAnimationFrame(() => { tone(); tq = false; }), 120); }, {passive: true});
    addEventListener('load', tone); tone();
  }

  // ---- Split headings into words that rise in
  document.querySelectorAll('[data-split]').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.className = 'wi'; i.textContent = p;
            w.appendChild(i); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.hasAttribute('data-nosplit')) walk(n);
      });
    };
    walk(el);
    el.querySelectorAll('.wi').forEach((w, k) => w.style.transitionDelay = (k * 55 + (+el.dataset.delay || 0)) + 'ms');
  });

  // ---- Reveal on view: [data-split], [data-unmask], .rv-up, [data-stagger] children
  document.querySelectorAll('[data-stagger]').forEach(p => [...p.children].forEach((c, k) => { c.classList.add('rv-up'); c.style.transitionDelay = (k * 90) + 'ms'; }));
  const targets = document.querySelectorAll('[data-split],[data-unmask],.rv-up');
  if (reduce || !('IntersectionObserver' in window)) targets.forEach(t => t.classList.add('on'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
    }), {threshold: .15, rootMargin: '0px 0px -6% 0px'});
    targets.forEach(t => io.observe(t));
  }

  // ---- Nav: hide on scroll down, show on scroll up, glass once scrolled
  const wrap = document.querySelector('.nav-wrap');
  let lastY = scrollY, ticking = false;
  const navTick = () => {
    const y = scrollY;
    if (wrap) {
      wrap.classList.toggle('scrolled', y > 24);
      if (!reduce) wrap.classList.toggle('hide', y > lastY && y > 240 && !document.querySelector('.lb.open'));
    }
    lastY = y;
  };

  // ---- Parallax: [data-parallax="0.15"] moves slower than the page
  const par = [...document.querySelectorAll('[data-parallax]')];
  const fades = [...document.querySelectorAll('[data-scrollfade]')];
  const parTick = () => {
    if (reduce) return;
    const vh = innerHeight;
    par.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const k = parseFloat(el.dataset.parallax) || .1;
      const s = el.dataset.scale || 1;
      el.style.transform = `translate3d(0,${((r.top + r.height / 2) - vh / 2) * -k}px,0) scale(${s})`;
    });
    fades.forEach(el => {
      const p = Math.min(1, Math.max(0, scrollY / (vh * .7)));
      el.style.opacity = 1 - p * 1.1;
      el.style.transform = `translate3d(0,${p * -60}px,0)`;
    });
  };
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { navTick(); parTick(); ticking = false; });
  }, {passive: true});
  navTick(); parTick();

  // ---- Cursor follower with a label on cards
  if (fine && !reduce) {
    const c = document.createElement('div'); c.className = 'cursor'; c.setAttribute('aria-hidden', 'true');
    const lab = document.createElement('span'); c.appendChild(lab); document.body.appendChild(c);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, shown = false;
    addEventListener('pointermove', e => {
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; cx = x; cy = y; c.classList.add('vis'); }
      const t = e.target.closest('[data-cursor]');
      c.classList.toggle('big', !!t);
      if (t) lab.textContent = t.dataset.cursor;
      c.classList.toggle('link', !t && !!e.target.closest('a,button,[role=slider]'));
    }, {passive: true});
    const recheck = () => {
      const t = document.elementFromPoint(x, y); if (!t) return;
      const d = t.closest('[data-cursor]'); c.classList.toggle('big', !!d); if (d) lab.textContent = d.dataset.cursor;
    };
    addEventListener('scroll', () => requestAnimationFrame(recheck), {passive: true});
    document.addEventListener('pointerleave', () => c.classList.remove('vis'));
    document.addEventListener('pointerenter', () => c.classList.add('vis'));
    const loop = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; requestAnimationFrame(loop); };
    loop();
  }

  // ---- Page leave fade (browsers without cross-document view transitions)
  const vt = CSS.supports && CSS.supports('view-transition-name: a') && 'onpagereveal' in window;
  if (!vt && !reduce) {
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || /^https?:/.test(href) || href.endsWith('.pdf')) return;
      e.preventDefault(); root.classList.add('leaving');
      setTimeout(() => { location.href = href; }, 320);
    });
    addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving'); });
  }
})();

// Footer email: click copies the address instead of opening a mail app.
(() => {
  document.querySelectorAll('a.mail, .links a.cta').forEach(a => {
    const addr = a.getAttribute('href').replace(/^mailto:/, '');
    a.setAttribute('role', 'button'); a.setAttribute('aria-label', 'Copy email address ' + addr);
    const svg = a.querySelector('svg'); if (svg) svg.innerHTML = '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>';
    const tip = document.createElement('span'); tip.className = 'mail-tip'; tip.setAttribute('aria-live', 'polite'); tip.textContent = 'Copy'; a.appendChild(tip);
    const done = () => { tip.textContent = 'Copied'; a.classList.add('copied'); clearTimeout(a._t); a._t = setTimeout(() => { a.classList.remove('copied'); tip.textContent = 'Copy'; }, 1800); };
    const fallback = () => { const t = document.createElement('textarea'); t.value = addr; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); done(); };
    a.addEventListener('click', e => { e.preventDefault(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, fallback); else fallback(); });
  });
})();

// Footer and other .reveal blocks fade up when they come into view (every page).
(() => {
  const els = document.querySelectorAll('.reveal:not(.in)');
  if (!els.length) return;
  if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {threshold: .15});
  els.forEach(e => io.observe(e));
})();
