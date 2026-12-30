/* ============ TABLE OF CONTENTS | فهرس الملف ============
   #NAVBAR                         › مصدر حالة التنقل والمؤشر | Navigation state and indicator
   #NAVBAR-ACTIVE                  › حالة الرابط النشط | Active link state
   #NAVBAR-INDICATOR               › قياس وتحريك المؤشر | Indicator measurement and motion
   #NAVBAR-CLICK-SCROLL            › التنقل عند النقر | Click-to-section scrolling
   #NAVBAR-SCROLL-SPY              › تحديد القسم الظاهر | Visible-section scroll spy
   #NAVBAR-MOBILE                  › قائمة الهاتف وإغلاقها | Mobile menu and dismissal
   #NAVBAR-REFRESH                 › تحديث القياس عند تغير الصفحة | Layout and language refresh
   #NAVBAR-INTERRUPT               › إيقاف القفل عند تدخل المستخدم | User-interrupt handling
   ======================================================== */
/* #NAVBAR › مؤشر التنقل ومصدر الحالة الوحيد | Navbar indicator and single source of truth. */
(() => {
  const header = document.getElementById('navbar');
  const list = document.getElementById('navMenu');
  const pill = document.getElementById('navIndicator');
  const wrapper = document.getElementById('mobile-menu');
  const toggle = document.getElementById('mobileToggle');
  const backdrop = document.getElementById('menuBackdrop');
  if (!header || !list || !pill || !wrapper || !toggle) return;

  const links = Array.from(list.querySelectorAll('.nav-link'));
  const sections = links
    .map(link => document.getElementById((link.getAttribute('href') || '').slice(1)))
    .filter(Boolean);
  const linkFor = id => links.find(link => link.getAttribute('href') === '#' + id);
  const firstId = sections[0]?.id || 'home';
  const lastId = sections[sections.length - 1]?.id || firstId;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeId = firstId;
  let isNavScrolling = false;
  let scrollTarget = null;
  let scrollLockToken = 0;
  let lockTimer = 0;
  let scrollFrame = 0;
  let indicatorAnimation = null;

  /* #NAVBAR-INDICATOR › موضع فيزيائي صحيح في RTL وLTR | Physical positioning works in RTL and LTR. */
  function moveIndicator(link, animate = true) {
    if (!link || !pill.isConnected) return;
    const linkBox = link.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    const x = linkBox.left - listBox.left;
    const y = linkBox.top - listBox.top + (list.scrollTop || 0);
    const width = linkBox.width;
    const height = linkBox.height;
    if (width <= 0 || height <= 0) return;
    const previous = pill.getBoundingClientRect();
    const hasPrevious = previous.width > 0 && previous.height > 0;
    if (indicatorAnimation) indicatorAnimation.cancel();
    pill.style.width = width + 'px';
    pill.style.height = height + 'px';
    const fromX = hasPrevious ? previous.left - listBox.left : x;
    const fromY = hasPrevious ? previous.top - listBox.top : y;
    const fromScaleX = hasPrevious ? previous.width / width : 1;
    const fromScaleY = hasPrevious ? previous.height / height : 1;
    const start = 'translate3d(' + fromX + 'px,' + fromY + 'px,0) scale(' + fromScaleX + ',' + fromScaleY + ')';
    const end = 'translate3d(' + x + 'px,' + y + 'px,0) scale(1,1)';
    pill.style.transformOrigin = 'top left';
    /* #HEADER-LINE / Reveal only after the active link has been measured and positioned. */
    pill.style.visibility = 'visible';
    if (!animate || reducedMotion) {
      pill.style.transform = end;
      return;
    }
    indicatorAnimation = pill.animate([{ transform: start }, { transform: end }], {
      duration: 350,
      easing: 'cubic-bezier(.22,1,.36,1)',
      fill: 'forwards'
    });
    indicatorAnimation.onfinish = () => {
      pill.style.transform = end;
      indicatorAnimation = null;
    };
  }

  /* #NAVBAR-ACTIVE › Class, aria-current, and indicator are always updated together. */
  function setActive(id, { animate = true } = {}) {
    const link = linkFor(id);
    if (!link) return false;
    activeId = id;
    links.forEach(item => {
      const active = item === link;
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
    moveIndicator(link, animate);
    return true;
  }

  /* #I18N-FIX / Re-measure nav geometry as part of the central language update. */
  window.refreshPortfolioNavigation = () => setActive(activeId, { animate: false });

  /* #HEADER-MOBILE / synchronize the animated panel, backdrop, focus, and scroll lock. */
  const mobileMenuQuery = window.matchMedia('(max-width: 900px)');
  function setMenuOpen(open, restoreFocus = false) {
    if (open && !mobileMenuQuery.matches) return;
    wrapper.classList.toggle('open', open);
    backdrop?.classList.toggle('open', open);
    wrapper.setAttribute('aria-hidden', String(!open && mobileMenuQuery.matches));
    toggle.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('mobile-menu-open', open);
    if (open) {
      requestAnimationFrame(() => {
        setActive(activeId, { animate: false });
        links[0]?.focus({ preventScroll: true });
      });
    } else if (restoreFocus && toggle.getClientRects().length) {
      toggle.focus({ preventScroll: true });
    }
  }
  function closeMenu(restoreFocus = true) {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    setMenuOpen(false, restoreFocus);
  }
  function syncMenuBreakpoint() {
    if (!mobileMenuQuery.matches) {
      if (toggle.getAttribute('aria-expanded') === 'true') setMenuOpen(false, false);
      wrapper.setAttribute('aria-hidden', 'false');
      backdrop?.classList.remove('open');
      document.documentElement.classList.remove('mobile-menu-open');
    } else {
      wrapper.setAttribute('aria-hidden', toggle.getAttribute('aria-expanded') !== 'true' ? 'true' : 'false');
    }
  }
  syncMenuBreakpoint();

  /* #NAVBAR-SCROLL-SPY › Select the last section above the viewport reference line. */
  function checkScrollSpy() {
    scrollFrame = 0;
    if (isNavScrolling || !sections.length) return;
    const scrollY = window.scrollY;
    const viewportBottom = scrollY + window.innerHeight;
    const documentBottom = document.documentElement.scrollHeight;
    let currentId = firstId;
    if (scrollY <= 2) {
      currentId = firstId;
    } else if (viewportBottom >= documentBottom - 2) {
      currentId = lastId;
    } else {
      const reference = scrollY + window.innerHeight * 0.35;
      for (const section of sections) {
        const sectionTop = section.getBoundingClientRect().top + scrollY;
        if (sectionTop <= reference) currentId = section.id;
        else break;
      }
    }
    if (currentId !== activeId) setActive(currentId);
  }

  /* #NAVBAR-SCROLL-SPY › Throttle manual scroll tracking to one check per frame. */
  function queueScrollSpy() {
    if (isNavScrolling || scrollFrame) return;
    scrollFrame = requestAnimationFrame(checkScrollSpy);
  }

  /* #NAVBAR-CLICK-SCROLL › Release the click lock and confirm the final visible section. */
  function releaseScrollLock(token = scrollLockToken) {
    if (!isNavScrolling || token !== scrollLockToken) return;
    isNavScrolling = false;
    scrollTarget = null;
    clearTimeout(lockTimer);
    lockTimer = 0;
    checkScrollSpy();
  }

  /* #NAVBAR-INTERRUPT › User wheel, touch, or scrolling keys cancel the click lock. */
  function interruptNavScroll() {
    if (isNavScrolling) releaseScrollLock();
  }

  /* #NAVBAR-CLICK-SCROLL › Clicks set active state before scrolling to the header offset. */
  links.forEach(link => {
    link.addEventListener('click', event => {
      if ((event.button !== 0 && event.detail !== 0) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = (link.getAttribute('href') || '').slice(1);
      const section = document.getElementById(id);
      if (!section) return;
      event.preventDefault();
      setActive(id);
      isNavScrolling = true;
      const token = ++scrollLockToken;
      closeMenu(true);
      history.replaceState(null, '', '#' + id);

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const requestedTop = section.getBoundingClientRect().top + window.scrollY - header.offsetHeight - 16;
      scrollTarget = Math.max(0, Math.min(maxScroll, requestedTop));
      clearTimeout(lockTimer);
      lockTimer = setTimeout(() => releaseScrollLock(token), 1400);

      const lenis = window.portfolioLenis;
      if (lenis) {
        lenis.scrollTo(scrollTarget, {
          duration: 1.2,
          easing: t => 1 - Math.pow(1 - t, 4),
          onComplete: () => releaseScrollLock(token)
        });
      } else {
        window.scrollTo({ top: scrollTarget, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      if (Math.abs(window.scrollY - scrollTarget) <= 2) releaseScrollLock();
    });
  });

  /* #HEADER-MOBILE / menu toggling, dismissal, keyboard, focus, and breakpoint changes. */
  toggle.addEventListener('click', event => {
    event.stopPropagation();
    setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true', true);
  });
  wrapper.addEventListener('pointerleave', () => {
    if (!isNavScrolling) setActive(activeId);
  });
  backdrop?.addEventListener('click', () => closeMenu(true));
  document.addEventListener('pointerdown', event => {
    if (toggle.getAttribute('aria-expanded') === 'true' &&
        !wrapper.contains(event.target) && !toggle.contains(event.target)) closeMenu(true);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      closeMenu(true);
    }
  });
  window.addEventListener('resize', syncMenuBreakpoint, { passive: true });
  mobileMenuQuery.addEventListener?.('change', syncMenuBreakpoint);
  document.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) interruptNavScroll();
  }, { passive: true });
  window.addEventListener('wheel', interruptNavScroll, { passive: true });
  window.addEventListener('touchstart', interruptNavScroll, { passive: true });

  /* #NAVBAR-SCROLL-SPY › Check the requested position before releasing the lock. */
  window.addEventListener('scroll', () => {
    if (isNavScrolling && scrollTarget !== null && Math.abs(window.scrollY - scrollTarget) <= 2) {
      releaseScrollLock();
      return;
    }
    queueScrollSpy();
  }, { passive: true });
  window.addEventListener('scrollend', () => {
    if (isNavScrolling && scrollTarget !== null && Math.abs(window.scrollY - scrollTarget) <= 2) releaseScrollLock();
  }, { passive: true });

  /* #NAVBAR-REFRESH › Re-measure via setActive after resize, language, theme, fonts, and intro. */
  const resizeObserver = new ResizeObserver(() => setActive(activeId, { animate: false }));
  resizeObserver.observe(list);
  links.forEach(link => resizeObserver.observe(link));
  window.addEventListener('resize', () => {
    setActive(activeId, { animate: false });
    queueScrollSpy();
  }, { passive: true });
  const layoutObserver = new MutationObserver(() => requestAnimationFrame(() => setActive(activeId, { animate: false })));
  layoutObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir', 'data-theme'] });
  const linkTextObserver = new MutationObserver(() => requestAnimationFrame(() => setActive(activeId, { animate: false })));
  linkTextObserver.observe(list, { subtree: true, childList: true, characterData: true });
  if (document.fonts?.ready) document.fonts.ready.then(() => setActive(activeId, { animate: false }));
  const introObserver = new MutationObserver(() => {
    if (!document.getElementById('cinematicIntro')) {
      setActive(activeId, { animate: false });
      queueScrollSpy();
      introObserver.disconnect();
    }
  });
  introObserver.observe(document.body, { childList: true });

  /* #NAVBAR-INDICATOR › Hover previews only; hover never changes active state or runs during scroll lock. */
  links.forEach(link => link.addEventListener('pointerenter', () => {
    if (!isNavScrolling) moveIndicator(link);
  }));

  setActive(firstId, { animate: false });
  if (!document.getElementById('cinematicIntro')) queueScrollSpy();
})();
