const menu = document.getElementById('menu');
const nav = document.getElementById('nav');
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
});
nav.addEventListener('click', () => {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
});

const filters = document.querySelectorAll('.filters button');
const tools = document.querySelectorAll('.tools li');
filters.forEach(btn => btn.addEventListener('click', () => {
  filters.forEach(b => b.setAttribute('aria-pressed', b === btn));
  tools.forEach(t => t.hidden = btn.dataset.f !== 'all' && t.dataset.c !== btn.dataset.f);
}));

const copy = document.getElementById('copy');
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('maimmahmoud11.11@gmail.com');
    copy.textContent = 'Copied';
  } catch {
    copy.textContent = 'Copy it from the email link';
  }
});

document.getElementById('year').textContent = new Date().getFullYear();

// ضيف هنا المشاريع والشهادات الحقيقية: { title: 'الاسم', text: 'الوصف', link: 'https://...' }
const data = { projects: [], certs: [] };
document.querySelectorAll('[data-list]').forEach(list => {
  const items = data[list.dataset.list];
  (items.length ? items : [{ title: 'Coming soon', text: 'Details are on the way.' }]).forEach(item => {
    const li = document.createElement('li');
    const h = document.createElement('h3');
    const p = document.createElement('p');
    h.textContent = item.title;
    p.textContent = item.text;
    li.append(h, p);
    if (item.link) {
      const a = document.createElement('a');
      a.href = item.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'View details';
      li.append(a);
    }
    list.append(li);
  });
});

document.getElementById('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const text = encodeURIComponent(`${document.documentElement.lang === "ar" ? "أنا" : "I’m"} ${f.get('name')}\n${f.get('msg')}`);
  window.open(`https://wa.me/201125262863?text=${text}`, '_blank', 'noopener');
});

const AR = {"Menu": "القائمة", "About": "عني", "Skills": "المهارات", "Method": "منهجية العمل", "Tools": "الأدوات", "Projects": "المشاريع", "Certifications": "الشهادات", "Contact": "تواصل", "I think like an attacker, so you stay safe.": "بفكّر زي المهاجم، عشان تفضل إنت في أمان.", "I’m Mai Magdy, a cybersecurity and penetration testing specialist with 4 years of experience. I find the flaw before someone else does, and hand you the proof and the fix.": "أنا مي مجدي، متخصصة أمن سيبراني واختبار اختراق بخبرة 4 سنين. بدوّر على الثغرة قبل ما غيري يلاقيها، وبسلّمك الدليل والحل.", "Message me on WhatsApp": "ابعتلي على واتساب", "See how I work": "شوف بشتغل إزاي", "Security isn’t a product you buy. It’s constant testing.": "الأمان مش منتج بتشتريه، ده اختبار مستمر.", "Every system looks fine until someone tries to break it. My job is to try first, with the owner’s permission and within an agreed scope, then show you where an attacker gets in, how far they get, and how to shut the door.": "أي سيستم شكله سليم لحد ما حد يجرّب يكسره. شغلي إني أجرّب الأول، بإذن صاحب السيستم وفي حدود متفق عليها، وأوريك المهاجم ممكن يدخل منين، ويوصل لفين، وتقفل الباب إزاي.", "A vulnerability without proof is just an opinion, and a report without a fix is just a scare. So every finding comes with evidence, severity and a remedy.": "الثغرة من غير إثبات مجرد رأي، والتقرير من غير حل مجرد تخويف. عشان كده كل نتيجة بتطلع بدليلها وخطورتها وطريقة علاجها.", "What I protect": "بحمي إيه؟", "Web penetration testing": "اختبار اختراق الويب", "Authentication, access control and injection flaws, following OWASP.": "ثغرات الدخول والصلاحيات والحقن، على منهج OWASP.", "Network security": "أمن الشبكات", "Exposed hosts, open services and weak configurations.": "الأجهزة المكشوفة والخدمات المفتوحة والإعدادات الضعيفة.", "Password testing": "اختبار كلمات السر", "Measuring password strength and login policies before they break.": "قياس قوة كلمات السر وسياسات الدخول قبل ما تتكسر.", "Post-exploitation": "ما بعد الاختراق", "Tracing escalation and lateral movement paths inside the network.": "تتبع مسارات التصعيد والتمدد جوه الشبكة.", "Traffic analysis": "تحليل حركة الشبكة", "Reading packets and spotting unprotected data.": "قراءة الباكتس وكشف البيانات اللي ماشية من غير حماية.", "Reporting and remediation": "تقارير وعلاج", "Clear severity, evidence and prioritised fix steps.": "خطورة واضحة، دليل، وخطوات إصلاح بالترتيب.", "From agreement to report": "من أول الاتفاق لحد التقرير", "Testing phases based on PTES.": "مراحل الاختبار حسب PTES.", "Scoping": "الاتفاق على النطاق", "What gets tested, when, and what stays untouched.": "إيه اللي هيتختبر، وإمتى، وإيه الممنوع لمسه.", "Intelligence gathering": "جمع المعلومات", "Everything an attacker can learn about you from outside.": "كل اللي المهاجم يقدر يعرفه عنك من بره.", "Threat modeling": "نمذجة التهديدات", "Who might target you, and what they want.": "مين ممكن يستهدفك، وعايز إيه.", "Vulnerability analysis": "تحليل الثغرات", "Separating real weaknesses from false alarms.": "فرز نقط الضعف الحقيقية من الإنذارات الكاذبة.", "Exploitation": "الاستغلال", "Proving the risk without harming the business.": "إثبات الخطر عملياً من غير ما نأذي الشغل.", "Measuring how far an attacker can spread.": "قياس المهاجم يقدر يتمدد لحد فين.", "Reporting": "التقرير", "A summary for management, details and fixes for the technical team.": "ملخص للإدارة، وتفاصيل وخطوات علاج للفريق التقني.", "Web application testing": "اختبار تطبيقات الويب", "Attacker tactics and techniques": "تكتيكات وأساليب المهاجمين", "Security testing guide": "دليل الاختبار الأمني", "The arsenal": "الترسانة", "Pick a phase to see its tools.": "اختار المرحلة وشوف أدواتها.", "All": "الكل", "Recon": "الاستطلاع", "Web": "الويب", "Passwords": "كلمات السر", "Analysis": "التحليل", "Post-access": "بعد الدخول", "4 years in cybersecurity": "4 سنين في الأمن السيبراني", "Every system has a different weak spot, so I never stop learning: new attacks, new tools and stronger defences.": "كل نظام ليه نقطة ضعف مختلفة، وعشان كده التعلم عندي ما بيقفش: تقنيات هجوم جديدة، أدوات جديدة، وطرق دفاع أقوى.", "Test your defences before someone else does.": "اختبر دفاعاتك قبل ما حد تاني يختبرها.", "WhatsApp": "واتساب", "Phone": "تليفون", "Email": "الإيميل", "Copy email": "انسخ الإيميل", "Your name": "اسمك", "Your message": "رسالتك", "Send on WhatsApp": "ابعت على واتساب", "© ": "© ", "Mai Magdy. All testing is done with written permission.": "مي مجدي. كل الاختبارات بتتم بتصريح مكتوب.", "Coming soon": "قريباً", "Details are on the way.": "التفاصيل بتتضاف.", "View details": "شوف التفاصيل", "Copied": "اتنسخ", "Copy it from the email link": "انسخه يدوي من اللينك"};
const EN = Object.fromEntries(Object.entries(AR).map(([en, ar]) => [ar, en]));
const saveSetting = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const readSetting = k => { try { return localStorage.getItem(k); } catch { return null; } };
const press = (selector, key, value) => document.querySelectorAll(selector)
  .forEach(x => x.setAttribute('aria-pressed', x.dataset[key] === value));
AR.Home = 'الرئيسية';
EN['الرئيسية'] = 'Home';

function setLang(lang) {
  const root = document.documentElement;
  if (root.lang !== lang) {
    const map = lang === 'ar' ? AR : EN;
    const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const key = node.nodeValue.trim();
      if (Object.hasOwn(map, key)) node.nodeValue = node.nodeValue.replace(key, map[key]);
    }
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }
  press('[data-lang]', 'lang', lang);
  saveSetting('lang', lang);
}
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  press('[data-theme-btn]', 'themeBtn', theme);
  saveSetting('theme', theme);
}

const title = document.querySelector('h1');
const syncTitle = () => title.dataset.t = title.textContent.trim();
document.querySelectorAll('[data-lang]').forEach(x => x.addEventListener('click', () => { setLang(x.dataset.lang); syncTitle(); }));
document.querySelectorAll('[data-theme-btn]').forEach(x => x.addEventListener('click', () => setTheme(x.dataset.themeBtn)));
setTheme(readSetting('theme') || 'dark');
setLang(readSetting('lang') || 'en');
syncTitle();

// تمييز القسم الحالي في الهيدر
const links = [...nav.querySelectorAll('a')];
const spy = () => {
  let current = links[0];
  links.slice(1).forEach(l => {
    const s = document.querySelector(l.getAttribute('href'));
    if (s.getBoundingClientRect().top < window.innerHeight * 0.4) current = l;
  });
  links.forEach(l => l.classList.toggle('on', l === current));
};
addEventListener('scroll', spy, { passive: true });
spy();
