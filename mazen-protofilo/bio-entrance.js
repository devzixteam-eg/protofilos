/* #BIO-ENTRANCE / Vanilla observer, replay hook, pointer glow, and interruptible code typing. */
(() => {
  'use strict';
  const section = document.getElementById('about');
  if (!section) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const glowCards = Array.from(section.querySelectorAll('.about-text-card, .ide-terminal-card'));
  const codePanel = section.querySelector('#ideTabArchitecture');
  let hasPlayed = false;
  let observer = null;
  let typingToken = 0;
  let typingTimer = 0;
  let codeStack = null;
  let originalCodePre = null;
  let sourceLines = [];

  function cssTimeMs(name, fallback) {
    const value = getComputedStyle(section).getPropertyValue(name).trim();
    if (!value) return fallback;
    const amount = parseFloat(value);
    if (!Number.isFinite(amount)) return fallback;
    return value.endsWith('ms') ? amount : amount * 1000;
  }
  function stopTyping() {
    typingToken++;
    clearTimeout(typingTimer);
    typingTimer = 0;
  }
  function makeCodeStack() {
    if (codeStack || !codePanel) return codeStack;
    const source = codePanel.querySelector('.code-block');
    const sourceCode = source?.querySelector('code');
    if (!source || !sourceCode) return null;
    originalCodePre = source;
    sourceLines = sourceCode.innerHTML.replace(/\r/g, '').split('\n');

    const wrapper = document.createElement('div');
    wrapper.className = 'bio-code-stack is-static';
    const ghost = source.cloneNode(true);
    ghost.classList.add('bio-code-ghost');
    const live = source.cloneNode(false);
    live.classList.add('bio-code-live');
    live.setAttribute('aria-hidden', 'true');
    const liveCode = sourceCode.cloneNode(false);
    live.append(liveCode);
    wrapper.append(ghost, live);
    source.replaceWith(wrapper);
    codeStack = { wrapper, ghost, live, liveCode };
    return codeStack;
  }
  function restoreOriginalCode() {
    stopTyping();
    if (codeStack && originalCodePre?.isConnected === false) codeStack.wrapper.replaceWith(originalCodePre);
    codeStack = null; sourceLines = [];
  }
  function prepareLiveCode() {
    const stack = makeCodeStack();
    if (!stack) return null;
    stack.wrapper.classList.remove('is-static');
    stack.wrapper.classList.add('is-typing');
    stack.ghost.setAttribute('aria-hidden', 'true');
    stack.live.removeAttribute('aria-hidden');
    stack.liveCode.replaceChildren();
    const firstLine = document.createElement('span');
    firstLine.className = 'bio-code-line';
    stack.liveCode.append(firstLine);
    moveCursor(firstLine);
    return stack;
  }
  function moveCursor(line) {
    const previous = codeStack?.liveCode.querySelector('.bio-code-cursor');
    previous?.remove();
    const cursor = document.createElement('i');
    cursor.className = 'bio-code-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    line.append(cursor);
  }
  function typeCode(token) {
    const stack = codeStack;
    if (!stack) return;
    const startDelay = cssTimeMs('--bio-code-delay', 1500);
    const lineDelay = cssTimeMs('--bio-code-line-stagger', 130);
    let index = 0;
    const typeNextLine = () => {
      if (token !== typingToken || !codeStack || stack !== codeStack) return;
      if (index >= sourceLines.length) return;
      const line = document.createElement('span');
      line.className = 'bio-code-line';
      line.innerHTML = sourceLines[index++];
      const current = stack.liveCode.querySelector('.bio-code-cursor');
      if (current) current.remove();
      stack.liveCode.append(line);
      moveCursor(line);
      if (index < sourceLines.length) typingTimer = setTimeout(typeNextLine, lineDelay);
    };
    typingTimer = setTimeout(typeNextLine, startDelay);
  }
  function playBioAnimation() {
    hasPlayed = true;
    observer?.disconnect(); observer = null;
    stopTyping();
    if (reduceMotion.matches) {
      section.classList.remove('play');
      restoreOriginalCode();
      return;
    }
    const stack = makeCodeStack();
    if (!stack) return;
    section.classList.remove('play');
    prepareLiveCode();
    void section.offsetWidth;
    section.classList.add('play');
    typeCode(typingToken);
  }
  window.playBioAnimation = playBioAnimation;

  glowCards.forEach(card => {
    const updateGlow = event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (event.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (event.clientY - rect.top) + 'px');
    };
    card.addEventListener('pointerenter', event => { updateGlow(event); card.classList.add('bio-glow-active'); });
    card.addEventListener('pointermove', updateGlow, { passive: true });
    card.addEventListener('pointerdown', event => { updateGlow(event); card.classList.add('bio-glow-active'); });
    card.addEventListener('pointerleave', () => card.classList.remove('bio-glow-active'));
    card.addEventListener('pointerup', () => { if (window.matchMedia('(hover: none)').matches) card.classList.remove('bio-glow-active'); });
    card.addEventListener('pointercancel', () => card.classList.remove('bio-glow-active'));
  });

  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      if (hasPlayed || !entries.some(entry => entry.isIntersecting)) return;
      playBioAnimation();
    }, { threshold: .3 });
    observer.observe(section);
  }
  reduceMotion.addEventListener?.('change', event => {
    if (event.matches) {
      section.classList.remove('play');
      restoreOriginalCode();
    }
  });
})();
