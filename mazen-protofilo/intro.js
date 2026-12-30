/* ============ TABLE OF CONTENTS | فهرس الملف ============
   #INTRO-CONFIG                       › قيم إعداد المقدمة | Intro configuration
   #INTRO-FUNCTION-SEEN                › دالة seen | Function seen
   #INTRO-FUNCTION-MARKSEEN            › دالة markSeen | Function markSeen
   #INTRO-FUNCTION-STARTPORTFOLIOSCROLL › دالة startPortfolioScroll | Function startPortfolioScroll
   #INTRO-LOCK                         › قفل واستعادة التمرير | Scroll lock and restore
   #INTRO-FUNCTION-STARTHERO           › دالة startHero | Function startHero
   #INTRO-CANVAS                       › تهيئة لوحة المقدمة | Intro canvas
   #INTRO-FUNCTION-CLEARPENDING        › دالة clearPending | Function clearPending
   #INTRO-CLEANUP                      › تنظيف موارد المقدمة | Intro cleanup
   #INTRO-FUNCTION-FINISHINTRO         › دالة finishIntro | Function finishIntro
   #INTRO-FUNCTION-FAILOPEN            › دالة failOpen | Function failOpen
   #INTRO-FUNCTION-ARMFAILOPEN         › دالة armFailOpen | Function armFailOpen
   #INTRO-FUNCTION-GUARDED             › دالة guarded | Function guarded
   #INTRO-ASSETS                       › تحميل الأصول | Asset loading
   #INTRO-EVENT-01                     › معالج حدث | Event handler
   #INTRO-EVENT-02                     › معالج حدث | Event handler
   #INTRO-TITLE                        › عنوان المقدمة | Intro title
   #INTRO-FUNCTION-SUBDIVIDE           › دالة subdivide | Function subdivide
   #INTRO-FUNCTION-MAKEBOLTPATH        › دالة makeBoltPath | Function makeBoltPath
   #INTRO-FUNCTION-ADDSTRIKE           › دالة addStrike | Function addStrike
   #INTRO-FUNCTION-STROKEBOLT          › دالة strokeBolt | Function strokeBolt
   #INTRO-FUNCTION-DRAWSCENE           › دالة drawScene | Function drawScene
   #INTRO-FUNCTION-STRIKEFLASH         › دالة strikeFlash | Function strikeFlash
   #INTRO-FUNCTION-CAMERASHAKE         › دالة cameraShake | Function cameraShake
   #INTRO-FUNCTION-SCHEDULESTRIKE      › دالة scheduleStrike | Function scheduleStrike
   #INTRO-LOADING                      › تحميل المقدمة | Intro loading
   #INTRO-FUNCTION-STARTLOADING         › دالة startLoading | Function startLoading
   #INTRO-FUNCTION-SETPERCENT          › دالة setPercent | Function setPercent
   #INTRO-FUNCTION-COMPLETEACTONE      › دالة completeActOne | Function completeActOne
   #INTRO-FUNCTION-ESCAPEHTML          › دالة escapeHTML | Function escapeHTML
   #INTRO-FUNCTION-HIGHLIGHTPYTHON     › دالة highlightPython | Function highlightPython
   #INTRO-CODE                         › تلوين وكتابة بايثون | Python highlighting and typing
   #INTRO-FUNCTION-TICK                › دالة tick | Function tick
   #INTRO-FUNCTION-SHOWRUNBUTTON       › دالة showRunButton | Function showRunButton
   #INTRO-CURSOR                       › مؤشر المقدمة | Intro cursor
   #INTRO-FUNCTION-ADDRIPPLE           › دالة addRipple | Function addRipple
   #INTRO-FUNCTION-STARTPROGRAM        › دالة startProgram | Function startProgram
   #INTRO-OUTPUT                       › إخراج البرنامج | Program output
   #INTRO-FUNCTION-ACCESSGRANTED       › دالة accessGranted | Function accessGranted
   #INTRO-EXIT                         › إنهاء المقدمة | Intro exit
   #INTRO-FUNCTION-REQUESTSKIP         › دالة requestSkip | Function requestSkip
   #INTRO-FUNCTION-ACTIVATEREDUCEDMOTION › دالة activateReducedMotion | Function activateReducedMotion
   #INTRO-FUNCTION-STARTACTONE         › دالة startActOne | Function startActOne
   #INTRO-FUNCTION-INIT                › دالة init | Function init
   #INTRO-EVENT-03                     › معالج حدث | Event handler
   #INTRO-EVENT-04                     › معالج حدث | Event handler
   #INTRO-EVENT-05                     › معالج حدث | Event handler
   #INTRO-EVENT-06                     › معالج حدث | Event handler
   #INTRO-EVENT-07                     › معالج حدث | Event handler
   #INTRO-EVENT-08                     › معالج حدث | Event handler
   #INTRO-EVENT-09                     › معالج حدث | Event handler
   #INTRO-EVENT-10                     › معالج حدث | Event handler
   #INTRO-EVENT-11                     › معالج حدث | Event handler
   ======================================================== */
/* Two-act lightning + Python intro. Isolated from the portfolio's own behavior. */
(() => {
  'use strict';

  /* #INTRO-ORDER › Type and run the code first, then reveal the lightning welcome scene. */
  /* #INTRO-CONFIG › قيم إعداد المقدمة | Intro configuration */
  const CONFIG = {
    loadDuration: 2000,
    strikeInterval: 1600,
    typeDuration: 2000,
    clickDelay: 600,
    outputSpeed: 8,
    enterDelay: 0,
    starCount: 60,
    accentLightning: '#4f8dff',
    mobileStarFactor: 0.5,
    branchCount: 3,
    mobileBranchCount: 2,
    minStrikeJitter: 400,
    codeStartDelay: 180,
    exitDuration: 0.66,
    editorExitDuration: 0.3,
    reducedFadeDuration: 0.8,
    failOpenDelay: 3500,
    sessionKey: 'mazen_two_act_intro_v3',
    sound: { enabled: true, volume: 0.5 }
  };

  const CODE = [
    'name = "Mazen Ahmed Bakr Badr"',
    'print(f"Hello, World! I\'m {name}.")',
    'print("Welcome to my universe.")'
  ].join('\n');

  const OUTPUT = [
    "Hello, World! I'm Mazen Ahmed Bakr Badr.",
    'Welcome to my universe.'
  ];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* #INTRO-FRAME / live only during a first-session intro. */
  let introFrame = null, introFrameGlow = null, frameHitTimer = 0;
  function createIntroFrame() {
    const template = $('#introFrameTemplate', overlay);
    if (!template || introFrame) return;
    overlay.append(template.content.cloneNode(true));
    introFrame = $('.intro-frame', overlay);
    introFrameGlow = $('.intro-frame-glow', overlay);
  }
  function flareIntroFrame(duration) {
    if (reduced || !introFrameGlow) return;
    clearTimeout(frameHitTimer);
    introFrameGlow.classList.add('hit');
    frameHitTimer = setTimeout(() => {
      introFrameGlow?.classList.remove('hit');
      frameHitTimer = 0;
    }, duration);
  }

  let overlay, actOne, actTwo, canvas, ctx, starCanvas, starCtx, flash, editor, profileFrame;
  let canvasController = null;
  let width = 0, height = 0, dpr = 1, stars = [], bolts = [], sparks = [];
  let canvasRAF = 0, canvasResizeRAF = 0, typingRAF = 0, outputRAF = 0, strikeTimer = 0, failTimer = 0, flashTimer = 0, flickerTimer = 0, shakeTimer = 0, pageLocked = false, exitTimeline = null;
  let loadingTween = null;
  let runCall = null, cursorTimeline = null, buttonTween = null;
  let originalOverflow = '', activeAct = 0, runStarted = false, exiting = false, finished = false, lightningTransitionStarted = false;
  let typedIndex = 0, currentOutput = null, controller = null, resizeObserver = null;
  let nextOutputAt = 0;
  let mobile = window.matchMedia('(max-width: 768px)').matches;

  /* #INTRO-AUDIO › برق من مقطع الصوت المرفق مع بقاء الخلفية المحيطة خافتة. */
  let audioContext = null, masterGain = null, compressor = null, ambientGain = null;
  let lightningBuffer = null, lightningLoadPromise = null;
  let audioNodes = new Set(), audioStopTimer = 0, ambientStopTimer = 0;
  let audioCheckTimer = 0, audioPromptTimer = 0, audioPromptDeadline = 0;
  let ambientNodes = [], unlockListeners = [], audioShuttingDown = false;
  let soundEnabled = CONFIG.sound.enabled && !reduced, audioUnlocked = false, audioBlocked = false;
  let catchupPlayed = false, audioUiBound = false, audioPreferenceLoaded = false;
  const audioToggle = () => $('#introSoundToggle');
  const soundPrompt = () => $('#introSoundPrompt');
  function setSoundUI() {
    const button = audioToggle();
    if (button) {
      button.setAttribute('aria-pressed', String(soundEnabled));
      button.setAttribute('aria-label', soundEnabled ? 'Mute intro sound' : 'Enable intro sound');
      button.querySelector('.sound-on')?.classList.toggle('is-hidden', !soundEnabled);
      button.querySelector('.sound-off')?.classList.toggle('is-hidden', soundEnabled);
    }
    try { sessionStorage.setItem('mazen_intro_sound', soundEnabled ? 'on' : 'off'); } catch (_) {}
  }
  function showSoundPrompt() {
    const prompt = soundPrompt();
    if (!prompt || !audioBlocked || audioUnlocked || audioShuttingDown || !soundEnabled || performance.now() > audioPromptDeadline) return;
    prompt.setAttribute('aria-hidden', 'false');
    prompt.classList.add('is-audio-prompt-visible');
  }
  function hideSoundPrompt() {
    const prompt = soundPrompt();
    prompt?.classList.remove('is-audio-prompt-visible');
    prompt?.setAttribute('aria-hidden', 'true');
  }
  function markAudioBlocked() {
    if (!soundEnabled || audioShuttingDown) return;
    if (audioBlocked) { showSoundPrompt(); return; }
    audioBlocked = true;
    audioPromptDeadline = performance.now() + 5000;
    showSoundPrompt();
    clearTimeout(audioPromptTimer);
    audioPromptTimer = window.setTimeout(() => { hideSoundPrompt(); audioPromptTimer = 0; }, 5000);
  }
  function trackAudio(node) { if (node) audioNodes.add(node); return node; }
  function disconnectNodes(nodes) {
    for (const node of nodes) {
      try { node.disconnect(); } catch (_) {}
      audioNodes.delete(node);
    }
  }
  function createAudioContext() {
    if (audioContext || audioShuttingDown) return audioContext;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      audioContext = new AudioCtor();
      masterGain = audioContext.createGain();
      compressor = audioContext.createDynamicsCompressor();
      masterGain.gain.value = soundEnabled ? CONFIG.sound.volume : 0;
      compressor.threshold.value = -12; compressor.knee.value = 18; compressor.ratio.value = 8;
      compressor.attack.value = 0.003; compressor.release.value = 0.24;
      masterGain.connect(compressor); compressor.connect(audioContext.destination);
      return audioContext;
    } catch (_) { audioContext = null; masterGain = compressor = null; return null; }
  }
  function preloadLightningBuffer(context = audioContext) {
    if (!context || lightningBuffer || lightningLoadPromise) return lightningLoadPromise;
    lightningLoadPromise = fetch(new URL('sfx/lightning.wav', document.baseURI))
      .then(response => { if (!response.ok) throw new Error('Lightning sound could not be loaded'); return response.arrayBuffer(); })
      .then(data => context.decodeAudioData(data))
      .then(buffer => { if (audioContext === context) lightningBuffer = buffer; return buffer; })
      .catch(error => { lightningLoadPromise = null; console.warn('[intro] lightning audio unavailable', error); return null; });
    return lightningLoadPromise;
  }
  function rampMaster(value, seconds = 0.12) {
    if (!audioContext || !masterGain || audioShuttingDown) return;
    try {
      const now = audioContext.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(value, now + seconds);
    } catch (_) {}
  }
  function noiseBuffer(context, brown = false, seconds = 2) {
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
    const data = buffer.getChannelData(0); let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = brown ? (last + 0.025 * white) / 1.025 : white;
      data[i] = brown ? last * 3.5 : white;
    }
    return buffer;
  }
  function startTransient(source, nodes, duration) {
    const c = audioContext;
    if (!c || !source) return;
    trackAudio(source);
    nodes.forEach(trackAudio);
    source.onended = () => disconnectNodes([source, ...nodes]);
    try { source.start(c.currentTime); source.stop(c.currentTime + duration + 0.03); } catch (_) { disconnectNodes([source, ...nodes]); }
  }
  function playLightningSample(finalStrike = false) {
    if (!soundEnabled || !audioContext || audioContext.state !== 'running' || !masterGain || !lightningBuffer || audioShuttingDown) return false;
    try {
      const c = audioContext, now = c.currentTime, duration = lightningBuffer.duration;
      const source = c.createBufferSource(), gain = c.createGain();
      const peak = finalStrike ? .72 : .58;
      source.buffer = lightningBuffer;
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + .035);
      gain.gain.setValueAtTime(peak, now + Math.max(.04, duration - .32));
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
      source.connect(gain); gain.connect(masterGain);
      startTransient(source, [gain], duration);
      return true;
    } catch (_) { return false; }
  }
  function playCatchupThunder() {
    if (!soundEnabled || !audioContext || audioContext.state !== 'running' || !masterGain || audioShuttingDown) return;
    playLightningSample(false);
  }
  function audioDidUnlock() {
    if (!audioContext || audioContext.state !== 'running') return false;
    const wasBlocked = audioBlocked;
    audioUnlocked = true; audioBlocked = false; removeUnlockListeners(); hideSoundPrompt();
    clearTimeout(audioPromptTimer); audioPromptTimer = 0;
    if (soundEnabled && activeAct === 2) {
      if (wasBlocked && !catchupPlayed) { catchupPlayed = true; playCatchupThunder(); }
      startAmbient();
    }
    return true;
  }
  function requestAudioResume() {
    const c = audioContext;
    if (!c || audioShuttingDown) return Promise.resolve(false);
    try {
      const result = c.resume();
      return Promise.resolve(result).then(() => audioDidUnlock()).catch(() => false);
    } catch (_) { return Promise.resolve(false); }
  }
  function removeUnlockListeners() {
    for (const item of unlockListeners) {
      try { window.removeEventListener(item.type, item.handler, true); } catch (_) {}
    }
    unlockListeners = [];
  }
  function onAudioGesture() {
    removeUnlockListeners();
    const wasBlocked = audioBlocked || (audioContext && audioContext.state !== 'running');
    requestAudioResume().then(unlocked => {
      if (!unlocked) return;
      hideSoundPrompt();
      if (wasBlocked && soundEnabled && !catchupPlayed) {
        catchupPlayed = true;
        playCatchupThunder();
      }
    });
  }
  function addUnlockListeners() {
    if (unlockListeners.length || audioShuttingDown || audioUnlocked || audioContext?.state === 'running') return;
    for (const type of ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click']) {
      const handler = onAudioGesture;
      unlockListeners.push({ type, handler });
      try { window.addEventListener(type, handler, { once: true, capture: true }); } catch (_) {}
    }
  }
  function playStrike(finalStrike = false) {
    if (!soundEnabled || !audioContext || !masterGain || finished || audioShuttingDown) return;
    if (audioContext.state !== 'running') { markAudioBlocked(); requestAudioResume(); return; }
    if (!lightningBuffer) { preloadLightningBuffer(audioContext); return; }
    playLightningSample(finalStrike);
  }
  function startAmbient() {
    const c = audioContext;
    if (!soundEnabled || !c || c.state !== 'running' || !masterGain || ambientGain || audioShuttingDown) return;
    try {
      const now = c.currentTime;
      ambientGain = trackAudio(c.createGain()); ambientGain.gain.setValueAtTime(.0001, now); ambientGain.gain.linearRampToValueAtTime(.024, now + .7); ambientGain.connect(masterGain);
      const hum = trackAudio(c.createOscillator()); hum.type = 'sine'; hum.frequency.value = 48;
      const humGain = trackAudio(c.createGain()); humGain.gain.value = .3; hum.connect(humGain); humGain.connect(ambientGain); hum.onended = () => disconnectNodes([hum, humGain]); hum.start();
      const noise = trackAudio(c.createBufferSource()); noise.buffer = noiseBuffer(c, false, 2); noise.loop = true;
      const filter = trackAudio(c.createBiquadFilter()); filter.type = 'lowpass'; filter.frequency.value = 240;
      const noiseGain = trackAudio(c.createGain()); noiseGain.gain.value = .08; noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(ambientGain); noise.onended = () => disconnectNodes([noise, filter, noiseGain]); noise.start();
      ambientNodes = [hum, humGain, noise, filter, noiseGain];
    } catch (_) {}
  }
  function fadeAmbient() {
    if (!audioContext || !ambientGain) return;
    const gain = ambientGain, nodes = ambientNodes.slice(), now = audioContext.currentTime;
    try { gain.gain.cancelScheduledValues(now); gain.gain.setValueAtTime(Math.max(.0001, gain.gain.value), now); gain.gain.linearRampToValueAtTime(.0001, now + .12); } catch (_) {}
    ambientNodes = []; ambientGain = null;
    clearTimeout(ambientStopTimer);
    ambientStopTimer = window.setTimeout(() => {
      for (const node of nodes) { try { if (node.stop) node.stop(); } catch (_) {} }
      disconnectNodes([gain, ...nodes]); ambientStopTimer = 0;
    }, 135);
  }
  function stopAudio() {
    if (audioShuttingDown) return;
    audioShuttingDown = true;
    removeUnlockListeners(); hideSoundPrompt();
    clearTimeout(audioCheckTimer); clearTimeout(audioPromptTimer); clearTimeout(ambientStopTimer);
    audioCheckTimer = audioPromptTimer = ambientStopTimer = 0;
    if (!audioContext) return;
    const c = audioContext, g = masterGain;
    try {
      if (g) {
        const now = c.currentTime;
        g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(Math.max(.0001, g.gain.value), now); g.gain.linearRampToValueAtTime(0, now + .12);
      }
    } catch (_) {}
    audioStopTimer = window.setTimeout(() => {
      for (const node of [...audioNodes]) { try { if (typeof node.stop === 'function') node.stop(); } catch (_) {} try { node.disconnect(); } catch (_) {} }
      audioNodes.clear(); ambientNodes = []; ambientGain = null;
      try { masterGain?.disconnect(); } catch (_) {}
      try { compressor?.disconnect(); } catch (_) {}
      try { const closing = c.close(); if (closing && closing.catch) closing.catch(() => {}); } catch (_) {}
      audioContext = masterGain = compressor = null; audioStopTimer = 0;
    }, 125);
  }
  function initIntroAudio() {
    if (!audioPreferenceLoaded) {
      audioPreferenceLoaded = true;
      try { const saved = sessionStorage.getItem('mazen_intro_sound'); if (saved === 'on') soundEnabled = true; if (saved === 'off') soundEnabled = false; } catch (_) {}
      if (reduced) soundEnabled = false;
    }
    setSoundUI();
    const button = audioToggle();
    if (!button || audioUiBound) return;
    audioUiBound = true;
    button.addEventListener('click', () => {
      soundEnabled = !soundEnabled; setSoundUI();
      if (soundEnabled) {
        createAudioContext();
        rampMaster(CONFIG.sound.volume, .12);
        requestAudioResume().then(unlocked => { if (unlocked && activeAct === 2) startAmbient(); });
        addUnlockListeners();
      } else { hideSoundPrompt(); fadeAmbient(); rampMaster(0, .12); }
    });
  }
  function startAudioEngineEarly() {
    initIntroAudio();
    if (seen() || reduced) return;
    const context = createAudioContext();
    if (!context) return;
    preloadLightningBuffer(context);
    addUnlockListeners();
    requestAudioResume();
    audioCheckTimer = window.setTimeout(() => {
      audioCheckTimer = 0;
      const active = !!(navigator.userActivation && navigator.userActivation.hasBeenActive);
      let policy = '';
      try {
        if (typeof navigator.getAutoplayPolicy === 'function') {
          policy = navigator.getAutoplayPolicy(context);
          if (!policy) policy = navigator.getAutoplayPolicy('audiocontext');
        }
      } catch (_) {}
      if (audioContext?.state === 'running') { audioDidUnlock(); return; }
      if (active || policy === 'allowed') {
        requestAudioResume().then(unlocked => { if (!unlocked) markAudioBlocked(); });
        return;
      }
      markAudioBlocked();
    }, 150);
  }
  /* #INTRO-AUDIO › start the single audio context immediately while the page script is evaluated. */
  startAudioEngineEarly();
  /* /#INTRO-AUDIO */

  /* #INTRO-FUNCTION-SEEN › دالة seen | Function seen */
  function seen() { try { return sessionStorage.getItem(CONFIG.sessionKey) === '1'; } catch (_) { return false; } }
  /* #INTRO-FUNCTION-MARKSEEN › دالة markSeen | Function markSeen */
  function markSeen() { try { sessionStorage.setItem(CONFIG.sessionKey, '1'); } catch (_) {} }
  /* #INTRO-FUNCTION-STARTPORTFOLIOSCROLL › دالة startPortfolioScroll | Function startPortfolioScroll */
  function startPortfolioScroll() {
    try { if (typeof window.startPortfolioScroll === 'function') window.startPortfolioScroll(); } catch (error) { console.warn('[intro] Lenis start skipped', error); }
  }
  /* #INTRO-LOCK › قفل واستعادة التمرير | Scroll lock and restore */
  function lockPage() {
    if (pageLocked) return;
    originalOverflow = document.body.style.overflow; pageLocked = true;
    document.body.style.overflow = 'hidden';
    document.documentElement.classList.add('intro-scroll-lock');
  }
  /* #INTRO-LOCK › قفل واستعادة التمرير | Scroll lock and restore */
  function unlockPage() {
    if (!pageLocked) return;
    document.body.style.overflow = originalOverflow; pageLocked = false;
    document.documentElement.classList.remove('intro-scroll-lock');
    startPortfolioScroll();
  }
  /* #INTRO-FUNCTION-STARTHERO › دالة startHero | Function startHero */
  function startHero(photoAlreadyRevealed) {
    try { if (typeof window.playPortfolioHeroIntro === 'function') window.playPortfolioHeroIntro(!!photoAlreadyRevealed); } catch (error) { console.warn('[intro] Hero entrance skipped', error); }
  }
  /* #INTRO-CANVAS › تهيئة لوحة المقدمة | Intro canvas */
  function stopCanvas(destroy = false) {
    cancelAnimationFrame(canvasRAF); cancelAnimationFrame(canvasResizeRAF); canvasRAF = canvasResizeRAF = 0;
    if (destroy) {
      if (ctx && canvas) ctx.clearRect(0, 0, width, height);
      if (canvas) { canvas.width = 0; canvas.height = 0; canvas.remove(); }
      if (starCanvas) { starCanvas.width = 0; starCanvas.height = 0; starCanvas.remove(); }
      canvas = null; ctx = null; starCanvas = null; starCtx = null;
      stars = []; bolts = []; sparks = [];
    }
  }
  /* #INTRO-FUNCTION-CLEARPENDING › دالة clearPending | Function clearPending */
  function clearPending() {
    clearTimeout(strikeTimer); clearTimeout(flashTimer); clearTimeout(flickerTimer); clearTimeout(shakeTimer);
    cancelAnimationFrame(typingRAF); cancelAnimationFrame(outputRAF);
    try { loadingTween?.kill(); } catch (_) {}
    loadingTween = null;
    try { runCall?.kill(); } catch (_) {}
    try { cursorTimeline?.kill(); } catch (_) {}
    try { buttonTween?.kill(); } catch (_) {}
    try { exitTimeline?.kill(); } catch (_) {}
    if (window.gsap && overlay) { try { gsap.killTweensOf([overlay, ...$$( '*', overlay)]); } catch (_) {} }
    runCall = cursorTimeline = buttonTween = exitTimeline = null; currentOutput = null;
  }
  /* #INTRO-CLEANUP › تنظيف موارد المقدمة | Intro cleanup */
  function cleanup() {
    /* #INTRO-FRAME / stop the flare when the intro is torn down. */
    clearTimeout(frameHitTimer); frameHitTimer = 0;
    introFrameGlow?.classList.remove('hit', 'is-active');
    clearPending(); stopCanvas(true);
    if (controller) { try { controller.abort(); } catch (_) {} controller = null; }
    if (canvasController) { try { canvasController.abort(); } catch (_) {} canvasController = null; }
    if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
    clearTimeout(failTimer); failTimer = 0;
    if (flash) flash.classList.remove('is-striking', 'is-final');
  }
  /* #INTRO-FUNCTION-FINISHINTRO › No photo morph: reveal the website through its existing hero hook. */
  function finishIntro() {
    if (finished) return;
    finished = true; exiting = false; activeAct = 0; stopAudio(); cleanup();
    unlockPage();
    if (overlay?.isConnected) { overlay.classList.add('is-removed'); overlay.remove(); }
    startHero(false);
  }
  /* #INTRO-FUNCTION-FAILOPEN › Fail open, unlock scrolling, and stop all intro audio. */
  function failOpen(error) {
    if (finished) return;
    if (error) console.error('[intro] fail-open', error);
    finished = true; exiting = false; activeAct = 0; stopAudio();
    cleanup(); unlockPage(); startPortfolioScroll();
    if (overlay?.isConnected) overlay.remove();
    startHero(false);
  }
  /* #INTRO-FUNCTION-ARMFAILOPEN › دالة armFailOpen | Function armFailOpen */
  function armFailOpen(error) {
    if (error) console.error('[intro] recovery timer armed', error);
    if (finished || failTimer) return;
    failTimer = setTimeout(() => failOpen(error), CONFIG.failOpenDelay);
  }
  /* #INTRO-FUNCTION-GUARDED › دالة guarded | Function guarded */
  function guarded(fn) { try { fn(); } catch (error) { armFailOpen(error); } }

  let titleDiagnosticsLogged = false;
  /* #INTRO-TITLE › عنوان المقدمة | Intro title */
  function logActOneTitle() {
    if (titleDiagnosticsLogged || !actOne) return;
    const line = $('.line-2', actOne);
    if (!line) return;
    const style = getComputedStyle(line);
    const rect = line.getBoundingClientRect();
    titleDiagnosticsLogged = true;
    console.log('[intro] line-2 visibility', {
      opacity: style.opacity,
      display: style.display,
      visibility: style.visibility,
      boundingBox: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
    });
  }

  /* #INTRO-TITLE › عنوان المقدمة | Intro title */
  function showActOneTitleFinal() {
    if (!actOne) return;
    const lines = $$('.line', actOne);
    lines.forEach(line => {
      line.style.opacity = '1';
      line.style.visibility = 'visible';
      line.style.removeProperty('transform');
    });
    if (window.gsap) {
      try { gsap.set(lines, { y: 0, opacity: 1, visibility: 'visible', clearProps: 'transform' }); } catch (_) {}
    }
    logActOneTitle();
  }

  /* #INTRO-TITLE › عنوان المقدمة | Intro title */
  function animateActOneTitle() {
    const line1 = $('.line-1', actOne);
    const line2 = $('.line-2', actOne);
    if (!line1 || !line2) return;
    if (reduced || !window.gsap) { showActOneTitleFinal(); return; }

    gsap.fromTo(line1, { y: 40, opacity: 0, visibility: 'visible' }, {
      y: 0, opacity: 1, visibility: 'visible', duration: 0.7,
      ease: 'power4.out', immediateRender: true, clearProps: 'transform'
    });
    gsap.fromTo(line2, { y: 40, opacity: 0, visibility: 'visible' }, {
      y: 0, opacity: 1, visibility: 'visible', duration: 0.6, delay: 0.25,
      ease: 'power4.out', immediateRender: true, clearProps: 'transform',
      onComplete: logActOneTitle
    });
  }

  /* #INTRO-CANVAS › تهيئة لوحة المقدمة | Intro canvas */
  function resizeCanvas() {
    if (!canvas || !ctx) return;
    mobile = window.matchMedia('(max-width: 768px)').matches;
    dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.5);
    width = window.innerWidth;
    height = window.visualViewport?.height || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!starCanvas) {
      starCanvas = $('#introStarsCanvas', overlay);
      starCtx = starCanvas?.getContext('2d', { alpha: true });
    }
    if (!starCanvas || !starCtx) return;
    starCanvas.width = canvas.width;
    starCanvas.height = canvas.height;
    starCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    starCtx.clearRect(0, 0, width, height);

    const count = mobile ? Math.round(CONFIG.starCount * CONFIG.mobileStarFactor) : CONFIG.starCount;
    stars = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.45 + Math.random() * 1.05,
      alpha: 0.22 + Math.random() * 0.62
    }));
    for (const star of stars) {
      starCtx.fillStyle = 'rgba(195,218,255,' + star.alpha.toFixed(2) + ')';
      starCtx.beginPath();
      starCtx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      starCtx.fill();
    }
  }

  /* #INTRO-FUNCTION-SUBDIVIDE › دالة subdivide | Function subdivide */
  function subdivide(a, b, displacement, depth, out) {
    if (depth <= 0) { out.push(b); return; }
    const midpoint = {
      x: (a.x + b.x) / 2 + (Math.random() - 0.5) * displacement,
      y: (a.y + b.y) / 2 + (Math.random() - 0.5) * displacement
    };
    subdivide(a, midpoint, displacement * 0.56, depth - 1, out);
    subdivide(midpoint, b, displacement * 0.56, depth - 1, out);
  }

  /* #INTRO-FUNCTION-MAKEBOLTPATH › دالة makeBoltPath | Function makeBoltPath */
  function makeBoltPath(points) {
    const path = new Path2D();
    points.forEach((point, index) => index ? path.lineTo(point.x, point.y) : path.moveTo(point.x, point.y));
    return path;
  }

  /* #INTRO-FUNCTION-ADDSTRIKE › دالة addStrike | Function addStrike */
  function addStrike(final = false, soundFinal = final) {
    if (!ctx) return;
    const clampPoint = point => ({
      x: Math.max(0, Math.min(width, point.x)),
      y: Math.max(0, Math.min(height, point.y))
    });
    const start = { x: width * (0.44 + Math.random() * 0.12), y: 0 };
    const end = clampPoint({
      x: start.x + (Math.random() - 0.5) * width * 0.24,
      y: height * (0.68 + Math.random() * 0.19)
    });
    const main = [start];
    subdivide(start, end, Math.min(width, height) * 0.12, 4, main);
    for (let i = 0; i < main.length; i++) main[i] = clampPoint(main[i]);
    bolts.push({ path: makeBoltPath(main), startedAt: performance.now(), main: true });

    const branchCount = mobile ? CONFIG.mobileBranchCount : CONFIG.branchCount;
    for (let branch = 0; branch < branchCount; branch++) {
      const idx = Math.floor((main.length - 1) * (0.18 + Math.random() * 0.7));
      const origin = main[idx];
      const tip = clampPoint({
        x: origin.x + (Math.random() - 0.5) * width * (mobile ? 0.14 : 0.28),
        y: origin.y + 30 + Math.random() * height * 0.16
      });
      const points = [origin];
      subdivide(origin, tip, Math.min(width, height) * 0.075, 3, points);
      for (let i = 0; i < points.length; i++) points[i] = clampPoint(points[i]);
      bolts.push({ path: makeBoltPath(points), startedAt: performance.now(), main: false });
    }

    const sparksCount = mobile ? 6 : 12;
    while (sparks.length + sparksCount > 20) sparks.shift();
    for (let n = 0; n < sparksCount; n++) {
      const point = main[Math.floor(Math.random() * main.length)];
      sparks.push({
        x: point.x, y: point.y,
        vx: (Math.random() - 0.5) * (final ? 7 : 5),
        vy: (Math.random() - 0.5) * 5 - 0.5,
        age: 0, life: 18 + Math.random() * 4,
        size: 0.7 + Math.random() * 1.5
      });
    }
    playStrike(soundFinal);
    strikeFlash(final);
    /* #INTRO-FRAME / flare the edge with the existing strike flash. */
    flareIntroFrame(160);
    if (!final) { cameraShake(); flickerTitle(); }
  }

  /* #INTRO-FUNCTION-STROKEBOLT › دالة strokeBolt | Function strokeBolt */
  function strokeBolt(path, color, lineWidth, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke(path);
    ctx.restore();
  }

  /* #INTRO-CANVAS › تهيئة لوحة المقدمة | Intro canvas */
  function scheduleCanvasResize() {
    if (canvasResizeRAF) return;
    canvasResizeRAF = requestAnimationFrame(() => {
      canvasResizeRAF = 0;
      resizeCanvas();
    });
  }

  /* #INTRO-FUNCTION-DRAWSCENE › دالة drawScene | Function drawScene */
  function drawScene(now, keepRunning = true) {
    if (!ctx || document.hidden) return;
    ctx.clearRect(0, 0, width, height);
    if (starCanvas) ctx.drawImage(starCanvas, 0, 0, width, height);

    for (let i = bolts.length - 1; i >= 0; i--) {
      const bolt = bolts[i];
      const alpha = Math.max(0, 1 - (now - bolt.startedAt) / 300);
      if (alpha <= 0) { bolts.splice(i, 1); continue; }
      const main = bolt.main;
      strokeBolt(bolt.path, 'rgba(38,104,255,0.24)', main ? (mobile ? 8 : 11) : 5, alpha);
      strokeBolt(bolt.path, 'rgba(73,145,255,0.72)', main ? (mobile ? 4 : 5) : 2.4, alpha);
      strokeBolt(bolt.path, 'rgba(232,245,255,0.96)', main ? 1.6 : 0.9, alpha);
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.045;
      spark.age++;
      const alpha = Math.max(0, 1 - spark.age / spark.life);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(140,195,255,0.9)';
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      ctx.fill();
      if (spark.age >= spark.life) sparks.splice(i, 1);
    }
    ctx.globalAlpha = 1;

    if (keepRunning && activeAct === 2 && !document.hidden) {
      canvasRAF = requestAnimationFrame(drawScene);
    }
  }
  /* #INTRO-FUNCTION-STRIKEFLASH › دالة strikeFlash | Function strikeFlash */
  function strikeFlash(final = false) {
    if (!flash) return; flash.classList.remove('is-striking', 'is-final'); void flash.offsetWidth;
    flash.classList.add(final ? 'is-final' : 'is-striking');
    clearTimeout(flashTimer); flashTimer = setTimeout(() => flash?.classList.remove('is-striking', 'is-final'), final ? 520 : 260);
  }
  /* #INTRO-FUNCTION-CAMERASHAKE › دالة cameraShake | Function cameraShake */
  function cameraShake() {
    const stage = $('#introActOneContent');
    if (!stage || mobile || reduced) return;
    stage.classList.remove('is-shaking');
    void stage.offsetWidth;
    stage.classList.add('is-shaking');
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => stage.classList.remove('is-shaking'), 160);
  }
  /* #INTRO-TITLE › عنوان المقدمة | Intro title */
  function flickerTitle() {
    const title = $('.intro-title', actOne); if (!title) return;
    title.classList.add('is-lightning-hit');
    clearTimeout(flickerTimer);
    flickerTimer = setTimeout(() => title.classList.remove('is-lightning-hit'), 120);
  }
  /* #INTRO-FUNCTION-SCHEDULESTRIKE › #INTRO-ORDER: strikes now belong to the second, lightning act. */
  function scheduleStrike() {
    clearTimeout(strikeTimer);
    if (activeAct !== 2 || exiting || finished) return;
    const delay = CONFIG.strikeInterval + Math.random() * CONFIG.minStrikeJitter;
    strikeTimer = setTimeout(() => {
      strikeTimer = 0;
      if (activeAct !== 2 || exiting || finished) return;
      addStrike(false, true);
      scheduleStrike();
    }, delay);
  }
  /* #INTRO-CANVAS › تهيئة لوحة المقدمة | Canvas setup */
  function startCanvas() {
    if (!ctx) return;
    resizeCanvas();
    if (canvas) canvas.style.opacity = '1';
    canvasRAF = requestAnimationFrame(drawScene);
  }
  /* #INTRO-LOADING › تحميل المقدمة | Intro loading */
  /* #INTRO-FUNCTION-STARTLOADING › دالة startLoading | Function startLoading */
  function startLoading() {
    const progress = { value: 0 };
    setPercent(0);
    loadingTween = gsap.to(progress, {
      value: 100,
      duration: CONFIG.loadDuration / 1000,
      ease: 'none',
      onUpdate: () => setPercent(Math.floor(progress.value)),
      onComplete: () => {
        loadingTween = null;
        setPercent(100);
        completeActOne();
      }
    });
  }
  /* #INTRO-FUNCTION-SETPERCENT › دالة setPercent | Function setPercent */
  function setPercent(percent) {
    const number = $('#introPercent'), fill = $('#introProgressFill'), bar = $('.intro-loading-track');
    if (number) number.textContent = String(percent).padStart(2, '0') + '%';
    if (fill) fill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, percent / 100)) + ')';
    bar?.setAttribute('aria-valuenow', String(percent));
  }
  /* #INTRO-FUNCTION-COMPLETEACTONE › #INTRO-ORDER: the lightning loading bar ends in the website exit. */
  function completeActOne() {
    if (activeAct !== 2 || exiting || finished) return;
    setPercent(100);
    $('.intro-loading-track')?.classList.add('intro-final-energy');
    exitIntro(false);
  }

  /* #INTRO-ORDER › Terminal completion flashes into the second (lightning) act once. */
  function transitionToLightning() {
    if (lightningTransitionStarted || activeAct !== 1 || exiting || finished) return;
    lightningTransitionStarted = true;
    clearTimeout(strikeTimer); strikeTimer = 0;
    activeAct = 2;
    overlay.classList.add('is-glitch', 'intro-lightning-active');
    actOne?.setAttribute('aria-hidden', 'false');
    actTwo?.setAttribute('aria-hidden', 'true');
    startCanvas();
    startAmbient();
    addStrike(true, true);
    scheduleStrike();

    const editorScene = actTwo;
    const fading = [editorScene, $('.intro-profile', editorScene)].filter(Boolean);
    const handoff = gsap.timeline({ onComplete: () => {
      if (finished || exiting) return;
      editorScene?.classList.remove('is-active');
      editorScene?.style.removeProperty('opacity');
      editorScene?.style.removeProperty('transform');
      overlay.classList.remove('is-glitch');
      animateActOneTitle();
      startLoading();
    }});
    handoff.to(fading, { opacity: 0, y: -8, duration: 0.3, ease: 'power3.out' }, 0);
  }

  /* #INTRO-FUNCTION-ESCAPEHTML › دالة escapeHTML | Function escapeHTML */
  function escapeHTML(text) {
    return text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }
  /* #INTRO-FUNCTION-HIGHLIGHTPYTHON › دالة highlightPython | Function highlightPython */
  function highlightPython(source) {
    const token = /(#[^\n]*|(?:[furbFURB]{1,2})?(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(?:import|class|def|return|print|self|time|as|if|else|for|in|True|False|None)\b|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_]\w*(?=\s*\())/g;
    let html = '', last = 0, match;
    while ((match = token.exec(source))) {
      html += escapeHTML(source.slice(last, match.index));
      const value = match[0]; let kind = 'intro-syn-function';
      if (value.startsWith('#')) kind = 'intro-syn-comment';
      else if (/^([furbFURB]{1,2})?["']/.test(value)) kind = 'intro-syn-string';
      else if (/^\d/.test(value)) kind = 'intro-syn-number';
      else if (/^(self)$/.test(value)) kind = 'intro-syn-self';
      else if (/^(import|class|def|return|print|time|as|if|else|for|in|True|False|None)$/.test(value)) kind = 'intro-syn-keyword';
      html += '<span class="' + kind + '">' + escapeHTML(value) + '</span>'; last = match.index + value.length;
    }
    return html + escapeHTML(source.slice(last));
  }
  /* #INTRO-CODE › تلوين وكتابة بايثون | Python highlighting and typing */
  function paintCode(source) {
    const code = $('#introCodeText'), gutter = $('#introLineNumbers'), scroller = $('.intro-code-scroll');
    if (!code || !gutter) return;
    code.innerHTML = highlightPython(source);
    const rows = Math.max(1, source.split('\n').length);
    gutter.textContent = Array.from({ length: rows }, (_, i) => i + 1).join('\n');
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  }
  /* #INTRO-CODE › تلوين وكتابة بايثون | Python highlighting and typing */
  function startCodeTyping() {
    const codeNode = $('#introCodeText');
    if (!codeNode) {
      armFailOpen(new Error('Python code target missing'));
      return;
    }

    const cumulativeWeights = [];
    let totalWeight = 0;
    for (const char of CODE) {
      totalWeight += char === '\n' ? 4 : 1;
      cumulativeWeights.push(totalWeight);
    }

    typedIndex = 0;
    let typingStartedAt = null;
    const waitUntil = performance.now() + CONFIG.codeStartDelay;

    /* #INTRO-FUNCTION-TICK › دالة tick | Function tick */
    function tick(now) {
      if (exiting || finished || activeAct !== 1) {
        typingRAF = 0;
        return;
      }

      if (now < waitUntil) {
        typingRAF = requestAnimationFrame(tick);
        return;
      }

      // Start the 2-second clock on the same frame that reveals character one.
      if (typingStartedAt === null) {
        typingStartedAt = now;
        typedIndex = 1;
        paintCode(CODE.slice(0, typedIndex));
      } else {
        const elapsed = Math.max(0, now - typingStartedAt);
        const progress = Math.min(1, elapsed / CONFIG.typeDuration);
        const weightedChars = Math.round(progress * totalWeight);
        let visibleChars = 0;

        while (visibleChars < cumulativeWeights.length &&
               cumulativeWeights[visibleChars] <= weightedChars) {
          visibleChars++;
        }

        visibleChars = Math.max(1, visibleChars);
        if (visibleChars !== typedIndex) {
          typedIndex = visibleChars;
          paintCode(CODE.slice(0, typedIndex));
        }

        if (progress >= 1) {
          typedIndex = CODE.length;
          paintCode(CODE);
          typingRAF = 0;
          showRunButton();
          return;
        }
      }

      typingRAF = requestAnimationFrame(tick);
    }

    typingRAF = requestAnimationFrame(tick);
  }

  /* #INTRO-FUNCTION-SHOWRUNBUTTON › دالة showRunButton | Function showRunButton */
  function showRunButton() {
    const button = $('#introRun'); if (!button || exiting || finished) return;
    button.disabled = false;
    button.setAttribute('aria-busy', 'false');
    button.classList.add('is-ready');
    buttonTween = gsap.fromTo(button, { scale: 0.45, opacity: 0, rotation: -5 }, {
      scale: 1, opacity: 1, rotation: 0, duration: 0.54, ease: 'back.out(1.7)',
      onComplete: () => { if (!runStarted && !exiting) runCall = gsap.delayedCall(CONFIG.clickDelay / 1000, animateCursorClick); }
    });
  }
  /* #INTRO-CURSOR › مؤشر المقدمة | Intro cursor */
  function animateCursorClick() {
    const button = $('#introRun'), cursor = $('#introFakeCursor'), root = overlay?.getBoundingClientRect();
    if (!button || !cursor || !root || exiting || finished) return;
    const start = { x: root.right - 34, y: root.top + 44 };
    const getTarget = () => {
      const rect = button.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - 3, y: rect.top + rect.height / 2 - 3 };
    };
    const progress = { value: 0 };
    gsap.set(cursor, { x: start.x, y: start.y, opacity: 1, scale: 1, transformOrigin: '10% 8%' });
    cursorTimeline = gsap.timeline({ onComplete: () => { cursorTimeline = null; if (!exiting && !finished) button.click(); } });
    cursorTimeline.to(progress, { value: 1, duration: 0.46, ease: 'power4.out', onUpdate: () => {
      const t = progress.value, inv = 1 - t, end = getTarget();
      const control = { x: (start.x + end.x) / 2 + (start.x < end.x ? -48 : 48), y: Math.min(start.y, end.y) - 58 };
      const x = inv * inv * start.x + 2 * inv * t * control.x + t * t * end.x;
      const y = inv * inv * start.y + 2 * inv * t * control.y + t * t * end.y;
      gsap.set(cursor, { x, y });
    }}).add(() => button.classList.add('is-pointed'))
      .to(cursor, { scale: 0.85, duration: 0.08, ease: 'power4.out' })
      .to(button, { scale: 0.94, duration: 0.08, ease: 'power4.out' }, '<')
      .add(() => addRipple(button))
      .to(cursor, { scale: 1, duration: 0.08, ease: 'back.out(1.7)' })
      .to(button, { scale: 1, duration: 0.12, ease: 'back.out(1.7)' }, '<')
      .to(cursor, { opacity: 0, duration: 0.12, ease: 'power4.out' }, '-=.08');
  }
  /* #INTRO-FUNCTION-ADDRIPPLE › دالة addRipple | Function addRipple */
  function addRipple(button) {
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement('i'); ripple.className = 'intro-ripple';
    ripple.style.left = (rect.width / 2) + 'px'; ripple.style.top = (rect.height / 2) + 'px'; button.append(ripple);
    gsap.fromTo(ripple, { scale: 0, opacity: 0.75 }, { scale: 4.2, opacity: 0, duration: 0.55, ease: 'power4.out', onComplete: () => ripple.remove() });
  }

  /* #INTRO-FUNCTION-STARTPROGRAM › #INTRO-ORDER: auto-run fades the button before terminal output. */
  function startProgram() {
    if (runStarted || exiting || finished) return;
    runStarted = true; clearPending();
    const runButton = $('#introRun');
    if (runButton) {
      runButton.disabled = true;
      runButton.setAttribute('aria-busy', 'true');
      runButton.classList.remove('is-ready', 'is-pointed');
    }
    const terminal = $('#introTerminal'), output = $('#introOutput'), command = $('.intro-command');
    if (!terminal || !output) { armFailOpen(new Error('Terminal output target missing')); return; }
    editor?.classList.add('has-terminal');
    terminal.classList.add('is-visible');
    terminal.style.opacity = '0';
    terminal.style.transform = 'translateY(14px)';
    const terminalTimeline = gsap.timeline({ onComplete: () => {
      terminal.style.removeProperty('transform');
      if (command) gsap.to(command, { opacity: 1, duration: 0.22, ease: 'power4.out' });
      output.scrollTop = output.scrollHeight;
      outputLines();
    }});
    if (runButton) terminalTimeline.to(runButton, { scale: 0.7, opacity: 0, duration: 0.18, ease: 'power3.out' }, 0);
    terminalTimeline.to(terminal, { opacity: 1, y: 0, duration: 0.42, ease: 'power4.out' }, 0.06);
  }
  /* #INTRO-OUTPUT › إخراج البرنامج | Program output */
  function typeOutputLine(text, className, done) {
    const output = $('#introOutput'); if (!output) { done?.(); return; }
    const line = document.createElement('div'); line.className = 'intro-output-line' + (className ? ' ' + className : '');
    output.append(line); output.scrollTop = output.scrollHeight;
    currentOutput = { text, line, index: 0, done };
    nextOutputAt = performance.now();
    const tick = now => {
      if (exiting || finished || !currentOutput) return;
      if (now >= nextOutputAt) {
        const charsThisFrame = Math.max(1, Math.floor((now - nextOutputAt) / CONFIG.outputSpeed) + 1);
        currentOutput.index = Math.min(currentOutput.text.length, currentOutput.index + charsThisFrame);
        currentOutput.line.textContent = currentOutput.text.slice(0, currentOutput.index);
        const completedLine = currentOutput.index >= currentOutput.text.length;
        if (completedLine) {
          const callback = currentOutput.done; currentOutput = null; outputRAF = 0;
          if (callback) callback();
          return;
        }
        nextOutputAt = now + CONFIG.outputSpeed;
        output.scrollTop = output.scrollHeight;
      }
      outputRAF = requestAnimationFrame(tick);
    };
    outputRAF = requestAnimationFrame(tick);
  }
  /* #INTRO-OUTPUT › إخراج البرنامج | Program output */
  function outputLines() {
    const next = index => {
      if (exiting || finished) return;
      if (index < OUTPUT.length) { typeOutputLine(OUTPUT[index], '', () => next(index + 1)); return; }
      animateLoadingOutput(() => typeOutputLine('ACCESS GRANTED', 'intro-granted', accessGranted));
    };
    next(0);
  }
  /* #INTRO-LOADING › تحميل المقدمة | Intro loading */
  function animateLoadingOutput(done) {
    const output = $('#introOutput'); if (!output) { done(); return; }
    const line = document.createElement('div'); line.className = 'intro-output-line'; output.append(line);
    const prefix = 'Loading portfolio... ['; const started = performance.now();
    const duration = CONFIG.outputSpeed * 10;
    const tick = now => {
      if (exiting || finished) return;
      const hashes = Math.max(0, Math.min(10, Math.floor(((now - started) / duration) * 10)));
      line.textContent = prefix + '#'.repeat(hashes) + ' '.repeat(10 - hashes) + '] 100%';
      output.scrollTop = output.scrollHeight;
      if (hashes >= 10) { outputRAF = 0; done(); return; }
      outputRAF = requestAnimationFrame(tick);
    };
    outputRAF = requestAnimationFrame(tick);
  }
  /* #INTRO-FUNCTION-ACCESSGRANTED › #INTRO-ORDER: terminal completion launches the lightning act. */
  function accessGranted() {
    const output = $('#introOutput');
    if (output) output.scrollTop = output.scrollHeight;
    const grant = $('.intro-granted');
    const terminalTimeline = gsap.timeline({ onComplete: transitionToLightning });
    if (grant && !reduced) terminalTimeline.to(grant, {
      opacity: 0.42, duration: 0.09, repeat: 2, yoyo: true, ease: 'steps(2)'
    });
    else terminalTimeline.call(() => {});
  }
  /* #INTRO-EXIT › The same flash/split handoff works from either act; no photo fly. */
  async function exitIntro(skip) {
    if (finished || exiting) return;
    exiting = true; clearPending(); stopAudio();
    clearTimeout(frameHitTimer); frameHitTimer = 0;
    introFrameGlow?.classList.remove('hit', 'is-active');
    if (!window.gsap) { failOpen(); return; }
    if (introFrame) gsap.killTweensOf([introFrame, introFrameGlow].filter(Boolean));
    try {
      if (canvas && ctx && activeAct === 2) {
        canvas.style.opacity = '1';
        addStrike(true, true);
        drawScene(performance.now(), false);
      }
      flash?.classList.remove('is-final'); void flash?.offsetWidth; flash?.classList.add('is-final');
      overlay.classList.add('is-opening', 'is-glitch', 'is-exiting');
      const left = $('.intro-crack-left'), right = $('.intro-crack-right');
      const terminal = $('#introTerminal'), editorNode = $('.intro-editor'), profile = $('.intro-profile');
      if (left && right) gsap.set([left, right], { autoAlpha: 1, xPercent: 0 });
      const skipButton = $('#introSkip'); if (skipButton) gsap.to(skipButton, { opacity: 0, duration: 0.18, ease: 'power4.out' });
      if (profile) gsap.to([$('.intro-scan-ring', profile), $('figcaption', profile)], { opacity: 0, duration: 0.18, ease: 'power4.out' });
      if (editorNode) gsap.to(editorNode, { scale: 0.975, opacity: 0, duration: CONFIG.editorExitDuration, ease: 'power4.out' });
      if (terminal) gsap.to(terminal, { y: -8, opacity: 0, duration: CONFIG.editorExitDuration, ease: 'power4.out' });
      const split = exitTimeline = gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: () => finishIntro() });
      split.to(left, { xPercent: -108, duration: CONFIG.exitDuration }, 0.05)
        .to(right, { xPercent: 108, duration: CONFIG.exitDuration }, 0.05)
        .to(flash, { opacity: 0, duration: 0.48, ease: 'power4.out' }, 0.02);
      /* #INTRO-FRAME / the continuous blue frame expands and fades with the split. */
      const frameNodes = [introFrame, introFrameGlow].filter(Boolean);
      if (frameNodes.length) split.to(frameNodes, { scale: 1.05, opacity: 0, duration: skip ? 0.18 : 0.5, ease: skip ? 'power4.out' : 'expo.in' }, 0);
      if (skip) markSeen();
    } catch (error) { armFailOpen(error); }
  }
  /* #INTRO-FUNCTION-REQUESTSKIP › Skip / Escape leave directly from the current act. */
  function requestSkip() {
    if (finished || exiting) return;
    markSeen(); clearPending(); stopAudio();
    if (reduced) { gsap.to(overlay, { opacity: 0, duration: CONFIG.reducedFadeDuration, ease: 'power4.out', onComplete: () => finishIntro() }); return; }
    exitIntro(true);
  }
  /* #INTRO-FUNCTION-ACTIVATEREDUCEDMOTION › Static editor, then the reduced 0.8 s fade. */
  function activateReducedMotion() {
    markSeen();
    actTwo?.classList.add('is-active');
    actTwo?.setAttribute('aria-hidden', 'false');
    if (CODE && $('#introCodeText')) paintCode(CODE);
    overlay?.classList.add('is-exiting');
    if (overlay) gsap.to(overlay, { opacity: 0, duration: CONFIG.reducedFadeDuration, ease: 'power4.out', onComplete: () => finishIntro() });
    else failOpen();
  }
  /* #INTRO-FUNCTION-STARTACTONE › دالة startActOne | Function startActOne */
  /* #INTRO-ORDER › Act 1 is the editor; lightning stays hidden until the terminal finishes. */
  function startActOne() {
    if (finished) return;
    overlay.classList.add('intro-ready');
    lockPage();
    markSeen();
    activeAct = 1;
    actOne?.setAttribute('aria-hidden', 'true');
    actTwo?.setAttribute('aria-hidden', 'false');
    actTwo?.classList.add('is-active');
    if (introFrame && !reduced) gsap.fromTo(introFrame, { opacity: 0, scale: 1.03 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
    if (introFrameGlow && !reduced) gsap.fromTo(introFrameGlow, { opacity: 0, scale: 1.03 }, {
      opacity: 0.55, scale: 1, duration: 0.6, ease: 'power3.out',
      onComplete: () => introFrameGlow?.classList.add('is-active')
    });
    if (profileFrame) gsap.fromTo(profileFrame, { clipPath: 'inset(49% 49% 49% 49% round 50%)', scale: 0.78, opacity: 0.3 }, {
      clipPath: 'inset(0% 0% 0% 0% round 50%)', scale: 1, opacity: 1, duration: 0.86, ease: 'power4.out', delay: 0.12
    });
    startCodeTyping();
  }
  /* #INTRO-FUNCTION-INIT › دالة init | Function init */
  function init() {
    overlay = $('#cinematicIntro'); if (!overlay) return;
    actOne = $('#introActOne'); actTwo = $('#introActTwo'); canvas = $('#introCanvas');
    ctx = canvas?.getContext('2d', { alpha: true }); flash = $('#introFlash');
    starCanvas = $('#introStarsCanvas', overlay);
    starCtx = starCanvas?.getContext('2d', { alpha: true });
    if (canvas) overlay.prepend(canvas);
    if (flash) overlay.prepend(flash);
    editor = $('.intro-editor', overlay); profileFrame = $('.intro-photo-frame', overlay);
    const skip = $('#introSkip');
    initIntroAudio();
    if (seen()) { overlay.remove(); startPortfolioScroll(); startHero(false); return; }
    /* #INTRO-FRAME / instantiate only after the once-per-session check. */
    createIntroFrame();
    if (!window.gsap || !actOne || !actTwo) { armFailOpen(new Error('GSAP or intro markup is unavailable')); return; }
    controller = new AbortController();
    canvasController = new AbortController();
    const listenOptions = { signal: controller.signal };
    const canvasListenOptions = { signal: canvasController.signal };
    /* #INTRO-EVENT-03 › معالج حدث | Event handler */
    window.addEventListener('error', event => armFailOpen(event.error || new Error(event.message || 'Runtime error during intro')), listenOptions);
    /* #INTRO-EVENT-04 › معالج حدث | Event handler */
    window.addEventListener('unhandledrejection', event => armFailOpen(event.reason || new Error('Unhandled rejection during intro')), listenOptions);
    /* #INTRO-EVENT-05 › معالج حدث | Event handler */
    window.addEventListener('resize', scheduleCanvasResize, { ...canvasListenOptions, passive: true });
    /* #INTRO-EVENT-06 › معالج حدث | Event handler */
    window.visualViewport?.addEventListener('resize', scheduleCanvasResize, { ...canvasListenOptions, passive: true });
    /* #INTRO-FRAME / pause only the border rotation while the document is hidden. */
    document.addEventListener('visibilitychange', () => introFrame?.classList.toggle('is-paused', document.hidden), listenOptions);
    /* #INTRO-EVENT-07 › معالج حدث | Event handler */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(canvasRAF); canvasRAF = 0; clearTimeout(strikeTimer); strikeTimer = 0; }
      else if (activeAct === 2) { if (!canvasRAF) canvasRAF = requestAnimationFrame(drawScene); if (!strikeTimer) scheduleStrike(); }
    }, canvasListenOptions);
    /* #INTRO-EVENT-08 › معالج حدث | Event handler */
    skip?.addEventListener('click', requestSkip, listenOptions);
    /* #INTRO-EVENT-09 › معالج حدث | Event handler */
    window.addEventListener('keydown', event => { if (event.key === 'Escape') requestSkip(); }, listenOptions);
    if (reduced) { overlay.classList.add('intro-ready'); lockPage(); activateReducedMotion(); return; }
    if (!ctx) { armFailOpen(new Error('Canvas context unavailable')); return; }
    startActOne();
  }

  // Run button wiring is separate so the editor can be made visible before handlers are attached.
  /* #INTRO-EVENT-10 › معالج حدث | Event handler */
  document.addEventListener('DOMContentLoaded', () => {
    try {
      init();
      /* #INTRO-EVENT-11 › معالج حدث | Event handler */
      $('#introRun')?.addEventListener('click', () => guarded(startProgram), { once: false });
    } catch (error) { armFailOpen(error); }
  }, { once: true });
})();
