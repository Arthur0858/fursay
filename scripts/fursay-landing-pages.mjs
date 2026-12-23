import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { inlineSubscribe } from "./inline-subscribe.mjs";
import { sisterSiteLink } from "./sister-site-footer.mjs";

const ORIGIN = "https://fursay.com";
const ADSENSE_ACCOUNT = "ca-pub-4093856660317740";
const GA_HEAD = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-4CVTMWFRQN"></script>\n<script defer src="/js/ga4-20261120o.js"></script>';

const STYLESHEETS = [
  "/css/picture-world-tools-20260613-products1.css",
  "/css/brand-storybook-20260717-v1.css",
  "/css/inline-subscribe-20261101.css",
  "/css/editorial-20261102-v1.css",
  "/css/site-accessibility-20261002-v1.css",
];

const FOOTER_SCRIPTS = [
  '<script src="/js/site-shared-20261120m-click-inline.js"></script>',
  '<script src="/js/turnstile-subscribe-20261110-v1.js" defer></script>',
  '<script src="/js/modal-accessibility-20261002-v1.js"></script>',
].join("");

const ORGANIZATION_SCHEMA = {
  "@type": "Organization",
  "@id": `${ORIGIN}/#organization`,
  name: "Fursay",
  url: ORIGIN,
  email: "contact@fursay.com",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: "contact@fursay.com",
    availableLanguage: ["English", "Traditional Chinese", "Arabic"],
  },
};

function esc(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function icon(name) {
  return `<svg class="brand-icon" aria-hidden="true"><use href="/images/brand-icons.svg#${name}"></use></svg>`;
}

function faqList(items) {
  return `<div class="brand-faq">${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`;
}

function renderHead({
  lang,
  dir = "ltr",
  path,
  title,
  description,
  ogImage,
  ogImageAlt,
  ogLocale,
  alternates,
  ogLocaleAlternates = [],
}) {
  const canonical = `${ORIGIN}${path}`;
  const image = `${ORIGIN}${ogImage}`;
  const cssTags = STYLESHEETS.map((href) => `<link rel="stylesheet" href="${href}">`).join("");
  const hreflangMap = alternates || { [lang]: canonical, "x-default": canonical };
  const alternateTags = Object.entries(hreflangMap).map(
    ([hreflang, href]) => `<link rel="alternate" hreflang="${hreflang}" href="${href}">`,
  );
  const ogAlternateLocaleTags = ogLocaleAlternates.map(
    (locale) => `<meta property="og:locale:alternate" content="${locale}">`,
  );
  return [
    `<!doctype html><html lang="${lang}"${dir === "rtl" ? ' dir="rtl"' : ""}><head>`,
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<meta name="google-adsense-account" content="${ADSENSE_ACCOUNT}">`,
    `<link rel="canonical" href="${canonical}">`,
    ...alternateTags,
    '<link rel="icon" href="/favicon.svg">',
    '<meta name="theme-color" content="#2d6a4f">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Fursay">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${canonical}">`,
    `<meta property="og:image" content="${image}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(ogImageAlt)}">`,
    `<meta property="og:locale" content="${ogLocale}">`,
    ...ogAlternateLocaleTags,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${image}">`,
    `<meta name="twitter:image:alt" content="${esc(ogImageAlt)}">`,
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800;900&family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">',
    cssTags,
    GA_HEAD,
    "</head>",
  ].join("");
}

const FREE_STORY_PACK_ALTERNATES = {
  "zh-Hant": `${ORIGIN}/zh/free-story-pack`,
  ar: `${ORIGIN}/ar/free-chinese-story-pack`,
  "x-default": `${ORIGIN}/zh/free-story-pack`,
};

function buildZhFreeStoryPackPage() {
  const path = "/zh/free-story-pack";
  const title = "免費雙語故事包｜Koko 英文情緒故事或 Nour 中文故事，樣本免填 email – Fursay";
  const description = "先免費下載一份樣本：一個故事、一句雙語短句、兩個家長問題、一張 printable。想不定期收到中文陪讀包，再由 18+ 家長填 email 即可。";
  const ogImageAlt = "Fursay 免費雙語故事包樣本預覽";
  const kokoDownload = "/download/koko-printable-sample?source_id=zh_free_story_pack_koko&amp;creator=fursay&amp;placement=zh_free_story_pack";
  const noorDownload = "/download/noor-worksheet-sample?source_id=zh_free_story_pack_noor&amp;creator=fursay&amp;placement=zh_free_story_pack";

  const faqItems = [
    [
      "真的免費嗎？",
      "是的，Koko 與 Nour 的故事包樣本都完全免費，直接點連結即可下載 PDF，不需要填寫 email 或信用卡。",
    ],
    [
      "要印表機嗎？",
      "不用。可列印頁面是加分選項，沒有印表機也能直接用成人手機或平板看畫面，搭配家裡的白紙畫畫或口頭互動。",
    ],
    [
      "如何取消訂閱？",
      "每一封中文電子報底部都有取消訂閱連結，點一下即可隨時退出，也可以寫信至 contact@fursay.com 協助處理。",
    ],
    [
      "會收集孩子資料嗎？",
      "不會。本頁與電子報表單僅供年滿 18 歲的家長與照顧者使用，不要求也不收集孩子的姓名、年齡、學校或任何個人資料。",
    ],
  ];

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: title,
        description,
        url: `${ORIGIN}${path}`,
        inLanguage: "zh-TW",
        publisher: { "@id": `${ORIGIN}/#organization` },
      },
      ORGANIZATION_SCHEMA,
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  const head = renderHead({
    lang: "zh-TW",
    dir: "ltr",
    path,
    title,
    description,
    ogImage: "/og-image.png",
    ogImageAlt,
    ogLocale: "zh_TW",
    alternates: FREE_STORY_PACK_ALTERNATES,
    ogLocaleAlternates: ["ar_SA"],
  });

  const nav = [
    '<nav class="brand-nav" aria-label="中文">',
    '<div class="brand-shell brand-nav__inner">',
    `<a class="brand-nav__logo" href="/zh/">${icon("paw")}<span>Fursay</span></a>`,
    `<div class="brand-nav__links"><a href="/zh/#channels">${icon("story")}故事世界</a><a href="/zh/guides">家長指南</a><a href="/zh/products">${icon("sample")}產品</a><a href="/zh/about">關於</a></div>`,
    `<div class="brand-language" aria-label="語言"><a href="/">EN home</a><a href="${path}" aria-current="page">中文</a><a href="/ar/">العربية الرئيسية</a></div>`,
    "</div>",
    "</nav>",
  ].join("");

  const hero = [
    '<section class="brand-hero">',
    '<div class="brand-shell brand-hero__grid">',
    "<div>",
    `<p class="brand-kicker">${icon("story")}Fursay 免費雙語故事包</p>`,
    "<h1>先領一份免費故事包，再決定要不要訂閱</h1>",
    '<p class="brand-hero__lede">給成年父母與照顧者的輕量共讀樣本。免填 email 就能立即下載 Koko 英文情緒故事或 Nour 中文故事樣本，試過適合家裡步調再決定是否收信。</p>',
    '<div class="brand-actions">',
    `<a class="brand-btn" href="${kokoDownload}" download data-product-sample-download="koko">${icon("sample")}免費下載 Koko 樣本（免填 email）</a>`,
    `<a class="brand-btn brand-btn--secondary" href="${noorDownload}" download data-product-sample-download="noor">免費下載 Nour 樣本（免填 email）</a>`,
    "</div>",
    '<p style="margin-top:16px"><a class="hub-more" href="#choose-world">比較兩個故事世界</a> · <a href="#sample-contents">看看樣本裡有什麼</a> · <a href="#parent-email">18+ 家長 email 訂閱</a></p>',
    "</div>",
    '<div class="brand-hero__art"><picture><source srcset="/images/chars/koko.avif" type="image/avif"><img src="/images/chars/koko.webp" alt="Koko 森林故事角色插畫" width="1380" height="752"></picture></div>',
    "</div>",
    "</section>",
  ].join("");

  const chooseWorld = [
    '<section class="brand-section brand-section--soft" id="choose-world">',
    '<div class="brand-shell">',
    `<div class="trust-strip"><div class="trust-strip__item">${icon("sample")}<span>免費下載，免填 email</span></div><div class="trust-strip__item">${icon("trust")}<span>由 18+ 成人帶領共讀</span></div><div class="trust-strip__item">${icon("privacy")}<span>不收集孩子的個人資料</span></div></div>`,
    '<div class="brand-section-head"><h2>選故事世界</h2><p>依家裡目前想接觸的語言挑一份樣本，點按鈕就能直接下載試用。</p></div>',
    '<div class="product-choice-grid">',
    '<article class="product-choice product-choice--koko" data-product-card="koko-printable-pack">',
    '<div class="product-choice__art"><picture><source srcset="/images/chars/koko.avif" type="image/avif"><img src="/images/chars/koko.webp" alt="Koko 2–8 歲英文情緒故事樣本" width="1380" height="752"></picture></div>',
    '<div class="product-choice__body">',
    '<p class="brand-kicker">2–8 歲・英文情緒故事</p>',
    "<h3>Koko 英文情緒故事</h3>",
    "<p>給想用溫和方式陪 2–8 歲孩子認識英文情緒詞與日常短句的華語家庭，爸媽英文不流利也能輕鬆陪讀。</p>",
    "<ul><li>一個 Koko 森林短篇故事情境</li><li>一句生活可用的英文情緒雙語短句</li><li>兩個用中文就能聊開的家長問題</li><li>一張可列印或對螢幕使用的 printable 活動</li></ul>",
    `<a class="brand-btn" href="${kokoDownload}" download data-product-sample-download="koko">${icon("sample")}免費下載 Koko 樣本（免填 email）</a>`,
    '<p style="margin-top:12px"><a class="hub-more" href="/zh/koko">前往 Koko 故事世界</a> · <a class="hub-more" href="https://www.youtube.com/@KokosForest" target="_blank" rel="noopener">看 Koko YouTube 頻道</a></p>',
    "</div>",
    "</article>",
    '<article class="product-choice product-choice--noor" data-product-card="noor-worksheet-pack">',
    '<div class="product-choice__art"><picture><source srcset="/images/chars/arabic_nour_zayd_together.avif" type="image/avif"><img src="/images/chars/arabic_nour_zayd_together.webp" alt="Nour 3–6 歲中文故事樣本" width="1380" height="752"></picture></div>',
    '<div class="product-choice__body">',
    '<p class="brand-kicker">3–6 歲・中文故事與拼音</p>',
    "<h3>Nour 中文故事</h3>",
    "<p>陪 3–6 歲孩子透過 Nour 與 Zayd 的短篇情境認識基礎中文詞語、拼音與簡單親子互動。</p>",
    "<ul><li>一個 Nour 與 Zayd 的短篇中文故事情境</li><li>一組附拼音的日常中文問候短句</li><li>兩個引導親子對話的家長問題</li><li>一張 3 分鐘就能上手的 printable 學習單</li></ul>",
    `<a class="brand-btn" href="${noorDownload}" download data-product-sample-download="noor">${icon("sample")}免費下載 Nour 樣本（免填 email）</a>`,
    '<p style="margin-top:12px"><a class="hub-more" href="/zh/arabic">前往 Nour 故事世界</a> · <a class="hub-more" href="/zh/products">比較全部免費樣本</a></p>',
    "</div>",
    "</article>",
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const sampleContents = [
    '<section class="brand-section" id="sample-contents">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>樣本裡有什麼</h2><p>每份免費樣本都整理成四個小步驟，讓大人五分鐘內就能開始，不必從零備課。</p></div>',
    '<div class="sample-preview__copy" style="max-width:780px;margin:0 auto">',
    '<ul class="brand-checklist">',
    "<li><strong>故事：</strong>一個短篇故事情境，聚焦單一生活感受或日常招呼，讓孩子很快進入畫面。</li>",
    "<li><strong>雙語短句：</strong>精選一句容易放進日常對話的雙語短句，不必一次背誦長串單字表。</li>",
    "<li><strong>家長問題：</strong>兩個用家裡最熟悉語言就能聊開的提問，陪孩子說出想法或用動作回應。</li>",
    "<li><strong>Printable 活動：</strong>一張輕鬆的畫畫或指圖小活動，幫助故事在關掉螢幕後延續到生活裡。</li>",
    "</ul>",
    '<p class="editorial-today">沒有印表機也能玩：直接用成人手機或平板打開樣本看圖，搭配家裡的白紙畫畫、指圖或比動作就能完成活動。</p>',
    '<p>想先看爸媽英文不流利時怎麼陪讀？可搭配閱讀 <a href="/zh/guides/english-storytime-without-fluent-english">爸媽英文不流利，也能陪孩子讀英文故事</a>，或到 <a href="/zh/products">產品與樣本總覽</a> 查看更多免費資源。</p>',
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const emailSection = [
    '<section class="brand-section brand-section--soft" id="parent-email">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>家長 email 表單</h2><p>適合年滿 18 歲的家長與照顧者；電子報僅以中文寄送；不收集孩子的資料。</p></div>',
    inlineSubscribe("zh", "zh_free_story_pack"),
    "</div>",
    "</section>",
  ].join("");

  const waitlistSection = [
    '<section class="brand-section" id="waitlist">',
    '<div class="brand-shell" style="max-width:780px">',
    "<h2>完整版尚未上市</h2>",
    '<p style="color:var(--brand-muted)">完整版尚未上市，目前沒有販售、價格或結帳連結。若想在未來推出時收到消息，可先試用上方免費樣本，再前往 <a href="/zh/koko">在 Koko 頁加入等候名單</a>，或到 <a href="/zh/arabic">Nour 故事頁追蹤後續資訊</a>。</p>',
    "</div>",
    "</section>",
  ].join("");

  const faqSection = [
    '<section class="brand-section brand-section--soft" id="faq">',
    '<div class="brand-shell">',
    `<div class="brand-section-head"><h2>${icon("faq")} 常見問題</h2></div>`,
    faqList(faqItems),
    "</div>",
    "</section>",
  ].join("");

  const footer = [
    '<footer class="brand-footer">',
    '<div class="brand-shell brand-footer__inner">',
    `<strong>Fursay · ${icon("story")} 給家庭小時光的故事</strong>`,
    `<div class="brand-footer__links"><a href="/zh/about">關於</a><a href="/zh/editorial-method">編輯方法</a><a href="/zh/contact">聯絡與修正</a><a href="/zh/privacy">隱私</a><a href="/zh/terms">使用條款</a><a href="/zh/support">支援</a>${sisterSiteLink("zh")}</div>`,
    "</div>",
    "</footer>",
  ].join("");

  return [
    head,
    '<body class="brand-surface products-brand-page">',
    '<a class="skip-link" href="#main-content">跳到主要內容</a>',
    nav,
    '<main id="main-content" tabindex="-1">',
    hero,
    chooseWorld,
    sampleContents,
    emailSection,
    waitlistSection,
    faqSection,
    "</main>",
    footer,
    `<script type="application/ld+json">${JSON.stringify(schemaGraph)}</script>`,
    FOOTER_SCRIPTS,
    "</body></html>",
  ].join("");
}

function buildArParentsChinesePage() {
  const path = "/ar/parents/chinese-for-kids";
  const title = "تعلّم الصينية للأطفال مع نور وزيد | قصص قصيرة وحزمة مجانية للأهل – Fursay";
  const description = "قصص صينية قصيرة للأطفال من 3 إلى 6 سنوات، مع ترجمة عربية وبينيين ونشاط بسيط بعد المشاهدة. حمّلوا العيّنة المجانية دون بريد إلكتروني.";
  const ogImageAlt = "قصص نور وزيد لتعلّم الصينية للأطفال مع عيّنة مجانية للأهل";
  const noorDownload = "/download/noor-worksheet-sample?source_id=ar_parents_chinese_noor&amp;creator=fursay&amp;placement=ar_parents_chinese";

  const faqItems = [
    [
      "هل العيّنة مجانية فعلًا؟",
      "نعم، العيّنة مجانية بالكامل ويمكنكم تحميل ملف PDF فورًا دون إدخال بريد إلكتروني أو بطاقة دفع.",
    ],
    [
      "هل أحتاج إلى معرفة الصينية؟",
      "لا. تتضمّن العيّنة ترجمة عربية واضحة وإرشادات للأهل مع البينيين، فتكفي بضع دقائق للمشاركة مع الطفل دون خلفية سابقة في الصينية.",
    ],
    [
      "هل النشرة بالعربية؟",
      "لا، بالصينية فقط حاليًا. يمكنكم الاعتماد على العيّنة المجانية وصفحات الموقع العربية من دون الاشتراك في البريد الإلكتروني.",
    ],
    [
      "كيف ألغي الاشتراك؟",
      "تحتوي كل رسالة بريدية على رابط واضح لإلغاء الاشتراك في أي وقت، كما يمكنكم مراسلتنا عبر contact@fursay.com.",
    ],
  ];

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: title,
        description,
        url: `${ORIGIN}${path}`,
        inLanguage: "ar",
        publisher: { "@id": `${ORIGIN}/#organization` },
      },
      ORGANIZATION_SCHEMA,
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  const head = renderHead({
    lang: "ar",
    dir: "rtl",
    path,
    title,
    description,
    ogImage: "/og-noor.png",
    ogImageAlt,
    ogLocale: "ar_SA",
  });

  const nav = [
    '<nav class="brand-nav" aria-label="عربي">',
    '<div class="brand-shell brand-nav__inner">',
    `<a class="brand-nav__logo" href="/ar/">${icon("paw")}<span>Fursay</span></a>`,
    `<div class="brand-nav__links"><a href="/ar/#channels">${icon("story")}عوالم القصص</a><a href="/ar/guides">دليل الوالدين</a><a href="/ar/products">${icon("sample")}المنتجات</a><a href="/ar/about">من نحن</a></div>`,
    `<div class="brand-language" aria-label="اللغة"><a href="/">EN home</a><a href="/zh/">中文首頁</a><a href="${path}" aria-current="page">عربي</a></div>`,
    "</div>",
    "</nav>",
  ].join("");

  const hero = [
    '<section class="brand-hero brand-hero--noor">',
    '<div class="brand-shell brand-hero__grid">',
    "<div>",
    `<p class="brand-kicker">${icon("story")}قصص نور وزيد · للعائلات الناطقة بالعربية</p>`,
    "<h1>الصينية لطفلكم، قصةً واحدة في كل مرة</h1>",
    '<p class="brand-hero__lede">قصص صينية قصيرة للأطفال من 3 إلى 6 سنوات، مع ترجمة عربية وبينيين ونشاط عائلي بسيط بعد المشاهدة. ابدأوا بالعيّنة المجانية فورًا دون بريد إلكتروني.</p>',
    '<div class="brand-actions">',
    `<a class="brand-btn" href="${noorDownload}" download data-product-sample-download="noor">${icon("sample")}حمّلوا العيّنة المجانية الآن</a>`,
    '<a class="brand-btn brand-btn--secondary" href="#try-now">جرّبوا 3 عبارات صينية الآن</a>',
    "</div>",
    '<p style="margin-top:16px"><a class="hub-more" href="#who-is-it-for">لمن هذا؟</a> · <a href="#how-to-use">كيف نستخدم قصة واحدة؟</a> · <a href="#free-pack">الحزمة المجانية</a></p>',
    "</div>",
    '<div class="brand-hero__art"><picture><source srcset="/images/chars/arabic_nour_zayd_together.avif" type="image/avif"><img src="/images/chars/arabic_nour_zayd_together.webp" alt="نور وزيد في قصة صينية قصيرة للأطفال" width="1380" height="752"></picture></div>',
    "</div>",
    "</section>",
  ].join("");

  const whoSection = [
    '<section class="brand-section brand-section--soft" id="who-is-it-for">',
    '<div class="brand-shell">',
    `<div class="trust-strip"><div class="trust-strip__item">${icon("sample")}<span>عيّنة مجانية دون بريد إلكتروني</span></div><div class="trust-strip__item">${icon("trust")}<span>موجّهة للأهل البالغين (18+)</span></div><div class="trust-strip__item">${icon("privacy")}<span>لا نجمع بيانات الأطفال</span></div></div>`,
    '<div class="brand-section-head"><h2>لمن هذا؟</h2><p>للعائلات الناطقة بالعربية التي ترغب في تعريف أطفالها من عمر 3 إلى 6 سنوات باللغة الصينية بهدوء ومن دون دروس طويلة.</p></div>',
    '<div style="max-width:780px;margin:0 auto">',
    "<p>لا يحتاج الأهل إلى معرفة الصينية أو البينيين مسبقًا. تتولى العربية شرح الموقف والأسئلة العائلية، بينما تضيف القصة عبارات صينية قصيرة وواضحة يمكن ترديدها في المنزل من دون ضغط أو اختبار.</p>",
    '<p>تعرّفوا أكثر إلى الشخصيات والقصص في <a href="/ar/arabic">صفحة عالم نور وزيد بالعربية</a>.</p>',
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const howSection = [
    '<section class="brand-section" id="how-to-use">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>كيف نستخدم قصة واحدة؟</h2><p>ثلاث خطوات بسيطة تحوّل قصة قصيرة إلى لحظة عائلية لطيفة.</p></div>',
    '<div class="brand-grid-3">',
    '<article class="brand-info-card"><span class="brand-info-card__number">1</span><h3>شاهدوا أو اقرأوا لحظة قصيرة</h3><p>ابدأوا بقصة قصيرة واحدة مع نور وزيد، وركّزوا على عبارة صينية واحدة فقط في الجلسة.</p></article>',
    '<article class="brand-info-card"><span class="brand-info-card__number">2</span><h3>اشرحوا بالعربية وردّدوا بالبينيين</h3><p>استخدموا الترجمة العربية للفهم، ثم ردّدوا العبارة الصينية معًا بلطف ودون تصحيح قاسٍ.</p></article>',
    '<article class="brand-info-card"><span class="brand-info-card__number">3</span><h3>أنهوا بنشاط في 3 دقائق</h3><p>اسألوا سؤالًا بسيطًا أو ارسموا معًا من ورقة النشاط، وتوقفوا بينما لا يزال الطفل مستمتعًا.</p></article>',
    "</div>",
    '<p style="text-align:center;margin-top:24px"><a class="hub-more" href="/ar/guides/three-minute-chinese-routine">اقرأوا دليل الروتين الصيني في 3 دقائق</a></p>',
    "</div>",
    "</section>",
  ].join("");

  const tryNowSection = [
    '<section class="brand-section brand-section--soft" id="try-now">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>جرّبوا الآن</h2><p>ثلاث تحيات صينية قصيرة يمكنكم قولها مع طفلكم اليوم مع البينيين والمعنى العربي.</p></div>',
    '<div class="brand-grid-3">',
    '<article class="brand-info-card"><h3>你好</h3><p><strong>Nǐ hǎo</strong> — مرحبًا</p><p>استعملوها عند بدء القصة أو عند الترحيب بنور وزيد.</p></article>',
    '<article class="brand-info-card"><h3>谢谢</h3><p><strong>Xièxie</strong> — شكرًا</p><p>ردّدوها بلطف عند تمرير قلم التلوين أو لعبة صغيرة.</p></article>',
    '<article class="brand-info-card"><h3>再见</h3><p><strong>Zàijiàn</strong> — إلى اللقاء</p><p>اختموا بها وقت القصة لإشارة واضحة وهادئة إلى النهاية.</p></article>',
    "</div>",
    '<div class="brand-actions brand-actions--centered">',
    '<a class="brand-btn brand-btn--secondary" href="/ar/episodes/noor-greetings">افتحوا دليل حلقة التحيات مع نور</a>',
    '<a class="brand-btn brand-btn--secondary" href="https://www.youtube.com/@ArabicKidsChinese" target="_blank" rel="noopener">شاهدوا قصص نور على يوتيوب</a>',
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const freePackSection = [
    '<section class="brand-section" id="free-pack">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>الحزمة المجانية</h2><p>جرّبوا العيّنة الكاملة مجانًا قبل أي اشتراك أو التزام.</p></div>',
    '<div class="sample-preview__copy" style="max-width:780px;margin:0 auto">',
    '<ul class="brand-checklist">',
    "<li>موقف قصصي قصير مع نور وزيد مناسب لعمر 3–6 سنوات</li>",
    "<li>عبارات صينية مع البينيين والترجمة العربية للأهل</li>",
    "<li>سؤالان بسيطان للحوار العائلي باللغة العربية</li>",
    "<li>نشاط عملي قابل للطباعة في 3 دقائق (ويمكن تطبيقه على الشاشة دون طابعة)</li>",
    "</ul>",
    `<div class="brand-actions"><a class="brand-btn" href="${noorDownload}" download data-product-sample-download="noor">${icon("sample")}حمّلوا العيّنة المجانية الآن</a></div>`,
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const emailSection = [
    '<section class="brand-section brand-section--soft" id="email-updates">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>ماذا عن البريد الإلكتروني؟</h2><p>تحميل العيّنة المجانية أعلاه لا يتطلّب أي بريد إلكتروني. يرجى الانتباه إلى أن النشرة بالصينية فقط حاليًا، والاشتراك اختياري بالكامل للأهل الذين يرغبون في تلقي التحديثات بالصينية.</p><p style="margin-top:10px">هذه الصفحة موجّهة إلى الأهل ومقدّمي الرعاية البالغين (18+). لا نجمع بيانات الأطفال.</p></div>',
    inlineSubscribe("ar", "ar_parents_chinese", "", "noor"),
    "</div>",
    "</section>",
  ].join("");

  const faqSection = [
    '<section class="brand-section" id="faq">',
    '<div class="brand-shell">',
    `<div class="brand-section-head"><h2>${icon("faq")} أسئلة شائعة</h2></div>`,
    faqList(faqItems),
    "</div>",
    "</section>",
  ].join("");

  const waitlistSection = [
    '<section class="brand-section brand-section--soft" id="waitlist">',
    '<div class="brand-shell" style="max-width:780px">',
    "<h2>النسخة الكاملة غير متاحة بعد</h2>",
    '<p style="color:var(--brand-muted)">النسخة الكاملة غير متاحة بعد، ولا يوجد بيع أو دفع حاليًا. يمكنكم البدء بالعيّنة المجانية أعلاه، وإذا رغبتم في متابعة التحديثات القادمة تفضّلوا عبر الصفحة الإنجليزية: <a href="/arabic">سجّلوا اهتمامكم (صفحة بالإنجليزية)</a>، أو تصفّحوا <a href="/ar/arabic">صفحة نور وزيد بالعربية</a>.</p>',
    "</div>",
    "</section>",
  ].join("");

  const footer = [
    '<footer class="brand-footer">',
    '<div class="brand-shell brand-footer__inner">',
    `<strong>Fursay · ${icon("story")} قصص للحظات العائلية الصغيرة</strong>`,
    `<div class="brand-footer__links"><a href="/ar/about">من نحن</a><a href="/ar/editorial-method">منهج التحرير</a><a href="/ar/contact">التواصل والتصحيح</a><a href="/ar/privacy">الخصوصية</a><a href="/ar/terms">الشروط</a><a href="/ar/support">الدعم</a>${sisterSiteLink("ar")}</div>`,
    "</div>",
    "</footer>",
  ].join("");

  return [
    head,
    '<body class="brand-surface products-brand-page">',
    '<a class="skip-link" href="#main-content">تخطي إلى المحتوى</a>',
    nav,
    '<main id="main-content" tabindex="-1">',
    hero,
    whoSection,
    howSection,
    tryNowSection,
    freePackSection,
    emailSection,
    faqSection,
    waitlistSection,
    "</main>",
    footer,
    `<script type="application/ld+json">${JSON.stringify(schemaGraph)}</script>`,
    FOOTER_SCRIPTS,
    "</body></html>",
  ].join("");
}

function buildArFreeChineseStoryPackPage(siteDir) {
  const path = "/ar/free-chinese-story-pack";
  const title = "حزمة قصة صينية مجانية للأطفال | عيّنة قابلة للطباعة دون بريد إلكتروني – Fursay";
  const description = "حمّلوا عيّنة قصة صينية مجانية للأطفال (3–6 سنوات) مع نور وزيد: قصة قصيرة، عبارة 你好 بالبينيين وتلميح النطق العربي، ونشاط «ضع دائرة حول الوجه» دون بريد إلكتروني.";
  const ogImageAlt = "حزمة قصة صينية مجانية للأطفال مع نور وزيد قابلة للطباعة دون بريد إلكتروني";
  const noorDownload = "/download/noor-worksheet-sample?source_id=ar_free_chinese_story_pack_noor&amp;creator=fursay&amp;placement=ar_free_chinese_story_pack";
  const routineGuideExists = siteDir
    ? existsSync(resolve(siteDir, "ar/guides/three-minute-chinese-routine.html"))
    : true;
  const routineHref = routineGuideExists ? "/ar/guides/three-minute-chinese-routine" : "/ar/parents/chinese-for-kids";
  const routineLabel = routineGuideExists
    ? "اقرأوا دليل الروتين الصيني في 3 دقائق"
    : "تصفّحوا صفحة تعلّم الصينية للأطفال للأهل";

  const faqItems = [
    [
      "هل أحتاج إلى بريد إلكتروني لتحميل العيّنة المجانية؟",
      "لا. العيّنة مجانية بالكامل ويمكن تحميلها مباشرة بضغطة واحدة دون بريد إلكتروني أو حساب أو بطاقة دفع.",
    ],
    [
      "هل أحتاج إلى طابعة أو معرفة مسبقة بالصينية؟",
      "لا. يمكنكم فتح العيّنة على هاتف الأهل وتطبيق نشاط «ضع دائرة حول الوجه» على ورقة بيضاء عادية أو بالإشارة على الشاشة، كما تتضمّن العيّنة البينيين وتلميح النطق العربي لعبارة 你好 (Nǐ hǎo — نِي هَاو).",
    ],
    [
      "هل النشرة البريدية باللغة العربية؟",
      "لا، النشرة بالصينية فقط حاليًا. يمكنكم الاستغناء تمامًا عن الاشتراك بالبريد والاكتفاء بالعيّنة المجانية وقائمة تشغيل يوتيوب @ArabicKidsChinese أو حفظ هذه الصفحة في المفضّلة.",
    ],
    [
      "هل تجمعون بيانات عن الأطفال؟",
      "لا. هذه الصفحة موجّهة للأهل ومقدّمي الرعاية البالغين (18+) فقط، ولا نطلب أو نجمع أي بيانات شخصية عن الأطفال.",
    ],
  ];

  const schemaGraph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: title,
        description,
        url: `${ORIGIN}${path}`,
        inLanguage: "ar",
        publisher: { "@id": `${ORIGIN}/#organization` },
      },
      ORGANIZATION_SCHEMA,
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  const head = renderHead({
    lang: "ar",
    dir: "rtl",
    path,
    title,
    description,
    ogImage: "/og-noor.png",
    ogImageAlt,
    ogLocale: "ar_SA",
    alternates: FREE_STORY_PACK_ALTERNATES,
    ogLocaleAlternates: ["zh_TW"],
  });

  const nav = [
    '<nav class="brand-nav" aria-label="عربي">',
    '<div class="brand-shell brand-nav__inner">',
    `<a class="brand-nav__logo" href="/ar/">${icon("paw")}<span>Fursay</span></a>`,
    `<div class="brand-nav__links"><a href="/ar/#channels">${icon("story")}عوالم القصص</a><a href="/ar/guides">دليل الوالدين</a><a href="/ar/products">${icon("sample")}المنتجات</a><a href="/ar/about">من نحن</a></div>`,
    `<div class="brand-language" aria-label="اللغة"><a href="/">EN home</a><a href="/zh/">中文首頁</a><a href="${path}" aria-current="page">عربي</a></div>`,
    "</div>",
    "</nav>",
  ].join("");

  const hero = [
    '<section class="brand-hero brand-hero--noor">',
    '<div class="brand-shell brand-hero__grid">',
    "<div>",
    `<p class="brand-kicker">${icon("story")}عيّنة نور وزيد المجانية · للأهل الناطقين بالعربية</p>`,
    "<h1>عيّنة مجانية: قصة واحدة، عبارة واحدة، نشاط واحد</h1>",
    '<p class="brand-hero__lede">عيّنة قابلة للطباعة ومجانية بالكامل للأهل ومقدّمي الرعاية البالغين (18+) مع أطفالهم من 3 إلى 6 سنوات. حمّلوا العيّنة فورًا دون بريد إلكتروني وجرّبوها في ثلاث دقائق هادئة.</p>',
    '<div class="brand-actions">',
    `<a class="brand-btn" href="${noorDownload}" download data-product-sample-download="noor">${icon("sample")}حمّلوا العيّنة المجانية الآن (دون بريد إلكتروني)</a>`,
    '<a class="brand-btn brand-btn--secondary" href="#sample-contents">اطّلعوا على محتوى العيّنة</a>',
    "</div>",
    '<p><a class="hub-more" href="#download-sample">منطقة التحميل المباشر</a> · <a href="#no-printer">فكرة اللعب دون طابعة</a> · <a href="#how-to-use">كيف نستخدمها في 3 دقائق؟</a></p>',
    "</div>",
    '<div class="brand-hero__art"><picture><source srcset="/images/chars/arabic_nour_zayd_together.avif" type="image/avif"><img src="/images/chars/arabic_nour_zayd_together.webp" alt="نور وزيد في عيّنة قصة صينية مجانية للأطفال" width="1380" height="752"></picture></div>',
    "</div>",
    "</section>",
  ].join("");

  const sampleContentsSection = [
    '<section class="brand-section brand-section--soft" id="sample-contents">',
    '<div class="brand-shell">',
    `<div class="trust-strip"><div class="trust-strip__item">${icon("sample")}<span>عيّنة مجانية دون بريد إلكتروني</span></div><div class="trust-strip__item">${icon("trust")}<span>موجّهة للأهل البالغين (18+)</span></div><div class="trust-strip__item">${icon("privacy")}<span>لا نجمع بيانات الأطفال</span></div></div>`,
    '<div class="brand-section-head"><h2>محتوى العيّنة المجانية</h2><p>كل ما تحتاجونه للبدء في جلسة واحدة لطيفة دون تحضير مسبق أو خلفية في اللغة الصينية.</p></div>',
    '<div class="sample-preview__copy editorial-body">',
    '<ul class="brand-checklist">',
    "<li><strong>قصة واحدة مع نور وزيد:</strong> موقف قصصي قصير مناسب لعمر 3 إلى 6 سنوات يمهّد للتحية بالعربية ثم يقدّم الصينية بلطف.</li>",
    '<li><strong>عبارة واحدة — <span lang="zh-Hant">你好</span> (<span lang="zh-Latn" dir="ltr">Nǐ hǎo</span>):</strong> تعني «مرحبًا»، مرفقة بالبينيين وتلميح النطق العربي التقريبي (<strong>نِي هَاو</strong>) حتى ينطقها الأهل بسهولة دون توتّر.</li>',
    "<li><strong>نشاط واحد — ضع دائرة حول الوجه:</strong> ورقة نشاط بسيطة يدعو فيها الأهل الطفل إلى تأمّل الوجوه ووضع دائرة حول الوجه المناسب أثناء ترديد التحية مع نور وزيد.</li>",
    "<li><strong>ملاحظات للأهل البالغين (18+):</strong> سؤالان قصيران بالعربية لمشاركة الطفل من دون حفظ أو اختبار، ودون جمع أي بيانات عن الأطفال.</li>",
    "</ul>",
    '<p>هل تبحثون عن نظرة أوسع قبل التحميل؟ تفضّلوا إلى <a href="/ar/parents/chinese-for-kids">صفحة الأهل: تعلّم الصينية للأطفال مع نور وزيد</a>.</p>',
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const downloadSection = [
    '<section class="brand-section" id="download-sample">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>منطقة التحميل المجاني</h2><p>العيّنة مجانية تمامًا ولا تحتاج إلى إدخال بريد إلكتروني أو إنشاء حساب. حمّلوا الملف الآن وابدأوا متى شئتم.</p></div>',
    '<div class="brand-actions brand-actions--centered">',
    `<a class="brand-btn" href="${noorDownload}" download data-product-sample-download="noor">${icon("sample")}تحميل العيّنة القابلة للطباعة (دون بريد إلكتروني)</a>`,
    '<a class="brand-btn brand-btn--secondary" href="/ar/parents/chinese-for-kids">تعرّفوا إلى قصص نور وزيد للأهل</a>',
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const noPrinterSection = [
    '<section class="brand-section brand-section--soft" id="no-printer">',
    '<div class="brand-shell editorial-body">',
    '<div class="brand-section-head"><h2>لا توجد طابعة؟ فكرة لعب بديلة فورًا</h2><p>الطباعة اختيارية تمامًا؛ يمكنكم تطبيق العيّنة نفسها خلال دقائق باستخدام الهاتف أو ورقة عادية.</p></div>',
    '<div class="editorial-today">',
    "<h3>طريقة اللعب من دون طابعة</h3>",
    '<p>افتحوا العيّنة على هاتف أحد الوالدين أو الجهاز اللوحي واقرأوا موقف نور وزيد معًا، ثم ردّدوا <span lang="zh-Hant">你好</span> (<span lang="zh-Latn" dir="ltr">Nǐ hǎo</span> — <strong>نِي هَاو</strong>). في نشاط «ضع دائرة حول الوجه»، يكفي أن يشير الطفل بإصبعه إلى الوجه المبتسم على الشاشة، أو أن ترسموا وجهين بسيطين على ورقة بيضاء عادية في المنزل ليضع الطفل دائرة حول الوجه الذي يحيّي به صديقه.</p>',
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const howToUseSection = [
    '<section class="brand-section" id="how-to-use">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>كيف تستخدمون العيّنة في 3 دقائق؟</h2><p>ثلاث خطوات قصيرة تحافظ على متعة الطفل وهدوء الأهل.</p></div>',
    '<div class="brand-grid-3">',
    '<article class="brand-info-card"><span class="brand-info-card__number">1</span><h3>الدقيقة 1: اقرأوا القصة القصيرة</h3><p>قدّموا موقف نور وزيد باللغة العربية أولًا حتى يفهم الطفل السياق ويشعر بالألفة.</p></article>',
    '<article class="brand-info-card"><span class="brand-info-card__number">2</span><h3>الدقيقة 2: قولوا 你好 معًا</h3><p>انطقوا <span lang="zh-Hant">你好</span> (<span lang="zh-Latn" dir="ltr">Nǐ hǎo</span> — نِي هَاو) بهدوء مرّة أو مرّتين مع ابتسامة وتلويح باليد.</p></article>',
    '<article class="brand-info-card"><span class="brand-info-card__number">3</span><h3>الدقيقة 3: ضعوا دائرة حول الوجه</h3><p>اختموا بنشاط «ضع دائرة حول الوجه» على الورقة أو الشاشة، وتوقفوا بينما لا يزال الطفل مستمتعًا.</p></article>',
    "</div>",
    '<div class="brand-actions brand-actions--centered">',
    `<a class="hub-more" href="${routineHref}">${routineLabel}</a>`,
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const nextPackSection = [
    '<section class="brand-section brand-section--soft" id="next-pack">',
    '<div class="brand-shell">',
    '<div class="brand-section-head"><h2>ماذا بعد هذه العيّنة؟</h2><p>يمكنكم متابعة قصص نور وزيد من دون أي اشتراك بريدي: شاهدوا قائمة التشغيل على يوتيوب أو احفظوا هذه الصفحة في المفضّلة للعودة إليها لاحقًا.</p></div>',
    '<div class="brand-actions brand-actions--centered">',
    '<a class="brand-btn brand-btn--secondary" href="https://www.youtube.com/@ArabicKidsChinese/playlists" target="_blank" rel="noopener">قائمة تشغيل قصص نور على يوتيوب</a>',
    '<a class="brand-btn brand-btn--secondary" href="https://www.youtube.com/@ArabicKidsChinese" target="_blank" rel="noopener">قناة يوتيوب @ArabicKidsChinese</a>',
    '<a class="brand-btn brand-btn--secondary" href="/ar/parents/chinese-for-kids">صفحة الأهل: تعلّم الصينية للأطفال</a>',
    "</div>",
    '<div class="editorial-body">',
    '<div class="editorial-today">',
    "<h3>تنبيه اختياري حول البريد الإلكتروني (النشرة بالصينية فقط حاليًا)</h3>",
    "<p>الاشتراك بالبريد الإلكتروني غير مطلوب للحصول على العيّنة المجانية وموضعه هنا اختياري فقط. يرجى الانتباه إلى أن <strong>النشرة بالصينية فقط حاليًا</strong>، وموجّهة إلى الأهل ومقدّمي الرعاية البالغين (18+) دون جمع أي بيانات للأطفال. إن كنتم تفضّلون المتابعة دون رسائل بالصينية، نوصي بقائمة تشغيل يوتيوب أعلاه أو بحفظ هذه الصفحة في المفضّلة.</p>",
    "</div>",
    inlineSubscribe("ar", "ar_free_chinese_story_pack", "", "noor"),
    "</div>",
    "</div>",
    "</section>",
  ].join("");

  const faqSection = [
    '<section class="brand-section" id="faq">',
    '<div class="brand-shell">',
    `<div class="brand-section-head"><h2>${icon("faq")} أسئلة شائعة</h2></div>`,
    faqList(faqItems),
    "</div>",
    "</section>",
  ].join("");

  const waitlistSection = [
    '<section class="brand-section brand-section--soft" id="waitlist">',
    '<div class="brand-shell editorial-body">',
    "<h2>النسخة الكاملة غير متاحة بعد</h2>",
    '<p>النسخة الكاملة غير متاحة بعد، ولا يوجد بيع أو دفع حاليًا. ابدأوا بالعيّنة المجانية أعلاه، وإذا رغبتم في متابعة التحديثات القادمة لقائمة الانتظار يمكنكم زيارة <a href="/arabic">صفحة نور وزيد وقائمة الانتظار (صفحة بالإنجليزية / English)</a>، أو العودة إلى <a href="/ar/parents/chinese-for-kids">دليل الأهل بالعربية</a>.</p>',
    "</div>",
    "</section>",
  ].join("");

  const footer = [
    '<footer class="brand-footer">',
    '<div class="brand-shell brand-footer__inner">',
    `<strong>Fursay · ${icon("story")} قصص للحظات العائلية الصغيرة</strong>`,
    `<div class="brand-footer__links"><a href="/ar/about">من نحن</a><a href="/ar/editorial-method">منهج التحرير</a><a href="/ar/contact">التواصل والتصحيح</a><a href="/ar/privacy">الخصوصية</a><a href="/ar/terms">الشروط</a><a href="/ar/support">الدعم</a>${sisterSiteLink("ar")}</div>`,
    "</div>",
    "</footer>",
  ].join("");

  return [
    head,
    '<body class="brand-surface products-brand-page">',
    '<a class="skip-link" href="#main-content">تخطي إلى المحتوى</a>',
    nav,
    '<main id="main-content" tabindex="-1">',
    hero,
    sampleContentsSection,
    downloadSection,
    noPrinterSection,
    howToUseSection,
    nextPackSection,
    faqSection,
    waitlistSection,
    "</main>",
    footer,
    `<script type="application/ld+json">${JSON.stringify(schemaGraph)}</script>`,
    FOOTER_SCRIPTS,
    "</body></html>",
  ].join("");
}

function patchZhFeelingsGuide(siteDir) {
  const file = resolve(siteDir, "zh/guides/feelings-words-through-stories.html");
  if (!existsSync(file)) throw new Error(`missing_zh_feelings_guide:${file}`);
  const html = readFileSync(file, "utf8");
  const marker = "<!-- landing-cta:zh-feelings-free-story-pack -->";
  if (html.includes(marker)) return;

  const topAnchor = '<section id="section-2" data-guide-section>';
  const topIndex = html.indexOf(topAnchor);
  if (topIndex < 0) throw new Error(`missing_section_2_anchor:${file}`);

  const topCta = [
    marker,
    '<aside class="editorial-today" data-landing-cta="zh-feelings-free-story-pack">',
    "<h2>先拿免費故事包，把情緒詞帶進今晚共讀</h2>",
    "<p>免填 email 就能直接下載 Koko 樣本，包含一則故事、一句英文情緒短句、兩個中文親子提問與一張情緒臉活動頁；若之後想收電子報再由 18+ 家長自行決定（電子報僅以中文寄送，不定期，最多每週一封）。</p>",
    '<div class="editorial-next">',
    '<a class="brand-btn" href="/zh/free-story-pack">免費故事包，免填 email 下載樣本</a>',
    '<a class="brand-btn brand-btn--secondary" href="/zh/koko">前往 Koko 故事世界</a>',
    "</div>",
    "</aside>",
  ].join("");

  let updated = `${html.slice(0, topIndex)}${topCta}${html.slice(topIndex)}`;

  const bodyAnchor = '<section id="section-7" data-guide-section>';
  const bodySectionEnd = updated.lastIndexOf("</section>", updated.indexOf(bodyAnchor));
  if (bodySectionEnd < 0) throw new Error(`missing_section_6_end_anchor:${file}`);

  const bodyLinkParagraph = '<p>想直接帶孩子從一張現成情緒臉開始玩？可以先到<a href="/zh/free-story-pack">免費故事包頁</a>免填 email 下載 Koko 樣本，印出來或對著手機畫面就能一起畫、一起指圖。</p>';
  updated = `${updated.slice(0, bodySectionEnd)}${bodyLinkParagraph}${updated.slice(bodySectionEnd)}`;
  writeFileSync(file, updated);
}

function patchZhStorytimeGuide(siteDir) {
  const file = resolve(siteDir, "zh/guides/english-storytime-without-fluent-english.html");
  if (!existsSync(file)) throw new Error(`missing_zh_storytime_guide:${file}`);
  const html = readFileSync(file, "utf8");
  const marker = 'data-landing-cta="zh-free-story-pack"';
  if (html.includes(marker)) return;

  const anchor = '<section class="inline-subscribe"';
  const index = html.indexOf(anchor);
  if (index < 0) throw new Error(`missing_inline_subscribe_anchor:${file}`);

  const ctaSection = [
    `<section class="editorial-today" ${marker}>`,
    "<h2>先領一份免費樣本，再決定要不要訂閱</h2>",
    "<p>先下載一張免費樣本陪孩子試讀五分鐘，確定合適再決定是否收信。</p>",
    '<div class="editorial-next">',
    '<a class="brand-btn" href="/zh/free-story-pack">免費下載 Koko 故事包樣本（免填 email）</a>',
    '<a class="brand-btn brand-btn--secondary" href="/zh/guides/from-video-to-five-minute-printable">把影片延伸成 5 分鐘列印活動</a>',
    "</div>",
    "</section>",
  ].join("");

  const updated = `${html.slice(0, index)}${ctaSection}${html.slice(index)}`;
  writeFileSync(file, updated);
}

function patchArabicEntryBanner(siteDir) {
  const file = resolve(siteDir, "arabic.html");
  if (!existsSync(file)) throw new Error(`missing_arabic_page:${file}`);
  const html = readFileSync(file, "utf8");
  const marker = 'data-landing-cta="ar-parents-chinese"';
  if (html.includes(marker)) return;

  const mainMatch = html.match(/<main\b[^>]*>/i);
  if (!mainMatch) throw new Error(`missing_main_tag:${file}`);

  const banner = `<div class="editorial-today brand-shell" ${marker} dir="rtl" lang="ar" style="margin:84px auto 12px"><p>للأهل الناطقين بالعربية: خصّصنا لكم صفحة كاملة بالعربية لقصص نور وزيد وحزمة العيّنة المجانية. <a href="/ar/parents/chinese-for-kids">تعلّم الصينية للأطفال مع نور وزيد (بالعربية)</a></p></div>`;
  const insertPos = mainMatch.index + mainMatch[0].length;
  const updated = `${html.slice(0, insertPos)}${banner}${html.slice(insertPos)}`;
  writeFileSync(file, updated);
}

function writePage(siteDir, relativePath, html) {
  const target = resolve(siteDir, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${html}\n`);
}

export function writeLandingBundle(siteDir) {
  writePage(siteDir, "zh/free-story-pack.html", buildZhFreeStoryPackPage());
  writePage(siteDir, "ar/parents/chinese-for-kids.html", buildArParentsChinesePage());
  writePage(siteDir, "ar/free-chinese-story-pack.html", buildArFreeChineseStoryPackPage(siteDir));
  patchZhStorytimeGuide(siteDir);
  patchZhFeelingsGuide(siteDir);
  patchArabicEntryBanner(siteDir);
}
