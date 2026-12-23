import { SHORT_META_DESCRIPTIONS } from "./short-meta-descriptions.mjs";
import { productBooklist } from "./product-booklists.mjs";
import { ZH_META_DESCRIPTIONS } from "./zh-meta-descriptions.mjs";
import { sisterSiteLink } from "./sister-site-footer.mjs";
import { inlineSubscribe } from "./inline-subscribe.mjs";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { EDITORIAL_CURRENT, EDITORIAL_UPDATED, GUIDES, GUIDE_SLUGS } from "./fursay-editorial-content.mjs";
import { EDITORIAL_DEPTH, EDITORIAL_FINAL_NOTES, EDITORIAL_LOCALE_EXTENSIONS, EDITORIAL_SOURCE_LIBRARY, EDITORIAL_SUPPLEMENTS } from "./fursay-editorial-depth.mjs";
import { ROUND3_EDITORIAL_DEPTH, ROUND3_EDITORIAL_SOURCE_LIBRARY } from "./fursay-editorial-round3.mjs";
import { ROUND3_EDITORIAL_EXPANSIONS } from "./fursay-editorial-round3-expansions.mjs";
import { TRUST_OVERRIDES } from "./fursay-editorial-trust-overrides.mjs";

const ORIGIN = "https://fursay.com";
const PRIVACY_UPDATED = "2026-11-10";
const ADSENSE_ACCOUNT = "ca-pub-4093856660317740";
const PUBLISHER_ID = "pub-4093856660317740";
const CSS = "/css/editorial-20261102-v1.css";
const BRAND_CSS = "/css/brand-storybook-20260717-v1.css";
const SHARED_JS = "/js/site-shared-20261120m-click.js";
const ALL_EDITORIAL_DEPTH = { ...EDITORIAL_DEPTH, ...ROUND3_EDITORIAL_DEPTH };
const ALL_EDITORIAL_SOURCES = { ...EDITORIAL_SOURCE_LIBRARY, ...ROUND3_EDITORIAL_SOURCE_LIBRARY };
const ADSENSE_EVIDENCE_PATH = resolve(process.cwd(), "content/adsense-external-evidence.json");

const LOCALES = {
  en: { lang: "en", dir: "ltr", prefix: "", label: "EN", guides: "Parent guides", about: "About", products: "Products", home: "Home", method: "Editorial method", contact: "Contact & corrections", terms: "Terms", privacy: "Privacy", support: "Support" },
  zh: { lang: "zh-TW", dir: "ltr", prefix: "/zh", label: "中文", guides: "家長指南", about: "關於", products: "產品", home: "首頁", method: "編輯方法", contact: "聯絡與修正", terms: "使用條款", privacy: "隱私", support: "支援" },
  ar: { lang: "ar", dir: "rtl", prefix: "/ar", label: "عربي", guides: "دليل الوالدين", about: "من نحن", products: "المنتجات", home: "الرئيسية", method: "منهج التحرير", contact: "التواصل والتصحيح", terms: "الشروط", privacy: "الخصوصية", support: "الدعم" },
};

const COPY = {
  en: {
    team: "Fursay Family Learning Editorial Team", updated: "Updated", published: "Published", contents: "In this guide",
    intro: "This guide is written for an adult parent or caregiver. It offers a small family practice, not a promise of fluency, a developmental assessment, or medical advice.",
    headings: ["Start with the family moment", "Choose a useful goal", "Use a small repeatable routine", "See the idea in practice", "Notice without testing", "Move from the page into family life", "When this guide is not enough", "Sources and editorial notes"],
    methodLead: "Fursay guides begin with a concrete family problem, narrow it to one action, and name the limits before recommending a story or printable.",
    repeat: [
      "Shared reading works best as a conversation. The adult can pause, point, answer their own question, or use the family's strongest language. A child's gesture, gaze, movement, or decision to listen is still participation.",
      "Keep the invitation small enough that it can end calmly. More material is not automatically more useful. A familiar phrase used in a real family moment often has more meaning than a long list repeated for a worksheet.",
      "Use observation to adjust the routine, not to rank the child. If attention leaves, close the activity. If interest returns later, begin again with the familiar part instead of presenting missed work as a failure.",
      "Adults do not need to hide uncertainty. Checking audio, choosing an easier word, or returning to the home language models responsible learning. The relationship remains the stable part while language exposure grows gradually.",
      "The examples below are options, not a schedule. Families can shorten, skip, translate, or replace them with play. The useful question is whether the next step feels understandable and manageable for both people.",
      "Do not use a story response to diagnose ability, personality, or progress. If a family has concerns about hearing, speech, communication, or development, a qualified local professional can consider the child's full context.",
      "Before beginning, the adult can decide what a calm ending will look like and tell the child. Afterward, note one thing that made connection easier and one thing to simplify next time. This brief reflection belongs to the adult; the child does not need a score, correction sheet, or report. Repeating a manageable routine on another day is optional, and choosing rest is also a responsible family decision.",
      "A guide can offer structure without knowing the family's schedule, languages, culture, access needs, or previous experiences. Parents should keep what supports connection and set aside what does not. Changing the order, using fewer words, or staying with a favorite picture is adaptation, not incorrect use.",
    ],
    sourceNote: "We link to official or original sources to explain the principle behind the family practice. A source does not endorse Fursay or guarantee that one routine will suit every child.",
    correction: "See something unclear or incorrect? Send the page URL and the sentence to our correction route.",
    related: "Try the related story world", sample: "Open the free printable sample",
  },
  zh: {
    team: "Fursay 家庭學習編輯團隊", updated: "內容更新", published: "發布日期", contents: "本篇內容",
    intro: "本指南寫給成年父母或照顧者，提供一個能在家庭裡嘗試的小方法；它不保證流利度，不是兒童發展評估，也不是醫療建議。",
    headings: ["先看真實家庭時刻", "選一個有用而有限的目標", "建立可重複的小流程", "把方法放進具體情境", "觀察，但不要考試", "讓故事走進家庭生活", "哪些情況不適用", "資料來源與編輯說明"],
    methodLead: "Fursay 指南先從具體家庭困難出發，把問題縮成一個可以採取的動作，再於推薦故事或學習單前說清楚限制。",
    repeat: [
      "親子共讀的核心是對話，不是單向輸入。成人可以停下來、指圖、自己回答問題，或使用家庭最熟悉的語言；孩子用眼神、動作、姿勢或安靜聆聽回應，也同樣算參與。",
      "邀請必須小到能平靜結束。材料更多不代表更有用；一個短句若能在真實家庭時刻再次出現，常比為了完成學習單而重複長串詞語更有意義。",
      "觀察是為了調整流程，不是替孩子排名。注意力離開時就收起活動；興趣之後回來，再從熟悉部分開始，不把之前沒做完的內容描述成失敗或欠下的功課。",
      "成人不必掩飾不確定。重新聽音檔、選更容易的詞、回到家庭主要語言，都是負責任的學習示範。親子關係保持穩定，語言接觸則慢慢增加。",
      "文中的例子是選項，不是必須遵守的進度表。家庭可以縮短、略過、翻譯，或改成遊戲；真正有用的判斷是，下一步對孩子與成人是否都清楚而做得到。",
      "不要用一個故事反應診斷能力、個性或進度。若家庭擔心聽力、語言、溝通或發展，所在地合格專業人員才能結合孩子的完整情境提供個別意見。",
      "開始前，成人可以先決定平靜的結尾會是什麼樣子，並清楚告訴孩子。結束後只要自己記下一件讓連結更容易的事，以及下次可以再簡化的一件事。這段反思屬於成人，不需要替孩子製作分數、錯誤表或報告。另一天是否重複，由家庭當天的精神與興趣決定；選擇休息也同樣是負責任的安排。",
      "指南只能提供結構，無法事先知道每個家庭的作息、語言、文化、無障礙需要與過往經驗。父母可以保留真正支持連結的部分，把不適合的做法放下。改變順序、減少詞語，或只停在孩子喜歡的一張圖，都是合理調整，不是使用錯誤。",
    ],
    sourceNote: "我們連結官方或原始資料，用來說明家庭方法背後的原則；資料來源不代表替 Fursay 背書，也不保證同一流程適合每個孩子。",
    correction: "發現內容不清楚或可能有誤？請把頁面網址與原句寄到內容修正入口。",
    related: "前往相關故事世界", sample: "開啟免費可列印樣本",
  },
  ar: {
    team: "فريق Fursay لتحرير التعلم العائلي", updated: "تحديث المحتوى", published: "تاريخ النشر", contents: "في هذا الدليل",
    intro: "هذا الدليل مكتوب لوالد بالغ أو مقدم رعاية. يقدم ممارسة عائلية صغيرة، ولا يعد بالطلاقة ولا يمثل تقييمًا لنمو الطفل أو نصيحة طبية.",
    headings: ["ابدأوا من لحظة عائلية حقيقية", "اختاروا هدفًا مفيدًا ومحدودًا", "استخدموا روتينًا صغيرًا قابلًا للتكرار", "شاهدوا الفكرة في موقف عملي", "لاحظوا من دون اختبار", "انقلوا القصة إلى حياة الأسرة", "متى لا يكفي هذا الدليل", "المصادر وملاحظات التحرير"],
    methodLead: "تبدأ أدلة Fursay بمشكلة عائلية ملموسة، ثم تصغرها إلى فعل واحد، وتذكر الحدود قبل اقتراح قصة أو ورقة قابلة للطباعة.",
    repeat: [
      "تنجح القراءة المشتركة عندما تكون حوارًا. يمكن للبالغ أن يتوقف أو يشير أو يجيب عن سؤاله أو يستخدم أقوى لغة في البيت. وتظل نظرة الطفل أو حركته أو اختياره الاستماع شكلًا صحيحًا من المشاركة.",
      "اجعلوا الدعوة صغيرة بحيث تنتهي بهدوء. كثرة المواد لا تعني فائدة أكبر. عبارة مألوفة تستعمل في موقف عائلي حقيقي قد تكون أعمق معنى من قائمة طويلة تكرر لإكمال ورقة.",
      "استعملوا الملاحظة لتعديل الروتين لا لترتيب الطفل. عندما ينتقل الانتباه أغلقوا النشاط. وإذا عاد الاهتمام لاحقًا ابدأوا بالجزء المألوف بدل وصف ما فات بأنه فشل.",
      "لا يحتاج البالغ إلى إخفاء عدم اليقين. مراجعة الصوت أو اختيار كلمة أسهل أو العودة إلى لغة البيت نموذج تعلم مسؤول. تبقى العلاقة ثابتة بينما ينمو التعرض للغة تدريجيًا.",
      "الأمثلة خيارات وليست جدولًا إلزاميًا. يمكن للأسرة تقصيرها أو تجاوزها أو ترجمتها أو استبدالها باللعب. السؤال المفيد هو هل تبدو الخطوة التالية مفهومة وقابلة للتنفيذ للطرفين.",
      "لا تستخدموا استجابة القصة لتشخيص القدرة أو الشخصية أو التقدم. عند القلق بشأن السمع أو الكلام أو التواصل أو النمو يستطيع مختص محلي مؤهل النظر في السياق الكامل للطفل.",
      "قبل البدء يستطيع البالغ أن يحدد شكل النهاية الهادئة ويخبر الطفل بها. بعد الانتهاء يكفي أن يلاحظ البالغ شيئًا جعل التواصل أسهل وشيئًا يمكن تبسيطه في المرة المقبلة. هذا التأمل للبالغ ولا يحتاج الطفل إلى درجة أو ورقة أخطاء أو تقرير. تكرار الروتين في يوم آخر اختياري، كما أن اختيار الراحة قرار عائلي مسؤول عندما يكون اليوم مزدحمًا أو متعبًا.",
      "يقدم الدليل بنية عامة لكنه لا يعرف جدول كل أسرة أو لغاتها أو ثقافتها أو حاجات الوصول أو خبراتها السابقة. احتفظوا بما يدعم التواصل واتركوا ما لا يناسبكم. تغيير الترتيب أو تقليل الكلمات أو البقاء مع صورة مفضلة يعد تكييفًا مسؤولًا وليس استعمالًا خاطئًا. ليس مطلوبًا أن تبدو الجلسة مثل المثال المكتوب، لأن القيمة تأتي من وضوح الخطوة وهدوء العلاقة لا من مطابقة قالب واحد.",
    ],
    sourceNote: "نربط بمصادر رسمية أو أصلية لشرح المبدأ وراء الممارسة. لا يعني المصدر تأييد Fursay ولا يضمن أن الروتين يناسب كل طفل.",
    correction: "هل وجدتم جملة غير واضحة أو غير صحيحة؟ أرسلوا رابط الصفحة والجملة إلى مسار التصحيح.",
    related: "افتحوا عالم القصة المرتبط", sample: "افتحوا العينة المجانية القابلة للطباعة",
  },
};

const TRUST = {
  about: {
    en: ["About Fursay", "Parent-led bilingual story moments", [
      ["Why Fursay exists", "Fursay began with a family need: quieter bilingual stories that an adult and young child could share without a noisy reward loop. Koko supports gentle English exposure for Mandarin-speaking families. Nour and Zayd support small Chinese moments for Arabic-speaking families."],
      ["Who the site is for", "The website, email list, guides, and printables are directed to adult parents and caregivers. Children may enjoy a story with an adult, but Fursay does not provide child accounts or ask children to submit personal information."],
      ["What we make", "We publish story entry points, parent discussion prompts, episode guides, and complete free printable samples. Current public product pages are family use guides for those samples, with an optional adult email route for future story-pack updates."],
      ["Our responsibility", "We separate family suggestions from claims about education, health, or development. Editorial pages show a team byline, update date, sources, limitations, and a correction route. Affiliate links are optional, labeled, and do not change the price a family pays."],
    ]],
    zh: ["關於 Fursay", "由父母帶領的雙語故事時刻", [["為什麼開始", "Fursay 源自一個家庭需求：我們想要更安靜的雙語故事，讓成人與幼兒可以一起看，不依靠吵鬧的獎勵循環。Koko 為華語家庭提供輕量英文接觸；努爾與 Zayd 為阿語家庭提供簡短中文時刻。"], ["網站寫給誰", "網站、電子郵件名單、指南與可列印內容都以成年父母和照顧者為對象。孩子可以和成人一起享受故事，但 Fursay 不提供兒童帳戶，也不要求兒童提交個人資料。"], ["我們製作什麼", "我們發布故事入口、家長提問、單集指南與完整免費可列印樣本。目前公開產品頁是這些樣本的家庭使用指南；想知道未來故事包消息時，成年家長可自行選擇電子郵件更新。"], ["內容責任", "我們把家庭建議與教育、健康或發展宣稱分開。編輯頁顯示團隊署名、更新日期、資料來源、限制與修正入口；聯盟連結是選擇性資源，清楚標示且不改變家庭支付價格。"]]],
    ar: ["حول Fursay", "لحظات قصة ثنائية اللغة يقودها الوالدان", [["لماذا بدأنا", "بدأت Fursay من حاجة عائلية إلى قصص ثنائية اللغة أكثر هدوءًا يشاركها بالغ وطفل من دون دورة مكافآت صاخبة. تدعم Koko تعرضًا لطيفًا للإنجليزية، وتدعم نور وZayd لحظات صينية صغيرة للعائلات العربية."], ["لمن هذا الموقع", "الموقع والقائمة البريدية والأدلة والمواد القابلة للطباعة موجهة إلى الوالدين ومقدمي الرعاية البالغين. يمكن للطفل الاستمتاع بالقصة مع بالغ، لكن Fursay لا توفر حسابات للأطفال ولا تطلب منهم بيانات شخصية."], ["ماذا نصنع", "ننشر مداخل للقصص وأسئلة للوالدين وأدلة حلقات وعينات مجانية كاملة قابلة للطباعة. صفحات المنتجات العامة أدلة أسرية لهذه العينات، ويمكن للبالغ اختيار تحديثات البريد للحزم المقبلة إن أراد."], ["مسؤوليتنا", "نفصل اقتراحات الأسرة عن الادعاءات التعليمية أو الصحية أو النمائية. تعرض الصفحات التحريرية اسم الفريق والتاريخ والمصادر والحدود ومسار التصحيح. روابط العمولة اختيارية وواضحة ولا تغير السعر."]]],
  },
  "editorial-method": {
    en: ["Fursay editorial method", "How we choose, write, review, and correct parent-facing content", [["Choose a real question", "Every guide starts with one situation a parent may encounter during story time. We avoid manufacturing a broad promise and define one practical outcome that can be tried without buying anything."], ["Use accountable sources", "We prefer official public-health, education, language, or original research sources. Each long guide explains why a source is relevant. Sources inform a principle; they do not prove a Fursay activity will produce a result."], ["Write for the adult", "Instructions address a parent or caregiver, keep the home language available, and accept nonverbal participation. We do not ask a child to create an account or submit a name, age, school, photo, or contact detail."], ["Review claims and limits", "Before release we check titles, examples, sources, commercial links, accessibility, translations, and structured data. We remove guaranteed outcomes and add a limitation whenever a reader might mistake family guidance for assessment or treatment."], ["Corrections and revisions", "Each guide has a visible update date and unique revision note. Readers can report a sentence through Contact. Material corrections update the visible note, Article schema, sitemap lastmod, and AdSense stability window."]]],
    zh: ["Fursay 編輯方法", "如何選題、撰寫、審閱與修正家長內容", [["從真實問題開始", "每篇指南從家長在故事時間可能遇到的一個情境開始。我們不製造寬泛承諾，而是定義一個不必購買任何東西也能嘗試的實際目標。"], ["使用可追溯來源", "優先採用官方公共健康、教育、語言資料或原始研究。每篇長指南說明來源與主題的關係；來源支持原則，不代表證明 Fursay 活動一定產生成果。"], ["內容寫給成人", "指示以父母或照顧者為對象，允許使用家庭主要語言，也接受非口語參與。我們不要求孩子建立帳戶或提交姓名、年齡、學校、照片或聯絡資料。"], ["審查宣稱與限制", "發布前檢查標題、例子、來源、商業連結、無障礙、翻譯與結構化資料；移除保證成果，並在家庭建議可能被誤認為評估或治療時補上限制。"], ["修正與版本", "每篇指南顯示更新日期與獨立修訂說明。讀者可從聯絡頁回報原句；重大修正同步更新可見說明、Article schema、sitemap lastmod 與 AdSense 穩定窗口。"]]],
    ar: ["منهج تحرير Fursay", "كيف نختار ونكتب ونراجع ونصحح المحتوى الموجه للوالدين", [["اختيار سؤال حقيقي", "يبدأ كل دليل بموقف قد يواجهه الوالد أثناء القصة. لا نصنع وعدًا واسعًا، بل نحدد نتيجة عملية واحدة يمكن تجربتها من دون شراء."], ["مصادر قابلة للمساءلة", "نفضل المصادر الرسمية في الصحة والتعليم واللغة أو البحث الأصلي. يشرح كل دليل صلة المصدر. يدعم المصدر مبدأ ولا يثبت أن نشاط Fursay سيحقق نتيجة."], ["الكتابة للبالغ", "تخاطب التعليمات والدًا أو مقدم رعاية، وتبقي لغة البيت متاحة، وتقبل المشاركة غير اللفظية. لا نطلب من الطفل حسابًا أو اسمًا أو عمرًا أو مدرسة أو صورة أو وسيلة اتصال."], ["مراجعة الادعاءات والحدود", "نراجع العناوين والأمثلة والمصادر والروابط التجارية وإتاحة الوصول والترجمات والبيانات المنظمة. نحذف النتائج المضمونة ونضيف حدًا عندما يمكن الخلط بين الإرشاد والتقييم أو العلاج."], ["التصحيح والمراجعة", "لكل دليل تاريخ تحديث وملاحظة مراجعة مستقلة. يمكن الإبلاغ عن جملة عبر صفحة التواصل. يحدث التصحيح المهم الملاحظة وArticle schema وsitemap وفترة استقرار AdSense."]]],
  },
  contact: {
    en: ["Contact and corrections", "Tell us exactly what needs attention", [["General contact", "Email contact@fursay.com and include the page URL, language, and whether your question concerns Koko or Nour."], ["Report a content correction", "Quote the sentence, explain what appears wrong or unclear, and include an accountable source when available. We review the public claim rather than requesting private family information."], ["Privacy requests", "An adult subscriber can ask about access, deletion, or unsubscribing. Do not send a child's name, age, school, health information, password, payment data, or private story."], ["Technical support", "For a broken PDF or page, include the URL, browser, device type, and what happened. Screenshots should exclude email addresses and other personal information."], ["Response boundary", "Fursay cannot provide emergency, medical, developmental, legal, or individualized educational advice. Contact an appropriate local service or qualified professional for urgent or personal concerns."]]],
    zh: ["聯絡與內容修正", "請清楚告訴我們哪個公開內容需要處理", [["一般聯絡", "寄信至 contact@fursay.com，附上頁面網址、語言，以及問題屬於 Koko 或努爾。"], ["回報內容修正", "引用原句、說明可能錯誤或不清楚之處，有可追溯資料時一併提供。我們審查公開宣稱，不要求家庭提供私人情節。"], ["隱私請求", "成年訂閱者可以詢問存取、刪除或取消訂閱。請勿寄送孩子姓名、年齡、學校、健康資料、密碼、付款資料或私人故事。"], ["技術支援", "PDF 或頁面無法使用時，提供網址、瀏覽器、裝置類型與發生情況；螢幕截圖應先排除電子郵件與其他個資。"], ["回覆界線", "Fursay 不能提供緊急、醫療、發展、法律或個別教育建議。急迫或個人疑慮應聯絡所在地適當服務或合格專業人員。"]]],
    ar: ["التواصل وتصحيح المحتوى", "أخبرونا بدقة ما الذي يحتاج إلى المراجعة", [["تواصل عام", "راسلوا contact@fursay.com مع رابط الصفحة واللغة وهل السؤال عن Koko أو نور."], ["الإبلاغ عن تصحيح", "انقلوا الجملة واشرحوا الخطأ أو الغموض وأضيفوا مصدرًا مسؤولًا إن توفر. نراجع الادعاء العام ولا نطلب قصة عائلية خاصة."], ["طلبات الخصوصية", "يمكن للمشترك البالغ طلب الوصول أو الحذف أو إلغاء الاشتراك. لا ترسلوا اسم طفل أو عمره أو مدرسته أو معلومات صحية أو كلمة مرور أو بيانات دفع."], ["دعم تقني", "عند تعطل PDF أو صفحة أرسلوا الرابط والمتصفح ونوع الجهاز وما حدث. يجب إزالة البريد وأي بيانات شخصية من الصور."], ["حدود الرد", "لا تقدم Fursay مساعدة طارئة أو طبية أو نمائية أو قانونية أو تعليمية فردية. تواصلوا مع خدمة محلية مناسبة أو مختص مؤهل للمخاوف العاجلة أو الشخصية."]]],
  },
  terms: {
    en: ["Fursay terms of use", "Boundaries for free stories, downloads, subscriptions, and links", [["Free content", "Stories, guides, and current samples are offered for personal family use. Do not resell, remove attribution from, or redistribute printable files as a competing product."], ["No paid order today", "Fursay currently displays no public price, checkout, or payment link. Product pages describe presale preparation and interest only. An email signup or download does not create an order."], ["Email subscriptions", "An adult submits the email form voluntarily and can unsubscribe in every message. Do not submit a child's email address or personal information."], ["Affiliate links", "Some book links are sponsored affiliate links and may earn Fursay a commission without changing the listed retailer price. Retailer availability, pricing, shipping, and policies are controlled by the retailer."], ["No guarantee", "Content is general parent-facing information. It does not guarantee language learning, replace school instruction, or provide medical, developmental, legal, or professional advice."], ["Changes", "We may update content, routes, and these terms. Material editorial changes receive a visible revision date. Paid terms, refunds, and checkout rules require separate review before any paid release."]]],
    zh: ["Fursay 使用條款", "免費故事、下載、訂閱與外部連結的使用界線", [["免費內容", "故事、指南與目前樣本提供家庭個人使用。請勿轉售、移除出處，或把可列印檔案重新散布成競爭產品。"], ["目前沒有付費訂單", "Fursay 目前不顯示公開價格、結帳或付款連結。產品頁只描述預售準備與興趣；電子郵件訂閱或下載不會建立訂單。"], ["電子郵件訂閱", "成年使用者自願提交表單，每封信都能取消訂閱。請勿提交孩子的電子郵件或個人資料。"], ["聯盟連結", "部分書籍連結為 sponsored 聯盟連結，Fursay 可能取得佣金而不改變零售商標示價格；供貨、價格、運送與政策由零售商控制。"], ["不保證成果", "內容是一般家長資訊，不保證語言學習成果，不取代學校教學，也不提供醫療、發展、法律或專業建議。"], ["變更", "我們可能更新內容、路徑與條款；重大編輯變更會顯示修訂日期。任何付費發布前，價格、退款與結帳規則需另行審核。"]]],
    ar: ["شروط استخدام Fursay", "حدود القصص المجانية والتنزيل والاشتراك والروابط", [["محتوى مجاني", "تقدم القصص والأدلة والعينات الحالية للاستخدام العائلي الشخصي. لا تعيدوا بيع الملفات أو إزالة النسبة أو توزيعها كمنتج منافس."], ["لا طلب مدفوع اليوم", "لا تعرض Fursay سعرًا عامًا أو دفعًا أو رابط دفع. تصف صفحات المنتجات الاستعداد والاهتمام فقط. لا ينشئ الاشتراك أو التنزيل طلبًا."], ["اشتراك البريد", "يرسل بالغ النموذج باختياره ويمكنه إلغاء الاشتراك في كل رسالة. لا ترسلوا بريد طفل أو بياناته الشخصية."], ["روابط العمولة", "بعض روابط الكتب روابط sponsored وقد تكسب Fursay عمولة من دون تغيير سعر المتجر. يتحكم المتجر في التوفر والسعر والشحن والسياسات."], ["لا ضمان", "المحتوى معلومات عامة للوالدين. لا يضمن تعلم اللغة ولا يحل محل المدرسة ولا يقدم نصيحة طبية أو نمائية أو قانونية أو مهنية."], ["التغييرات", "قد نحدث المحتوى والمسارات والشروط، وتحمل التغييرات المهمة تاريخ مراجعة ظاهرًا. تحتاج الأسعار والاسترداد والدفع إلى مراجعة مستقلة قبل أي إصدار مدفوع."]]],
  },
  privacy: {
    en: ["Fursay privacy", "Minimum data for a parent-directed family story site", [["Adult-directed service", "Fursay's site, forms, guides, and printables are directed to adult parents and caregivers. We do not provide child accounts and do not ask a child for a name, age, school, photo, address, or contact detail."], ["Anonymous interaction signals", "We record page path, language, product ID, source, placement, interest stage, and event time. Analytics events exclude names, email addresses, phone numbers, addresses, payment data, and MailerLite identifiers."], ["Email subscriptions", "Only when an adult submits the free story-pack form do we send the email address and selected pack to our newsletter provider. Every message includes an unsubscribe option. The public form does not request child details."], ["Spam Protection", "Our free story-pack signup forms use Cloudflare Turnstile to help keep out automated spam. When a form loads, Turnstile may process signals about your device and browser to judge whether the visitor is a person. When you submit a form, our server sends the Turnstile result and your IP address to Cloudflare to confirm it, and we complete the signup only if the check passes. We do not send the Turnstile result to MailerLite or use it for marketing. Cloudflare handles this information under the Cloudflare Privacy Policy and the Turnstile Privacy Addendum."], ["Affiliate links", "A click on a disclosed affiliate link may be counted as an anonymous outbound event. The external retailer applies its own privacy policy after the visitor leaves Fursay."], ["Advertising status", "Fursay publishes an AdSense account connection and ads.txt authorization record for site review, but advertising runtime is not enabled. If ads are approved later, this notice and required consent controls must be reviewed before activation."], ["Requests", "An adult subscriber may ask about access or deletion by emailing contact@fursay.com. Do not include child information, passwords, or payment data in the request."]]],
    zh: ["Fursay 隱私說明", "家長導向親子故事網站的最少資料原則", [["成人導向服務", "Fursay 的網站、表單、指南與可列印內容以成年父母和照顧者為對象。我們不提供兒童帳戶，也不向孩子索取姓名、年齡、學校、照片、地址或聯絡資料。"], ["匿名互動訊號", "記錄頁面路徑、語言、產品代號、來源、placement、interest stage 與事件時間。分析事件排除姓名、電子郵件、電話、地址、付款資料與 MailerLite 識別碼。"], ["電子郵件訂閱", "只有成年使用者主動送出免費故事包表單時，電子郵件與所選故事包才會傳給電子報服務商；每封信都有取消入口，公開表單不要求孩子資料。"], ["垃圾訂閱防護", "免費故事包訂閱表單使用 Cloudflare Turnstile，協助擋下自動化垃圾訂閱。表單載入時，Turnstile 可能會處理裝置與瀏覽器訊號，用來判斷訪客是否為真人。送出表單時，伺服器會把驗證結果與 IP 位址交給 Cloudflare 確認，只有通過驗證才會完成訂閱。我們不會把 Turnstile 驗證結果傳送給 MailerLite，也不會用於行銷。Cloudflare 依 Cloudflare 隱私政策與 Turnstile 隱私附錄處理這些資料。"], ["聯盟連結", "點擊已揭露的聯盟連結可能被計為匿名外連事件。訪客離開 Fursay 後，外部零售商適用自己的隱私政策。"], ["廣告狀態", "Fursay 為網站審核發布 AdSense account connection 與 ads.txt 授權紀錄，但沒有啟用廣告 runtime。若日後核准，啟用前必須重新審查本說明與必要同意控制。"], ["資料請求", "成年訂閱者可寄信至 contact@fursay.com 詢問存取或刪除。請勿在請求中附上孩子資料、密碼或付款資訊。"]]],
    ar: ["خصوصية Fursay", "الحد الأدنى من البيانات لموقع قصص عائلية موجه للوالدين", [["خدمة موجهة للبالغ", "الموقع والنماذج والأدلة والمواد موجهة للوالدين ومقدمي الرعاية البالغين. لا نوفر حسابات للأطفال ولا نطلب اسم طفل أو عمره أو مدرسته أو صورته أو عنوانه أو وسيلة اتصال."], ["إشارات تفاعل مجهولة", "نسجل مسار الصفحة واللغة ومعرف المنتج والمصدر وplacement وinterest stage ووقت الحدث. تستبعد التحليلات الأسماء والبريد والهاتف والعنوان والدفع ومعرفات MailerLite."], ["اشتراك البريد", "لا نرسل البريد والحزمة إلى مزود النشرة إلا عندما يرسل بالغ النموذج باختياره. تتضمن كل رسالة إلغاء الاشتراك، ولا يطلب النموذج العام تفاصيل طفل."], ["الحماية من الاشتراكات الآلية", "تستخدم نماذج الاشتراك في حزمة القصص المجانية خدمة Cloudflare Turnstile للمساعدة في منع الاشتراكات الآلية غير المرغوب فيها. عند تحميل النموذج، قد تعالج Turnstile إشارات عن الجهاز والمتصفح لتقدير ما إذا كان الزائر شخصًا. عند إرسال النموذج، يرسل خادمنا نتيجة Turnstile وعنوان IP إلى Cloudflare للتأكيد، ولا نكمل الاشتراك إلا إذا نجح التحقق. لا نرسل نتيجة Turnstile إلى MailerLite ولا نستخدمها للتسويق. تعالج Cloudflare هذه المعلومات بموجب سياسة خصوصية Cloudflare وملحق خصوصية Turnstile."], ["روابط العمولة", "قد يحسب النقر على رابط عمولة معلن كحدث خروج مجهول. تطبق سياسة المتجر الخارجي بعد مغادرة Fursay."], ["حالة الإعلانات", "تنشر Fursay اتصال حساب AdSense وسجل ads.txt للمراجعة، لكن تشغيل الإعلانات غير مفعل. إذا تمت الموافقة يجب مراجعة الإشعار وضوابط الموافقة قبل التفعيل."], ["الطلبات", "يمكن للمشترك البالغ طلب الوصول أو الحذف عبر contact@fursay.com. لا ترسلوا معلومات طفل أو كلمات مرور أو بيانات دفع."]]],
  },
  support: {
    en: ["Fursay support", "Help with story pages, free samples, and subscriptions", [["What to include", "Send the page URL, language, Koko or Nour pack, device, browser, and a short description to contact@fursay.com. Do not send passwords, payment data, or child information."], ["Printable problems", "If a PDF opens but prints incorrectly, mention paper size and whether scaling was set to fit. The current samples use US Letter pages. A screenshot may help after personal information is removed."], ["Subscription help", "An adult subscriber can use the unsubscribe link in any email. For another request, write from the subscribed address and do not include private information about a child."], ["No paid order support yet", "The site has no purchase button, public price, or payment link. There are no paid Fursay orders to refund. Pricing, refunds, payment provider, and checkout tracking remain review-required."], ["Content questions", "Use the correction route for a public sentence that appears wrong or unclear. Fursay cannot provide emergency, medical, developmental, legal, or individualized educational advice."]]],
    zh: ["Fursay 支援", "故事頁、免費樣本與訂閱協助", [["請提供的資訊", "寄信至 contact@fursay.com，提供頁面網址、語言、Koko 或努爾故事包、裝置、瀏覽器與簡短情況。請勿傳送密碼、付款資料或孩子資訊。"], ["列印問題", "PDF 能開啟但列印異常時，請說明紙張尺寸與是否使用符合頁面縮放。目前樣本使用 US Letter；截圖可在移除個資後提供。"], ["訂閱協助", "成年訂閱者可使用每封信的取消入口；其他請求請從訂閱信箱寄出，且不要附上孩子私人資訊。"], ["目前沒有付費訂單支援", "網站沒有購買按鈕、公開價格或付款連結，因此沒有可退款的付費 Fursay 訂單。價格、退款、付款提供商與結帳追蹤仍需審核。"], ["內容問題", "公開句子可能有誤或不清楚時，請使用內容修正入口。Fursay 不能提供緊急、醫療、發展、法律或個別教育建議。"]]],
    ar: ["دعم Fursay", "مساعدة في صفحات القصص والعينات والاشتراك", [["المعلومات المطلوبة", "أرسلوا رابط الصفحة واللغة وحزمة Koko أو نور والجهاز والمتصفح ووصفًا قصيرًا إلى contact@fursay.com. لا ترسلوا كلمات مرور أو دفعًا أو معلومات طفل."], ["مشكلات الطباعة", "إذا فتح PDF ولم يطبع جيدًا فاذكروا حجم الورق وإعداد الملاءمة. تستخدم العينات الحالية US Letter. يمكن إرسال صورة بعد إزالة البيانات الشخصية."], ["مساعدة الاشتراك", "يمكن للمشترك البالغ استخدام رابط الإلغاء في أي رسالة. للطلبات الأخرى اكتبوا من العنوان المشترك ولا تضيفوا معلومات خاصة بطفل."], ["لا دعم لطلبات مدفوعة بعد", "لا يوجد زر شراء أو سعر عام أو رابط دفع، لذلك لا توجد طلبات Fursay مدفوعة للاسترداد. يبقى السعر والاسترداد ومزود الدفع والتتبع قيد المراجعة."], ["أسئلة المحتوى", "استخدموا مسار التصحيح لجملة عامة تبدو خاطئة أو غامضة. لا تقدم Fursay نصيحة طارئة أو طبية أو نمائية أو قانونية أو تعليمية فردية."]]],
  },
};
Object.assign(TRUST, TRUST_OVERRIDES);

function esc(value) { return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); }
const CLOUDFLARE_POLICY_LINKS = {
  en: [["Cloudflare Privacy Policy", "https://www.cloudflare.com/privacypolicy/"], ["Turnstile Privacy Addendum", "https://www.cloudflare.com/turnstile-privacy-policy/"]],
  zh: [["Cloudflare 隱私政策", "https://www.cloudflare.com/privacypolicy/"], ["Turnstile 隱私附錄", "https://www.cloudflare.com/turnstile-privacy-policy/"]],
  ar: [["سياسة خصوصية Cloudflare", "https://www.cloudflare.com/privacypolicy/"], ["ملحق خصوصية Turnstile", "https://www.cloudflare.com/turnstile-privacy-policy/"]],
};
function linkifyCloudflarePolicies(locale, text) {
  let html = esc(text);
  for (const [label, href] of CLOUDFLARE_POLICY_LINKS[locale]) {
    const needle = esc(label);
    if (!html.includes(needle)) throw new Error(`privacy_policy_label_missing:${locale}:${label}`);
    html = html.replace(needle, `<a href="${href}" rel="noopener">${needle}</a>`);
  }
  return html;
}
function route(locale, suffix) { return `${LOCALES[locale].prefix}${suffix}` || "/"; }
function write(siteDir, routePath, content) {
  const relative = routePath === "/" ? "index.html" : `${routePath.replace(/^\//, "")}.html`;
  mkdirSync(dirname(resolve(siteDir, relative)), { recursive: true });
  writeFileSync(resolve(siteDir, relative), `${content}\n`);
}
function alternateLinks(suffix) {
  return `<link rel="alternate" hreflang="en" href="${ORIGIN}${suffix}"><link rel="alternate" hreflang="zh-TW" href="${ORIGIN}/zh${suffix}"><link rel="alternate" hreflang="ar" href="${ORIGIN}/ar${suffix}"><link rel="alternate" hreflang="x-default" href="${ORIGIN}${suffix}">`;
}
function nav(locale, suffix) {
  const l = LOCALES[locale];
  return `<nav class="brand-nav" aria-label="${l.label}"><div class="brand-shell brand-nav__inner"><a class="brand-nav__logo" href="${route(locale, "/")}">Fursay</a><div class="brand-nav__links"><a href="${route(locale, "/")}">${l.home}</a><a href="${route(locale, "/guides")}">${l.guides}</a><a href="${route(locale, "/products")}">${l.products}</a><a href="${route(locale, "/about")}">${l.about}</a><a href="${route(locale, "/editorial-method")}">${l.method}</a></div><div class="brand-language" aria-label="Language"><a href="${suffix}">EN</a><a href="/zh${suffix}">中文</a><a href="/ar${suffix}">عربي</a></div></div></nav>`;
}
function footer(locale) {
  const l = LOCALES[locale];
  return `<footer class="brand-footer"><div class="brand-shell brand-footer__inner"><strong>${locale === "zh" ? "Fursay · 家長帶領的雙語故事時光" : locale === "ar" ? "Fursay · لحظات قصص ثنائية اللغة يقودها الوالدان" : "Fursay · Parent-led bilingual story moments"}</strong><div class="brand-footer__links"><a href="${route(locale, "/about")}">${l.about}</a><a href="${route(locale, "/editorial-method")}">${l.method}</a><a href="${route(locale, "/contact")}">${l.contact}</a><a href="${route(locale, "/privacy")}">${l.privacy}</a><a href="${route(locale, "/terms")}">${l.terms}</a><a href="${route(locale, "/support")}">${l.support}</a>${sisterSiteLink(locale)}</div></div></footer>`;
}
function baseHead(locale, suffix, title, description, type = "website") {
  const l = LOCALES[locale]; const canonical = `${ORIGIN}${route(locale, suffix)}`;
  return `<!doctype html><html lang="${l.lang}"${l.dir === "rtl" ? ' dir="rtl"' : ""}><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Fursay</title><meta name="description" content="${esc(description)}"><meta name="google-adsense-account" content="${ADSENSE_ACCOUNT}"><link rel="canonical" href="${canonical}">${alternateLinks(suffix)}<link rel="icon" href="/favicon.svg"><meta name="theme-color" content="#2d6a4f"><meta property="og:type" content="${type}"><meta property="og:site_name" content="Fursay"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${ORIGIN}/og-image.png"><meta name="twitter:card" content="summary_large_image"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700;800;900&family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/css/picture-world-tools-20260613-products1.css"><link rel="stylesheet" href="${BRAND_CSS}"><link rel="stylesheet" href="${CSS}"></head>`;
}
function head(locale, suffix, title, description, type = "website") {
  if (locale === "zh") description = ZH_META_DESCRIPTIONS[suffix] || description;
  const lang = LOCALES[locale].lang;
  const ogLocale = { en: "en_US", "zh-TW": "zh_TW", ar: "ar_SA" }[lang];
  const alternates = ["en_US", "zh_TW", "ar_SA"].filter((value) => value !== ogLocale);
  const image = `${ORIGIN}/og-image.png`;
  const social = `<meta property="og:image:alt" content="${esc(title)} — Fursay"><meta property="og:locale" content="${ogLocale}">${alternates.map((value) => `<meta property="og:locale:alternate" content="${value}">`).join("")}<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${esc(title)} — Fursay">`;
  return baseHead(locale, suffix, title, description, type).replace("</head>", `${social}</head>`);
}
function articleBody(locale, guide) {
  const d = guide.details[locale];
  const depth = ALL_EDITORIAL_DEPTH[guide.slug];
  if (!depth) throw new Error(`Missing editorial depth for ${guide.slug}`);
  const details = [d.scene, d.goal, d.routine, d.example, d.observe, d.bridge, d.limit];
  const notes = depth.notes[locale];
  const supplements = EDITORIAL_SUPPLEMENTS[guide.slug]?.[locale] || [];
  const localeExtension = EDITORIAL_LOCALE_EXTENSIONS[guide.slug]?.[locale];
  const finalNote = EDITORIAL_FINAL_NOTES[guide.slug]?.[locale];
  const expansion = ROUND3_EDITORIAL_EXPANSIONS[guide.slug];
  return depth.headings[locale].map((heading, index) => {
    const paragraphs = [details[index]];
    if (notes[index]) paragraphs.push(notes[index]);
    if (index === 3 && locale === "zh" && expansion?.zh) paragraphs.push(expansion.zh);
    if (index === 3 && locale === "ar" && expansion?.ar) paragraphs.push(expansion.ar);
    if (index === 3 && locale === "zh" && expansion?.zhFollowup) paragraphs.push(expansion.zhFollowup);
    if (index === 3 && locale === "ar" && expansion?.arFollowup) paragraphs.push(expansion.arFollowup);
    if (index === 3 && finalNote) paragraphs.push(finalNote);
    if (index === 4 && localeExtension) paragraphs.push(localeExtension);
    if (index === 5 && supplements[0]) paragraphs.push(supplements[0]);
    if (index === 6 && supplements[1]) paragraphs.push(supplements[1]);
    return `<section id="section-${index + 1}" data-guide-section><h2>${esc(heading)}</h2>${paragraphs.map((paragraph) => `<p data-guide-original>${esc(paragraph)}</p>`).join("")}</section>`;
  }).join("");
}
function guideTool(locale, tool) {
  if (!tool?.items?.[locale]) return "";
  const lead = locale === "zh"
    ? "依序看一看，挑一項嘗試；任何一步都可以略過。"
    : locale === "ar"
      ? "اتبعوا الإشارات أو اختاروا واحدة، ويمكن ترك أي خطوة."
      : "Use the prompts in order or choose one; any step may be skipped.";
  return `<section class="guide-tool" data-guide-original-tool aria-labelledby="guide-tool-title"><h2 id="guide-tool-title">${esc(tool.title[locale])}</h2><p>${esc(lead)}</p><ol>${tool.items[locale].map((item) => `<li>${esc(item)}</li>`).join("")}</ol><p class="guide-tool-print-note">${locale === "zh" ? "可用瀏覽器列印功能列印此卡；不列印也能直接使用。" : locale === "ar" ? "يمكن طباعة هذه البطاقة من المتصفح أو استخدامها مباشرة من دون طباعة." : "Print this card from your browser, or use it directly without printing."}</p></section>`;
}
function guidePage(locale, guide) {
  const l = LOCALES[locale], c = COPY[locale], suffix = `/guides/${guide.slug}`, title = guide.title[locale], description = guide.description[locale];
  const depth = ALL_EDITORIAL_DEPTH[guide.slug];
  const datePublished = guide.datePublished || EDITORIAL_UPDATED;
  const dateModified = guide.dateModified || EDITORIAL_UPDATED;
  const guideRoute = route(locale, suffix); const story = route(locale, guide.world === "koko" ? "/koko" : "/arabic"); const product = route(locale, guide.world === "koko" ? "/products/koko-printable" : "/products/noor-worksheet");
  const organization = { "@type": "Organization", "@id": `${ORIGIN}/#organization`, name: "Fursay", url: ORIGIN, email: "contact@fursay.com", contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: "contact@fursay.com", availableLanguage: ["English", "Traditional Chinese", "Arabic"] } };
  const schemas = { "@context": "https://schema.org", "@graph": [{ "@type": "Article", headline: title, description, datePublished, dateModified, inLanguage: l.lang, mainEntityOfPage: { "@id": `${ORIGIN}${guideRoute}` }, author: { "@type": "Organization", name: c.team, url: `${ORIGIN}${route(locale, "/about")}` }, publisher: { "@id": `${ORIGIN}/#organization` }, image: `${ORIGIN}/og-image.png` }, organization, { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: l.home, item: `${ORIGIN}${route(locale, "/")}` }, { "@type": "ListItem", position: 2, name: l.guides, item: `${ORIGIN}${route(locale, "/guides")}` }, { "@type": "ListItem", position: 3, name: title, item: `${ORIGIN}${guideRoute}` }] }] };
  const sourceHeading = locale === "zh" ? "資料來源與文章專屬說明" : locale === "ar" ? "المصادر وصلتها بهذا الدليل" : "Sources and guide-specific relevance";
  const relatedHeading = locale === "zh" ? "相關家長指南" : locale === "ar" ? "أدلة تحريرية مرتبطة" : "Related parent guides";
  const todayHeading = locale === "zh" ? "今天可以怎麼做" : locale === "ar" ? "ما الذي يمكن فعله اليوم" : "What you can do today";
  const sources = depth.sources.map(([key, relevance]) => { const [name, url] = ALL_EDITORIAL_SOURCES[key]; return `<li><a href="${esc(url)}" rel="noopener" target="_blank">${esc(name)}</a><p data-source-relevance>${esc(relevance[locale])}</p></li>`; }).join("");
  const editorialLinks = depth.links.map((slug) => { const related = GUIDES.find((item) => item.slug === slug); return `<a href="${route(locale, `/guides/${slug}`)}">${esc(related.title[locale])}</a>`; }).join("");
  const tonight = locale === "en" && guide.slug === "three-chinese-words-a-day"
    ? `<section class="editorial-today" aria-labelledby="tonight-words"><h2 id="tonight-words">Try three words tonight</h2><p>At bedtime, point to 水 (shuǐ, water) and 書 (shū, book), then say 睡覺 (shuì jiào, sleep) as you settle in. Say each word naturally; your child can point, listen, or stop whenever they like.</p><p><a href="/product-samples/noor-worksheet">Preview the free printable Nour worksheet</a> for a story, Chinese words, and an activity with Arabic parent prompts. Or explore <a href="/arabic">Nour and Zayd’s story world</a>.</p><p>For another small routine, read <a href="/guides/three-minute-chinese-routine">the three-minute Chinese routine</a>.</p></section>`
    : "";
  const nextSteps = guide.slug === "three-minute-chinese-routine" ? {
    en: ["Next steps", "Nour’s greeting story", "Nour’s Chinese stories", "Chinese storytime for Arabic-speaking families", "Get the free story pack"],
    zh: ["下一步", "努爾的中文問候故事", "努爾中文故事", "阿語家庭中文共讀指南", "取得免費故事包"],
    ar: ["الخطوات التالية", "تحيات نور", "قصص نور الصينية", "دليل القراءة الصينية للعائلات الناطقة بالعربية", "احصلوا على حزمة القصة المجانية"]
  }[locale] : null;
  const nextSection = nextSteps ? `<section class="editorial-related" aria-label="${esc(nextSteps[0])}"><h2>${esc(nextSteps[0])}</h2><ul><li><a href="${route(locale, "/episodes/noor-greetings")}">${esc(nextSteps[1])}</a></li><li><a href="${route(locale, "/arabic")}">${esc(nextSteps[2])}</a></li><li><a href="${route(locale, "/guides/chinese-storytime-for-arabic-speaking-families")}">${esc(nextSteps[3])}</a></li><li><a href="#inline-subscribe-title">${esc(nextSteps[4])}</a></li></ul></section>` : "";
  return `${head(locale, suffix, title, description, "article").replace("</head>", '<link rel="stylesheet" href="/css/inline-subscribe-20261101.css"></head>')}<body class="brand-surface editorial-page">${nav(locale, suffix)}<main class="editorial-shell"><article><header class="editorial-hero"><p class="brand-kicker">${guide.world === "koko" ? "Koko · English story practice" : "Nour · Chinese story practice"}</p><h1>${esc(title)}</h1><p class="editorial-lede">${esc(description)}</p><div class="editorial-today"><h2>${esc(todayHeading)}</h2><p>${esc(depth.today[locale])}</p></div>${tonight}${guide.slug === "koko-feelings-at-bedtime" ? `<nav aria-label="${esc(locale === "zh" ? "下一步" : locale === "ar" ? "الخطوة التالية" : "Next steps")}"><a class="brand-btn" href="${story}">${esc(c.related)}</a> <a class="brand-btn brand-btn--secondary" href="#inline-subscribe-title">${esc(locale === "zh" ? "訂閱免費故事包" : locale === "ar" ? "اشتركوا لحزمة القصص المجانية" : "Get the free story pack")}</a> <a class="brand-btn brand-btn--secondary" href="${product}">${esc(c.sample)}</a></nav>` : ""}<p class="editorial-byline" data-guide-editorial-byline data-editorial-standard><strong>${esc(c.team)}</strong> · ${c.published}: <time datetime="${datePublished}">${datePublished}</time> · ${c.updated}: <time datetime="${dateModified}">${dateModified}</time></p><p class="editorial-boundary" data-editorial-standard>${esc(c.intro)}</p></header><nav class="editorial-toc" aria-label="${esc(c.contents)}"><strong>${esc(c.contents)}</strong><ol>${depth.headings[locale].map((item, i) => `<li><a href="#section-${i + 1}">${esc(item)}</a></li>`).join("")}</ol></nav><div class="editorial-body">${articleBody(locale, guide)}${guideTool(locale, guide.tool)}${productBooklist(locale, "guide", guide)}<section data-guide-sources><h2>${esc(sourceHeading)}</h2><p data-editorial-standard>${esc(c.sourceNote)}</p><ul class="source-list">${sources}</ul><p data-guide-revision><strong>${c.updated}:</strong> ${esc(guide.details[locale].revision)}</p><p data-editorial-standard><a href="${route(locale, "/editorial-method")}">${esc(l.method)}</a> · <a href="${route(locale, "/contact")}#corrections">${esc(c.correction)}</a></p></section>${inlineSubscribe(locale, "guide_end", guide.slug, guide.world === "noor" ? "noor" : "koko")}<section class="editorial-related" data-editorial-links><h2>${esc(relatedHeading)}</h2>${editorialLinks}</section>${nextSection}<aside class="editorial-next"><a class="brand-btn" href="${story}">${esc(c.related)}</a><a class="brand-btn brand-btn--secondary" href="${product}">${esc(c.sample)}</a></aside></div></article></main>${footer(locale)}<script type="application/ld+json">${JSON.stringify(schemas)}</script><script src="/js/site-shared-20261120m-click-inline.js"></script></body></html>`;
}

function aboutSampleActions(locale) {
  const src = locale === "en" ? "about" : `${locale}_about`;
  const koko = `${route(locale, "/product-samples/koko-printable")}?utm_source=${src}&utm_medium=site&utm_campaign=koko_story_funnel&utm_content=sprint-1204-about-sample`;
  const noor = `${route(locale, "/product-samples/noor-worksheet")}?utm_source=${src}&utm_medium=site&utm_campaign=noor_story_funnel&utm_content=sprint-1204-about-sample`;
  const labels = {
    en: ["Preview the Koko sample", "Preview the Nour sample"],
    zh: ["預覽 Koko 免費樣本", "預覽努爾免費樣本"],
    ar: ["معاينة عينة Koko", "معاينة عينة نور"],
  }[locale];
  return `<p class="editorial-actions"><a class="brand-btn" href="${koko}" data-product-sample-preview="koko">${labels[0]}</a> <a class="brand-btn" href="${noor}" data-product-sample-preview="noor">${labels[1]}</a></p>`;
}

function infoLinks(locale, includeGuides = true, source = "editorial") {
  const labels = {
    en: ["Explore story products", "Browse parent guides"],
    zh: ["探索故事產品", "瀏覽家長指南"],
    ar: ["استكشفوا منتجات القصص", "تصفحوا أدلة الوالدين"],
  }[locale];
  const utmSource = locale === "en" ? source : `${locale}_${source}`;
  const productsHref = `${route(locale, "/products")}?utm_source=${utmSource}&utm_medium=site&utm_campaign=product_interest_validation&utm_content=${source}_product_info`;
  return `<aside class="editorial-next"><a class="brand-btn brand-btn--secondary" href="${productsHref}" data-product-info-link="all" data-interest-stage="info_page" data-signup-source="${source}_product_info">${labels[0]}</a>${includeGuides ? `<a class="brand-btn brand-btn--secondary" href="${route(locale, "/guides")}">${labels[1]}</a>` : ""}</aside>`;
}
function guidesHub(locale) {
  const l = LOCALES[locale];
  const title = locale === "zh" ? "家長雙語共讀指南" : locale === "ar" ? "أدلة القراءة الثنائية للوالدين" : "Parent guides for bilingual story time";
  const count = GUIDE_SLUGS.length;
  const description = locale === "zh" ? `${count} 篇可在家嘗試的英文與中文家庭情境指南，涵蓋故事、家庭練習與親子共讀。` : locale === "ar" ? `${count} دليلًا عمليًا لمواقف عائلية مع الإنجليزية والصينية، تضم قصصًا وأفكارًا للقراءة والأنشطة العائلية.` : `${count} practical guides for English and Chinese family moments, covering stories, family practice, and shared reading.`;
  const copy = {
    en: { title: "Bilingual Storytime, Pinyin & Feelings Guides", heading: "Bilingual storytime, Pinyin and feelings: parent guides", description: "Explore parent guides to bilingual storytime, Pinyin and tones, and talking about feelings through stories. Find a small family routine to try.", lede: "Explore 14 guides for English and Chinese family moments, from shared stories and Pinyin to talking about feelings.", label: "Find a guide:", links: ["English storytime", "Pinyin and tones", "Feelings through stories"] },
    zh: { title: "親子共讀、拼音與情緒故事指南", heading: "親子共讀、拼音與情緒故事：家長指南", description: "探索英文與中文親子共讀、拼音聲調和故事中的情緒詞，從家長指南選一個今天能嘗試的家庭小活動。", lede: "探索 14 篇英文與中文家庭情境指南，從親子共讀、拼音聲調到用故事談情緒，選一個小活動開始。", label: "依主題找指南：", links: ["英文故事共讀", "拼音與聲調", "用故事談情緒"] },
    ar: { title: "أدلة القراءة مع الأطفال وPinyin والمشاعر", heading: "أدلة الوالدين للقراءة وPinyin والمشاعر", description: "اكتشفوا أدلة للقراءة العائلية بالإنجليزية والصينية، وPinyin والنغمات، والحديث عن المشاعر من خلال القصص.", lede: "اكتشفوا 14 دليلًا لمواقف عائلية مع الإنجليزية والصينية، من القراءة المشتركة وPinyin إلى الحديث عن المشاعر بالقصص.", label: "اختاروا دليلًا:", links: ["قراءة قصة إنجليزية", "Pinyin والنغمات", "المشاعر من خلال القصص"] },
  }[locale];
  const { label, links } = copy;
  const shortcuts = ["english-storytime-without-fluent-english", "pinyin-and-tones-for-parents", "feelings-words-through-stories"].map((slug, i) => `<a href="${route(locale, `/guides/${slug}`)}">${esc(links[i])}</a>`).join(" · ");
  const starterSlugs = new Set(["english-storytime-without-fluent-english", "repetition-without-pressure", "three-chinese-words-a-day", "three-minute-chinese-routine"]);
  const groupDefs = [
    { key: "starter", title: localizedGuideHubTitle(locale, "starter"), select: (g) => starterSlugs.has(g.slug) },
    { key: "koko", title: localizedGuideHubTitle(locale, "koko"), select: (g) => g.world === "koko" && !starterSlugs.has(g.slug) },
    { key: "nour", title: localizedGuideHubTitle(locale, "nour"), select: (g) => g.world === "noor" && !starterSlugs.has(g.slug) },
  ];
  const groups = groupDefs.map((group) => `<section class="guide-group guide-group--${group.key}"><h2>${esc(group.title)}</h2><div class="guide-grid">${GUIDES.filter(group.select).map((g) => `<article class="guide-card"><p class="brand-kicker">${g.world === "koko" ? "Koko · English" : "Nour · Chinese"}</p><h3><a href="${route(locale, `/guides/${g.slug}`)}">${esc(g.title[locale])}</a></h3><p>${esc(g.description[locale])}</p><p><strong>${COPY[locale].team}</strong> · ${g.dateModified || EDITORIAL_UPDATED}</p></article>`).join("")}</div></section>`).join("");
  const schema = { "@context": "https://schema.org", "@type": "CollectionPage", name: title, description, url: `${ORIGIN}${route(locale, "/guides")}`, inLanguage: l.lang, datePublished: EDITORIAL_UPDATED, dateModified: EDITORIAL_CURRENT, hasPart: GUIDES.map((g) => ({ "@type": "Article", name: g.title[locale], url: `${ORIGIN}${route(locale, `/guides/${g.slug}`)}` })) };
  return `${head(locale, "/guides", title, description).replace("</head>", '<link rel="stylesheet" href="/css/inline-subscribe-20261101.css"></head>')}<body class="brand-surface editorial-page">${nav(locale, "/guides")}<main class="editorial-shell"><header class="editorial-hero"><p class="brand-kicker">Fursay editorial library</p><h1>${esc(title)}</h1><p class="editorial-lede">${esc(description)}</p><p>${esc(COPY[locale].intro)}</p><p>${esc(label)} ${shortcuts}</p></header>${groups}${infoLinks(locale, false)}${inlineSubscribe(locale, "guides_index_end")}</main>${footer(locale)}<script type="application/ld+json">${JSON.stringify(schema)}</script><script src="/js/site-shared-20261120m-click-inline.js"></script></body></html>`;
}
function localizedGuideHubTitle(locale, group) {
  const titles = {
    en: { starter: "Start with a small family routine", koko: "Koko · English story moments", nour: "Nour · Chinese story moments" },
    zh: { starter: "從一個家庭小流程開始", koko: "Koko 的英文故事情境", nour: "努爾的中文故事情境" },
    ar: { starter: "ابدأوا بروتين عائلي صغير", koko: "مواقف قصص Koko الإنجليزية", nour: "مواقف قصص نور الصينية" },
  };
  return titles[locale][group];
}
function trustPage(locale, kind) {
  const l = LOCALES[locale], [title, rawDescription, sections] = TRUST[kind][locale], suffix = `/${kind}`;
  const description = kind === "editorial-method" ? ({ en: "See how Fursay chooses family questions, checks sources, reviews three languages, and handles reader corrections.", zh: ZH_META_DESCRIPTIONS[suffix], ar: SHORT_META_DESCRIPTIONS["/ar/editorial-method"] })[locale] : locale === "zh" && kind === "privacy" ? "說明家長導向親子故事網站採用的最少資料原則與成人提交界線" : locale === "zh" && kind === "support" ? "提供故事頁、免費樣本、列印與成人電子郵件訂閱的使用協助" : rawDescription;
  const organization = { "@type": "Organization", "@id": `${ORIGIN}/#organization`, name: "Fursay", url: ORIGIN, email: "contact@fursay.com", contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: "contact@fursay.com", availableLanguage: ["English", "Traditional Chinese", "Arabic"] } };
  const dateModified = kind === "privacy" ? PRIVACY_UPDATED : EDITORIAL_CURRENT;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", name: title, description, url: `${ORIGIN}${route(locale, suffix)}`, inLanguage: l.lang, datePublished: EDITORIAL_UPDATED, dateModified, author: { "@id": `${ORIGIN}/#organization` }, publisher: { "@id": `${ORIGIN}/#organization` } }, organization] };
  const subjects = locale === "zh" ? ["Fursay 一般聯絡", "Fursay 內容修正", "Fursay 隱私請求", "Fursay 技術問題"] : locale === "ar" ? ["تواصل عام مع Fursay", "تصحيح محتوى Fursay", "طلب خصوصية Fursay", "مشكلة تقنية في Fursay"] : ["Fursay general contact", "Fursay content correction", "Fursay privacy request", "Fursay technical issue"];
  const renderedSections = sections.map(([h, p], i) => { const mail = kind === "contact" && i < 4 ? ` <a class="editorial-mail" href="mailto:contact@fursay.com?subject=${encodeURIComponent(subjects[i])}">contact@fursay.com</a>` : ""; const body = kind === "privacy" && ["Spam Protection", "垃圾訂閱防護", "الحماية من الاشتراكات الآلية"].includes(h) ? linkifyCloudflarePolicies(locale, p) : esc(p); return `<section${kind === "contact" && i === 1 ? ' id="corrections"' : ""}><h2>${esc(h)}</h2><p>${body}${mail}</p></section>`; }).join("");
  const hasSignup = ["about", "support", "contact"].includes(kind);
  const metaTitle = kind === "about" ? { en: "Bilingual Story Packs and Guides for Parents", zh: "給家長的雙語故事包與指南", ar: "حزم قصص ثنائية اللغة وأدلة للوالدين" }[locale] : title;
  if (kind === "about") schema["@graph"][0].name = metaTitle;
  const pageHead = head(locale, suffix, metaTitle, description);
  return `${hasSignup ? pageHead.replace("</head>", '<link rel="stylesheet" href="/css/inline-subscribe-20261101.css"></head>') : pageHead}<body class="brand-surface editorial-page policy-brand-page">${nav(locale, suffix)}<main class="editorial-shell"><article class="policy-card editorial-trust"><header><p class="brand-kicker">Fursay trust & accountability</p><h1>${esc(title)}</h1><p class="editorial-lede">${esc(kind === "editorial-method" ? rawDescription : description)}</p>${kind === "about" ? aboutSampleActions(locale) : ""}<p class="editorial-byline"><strong>Fursay Family Learning Editorial Team</strong> · ${COPY[locale].updated}: <time datetime="${dateModified}">${dateModified}</time></p></header>${renderedSections}</article>${hasSignup ? `${infoLinks(locale, true, kind)}${inlineSubscribe(locale, `${kind}_end`)}` : ""}</main>${footer(locale)}<script type="application/ld+json">${JSON.stringify(schema)}</script><script src="${hasSignup ? "/js/site-shared-20261120m-click-inline.js" : SHARED_JS}"></script></body></html>`;
}
// These long-form pages are maintained by hand and must never be rewritten.
export const HANDWRITTEN_GUIDE_SLUGS = new Set([
  "nour-name-in-chinese",
  "do-you-write-tone-marks",
  "bilingual-bedtime-books-for-toddlers",
  "picture-books-for-naming-feelings",
  "nour-and-zayd",
]);
function isHandwrittenGuidePath(path) {
  return /^(?:\/zh|\/ar)?\/guides\/([^/]+)$/.test(path)
    && HANDWRITTEN_GUIDE_SLUGS.has(path.split("/").at(-1));
}
function patchExistingIndexable(siteDir) {
  const sitemap = readFileSync(resolve(siteDir, "sitemap.xml"), "utf8");
  const paths = [...sitemap.matchAll(/<loc>https:\/\/fursay\.com([^<]*)<\/loc>/g)].map((m) => m[1] || "/");
  for (const path of paths) {
    if (isHandwrittenGuidePath(path)) continue;
    const file = resolve(siteDir, path === "/" ? "index.html" : path.endsWith("/") ? `${path.replace(/^\//, "")}index.html` : `${path.replace(/^\//, "")}.html`);
    let html = readFileSync(file, "utf8");
    html = html.replace(/<link rel="stylesheet" href="\/css\/editorial-[^"]+">/g, (tag) => tag.includes(CSS) ? tag : "");
    html = html.replace(/rel="noopener sponsored"/g, 'rel="sponsored noopener"');
    html = html.replace(/<section class="booklist-sec"([\s\S]*?)<\/section>/g, (section) => {
      const cards = [...section.matchAll(/\s*<div class="book-card reveal">[\s\S]*?<\/div>\s*<\/div>/g)].map((match) => match[0]);
      return cards.slice(2).reduce((trimmed, card) => trimmed.replace(card, ""), section);
    });
    if (!html.includes('name="google-adsense-account"')) html = html.replace(/<meta name="description"[^>]*>/i, (tag) => `${tag}<meta name="google-adsense-account" content="${ADSENSE_ACCOUNT}">`);
    if (!html.includes(`href="${CSS}"`)) html = html.replace(/<\/head>/i, `<link rel="stylesheet" href="${CSS}"></head>`);
    html = html.replace(/<div class="stat-num">1000\+<\/div><div class="stat-label">(?:Stories|故事|集)<\/div>/g, '<div class="stat-num">Growing</div><div class="stat-label">story library</div>');
    html = html.replace(/<div class="stat-num">100\+<\/div><div class="stat-label">(?:Stories|故事|集)<\/div>/g, '<div class="stat-num">Growing</div><div class="stat-label">story library</div>');
    html = html.replace(/<div class="stat-num">\+?1000<\/div><div class="stat-label">حلقة<\/div>/g, '<div class="stat-num">مكتبة</div><div class="stat-label">قصص</div>');
    html = html.replace(/<div class="stat-num">\+?100<\/div><div class="stat-label">حلقة<\/div>/g, '<div class="stat-num">مكتبة</div><div class="stat-label">قصص</div>');
    html = html.replace(/觀看全部 1000\+ 集/g, "觀看故事頻道");
    html = html.replace(/شاهد كل \+?1000 حلقة/g, "اكتشفوا قصص Koko");
    html = html.replace("See what is being prepared. There is still no public price or payment link.", "Read family guides, try free PDF samples, and choose optional adult email updates.");
    html = html.replace("查看正在準備的內容。目前仍沒有公開價格、付款連結或結帳。", "可閱讀家庭指南、下載免費 PDF 樣本，並自行選擇成人電子郵件更新。");
    html = html.replace("شاهدوا ما يتم تحضيره. لا يوجد حتى الآن سعر عام أو رابط دفع أو إتمام شراء.", "اقرؤوا أدلة الأسرة وحمّلوا عينات PDF المجانية واختاروا تحديثات البريد للبالغين إن رغبتم.");
    html = html.replace("Preview a printable, download the Koko PDF, or open the Nour story path. No payment or checkout is involved.", "Preview an activity, download the Koko PDF, or open Nour's story path. The free sample needs no email signup.");
    html = html.replace("可以先預覽活動、下載 Koko PDF，或打開努爾故事入口。這裡沒有付款或結帳。", "可先預覽活動、下載 Koko PDF，或打開努爾故事入口；使用免費樣本不需加入電子郵件名單。");
    html = html.replace("عاينوا نشاطا، نزّلوا ملف Koko، أو افتحوا مسار قصة نور. لا يوجد دفع أو إتمام شراء.", "عاينوا نشاطًا أو نزّلوا ملف Koko أو افتحوا قصة نور؛ لا تحتاج العينة المجانية إلى تسجيل بريد.");
    if (!html.includes("editorial-page") && !html.includes("data-editorial-nav") && !html.includes('class="l3-nav"')) {
      const locale = path.startsWith("/zh/") || path === "/zh/" ? "zh" : path.startsWith("/ar/") || path === "/ar/" ? "ar" : "en";
      const links = `<div class="editorial-utility-links" data-editorial-nav><a href="${route(locale, "/guides")}">${LOCALES[locale].guides}</a><a href="${route(locale, "/about")}">${LOCALES[locale].about}</a><a href="${route(locale, "/editorial-method")}">${LOCALES[locale].method}</a></div>`;
      html = html.replace(/<\/nav>/i, `${links}</nav>`);
    }
    html = html.replace(/<script data-editorial-nav-measure>[\s\S]*?<\/script>/g, "");
    if (html.includes('id="mainNav"') && html.includes('data-editorial-nav') && !html.includes('/js/editorial-nav-20261102-v1.js')) {
      html = html.replace(/<\/nav>/i, `</nav><script src="/js/editorial-nav-20261102-v1.js" defer></script>`);
    }
    if (/class="booklist-note\b/.test(html) && !html.includes("data-booklist-editorial-note")) {
      const locale = path.startsWith("/zh/") || path === "/zh/" ? "zh" : path.startsWith("/ar/") || path === "/ar/" ? "ar" : "en";
      const note = locale === "zh" ? "書單只延伸本頁的核心故事主題，不是完成活動的必要步驟。我們保留兩本和角色情境最直接相關的書，讓家長先看內容說明，再自行判斷語言、文化、紙本形式與家庭預算是否合適。零售商決定供貨與版本；孩子不需要購買或讀完任何一本，仍可使用故事與免費樣本。" : locale === "ar" ? "تمتد القائمة من موضوع القصة الأساسي وليست خطوة لازمة لإكمال النشاط. نحتفظ بكتابين مرتبطين مباشرة بالمشهد كي يقرأ الوالد الوصف ويقرر ملاءمة اللغة والثقافة والصيغة والميزانية. يتحكم المتجر في التوفر والنسخ، ويمكن للأسرة استعمال القصة والعينة المجانية من دون شراء أو إكمال أي كتاب." : "The booklist extends the page's core story theme; it is not required to complete an activity. We keep two books with the clearest connection to the scene so an adult can read the description and decide whether the language, culture, format, and family budget fit. Retailers control availability and editions, and families can use the story and free sample without buying or finishing either book.";
      html = html.replace(/<p class="booklist-note([^"]*)">/, `<p class="booklist-editorial-note" data-booklist-editorial-note>${esc(note)}</p><p class="booklist-note$1">`);
    }
    const purchaseGuideTargets = {
      "/koko": "picture-books-for-naming-feelings",
      "/arabic": "bilingual-bedtime-books-for-toddlers",
      "/episodes/koko-feelings": "picture-books-for-naming-feelings",
      "/episodes/noor-greetings": "bilingual-bedtime-books-for-toddlers",
    };
    const locale = path.startsWith("/zh/") ? "zh" : path.startsWith("/ar/") ? "ar" : "en";
    const localPath = locale === "en" ? path : path.slice(3);
    const purchaseGuideSlug = purchaseGuideTargets[localPath];
    if (purchaseGuideSlug && !html.includes("data-purchase-guide-link")) {
      const guide = GUIDES.find((item) => item.slug === purchaseGuideSlug);
      const lead = { en: "Looking for book suggestions?", zh: "想看選書建議？", ar: "هل تبحثون عن اقتراحات للكتب؟" }[locale];
      const link = `<p data-purchase-guide-link>${lead} <a href="${route(locale, `/guides/${purchaseGuideSlug}`)}">${esc(guide.title[locale])}</a></p>`;
      html = html.replace(/(<section class="booklist-sec"[\s\S]*?)(<\/section>)/, (_, section, end) => `${section}${link}${end}`);
    }
    const metaDescription = SHORT_META_DESCRIPTIONS[path];
    if (metaDescription) {
      for (const selector of ["name=\"description\"", "property=\"og:description\"", "name=\"twitter:description\""]) {
        html = html.replace(new RegExp(`(<meta\\s+${selector}\\s+content=")[^"]*(")`, "i"), `$1${esc(metaDescription)}$2`);
      }
      // Update the page's primary structured-data description while preserving other entities.
      let updated = false;
      html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, (block) => {
        if (updated || !/"description"\s*:/.test(block)) return block;
        updated = true;
        return block.replace(/("description"\s*:\s*)"(?:\\.|[^"\\])*"/, (_, prefix) => `${prefix}${JSON.stringify(metaDescription)}`);
      });
    }
    // Search snippets are independent of visible headings and social metadata.
    const searchSnippets = {
      "/about": { title: "About Fursay: Stories, Guides & Free Printables | Fursay" },
      "/ar/guides/three-minute-chinese-routine": {
        title: "روتين لتعلّم الصينية مع الطفل في ثلاث دقائق | Fursay",
        description: "جرّبوا نشاطًا صينيًا قصيرًا مع الطفل: ابدؤوا بتحية نور، واستخدموا لعبة لفعل واحد، ثم اختاروا الوداع أو إعادة النشاط مرة واحدة."
      }
    };
    const snippet = searchSnippets[path];
    if (snippet) {
      html = html.replace(/<title>[^<]*<\/title>/i, `<title>${esc(snippet.title)}</title>`);
      if (snippet.description) html = html.replace(/(<meta name="description" content=")[^"]*(")/i, `$1${esc(snippet.description)}$2`);
    }
    writeFileSync(file, html);
  }
  const linksFile = resolve(siteDir, "links.html");
  let linksHtml = readFileSync(linksFile, "utf8");
  if (!/name=["']robots["']/i.test(linksHtml)) linksHtml = linksHtml.replace(/<meta name="description"[^>]*>/i, (tag) => `${tag}<meta name="robots" content="noindex,follow">`);
  writeFileSync(linksFile, linksHtml);
}
function patchLlms(siteDir) {
  const file = resolve(siteDir, "llms.txt");
  let text = readFileSync(file, "utf8");
  text = text.replace(/Current expected Books\.com\.tw affiliate links: \d+/, "Current expected Books.com.tw affiliate links: 11");
  text = text.replace(/Current expected Amazon affiliate links: \d+/, "Current expected Amazon affiliate links: 24");
  text = text.replace(/Koko printable presale-preparation page/gi, "Koko free printable family guide");
  text = text.replace(/Nour worksheet presale-preparation page/gi, "Nour free worksheet family guide");
  text = text.replace(/Affiliate click tracking is expected on all \d+ public story and episode pages\./, "Affiliate click tracking is expected on all 18 public story and episode pages.");
  const start = "Editorial library:";
  const end = "Creator and sharing references:";
  const lines = [start, ...Object.values(LOCALES).flatMap((locale) => [
    `${ORIGIN}${locale.prefix}/guides`,
    `${ORIGIN}${locale.prefix}/about`,
    `${ORIGIN}${locale.prefix}/editorial-method`,
    `${ORIGIN}${locale.prefix}/contact`,
    `${ORIGIN}${locale.prefix}/terms`,
    ...GUIDE_SLUGS.map((slug) => `${ORIGIN}${locale.prefix}/guides/${slug}`),
  ]), ""];
  const block = `${lines.join("\n")}\n`;
  const pattern = new RegExp(`${start}[\\s\\S]*?(?=${end})`);
  text = pattern.test(text) ? text.replace(pattern, block) : text.replace(end, `${block}${end}`);
  writeFileSync(file, text);
}
function patchSiteStructure(siteDir) {
  const file = resolve(siteDir, "data/site-structure.json");
  const data = JSON.parse(readFileSync(file, "utf8"));
  data.sharedAssets ||= {};
  data.sharedAssets.css ||= [];
  data.sharedAssets.css = data.sharedAssets.css.filter((asset) => !/^\/css\/editorial-/.test(asset) || asset === CSS);
  if (!data.sharedAssets.css.includes(CSS)) data.sharedAssets.css.push(CSS);
  if (!data.sharedAssets.css.includes("/css/inline-subscribe-20261101.css")) data.sharedAssets.css.push("/css/inline-subscribe-20261101.css");
  data.sharedAssets.js ||= [];
  if (!data.sharedAssets.js.includes("/js/site-shared-20261120m-click-inline.js")) data.sharedAssets.js.push("/js/site-shared-20261120m-click-inline.js");
  if (!data.sharedAssets.js.includes("/js/editorial-nav-20261102-v1.js")) data.sharedAssets.js.push("/js/editorial-nav-20261102-v1.js");
  const retained = (data.pages || []).filter((page) => page.type !== "editorialGuide" && page.type !== "editorialTrust" && page.key !== "guides");
  const localizedRoutes = (suffix) => ({ en: suffix, "zh-TW": `/zh${suffix}`, ar: `/ar${suffix}` });
  const editorial = [
    { key: "guides", route: "/guides", type: "editorialHub", localizedRoutes: localizedRoutes("/guides") },
    ...GUIDES.map((guide) => ({ key: `guide-${guide.slug}`, route: `/guides/${guide.slug}`, type: "editorialGuide", localizedRoutes: localizedRoutes(`/guides/${guide.slug}`) })),
    ...["about", "editorial-method", "contact", "terms"].map((name) => ({ key: name, route: `/${name}`, type: "editorialTrust", localizedRoutes: localizedRoutes(`/${name}`) })),
  ];
  data.pages = [...retained, ...editorial];
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
function writeCss(siteDir) {
  const css = `h1,h2,h3,h4{text-wrap:balance}main p,section p,article p,.hero-sub,.card-desc{text-wrap:pretty}.editorial-shell{width:min(1120px,calc(100% - 32px));margin:0 auto;padding:48px 0 72px}.editorial-hero{max-width:820px;margin:0 auto 32px}.editorial-hero h1{font:800 clamp(2.25rem,5vw,4.5rem)/1.03 "Baloo 2","Cairo",sans-serif;color:#173f35}.editorial-lede{font-size:1.18rem;line-height:1.75;color:#365b52}.editorial-today{margin:24px 0;padding:20px 22px;border-radius:24px;background:#eef8f2;border:1px solid #cfe4d6}.editorial-today h2{margin:0 0 8px;font:800 1.35rem/1.2 "Baloo 2","Cairo",sans-serif;color:#215b4a}.editorial-today p{margin:0;line-height:1.7}.editorial-byline,.editorial-boundary{padding:14px 18px;border-radius:18px;background:#fff8e8;border:1px solid #eadbb8;line-height:1.6}.editorial-toc{max-width:820px;margin:0 auto 32px;padding:22px 26px;border-radius:24px;background:#eef8f2}.editorial-toc ol{columns:2;gap:36px}.editorial-toc li{margin:.55rem 0}.editorial-body{max-width:820px;margin:0 auto}.editorial-body section{scroll-margin-top:24px;margin:0 0 34px}.editorial-body h2,.guide-group h2,.editorial-trust h2{font:800 clamp(1.55rem,3vw,2.2rem)/1.15 "Baloo 2","Cairo",sans-serif;color:#215b4a}.editorial-body p,.editorial-trust p{font-size:1.05rem;line-height:1.85;color:#294940}.source-list li{margin:0 0 18px}.source-list p{font-size:.96rem}.editorial-related{display:flex;gap:12px;flex-wrap:wrap;padding:22px;border-radius:22px;background:#f4faf6}.editorial-related h2{flex-basis:100%;margin:0}.editorial-related a,.editorial-mail{font-weight:800;color:#1f624e;text-underline-offset:3px}.editorial-next{display:flex;gap:12px;flex-wrap:wrap;margin-top:36px}.guide-group{margin:54px 0}.guide-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}.guide-card{padding:26px;border-radius:26px;background:#fff;border:1px solid #d9e9df;box-shadow:0 12px 30px rgba(31,85,68,.08)}.guide-card h3{font:800 1.45rem/1.2 "Baloo 2","Cairo",sans-serif}.guide-card p{line-height:1.7}.editorial-trust{max-width:820px;margin:0 auto}.editorial-utility-links{display:flex;gap:12px;align-items:center;justify-content:center;padding:8px 16px;background:#eef8f2;font-weight:800}.editorial-utility-links a{color:#245948;text-decoration:none}body.picture-world .editorial-utility-links{position:absolute;top:calc(100% + 8px);right:0;width:max-content;max-width:100%;border:1px solid #d9e9df;border-radius:16px;box-shadow:0 8px 22px rgba(31,85,68,.1)}html[dir="rtl"] body.picture-world .editorial-utility-links{right:auto;left:0}@media(max-width:760px){.editorial-shell{padding-top:28px}.editorial-toc ol{columns:1}.guide-grid{grid-template-columns:1fr}.editorial-utility-links{flex-wrap:wrap;font-size:.9rem}.brand-nav__links{overflow-x:auto}.editorial-body p{font-size:1rem}}@media(prefers-reduced-motion:reduce){.editorial-page *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}`;
  const mobileEditorialNav = `@media(max-width:900px){.editorial-page .brand-nav__inner{flex-wrap:wrap;padding-block:8px}.editorial-page .brand-nav__links{display:flex;width:100%;order:3;margin:0;flex-wrap:wrap;justify-content:center;gap:4px}.editorial-page .brand-nav__links a{flex:0 1 auto;min-height:44px;padding-inline:10px}.editorial-page .editorial-shell{padding-top:32px}}`;
  const toolCss = `.guide-tool{margin:32px 0;padding:24px;border:2px solid #b8d9c7;border-radius:24px;background:#f4faf6;break-inside:avoid}.guide-tool h2{margin-top:0}.guide-tool ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;padding-left:1.4rem}.guide-tool li{padding:14px 14px 14px 8px;border-radius:16px;background:#fff;line-height:1.65}.guide-tool-print-note{font-size:.9rem!important;color:#49675c!important}@media print{body *{visibility:hidden!important}.guide-tool,.guide-tool *{visibility:visible!important}.guide-tool{position:absolute;inset:0;margin:0;padding:24px;border:0;box-shadow:none;max-width:100%}.guide-tool-print-note{display:none!important}.guide-tool li{border:1px solid #888}}`;
  writeFileSync(resolve(siteDir, CSS.replace(/^\//, "")), `${css}${toolCss}${mobileEditorialNav}@media(max-width:900px){body.picture-world #mainNav{height:auto!important;flex-wrap:wrap!important}body.picture-world .editorial-utility-links,html[dir="rtl"] body.picture-world .editorial-utility-links{position:static;flex:1 0 100%;width:auto;min-width:0;max-width:100%;flex-wrap:wrap;overflow-wrap:anywhere}body.picture-world .hero,body.picture-world.world-home .hero,body.picture-world.world-koko .hero,body.picture-world.world-arabic .hero{margin-top:max(76px,calc(var(--editorial-nav-height, 0px) + 40px))!important}}\n`);
}

function taipeiDate(date = new Date()) {
  const values = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date).map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function addDays(dateText, days) {
  const date = new Date(`${dateText}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function writeAdsenseReadiness(siteDir) {
  const evidence = existsSync(ADSENSE_EVIDENCE_PATH) ? JSON.parse(readFileSync(ADSENSE_EVIDENCE_PATH, "utf8")) : {};
  const now = new Date();
  const today = taipeiDate(now);
  const maxAgeMs = 3 * 24 * 60 * 60 * 1000;
  const sourceGates = evidence.gates || {};
  const gates = Object.fromEntries(Object.entries(sourceGates).map(([key, entry = {}]) => {
    const checkedMs = entry.checkedAt ? Date.parse(entry.checkedAt) : Number.NaN;
    const ageMs = now.getTime() - checkedMs;
    return [key, {
      status: entry.status || "unknown",
      checkedAt: entry.checkedAt || null,
      source: entry.source || "not_recorded",
      fresh: Number.isFinite(checkedMs) && ageMs >= 0 && ageMs <= maxAgeMs,
      ...(key === "editorialPagesWithImpressions" ? { value: Number.isFinite(entry.value) ? entry.value : null, minimum: 5 } : {}),
    }];
  }));
  const materialDeployment = evidence.lastMaterialDeployment || null;
  const materialChange = EDITORIAL_CURRENT;
  const stableAnchor = [materialDeployment, materialChange].filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))).sort().at(-1) || null;
  const stableWindowReadyAt = stableAnchor ? addDays(stableAnchor, 14) : null;
  const stableWindowComplete = Boolean(stableWindowReadyAt && today >= stableWindowReadyAt);
  const sourceUrls = new Set(Object.values(ALL_EDITORIAL_DEPTH).flatMap((guide) => guide.sources.map(([key]) => ALL_EDITORIAL_SOURCES[key]?.[1]).filter(Boolean)));
  const contentShapeReady = GUIDES.length === Object.keys(ALL_EDITORIAL_DEPTH).length + HANDWRITTEN_GUIDE_SLUGS.size && GUIDES.filter((guide) => !HANDWRITTEN_GUIDE_SLUGS.has(guide.slug)).every((guide) => ALL_EDITORIAL_DEPTH[guide.slug]) && Object.keys(ALL_EDITORIAL_DEPTH).length === 12 && Object.values(ALL_EDITORIAL_DEPTH).every((guide) => guide.sources.length >= 3 && guide.links.length >= 2);
  const evidenceFresh = Object.entries(gates).filter(([key]) => key !== "editorialPagesWithImpressions").every(([, gate]) => gate.fresh);
  const loveReady = gates.lovetypesReady?.status === "ready" && gates.lovetypesReady.fresh;
  const impressionsReady = gates.editorialPagesWithImpressions?.status === "passed" && gates.editorialPagesWithImpressions.value >= 5 && gates.editorialPagesWithImpressions.fresh;
  const requiredStatuses = ["adsTxtAuthorized", "gscSitemapAccepted", "importantPagesRecrawled", "unexpectedUrlsLeavingIndex", "productionAuditGreen", "reviewActionAvailable"];
  const requiredEvidenceReady = requiredStatuses.every((key) => gates[key]?.status === "passed" && gates[key].fresh);
  const readyToSubmit = Boolean(contentShapeReady && sourceUrls.size >= 26 && loveReady && impressionsReady && requiredEvidenceReady && evidenceFresh && stableWindowComplete);
  const readiness = {
    schemaVersion: 2,
    status: readyToSubmit ? "ready_to_submit" : "not_ready",
    publisherId: PUBLISHER_ID,
    lovetypesPrerequisite: gates.lovetypesReady?.status || "unknown",
    adRuntimeEnabled: false,
    reviewSubmitted: false,
    minimumStableDays: 14,
    maximumEvidenceAgeDays: 3,
    lastMaterialDeployment: materialDeployment,
    lastMaterialChange: materialChange,
    stableWindowReadyAt,
    stableWindowComplete,
    evidenceGeneratedAt: now.toISOString(),
    externalGates: gates,
    contentTemplateRisk: contentShapeReady && sourceUrls.size >= 26 ? "passed" : "pending_remediation",
    distinctEditorialSources: sourceUrls.size,
    minimumDistinctEditorialSources: 26,
    commercialIndexingPolicy: "maintained",
    operatorDisclosureMode: "brand",
    readyToSubmit,
  };
  writeFileSync(resolve(siteDir, "adsense-readiness.json"), `${JSON.stringify(readiness, null, 2)}\n`);
}

export function writeEditorialBundle(siteDir) {
  for (const locale of Object.keys(LOCALES)) {
    write(siteDir, route(locale, "/guides"), guidesHub(locale));
    for (const guide of GUIDES) {
      if (HANDWRITTEN_GUIDE_SLUGS.has(guide.slug)) {
        // Fail closed if an authored page is missing rather than generating a replacement.
        readFileSync(resolve(siteDir, `${route(locale, `/guides/${guide.slug}`).slice(1)}.html`));
        continue;
      }
      write(siteDir, route(locale, `/guides/${guide.slug}`), guidePage(locale, guide));
    }
    for (const kind of ["about", "editorial-method", "contact", "terms", "privacy", "support"]) write(siteDir, route(locale, `/${kind}`), trustPage(locale, kind));
  }
  writeCss(siteDir);
  writeFileSync(resolve(siteDir, "ads.txt"), `google.com, ${PUBLISHER_ID}, DIRECT, f08c47fec0942fa0\n`);
  writeAdsenseReadiness(siteDir);
  patchLlms(siteDir);
  patchSiteStructure(siteDir);
  patchExistingIndexable(siteDir);
}

// Thin handwritten guides remain public but stay out of the sitemap until they
// meet the review word-count and structure contract. Excluding these 9 URLs
// restores the existing 90-URL sitemap check without loosening it.
// 2026-12-20: do-you-write-tone-marks and nour-and-zayd (en/zh/ar) are indexable and now listed in the sitemap.
export const SITEMAP_PENDING_GUIDE_SLUGS = new Set([]);

export function editorialSitemapEntries(sitemapUrl) {
  const localized = (suffix) => ({ en: `${ORIGIN}${suffix}`, "zh-TW": `${ORIGIN}/zh${suffix}`, ar: `${ORIGIN}/ar${suffix}`, "x-default": `${ORIGIN}${suffix}` });
  const paths = ["/guides", ...GUIDE_SLUGS.filter((slug) => !SITEMAP_PENDING_GUIDE_SLUGS.has(slug)).map((slug) => `/guides/${slug}`), "/about", "/editorial-method", "/contact", "/terms"];
  return paths.flatMap((path) => {
    const alts = localized(path); const priority = path === "/guides" ? "0.8" : path.startsWith("/guides/") ? "0.7" : "0.4";
    return [sitemapUrl(`${ORIGIN}${path}`, alts, priority), sitemapUrl(`${ORIGIN}/zh${path}`, alts, priority), sitemapUrl(`${ORIGIN}/ar${path}`, alts, priority)];
  });
}
