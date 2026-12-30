/* #SITE-REDESIGN — scroll accents only; never touches the intro or site content. */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const setReady = () => document.body.classList.add('site-motion-ready');
  const intro = document.querySelector('.cinematic-intro');
  if (!intro) setReady();
  else {
    const introObserver = new MutationObserver(() => {
      if (!document.querySelector('.cinematic-intro')) {
        setReady();
        introObserver.disconnect();
      }
    });
    introObserver.observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener('visibilitychange', () => {
    document.body.classList.toggle('site-tab-hidden', document.hidden);
  });

  if (!('IntersectionObserver' in window) || reduce.matches) return;
  const sections = document.querySelectorAll('main > .section');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.dataset.designEntered = 'true';
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.06 });
  sections.forEach(section => observer.observe(section));
})();
