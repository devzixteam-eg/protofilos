/* #PERF-FIX — Cached SVG geometry, sleeping badge physics, and a shared-clock Tech Stack. */
(() => {
  'use strict';
  /* #PERF-FIX — Preserve the original follow response while making its lerp frame-rate independent. */
  const CONFIG = { scrollLengthVh: 420, endAt: .82, follow: .12, windEveryMs: 8000, epsilon: .0005 };
  const SAMPLE_COUNT = 701;
  const section = document.getElementById('skills');
  const stage = section?.querySelector('.tech-stage');
  const grid = document.getElementById('skillsGrid');
  const svg = stage?.querySelector('.skills-line-svg');
  if (!section || !stage || !grid || !svg) return;

  const cards = Array.from(grid.querySelectorAll('.lan'));
  const path = svg.querySelector('.skills-line-path');
  const track = svg.querySelector('.skills-line-track');
  const glow = svg.querySelector('.skills-line-glow');
  const ropeLayer = svg.querySelector('.skills-line-ropes');
  const nodeLayer = svg.querySelector('.skills-line-nodes');
  const headGroup = svg.querySelector('.skills-line-head');
  const headCircles = Array.from(headGroup.querySelectorAll('circle'));
  const trailGroup = svg.querySelector('.skills-line-trail');
  const trailEls = Array.from(trailGroup?.querySelectorAll('circle') || []);
  const trail = [];
  const maxTrail = 10;
  const ringNodes = Array.from(nodeLayer.querySelectorAll('.skills-line-node-ring'));
  const pulseNodes = Array.from(nodeLayer.querySelectorAll('.skills-line-node-pulse'));
  const coreNodes = Array.from(nodeLayer.querySelectorAll('.skills-line-node-core'));
  const svgNS = 'http://www.w3.org/2000/svg';
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  const loop = window.__siteLoop;
  const mobileQuery = matchMedia('(max-width: 1024px) and (any-pointer: coarse), (max-width: 768px)');
  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const hoverQuery = matchMedia('(hover: hover) and (pointer: fine)');
  const lowTier = window.__tier === 'LOW';

  let mobile = mobileQuery.matches;
  let sectionVisible = false;
  let loopActive = false;
  let removeUpdate = null;
  let current = 0;
  let target = 0;
  let mobileTarget = 0;
  let cachedSectionTop = 0;
  let cachedSectionHeight = 0;
  let cachedViewportHeight = innerHeight;
  let geometryCached = false;
  let mobileTriggers = [];
  let mobileProgresses = [];
  let lastScrollY = window.scrollY;
  let lastScrollTime = performance.now();
  let scrollVelocity = 0;
  let pathLength = 1;
  let pathX = new Float32Array(SAMPLE_COUNT + 1);
  let pathY = new Float32Array(SAMPLE_COUNT + 1);
  let ordered = [];
  let trigger = null;
  let refreshTimer = 0;
  let refreshFrame = 0;
  let idleTimer = 0;
  let refreshPending = false;
  let refreshForce = false;
  let scrolling = false;
  let lastWidth = innerWidth;
  let lastHeight = innerHeight;
  let lastDashOffset = '';
  let lastHeadX = '';
  let lastHeadY = '';
  let lastHeadOpacity = '';
  let windTimer = 0;
  let windFiredForReady = false;
  let motionPrepared = false;
  let staticFallback = false;
  let title = section.querySelector('.section-title');
  let titleWords = [];
  let titleTag = section.querySelector('.section-tag-wrap');
  let titleUnderline = section.querySelector('.section-header .title-bar');
  let titleElapsed = 0;
  let titleRunning = false;
  let allCardsRevealed = false;
  let hintTimer = 0;
  let hintDismissed = false;
  let hintShown = false;
  let cardsInView = false;
  let hintObserver = null;
  let mobileActiveIndex = -1;
  let mobileCarouselPosition = null;
  let lastMobileScrollY = window.scrollY;
  let mobileSwipeStart = null;
  let swipeTransitionTimer = 0;
  let suppressSwipeClickUntil = 0;
  let mobileScrollSeen = false;
  let mobileRevealFrame = 0;
  let sparkLayer = null;
  let sparkPool = [];
  let sparkBusy = 0;
  const sparkBusyByModel = new Array(cards.length).fill(false);
  const sparkGeneration = new Array(cards.length).fill(0);
  let activePointerBody = null;
  let pointerRect = null;
  let pointerX = .5;
  let pointerY = .5;
  let tiltDirty = false;
  let disposed = false;

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  let tilt = 0;
  let tiltTarget = 0;
  let tiltFrame = 0;
  function scheduleVelocityTilt(delta) {
    tiltTarget = Math.max(-3, Math.min(3, delta * .15));
    if (tiltFrame) return;
    const tick = () => {
      tilt += (tiltTarget - tilt) * .12;
      tiltTarget *= .9;
      section.style.setProperty('--tilt', tilt.toFixed(2) + 'deg');
      if (Math.abs(tilt) < .015 && Math.abs(tiltTarget) < .015) {
        tilt = 0; tiltTarget = 0; section.style.setProperty('--tilt', '0deg'); tiltFrame = 0; return;
      }
      tiltFrame = requestAnimationFrame(tick);
    };
    tiltFrame = requestAnimationFrame(tick);
  }
  const idxSign = index => index % 2 ? -1 : 1;
  const directionFactor = () => document.documentElement.dir === 'rtl' ? -1 : 1;
  const modelFor = new Map();
  const models = cards.map((card, index) => {
    const color = card.style.getPropertyValue('--c').trim() || '#19E6C1';
    const model = {
      card, index, a: 0, landed: false, theta: 0, w: 0, pulseAge: 1,
      nodeLength: 0, pointX: 0, pointY: 0, color,
      value: Number(card.querySelector('.bp-value')?.dataset.value ?? card.dataset.value) || 0,
      counter: card.querySelector('.bp-value'),
      bar: card.querySelector('.lv i'),
      body: card.querySelector('.bdg'),
      swing: card.querySelector('.sw'),
      rope: card.querySelector('.rp'),
      ring: ringNodes[index] || null,
      core: coreNodes[index] || null,
      pulse: pulseNodes[index] || null,
      mobileRope: null,
      shownCount: -1,
      lastBar: '',
      lastSwing: '',
      lastOpacity: '',
      lastRope: '',
      lastMobileRope: '',
      lastPulseTransform: '',
      lastPulseOpacity: '',
      nodeLit: null,
      sleeping: true,
      layerTimer: 0,
      cachedColor: color,
      mobileRevealStarted: false,
      mobileCountFrame: 0,
      mobileCountAnimating: false
    };
    modelFor.set(card, model);
    return model;
  });

  /* #PERF-FIX — Expose readiness as one shared gate for popup controls and the hint. */
  window.techCardsReady = false;
  section.dataset.cardsReady = 'false';
  function setCardAccess(ready) {
    for (const model of models) {
      model.card.tabIndex = ready ? 0 : -1;
      model.card.setAttribute('aria-disabled', String(!ready));
      if (!ready) model.card.setAttribute('aria-expanded', 'false');
      if (!ready) model.card.removeAttribute('aria-describedby');
    }
  }
  function showHint() {
    const hint = document.getElementById(mobile ? 'techSwipeHint' : 'techCardsHint');
    const otherHint = document.getElementById(mobile ? 'techCardsHint' : 'techSwipeHint');
    if (!hint || !cardsInView || !allCardsRevealed || hintDismissed || hintShown || (mobile && reduceQuery.matches)) return;
    hintShown = true;
    otherHint?.setAttribute('aria-hidden', 'true');
    otherHint?.classList.remove('is-visible');
    hint.setAttribute('aria-hidden', 'false');
    hint.classList.add('is-visible');
    for (const model of models) model.card.setAttribute('aria-describedby', hint.id);
    clearTimeout(hintTimer);
    hintTimer = setTimeout(hideHint, 8000);
  }
  function hideHint() {
    const hints = [document.getElementById('techCardsHint'), document.getElementById('techSwipeHint')].filter(Boolean);
    if (!hints.length || hintDismissed) return;
    hintDismissed = true;
    clearTimeout(hintTimer);
    hints.forEach(hint => {
      hint.setAttribute('aria-hidden', 'true');
      hint.classList.remove('is-visible');
      hint.classList.add('is-dismissed');
    });
    for (const model of models) model.card.removeAttribute('aria-describedby');
  }
  function resetHint() {
    const hints = [document.getElementById('techCardsHint'), document.getElementById('techSwipeHint')].filter(Boolean);
    clearTimeout(hintTimer);
    hintDismissed = false;
    hints.forEach(hint => {
      hint.setAttribute('aria-hidden', 'true');
      hint.classList.remove('is-visible', 'is-dismissed');
    });
    hintShown = false;
    for (const model of models) model.card.removeAttribute('aria-describedby');
  }
  function setCardsReady(ready) {
    if (ready === allCardsRevealed) return;
    allCardsRevealed = ready;
    window.techCardsReady = ready;
    section.dataset.cardsReady = String(ready);
    setCardAccess(ready);
    if (ready) {
      windFiredForReady = false;
      if (sectionVisible) showHint();
      window.dispatchEvent(new CustomEvent('techcards:ready'));
    } else {
      clearWind();
      windFiredForReady = false;
      resetHint();
      window.dispatchEvent(new CustomEvent('techcards:unready'));
    }
  }
  window.addEventListener('techcards:hint-hide', hideHint);
  setCardAccess(false);

  function countMobileCard(model) {
    if (model.mobileRevealStarted) return;
    model.mobileRevealStarted = true;
    if (reduceQuery.matches) {
      model.counter.textContent = String(model.value);
      model.shownCount = model.value;
      model.bar.style.transform = 'scaleX(' + (model.value / 100) + ')';
      return;
    }
    model.counter.classList.remove('is-count-done');
    model.mobileCountAnimating = true;
    model.counter.textContent = '0';
    model.shownCount = 0;
    model.bar.style.transform = 'scaleX(0)';
    const started = performance.now();
    const countFrame = now => {
      model.mobileCountFrame = 0;
      if (disposed) return;
      const progress = clamp((now - started) / 900);
      const k = progress >= 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const value = Math.round(model.value * k);
      if (value !== model.shownCount) {
        model.counter.textContent = String(value);
        model.shownCount = value;
      }
      model.bar.style.transform = 'scaleX(' + (model.value / 100 * k).toFixed(4) + ')';
      if (progress < 1) model.mobileCountFrame = requestAnimationFrame(countFrame);
      else {
        model.mobileCountAnimating = false;
        model.counter.textContent = String(model.value);
        model.shownCount = model.value;
        model.bar.style.transform = 'scaleX(' + (model.value / 100) + ')';
        model.counter.classList.add('is-count-done');
      }
    };
    model.mobileCountFrame = requestAnimationFrame(countFrame);
  }

  function setMobileCarouselPosition(position) {
    if (!cards.length) return;
    mobileCarouselPosition = position;
    grid.style.setProperty('--carousel-rotation', (-position * 72) + 'deg');
    const nextActive = (Math.round(position) % cards.length + cards.length) % cards.length;
    if (nextActive === mobileActiveIndex) return;
    mobileActiveIndex = nextActive;
    cards.forEach((card, index) => {
      const visible = index === nextActive;
      if (card.classList.contains('is-visible') !== visible) card.classList.toggle('is-visible', visible);
    });
    window.dispatchEvent(new CustomEvent('techcards:front', { detail: { card: cards[nextActive] } }));
    if (nextActive >= 0) countMobileCard(models[nextActive]);
  }
  function updateMobileCardVisibility() {
    if (!mobile || reduceQuery.matches || staticFallback) return;
    const sectionRange = Math.max(1, section.offsetHeight - window.innerHeight);
    const progress = clamp(-section.getBoundingClientRect().top / sectionRange);
    if (mobileCarouselPosition === null || window.scrollY !== lastMobileScrollY) {
      mobileCarouselPosition = progress * Math.max(0, cards.length - 1);
    }
    lastMobileScrollY = window.scrollY;
    setMobileCarouselPosition(mobileCarouselPosition);
  }
  function onMobileSwipeStart(event) {
    if (!mobile || reduceQuery.matches || !sectionVisible || event.touches?.length !== 1) {
      mobileSwipeStart = null;
      return;
    }
    const touch = event.touches[0];
    mobileSwipeStart = { x: touch.clientX, y: touch.clientY };
  }
  function onMobileSwipeEnd(event) {
    if (!mobileSwipeStart || !event.changedTouches?.length) {
      mobileSwipeStart = null;
      return;
    }
    const start = mobileSwipeStart;
    mobileSwipeStart = null;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    if (mobileCarouselPosition === null) updateMobileCardVisibility();
    clearTimeout(swipeTransitionTimer);
    grid.classList.add('is-swiping');
    setMobileCarouselPosition((mobileCarouselPosition || 0) + (dx < 0 ? 1 : -1));
    swipeTransitionTimer = window.setTimeout(() => grid.classList.remove('is-swiping'), 480);
    suppressSwipeClickUntil = performance.now() + 400;
    hideHint();
  }
  function onMobileSwipeCancel() { mobileSwipeStart = null; }
  function queueMobileCardVisibility() {
    if (mobileRevealFrame) return;
    mobileRevealFrame = requestAnimationFrame(() => {
      mobileRevealFrame = 0;
      if (mobile && mobileScrollSeen) updateMobileCardVisibility();
    });
  }

  function makeSvg(tag, attrs) {
    const element = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
    return element;
  }
  /* #PERF-FIX — Keep the original title masking, but never measure it inside an update. */
  function splitTitle() {
    if (!title || reduceQuery.matches) return;
    const text = title.textContent.trim();
    if (!text || title.dataset.techAssemblyText === text) return;
    title.dataset.techAssemblyText = text;
    title.replaceChildren();
    titleWords = [];
    for (const part of text.split(/(\s+)/u)) {
      if (!part) continue;
      if (/^\s+$/u.test(part)) {
        title.append(document.createTextNode(part));
      } else {
        const mask = document.createElement('span');
        const word = document.createElement('span');
        mask.className = 'tech-title-word';
        word.textContent = part;
        mask.append(word);
        title.append(mask);
        titleWords.push(word);
      }
    }
    section.classList.add('tech-title-prepped');
    titleElapsed = 0;
    titleRunning = false;
  }

  function catmullRom(points) {
    if (points.length < 2) return '';
    let d = 'M ' + points[0].x.toFixed(2) + ' ' + points[0].y.toFixed(2);
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      const c1x = p1.x + (p2.x - p0.x) / 6;
      const c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6;
      const c2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C ' + c1x.toFixed(2) + ' ' + c1y.toFixed(2) + ', ' +
        c2x.toFixed(2) + ' ' + c2y.toFixed(2) + ', ' +
        p2.x.toFixed(2) + ' ' + p2.y.toFixed(2);
    }
    return d;
  }

  /* #PERF-FIX — Read layout once; reuse SVG nodes and precompute a 401-point rail lookup. */
  function buildGeometry() {
    mobile = mobileQuery.matches;
    const stageRect = stage.getBoundingClientRect();
    const width = Math.max(1, stage.clientWidth);
    const height = Math.max(1, stage.clientHeight);
    const dir = directionFactor();
    const cardRects = models.map(model => ({
      model,
      rect: model.card.getBoundingClientRect()
    }));

    let points = cardRects.map(({ model, rect }) => ({
      model,
      x: rect.left - stageRect.left + rect.width / 2,
      y: rect.top - stageRect.top + 4,
      cardWidth: rect.width,
      rect
    }));

    if (mobile) {
      const sway = Math.min(30, width * .055);
      points = points.map((point, i) => ({
        ...point,
        x: width / 2 + (i % 2 ? dir : -dir) * sway,
        y: point.y + 8
      }));
    } else {
      points.sort((a, b) => dir < 0 ? b.x - a.x : a.x - b.x);
    }

    const endPad = mobile ? Math.max(18, height * .018) : width * .05;
    let pathPoints;
    if (mobile) {
      pathPoints = [
        { x: points[0].x, y: Math.max(0, points[0].y - endPad) },
        ...points,
        { x: points.at(-1).x, y: Math.min(height, points.at(-1).y + endPad) }
      ];
    } else {
      const first = points[0];
      const second = points[1];
      const last = points.at(-1);
      const before = points.at(-2);
      pathPoints = [
        { x: first.x - Math.sign(second.x - first.x || dir) * endPad, y: first.y },
        ...points,
        { x: last.x + Math.sign(last.x - before.x || -dir) * endPad, y: last.y }
      ];
    }

    const d = catmullRom(pathPoints);
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    track.setAttribute('d', d);
    path.setAttribute('d', d);
    glow.setAttribute('d', d);
    path.removeAttribute('pathLength');
    glow.removeAttribute('pathLength');
    pathLength = Math.max(1, path.getTotalLength());

    for (let i = 0; i <= SAMPLE_COUNT; i++) {
      const distance = pathLength * i / SAMPLE_COUNT;
      const point = path.getPointAtLength(distance);
      pathX[i] = point.x;
      pathY[i] = point.y;
    }

    path.setAttribute('stroke-dasharray', pathLength + ' ' + pathLength);
    glow.setAttribute('stroke-dasharray', pathLength + ' ' + pathLength);
    lastDashOffset = '';
    ordered = points.map(point => point.model);

    for (const point of points) {
      const model = point.model;
      model.pointX = point.x;
      model.pointY = point.y;
      model.nodeLength = 0;
      let closest = Infinity;
      for (let sample = 0; sample <= SAMPLE_COUNT; sample++) {
        const dx = pathX[sample] - point.x;
        const dy = pathY[sample] - point.y;
        const distance = dx * dx + dy * dy;
        if (distance < closest) {
          closest = distance;
          model.nodeLength = pathLength * sample / SAMPLE_COUNT;
        }
      }
      model.rope.style.height = clamp(point.cardWidth * .5, 50, 96) + 'px';

      if (mobile) {
        const endX = point.rect.left - stageRect.left + point.rect.width / 2;
        const endY = point.rect.top - stageRect.top + 8;
        const dx = endX - point.x;
        const ropeD = 'M ' + point.x + ' ' + point.y + ' C ' +
          (point.x + dx * .25) + ' ' + point.y + ', ' +
          (endX - Math.sign(dx || dir) * 18) + ' ' + endY + ', ' + endX + ' ' + endY;
        if (!model.mobileRope) {
          model.mobileRope = makeSvg('path', { class: 'skills-line-rope' });
          ropeLayer.append(model.mobileRope);
        }
        model.mobileRope.setAttribute('d', ropeD);
        model.mobileRope.style.stroke = model.color;
        model.mobileRope.style.transformOrigin = dx < 0 ? 'right center' : 'left center';
      } else if (model.mobileRope) {
        model.mobileRope.style.transform = 'scaleX(0)';
      }

      if (model.ring) {
        model.ring.setAttribute('cx', String(point.x));
        model.ring.setAttribute('cy', String(point.y));
      }
      if (model.pulse) {
        model.pulse.setAttribute('cx', String(point.x));
        model.pulse.setAttribute('cy', String(point.y));
      }
      if (model.core) {
        model.core.setAttribute('cx', String(point.x));
        model.core.setAttribute('cy', String(point.y));
      }
    }

    const head = getPoint(current);
    lastHeadX = head.x.toFixed(2);
    lastHeadY = head.y.toFixed(2);
    for (const circle of headCircles) {
      circle.setAttribute('cx', lastHeadX);
      circle.setAttribute('cy', lastHeadY);
    }
    paintLine(current);
  }

  /* #PERF-FIX — Cache section geometry only after visible layout/refresh, then derive rect-relative progress without hot-loop reads. */
  function cacheSectionGeometry() {
    if (getComputedStyle(section).contentVisibility === 'hidden') return false;
    const rect = section.getBoundingClientRect();
    if (rect.height <= 0) return false;
    cachedSectionTop = rect.top + window.scrollY;
    cachedSectionHeight = rect.height;
    cachedViewportHeight = Math.max(1, window.innerHeight);
    geometryCached = true;
    return true;
  }
  function updateDesktopTarget() {
    if (!geometryCached) return target;
    const rectTop = cachedSectionTop - window.scrollY;
    const scrollRange = Math.max(1, cachedSectionHeight - cachedViewportHeight);
    const s = clamp(-rectTop / scrollRange);
    target = clamp(s / CONFIG.endAt);
    return target;
  }
  /* #PERF-FIX — Mobile line progress is driven by each card's own viewport timeline. */
  function setMobileProgress(model, progress) {
    const order = ordered.indexOf(model);
    if (order < 0) return;
    const from = order ? ordered[order - 1].nodeLength / pathLength : 0;
    const to = model.nodeLength / pathLength;
    mobileProgresses[order] = from + (to - from) * clamp(progress);
  }
  function recomputeMobileTarget() {
    let next = 0;
    for (let i = 0; i < mobileProgresses.length; i++) next = Math.max(next, mobileProgresses[i] || 0);
    mobileTarget = next;
    target = mobileTarget;
    return target;
  }
  function syncMobileProgressesFromTriggers() {
    if (!mobile) return;
    for (let i = 0; i < mobileTriggers.length; i++) {
      setMobileProgress(ordered[i], mobileTriggers[i]?.progress || 0);
    }
    recomputeMobileTarget();
  }

  function getPoint(progress) {
    const scaled = clamp(progress) * SAMPLE_COUNT;
    const index = Math.min(SAMPLE_COUNT - 1, Math.floor(scaled));
    const fraction = scaled - index;
    return {
      x: pathX[index] + (pathX[index + 1] - pathX[index]) * fraction,
      y: pathY[index] + (pathY[index + 1] - pathY[index]) * fraction
    };
  }

  /* #PERF-FIX — No SVG path sampling, DOM queries, or unchanged attributes in the update loop. */
  function paintLine(progress) {
    const p = clamp(progress);
    const litLength = pathLength * p;
    const offset = pathLength - litLength;
    const offsetText = String(offset);
    if (offsetText !== lastDashOffset) {
      path.setAttribute('stroke-dashoffset', offsetText);
      glow.setAttribute('stroke-dashoffset', offsetText);
      lastDashOffset = offsetText;
    }
    const point = getPoint(p);
    if (p <= .001 && trail.length) {
      trail.length = 0;
      trailEls.forEach(circle => circle.setAttribute('opacity', '0'));
    }
    const headX = point.x.toFixed(2);
    const headY = point.y.toFixed(2);
    if (headX !== lastHeadX) {
      for (const circle of headCircles) circle.setAttribute('cx', headX);
      lastHeadX = headX;
    }
    if (headY !== lastHeadY) {
      for (const circle of headCircles) circle.setAttribute('cy', headY);
      lastHeadY = headY;
    }
    const opacity = p <= .001 || p >= .999 ? '0' : '1';
    if (lastHeadOpacity !== opacity) {
      headGroup.style.opacity = opacity;
      if (trailGroup) trailGroup.style.opacity = opacity;
      lastHeadOpacity = opacity;
    }
    if (!reduceQuery.matches && trailEls.length) {
      trail.unshift({ x: point.x, y: point.y });
      if (trail.length > maxTrail) trail.length = maxTrail;
      trailEls.forEach((circle, index) => {
        const pt = trail[index];
        if (!pt) { circle.setAttribute('opacity', '0'); return; }
        const ratio = 1 - index / maxTrail;
        circle.setAttribute('cx', pt.x.toFixed(2));
        circle.setAttribute('cy', pt.y.toFixed(2));
        circle.setAttribute('r', String(5 * ratio));
        circle.setAttribute('opacity', String(.5 * ratio));
      });
    }
    return litLength;
  }

  function setNodeLit(model, lit) {
    if (model.nodeLit === lit) return;
    model.nodeLit = lit;
    model.ring?.classList.toggle('is-lit', lit);
    model.core?.classList.toggle('is-lit', lit);
    if (model.ring) {
      model.ring.style.stroke = lit ? model.color : '';
      model.ring.style.fill = lit ? model.color : '';
    }
    if (model.core) model.core.style.fill = lit ? model.color : '';
  }
  function pulseRing(model) {
    model.pulseAge = 0;
    model.lastPulseTransform = '';
    model.lastPulseOpacity = '';
  }

  /* #PERF-FIX — Reuse a bounded spark pool; low-tier and reduced-motion modes skip bursts. */
  function createSparkPool() {
    if (sparkLayer || reduceQuery.matches) return;
    sparkLayer = document.createElement('div');
    sparkLayer.className = 'tech-spark-layer';
    sparkLayer.setAttribute('aria-hidden', 'true');
    stage.append(sparkLayer);
    const amount = models.length * 14;
    for (let i = 0; i < amount; i++) {
      const spark = document.createElement('i');
      spark.className = 'tech-spark' + (i % 14 % 4 === 3 ? ' is-white' : '');
      spark.style.opacity = '0';
      sparkLayer.append(spark);
      sparkPool.push(spark);
    }
  }
  function sparkBurst(model) {
    if (!sparkLayer || typeof sparkPool[0]?.animate !== 'function') return;
    const index = model.index;
    const base = index * 14;
    const count = 14;
    if (sparkBusyByModel[index]) {
      sparkGeneration[index]++;
      for (let i = 0; i < count; i++) sparkPool[base + i].getAnimations?.().forEach(animation => animation.cancel());
      sparkBusyByModel[index] = false;
      sparkBusy = Math.max(0, sparkBusy - 1);
    }
    sparkBusyByModel[index] = true;
    const generation = ++sparkGeneration[index];
    sparkBusy++;
    let complete = 0;
    for (let i = 0; i < count; i++) {
      const spark = sparkPool[base + i];
      const angle = Math.PI * 2 * i / count + (Math.random() - .5) * .24;
      const distance = 32 + Math.random() * 38;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      spark.style.left = model.pointX + 'px';
      spark.style.top = model.pointY + 'px';
      if (!spark.classList.contains('is-white')) spark.style.setProperty('--spark-color', model.color);
      spark.style.opacity = '1';
      const animation = spark.animate([
        { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 },
        { transform: 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) scale(.25)', opacity: 0 }
      ], { duration: 560, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      animation.finished.catch(() => {}).finally(() => {
        if (sparkGeneration[index] !== generation) return;
        spark.style.opacity = '0';
        if (++complete === count) {
          sparkBusyByModel[index] = false;
          sparkBusy = Math.max(0, sparkBusy - 1);
        }
      });
    }
  }
  function shineOnce(model) {
    if (!model.shine) {
      const band = document.createElement('span');
      band.className = 'tech-shine-band';
      band.setAttribute('aria-hidden', 'true');
      model.body.append(band);
      model.shine = band;
    }
    model.body.classList.remove('tech-shine');
    model.body.classList.add('tech-shine');
    model.shine.addEventListener('animationend', () => model.body.classList.remove('tech-shine'), { once: true });
  }
  function wakeBadge(model) {
    model.sleeping = false;
    model.card.classList.add('skills-line-moving');
    clearTimeout(model.layerTimer);
    model.layerTimer = 0;
  }
  function sleepBadge(model) {
    if (model.sleeping) return;
    model.sleeping = true;
    model.card.classList.remove('skills-line-moving');
    clearTimeout(model.layerTimer);
    model.layerTimer = setTimeout(() => {
      if (model.sleeping) model.swing.style.willChange = 'auto';
    }, 600);
  }
  function impulse(model, amount) {
    if (reduceQuery.matches) return;
    wakeBadge(model);
    model.w += amount;
  }
  function onLand(model) {
    model.landed = true;
    setNodeLit(model, true);
    if (mobile && !reduceQuery.matches && scrollVelocity > 0) navigator.vibrate?.(8);
    pulseRing(model);
    sparkBurst(model);
    shineOnce(model);
    impulse(model, idxSign(Number(model.card.dataset.i)) * 140);
  }
  function updateLanding(model, litLength) {
    if (!model.landed && litLength >= model.nodeLength - 1) onLand(model);
    else if (model.landed && litLength < model.nodeLength - pathLength * .035) {
      model.landed = false;
      setNodeLit(model, false);
      wakeBadge(model);
    }
  }

  function easeBack(t) {
    return 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  }
  function updateBadge(model, dt) {
    if (model.sleeping) return false;
    const priorA = model.a;
    const landing = model.landed ? 1 : -1;
    model.a = clamp(model.a + landing * dt / (landing > 0 ? 1.2 : .45));

    /* #PERF-FIX — Keep spring/damping active in both directions, including hover kicks before readiness. */
    const decay = Math.exp(-.18 * 2.1 * dt);
    model.w *= decay;
    model.w += (-2.1 * 2.1 * model.theta) * dt;
    model.theta = clamp(model.theta + model.w * dt, -12, 12);

    const t = model.a;
    const eased = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
    const y = (1 - easeBack(t)) * -200;
    const transform = 'translate3d(0,' + y.toFixed(2) + 'px,0) rotate(' + model.theta.toFixed(2) + 'deg)';
    if (transform !== model.lastSwing) {
      model.swing.style.willChange = 'transform';
      model.swing.style.transform = transform;
      model.lastSwing = transform;
    }
    const opacity = String(Math.min(1, t * 4));
    if (opacity !== model.lastOpacity) {
      model.swing.style.opacity = opacity;
      model.lastOpacity = opacity;
    }
    const ropeScale = clamp(t * 1.5);
    const ropeTransform = 'scaleY(' + ropeScale.toFixed(3) + ')';
    if (ropeTransform !== model.lastRope) {
      model.rope.style.transform = ropeTransform;
      model.lastRope = ropeTransform;
    }
    if (mobile && model.mobileRope) {
      const mobileTransform = 'scaleX(' + ropeScale.toFixed(3) + ')';
      if (mobileTransform !== model.lastMobileRope) {
        model.mobileRope.style.transform = mobileTransform;
        model.lastMobileRope = mobileTransform;
      }
    }
    if (!mobile) {
      const count = Math.round(model.value * eased);
      if (count !== model.shownCount) {
        model.counter.textContent = String(count);
        model.shownCount = count;
      }
      if (count < model.value) model.counter.classList.remove('is-count-done');
      else if (!model.counter.classList.contains('is-count-done')) model.counter.classList.add('is-count-done');
    } else if (!model.mobileRevealStarted && model.shownCount !== 0) {
      model.counter.textContent = '0';
      model.shownCount = 0;
    }
    const barScale = model.value / 100 * (mobile && model.mobileRevealStarted && model.card.classList.contains('is-visible') ? 1 : eased);
    const barValue = barScale.toFixed(4);
    if (!model.mobileCountAnimating && barValue !== model.lastBar) {
      model.bar.style.transform = 'scaleX(' + barValue + ')';
      model.lastBar = barValue;
    }
    model.card.classList.toggle('skills-line-landed', t >= 1);
    model.card.classList.toggle('skills-line-waiting', t < 1);

    if (model.pulseAge < 1) {
      model.pulseAge = Math.min(1, model.pulseAge + dt);
      const pulse = model.pulseAge;
      const pulseTransform = 'scale(' + (1 + 2.2 * pulse).toFixed(3) + ')';
      const pulseOpacity = String(.9 * (1 - pulse));
      if (pulseTransform !== model.lastPulseTransform) {
        model.pulse.style.transform = pulseTransform;
        model.lastPulseTransform = pulseTransform;
      }
      if (pulseOpacity !== model.lastPulseOpacity) {
        model.pulse.style.opacity = pulseOpacity;
        model.lastPulseOpacity = pulseOpacity;
      }
    }

    if (model.landed && model.a >= 1 && model.pulseAge >= 1 && Math.abs(model.theta) < .02 && Math.abs(model.w) < .05) {
      model.a = 1;
      model.theta = 0;
      model.w = 0;
      sleepBadge(model);
    } else if (!model.landed && model.a <= 0 && model.pulseAge >= 1 && Math.abs(model.theta) < .02 && Math.abs(model.w) < .05) {
      model.a = 0;
      model.theta = 0;
      model.w = 0;
      sleepBadge(model);
    }
    return model.a !== priorA || !model.sleeping;
  }

  function renderTitle(dt) {
    if (!titleRunning) return false;
    titleElapsed = Math.min(1.5, titleElapsed + dt);
    const ease = value => 1 - (1 - clamp(value)) ** 3;
    const tagOpacity = ease(titleElapsed / .7);
    if (titleTag) {
      const opacity = String(tagOpacity);
      const transform = 'translate3d(0,' + (14 * (1 - tagOpacity)).toFixed(2) + 'px,0)';
      if (titleTag.style.opacity !== opacity) titleTag.style.opacity = opacity;
      if (titleTag.style.transform !== transform) titleTag.style.transform = transform;
    }
    for (let i = 0; i < titleWords.length; i++) {
      const y = 110 * (1 - ease((titleElapsed - i * .025) / .9));
      const transform = 'translate3d(0,' + y.toFixed(2) + '%,0)';
      if (titleWords[i].style.transform !== transform) titleWords[i].style.transform = transform;
    }
    if (titleUnderline) {
      const scale = ease((titleElapsed - .35) / .55);
      const transform = 'scaleX(' + scale.toFixed(4) + ')';
      if (titleUnderline.style.transform !== transform) titleUnderline.style.transform = transform;
    }
    if (titleElapsed >= 1.5) titleRunning = false;
    return titleRunning;
  }

  function refreshReadiness() {
    let ready = models.length === 5;
    for (const model of models) {
      if (!model.landed || model.a < 1) { ready = false; break; }
    }
    if (allCardsRevealed && models.some(model => model.a < .5)) ready = false;
    setCardsReady(ready);
  }
  /* #PERF-FIX — Sleep only at an endpoint after scroll follow, pendulums, pulses, sparks and wind settle. */
  function allSettled() {
    if (Math.abs(target - current) >= CONFIG.epsilon || titleRunning || sparkBusy || windTimer) return false;
    const targetLitLength = pathLength * target;
    for (const model of models) {
      const endpoint = model.a <= .001 || model.a >= .999;
      const targetThreshold = model.landed ? model.nodeLength - pathLength * .035 : model.nodeLength - 1;
      const targetWouldLand = targetLitLength >= targetThreshold;
      /* #PERF-FIX — Never sleep before the smoothed tip catches a node crossed by the latest scroll target. */
      if (targetWouldLand !== model.landed) return false;
      if (!endpoint || !model.sleeping || Math.abs(model.theta) >= .02 || Math.abs(model.w) >= .05 || model.pulseAge < 1) return false;
    }
    return true;
  }
  function scheduleWind() {
    if (windTimer || windFiredForReady || reduceQuery.matches || lowTier || !sectionVisible) return;
    windTimer = setTimeout(() => {
      windTimer = 0;
      if (!models.every(model => model.landed && model.a >= 1)) return;
      windFiredForReady = true;
      for (const model of ordered) impulse(model, idxSign(Number(model.card.dataset.i)) * 70);
      wakeLoop();
    }, CONFIG.windEveryMs);
  }
  function clearWind() {
    clearTimeout(windTimer);
    windTimer = 0;
  }

  /* #PERF-FIX — Shared clock; the registry entry is removed as soon as the section settles. */
  function update(dt, now) {
    if (document.hidden || reduceQuery.matches) {
      stopLoop();
      return;
    }
    dt = Math.min(1 / 30, Math.max(0, dt));
    const follow = 1 - Math.pow(1 - CONFIG.follow, dt * 60);
    current += (target - current) * follow;
    const litLength = paintLine(current);

    for (const model of models) {
      updateLanding(model, litLength);
      updateBadge(model, dt);
    }

    renderTitle(dt);
    if (tiltDirty && activePointerBody && pointerRect) {
      tiltDirty = false;
      updateTilt(activePointerBody, pointerX, pointerY);
    }
    refreshReadiness();

    if (models.every(model => model.landed && model.a >= 1)) scheduleWind();
    else clearWind();

    if (!allSettled()) return;
    stopLoop();
  }
  let gsapLastTime = 0;
  function gsapFallbackTick() {
    const now = performance.now();
    const dt = gsapLastTime ? (now - gsapLastTime) / 1000 : 1 / 60;
    gsapLastTime = now;
    update(dt, now);
  }
  function wakeLoop() {
    if ((!sectionVisible && allSettled()) || document.hidden || reduceQuery.matches || disposed) return;
    if (loopActive) return;
    loopActive = true;
    if (loop?.add) removeUpdate = loop.add('tech-stack', update, { when: () => !document.hidden });
    else if (gsap) { gsapLastTime = 0; gsap.ticker.add(gsapFallbackTick); }
    else {
      loopActive = false;
      fallback();
    }
  }
  function stopLoop() {
    if (!loopActive) return;
    loopActive = false;
    if (removeUpdate) removeUpdate();
    removeUpdate = null;
    if (!loop?.add && gsap) { gsap.ticker.remove(gsapFallbackTick); gsapLastTime = 0; }
  }

  function prepareRun() {
    if (allCardsRevealed) setCardsReady(false);
    current = 0;
    target = mobile ? mobileTarget : 0;
    clearWind();
    for (const model of models) {
      model.a = 0;
      model.counter.classList.remove('is-count-done');
      model.mobileCountAnimating = false;
      model.landed = false;
      model.theta = 0;
      model.w = 0;
      model.pulseAge = 1;
      model.sleeping = false;
      model.nodeLit = null;
      if (!mobile || !model.mobileRevealStarted) model.shownCount = -1;
      model.lastBar = '';
      model.lastSwing = '';
      model.card.classList.add('skills-line-waiting');
      model.card.classList.remove('skills-line-landed');
      if (!mobile || !model.mobileRevealStarted) {
        model.counter.textContent = '0';
        model.shownCount = 0;
      }
      model.bar.style.transform = 'scaleX(0)';
      model.swing.style.transform = 'translate3d(0,-200px,0) rotate(0deg)';
      model.swing.style.opacity = '0';
      model.rope.style.transform = 'scaleY(0)';
      model.lastSwing = model.swing.style.transform;
      model.lastOpacity = '0';
      model.lastRope = 'scaleY(0)';
      model.lastMobileRope = '';
      setNodeLit(model, false);
    }
    lastDashOffset = '';
    paintLine(0);
  }

  function onScroll() {
    const now = performance.now();
    const y = window.scrollY;
    const elapsed = Math.max(.008, (now - lastScrollTime) / 1000);
    const delta = y - lastScrollY;
    scrollVelocity = delta / elapsed;
    if (!reduceQuery.matches) {
      scheduleVelocityTilt(delta);
    }
    lastScrollY = y;
    lastScrollTime = now;
    if (Math.abs(delta) > .1) mobileScrollSeen = true;
    if (mobile && mobileScrollSeen) queueMobileCardVisibility();
    if (!sectionVisible && allSettled() && !refreshPending) return;
    scrolling = true;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { scrolling = false; if (refreshPending) runScheduledRefresh(); }, 150);

    if (mobile) {
      syncMobileProgressesFromTriggers();
    } else {
      updateDesktopTarget();
    }
    if (sectionVisible && Math.abs(delta) > 1) {
      const impulseAmount = clamp(-scrollVelocity * .0035, -2.5, 2.5);
      for (const model of models) if (model.landed && model.a > 0) impulse(model, impulseAmount);
    }
    /* #PERF-FIX — Every scroll wakes a sleeping loop before another frame can be missed. */
    if (sectionVisible || !allSettled()) wakeLoop();
  }
  function applyStageActive(active) {
    section.classList.toggle('tech-stage-active', active);
    document.documentElement.classList.toggle('tech-stage-active', active);
    window.dispatchEvent(new CustomEvent('techcards:stage', { detail: { active } }));
  }
  function onEnter() {
    sectionVisible = true;
    applyStageActive(true);
    if (!motionPrepared) {
      prepareRun();
      motionPrepared = true;
    }
    if (mobile) {
      recomputeMobileTarget();
      setCardsReady(true);
      updateMobileCardVisibility();
    }
    else updateDesktopTarget();
    if (allCardsRevealed) showHint();
    titleRunning = !reduceQuery.matches && titleWords.length > 0;
    wakeLoop();
  }
  function onLeave() {
    sectionVisible = false;
    clearWind();
    if (mobile) recomputeMobileTarget();
    else updateDesktopTarget();
    applyStageActive(false);
    if (allSettled()) stopLoop();
    else wakeLoop();
  }

  function clearTrigger() {
    if (trigger) trigger.kill();
    trigger = null;
    for (const item of mobileTriggers) item.kill();
    mobileTriggers = [];
    mobileProgresses = [];
  }
  function createTrigger() {
    clearTrigger();
    sectionVisible = false;
    applyStageActive(false);
    const wasMobile = mobile;
    const wasStatic = staticFallback;
    mobile = mobileQuery.matches;
    document.documentElement.classList.toggle('tech-mobile', mobile);
    if (wasMobile !== mobile || wasStatic) {
      mobileActiveIndex = -1;
      mobileCarouselPosition = null;
      lastMobileScrollY = window.scrollY;
      mobileSwipeStart = null;
      clearTimeout(swipeTransitionTimer);
      swipeTransitionTimer = 0;
      grid.classList.remove('is-swiping');
      cards.forEach(card => card.classList.remove('is-visible'));
      if (!mobile) {
        for (const model of models) {
          if (model.mobileCountFrame) cancelAnimationFrame(model.mobileCountFrame);
          model.mobileCountFrame = 0;
        }
      }
    }
    if (reduceQuery.matches) {
      fallback();
      return;
    }
    staticFallback = false;
    section.classList.toggle('tech-mobile', mobile);
    section.classList.remove('tech-line-static');
    section.style.setProperty('--tech-scroll-length', CONFIG.scrollLengthVh + 'vh');
    if (mobile) {
      mobileProgresses = new Array(ordered.length).fill(1);
      recomputeMobileTarget();
    }
    if (!ST) {
      fallback();
      return;
    }
    cacheSectionGeometry();
    trigger = ST.create({
      trigger: section,
      /* #PERF-FIX — Compute the same rect-relative section progress; no offsetHeight read in the frame loop. */
      start: mobile ? 'top bottom' : 'top top',
      end: 'bottom bottom',
      onUpdate() {
        if (mobile) {
          recomputeMobileTarget();
          if (mobileScrollSeen) updateMobileCardVisibility();
        }
        else updateDesktopTarget();
        if (sectionVisible) wakeLoop();
      },
      onToggle(self) {
        if (self.isActive) onEnter();
        else onLeave();
      }
    });
    cacheSectionGeometry();
    if (mobile) syncMobileProgressesFromTriggers();
    else updateDesktopTarget();
    if (trigger.isActive) onEnter();
  }

  function scheduleRefresh(force = false) {
    refreshPending = true;
    refreshForce = refreshForce || force;
    /* #PERF-FIX — A resize/font/image refresh also wakes the loop before it can miss progress. */
    if (sectionVisible || !allSettled()) wakeLoop();
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      if (scrolling) return;
      runScheduledRefresh();
    }, 300);
  }
  function runScheduledRefresh() {
    if (!refreshPending || scrolling || disposed) return;
    refreshPending = false;
    const force = refreshForce;
    refreshForce = false;
    clearTimeout(refreshTimer);
    if (refreshFrame) cancelAnimationFrame(refreshFrame);
    refreshFrame = requestAnimationFrame(() => {
      refreshFrame = 0;
      try {
        const modeChanged = mobile !== mobileQuery.matches;
        if (force || modeChanged || Math.abs(innerWidth - lastWidth) >= 8) {
          lastWidth = innerWidth;
          lastHeight = innerHeight;
          buildGeometry();
        } else if (Math.abs(innerHeight - lastHeight) >= 120 && !mobile) {
          lastHeight = innerHeight;
          buildGeometry();
        }
        title = section.querySelector('.section-title');
        titleTag = section.querySelector('.section-tag-wrap');
        titleUnderline = section.querySelector('.section-header .title-bar');
        splitTitle();
        if (reduceQuery.matches) {
          fallback();
          if (ST) ST.refresh();
          return;
        }
        if (modeChanged || (staticFallback && ST)) createTrigger();
        if (ST) ST.refresh();
        cacheSectionGeometry();
        if (mobile) {
          syncMobileProgressesFromTriggers();
          if (mobileScrollSeen) updateMobileCardVisibility();
        } else updateDesktopTarget();
        if (sectionVisible || !allSettled()) wakeLoop();
      } catch (error) {
        console.warn('[tech assembly] static fallback', error?.message || error);
        fallback();
      }
    });
  }
  function onResize() {
    document.documentElement.classList.toggle('tech-mobile', mobileQuery.matches);
    const width = innerWidth;
    const height = innerHeight;
    const widthChanged = Math.abs(width - lastWidth) >= 8;
    const heightOnly = width === lastWidth && height !== lastHeight;
    /* #MOBILE-FIX — Refresh card and wire thresholds when mobile browser bars change viewport height. */
    if (mobileQuery.matches && heightOnly && !widthChanged) {
      lastHeight = height;
      scheduleRefresh(true);
      return;
    }
    scheduleRefresh(widthChanged || !mobileQuery.matches);
  }
  function onOrientationChange() {
    document.documentElement.classList.toggle('tech-mobile', mobileQuery.matches);
    scheduleRefresh(true);
  }
  function onVisualViewportResize() {
    if (mobileQuery.matches) scheduleRefresh(true);
  }

  function updateTilt(body, x, y) {
    if (!body || !hoverQuery.matches || lowTier) return;
    const ry = ((x - .5) * 10).toFixed(2);
    const rx = ((.5 - y) * 8).toFixed(2);
    const transform = 'perspective(700px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
    if (body.style.transform !== transform) body.style.transform = transform;
    body.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    body.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    body.style.setProperty('--go', '1');
  }
  /* #PERF-FIX — Tilt remains active before popup readiness; only the detail panel is gated. */
  grid.addEventListener('pointerover', event => {
    if (!hoverQuery.matches || lowTier) return;
    const body = event.target.closest?.('.bdg');
    if (!body || body === activePointerBody || body.contains(event.relatedTarget)) return;
    activePointerBody = body;
    pointerRect = body.getBoundingClientRect();
  }, { passive: true });
  grid.addEventListener('pointermove', event => {
    if (!activePointerBody || event.pointerType === 'touch' || !pointerRect) return;
    pointerX = clamp((event.clientX - pointerRect.left) / Math.max(1, pointerRect.width));
    pointerY = clamp((event.clientY - pointerRect.top) / Math.max(1, pointerRect.height));
    tiltDirty = true;
    wakeLoop();
  }, { passive: true });
  grid.addEventListener('pointerout', event => {
    const body = event.target.closest?.('.bdg');
    if (!body || !body.contains(event.relatedTarget)) return;
    body.style.transform = '';
    body.style.setProperty('--go', '0');
    if (activePointerBody === body) {
      activePointerBody = null;
      pointerRect = null;
    }
  }, { passive: true });
  grid.addEventListener('touchstart', onMobileSwipeStart, { passive: true });
  grid.addEventListener('touchend', onMobileSwipeEnd, { passive: true });
  grid.addEventListener('touchcancel', onMobileSwipeCancel, { passive: true });
  grid.addEventListener('click', event => {
    if (performance.now() > suppressSwipeClickUntil) return;
    event.preventDefault();
    event.stopPropagation();
    suppressSwipeClickUntil = 0;
  }, true);

  function createSparkPoolOnce() {
    createSparkPool();
  }

  /* #PERF-FIX — Badge tilt is applied only on the shared clock after delegated events cache pointer state. */
  function wakeShared() {
    wakeLoop();
  }

  /* #PERF-FIX — Ready/unready state stays owned by this module; popup module only reacts to events. */
  /* #PERF-FIX — Pendulum impulses remain live before popup readiness; only details are gated. */
  window.techPendulumImpulse = card => {
    const model = modelFor.get(card);
    if (!model) return;
    impulse(model, idxSign(Number(card.dataset.i)) * 70);
    wakeShared();
  };

  function fallback() {
    staticFallback = true;
    stopLoop();
    sectionVisible = false;
    applyStageActive(false);
    clearTrigger();
    clearWind();
    section.style.setProperty('--tech-scroll-length', 'auto');
    section.classList.add('tech-line-static');
    current = 1;
    target = 1;
    for (const model of models) {
      if (model.mobileCountFrame) cancelAnimationFrame(model.mobileCountFrame);
      model.mobileCountFrame = 0;
      model.mobileRevealStarted = true;
      model.mobileCountAnimating = false;
      model.counter.classList.add('is-count-done');
      model.card.classList.add('is-visible');
      model.a = 1;
      model.landed = true;
      model.theta = 0;
      model.w = 0;
      model.sleeping = true;
      model.card.classList.remove('skills-line-waiting', 'skills-line-moving');
      model.card.classList.add('skills-line-landed');
      model.counter.textContent = String(model.value);
      model.shownCount = model.value;
      model.bar.style.transform = 'scaleX(' + (model.value / 100) + ')';
      model.swing.style.transform = 'translate3d(0,0,0) rotate(0deg)';
      model.swing.style.opacity = '1';
      model.rope.style.transform = 'scaleY(1)';
      if (model.mobileRope) model.mobileRope.style.transform = 'scaleX(1)';
      setNodeLit(model, true);
    }
    paintLine(1);
    if (title?.dataset.techAssemblyText) {
      title.replaceChildren(document.createTextNode(title.dataset.techAssemblyText));
      title.dataset.techAssemblyText = '';
      titleWords = [];
    }
    section.classList.remove('tech-title-prepped');
    titleRunning = false;
    if (titleTag) { titleTag.style.opacity = ''; titleTag.style.transform = ''; }
    if (titleUnderline) titleUnderline.style.transform = '';
    setCardsReady(true);
  }

  /* #PERF-FIX — Refresh cached section rects after any ScrollTrigger refresh, never during animation ticks. */
  function handleScrollTriggerRefresh() {
    cacheSectionGeometry();
    if (mobile) {
      syncMobileProgressesFromTriggers();
      if (mobileScrollSeen) updateMobileCardVisibility();
    } else updateDesktopTarget();
    if (sectionVisible || !allSettled()) wakeLoop();
  }

  function handleLanguageMutation(records) {
    let geometryChanged = false;
    for (const record of records) {
      if (record.attributeName === 'lang' || record.attributeName === 'dir') geometryChanged = true;
    }
    if (geometryChanged) {
      title = section.querySelector('.section-title');
      splitTitle();
      scheduleRefresh(true);
    }
  }

  function setup() {
    if (gsap && ST) gsap.registerPlugin(ST);
    section.style.setProperty('--tech-scroll-length', CONFIG.scrollLengthVh + 'vh');
    section.classList.add('tech-assembly-ready');
    buildGeometry();
    splitTitle();
    createSparkPoolOnce();
    if ('IntersectionObserver' in window) {
      hintObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.target !== grid) continue;
          cardsInView = entry.isIntersecting && entry.intersectionRatio >= .2;
          if (cardsInView) showHint();
        }
      }, { threshold: .2 });
      hintObserver.observe(grid);
    } else cardsInView = true;
    if (ST?.addEventListener) ST.addEventListener('refresh', handleScrollTriggerRefresh);
    createTrigger();
    if (ST) ST.refresh();
    cacheSectionGeometry();
  }

  try {
    setup();
  } catch (error) {
    console.warn('[tech assembly] using static fallback', error?.message || error);
    fallback();
  }

  window.refreshTechAssembly = () => scheduleRefresh(true);
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onOrientationChange, { passive: true });
  window.visualViewport?.addEventListener('resize', onVisualViewportResize, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  const languageThemeObserver = new MutationObserver(handleLanguageMutation);
  languageThemeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['dir', 'lang']
  });
  document.fonts?.ready.then(() => scheduleRefresh(true)).catch(() => {});
  window.addEventListener('load', () => scheduleRefresh(true), { once: true });
  Promise.all(Array.from(document.images, image => image.decode?.().catch(() => Promise.resolve()) || Promise.resolve()))
    .then(() => scheduleRefresh(true));
  reduceQuery.addEventListener?.('change', () => scheduleRefresh(true));
  mobileQuery.addEventListener?.('change', () => {
    document.documentElement.classList.toggle('tech-mobile', mobileQuery.matches);
    scheduleRefresh(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (sectionVisible || !allSettled()) wakeShared();
  });
  window.addEventListener('pagehide', () => {
    disposed = true;
    stopLoop();
    clearWind();
    clearTimeout(refreshTimer);
    clearTimeout(idleTimer);
    cancelAnimationFrame(refreshFrame);
    cancelAnimationFrame(mobileRevealFrame);
    clearTimeout(hintTimer);
    clearTimeout(swipeTransitionTimer);
    window.removeEventListener('techcards:hint-hide', hideHint);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onOrientationChange);
    window.visualViewport?.removeEventListener('resize', onVisualViewportResize);
    window.removeEventListener('scroll', onScroll);
    for (const model of models) {
      clearTimeout(model.layerTimer);
      if (model.mobileCountFrame) cancelAnimationFrame(model.mobileCountFrame);
    }
    if (ST?.removeEventListener) ST.removeEventListener('refresh', handleScrollTriggerRefresh);
    languageThemeObserver.disconnect();
    hintObserver?.disconnect();
    if (trigger) trigger.kill();
    for (const item of mobileTriggers) item.kill();
  }, { once: true });
})();