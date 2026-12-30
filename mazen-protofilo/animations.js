/* ============ TABLE OF CONTENTS | فهرس الملف ============
   #MOTION-REFRESH                     › تحديث مواضع الحركة والتمرير | Motion and scroll refresh
   #MOTION-EVENT-01                    › معالج حدث | Event handler
   #MOTION-EVENT-02                    › معالج حدث | Event handler
   #MOTION-EVENT-03                    › معالج حدث | Event handler
   #MOTION-EVENT-04                    › معالج حدث | Event handler
   #MOTION-FUNCTION-SAFEMODULE         › دالة safeModule | Function safeModule
   #MOTION-FUNCTION-INIT               › دالة init | Function init
   #MOTION-FUNCTION-INITSECTIONVISIBILITY › دالة initSectionVisibility | Function initSectionVisibility
   #BACKTOTOP                          › زر الرجوع للأعلى | Back-to-top interaction.
   #MOTION-FUNCTION-INITBACKTOTOPFALLBACK › دالة initBackToTopFallback | Function initBackToTopFallback
   #MOTION-EVENT-05                    › معالج حدث | Event handler
   #MOTION-FUNCTION-INITLENIS          › دالة initLenis | Function initLenis
   #HERO                               › حركة الواجهة الرئيسية | Hero motion
   #MOTION-EVENT-06                    › معالج حدث | Event handler
   #MOTION-FUNCTION-INITSTORYSECTIONS  › دالة initStorySections | Function initStorySections
   #PROJECTS                           › حركة المشاريع | Project motion
   #MOTION-EVENT-09                    › معالج حدث | Event handler
   #MOTION-FUNCTION-TYPEEDITOR         › دالة typeEditor | Function typeEditor
   #MOTION-FUNCTION-INITCODEEDITOR     › دالة initCodeEditor | Function initCodeEditor
   #MOTION-EVENT-10                    › معالج حدث | Event handler
   #MOTION-FUNCTION-INITPAGEDETAILS    › دالة initPageDetails | Function initPageDetails
   #MOTION-EVENT-11                    › معالج حدث | Event handler
   #MOTION-EVENT-12                    › معالج حدث | Event handler
   #MOTION-EVENT-13                    › معالج حدث | Event handler
   #CONTACT                            › حركة نموذج التواصل | Contact motion
   #MOTION-EVENT-14                    › معالج حدث | Event handler
   #MOTION-EVENT-15                    › معالج حدث | Event handler
   #MOTION-EVENT-16                    › معالج حدث | Event handler
   #MOTION-EVENT-17                    › معالج حدث | Event handler
   ======================================================== */
/* Premium motion layer for Mazen Portfolio. The original app script owns all site behavior. */
(() => {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nativeTouchScroll = matchMedia('(any-pointer: coarse), (max-width: 768px)');
  const hasGsap = !!(window.gsap && window.ScrollTrigger && window.Flip);
  const ease = 'power4.out';
  let lenis = null;
  let refreshTimer = 0, refreshFrame = 0, heroLoopsStarted = false;

  /* #MOTION-REFRESH › تحديث مواضع الحركة والتمرير | Motion and scroll refresh */
  function scheduleScrollRefresh(delay = 120) {
    if (!window.ScrollTrigger) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = 0;
        if (!document.hidden && window.ScrollTrigger) ScrollTrigger.refresh();
      });
    }, delay);
  }

  /* #MOTION-REFRESH › تحديث مواضع الحركة والتمرير | Motion and scroll refresh */
  function installRefreshHooks() {
    const queue = () => scheduleScrollRefresh(140);
    /* #MOTION-EVENT-01 › معالج حدث | Event handler */
    window.addEventListener('load', queue, { once: true });
    /* #MOTION-EVENT-02 › معالج حدث | Event handler */
    window.addEventListener('resize', queue, { passive: true });
    /* #MOTION-EVENT-03 › معالج حدث | Event handler */
    window.visualViewport?.addEventListener('resize', queue, { passive: true });
    /* #MOTION-EVENT-04 › معالج حدث | Event handler */
    document.addEventListener('visibilitychange', () => { if (!document.hidden) queue(); });
    document.fonts?.ready.then(queue).catch(() => {});
    Promise.all(Array.from(document.images, image => image.decode ? image.decode().catch(() => {}) : Promise.resolve()))
      .then(queue).catch(() => {});
    if ('ResizeObserver' in window) {
      const knownHeights = new WeakMap();
      const sectionSizes = new ResizeObserver(entries => {
        let changed = false;
        entries.forEach(entry => {
          const height = entry.contentRect.height;
          const previous = knownHeights.get(entry.target);
          knownHeights.set(entry.target, height);
          if (previous !== undefined && Math.abs(previous - height) > 1) changed = true;
        });
        if (changed) scheduleScrollRefresh(180);
      });
      $$('.section').forEach(section => sectionSizes.observe(section));
    }
    const themeObserver = new MutationObserver(queue);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    scheduleScrollRefresh(80);
  }

  /* #MOTION-FUNCTION-SAFEMODULE › دالة safeModule | Function safeModule */
  function safeModule(name, fn){
    try { fn(); }
    catch(error){ console.error('[portfolio animation: '+name+']', error); }
  }

  /* #MOTION-FUNCTION-INIT › دالة init | Function init */
  function init(){
    safeModule('section visibility',initSectionVisibility);
    safeModule('smart navbar',initSmartNavbar);
    safeModule('IDE tab motion',initTabPanelMotion);
    safeModule('button ripples',initButtonRipples);
    safeModule('project thumbnail tilt',initProjectTilt);
    if(reduce || !hasGsap){safeModule('back-to-top fallback',initBackToTopFallback);return;}
    try { gsap.registerPlugin(ScrollTrigger, Flip); }
    catch(error){ console.error('[portfolio animation: plugins]',error);safeModule('back-to-top fallback',initBackToTopFallback);return; }
    window.startPortfolioScroll = initLenis;
    window.playPortfolioHeroIntro = () => {
      safeModule('hero entrance',()=>{
        initHero(true);
        /* #NAVBAR-FIXED — Preserve the one-time intro entrance and clear its temporary transform. */
        const navbar=$('#navbar');
        if(navbar) gsap.fromTo(navbar,{y:-70,opacity:0},{y:0,opacity:1,duration:.78,ease:'power4.out',clearProps:'transform,opacity'});
      });
    };

    const desktopMotion = gsap.matchMedia();
    desktopMotion.add('(min-width: 769px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      safeModule('section reveals',initStorySections);
      safeModule('projects',initProjects);
      safeModule('code editor',initCodeEditor);
      safeModule('contact',initContactMotion);
    });
    safeModule('page details',initPageDetails);
    safeModule('scroll refresh',installRefreshHooks);
  }

  /* #MOTION-NAVBAR — Passive, frame-throttled direction tracking; never hides an open/focused menu. */
  function initSmartNavbar(){
    const navbar=$('#navbar');
    if(!navbar||reduce)return;
    navbar.classList.add('motion-nav-ready');
    let lastY=window.scrollY||0,direction=0,distance=0,frame=0;
    const show=()=>navbar.classList.remove('motion-nav-hidden');
    const update=()=>{
      frame=0;
      const y=window.scrollY||0;
      const menuOpen=document.documentElement.classList.contains('mobile-menu-open');
      const focusVisible=navbar.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');
      if(document.hidden||menuOpen||focusVisible||y<96){show();direction=0;distance=0;lastY=y;return;}
      const delta=y-lastY;lastY=y;
      if(Math.abs(delta)<1)return;
      const nextDirection=delta>0?1:-1;
      distance=nextDirection===direction?distance+Math.abs(delta):Math.abs(delta);
      direction=nextDirection;
      if(distance>=12){navbar.classList.toggle('motion-nav-hidden',direction>0&&y>110);distance=0;}
    };
    const queue=()=>{if(!frame)frame=requestAnimationFrame(update);};
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue,{passive:true});
    window.addEventListener('focusin',show);
    document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else queue();});
    const menuState=new MutationObserver(()=>{if(document.documentElement.classList.contains('mobile-menu-open'))show();});
    menuState.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    queue();
  }

  /* #MOTION-TABS — Fade/settle the existing IDE panel after its original tab handler runs. */
  function initTabPanelMotion(){
    if(reduce)return;
    document.addEventListener('click',event=>{
      const tab=event.target.closest('.ide-tab[data-tab]');
      if(!tab)return;
      const panel=tab.dataset.tab==='architecture'?$('#ideTabArchitecture'):$('#ideTabMetrics');
      if(!panel)return;
      requestAnimationFrame(()=>{
        if(panel.classList.contains('is-hidden'))return;
        panel.classList.remove('motion-tab-enter');
        void panel.offsetWidth;
        panel.classList.add('motion-tab-enter');
        panel.addEventListener('animationend',()=>panel.classList.remove('motion-tab-enter'),{once:true});
      });
    });
  }

  /* #MOTION-BUTTONS — Tiny primary-accent ripples; native clicks and keyboard activation remain untouched. */
  function initButtonRipples(){
    if(reduce)return;
    document.addEventListener('pointerdown',event=>{
      if(event.pointerType==='mouse'&&event.button!==0)return;
      const button=event.target.closest('.btn:not(:disabled)');
      if(!button)return;
      const rect=button.getBoundingClientRect();
      const ripple=document.createElement('i');
      ripple.className='motion-button-ripple';
      ripple.setAttribute('aria-hidden','true');
      ripple.style.left=(event.clientX-rect.left)+'px';
      ripple.style.top=(event.clientY-rect.top)+'px';
      button.classList.add('motion-ripple-host');
      button.append(ripple);
      ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
    },{passive:true});
  }

  /* #MOTION-PROJECT-TILT — Low-amplitude thumbnail tilt only for mouse/trackpad pointers. */
  function initProjectTilt(){
    if(reduce||!matchMedia('(hover: hover) and (pointer: fine)').matches)return;
    const maxTilt=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--anim-tilt-max'))||1.15;
    $$('#projects .project-card,[data-motion-tilt]').forEach(card=>{
      const image=$('img',card);if(!image)return;
      card.classList.add('motion-tilt-ready');
      let frame=0,pending=null;
      const reset=()=>{
        pending=null;
        if(frame){cancelAnimationFrame(frame);frame=0;}
        image.style.setProperty('--motion-tilt-x','0deg');
        image.style.setProperty('--motion-tilt-y','0deg');
      };
      card.addEventListener('pointermove',event=>{
        if(event.pointerType==='touch')return;
        const rect=card.getBoundingClientRect();
        if(!rect.width||!rect.height)return;
        pending={x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height};
        if(frame)return;
        frame=requestAnimationFrame(()=>{
          frame=0;if(!pending||document.hidden)return;
          const x=(pending.y-.5)*-2*maxTilt,y=(pending.x-.5)*2*maxTilt;
          image.style.setProperty('--motion-tilt-x',x.toFixed(2)+'deg');
          image.style.setProperty('--motion-tilt-y',y.toFixed(2)+'deg');
        });
      },{passive:true});
      card.addEventListener('pointerleave',reset,{passive:true});
      card.addEventListener('pointercancel',reset,{passive:true});
      document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
    });
  }

  /* #MOTION-FUNCTION-INITSECTIONVISIBILITY › دالة initSectionVisibility | Function initSectionVisibility */
  function initSectionVisibility(){
    if(!('IntersectionObserver' in window))return;
    const sections=$$('.hero-section,.section');
    if(!sections.length)return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.classList.toggle('is-in-view',entry.isIntersecting)),{rootMargin:'90px 0px',threshold:0});
    sections.forEach(section=>observer.observe(section));
  }

  /* #BACKTOTOP › زر الرجوع للأعلى | Back-to-top interaction. */
  /* #MOTION-FUNCTION-INITBACKTOTOPFALLBACK › دالة initBackToTopFallback | Function initBackToTopFallback */
  /* #NAVBAR-FIXED — Back-to-top scroll behavior remains independent of header visibility. */
  function initBackToTopFallback(){
    const top=$('#backToTop');if(!top)return;
    top.setAttribute('tabindex','0');top.setAttribute('aria-label',window.portfolioI18n?.t('aria.backToTop') || '');
    if(!$('.motion-top-ring',top)){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');svg.classList.add('motion-top-ring');const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('cx','28');circle.setAttribute('cy','28');circle.setAttribute('r','26');circle.setAttribute('fill','none');circle.setAttribute('stroke','currentColor');circle.setAttribute('stroke-width','1.5');circle.setAttribute('stroke-dasharray','163.36');circle.setAttribute('stroke-dashoffset','163.36');svg.append(circle);top.prepend(svg)}
    if(!$('.motion-top-percent',top)){const label=document.createElement('span');label.className='motion-top-percent';label.setAttribute('aria-hidden','true');label.textContent='0%';top.append(label)}
    const circle=$('.motion-top-ring circle',top),label=$('.motion-top-percent',top);
    window.updatePortfolioProgress=(y=window.scrollY,max=document.documentElement.scrollHeight-innerHeight)=>{const p=max?Math.min(1,Math.max(0,y/max)):0;if(circle)circle.style.strokeDashoffset=String(163.36*(1-p));if(label)label.textContent=Math.round(p*100)+'%'};
    window.updatePortfolioProgress();
    /* #MOTION-EVENT-05 › معالج حدث | Event handler */
    top.addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:reduce?'auto':'smooth'})});
  }

  /* Lenis uses GSAP's ticker so there is only one animation clock. */
  /* #MOTION-FUNCTION-INITLENIS › دالة initLenis | Function initLenis */
  function stopLenisForTouch(){
    if(!lenis)return;
    const activeLenis=lenis;
    activeLenis.destroy();
    lenis=null;
    if(window.portfolioLenis===activeLenis)window.portfolioLenis=null;
  }
  function initLenis(){
    if(nativeTouchScroll.matches){stopLenisForTouch();return;}
    if(lenis) return lenis;
    if(!window.Lenis) return;
    lenis = new Lenis({lerp:0.12,smoothWheel:true,smoothTouch:false,anchors:true});
    window.portfolioLenis=lenis;
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(t=>lenis.raf(t*1000));
    gsap.ticker.lagSmoothing(0);
  }
  nativeTouchScroll.addEventListener?.('change', event => { if(event.matches) stopLenisForTouch(); });

  /* #I18N-FIX / Split only translated dictionary values; never cache or reread rendered text. */
  function splitInto(el, text) {
    if (!el) return;
    const isArabic = /[؀-ۿ]/.test(text);
    el.setAttribute('dir', isArabic ? 'rtl' : 'ltr');
    el.setAttribute('lang', isArabic ? 'ar' : 'en');
    el.style.unicodeBidi = 'isolate';
    el.setAttribute('aria-label', text);
    el.textContent = '';

    const words = text.trim().split(/\s+/).filter(Boolean);
    words.forEach((word, index) => {
      const mask = document.createElement('span');
      mask.className = 'motion-word-mask';
      const token = document.createElement('span');
      token.className = 'w motion-word';
      token.textContent = word;
      token.setAttribute('aria-hidden', 'true');
      mask.appendChild(token);
      el.appendChild(mask);
      if (index < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  }

  function revertSplit(el) {
    const words = el.querySelectorAll('.w');
    if (window.gsap) gsap.killTweensOf(words);
    const key = el.getAttribute('data-i18n');
    el.textContent = window.portfolioI18n?.t(key) || '';
    el.removeAttribute('aria-label');
    el.removeAttribute('dir');
    el.removeAttribute('lang');
    el.style.removeProperty('unicode-bidi');
  }

  function revertAllSplits() {
    document.querySelectorAll('[data-split]').forEach(revertSplit);
  }

  function initSplits({ animate = true } = {}) {
    const targets = [];
    document.querySelectorAll('[data-split]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const text = window.portfolioI18n?.t(key) || '';
      if (window.gsap) gsap.killTweensOf(el.querySelectorAll('.w'));
      splitInto(el, text);
      targets.push(...el.querySelectorAll('.w'));
    });

    if (!animate || reduce || !hasGsap) {
      if (window.gsap && targets.length) gsap.set(targets, { clearProps: 'all' });
      return;
    }
    if (targets.length) {
      gsap.fromTo(targets, { yPercent: 115 }, {
        yPercent: 0,
        duration: .95,
        stagger: .075,
        ease,
        delay: .16,
        clearProps: 'transform'
      });
    }
  }

  /* #I18N-FIX / The language controller owns split teardown and rebuild. */
  window.portfolioSplitText = { splitInto, revertSplit, revertAllSplits, initSplits };
  window.refreshPortfolioMotion = () => scheduleScrollRefresh(120);

  /* #HERO › حركة الواجهة الرئيسية | Hero motion */
  function initHero(photoAlreadyRevealed=false){
    window.portfolioSplitText?.initSplits({ animate: false });
    gsap.fromTo('.hero-title .motion-word',{yPercent:115},{yPercent:0,duration:.95,stagger:.075,ease,delay:.16});
    gsap.fromTo('.status-indicator-badge',{y:12,opacity:0},{y:0,opacity:1,duration:.65,ease,delay:.22});
    gsap.fromTo('.hero-description',{y:16,opacity:0},{y:0,opacity:1,duration:.72,ease,delay:.45});
    gsap.fromTo('.hero-cta-group .btn',{y:14,opacity:0},{y:0,opacity:1,duration:.6,stagger:.1,ease,delay:.55});
    /* #HERO-PHOTO — reveal portrait details from the existing intro handoff. */
    const hero=$('.hero-section');
    if(hero){
      hero.classList.add('hero-entrance-active');
      if(photoAlreadyRevealed)hero.classList.add('hero-photo-landed');
      window.setTimeout(()=>hero.classList.remove('hero-entrance-active','hero-photo-landed'),2200);
    }
    gsap.fromTo('.hero-tech-badges .tech-badge',{y:18,opacity:0},{y:0,opacity:1,duration:.55,stagger:.075,ease,delay:.6});
    /* #HERO-TYPED — Wipe the translucent frame from the active language's inline start. */
    const terminal=$('#heroTerminal');
    if(terminal){
      const headlineWords=document.querySelectorAll('.hero-title .motion-word').length;
      const headlineFinish=.16+.95+Math.max(0,headlineWords-1)*.075;
      const rtl=document.documentElement.dir==='rtl';
      const terminalStart=rtl?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
      gsap.set(terminal,{clipPath:terminalStart});
      gsap.fromTo(terminal,
        {clipPath:terminalStart},
        {clipPath:'inset(0 0 0 0)',duration:.6,delay:headlineFinish+.06,ease:'power3.out',immediateRender:false,clearProps:'clipPath',onComplete:()=>window.startHeroTerminalTyping?.()}
      );
    }
    if(!heroLoopsStarted){
      heroLoopsStarted=true;
      const heroMedia=gsap.matchMedia();
      heroMedia.add('(min-width: 769px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',()=>{
        const hero=$('.hero-section');
        const badgeTween=gsap.to('.hero-tech-badges .tech-badge',{y:'-=3',duration:2.8,repeat:-1,yoyo:true,stagger:.14,ease:'sine.inOut',delay:1.35});
        const stamp=$('.motion-orbit-stamp');
        const stampTween=stamp?gsap.to(stamp,{rotation:360,duration:26,ease:'none',repeat:-1}):null;
        let inView=false,pageVisible=!document.hidden;
        const sync=()=>{if(inView&&pageVisible){badgeTween.resume();stampTween?.resume()}else{badgeTween.pause();stampTween?.pause()}};
        const observer=hero&&'IntersectionObserver'in window?new IntersectionObserver(entries=>{inView=entries[0]?.isIntersecting||false;sync()},{threshold:.02}):null;
        if(observer)observer.observe(hero);else inView=true;
        const visibility=()=>{pageVisible=!document.hidden;sync()};
        /* #MOTION-EVENT-06 › معالج حدث | Event handler */
        document.addEventListener('visibilitychange',visibility);sync();
        return()=>{observer?.disconnect();document.removeEventListener('visibilitychange',visibility);badgeTween.kill();stampTween?.kill()};
      });
    }

  }

  /* Varied section entrances: editorial clipping, masked headings, moving rules. */
  /* #MOTION-FUNCTION-INITSTORYSECTIONS › دالة initStorySections | Function initStorySections */
  function initStorySections(){
    $$('.section').forEach((section,index)=>{
      /* #TECH-ASSEMBLY / skills-line owns the stack title. */
      if(section.id==='skills') return;
      const header=$('.section-header',section);
      if(header){gsap.fromTo(header,{clipPath:'inset(0 0 18% 0)',y:24,opacity:0},{clipPath:'inset(0 0 0% 0)',y:0,opacity:1,duration:.9,ease,scrollTrigger:{trigger:header,start:'top 86%',once:true}})}
      const line=$('.title-bar',section);
      if(line){line.classList.add('motion-section-line');gsap.fromTo(line,{scaleX:0},{scaleX:1,duration:.95,ease:'power4.inOut',scrollTrigger:{trigger:line,start:'top 90%',once:true}})}
      const title=$('.section-title',section);
      if(title && section.id!=='projects') gsap.fromTo(title,{x:document.documentElement.dir==='rtl'?24:-24},{x:document.documentElement.dir==='rtl'?-18:18,ease:'none',scrollTrigger:{trigger:title,start:'top bottom',end:'bottom top',scrub:1.1}});
      /* #BIO-ENTRANCE / Cards and feature rows use one vanilla .play sequence. */
      if(section.id!=='about'){
        const about=section.querySelector('.about-text-card');
        if(about)gsap.fromTo(about,{x:document.documentElement.dir==='rtl'?30:-30,opacity:0},{x:0,opacity:1,duration:.9,ease,scrollTrigger:{trigger:about,start:'top 82%',once:true}});
        const editor=section.querySelector('.ide-terminal-card');
        if(editor)gsap.fromTo(editor,{clipPath:'inset(0 0 100% 0)',y:25},{clipPath:'inset(0 0 0% 0)',y:0,duration:1.05,ease:'power4.inOut',scrollTrigger:{trigger:editor,start:'top 84%',once:true}});
        $$('.pillar-item',section).forEach((el,i)=>gsap.fromTo(el,{x:document.documentElement.dir==='rtl'?18:-18,opacity:0},{x:0,opacity:1,duration:.6,delay:i*.07,ease,scrollTrigger:{trigger:el,start:'top 92%',once:true}}));
      }
      $$('.section-tag-svg path,.section-tag-svg line,.section-tag-svg polyline,.section-tag-svg circle,.section-tag-svg rect',section).forEach(path=>{try{const len=path.getTotalLength();gsap.set(path,{strokeDasharray:len,strokeDashoffset:len});gsap.to(path,{strokeDashoffset:0,duration:.8,ease:'power2.out',scrollTrigger:{trigger:section,start:'top 78%',once:true}})}catch(_){}});
      if(index===0) return;
    });
  }

  /* FLIP snapshots in capture phase, before the site's original filter handler runs. */
  /* #PROJECTS › حركة المشاريع | Project motion */
  function initProjects(){
    const cards=$('.project-card'),grid=$('#projectsGrid'); if(!cards.length||!grid)return;
    /* #PROJECTS-STORY / the pinned story owns project transitions when mounted. */
    if(grid.classList.contains('projects-story-active'))return;
     cards.forEach(card=>card.classList.add('motion-project-card'));
    $$('.project-card img').forEach(img=>gsap.fromTo(img,{clipPath:'inset(8% 8% 8% 8%)'},{clipPath:'inset(0% 0% 0% 0%)',duration:.8,ease,scrollTrigger:{trigger:img,start:'top 90%',once:true}}));
    /* #MOTION-EVENT-09 › معالج حدث | Event handler */
    document.addEventListener('click',e=>{
      const button=e.target.closest('.filter-btn');if(!button)return;
      if(!matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches)return;
      const before=Flip.getState(cards,{props:'opacity,transform'});
      requestAnimationFrame(()=>Flip.from(before,{duration:.72,ease:'power4.inOut',absolute:false,stagger:.025,scale:true,onEnter:els=>gsap.fromTo(els,{opacity:0,y:18,scale:.98},{opacity:1,y:0,scale:1,duration:.55,stagger:.04,ease}),onLeave:els=>gsap.to(els,{opacity:0,y:-8,duration:.25,ease:'power2.in'} )}));
    },true);
    ScrollTrigger.batch(cards,{start:'top 91%',once:true,onEnter:els=>gsap.fromTo(els,{y:24,opacity:0},{y:0,opacity:1,duration:.72,stagger:.08,ease})});
  }

  /* Code types as words (English code is safe to split); restore syntax markup after completion. */
  /* #MOTION-FUNCTION-TYPEEDITOR › دالة typeEditor | Function typeEditor */
  function typeEditor(panel){
    if(!panel||panel.classList.contains('is-hidden'))return;
    const code=$('.code-block',panel);if(!code||code.dataset.motionTyped==='true')return;
    code.dataset.motionTyped='true';const original=code.innerHTML, plain=code.textContent;const tokens=plain.match(/\s+|[^\s]+/g)||[];let index=0,output='';
    code.textContent='';const caret=document.createElement('i');caret.className='motion-code-caret';code.append(caret);
    const step=()=>{if(!code.isConnected)return;if(index>=tokens.length){code.innerHTML=original;return}output+=tokens[index++];code.textContent=output;code.append(caret);setTimeout(step,25)};step();
  }
  /* #MOTION-FUNCTION-INITCODEEDITOR › دالة initCodeEditor | Function initCodeEditor */
  function initCodeEditor(){
    /* #BIO-ENTRANCE / bio-entrance.js types this editor with a cancellable vanilla loop. */
    if($('#about #ideTerminal')) return;
    const panels=$$('.ide-body');if(!panels.length)return;
    const run=()=>panels.forEach(typeEditor);
    const editor=$('#ideTerminal')||$('.ide-terminal-card');if(editor){ScrollTrigger.create({trigger:editor,start:'top 78%',once:true,onEnter:run})}
    /* #MOTION-EVENT-10 › معالج حدث | Event handler */
    $$('.ide-tab').forEach(tab=>tab.addEventListener('click',()=>setTimeout(()=>{const key=tab.dataset.tab;const panel=key==='architecture'?$('#ideTabArchitecture'):$('#ideTabMetrics');typeEditor(panel)},40)));
  }

  /* #MOTION-FUNCTION-INITPAGEDETAILS › دالة initPageDetails | Function initPageDetails */
  /* #NAVBAR-FIXED — Page details contain no scroll-direction header handling. */
  function initPageDetails(){
    const top=$('#backToTop');
    if(top){
      top.setAttribute('tabindex','0');top.setAttribute('aria-label',window.portfolioI18n?.t('aria.backToTop') || '');
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');svg.classList.add('motion-top-ring');
      const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');circle.setAttribute('cx','28');circle.setAttribute('cy','28');circle.setAttribute('r','26');circle.setAttribute('fill','none');circle.setAttribute('stroke','currentColor');circle.setAttribute('stroke-width','1.5');circle.setAttribute('stroke-dasharray','163.36');circle.setAttribute('stroke-dashoffset','163.36');svg.append(circle);top.prepend(svg);
      const percent=document.createElement('span');percent.className='motion-top-percent';percent.setAttribute('aria-hidden','true');percent.textContent='0%';top.append(percent);
      window.updatePortfolioProgress=(y=window.scrollY,max=document.documentElement.scrollHeight-innerHeight)=>{const p=max?Math.min(1,Math.max(0,y/max)):0;circle.style.strokeDashoffset=String(163.36*(1-p));percent.textContent=Math.round(p*100)+'%'};
      window.updatePortfolioProgress();
      if(matchMedia('(hover: hover) and (pointer: fine)').matches){
        /* #MOTION-EVENT-11 › معالج حدث | Event handler */
        top.addEventListener('pointerdown',e=>{if(e.button!==0)return;gsap.to(top,{scale:.9,duration:.1,ease:'power2.out',yoyo:true,repeat:1});const r=top.getBoundingClientRect(),rip=document.createElement('i');rip.className='motion-top-ripple';rip.style.left=(e.clientX-r.left)+'px';rip.style.top=(e.clientY-r.top)+'px';top.append(rip);gsap.fromTo(rip,{scale:0,opacity:.65},{scale:3.5,opacity:0,duration:.55,ease:'power3.out',onComplete:()=>rip.remove()})});
      }
      /* #MOTION-EVENT-12 › معالج حدث | Event handler */
      top.addEventListener('click',e=>{e.preventDefault();const distance=window.scrollY,duration=.65+Math.min(1.15,distance/Math.max(1,document.documentElement.scrollHeight)*2.3);if(window.portfolioLenis)window.portfolioLenis.scrollTo(0,{duration,easing:t=>1-Math.pow(1-t,4)});else window.scrollTo({top:0,behavior:reduce?'instant':'smooth'})});
      top.querySelectorAll('.motion-top-arrow').forEach(arrow=>arrow.setAttribute('aria-hidden','true'));
    }
    /* #MOTION-EVENT-13 › معالج حدث | Event handler */
    document.addEventListener('click',e=>{const target=e.target.closest('#themeToggle');if(!target)return;const bg=getComputedStyle(document.documentElement).getPropertyValue('--bg-base').trim();const wipe=document.createElement('div');Object.assign(wipe.style,{position:'fixed',inset:'0',zIndex:'18000',pointerEvents:'none',background:bg,clipPath:'circle(150% at '+(e.clientX||innerWidth/2)+'px '+(e.clientY||innerHeight/2)+'px)'});document.body.append(wipe);requestAnimationFrame(()=>gsap.to(wipe,{clipPath:'circle(0% at '+(e.clientX||innerWidth/2)+'px '+(e.clientY||innerHeight/2)+'px)',duration:.72,ease:'power4.inOut',onComplete:()=>wipe.remove()}))},true);
  }

  /* #CONTACT › حركة نموذج التواصل | Contact motion */
  function initContactMotion(){
    /* #MOTION-EVENT-14 › معالج حدث | Event handler */
    $$('.form-input,.form-textarea').forEach(input=>{input.addEventListener('focus',()=>gsap.to(input.closest('.form-field-group'),{scale:1.006,duration:.28,ease:'power2.out'}));input.addEventListener('blur',()=>gsap.to(input.closest('.form-field-group'),{scale:1,duration:.3,ease:'power2.out'}))});
    /* #MOTION-EVENT-15 › معالج حدث | Event handler */
    $$('.meta-link').forEach(link=>{link.addEventListener('pointerenter',()=>gsap.to(link,{x:document.documentElement.dir==='rtl'?-5:5,duration:.32,ease:'power3.out'}));link.addEventListener('pointerleave',()=>gsap.to(link,{x:0,duration:.4,ease:'power3.out'}))});
    /* #MOTION-EVENT-16 › معالج حدث | Event handler */
    const form=$('#contactForm'),submit=$('#submitBtn');if(form&&submit)form.addEventListener('submit',()=>{submit.classList.remove('motion-submit-active');void submit.offsetWidth;submit.classList.add('motion-submit-active');setTimeout(()=>submit.classList.remove('motion-submit-active'),700)});
  }

  /* #MOTION-EVENT-17 › معالج حدث | Event handler */
  document.addEventListener('DOMContentLoaded',init,{once:true});
})();
