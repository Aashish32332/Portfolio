// Smooth (squircle) corners, like Figma's corner smoothing.
// Any element with class .sq gets its border-radius redrawn with 100% smoothing.
(() => {
  // Touch phones: keep plain rounded corners. Redrawing masks while the browser bars resize makes scrolling stutter.
  if (matchMedia('(pointer: coarse)').matches) return;
  const SMOOTH = 1; // 1 = 100%
  const rad = d => d * Math.PI / 180;

  const corner = (r, s, budget) => {
    let p = (1 + s) * r;
    const arcMeasure = 90 * (1 - s);
    const arc = Math.sin(rad(arcMeasure / 2)) * r * Math.SQRT2;
    const alpha = (90 - arcMeasure) / 2;
    const p34 = r * Math.tan(rad(alpha / 2));
    const beta = 45 * s;
    const c = p34 * Math.cos(rad(beta));
    const d = c * Math.tan(rad(beta));
    let b = (p - arc - c - d) / 3, a = 2 * b;
    if (p > budget) { // keep the smoothing, shrink the transition to fit
      const max = budget - d - arc - c;
      b = Math.min(b, max - max / 6); a = max - b; p = budget;
    }
    return {a, b, c, d, p, arc, r};
  };

  const path = (w, h, radius, s) => {
    const budget = Math.min(w, h) / 2;
    const r = Math.min(radius, budget);
    if (r <= 0) return `M0 0H${w}V${h}H0Z`;
    const {a, b, c, d, p, arc} = corner(r, s, budget);
    const f = n => +n.toFixed(3);
    return [
      `M${f(w - p)} 0`,
      `c${f(a)} 0 ${f(a + b)} 0 ${f(a + b + c)} ${f(d)}`,
      `a${f(r)} ${f(r)} 0 0 1 ${f(arc)} ${f(arc)}`,
      `c${f(d)} ${f(c)} ${f(d)} ${f(b + c)} ${f(d)} ${f(a + b + c)}`,
      `L${f(w)} ${f(h - p)}`,
      `c0 ${f(a)} 0 ${f(a + b)} ${f(-d)} ${f(a + b + c)}`,
      `a${f(r)} ${f(r)} 0 0 1 ${f(-arc)} ${f(arc)}`,
      `c${f(-c)} ${f(d)} ${f(-(b + c))} ${f(d)} ${f(-(a + b + c))} ${f(d)}`,
      `L${f(p)} ${f(h)}`,
      `c${f(-a)} 0 ${f(-(a + b))} 0 ${f(-(a + b + c))} ${f(-d)}`,
      `a${f(r)} ${f(r)} 0 0 1 ${f(-arc)} ${f(-arc)}`,
      `c${f(-d)} ${f(-c)} ${f(-d)} ${f(-(b + c))} ${f(-d)} ${f(-(a + b + c))}`,
      `L0 ${f(p)}`,
      `c0 ${f(-a)} 0 ${f(-(a + b))} ${f(d)} ${f(-(a + b + c))}`,
      `a${f(r)} ${f(r)} 0 0 1 ${f(arc)} ${f(-arc)}`,
      `c${f(c)} ${f(-d)} ${f(b + c)} ${f(-d)} ${f(a + b + c)} ${f(-d)}`,
      'Z'
    ].join(' ');
  };

  const apply = el => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    el.style.borderRadius = '';
    const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path d='${path(w, h, r, SMOOTH)}'/></svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    for (const k of ['maskImage', 'webkitMaskImage']) el.style[k] = url;
    for (const k of ['maskSize', 'webkitMaskSize']) el.style[k] = '100% 100%';
    for (const k of ['maskRepeat', 'webkitMaskRepeat']) el.style[k] = 'no-repeat';
    el.style.borderRadius = '0';
  };

  const ro = new ResizeObserver(es => es.forEach(e => apply(e.target)));
  const watch = root => root.querySelectorAll('.sq').forEach(el => { if (!el.dataset.sq) { el.dataset.sq = 1; ro.observe(el); } });
  watch(document);
  new MutationObserver(() => watch(document)).observe(document.body, {childList: true, subtree: true});
})();
