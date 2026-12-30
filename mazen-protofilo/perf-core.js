/* #PERF — Shared animation clock, device tier, visibility gates, and opt-in diagnostics. */
(() => {
  'use strict';
  if (window.__sitePerf) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = matchMedia('(pointer: coarse)').matches || innerWidth < 768 ||
    (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || reduced;
  window.__tier = low ? 'LOW' : 'HIGH';
  document.documentElement.classList.toggle('perf-low', low);
  const registry = new Map();
  let raf = 0, last = 0, hidden = document.hidden, slowFor = 0, ema = 16.7, downgrade = 0;
  const perfMode = new URLSearchParams(location.search).get('perf') === '1';
  let overlay, fpsNode, frameNode, taskNode, frameCount = 0, fpsStart = 0, lastLongTask = 'none';
  const marks = perfMode;
  function begin() {
    if (!raf && !hidden) raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (hidden) return;
    const raw = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    const dt = Math.min(1 / 30, Math.max(0, raw));
    const ms = raw * 1000;
    ema += (ms - ema) * 0.08;
    if (ema > 24) slowFor += raw; else slowFor = Math.max(0, slowFor - raw * .5);
    if (slowFor >= 1.5 && downgrade < 5) {
      downgrade++; slowFor = 0;
      document.documentElement.dataset.perfDowngrade = String(downgrade);
      window.dispatchEvent(new CustomEvent('siteperf:downgrade', { detail: { step: downgrade, ema } }));
      if (perfMode) console.info('[PERF] automatic downgrade', downgrade, Math.round(ema) + 'ms');
    }
    for (const [name, entry] of registry) {
      if (entry.when && !entry.when()) continue;
      if (marks) performance.mark('perf:' + name + ':start');
      entry.fn(dt, now, { tier: window.__tier, downgrade });
      if (marks) {
        const end = 'perf:' + name + ':end';
        performance.mark(end);
        performance.measure('perf:' + name, 'perf:' + name + ':start', end);
        performance.clearMarks('perf:' + name + ':start'); performance.clearMarks(end);
      }
    }
    if (perfMode) {
      frameCount++;
      if (now - fpsStart >= 500) {
        fpsNode.textContent = Math.round(frameCount * 1000 / (now - fpsStart)) + ' fps';
        frameNode.textContent = 'frame ' + ms.toFixed(1) + ' ms · EMA ' + ema.toFixed(1) + ' ms';
        taskNode.textContent = 'last >50ms: ' + lastLongTask;
        fpsStart = now; frameCount = 0;
      }
    }
    if (registry.size || perfMode) begin();
    else last = 0;
  }
  const api = {
    add(name, fn, options = {}) { registry.set(name, { fn, when: options.when || null }); begin(); return () => api.remove(name); },
    remove(name) { registry.delete(name); },
    get size() { return registry.size; },
    get downgrade() { return downgrade; },
    get tier() { return window.__tier; },
    mark(name, fn) {
      if (!marks) return fn();
      performance.mark('perf:' + name + ':start');
      try { return fn(); } finally {
        performance.mark('perf:' + name + ':end');
        performance.measure('perf:' + name, 'perf:' + name + ':start', 'perf:' + name + ':end');
        performance.clearMarks('perf:' + name + ':start'); performance.clearMarks('perf:' + name + ':end');
      }
    },
    observer(target, { rootMargin = '200px', onChange } = {}) {
      if (!('IntersectionObserver' in window)) { onChange?.(true); return { disconnect() {} }; }
      const observer = new IntersectionObserver(entries => {
        for (const item of entries) {
          const visible = item.isIntersecting;
          item.target.classList.toggle('perf-offscreen', !visible);
          item.target.dataset.perfVisible = String(visible);
          onChange?.(visible, item.target);
        }
      }, { rootMargin });
      observer.observe(target);
      return observer;
    }
  };
  window.__sitePerf = api;
  window.__siteLoop = api;
  if (perfMode) {
    overlay = document.createElement('aside'); overlay.id = 'perfOverlay';
    overlay.setAttribute('aria-live', 'off');
    overlay.innerHTML = '<b>PERF</b><span></span><span></span><span></span>';
    Object.assign(overlay.style, { position:'fixed', zIndex:'2147483647', top:'8px', right:'8px', display:'grid', gap:'3px', padding:'8px 10px', color:'#d9fff7', background:'rgba(2,12,20,.88)', border:'1px solid rgba(74,230,202,.55)', borderRadius:'8px', font:'11px/1.35 ui-monospace,monospace', pointerEvents:'none' });
    document.documentElement.append(overlay);
    [,fpsNode,frameNode,taskNode] = overlay.children;
    fpsStart = performance.now();
    if ('PerformanceObserver' in window) {
      try { new PerformanceObserver(list => list.getEntries().forEach(entry => {
        if (entry.duration < 50) return;
        lastLongTask = new Date(performance.timeOrigin + entry.startTime).toISOString().slice(11,23) + ' (' + entry.duration.toFixed(1) + 'ms)';
        console.warn('[PERF longtask]', lastLongTask);
      })).observe({ type:'longtask', buffered:true }); } catch (_) {}
    }
    console.info('[PERF] tier', window.__tier, 'hardwareConcurrency', navigator.hardwareConcurrency || 'unknown', 'memory', navigator.deviceMemory || 'unknown');
  }
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }
    else begin();
  }, { passive:true });
  const visibleTargets = document.querySelectorAll('.site-bg, .tech-stage, .hero-visual-col, #heroTerminal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      e.target.classList.toggle('perf-offscreen', !e.isIntersecting);
      e.target.dataset.perfVisible = String(e.isIntersecting);
    }), { rootMargin:'200px' });
    visibleTargets.forEach(node => io.observe(node));
  }
  if (perfMode) begin();
})();