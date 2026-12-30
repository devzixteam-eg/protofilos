/* #STATUS-MODAL / one reusable popup for placeholder links */
(() => {
  'use strict';
  const modal = document.getElementById('statusModal');
  if (!modal) return;
  const card = modal.querySelector('.status-modal-card');
  const title = document.getElementById('statusModalTitle');
  const message = document.getElementById('statusModalMessage');
  const closeButton = modal.querySelector('.status-modal-close');
  const overlay = modal.querySelector('[data-modal-overlay]');
  const focusableSelector = 'button:not([disabled]), a[href]:not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';
  let opener = null;
  let currentKind = 'social';
  let open = false;
  let closeTimer = 0;
  let openFrame = 0;
  let savedScrollY = 0;
  let savedRootOverflow = '';
  let savedRootScrollBehavior = '';
  let savedBodyStyles = null;

  const copy = {
    social: {
      title: { ar: 'قريباً', en: 'Coming soon' },
      message: { ar: 'جاري التجهيز – سيتم إضافة الرابط لاحقاً', en: 'Coming soon – link will be added later' }
    },
    website: {
      title: { ar: 'الموقع قيد الإنشاء', en: 'Website under construction' },
      message: { ar: 'جاري الإنشاء حتى الرفع على devzix', en: 'Under construction – coming soon on devzix' }
    }
  };

  function language() {
    return document.documentElement.lang === 'en' ? 'en' : 'ar';
  }
  function updateCopy() {
    const lang = language();
    const entry = copy[currentKind] || copy.social;
    title.textContent = entry.title[lang];
    message.textContent = entry.message[lang];
    closeButton.setAttribute('aria-label', lang === 'ar' ? 'إغلاق النافذة' : 'Close dialog');
  }
  function lockPage() {
    savedScrollY = window.scrollY || window.pageYOffset || 0;
    savedRootOverflow = document.documentElement.style.overflow;
    savedRootScrollBehavior = document.documentElement.style.scrollBehavior;
    savedBodyStyles = {
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
      overflow: document.body.style.overflow
    };
    document.documentElement.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = '-' + savedScrollY + 'px';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }
  function unlockPage() {
    document.documentElement.style.overflow = savedRootOverflow;
    if (savedBodyStyles) {
      document.body.style.position = savedBodyStyles.position;
      document.body.style.top = savedBodyStyles.top;
      document.body.style.width = savedBodyStyles.width;
      document.body.style.overflow = savedBodyStyles.overflow;
    }
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, savedScrollY);
    document.documentElement.style.scrollBehavior = savedRootScrollBehavior;
    savedBodyStyles = null;
  }
  function openModal(trigger, kind) {
    clearTimeout(closeTimer);
    cancelAnimationFrame(openFrame);
    currentKind = kind === 'website' ? 'website' : 'social';
    opener = trigger;
    updateCopy();
    if (!open) lockPage();
    open = true;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    openFrame = requestAnimationFrame(() => {
      modal.classList.add('is-open');
      closeButton.focus({ preventScroll: true });
    });
  }
  function closeModal() {
    if (!open) return;
    open = false;
    cancelAnimationFrame(openFrame);
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    unlockPage();
    const returnTarget = opener;
    opener = null;
    closeTimer = window.setTimeout(() => {
      modal.hidden = true;
      returnTarget?.focus({ preventScroll: true });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260);
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest('.contact-socials a, .contact-visit, #shareBtn');
    if (trigger) {
      if (trigger.id === 'shareBtn') {
        event.preventDefault();
        openModal(trigger, 'social');
        return;
      }
      const href = (trigger.getAttribute('href') || '').trim();
      const hasPopup = trigger.hasAttribute('data-popup');
      const placeholder = !href || href === '#';
      /* A real URL without data-popup is intentionally allowed to navigate normally. */
      if (!hasPopup && !placeholder) return;
      event.preventDefault();
      const kind = trigger.dataset.popup || (trigger.classList.contains('contact-visit') ? 'website' : 'social');
      openModal(trigger, kind);
      return;
    }
    if (event.target === overlay || event.target.closest('[data-modal-close]')) closeModal();
  });

  document.addEventListener('keydown', event => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = Array.from(card.querySelectorAll(focusableSelector)).filter(el => el.getClientRects().length);
    if (!focusables.length) {
      event.preventDefault();
      card.focus({ preventScroll: true });
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !card.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !card.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });
  new MutationObserver(updateCopy).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
