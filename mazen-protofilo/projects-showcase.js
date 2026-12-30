/* #PROJECTS-SHOWCASE — Two-layer, interruptible one-project-at-a-time showcase. */
(() => {
  'use strict';
  /* #PROJECT-NUMBER-COLORS / Edit this palette; each visit gets a fresh Fisher–Yates assignment. */
  const NUMBER_COLOR_PALETTE = {
    Violet: { light: '#6d3df0', dark: '#9b6bff' },
    Orange: { light: '#ea580c', dark: '#ff8a1f' },
    Red: { light: '#dc2626', dark: '#ff4d4d' },
    Blue: { light: '#2563eb', dark: '#3d8bff' },
    Green: { light: '#059669', dark: '#2ef2a0' },
    Fuchsia: { light: '#c026d3', dark: '#e052ff' }
  };
  const NUMBER_COLOR_NAMES = Object.keys(NUMBER_COLOR_PALETTE);
  function createNumberColorAssignment() {
    const shuffled = [...NUMBER_COLOR_NAMES];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const assignment = shuffled.slice(0, 6);
    const finalChoices = NUMBER_COLOR_NAMES.filter(name => name !== assignment[5] && name !== assignment[0]);
    assignment.push(finalChoices[Math.floor(Math.random() * finalChoices.length)]);
    return assignment;
  }
  const NUMBER_COLOR_ASSIGNMENT = createNumberColorAssignment();
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  function activeColorTheme() {
    const root = document.documentElement;
    const theme = root.getAttribute('data-theme');
    if (theme === 'light' || theme === 'dark') return theme;
    if (root.classList.contains('light') || root.classList.contains('theme-light')) return 'light';
    if (root.classList.contains('dark') || root.classList.contains('theme-dark')) return 'dark';
    return systemDarkQuery.matches ? 'dark' : 'light';
  }
  function setNumberColor(element, color) {
    element.style.setProperty('--num-color', color);
  }
  function setAssignedNumberColor(element, index) {
    const theme = activeColorTheme();
    const colorName = NUMBER_COLOR_ASSIGNMENT[index];
    setNumberColor(element, NUMBER_COLOR_PALETTE[colorName][theme]);
  }
  const section = document.getElementById('projects');
  const grid = document.getElementById('projectsGrid');
  if (!section || !grid || grid.dataset.showcaseReady === 'true') return;
  const sourceCards = Array.from(grid.querySelectorAll(':scope > .project-card'));
  const titleBlock = section.querySelector(':scope > .container > .section-header');
  if (!sourceCards.length || !titleBlock) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const nativeTouchScroll = window.matchMedia('(any-pointer: coarse), (max-width: 768px)');
  const originalTabs = new WeakMap();
  const localizedCopies = [];
  const styleBaselines = new WeakMap();
  let target = -1;
  let activeLayer = null;
  let numberFillStart = 0;
  let numberFillDirection = 1;
  let numberFillSpan = .5;
  let renderFrame = 0;
  let scrollFrame = 0;
  let geometryFrame = 0;
  let pendingFocus = false;
  let wasPinned = false;
  let listening = false;
  let lenisStopped = false;
  let resizeObserver = null;
  let alive = true;
  let lastT = 0;
  let lastAbs = 0;
  let lastDirection = 0;
  let lastStepT = 0;
  /* #FIX — Hold scroll-derived state during one accepted project step. */
  let stepLock = false;
  let lockDestination = null;
  let stepLockTimer = 0;
  let stepLockVersion = 0;
  let stepUnlockHandler = null;
  let wheelCooldownUntil = 0;
  let touchStart = null;
  let touchUsed = false;

  const stage = document.createElement('div');
  stage.className = 'projects-showcase-stage';
  stage.setAttribute('role', 'region');
  stage.setAttribute('aria-roledescription', 'عرض متتابع للمشاريع');
  stage.setAttribute('aria-label', 'المشاريع');
  const composition = document.createElement('div');
  composition.className = 'projects-showcase-composition';
  const numberLayer = document.createElement('div');
  numberLayer.className = 'projects-showcase-number-layer';
  const panels = document.createElement('div');
  panels.className = 'projects-showcase-panels';
  const progress = document.createElement('nav');
  progress.className = 'projects-showcase-progress';
  progress.setAttribute('role', 'tablist');
  progress.setAttribute('aria-label', 'التنقل بين المشاريع');
  const counter = document.createElement('div');
  counter.className = 'projects-showcase-counter';
  counter.setAttribute('aria-hidden', 'true');
  counter.dir = 'ltr';
  const controls = document.createElement('div');
  controls.className = 'projects-showcase-controls';
  const store = document.createElement('div');
  store.className = 'projects-showcase-store';
  store.hidden = true;
  store.inert = true;
  store.setAttribute('aria-hidden', 'true');
  composition.append(numberLayer, panels);
  controls.append(progress, counter);
  stage.append(titleBlock, composition, controls, store);

  function language() { return document.documentElement.lang.toLowerCase().startsWith('ar') ? 'ar' : 'en'; }
  function currentTitle(card) {
    const title = card.querySelector('.project-title');
    const copy = title?.querySelector('.projects-showcase-copy');
    return copy?.getAttribute('aria-label') || copy?.textContent.trim() || title?.textContent.trim() || '';
  }
  function setDirection(element) {
    if (!element) return;
    element.dir = /[\u0600-\u06ff]/.test(element.textContent || '') ? 'rtl' : 'ltr';
  }
  function rebuildTextBlock(copy) {
    if (!copy || !copy.isConnected) return;
    const text = copy.textContent.trim();
    if (!text) return;
    const existing = copy.querySelector(':scope > .projects-showcase-text-inner');
    copy.setAttribute('aria-label', text);
    if (existing && existing.textContent === text) { setDirection(copy); return; }
    const inner = document.createElement('span');
    inner.className = 'projects-showcase-text-inner';
    inner.textContent = text;
    copy.replaceChildren(inner);
    setDirection(copy);
  }
  function maskLocalized(node) {
    if (!node) return null;
    const copy = document.createElement('span');
    copy.className = 'projects-showcase-copy';
    ['data-ar', 'data-en', 'data-i18n'].forEach(attribute => {
      if (node.hasAttribute(attribute)) {
        copy.setAttribute(attribute, node.getAttribute(attribute));
        node.removeAttribute(attribute);
      }
    });
    copy.textContent = node.textContent.trim();
    node.replaceChildren(copy);
    localizedCopies.push(copy);
    rebuildTextBlock(copy);
    return copy;
  }

  const pills = [];
  const layers = ['a', 'b'].map((slot, index) => {
    const panel = document.createElement('section');
    panel.className = 'projects-showcase-panel';
    panel.id = 'project-showcase-panel-' + slot;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('tabindex', '-1');
    panel.setAttribute('aria-live', 'polite');
    panel.setAttribute('aria-hidden', 'true');
    panel.inert = true;
    const number = document.createElement('div');
    number.className = 'projects-showcase-number';
    number.setAttribute('role', 'img');
    number.setAttribute('aria-hidden', 'true');
    number.innerHTML = '<span class="projects-number-glow"></span><span class="projects-number-ghost"></span><span class="projects-number-main"></span>';
    panels.append(panel);
    numberLayer.append(number);
    return { slot, panel, number, index: -1, version: 0, animations: new Set(), animatedElements: new Set() };
  });

  sourceCards.forEach((card, index) => {
    card.removeAttribute('data-reveal');
    card.classList.add('projects-showcase-card');
    card.dataset.showcaseIndex = String(index + 1);
    card.setAttribute('aria-live', 'polite');
    card.setAttribute('dir', 'ltr');
    store.append(card);

    const pill = document.createElement('button');
    const number = String(index + 1).padStart(2, '0');
    pill.className = 'projects-showcase-pill';
    pill.type = 'button';
    pill.id = 'project-showcase-tab-' + (index + 1);
    pill.setAttribute('role', 'tab');
    pill.setAttribute('aria-selected', 'false');
    pill.setAttribute('aria-label', (language() === 'ar' ? 'المشروع ' : 'Project ') + number + ' من ' + sourceCards.length + ': ' + currentTitle(card));
    pill.tabIndex = -1;
    pill.innerHTML = '<span aria-hidden="true"></span>';
    pill.addEventListener('click', () => setTarget(index, { source: 'pill' }));
    progress.append(pill);
    pills.push(pill);

    const status = card.querySelector('.status-pill');
    if (status) status.classList.add('projects-showcase-badge');
    const topAction = card.querySelector('.project-actions-top');
    if (topAction) topAction.classList.add('projects-showcase-top-action');
    card.querySelectorAll('.mini-badge').forEach(chip => chip.classList.add('projects-showcase-chip'));
    const title = card.querySelector('.project-title');
    const description = card.querySelector('.project-desc');
    if (title) { title.classList.add('projects-showcase-title'); maskLocalized(title); }
    if (description) { description.classList.add('projects-showcase-description'); maskLocalized(description); }
    const footer = card.querySelector('.project-footer');
    if (footer && !footer.querySelector('.projects-showcase-footer-inner')) {
      footer.classList.add('projects-showcase-footer');
      const inner = document.createElement('div');
      inner.className = 'projects-showcase-footer-inner';
      while (footer.firstChild) inner.append(footer.firstChild);
      footer.append(inner);
    }
    card.querySelectorAll('[data-ar][data-en]').forEach(setDirection);
  });

  function refreshPillLabels() {
    pills.forEach((pill, index) => {
      const number = String(index + 1).padStart(2, '0');
      const prefix = language() === 'ar' ? 'المشروع ' + number + ' من ' + sourceCards.length + ': ' : 'Project ' + number + ' of ' + sourceCards.length + ': ';
      pill.setAttribute('aria-label', prefix + currentTitle(sourceCards[index]));
    });
  }
  function refreshDirections() {
    titleBlock.dir = document.documentElement.dir || 'ltr';
    sourceCards.forEach(card => card.querySelectorAll('[data-ar][data-en], [data-i18n], .projects-showcase-copy').forEach(setDirection));
    refreshPillLabels();
  }
  function resizeText() { localizedCopies.forEach(rebuildTextBlock); }
  function syncControls() {
    const index = Math.max(0, target);
    counter.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(sourceCards.length).padStart(2, '0');
    pills.forEach((pill, i) => {
      const active = i === index;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-selected', String(active));
      pill.tabIndex = active ? 0 : -1;
    });
  }
  function restoreControls(card, active) {
    card.querySelectorAll('a, button, input, select, textarea, [tabindex]').forEach(control => {
      if (!originalTabs.has(control)) originalTabs.set(control, control.getAttribute('tabindex'));
      const saved = originalTabs.get(control);
      if (active) {
        if (saved === null) control.removeAttribute('tabindex');
        else control.setAttribute('tabindex', saved);
      } else control.setAttribute('tabindex', '-1');
    });
  }
  function baseline(element) {
    let value = styleBaselines.get(element);
    if (!value) {
      const computed = getComputedStyle(element);
      const properties = ['opacity', 'transform', 'filter'];
      value = {
        computed: Object.fromEntries(properties.map(property => [property, computed.getPropertyValue(property)])),
        inline: Object.fromEntries(properties.map(property => [property, { value: element.style.getPropertyValue(property), priority: element.style.getPropertyPriority(property) }]))
      };
      styleBaselines.set(element, value);
    }
    return value;
  }
  function restoreBaseline(element) {
    const saved = styleBaselines.get(element);
    if (!saved) return;
    Object.entries(saved.inline).forEach(([property, entry]) => {
      if (entry.value) element.style.setProperty(property, entry.value, entry.priority);
      else element.style.removeProperty(property);
    });
  }
  function restoreLayerStyles(layer) {
    layer.animatedElements.forEach(restoreBaseline);
    layer.animatedElements.clear();
    [layer.panel, layer.number, ...layer.number.children].forEach(restoreBaseline);
  }
  function cancelLayerAnimations(layer, commit = true) {
    Array.from(layer.animations).forEach(entry => {
      const { animation, element } = entry;
      if (commit && animation.playState !== 'finished') {
        try { animation.commitStyles(); }
        catch (_) {
          const computed = getComputedStyle(element);
          ['opacity', 'transform', 'filter'].forEach(property => element.style.setProperty(property, computed.getPropertyValue(property)));
        }
      }
      layer.animations.delete(entry);
      try { animation.cancel(); } catch (_) {}
    });
  }
  function runAnimation(layer, element, from, to, duration, delay = 0, onfinish = null, easing = 'cubic-bezier(.2,.9,.2,1)') {
    const saved = baseline(element);
    layer.animatedElements.add(element);
    const computed = getComputedStyle(element);
    const start = from || {
      opacity: computed.opacity,
      transform: computed.transform,
      filter: computed.filter
    };
    if (typeof element.animate !== 'function') {
      element.style.opacity = to.opacity;
      element.style.transform = to.transform;
      element.style.filter = to.filter;
      onfinish?.();
      return null;
    }
    const animation = element.animate([start, to], { duration, delay, easing, fill: 'both' });
    const entry = { animation, element };
    layer.animations.add(entry);
    animation.finished.then(() => {
      if (!layer.animations.has(entry)) return;
      layer.animations.delete(entry);
      animation.cancel();
      restoreBaseline(element);
      onfinish?.();
    }).catch(() => {});
    return animation;
  }
  function settleNumberDigits(root = document) {
    root.querySelectorAll('.projects-number-main').forEach(element => {
      const value = element.dataset.numberText;
      if (value !== undefined && element.textContent !== value) element.textContent = value;
    });
  }
  function setNumberDigits(element, nextText) {
    element.dataset.numberText = nextText;
    element.textContent = nextText;
  }
  function clearLayer(layer) {
    cancelLayerAnimations(layer, true);
    const oldCard = layer.index >= 0 ? sourceCards[layer.index] : null;
    layer.version++;
    if (oldCard && oldCard.parentElement === layer.panel) {
      restoreControls(oldCard, false);
      store.append(oldCard);
    }
    layer.panel.classList.remove('is-active', 'is-entering', 'is-leaving');
    layer.number.classList.remove('is-active');
    layer.number.setAttribute('aria-hidden', 'true');
    layer.panel.inert = true;
    layer.panel.setAttribute('aria-hidden', 'true');
    layer.panel.style.zIndex = '';
    layer.number.style.zIndex = '';
    restoreLayerStyles(layer);
    layer.index = -1;
  }
  function putProjectInLayer(layer, index) {
    const card = sourceCards[index];
    layer.panel.append(card);
    layer.index = index;
    const numberText = String(index + 1).padStart(2, '0');
    const numberLabel = language() === 'ar' ? 'المشروع ' + (index + 1) : 'Project ' + (index + 1);
    layer.number.setAttribute('aria-label', numberLabel);
    setAssignedNumberColor(layer.number, index);
    layer.number.querySelector('.projects-number-glow').textContent = numberText;
    layer.number.querySelector('.projects-number-ghost').textContent = numberText;
    setNumberDigits(layer.number.querySelector('.projects-number-main'), numberText);
    layer.panel.setAttribute('aria-labelledby', pills[index].id);
    return card;
  }
  function enteringFrame(transform, blur = 'blur(9px)') {
    return { opacity: '0', transform, filter: blur };
  }
  function finalFrame(element) {
    const saved = baseline(element).computed;
    return { opacity: '1', transform: saved.transform || 'none', filter: saved.filter === 'none' ? 'none' : saved.filter };
  }
  function animateNumber(layer) {
    layer.number.querySelector('.projects-number-main')?.style.setProperty('--p', '.15');
  }
  function animateCardContent(layer, card, fresh) {
    const reduced = reduceMotion.matches;
    const cardEnd = finalFrame(card);
    if (reduced) {
      cardEnd.filter = 'none';
      runAnimation(layer, card, fresh ? { opacity: '0', transform: cardEnd.transform, filter: 'none' } : null, cardEnd, 140);
      const reducedElements = [
        ...card.querySelectorAll('.projects-showcase-badge, .projects-showcase-top-action, .projects-showcase-chip'),
        card.querySelector('.projects-showcase-title .projects-showcase-text-inner'),
        card.querySelector('.projects-showcase-description .projects-showcase-text-inner'),
        card.querySelector('.projects-showcase-footer-inner')
      ].filter(Boolean);
      reducedElements.forEach(element => {
        const end = finalFrame(element); end.filter = 'none';
        runAnimation(layer, element, fresh ? { opacity: '0', transform: end.transform, filter: 'none' } : null, end, 140);
      });
      return;
    }
    runAnimation(layer, card, fresh ? enteringFrame('translateY(-34px) rotate(-1.4deg) scale(.985)', 'blur(9px)') : null, cardEnd, 500);
    const badgeAndAction = [...card.querySelectorAll('.projects-showcase-badge, .projects-showcase-top-action')];
    badgeAndAction.forEach(element => runAnimation(layer, element, fresh ? enteringFrame('translateY(-16px)', 'blur(2px)') : null, finalFrame(element), 450));
    card.querySelectorAll('.projects-showcase-chip').forEach((element, index) => {
      runAnimation(layer, element, fresh ? enteringFrame('translateY(-16px)', 'blur(2px)') : null, finalFrame(element), 450, 40 + index * 40);
    });
    const titleInner = card.querySelector('.projects-showcase-title .projects-showcase-text-inner');
    const descInner = card.querySelector('.projects-showcase-description .projects-showcase-text-inner');
    const footerInner = card.querySelector('.projects-showcase-footer-inner');
    if (titleInner) runAnimation(layer, titleInner, fresh ? enteringFrame('translateY(-110%)', 'none') : null, finalFrame(titleInner), 450, 90);
    if (descInner) runAnimation(layer, descInner, fresh ? enteringFrame('translateY(-110%)', 'none') : null, finalFrame(descInner), 450, 130);
    if (footerInner) runAnimation(layer, footerInner, fresh ? enteringFrame('translateY(-110%)', 'none') : null, finalFrame(footerInner), 450, 170);
  }
  function animateIncoming(layer, fresh, focusPanel) {
    const panel = layer.panel;
    const number = layer.number;
    panel.classList.remove('is-leaving');
    panel.classList.add('is-active');
    number.classList.add('is-active');
    number.setAttribute('aria-hidden', 'false');
    panel.inert = false;
    panel.setAttribute('aria-hidden', 'false');
    panel.style.zIndex = '3';
    number.style.zIndex = '3';
    setAssignedNumberColor(number, layer.index);
    runAnimation(layer, panel, fresh ? (reduceMotion.matches ? { opacity: '0', transform: 'none', filter: 'none' } : enteringFrame('translateY(-12px)', 'blur(7px)')) : null, { opacity: '1', transform: 'none', filter: 'none' }, reduceMotion.matches ? 140 : 500);
    animateNumber(layer);
    const card = sourceCards[layer.index];
    restoreControls(card, true);
    animateCardContent(layer, card, fresh);
    if (focusPanel) panel.focus({ preventScroll: true });
  }
  function animateOutgoing(layer) {
    if (!layer || layer.index < 0) return;
    const version = layer.version;
    settleNumberDigits(layer.number);
    layer.number.classList.remove('is-active');
    layer.number.setAttribute('aria-hidden', 'true');
    layer.panel.inert = true;
    restoreControls(sourceCards[layer.index], false);
    layer.panel.style.zIndex = '2';
    layer.number.style.zIndex = '2';
    const finish = () => {
      if (!alive || layer.version !== version || layer.index === target || layer === activeLayer) return;
      layer.panel.classList.remove('is-active');
      layer.number.classList.remove('is-active');
      layer.panel.setAttribute('aria-hidden', 'true');
      layer.panel.inert = true;
    };
    const reduced = reduceMotion.matches;
    const exit = reduced ? { opacity: '0', transform: 'none', filter: 'none' } : { opacity: '0', transform: 'translateY(24px)', filter: 'blur(3px)' };
    runAnimation(layer, layer.panel, null, exit, reduced ? 100 : 160, 0, finish, reduced ? 'ease-out' : 'cubic-bezier(.4,0,.8,.2)');
  }
  /* #FIX — Settle both number layers and update all controls in the same render frame as the panel swap. */
  function renderLatestTarget() {
    renderFrame = 0;
    if (!alive || target < 0) return;
    const wanted = target;
    if (activeLayer && activeLayer.index === wanted) {
      syncControls();
      if (pendingFocus) activeLayer.panel.focus({ preventScroll: true });
      pendingFocus = false;
      return;
    }
    const outgoing = activeLayer;
    layers.forEach(layer => {
      cancelLayerAnimations(layer, true);
      layer.version++;
      settleNumberDigits(layer.number);
    });
    let incoming = layers.find(layer => layer !== outgoing && layer.index === wanted) || null;
    let fresh = false;
    if (!incoming) {
      incoming = layers.find(layer => layer !== outgoing) || layers[0];
      clearLayer(incoming);
      putProjectInLayer(incoming, wanted);
      fresh = true;
    } else {
      const state = getComputedStyle(incoming.panel);
      fresh = !incoming.panel.classList.contains('is-active') || state.visibility === 'hidden' || Number(state.opacity) < .01;
    }
    if (outgoing && outgoing.index >= 0) animateOutgoing(outgoing);
    activeLayer = incoming;
    animateIncoming(incoming, fresh, pendingFocus);
    syncControls();
    pendingFocus = false;
  }
  function queueRender() {
    if (!renderFrame) renderFrame = requestAnimationFrame(renderLatestTarget);
  }
  /* #FIX — Lock scroll-derived updates before rendering a user-requested step. */
  function setTarget(next, options = {}) {
    next = Math.max(0, Math.min(sourceCards.length - 1, next));
    if (next === target) {
      if (options.focus) { pendingFocus = true; queueRender(); }
      return false;
    }
    if (stepLock && options.scroll !== false && !options.lockedStep) return false;
    const previous = target;
    target = next;
    if (options.focus) pendingFocus = true;
    if (options.scroll !== false) {
      stepLock = true;
      wheelCooldownUntil = performance.now() + 400;
      scrollToIndex(next);
    }
    let direction = Math.sign(next - previous) || numberFillDirection;
    if (options.scroll !== false && next === 0) direction = 1;
    else if (options.scroll !== false && next === sourceCards.length - 1) direction = -1;
    numberFillDirection = direction;
    numberFillStart = options.scroll !== false ? next : scrollProgressFromPosition();
    const boundary = direction > 0 ? Math.min(next + .5, sourceCards.length - 1) : Math.max(next - .5, 0);
    numberFillSpan = Math.max(.001, Math.abs(boundary - numberFillStart));
    if (renderFrame) cancelAnimationFrame(renderFrame);
    renderFrame = 0;
    renderLatestTarget();
    return true;
  }

  /* #FIX — Use instant native/Lenis scrolling and release the step lock at its destination, scrollend, or timeout. */
  function scrollToIndex(index) {
    const rect = grid.getBoundingClientRect();
    const stepHeight = stage.getBoundingClientRect().height || window.innerHeight;
    const top = window.scrollY + rect.top + stepHeight * index;
    const destination = Math.max(0, top);
    if (stepLock) {
      clearTimeout(stepLockTimer);
      if (stepUnlockHandler) window.removeEventListener('scrollend', stepUnlockHandler);
      const version = ++stepLockVersion;
      const unlock = () => {
        if (version !== stepLockVersion) return;
        stepLock = false;
        lockDestination = null;
        clearTimeout(stepLockTimer);
        stepLockTimer = 0;
        window.removeEventListener('scrollend', unlock);
        if (stepUnlockHandler === unlock) stepUnlockHandler = null;
      };
      lockDestination = destination;
      stepUnlockHandler = unlock;
      window.addEventListener('scrollend', unlock, { once: true });
      stepLockTimer = setTimeout(unlock, 600);
    }
    if (window.portfolioLenis && typeof window.portfolioLenis.scrollTo === 'function') {
      window.portfolioLenis.scrollTo(destination, { immediate: true, force: true });
    }
    window.scrollTo({ top: destination, behavior: 'instant' });
  }
  function currentPinned() {
    const rect = grid.getBoundingClientRect();
    const height = stage.getBoundingClientRect().height || window.innerHeight;
    return rect.top <= 1 && rect.bottom >= height - 1;
  }
  function scrollProgressFromPosition() {
    const rect = grid.getBoundingClientRect();
    const stepHeight = stage.getBoundingClientRect().height || window.innerHeight;
    return Math.max(0, Math.min(sourceCards.length - 1, -rect.top / Math.max(1, stepHeight)));
  }
  function rawStepFromScroll() {
    return Math.round(scrollProgressFromPosition());
  }
  function updateNumberFill() {
    if (!activeLayer || activeLayer.index < 0) return;
    const main = activeLayer.number.querySelector('.projects-number-main');
    if (!main) return;
    const distance = (scrollProgressFromPosition() - numberFillStart) * numberFillDirection;
    const local = Math.max(0, Math.min(1, distance / numberFillSpan));
    main.style.setProperty('--p', (0.15 + local * 0.85).toFixed(3));
  }
  function syncLenis() {
    const lenis = window.portfolioLenis;
    if (!lenis || typeof lenis.stop !== 'function' || typeof lenis.start !== 'function') return;
    if (currentPinned() && !lenisStopped) { lenis.stop(); lenisStopped = true; }
    else if (!currentPinned() && lenisStopped) { lenis.start(); lenisStopped = false; }
  }
  /* #FIX — Ignore intermediate scroll positions until the locked destination is reached or released. */
  function handleScroll() {
    scrollFrame = 0;
    if (!alive) return;
    if (stepLock) {
      if (lockDestination !== null && Math.abs(window.scrollY - lockDestination) <= 2) stepUnlockHandler?.();
      if (stepLock) return;
    }
    syncLenis();
    if (!currentPinned()) { wasPinned = false; return; }
    if (!wasPinned && target === 0) {
      wasPinned = true;
      if (grid.getBoundingClientRect().top < -2) scrollToIndex(0);
      return;
    }
    wasPinned = true;
    const raw = rawStepFromScroll();
    if (raw !== target) setTarget(raw, { scroll: false });
    updateNumberFill();
  }
  function queueScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(handleScroll); }
  function syncStageGeometry() {
    const navbar = document.getElementById('navbar');
    const navbarHeight = navbar?.getBoundingClientRect().height || navbar?.offsetHeight || 64;
    stage.style.setProperty('--projects-showcase-navbar-offset', (Math.ceil(navbarHeight) + 12) + 'px');
  }
  function queueGeometry() {
    if (geometryFrame) return;
    geometryFrame = requestAnimationFrame(() => {
      geometryFrame = 0;
      if (!alive) return;
      syncStageGeometry();
      const height = stage.getBoundingClientRect().height || window.innerHeight;
      const pinned = currentPinned();
      grid.style.height = Math.max(1, sourceCards.length) * height + 'px';
      resizeText();
      if (pinned && target >= 0) scrollToIndex(target);
      queueScroll();
    });
  }
  function onResize() { queueGeometry(); }
  function canMove(direction) { return target + direction >= 0 && target + direction < sourceCards.length; }
  function releaseScroll() {
    if (window.portfolioLenis && lenisStopped) { window.portfolioLenis.start(); lenisStopped = false; }
  }
  /* #FIX — One accepted wheel notch advances at most one project while its step is locked. */
  function handleWheel(event) {
    if (nativeTouchScroll.matches) return;
    if (!currentPinned()) { syncLenis(); lastT = 0; lastAbs = 0; lastDirection = 0; return; }
    const now = performance.now();
    if (stepLock || now < wheelCooldownUntil) {
      if (event.cancelable) event.preventDefault();
      return;
    }
    const amount = Math.abs(event.deltaY);
    if (amount < 4) return;
    const direction = event.deltaY > 0 ? 1 : -1;
    const gap = now - lastT;
    const grew = amount > lastAbs * 1.4 + 8;
    const reversed = lastDirection !== 0 && direction !== lastDirection;
    const fresh = gap > 80 || grew || reversed;
    lastT = now;
    lastAbs = amount;
    lastDirection = direction;
    if (!fresh) return;
    // Only growing pixel bursts need a short gesture filter; a separated mouse-wheel notch is never delayed.
    if (grew && gap <= 80 && !reversed && now - lastStepT < 120) return;
    if (!canMove(direction)) { releaseScroll(); return; }
    if (event.cancelable) event.preventDefault();
    lastStepT = now;
    stepLock = true;
    wheelCooldownUntil = now + 400;
    setTarget(target + direction, { lockedStep: true });
  }
  function handleKey(event) {
    if (!currentPinned() || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const previous = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key);
    const next = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(event.key);
    if (!previous && !next) return;
    const direction = next ? 1 : -1;
    if (!canMove(direction)) { releaseScroll(); return; }
    event.preventDefault();
    setTarget(target + direction, { focus: true });
  }
  function onTouchStart(event) {
    if (!currentPinned() || !event.touches?.length) { touchStart = null; return; }
    touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    touchUsed = false;
  }
  function onTouchMove(event) {
    if (!touchStart || touchUsed || !event.touches?.length || !currentPinned()) return;
    const dx = event.touches[0].clientX - touchStart.x;
    const dy = event.touches[0].clientY - touchStart.y;
    if (Math.abs(dy) < 50 || Math.abs(dy) < Math.abs(dx) * 1.15) return;
    const direction = dy < 0 ? 1 : -1;
    if (!canMove(direction)) return;
    touchUsed = true;
    if (event.cancelable) event.preventDefault();
    setTarget(target + direction);
  }
  function onTouchEnd() { touchStart = null; }
  function onVisibility() { if (document.hidden) { cancelAnimationFrame(scrollFrame); scrollFrame = 0; } else queueScroll(); }
  function syncTouchListeners() {
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchEnd);
    touchStart = null;
    if (!listening || nativeTouchScroll.matches) return;
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
  }
  function bindListeners() {
    if (listening) return;
    listening = true;
    stage.classList.add('is-in-view');
    queueGeometry();
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('scroll', queueScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    syncTouchListeners();
    document.addEventListener('visibilitychange', onVisibility);
    queueScroll();
  }
  function unbindListeners() {
    if (!listening) return;
    listening = false;
    stage.classList.remove('is-in-view');
    window.removeEventListener('wheel', handleWheel);
    window.removeEventListener('scroll', queueScroll);
    window.removeEventListener('resize', onResize);
    window.visualViewport?.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    syncTouchListeners();
    document.removeEventListener('visibilitychange', onVisibility);
    touchStart = null;
    releaseScroll();
  }
  function refreshNumberLabels() {
    layers.forEach(layer => {
      if (layer.index < 0) return;
      layer.number.setAttribute('aria-label', (language() === 'ar' ? 'المشروع ' : 'Project ') + (layer.index + 1));
    });
  }
  function refreshNumberTheme() {
    layers.forEach(layer => { if (layer.index >= 0) setAssignedNumberColor(layer.number, layer.index); });
  }
  function buildLiveLabels() { refreshPillLabels(); refreshDirections(); refreshNumberLabels(); }

  grid.replaceChildren(stage);
  grid.dataset.showcaseReady = 'true';
  grid.classList.add('projects-showcase-active');
  target = 0;
  putProjectInLayer(layers[0], 0);
  activeLayer = layers[0];
  syncStageGeometry();
  activeLayer.panel.classList.add('is-active');
  activeLayer.panel.inert = false;
  activeLayer.panel.setAttribute('aria-hidden', 'false');
  activeLayer.number.classList.add('is-active');
  restoreControls(sourceCards[0], true);
  syncControls();
  animateIncoming(activeLayer, true, false);

  const textObservers = localizedCopies.map(copy => {
    const observer = new MutationObserver(() => {
      rebuildTextBlock(copy);
      setDirection(copy);
      refreshPillLabels();
    });
    observer.observe(copy, { childList: true, characterData: true, subtree: true });
    return observer;
  });
  const langObserver = new MutationObserver(buildLiveLabels);
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
  const themeObserver = new MutationObserver(refreshNumberTheme);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
  systemDarkQuery.addEventListener?.('change', refreshNumberTheme);
  nativeTouchScroll.addEventListener?.('change', syncTouchListeners);
  const visibilityObserver = new IntersectionObserver(entries => {
    if (entries[0]?.isIntersecting) bindListeners();
    else unbindListeners();
  }, { threshold: 0.001 });
  visibilityObserver.observe(section);
  document.addEventListener('keydown', handleKey, true);
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(queueGeometry);
    resizeObserver.observe(stage);
    resizeObserver.observe(grid);
    const navbar = document.getElementById('navbar');
    if (navbar) resizeObserver.observe(navbar);
  }
  if (document.fonts?.ready) document.fonts.ready.then(() => { resizeText(); queueGeometry(); });
  window.addEventListener('pagehide', () => {
    alive = false;
    unbindListeners();
    visibilityObserver.disconnect();
    document.removeEventListener('keydown', handleKey, true);
    resizeObserver?.disconnect();
    langObserver.disconnect();
    reduceMotion.removeEventListener?.('change', handleReducedMotionChange);
    nativeTouchScroll.removeEventListener?.('change', syncTouchListeners);
    themeObserver.disconnect();
    systemDarkQuery.removeEventListener?.('change', refreshNumberTheme);
    textObservers.forEach(observer => observer.disconnect());
    layers.forEach(layer => cancelLayerAnimations(layer, true));
    cancelAnimationFrame(renderFrame);
    cancelAnimationFrame(scrollFrame);
    cancelAnimationFrame(geometryFrame);
  }, { once: true });

  grid.style.height = Math.max(1, sourceCards.length) * (stage.getBoundingClientRect().height || window.innerHeight) + 'px';
  refreshDirections();
  queueGeometry();
})();
