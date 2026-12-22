import { subscriptionNote } from "./subscription-note.mjs";
const copy = {
  en: ['Get this week’s story pack', 'One story, bilingual phrases, parent questions, and a printable activity.', 'Email address', 'Send me', 'Koko’s Forest story pack', 'Arabic Kids Chinese story pack', 'Send me the free story pack'],
  zh: ['取得本週故事包', '一個故事、雙語短句、親子問題和可列印活動。', '電子郵件', '我想收到', 'Koko 森林故事包', '努爾中文故事包', '寄給我免費故事包'],
  ar: ['احصلوا على حزمة قصة هذا الأسبوع', 'قصة وعبارات ثنائية اللغة وأسئلة للوالدين ونشاط قابل للطباعة.', 'البريد الإلكتروني', 'أرسلوا لي', 'حزمة قصص Koko', 'حزمة نور الصينية', 'أرسلوا الحزمة المجانية']
};
const guideCopy = {
  en: ['Get a free story pack', 'Choose a story pack and submit the form to request one story, bilingual phrases, parent-child questions, and a printable activity.'],
  zh: ['取得免費故事包', '選擇故事包並送出表單，即可申請取得一個故事、雙語短句、親子問題和可列印活動。'],
  ar: ['احصلوا على حزمة قصة مجانية', 'اختاروا حزمة القصة وأرسلوا النموذج لطلب قصة واحدة وعبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاط قابل للطباعة.']
};
const guideLeadBySlug = {
  'english-storytime-without-fluent-english': {
    en: 'Submit the form to request one free story pack with simple bilingual phrases, parent-child questions, and a printable activity for confident reading without fluent English.',
    ar: 'أرسل النموذج لطلب حزمة قصة مجانية واحدة تضم عبارات ثنائية اللغة وأسئلة تفاعلية بين الوالدين والطفل ونشاطاً قابلاً للطباعة لقراءة إنجليزية مريحة دون إتقان اللغة.'
  },
  'feelings-words-through-stories': {
    en: 'Complete the form to request one free story pack featuring expressive bilingual phrases, parent-child questions, and a printable activity for exploring feelings words through stories.',
    ar: 'املأ النموذج لطلب حزمة قصة مجانية واحدة تشمل عبارات ثنائية اللغة للمشاعر وأسئلة دافئة بين الوالدين والطفل ونشاطاً قابلاً للطباعة لتعليم مفردات الأحاسيس عبر القصص.'
  },
  'repetition-without-pressure': {
    en: 'Send in this form to request one free story pack with natural bilingual phrases, playful parent-child questions, and a printable activity for stress-free language repetition.',
    ar: 'قدّم النموذج لطلب حزمة قصة مجانية واحدة تحتوي على عبارات ثنائية اللغة وأسئلة لطيفة للوالدين والطفل ونشاط قابل للطباعة لدعم التكرار اللغوي الطبيعي دون ضغط.'
  },
  'from-video-to-five-minute-printable': {
    en: 'Submit this form to request one free story pack with bilingual phrases, parent-child questions, and a five-minute printable activity that extends story videos off-screen.',
    ar: 'أرسل هذا النموذج لطلب حزمة قصة مجانية واحدة تجمع عبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة في خمس دقائق بعد مشاهدة فيديو القصة.'
  },
  'chinese-storytime-for-arabic-speaking-families': {
    en: 'Use the form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity designed for Arabic-speaking families starting Chinese storytime.',
    ar: 'سجّل في النموذج لطلب حزمة قصة مجانية واحدة مصممة للعائلات الناطقة بالعربية لبدء القصص الصينية بعبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاط قابل للطباعة.'
  },
  'pinyin-and-tones-for-parents': {
    en: 'Submit the form below to request one free story pack with Pinyin-guided bilingual phrases, parent-child questions, and a printable activity for practicing Chinese tones together.',
    ar: 'املأ النموذج أدناه لطلب حزمة قصة مجانية واحدة تضم عبارات ثنائية اللغة بالبينيين وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة لممارسة النغمات الصينية بسهولة مع طفلك.'
  },
  'three-chinese-words-a-day': {
    en: 'Send the form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity focused on three Chinese words a day.',
    ar: 'أكمل النموذج لطلب حزمة قصة مجانية واحدة تشمل عبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة يركز على تعلم ثلاث كلمات صينية كل يوم.'
  },
  'three-minute-chinese-routine': {
    en: 'Complete this form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity tailored to a three-minute Chinese family routine.',
    ar: 'عبّئ هذا النموذج السريع لطلب حزمة قصة مجانية واحدة تمنحك عبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة يناسب روتيناً صينياً في ثلاث دقائق.'
  },
  'bilingual-bedtime-books-for-toddlers': {
    en: 'Fill in the form to request one free story pack offering soothing bilingual phrases, parent-child questions, and a printable activity for toddler bilingual bedtime reading.',
    ar: 'أدرج بياناتك في النموذج لطلب حزمة قصة مجانية واحدة تضم عبارات ثنائية اللغة هادئة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة لوقت نوم الأطفال الصغار.'
  },
  'picture-books-for-naming-feelings': {
    en: 'Use this form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity that turns picture books into feelings-naming conversations.',
    ar: 'استخدم هذا النموذج لطلب حزمة قصة مجانية واحدة تقدم عبارات ثنائية اللغة وأسئلة بين الوالدين والطفل ونشاطاً قابلاً للطباعة لتسمية المشاعر عبر الكتب المصورة معاً.'
  },
  'do-you-write-tone-marks': {
    en: 'Send the form below to request one free story pack with tone-marked bilingual phrases, parent-child questions, and a printable activity illustrating how tone marks work.',
    ar: 'أرسل النموذج أدناه لطلب حزمة قصة مجانية واحدة تتضمن عبارات ثنائية اللغة بعلامات النغمات وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة يوضح دور كتابة النغمات.'
  },
  'nour-name-in-chinese': {
    en: 'Fill out the form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity celebrating the name Nour in Chinese.',
    ar: 'املأ هذا النموذج لطلب حزمة قصة مجانية واحدة تحوي عبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة يحتفي باسم نور باللغة الصينية مع عائلتك.'
  },
  'nour-and-zayd': {
    en: 'Submit your details in the form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity inspired by Nour and Zayd.',
    ar: 'قدّم بياناتك في النموذج لطلب حزمة قصة مجانية واحدة تضم عبارات ثنائية اللغة وأسئلة للحوار بين الوالدين والطفل ونشاطاً قابلاً للطباعة مستوحى من قصة نور وزيد.'
  },
  'koko-brave-after-a-hard-day': {
    en: 'Send this form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity about Koko finding courage after a hard day.',
    ar: 'أرسل النموذج لطلب حزمة قصة مجانية واحدة تشمل عبارات ثنائية اللغة مشجعة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة حول شجاعة كوكو بعد يوم صعب.'
  },
  'koko-feelings-at-bedtime': {
    en: 'Use the form below to request one free story pack with gentle bilingual phrases, parent-child questions, and a printable activity exploring bedtime feelings with Koko.',
    ar: 'عبّئ النموذج أدناه لطلب حزمة قصة مجانية واحدة توفر عبارات ثنائية اللغة مريحة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة لمناقشة مشاعر وقت النوم مع كوكو.'
  },
  'nour-colors-at-the-table': {
    en: 'Send in the form to request one free story pack with bilingual phrases, parent-child questions, and a printable activity naming colors at the table with Nour.',
    ar: 'سجّل عبر هذا النموذج لطلب حزمة قصة مجانية واحدة تجمع عبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة لتعلم الألوان على المائدة مع نور.'
  },
  'nour-hello-goodbye-at-the-door': {
    en: 'Complete the form below to request one free story pack with bilingual phrases, parent-child questions, and a printable activity practicing doorway hello and goodbye with Nour.',
    ar: 'أكمل النموذج أدناه لطلب حزمة قصة مجانية واحدة تضم عبارات ثنائية اللغة وأسئلة للوالدين والطفل ونشاطاً قابلاً للطباعة لممارسة التحية والوداع عند الباب مع نور.'
  }
};
const arGuideLeadBySlug = {
  'chinese-storytime-for-arabic-speaking-families': 'عبر النموذج يمكنكم طلب حزمة قصة عربية-صينية واحدة، مع جمل قصيرة وأسئلة للحوار العائلي وورقة نشاط للطباعة.',
  'english-storytime-without-fluent-english': 'إذا رغبتم في حزمة قصة إنجليزية للوقت القصير، أرسلوا الطلب من النموذج لتحصلوا على قصة واحدة وعبارات وأسئلة وورقة نشاط.',
  'feelings-words-through-stories': 'اطلبوا من النموذج حزمة قصة تساعد الطفل على تسمية المشاعر، وتشمل قصة واحدة وعبارات ثنائية اللغة وأسئلة وورقة نشاط.',
  'from-video-to-five-minute-printable': 'بعد مشاهدة القصة، يمكنكم عبر النموذج طلب حزمة واحدة فيها القصة والعبارات والأسئلة العائلية وورقة نشاط للطباعة.',
  'three-minute-chinese-routine': 'لحقل الثلاث دقائق، أرسلوا النموذج لطلب حزمة قصة قصيرة مع عبارات ثنائية اللغة وأسئلة للوالدين وورقة نشاط.'
};
export function inlineSubscribe(locale, placement, slug = '', group = 'koko') {
  const c = placement === "guide_end" ? [...guideCopy[locale], ...copy[locale].slice(2)] : copy[locale];
  if (placement === 'guide_end' && guideLeadBySlug[slug]?.[locale]) c[1] = guideLeadBySlug[slug][locale];
  const source = slug ? `guide_end_${slug}` : placement;
  return `<section class="inline-subscribe" aria-labelledby="inline-subscribe-title"><h2 id="inline-subscribe-title">${c[0]}</h2><p>${c[1]}</p><form data-subscribe-placement="${placement}" data-signup-source="${source}"${slug ? ` data-guide-slug="${slug}"` : ''}><div class="hp-field" aria-hidden="true"><label for="inline-website">Website</label><input type="text" id="inline-website" name="website" tabindex="-1" autocomplete="off"></div><div class="modal-field"><label for="inline-email">${c[2]}</label><input type="email" id="inline-email" autocomplete="email" required></div><fieldset><legend>${c[3]}</legend><label><input type="checkbox" name="groups" value="koko"${group === 'koko' ? ' checked' : ''}> ${c[4]}</label><label><input type="checkbox" name="groups" value="noor"${group === 'noor' ? ' checked' : ''}> ${c[5]}</label></fieldset>${subscriptionNote(locale)}<button type="submit" class="modal-submit">${c[6]}</button><p class="modal-note is-hidden" role="status" aria-live="polite" aria-atomic="true"></p></form></section>`;
}
