/* #SITE-BG — lightweight animated starfield for the fixed mesh background. */
(() => {
  const layer = document.querySelector('.site-bg');
  const canvas = layer?.querySelector('.stars');
  const ctx = canvas?.getContext('2d', { alpha: true, desynchronized: true });
  if (!layer || !canvas || !ctx) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stars = [];
  let width = 1, height = 1, dpr = 1, lastTime = 0, removeLoop = null, drawAccumulator = 0, backgroundEnabled = true;
  const perf = window.__siteLoop;
  let resizeTimer = 0, isDark = true, palette = {}, haloSprite = null;
  let nextShotAt = 0, shotStartedAt = 0, shooting = null;
  let pausedForTech = false;

  const rand = (min, max) => min + Math.random() * (max - min);
  const hexRgb = value => {
    const hex = String(value || '').trim().replace('#', '');
    if (/^[0-9a-f]{3}$/i.test(hex)) return hex.split('').map(ch => parseInt(ch + ch, 16)).join(',');
    if (/^[0-9a-f]{6}$/i.test(hex)) return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',');
    return '77,163,255';
  };
  function readPalette() {
    const root = document.documentElement;
    const styles = getComputedStyle(root);
    isDark = root.getAttribute('data-theme') !== 'light';
    palette.core = styles.getPropertyValue('--star').trim() || (isDark ? '#4DA3FF' : '#2F6BFF');
    palette.glow = styles.getPropertyValue('--star-glow').trim() || (isDark ? '#2F6BFF' : '#1D4ED8');
    palette.coreRgb = hexRgb(palette.core);
    palette.glowRgb = hexRgb(palette.glow);
    if (isDark) makeHaloSprite(); else haloSprite = null;
  }
  function makeHaloSprite() {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const hctx = sprite.getContext('2d');
    if (!hctx) { haloSprite = null; return; }
    const gradient = hctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(' + palette.glowRgb + ',0.36)');
    gradient.addColorStop(0.22, 'rgba(' + palette.coreRgb + ',0.14)');
    gradient.addColorStop(1, 'rgba(' + palette.coreRgb + ',0)');
    hctx.fillStyle = gradient;
    hctx.fillRect(0, 0, 64, 64);
    haloSprite = sprite;
  }
  function makeStars() {
    const cap = window.__tier === 'LOW' ? 40 : 90;
    const amount = Math.max(17, Math.min(cap, Math.round(width * height / 18000))) * (isDark ? 1 : 0.6);
    const count = Math.min(cap, Math.max(17, Math.round(amount)));
    stars.length = 0;
    for (let i = 0; i < count; i++) {
      const depth = i % 3;
      const bright = isDark && Math.random() < 0.15;
      const depthScale = [0.58, 0.82, 1.12][depth];
      const radius = bright ? rand(2, 3) : rand(0.8, 2.6) * (0.72 + depthScale * 0.28);
      const angle = rand(0, Math.PI * 2);
      const speed = rand(2, 8) * [0.45, 0.75, 1.15][depth];
      stars.push({
        x: rand(0, width), y: rand(0, height), radius,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        depth, bright, phase: rand(0, Math.PI * 2), twinkle: rand(0.7, 2.2),
        baseAlpha: isDark ? [0.38, 0.57, 0.78][depth] : [0.2, 0.3, 0.4][depth],
        pulse: rand(0.06, 0.18)
      });
    }
  }
  function resize() {
    resizeTimer = 0;
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, window.__tier === 'LOW' ? 1 : 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    readPalette();
    makeStars();
    shooting = null;
    nextShotAt = performance.now() + rand(6000, 10000);
    if (!pausedForTech) drawStatic(performance.now());
    if (!reducedMotion.matches && window.__tier !== 'LOW' && !document.hidden && backgroundEnabled) startLoop();
  }
  function queueResize() {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 130);
  }
  function drawStars(now, dt, move) {
    ctx.clearRect(0, 0, width, height);
    for (const star of stars) {
      if (move) {
        star.x += star.vx * dt;
        star.y += star.vy * dt;
        if (star.x < -3) star.x = width + 3;
        else if (star.x > width + 3) star.x = -3;
        if (star.y < -3) star.y = height + 3;
        else if (star.y > height + 3) star.y = -3;
      }
      const wave = (Math.sin(now * 0.001 * star.twinkle + star.phase) + 1) * 0.5;
      const alpha = isDark ? 0.25 + wave * 0.75 : 0.15 + wave * 0.55;
      const twinkleAlpha = isDark ? star.baseAlpha * alpha : alpha;
      if (star.bright && haloSprite) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(0.32, twinkleAlpha * 0.42);
        const haloSize = star.radius * (7 + Math.sin(now * 0.002 + star.phase) * star.pulse);
        ctx.drawImage(haloSprite, star.x - haloSize / 2, star.y - haloSize / 2, haloSize, haloSize);
        ctx.globalCompositeOperation = 'source-over';
      }
      const radius = star.radius * (star.bright ? 1 + Math.sin(now * 0.002 + star.phase) * star.pulse : 1);
      ctx.globalAlpha = Math.max(0, Math.min(1, twinkleAlpha));
      ctx.beginPath();
      ctx.arc(star.x, star.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = palette.core;
      ctx.fill();
      if (star.bright) {
        ctx.globalAlpha = Math.min(1, twinkleAlpha * 0.94);
        ctx.beginPath();
        ctx.arc(star.x, star.y, Math.max(0.45, radius * 0.34), 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  function drawShootingStar(now) {
    if (width <= 768) return;
    if (!shooting && now >= nextShotAt) {
      shooting = { x: rand(width * 0.08, width * 0.55), y: rand(0, height * 0.28), dx: rand(width * 0.2, width * 0.34), dy: rand(height * 0.16, height * 0.28) };
      shotStartedAt = now;
      nextShotAt = now + rand(6000, 10000);
    }
    if (!shooting) return;
    const progress = (now - shotStartedAt) / 800;
    if (progress >= 1) { shooting = null; return; }
    const headX = shooting.x + shooting.dx * progress;
    const headY = shooting.y + shooting.dy * progress;
    const tailX = shooting.dx * 0.18;
    const tailY = shooting.dy * 0.18;
    for (let i = 0; i < 7; i++) {
      const start = i / 7, end = (i + 1) / 7;
      ctx.globalAlpha = (1 - progress) * (1 - start) * (isDark ? 0.7 : 0.32);
      ctx.strokeStyle = palette.core;
      ctx.lineWidth = i === 0 ? 1.7 : 1.1;
      ctx.beginPath();
      ctx.moveTo(headX - tailX * start, headY - tailY * start);
      ctx.lineTo(headX - tailX * end, headY - tailY * end);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function drawStatic(now) {
    drawStars(now, 0, false);
    if (!reducedMotion.matches) drawShootingStar(now);
  }
  function frame(dt, now) {
    if (document.hidden || reducedMotion.matches || !backgroundEnabled || pausedForTech || layer.dataset.perfVisible === 'false') return;
    if (window.__tier === 'LOW') {
      drawAccumulator += dt;
      if (drawAccumulator < 1 / 30) return;
      drawAccumulator = 0;
    }
    const safeDt = Math.min(1 / 30, dt);
    drawStars(now, safeDt, true);
    drawShootingStar(now);
  }
  function startLoop() {
    if (!removeLoop && !document.hidden && !reducedMotion.matches && backgroundEnabled && !pausedForTech && window.__tier !== 'LOW' && perf) {
      lastTime = 0;
      removeLoop = perf.add('background', (dt, now) => frame(dt, now), { when: () => layer.dataset.perfVisible !== 'false' });
    }
  }
  function stopLoop() {
    if (removeLoop) removeLoop();
    removeLoop = null;
    lastTime = 0;
  }
  function onMotionChange() {
    stopLoop();
    if (!pausedForTech) drawStatic(performance.now());
    if (!reducedMotion.matches && window.__tier !== 'LOW' && backgroundEnabled) startLoop();
  }

  readPalette();
  resize();
  window.addEventListener('resize', queueResize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (pausedForTech) return;
    else if (reducedMotion.matches || window.__tier === 'LOW') drawStatic(performance.now());
    else startLoop();
  });
  const themeObserver = new MutationObserver(() => {
    readPalette();
    makeStars();
    if (!pausedForTech) drawStatic(performance.now());
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  /* #PERF-FIX — Pause background animation while the mobile/low-tier skills story owns the screen. */
  window.addEventListener('techcards:stage', event => {
    const active = Boolean(event.detail?.active);
    pausedForTech = active && (window.__tier === 'LOW' || window.innerWidth <= 768);
    layer.classList.toggle('tech-paused-for-skills', pausedForTech);
    if (pausedForTech) stopLoop();
    else {
      drawStatic(performance.now());
      if (!document.hidden && !reducedMotion.matches && window.__tier !== 'LOW' && backgroundEnabled) startLoop();
    }
  });

  window.addEventListener('siteperf:downgrade', event => {
    if (event.detail.step >= 3) { backgroundEnabled = false; stopLoop(); }
    if (event.detail.step >= 4) layer.querySelector('.mesh')?.style.setProperty('animation-play-state', 'paused');
  }, { passive:true });
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onMotionChange);
  else reducedMotion.addListener(onMotionChange);

  // #SITE-BG: keep the background behind the intro, then fade it up as the intro exits.
  const intro = document.querySelector('.cinematic-intro');
  if (intro) {
    layer.style.opacity = '0.16';
    const introObserver = new MutationObserver(() => {
      if (!document.querySelector('.cinematic-intro')) {
        layer.style.opacity = '1';
        introObserver.disconnect();
      }
    });
    introObserver.observe(document.body, { childList: true, subtree: true });
  }
})();
