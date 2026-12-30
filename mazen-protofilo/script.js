/* ============ TABLE OF CONTENTS | فهرس الملف ============
   #SCRIPT-FUNCTION-READPREFERENCE     › دالة readPreference | Function readPreference
   #SCRIPT-FUNCTION-WRITEPREFERENCE    › دالة writePreference | Function writePreference
   #SCRIPT-STATE                       › إعدادات وحالة الملف | Script state
   #THEME-TOGGLE                       › إدارة المظهر | Theme control.
   #SCRIPT-FUNCTION-INITTHEME          › دالة initTheme | Function initTheme
   #SCRIPT-EVENT-01                    › معالج حدث | Event handler
   #SCRIPT-FUNCTION-APPLYTHEME         › دالة applyTheme | Function applyTheme
   #LANG-TOGGLE                        › إدارة اللغة والاتجاه | Language and direction control.
   #SCRIPT-FUNCTION-INITLANGUAGE       › دالة initLanguage | Function initLanguage
   #SCRIPT-EVENT-02                    › معالج حدث | Event handler
   #I18N-FIX                            › دالة setLanguage | Single language source of truth
   #TYPEWRITER                         › سطر الكتابة المتحركة | Typewriter
   #SCRIPT-FUNCTION-TICK               › دالة tick | Function tick
   #SITE-BG                            › Background is initialized in site-bg.js
   #SCRIPT-FUNCTION-RESIZE             › دالة resize | Function resize
   #SCRIPT-FUNCTION-RENDER             › دالة render | Function render
   #SCRIPT-EVENT-03                    › معالج حدث | Event handler
   #SCRIPT-EVENT-04                    › معالج حدث | Event handler
   #SCROLL-ENGINE                      › التمرير ومؤشرات القراءة | Scroll and reading indicators; active navigation is owned by header.js #NAVBAR.
   #SCROLL-PROGRESS                    › تحديث مؤشر القراءة | Update the reading progress indicator.
   #SCRIPT-FUNCTION-ONSCROLL           › دالة onScroll | Function onScroll
   #SCRIPT-EVENT-05                    › معالج حدث | Event handler
   #SCROLL-REVEAL                      › كشف عناصر الصفحة | Scroll reveal
   #IDE-TABS                           › تبويبات محرر التطوير | IDE tabs
   #SCRIPT-EVENT-06                    › معالج حدث | Event handler
   #SCRIPT-FUNCTION-INITCONTACTENGINE  › دالة initContactEngine | Function initContactEngine
   #SCRIPT-EVENT-08                    › معالج حدث | Event handler
   #SCRIPT-EVENT-09                    › معالج حدث | Event handler
   #SCRIPT-EVENT-10                    › معالج حدث | Event handler
   #SHARE                              › مشاركة الرابط | Share action
   #SCRIPT-EVENT-16                    › معالج حدث | Event handler
   #TOAST                              › إشعارات النظام | System toast
   #SCRIPT-FUNCTION-RUNINITMODULE      › دالة runInitModule | Function runInitModule
   #SCRIPT-EVENT-17                    › معالج حدث | Event handler
   ======================================================== */
/**
 * Mazen Portfolio - Precision Software Engineering Engine
 * Clean Architecture, Zero-Bloat, High-Performance Interactive Systems
 */

(() => {
    'use strict';

    // Storage can be unavailable in private contexts; fall back without stopping the page.
    /* #SCRIPT-FUNCTION-READPREFERENCE › دالة readPreference | Function readPreference */
    function readPreference(key, fallback) {
        try { return localStorage.getItem(key) || fallback; }
        catch (_) { return fallback; }
    }
    /* #SCRIPT-FUNCTION-WRITEPREFERENCE › دالة writePreference | Function writePreference */
    function writePreference(key, value) {
        try { localStorage.setItem(key, value); }
        catch (_) { /* Preferences remain active for this page view. */ }
    }

    // Application State
    /* #SCRIPT-STATE › إعدادات وحالة الملف | Script state */
    const state = {
        lang: readPreference('mazen_lang', 'ar') === 'en' ? 'en' : 'ar',
        theme: readPreference('mazen_theme', 'dark'),
        typewriterIdx: 0,
        typewriterIsDeleting: false,
        typewriterTimer: null,
        typewriterCycle: 0,
        heroTerminalReady: false,
        terminalMotionInitialized: false,
        scrollTicking: false
    };

    const docEl = document.documentElement;

    /* #I18N-FIX / One runtime dictionary built from the existing translation attributes. */
    const I18N = {
        ar: {
            'aria.theme': 'تبديل المظهر',
            'aria.language': 'تغيير اللغة',
            'aria.share': 'مشاركة الرابط',
            'aria.navigation': 'التنقل الرئيسي',
            'aria.menu.open': 'فتح القائمة',
            'aria.menu.close': 'إغلاق القائمة',
            'aria.backToTop': 'الرجوع للأعلى',
            'aria.skillClose': 'إغلاق',
            'aria.skillsGrid': 'المهارات التقنية',
            'clipboard.copied': 'تم النسخ إلى الحافظة: {text}',
            'clipboard.failure': 'تعذر النسخ التلقائي',
            'whatsapp.message': 'مرحباً مازن، أود مناقشة تفاصيل مشروع برمجي معك.',
            'contact.incomplete': 'يرجى إكمال كافة البيانات المطلوبة للمراسلة.',
            'contact.subject': 'استفسار مشروع هندسي جديد من: {name}',
            'contact.success': 'تم تحويل الطلب إلى تطبيق البريد بنجاح.',
            'share.title': 'مازن أحمد - مهندس ومطور برمجيات',
            'share.text': 'استعرض المعرض الهندسي للمطور مازن أحمد',
            'share.copied': 'تم نسخ رابط الموقع بنجاح'
        },
        en: {
            'aria.theme': 'Toggle theme',
            'aria.language': 'Switch language',
            'aria.share': 'Share link',
            'aria.navigation': 'Main navigation',
            'aria.menu.open': 'Open menu',
            'aria.menu.close': 'Close menu',
            'aria.backToTop': 'Back to top',
            'aria.skillClose': 'Close',
            'aria.skillsGrid': 'Technical skills',
            'clipboard.copied': 'Copied to clipboard: {text}',
            'clipboard.failure': 'Unable to copy text',
            'whatsapp.message': 'Hello Mazen, I would like to discuss a software project with you.',
            'contact.incomplete': 'Please complete all required fields.',
            'contact.subject': 'Software Project Inquiry from: {name}',
            'contact.success': 'Inquiry dispatched to mail client successfully.',
            'share.title': 'Mazen Ahmed - Software Engineer',
            'share.text': 'Explore the software portfolio of Mazen Ahmed',
            'share.copied': 'Portfolio link copied to clipboard'
        }
    };
    function registerTranslations(root = document) {
        Array.from(root.querySelectorAll('[data-ar][data-en]')).forEach((el, index) => {
            const typewriter = el.id === 'typingText';
            const key = el.getAttribute('data-i18n') || el.getAttribute('data-phrase-key') || (el.id ? 'page.' + el.id : 'page.text.' + index);
            if (!typewriter) el.setAttribute('data-i18n', key);
            I18N.ar[key] = el.getAttribute('data-ar');
            I18N.en[key] = el.getAttribute('data-en');
        });
    }
    registerTranslations(document);

    function t(key, lang = state.lang) {
        return I18N[lang]?.[key] ?? '';
    }

    window.portfolioI18n = { t, get lang() { return state.lang; } };

    /* ==========================================================================
       1. Theme Engine (Dark / Light)
       ========================================================================== */
    /* #THEME-TOGGLE › إدارة المظهر | Theme control. */
    /* #SCRIPT-FUNCTION-INITTHEME › دالة initTheme | Function initTheme */
    function initTheme() {
        applyTheme(state.theme);

        const themeBtn = document.getElementById('themeToggle');
        if (themeBtn) {
            /* #SCRIPT-EVENT-01 › معالج حدث | Event handler */
            themeBtn.addEventListener('click', () => {
                const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
                applyTheme(nextTheme);
            });
        }
    }

    /* #SCRIPT-FUNCTION-APPLYTHEME › دالة applyTheme | Function applyTheme */
    function applyTheme(theme) {
        state.theme = theme;
        docEl.setAttribute('data-theme', theme);
        writePreference('mazen_theme', theme);
    }

    /* ==========================================================================
       2. Bilingual Engine (Arabic RTL / English LTR)
       ========================================================================== */
    /* #I18N-FIX / One language flow owns DOM text, splits, layout, and toggle state. */
    function initLanguage() {
        setLanguage(state.lang, { animate: false });
        const langBtn = document.getElementById('langToggle');
        if (langBtn) langBtn.addEventListener('click', () => {
            setLanguage(state.lang === 'ar' ? 'en' : 'ar');
        });
    }

    function applyI18n(root = document) {
        root.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = t(el.getAttribute('data-i18n'));
        });
    }

    function updateToggleButton() {
        const lang = state.lang;
        const langText = document.getElementById('langText');
        if (langText) langText.textContent = lang === 'ar' ? 'EN' : 'AR';

        const themeToggle = document.getElementById('themeToggle');
        const shareToggle = document.getElementById('shareBtn');
        const menuToggle = document.getElementById('mobileToggle');
        const navigation = document.getElementById('mobile-menu');
        const languageToggle = document.getElementById('langToggle');
        if (themeToggle) themeToggle.setAttribute('aria-label', t('aria.theme'));
        if (languageToggle) languageToggle.setAttribute('aria-label', t('aria.language'));
        if (shareToggle) shareToggle.setAttribute('aria-label', t('aria.share'));
        if (navigation) navigation.setAttribute('aria-label', t('aria.navigation'));
        if (menuToggle) {
            const open = menuToggle.getAttribute('aria-expanded') === 'true';
            menuToggle.setAttribute('aria-label', t(open ? 'aria.menu.close' : 'aria.menu.open'));
        }
        const backToTop = document.getElementById('backToTop');
        if (backToTop) backToTop.setAttribute('aria-label', t('aria.backToTop'));
        const skillClose = document.getElementById('spClose');
        if (skillClose) skillClose.setAttribute('aria-label', t('aria.skillClose'));
    }

    function refreshLayout() {
        startTypewriter();
        window.refreshSkillsLanguage?.();
        window.refreshPortfolioNavigation?.();
        window.refreshPortfolioMotion?.();
    }

    function setLanguage(lang, { animate = true } = {}) {
        lang = lang === 'en' ? 'en' : 'ar';
        state.lang = lang;
        writePreference('mazen_lang', lang);
        window.portfolioSplitText?.revertAllSplits();
        docEl.setAttribute('lang', lang);
        docEl.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
        applyI18n(document);
        window.portfolioSplitText?.initSplits({ animate });
        refreshLayout();
        updateToggleButton();
        docEl.classList.add('i18n-ready');
    }

    /* ==========================================================================
       3. Typewriter Terminal Pipeline
       ========================================================================== */
    /* #HERO-TYPED-LOOP / one run owns typing, holding, erasing, pauses, and cleanup. */
    let currentTypedRun = null;
    let typedLineObserver = null, typedVisibilityObserver = null, typedRemovalObserver = null;
    let typedLifecycleController = null, typedMeasureFrame = 0;
    let typedLineInView = true, typedPageVisible = !document.hidden;

    function getHeroTypedPhrases(textEl) {
        const phrase = textEl ? t(textEl.getAttribute('data-phrase-key')) : '';
        return phrase ? [phrase] : [];
    }

    /* #HERO-TYPED-STABLE / Reserve one identical footprint for both language layouts. */
    function getHeroTypedMeasurePhrases(textEl) {
        const key = textEl?.getAttribute('data-phrase-key');
        return ['ar', 'en'].map(lang => ({ lang, phrase: key ? t(key, lang) : '' })).filter(item => item.phrase);
    }

    function createHeroWord(token, index, count) {
        const word = document.createElement('span');
        word.className = 'typed-word w';
        word.textContent = token;
        const position = count > 1 ? index / (count - 1) * 100 : 0;
        word.style.setProperty('--p', position.toFixed(2) + '%');
        return word;
    }

    function clearHeroTypedLine(textEl, measurer, caret, withCaret = true) {
        textEl.replaceChildren(measurer);
        if (withCaret) {
            textEl.append(caret);
            measurer.after(caret);
        }
    }

    function showHeroPhraseStatic(textEl, measurer, caret, phrase, withCaret = false) {
        clearHeroTypedLine(textEl, measurer, caret, false);
        const words = phrase.split(' ').filter(Boolean);
        words.forEach((token, index) => {
            const word = createHeroWord(token, index, words.length);
            word.classList.add('on');
            textEl.append(word);
            if (index < words.length - 1) word.after(document.createTextNode(' '));
        });
        if (withCaret) textEl.append(caret);
    }

    /* #HERO-TYPED-STABLE / Measure both language versions, then lock the outer box height. */
    function measureHeroTypedLine(textEl, measurer, phrases) {
        const terminal = textEl?.closest('.terminal-command-bar');
        if (!textEl?.isConnected || !terminal || !measurer || !phrases.length) return;
        const width = textEl.getBoundingClientRect().width;
        if (width <= 0) return;

        const textStyle = getComputedStyle(textEl);
        const boxStyle = getComputedStyle(terminal);
        measurer.style.width = width + 'px';
        measurer.style.fontSize = textStyle.fontSize;
        measurer.style.fontWeight = textStyle.fontWeight;
        measurer.style.fontStyle = textStyle.fontStyle;
        measurer.style.lineHeight = textStyle.lineHeight;
        measurer.style.letterSpacing = textStyle.letterSpacing;
        let maximum = 0;
        for (const item of phrases) {
            const phrase = typeof item === 'string' ? item : item.phrase;
            const lang = typeof item === 'string' ? state.lang : item.lang;
            measurer.style.fontFamily = lang === 'ar'
                ? '"Readex Pro", "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif'
                : '"JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, monospace';
            measurer.style.direction = lang === 'ar' ? 'rtl' : 'ltr';
            measurer.textContent = phrase;
            maximum = Math.max(maximum, measurer.getBoundingClientRect().height);
        }
        measurer.textContent = '';

        const verticalExtras = parseFloat(boxStyle.paddingBlockStart) + parseFloat(boxStyle.paddingBlockEnd) +
            parseFloat(boxStyle.borderBlockStartWidth) + parseFloat(boxStyle.borderBlockEndWidth);
        const nextHeight = Math.ceil(maximum + verticalExtras);
        const currentHeight = parseFloat(terminal.style.height) || 0;
        if (nextHeight > 0 && Math.abs(nextHeight - currentHeight) > 1) {
            terminal.style.height = nextHeight + 'px';
            terminal.style.minHeight = nextHeight + 'px';
        }
        textEl.style.removeProperty('min-height');
    }

    function queueHeroTypedMeasure(textEl, measurer) {
        if (typedMeasureFrame || !textEl?.isConnected) return;
        typedMeasureFrame = requestAnimationFrame(() => {
            typedMeasureFrame = 0;
            try { measureHeroTypedLine(textEl, measurer, getHeroTypedMeasurePhrases(textEl)); }
            catch (error) {
                if (currentTypedRun) failHeroTypedRun(currentTypedRun);
                else {
                    const terminal = document.getElementById('heroTerminal');
                    const caret = textEl.querySelector('.terminal-caret');
                    const phrase = getHeroTypedPhrases(textEl)[0] || '';
                    if (terminal && caret) {
                        terminal.classList.remove('tb-typing', 'is-typing', 'is-complete');
                        showHeroPhraseStatic(textEl, measurer, caret, phrase, false);
                    }
                }
            }
        });
    }

    function typedRunIsCurrent(run) {
        return currentTypedRun === run && !run.stopped && run.id === state.typewriterCycle && run.terminal.isConnected;
    }

    function scheduleTypedWait(run, ms) {
        run.remaining = Math.max(0, ms);
        if (run.paused || !typedRunIsCurrent(run)) return;
        run.deadline = performance.now() + run.remaining;
        run.timer = setTimeout(() => {
            run.timer = 0;
            run.remaining = 0;
            const resolve = run.pendingResolve;
            run.pendingResolve = null;
            if (resolve) resolve(typedRunIsCurrent(run));
        }, run.remaining);
    }

    function waitForTypedRun(run, ms) {
        if (!typedRunIsCurrent(run)) return Promise.resolve(false);
        return new Promise(resolve => {
            run.pendingResolve = resolve;
            run.remaining = ms;
            if (!run.paused) scheduleTypedWait(run, ms);
        });
    }

    function pauseTypedRun(run) {
        if (!run || run.stopped || run.paused) return;
        run.paused = true;
        if (run.timer) {
            run.remaining = Math.max(0, run.deadline - performance.now());
            clearTimeout(run.timer);
            run.timer = 0;
        }
    }

    function resumeTypedRun(run) {
        if (!run || run.stopped || !run.paused) return;
        run.paused = false;
        if (run.pendingResolve) scheduleTypedWait(run, run.remaining);
    }

    function stopTypedRun(run) {
        if (!run) return;
        run.stopped = true;
        clearTimeout(run.timer);
        clearTimeout(run.firstWordTimer);
        clearTimeout(run.caretPauseTimer);
        run.timer = run.firstWordTimer = run.caretPauseTimer = 0;
        if (run.pendingResolve) {
            const resolve = run.pendingResolve;
            run.pendingResolve = null;
            resolve(false);
        }
        run.caret.classList.remove('is-word-paused');
        if (currentTypedRun === run) currentTypedRun = null;
    }

    function stopHeroTypedLifecycle() {
        stopTypedRun(currentTypedRun);
        if (typedMeasureFrame) cancelAnimationFrame(typedMeasureFrame);
        typedMeasureFrame = 0;
        typedLineObserver?.disconnect(); typedLineObserver = null;
        typedVisibilityObserver?.disconnect(); typedVisibilityObserver = null;
        typedRemovalObserver?.disconnect(); typedRemovalObserver = null;
        typedLifecycleController?.abort(); typedLifecycleController = null;
        state.terminalMotionInitialized = false;
    }

    function failHeroTypedRun(run) {
        if (!typedRunIsCurrent(run)) return;
        const firstPhrase = run.phrases[0] || '';
        stopTypedRun(run);
        run.terminal.classList.remove('tb-typing', 'is-typing', 'is-complete');
        showHeroPhraseStatic(run.textEl, run.measurer, run.caret, firstPhrase, false);
    }

    function pauseCaretAfterWord(run) {
        clearTimeout(run.caretPauseTimer);
        run.caret.classList.add('is-word-paused');
        run.caretPauseTimer = setTimeout(() => {
            run.caret.classList.remove('is-word-paused');
            run.caretPauseTimer = 0;
        }, 120);
    }

    function appendTypedWord(run, token, index, count) {
        const word = createHeroWord(token, index, count);
        const space = document.createTextNode(' ');
        run.caret.before(word);
        word.after(space);
        space.after(run.caret);
        void getComputedStyle(word).opacity;
        word.classList.add('on');
        return { word, space };
    }

    /* #HERO-TYPED-STABLE / Fade the last word before removing it from the line. */
    async function eraseLastTypedWord(run) {
        const item = run.words[run.words.length - 1];
        if (!item) return true;
        item.word.classList.add('is-erasing');
        if (!await waitForTypedRun(run, 90)) return false;
        if (!typedRunIsCurrent(run) || run.words[run.words.length - 1] !== item) return false;
        run.words.pop();
        item.word.remove();
        item.space.remove();
        const previous = run.words[run.words.length - 1];
        if (previous) previous.space.after(run.caret);
        else run.measurer.after(run.caret);
        return true;
    }

    async function runHeroTypedLoop(run) {
        try {
            if (!await waitForTypedRun(run, 0)) return;
            run.firstWordTimer = setTimeout(() => failHeroTypedRun(run), 3000);
            while (typedRunIsCurrent(run)) {
                const phrase = run.phrases[run.phraseIndex];
                const tokens = phrase.split(' ').filter(Boolean);
                clearHeroTypedLine(run.textEl, run.measurer, run.caret, true);
                run.words = [];
                for (let i = 0; i < tokens.length; i++) {
                    if (!typedRunIsCurrent(run)) return;
                    run.words.push(appendTypedWord(run, tokens[i], i, tokens.length));
                    if (run.words.length === 1) {
                        clearTimeout(run.firstWordTimer);
                        run.firstWordTimer = 0;
                    }
                    pauseCaretAfterWord(run);
                    const pause = 145 + (/[,،]$/.test(tokens[i]) ? 300 : 0);
                    if (!await waitForTypedRun(run, pause)) return;
                }
                run.terminal.classList.add('is-complete');
                if (!await waitForTypedRun(run, 1800)) return;
                run.terminal.classList.remove('is-complete');
                while (run.words.length) {
                    if (!await eraseLastTypedWord(run)) return;
                    pauseCaretAfterWord(run);
                }
                if (!await waitForTypedRun(run, 350)) return;
                run.phraseIndex = (run.phraseIndex + 1) % run.phrases.length;
            }
        } catch (error) {
            failHeroTypedRun(run);
        }
    }

    /* #HERO-TYPED-LOOP / keep the line height stable and clean up observers when removed. */
    function initHeroTerminalMotion(terminal, textEl, measurer) {
        if (state.terminalMotionInitialized) return;
        state.terminalMotionInitialized = true;
        typedLifecycleController = new AbortController();
        const signal = typedLifecycleController.signal;
        const rect = terminal.getBoundingClientRect();
        typedLineInView = rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
        typedPageVisible = !document.hidden;
        const syncMotion = () => {
            const paused = !(typedLineInView && typedPageVisible);
            terminal.classList.toggle('hero-typed-paused', paused);
            if (currentTypedRun) paused ? pauseTypedRun(currentTypedRun) : resumeTypedRun(currentTypedRun);
        };
        if ('IntersectionObserver' in window) {
            typedVisibilityObserver = new IntersectionObserver(entries => {
                typedLineInView = Boolean(entries[0]?.isIntersecting);
                syncMotion();
            }, { threshold: 0.02 });
            typedVisibilityObserver.observe(terminal);
        } else {
            typedLineInView = true;
        }
        document.addEventListener('visibilitychange', () => {
            typedPageVisible = !document.hidden;
            syncMotion();
        }, { signal });
        window.addEventListener('resize', () => queueHeroTypedMeasure(textEl, measurer), { passive: true, signal });
        if ('ResizeObserver' in window) {
            typedLineObserver = new ResizeObserver(() => queueHeroTypedMeasure(textEl, measurer));
            typedLineObserver.observe(terminal);
        }
        if (document.fonts?.ready) document.fonts.ready.then(() => queueHeroTypedMeasure(textEl, measurer)).catch(() => {});
        typedRemovalObserver = new MutationObserver(() => {
            if (!terminal.isConnected) stopHeroTypedLifecycle();
        });
        typedRemovalObserver.observe(document.documentElement, { childList: true, subtree: true });
        queueHeroTypedMeasure(textEl, measurer);
        syncMotion();
    }

    /* #HERO-TYPED-LOOP / stop and restart from the first phrase on each language change. */
    function startTypewriter() {
        const textEl = document.getElementById('typingText');
        const terminal = document.getElementById('heroTerminal');
        const measurer = document.getElementById('typingTextMeasurer');
        const caret = textEl?.querySelector('.terminal-caret');
        if (!textEl || !terminal || !measurer || !caret) return;

        stopTypedRun(currentTypedRun);
        const phrases = getHeroTypedPhrases(textEl);
        const firstPhrase = phrases[0] || '';
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        try { initHeroTerminalMotion(terminal, textEl, measurer); }
        catch (error) {
            stopHeroTypedLifecycle();
            terminal.classList.remove('tb-typing', 'is-typing', 'is-complete');
            showHeroPhraseStatic(textEl, measurer, caret, firstPhrase, false);
            return;
        }
        try { measureHeroTypedLine(textEl, measurer, getHeroTypedMeasurePhrases(textEl)); }
        catch (error) {
            terminal.classList.remove('tb-typing', 'is-typing', 'is-complete');
            showHeroPhraseStatic(textEl, measurer, caret, firstPhrase, false);
            return;
        }
        terminal.classList.remove('is-complete', 'is-typing', 'tb-typing');

        if (!state.heroTerminalReady || reduceMotion || !phrases.length) {
            showHeroPhraseStatic(textEl, measurer, caret, firstPhrase, !reduceMotion);
            return;
        }

        clearHeroTypedLine(textEl, measurer, caret, true);
        terminal.classList.add('tb-typing', 'is-typing');
        const run = {
            id: ++state.typewriterCycle,
            terminal, textEl, measurer, caret, phrases,
            phraseIndex: 0, words: [], timer: 0, firstWordTimer: 0, caretPauseTimer: 0,
            pendingResolve: null, deadline: 0, remaining: 0, paused: !(typedLineInView && typedPageVisible), stopped: false
        };
        currentTypedRun = run;
        if (run.paused) terminal.classList.add('hero-typed-paused');
        runHeroTypedLoop(run);
    }

    /* #HERO-TYPED-LOOP / preserve the existing start-after-entrance hook. */
    window.startHeroTerminalTyping = () => {
        state.heroTerminalReady = true;
        startTypewriter();
    };

    /* #SITE-BG: legacy particle/network background removed; site-bg.js owns the background. */

    /* ==========================================================================
       5. Scroll Management
    /* ==========================================================================
       5. Scroll Management & Reading Track
       ========================================================================== */
    /* #SCROLL-ENGINE › التمرير ومؤشرات القراءة | Scroll and reading indicators; active navigation is owned by header.js #NAVBAR. */
    function initScrollEngine() {
        /* #SCROLL-PROGRESS › تحديث مؤشر القراءة | Update the reading progress indicator. */
        const progressBar = document.getElementById('scrollProgressBar');
        /* #NAVBAR-FIXED — Keep the existing opacity/background-only scrolled state. */
        const navbar = document.getElementById('navbar');
        const backToTopBtn = document.getElementById('backToTop');

        /* #NAVBAR-FIXED — Scroll updates affect progress and back-to-top only, never header position. */
        /* #SCRIPT-FUNCTION-ONSCROLL › دالة onScroll | Function onScroll */
        function onScroll() {
            const scrollY = window.scrollY;
            const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
            const progress = maxScroll ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
            if (progressBar) progressBar.style.transform = 'scaleX(' + progress + ')';
            if (navbar) navbar.classList.toggle('scrolled', scrollY > 30);
            if (backToTopBtn) backToTopBtn.classList.toggle('visible', scrollY > (window.matchMedia('(max-width: 768px)').matches ? window.innerHeight * 0.9 : 300));
            if (typeof window.updatePortfolioProgress === 'function') window.updatePortfolioProgress(scrollY, maxScroll);
        }
        const scheduleScrollUpdate = () => {
            if (state.scrollTicking) return;
            state.scrollTicking = true;
            requestAnimationFrame(() => { onScroll(); state.scrollTicking = false; });
        };
        /* #SCRIPT-EVENT-05 › معالج حدث | Event handler */
        window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
        onScroll();
    }

    /* ==========================================================================
       6. Scroll Reveal
    /* ==========================================================================
       6. Scroll Reveal Observer & Metric Bars
       ========================================================================== */
    /* #SCROLL-REVEAL › كشف عناصر الصفحة | Scroll reveal */
    function initScrollReveal() {
        const revealElements = document.querySelectorAll('[data-reveal]');
        const metricBars = document.querySelectorAll('.metric-fill');

        if (!('IntersectionObserver' in window)) {
            revealElements.forEach(el => el.classList.add('revealed'));
            metricBars.forEach(bar => {
                const value = Number(bar.dataset.progress) || 0;
                bar.style.setProperty('--progress', String(Math.min(1, Math.max(0, value / 100))));
                bar.classList.add('active');
            });
            return;
        }

        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

        revealElements.forEach(el => revealObserver.observe(el));

        const metricObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.3 });

        metricBars.forEach(bar => {
            if (!bar.style.getPropertyValue('--progress')) {
                const value = Number(bar.dataset.progress) || 0;
                bar.style.setProperty('--progress', String(Math.min(1, Math.max(0, value / 100))));
            }
            metricObserver.observe(bar);
        });
    }

    /* ==========================================================================
       7. Interactive Developer IDE Tabs
       ========================================================================== */
    /* #IDE-TABS › تبويبات محرر التطوير | IDE tabs */
    function initIDETabs() {
        const tabs = document.querySelectorAll('.ide-tab');
        const tabArchitecture = document.getElementById('ideTabArchitecture');
        const tabMetrics = document.getElementById('ideTabMetrics');

        tabs.forEach(tab => {
            /* #SCRIPT-EVENT-06 › معالج حدث | Event handler */
            tab.addEventListener('click', () => {
                tabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                const targetTab = tab.getAttribute('data-tab');
                if (targetTab === 'architecture') {
                    if (tabArchitecture) tabArchitecture.classList.remove('is-hidden');
                    if (tabMetrics) tabMetrics.classList.add('is-hidden');
                } else if (targetTab === 'metrics') {
                    if (tabArchitecture) tabArchitecture.classList.add('is-hidden');
                    if (tabMetrics) tabMetrics.classList.remove('is-hidden');
                }
            });
        });
    }

    /* ==========================================================================
       9. Contact Actions & Form Submissions
       ========================================================================== */
    /* #SCRIPT-FUNCTION-INITCONTACTENGINE › Contact form and copy actions. */
    function initContactEngine() {
        const form = document.getElementById('contactForm');
        const feedback = document.getElementById('formFeedback');

        document.querySelectorAll('.copy-btn[data-copy]').forEach(button => {
            button.addEventListener('click', async () => {
                const value = button.getAttribute('data-copy');
                try {
                    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
                    else {
                        const helper = document.createElement('textarea');
                        helper.value = value; helper.style.position = 'fixed'; helper.style.opacity = '0';
                        document.body.append(helper); helper.select();
                        if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
                        helper.remove();
                    }
                    showToast(t('clipboard.copied').replace('{text}', value));
                } catch (_) {
                    showToast(t('clipboard.failure'));
                }
            });
        });

        if (form) form.addEventListener('submit', event => {
            event.preventDefault();
            const name = document.getElementById('senderName')?.value.trim() || '';
            const email = document.getElementById('senderEmail')?.value.trim() || '';
            const message = document.getElementById('senderMessage')?.value.trim() || '';
            if (!form.checkValidity() || !name || !email || !message) {
                form.reportValidity();
                if (feedback) { feedback.className = 'form-feedback error'; feedback.textContent = t('contact.incomplete'); }
                return;
            }
            const subject = t('contact.subject').replace('{name}', name);
            const body = (state.lang === 'ar' ? 'الاسم: ' : 'Name: ') + name + '\n' +
                (state.lang === 'ar' ? 'البريد: ' : 'Email: ') + email + '\n\n' + message;
            if (feedback) { feedback.className = 'form-feedback success'; feedback.textContent = t('contact.success'); }
            window.location.href = 'mailto:mazen.ahmed87544@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        });
    }

    /* ==========================================================================
       12. System Toast Component
       ========================================================================== */
    let toastTimeout = null;
    let toastRemoveTimeout = null;
    /* #LIGHT-TEXT / Transient copy and form feedback only; theme switching stays silent. */
    function showToast(message) {
        clearTimeout(toastTimeout);
        clearTimeout(toastRemoveTimeout);
        let toast = document.getElementById('toastNotification');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toastNotification';
            toast.className = 'toast-notification';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.innerHTML = '<svg class="toast-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg><span class="toast-message" id="toastMessage"></span>';
            document.body.append(toast);
        }
        const toastMessage = toast.querySelector('#toastMessage');
        if (!toastMessage) return;
        toastMessage.textContent = message;
        requestAnimationFrame(() => toast.classList.add('active'));
        toastTimeout = window.setTimeout(() => {
            toast.classList.remove('active');
            toastRemoveTimeout = window.setTimeout(() => {
                if (toast.isConnected && !toast.classList.contains('active')) toast.remove();
            }, 250);
        }, 2500);
    }

    /* ==========================================================================
       13. Bootstrap
       ========================================================================== */
    /* #SCRIPT-FUNCTION-RUNINITMODULE › دالة runInitModule | Function runInitModule */
    function runInitModule(name, fn) {
        try {
            fn();
        } catch (error) {
            console.error('[portfolio module: ' + name + ']', error);
        }
    }

    /* #SCRIPT-EVENT-17 › معالج حدث | Event handler */
    document.addEventListener('DOMContentLoaded', () => {
        [
            ['theme', initTheme],
            ['language', initLanguage],
            ['scroll engine', initScrollEngine],
            ['scroll reveals', initScrollReveal],
            ['editor tabs', initIDETabs],
            ['contact form', initContactEngine],
        ].forEach(([name, fn]) => runInitModule(name, fn));
    });

})();
