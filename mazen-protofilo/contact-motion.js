/* #CONTACT-MOTION / local cursor light for the contact bento */
(() => {
  'use strict';
  const section = document.querySelector('.contact-section');
  if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (!finePointer.matches) return;
  const targets = section.querySelectorAll('.bento-headline, .vector-contact-card, .engineered-form');
  let frame = 0;
  let lastEvent = null;
  const update = () => {
    frame = 0;
    if (!lastEvent) return;
    const event = lastEvent;
    lastEvent = null;
    const target = event.target.closest('.bento-headline, .vector-contact-card, .engineered-form');
    targets.forEach(panel => panel.classList.toggle('contact-motion-hot', panel === target));
    if (target) {
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--spot-x', (event.clientX - rect.left).toFixed(1) + 'px');
      target.style.setProperty('--spot-y', (event.clientY - rect.top).toFixed(1) + 'px');
    }
  };
  section.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    lastEvent = event;
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
  section.addEventListener('pointerleave', () => {
    targets.forEach(panel => panel.classList.remove('contact-motion-hot'));
  }, { passive: true });
})();
