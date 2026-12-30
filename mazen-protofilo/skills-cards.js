/* #SKILL-POPUP / Existing hover and tap popup behavior; #TECH-LINE replaces only the entrance drop. */
(() => {
  'use strict';
  const section = document.getElementById('skills');
  const grid = document.getElementById('skillsGrid');
  const pop = document.getElementById('skillPop');
  if (!section || !grid || !pop) return;

  const badges = Array.from(grid.querySelectorAll('.lan'));
  const closeButton = document.getElementById('spClose');
  const titleNode = document.getElementById('spTitle');
  const levelNode = document.getElementById('spLv');
  const descriptionNode = document.getElementById('spDesc');
  const numberNode = document.getElementById('spNum');
  const arc = pop.querySelector('.sp-ring .f');
  if (!badges.length || !closeButton || !titleNode || !levelNode || !descriptionNode || !numberNode || !arc) return;

  /* #SKILL-POPUP-BORDER / preserve the original registered conic angle; static fallback only if unsupported. */
  let popAngleRegistered = false;
  try {
    if (!window.CSS || typeof CSS.registerProperty !== 'function') throw new Error('CSS angle registration unavailable');
    CSS.registerProperty({ name: '--pop-a', syntax: '<angle>', inherits: false, initialValue: '0deg' });
    popAngleRegistered = true;
  } catch (_) {
    popAngleRegistered = false;
  }
  document.documentElement.classList.toggle('skill-pop-static-ring', !popAngleRegistered);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  let cardsReady = window.techCardsReady === true;
  let lastFocusBadge = null;
  let selected = badges[0];
  let openBadge = null;
  let pinned = false;
  let modalOpen = false;
  let sectionInView = false;
  let pageVisible = !document.hidden;
  let hoverTimer = 0;
  let closeTimer = 0;
  let switchTimer = 0;
  let hideTimer = 0;
  let countFrame = 0;
  let positionFrame = 0;
  let lockScrollGutter = '';
  let lenisStoppedByPopup = false;

  const isModalDevice = () => !hoverQuery.matches || window.innerWidth < 768;
  const localized = element => window.portfolioI18n?.t(element?.getAttribute('data-i18n')) || '';
  const getData = badge => ({
    title: localized(badge.querySelector('.lan-title-source')),
    description: localized(badge.querySelector('.lan-desc-source')),
    level: localized(badge.querySelector('.rk')),
    value: Number(badge.dataset.value) || 0,
    color: getComputedStyle(badge).getPropertyValue('--c').trim() || '#2F6BFF'
  });

  function selectBadge(badge) {
    if (!badge) return;
    selected = badge;
    grid.setAttribute('aria-label', window.portfolioI18n?.t('aria.skillsGrid') || '');
    badges.forEach(item => {
      const active = item === badge;
      const itemLevel = item.querySelector('.rk');
      const name = item.querySelector('.bn')?.textContent.trim() || '';
      const value = Number(item.dataset.value) || 0;
      item.classList.toggle('act', active);
      item.setAttribute('aria-pressed', String(active));
      item.setAttribute('aria-label', name + ', ' + value + '%, ' + localized(itemLevel));
    });
  }

  function kick(badge) {
    if (reduceMotion) return;
    window.techPendulumImpulse?.(badge);
  }

  function animateRingAndNumber(value) {
    cancelAnimationFrame(countFrame);
    numberNode.textContent = reduceMotion ? value + '%' : '0%';
    arc.style.transition = 'none';
    arc.style.strokeDashoffset = '100';
    if (reduceMotion) {
      arc.style.strokeDashoffset = String(100 - value);
      return;
    }
    void arc.getBoundingClientRect();
    requestAnimationFrame(() => {
      arc.style.transition = 'stroke-dashoffset 700ms cubic-bezier(.22,1,.36,1)';
      arc.style.strokeDashoffset = String(100 - value);
    });
    const start = performance.now();
    const duration = 700;
    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      numberNode.textContent = Math.round(value * eased) + '%';
      if (progress < 1) countFrame = requestAnimationFrame(tick);
    };
    countFrame = requestAnimationFrame(tick);
  }

  function populate(badge) {
    const data = getData(badge);
    pop.style.setProperty('--skill-color', data.color);
    titleNode.textContent = data.title;
    levelNode.textContent = data.level;
    descriptionNode.textContent = data.description;
    animateRingAndNumber(data.value);
  }

  function updateDesktopPosition() {
    if (!openBadge || pop.hidden || modalOpen) return;
    const rect = openBadge.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const left = Math.max(12, Math.min(viewportWidth - width - 12, rect.left + rect.width / 2 - width / 2));
    const below = rect.bottom + 14;
    const above = rect.top - height - 14;
    let top;
    if (below + height <= viewportHeight - 12 && below >= 80) top = below;
    else if (above >= 80) top = above;
    else top = Math.max(80, Math.min(viewportHeight - height - 12, below));
    pop.style.setProperty('--pop-x', left + 'px');
    pop.style.setProperty('--pop-y', top + 'px');
  }

  function queuePosition() {
    if (!openBadge || modalOpen || positionFrame) return;
    positionFrame = requestAnimationFrame(() => {
      positionFrame = 0;
      updateDesktopPosition();
    });
  }

  function lockPage() {
    if (!modalOpen) return;
    lockScrollGutter = document.documentElement.style.scrollbarGutter;
    document.documentElement.style.scrollbarGutter = 'stable';
    document.documentElement.classList.add('skill-pop-lock');
    if (window.portfolioLenis && typeof window.portfolioLenis.stop === 'function') {
      window.portfolioLenis.stop();
      lenisStoppedByPopup = true;
    }
  }

  function unlockPage() {
    document.documentElement.classList.remove('skill-pop-lock');
    document.documentElement.style.scrollbarGutter = lockScrollGutter;
    lockScrollGutter = '';
    if (lenisStoppedByPopup && window.portfolioLenis && typeof window.portfolioLenis.start === 'function') {
      window.portfolioLenis.start();
    }
    lenisStoppedByPopup = false;
  }

  /* #PERF-FIX — The skills-line module owns the single readiness gate for every input path. */
  function openPopup(badge, pin = false) {
    if (!badge || !cardsReady || badge.getAttribute('aria-disabled') === 'true') return;
    lastFocusBadge = badge;
    window.dispatchEvent(new CustomEvent('techcards:hint-hide'));
    clearTimeout(hoverTimer);
    clearTimeout(closeTimer);
    clearTimeout(hideTimer);
    selectBadge(badge);
    const nextModal = isModalDevice();

    if (openBadge && !pop.hidden && openBadge !== badge) {
      if (modalOpen !== nextModal) {
        closePopup({ immediate: true });
        openPopup(badge, pin);
        return;
      }
      pinned = pinned || pin || nextModal;
      badges.forEach(item => item.setAttribute('aria-expanded', String(item === badge)));
      pop.classList.toggle('is-pinned', pinned);
      pop.classList.add('is-switching');
      clearTimeout(switchTimer);
      switchTimer = window.setTimeout(() => {
        openBadge = badge;
        populate(badge);
        if (!modalOpen) updateDesktopPosition();
        requestAnimationFrame(() => pop.classList.remove('is-switching'));
      }, reduceMotion ? 0 : 90);
      return;
    }

    if (openBadge === badge && !pop.hidden) {
      pinned = pinned || pin || nextModal;
      pop.classList.toggle('is-pinned', pinned);
      return;
    }

    openBadge = badge;
    pinned = pin || nextModal;
    modalOpen = nextModal;
    badges.forEach(item => item.setAttribute('aria-expanded', String(item === badge)));
    pop.classList.toggle('is-modal', modalOpen);
    pop.classList.toggle('is-pinned', pinned);
    pop.classList.remove('is-closing', 'is-switching', 'is-paused');
    pop.hidden = false;
    pop.setAttribute('aria-hidden', 'false');
    if (modalOpen) {
      pop.setAttribute('aria-modal', 'true');
      lockPage();
    } else {
      pop.removeAttribute('aria-modal');
    }
    populate(badge);
    if (!modalOpen) updateDesktopPosition();
    requestAnimationFrame(() => {
      if (!openBadge || pop.hidden) return;
      pop.classList.add('is-open');
      if (modalOpen) pop.focus({ preventScroll: true });
    });
  }

  function closePopup({ immediate = false, returnFocus = false } = {}) {
    clearTimeout(hoverTimer);
    clearTimeout(closeTimer);
    clearTimeout(switchTimer);
    if (pop.hidden || !openBadge) return;
    const wasModal = modalOpen;
    pinned = false;
    pop.classList.remove('is-open', 'is-pinned', 'is-switching');
    pop.classList.add('is-closing');
    pop.setAttribute('aria-hidden', 'true');
    pop.removeAttribute('aria-modal');
    if (wasModal) unlockPage();
    modalOpen = false;
    openBadge = null;
    badges.forEach(badge => badge.setAttribute('aria-expanded', 'false'));
    if (returnFocus && lastFocusBadge && cardsReady) {
      requestAnimationFrame(() => lastFocusBadge?.focus({ preventScroll: true }));
    }
    const finish = () => {
      pop.hidden = true;
      pop.classList.remove('is-closing', 'is-modal', 'is-paused');
      openBadge = null;
    };
    if (immediate || reduceMotion) finish();
    else hideTimer = window.setTimeout(finish, 190);
  }

  function scheduleClose() {
    clearTimeout(closeTimer);
    if (pinned || modalOpen) return;
    closeTimer = window.setTimeout(() => {
      const badgeHovered = openBadge?.matches(':hover');
      const popHovered = pop.matches(':hover');
      if (!badgeHovered && !popHovered && !pinned) closePopup();
    }, 220);
  }

  badges.forEach(badge => {
    badge.tabIndex = cardsReady ? 0 : -1;
    badge.setAttribute('aria-disabled', String(!cardsReady));
    badge.setAttribute('aria-expanded', 'false');
    /* #PERF-FIX — Pendulum kick is unconditional; readiness gates only the popup below. */
    badge.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      selectBadge(badge);
      kick(badge);
      if (!cardsReady || !hoverQuery.matches || window.innerWidth < 768 || pinned) return;
      clearTimeout(closeTimer);
      clearTimeout(hoverTimer);
      hoverTimer = window.setTimeout(() => openPopup(badge, false), 90);
    });
    badge.addEventListener('pointerleave', () => {
      if (!cardsReady) return;
      clearTimeout(hoverTimer);
      scheduleClose();
    });
    badge.addEventListener('click', event => {
      kick(badge);
      if (!cardsReady) { event.preventDefault(); return; }
      if (isModalDevice() && modalOpen && openBadge === badge) closePopup();
      else openPopup(badge, true);
    });
    badge.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (!cardsReady) { event.preventDefault(); return; }
      event.preventDefault();
      kick(badge);
      if (modalOpen && openBadge === badge) closePopup();
      else openPopup(badge, true);
    });
    badge.querySelector('.sw')?.addEventListener('animationend', event => {
      if (event.target !== event.currentTarget) return;
      if (event.animationName === 'kk') event.currentTarget.classList.remove('kick');
    });
  });

  pop.addEventListener('pointerenter', () => clearTimeout(closeTimer));
  pop.addEventListener('pointerleave', scheduleClose);
  closeButton.addEventListener('click', () => closePopup());
  pop.addEventListener('click', event => {
    if (modalOpen && event.target === pop) closePopup();
  });
  pop.addEventListener('keydown', event => {
    if (!modalOpen || event.key !== 'Tab') return;
    const focusables = Array.from(pop.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
      .filter(item => item.getClientRects().length);
    if (!focusables.length) { event.preventDefault(); pop.focus(); return; }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === pop)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });

  document.addEventListener('pointerdown', event => {
    if (pop.hidden || pop.contains(event.target) || badges.some(badge => badge.contains(event.target))) return;
    closePopup();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !pop.hidden) {
      event.preventDefault();
      closePopup({ returnFocus: true });
    }
  });
  document.addEventListener('click', event => {
    const anchor = event.target.closest?.('a[href^="#"]');
    if (anchor && !anchor.closest('#skillPop') && !pop.hidden) closePopup({ immediate: true });
  });
  window.addEventListener('hashchange', () => closePopup({ immediate: true }));
  window.addEventListener('pagehide', () => closePopup({ immediate: true }));
  window.addEventListener('resize', () => {
    if (!pop.hidden && modalOpen !== isModalDevice()) closePopup({ immediate: true });
    else queuePosition();
  }, { passive: true });
  window.addEventListener('scroll', queuePosition, { passive: true });
  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    pop.classList.toggle('is-paused', document.hidden);
    if (document.hidden && !pop.hidden) closePopup({ immediate: true });
    syncSwing();
  });

  /* #I18N-FIX / Called synchronously by the central setLanguage flow. */
  /* #PERF-FIX — Readiness events from skills-line.js control focusability and close on lift/reset. */
  function syncCardReadiness(ready) {
    cardsReady = Boolean(ready);
    section.dataset.cardsReady = String(cardsReady);
    badges.forEach(badge => {
      badge.tabIndex = cardsReady ? 0 : -1;
      badge.setAttribute('aria-disabled', String(!cardsReady));
      if (!cardsReady) badge.setAttribute('aria-expanded', 'false');
    });
    if (!cardsReady && !pop.hidden) closePopup({ immediate: true });
  }
  window.addEventListener('techcards:ready', () => syncCardReadiness(true));
  window.addEventListener('techcards:unready', () => syncCardReadiness(false));
  window.addEventListener('techcards:front', event => {
    const badge = event.detail?.card;
    if (badges.includes(badge)) selectBadge(badge);
  });
  syncCardReadiness(cardsReady);

  if (document.documentElement.classList.contains('tech-mobile')) {
    const frontBadge = badges.find(badge => badge.classList.contains('is-visible'));
    if (frontBadge) selectBadge(frontBadge);
  }
  window.refreshSkillsLanguage = () => {
    selectBadge(selected);
    if (!pop.hidden && openBadge) populate(openBadge);
  };
  window.refreshSkillsLanguage();

  function syncSwing() {
    const state = sectionInView && pageVisible && !reduceMotion ? 'running' : 'paused';
    badges.forEach(badge => {
      const swing = badge.querySelector('.sw');
      if (swing) swing.style.animationPlayState = state;
    });
  }

  if ('IntersectionObserver' in window) {
    const visibilityObserver = new IntersectionObserver(entries => {
      sectionInView = Boolean(entries[0]?.isIntersecting);
      syncSwing();
    }, { threshold: 0.02 });
    visibilityObserver.observe(section);
  } else {
    sectionInView = true;
  }
  syncSwing();

  // #TECH-LINE / Previous one-shot badge drop is removed; skills-line.js owns reversible drops.

})();
