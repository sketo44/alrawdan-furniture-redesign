export const langs = ['ar', 'en'] as const;
export type Lang = (typeof langs)[number];

export const dir = (l: Lang) => (l === 'ar' ? 'rtl' : 'ltr');
export const other = (l: Lang): Lang => (l === 'ar' ? 'en' : 'ar');

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Build an internal URL: href('ar', 'products/51') -> /base/ar/products/51/ */
export function href(l: Lang, path = '') {
  const clean = path.replace(/^\/|\/$/g, '');
  return `${BASE}/${l}/${clean ? clean + '/' : ''}`;
}
export const asset = (p: string) => `${BASE}/${p.replace(/^\//, '')}`;

export const t = {
  ar: {
    skip: 'تخطَّ إلى المحتوى',
    nav: { home: 'الرئيسية', products: 'المنتجات', categories: 'التصنيفات', projects: 'المشاريع', about: 'من نحن', contact: 'تواصل معنا', quote: 'طلب عرض سعر' },
    menu: 'القائمة', close: 'إغلاق', langSwitch: 'English', langLabel: 'Switch to English',
    proto: 'نموذج تصميم مقترح للعرض على الإدارة — النماذج تجريبية ولا ترسل أي بيانات.',
    protoClose: 'إخفاء التنبيه',
    hero: {
      eyebrow: 'بريدة · القصيم · المملكة العربية السعودية',
      title: 'التميز شعارنا',
      lead: 'مكاتب، كراسي، طاولات اجتماعات، أطقم كنب، وحدات عمل وكراسي مسارح — تجهيز بيئة العمل من مصدر واحد.',
      ctaPrimary: 'تصفّح المنتجات', ctaSecondary: 'اطلب عرض سعر', scroll: 'مرّر للاستكشاف',
    },
    stats: { products: 'منتجاً في الكتالوج', categories: 'تصنيفاً', chairs: 'فئات للكراسي' },
    manifesto: {
      kicker: 'المؤسسة',
      title: 'أثاث مكتبي يُختار بعناية، ويُقدَّم بوضوح.',
      body: 'من مكتب المدير إلى قاعة الانتظار وقاعة المسرح، تجمع مؤسسة محمد عبد الله محمد الروضان للأثاث تشكيلة متكاملة لتأثيث المكاتب والمنشآت في بريدة ومنطقة القصيم.',
      more: 'تعرّف على المؤسسة',
    },
    collections: { kicker: 'التصنيفات', title: 'كل مساحة لها قطعتها.', all: 'كل التصنيفات', items: 'منتج', explore: 'استكشف' },
    featured: { kicker: 'منتجات مميزة', title: 'مختارات من الكتالوج', hint: 'اسحب أو استخدم الأسهم', prev: 'السابق', next: 'التالي', open: 'عرض المنتج' },
    chairs: { kicker: 'الكراسي', title: 'ست فئات للجلوس، لكل استخدام.', body: 'كراسي المديرين والموظفين والزوار، وكراسي المحاضرات والمعامل والانتظار.' },
    service: {
      kicker: 'كيف نعمل', title: 'من الاختيار إلى الاستلام.',
      steps: [
        { t: 'اختر منتجاتك', d: 'تصفّح التصنيفات وأضف ما يناسبك إلى قائمة طلب عرض السعر مع الكمية.' },
        { t: 'أرسل طلبك', d: 'أرسل القائمة مع بيانات التواصل ليُعدّ لك عرض السعر.' },
        { t: 'الشحن أو الاستلام', d: 'عند إكمال طلبك يتواصل معك مندوبنا لترتيب شحن البضاعة إليك أو حجزها لاستلامها من أحد فروعنا.' },
      ],
      guarantee: 'جميع المنتجات مضمونة ضد عيوب الصناعة.',
      source: 'من شروط الاستخدام ومعلومات الشحن في الموقع الحالي',
    },
    catalog: { kicker: 'الكتالوج', title: 'الكتالوج الكامل بصيغة PDF', body: 'نسخة الكتالوج المنشورة على موقع المؤسسة الحالي.', cta: 'تحميل الكتالوج', size: 'حوالي 40 ميغابايت' },
    contactBand: { title: 'زورونا أو تواصلوا معنا', cta: 'صفحة التواصل' },
    products: {
      title: 'المنتجات', lead: 'الكتالوج الكامل كما هو منشور في موقع المؤسسة، مصنّفاً لتصفّح أسرع.',
      all: 'الكل', search: 'ابحث في المنتجات', results: 'منتج', none: 'لا توجد منتجات مطابقة.', reset: 'إعادة الضبط',
      filterLabel: 'تصفية حسب التصنيف', subLabel: 'فئات الكراسي',
    },
    groups: { desks: 'المكاتب', chairs: 'الكراسي', tables: 'طاولات الاجتماعات', sofas: 'أطقم الكنب', workstations: 'وحدات العمل', theater: 'كراسي المسرح' },
    product: {
      ref: 'مرجع', category: 'التصنيف', availability: 'حالة التوفر', stock: 'متوفر', days: '٢ - ٣ أيام',
      details: 'التفاصيل', noDetails: 'لا توجد تفاصيل إضافية منشورة لهذا المنتج في الموقع الحالي.',
      qty: 'الكمية', add: 'أضف إلى طلب عرض السعر', added: 'تمت الإضافة إلى طلب عرض السعر', viewQuote: 'عرض الطلب',
      related: 'من نفس التصنيف', gallery: 'صور المنتج', photo: 'صورة', of: 'من', priceNote: 'الأسعار تُقدَّم عبر عرض السعر.',
      decrease: 'إنقاص الكمية', increase: 'زيادة الكمية',
    },
    quote: {
      title: 'طلب عرض سعر', lead: 'راجع المنتجات والكميات، ثم أرسل بياناتك.',
      empty: 'قائمتك فارغة حالياً.', browse: 'تصفّح المنتجات', remove: 'إزالة', items: 'منتجات في القائمة',
      form: 'بيانات التواصل', name: 'الاسم الكامل', company: 'الجهة / الشركة (اختياري)', phone: 'رقم الجوال', email: 'البريد الإلكتروني (اختياري)',
      city: 'المدينة', notes: 'ملاحظات (اختياري)', send: 'إرسال الطلب', sent: 'تم تجهيز الطلب',
      demo: 'هذه نسخة تجريبية: لم يُرسل أي شيء إلى المؤسسة، ولم تُحفظ بياناتك خارج هذا المتصفح.',
      again: 'طلب جديد', required: 'هذا الحقل مطلوب', phoneInvalid: 'أدخل رقم جوال سعودياً صحيحاً (مثل 05XXXXXXXX)', emailInvalid: 'صيغة البريد غير صحيحة',
      fix: 'يرجى تصحيح الحقول المحددة', listEmpty: 'أضف منتجاً واحداً على الأقل قبل الإرسال',
      summary: 'ملخص الطلب', removed: 'أُزيل المنتج من القائمة', undo: 'تراجع',
    },
    contact: {
      title: 'تواصل معنا', lead: 'يسعدنا استقبال استفساراتكم وطلباتكم.',
      address: 'العنوان', phones: 'الهواتف', sales: 'جوال المبيعات', gm: 'المدير العام', mobile: 'جوال', fax: 'فاكس', email: 'البريد الإلكتروني', hours: 'أوقات العمل',
      formTitle: 'أرسل رسالة', message: 'الرسالة', send: 'إرسال الرسالة', sent: 'تم تجهيز الرسالة',
      demo: 'نموذج تجريبي: لم تُرسل الرسالة. للتواصل الفعلي استخدم الهاتف أو البريد أعلاه.',
      hoursNote: 'أيام العمل غير مذكورة في الموقع الحالي.',
    },
    about: {
      title: 'من نحن', lead: 'مؤسسة محمد عبد الله محمد الروضان للأثاث — بريدة، القصيم.',
      p1: 'تقدّم المؤسسة تشكيلة من الأثاث المكتبي تشمل المكاتب، وكراسي المديرين والموظفين والزوار، وكراسي المحاضرات والمعامل والانتظار، وطاولات الاجتماعات، وأطقم الكنب، ووحدات العمل، وكراسي المسارح.',
      p2: 'من بين المنتجات المنشورة منتجات بصناعة وطنية وأخرى كورية الصنع، وجميع المنتجات مضمونة ضد عيوب الصناعة وفق شروط الاستخدام المنشورة.',
      facts: 'حقائق من الموقع الحالي', missingTitle: 'محتوى يُستكمل من الإدارة',
      missing: ['نبذة تاريخية وسنة التأسيس', 'صور المعرض والفريق', 'قائمة العملاء والمشاريع المنفذة', 'الشهادات والاعتمادات إن وُجدت', 'أيام العمل الرسمية', 'رابط الموقع على الخريطة', 'نسخة متجهة (SVG) من الشعار'],
      missingNote: 'لم نُضِف أي معلومة غير منشورة في الموقع الحالي. هذه العناصر تحتاج إلى تزويدنا بها قبل الإطلاق.',
    },
    projects: {
      title: 'المشاريع', lead: 'قسم مخصص لعرض المشاريع المنفذة.',
      emptyTitle: 'لا توجد مشاريع منشورة بعد',
      empty: 'قسم «المشاريع» في الموقع الحالي لا يحتوي على أي مشروع منشور. لم نضع مشاريع افتراضية؛ سيُعرض هنا كل مشروع تزودنا به الإدارة.',
      willShow: 'ما سيعرضه كل مشروع', fields: ['اسم الجهة والمدينة', 'نوع المساحة (مكاتب، قاعة، مدرسة...)', 'المنتجات المستخدمة مع روابط مباشرة', 'معرض صور قبل وبعد'],
      cta: 'تصفّح المنتجات',
    },
    footer: { rights: 'جميع الحقوق محفوظة', proto: 'نموذج تصميم مقترح — ليس الموقع الرسمي.', terms: 'شروط الاستخدام', privacy: 'الخصوصية', explore: 'استكشف', reach: 'تواصل', credits: 'الاعتمادات' },
    notFound: { title: 'الصفحة غير موجودة', body: 'ربما نُقلت الصفحة أو أن الرابط غير صحيح.', home: 'العودة للرئيسية' },
    toast: { close: 'إغلاق الإشعار' },
  },
  en: {
    skip: 'Skip to content',
    nav: { home: 'Home', products: 'Products', categories: 'Categories', projects: 'Projects', about: 'About', contact: 'Contact', quote: 'Request a quote' },
    menu: 'Menu', close: 'Close', langSwitch: 'العربية', langLabel: 'التبديل إلى العربية',
    proto: 'Proposed design prototype for management review — forms are demos and send no data.',
    protoClose: 'Hide notice',
    hero: {
      eyebrow: 'Buraidah · Qassim · Saudi Arabia',
      title: 'Excellence is our motto',
      lead: 'Desks, chairs, meeting tables, sofa sets, workstations and theater seating — a complete workplace, from one source.',
      ctaPrimary: 'Browse products', ctaSecondary: 'Request a quote', scroll: 'Scroll to explore',
    },
    stats: { products: 'products in the catalog', categories: 'categories', chairs: 'chair families' },
    manifesto: {
      kicker: 'The company',
      title: 'Office furniture, carefully chosen and clearly presented.',
      body: 'From the manager’s desk to the waiting area and the auditorium, Mohammed Abdullah Al-Rawdan Furniture Est. brings together a complete range for furnishing offices and institutions in Buraidah and the Qassim region.',
      more: 'About the company',
    },
    collections: { kicker: 'Categories', title: 'Every space has its piece.', all: 'All categories', items: 'items', explore: 'Explore' },
    featured: { kicker: 'Featured', title: 'Selected from the catalog', hint: 'Drag or use the arrows', prev: 'Previous', next: 'Next', open: 'View product' },
    chairs: { kicker: 'Seating', title: 'Six chair families, one for every use.', body: 'Manager, staff and visitor chairs, plus student, laboratory and waiting chairs.' },
    service: {
      kicker: 'How it works', title: 'From selection to delivery.',
      steps: [
        { t: 'Choose your pieces', d: 'Browse the categories and add what you need to your quote list, with quantities.' },
        { t: 'Send your request', d: 'Send the list with your contact details so a quotation can be prepared.' },
        { t: 'Delivery or pick-up', d: 'Once your order is complete, our representative contacts you to arrange shipping or to reserve it for pick-up from one of our branches.' },
      ],
      guarantee: 'All products are guaranteed against manufacturing defects.',
      source: 'From the current site’s terms and delivery information',
    },
    catalog: { kicker: 'Catalog', title: 'The full catalog as a PDF', body: 'The catalog file published on the company’s current website.', cta: 'Download catalog', size: 'about 40 MB' },
    contactBand: { title: 'Visit us or get in touch', cta: 'Contact page' },
    products: {
      title: 'Products', lead: 'The full catalog as published on the company website, organised for faster browsing.',
      all: 'All', search: 'Search products', results: 'products', none: 'No matching products.', reset: 'Reset',
      filterLabel: 'Filter by category', subLabel: 'Chair families',
    },
    groups: { desks: 'Desks', chairs: 'Chairs', tables: 'Meeting tables', sofas: 'Sofa sets', workstations: 'Workstations', theater: 'Theater chairs' },
    product: {
      ref: 'Ref.', category: 'Category', availability: 'Availability', stock: 'In stock', days: '2–3 days',
      details: 'Details', noDetails: 'No further details are published for this product on the current site.',
      qty: 'Quantity', add: 'Add to quote request', added: 'Added to your quote request', viewQuote: 'View request',
      related: 'From the same category', gallery: 'Product photos', photo: 'Photo', of: 'of', priceNote: 'Prices are provided by quotation.',
      decrease: 'Decrease quantity', increase: 'Increase quantity',
    },
    quote: {
      title: 'Request a quote', lead: 'Review your products and quantities, then send your details.',
      empty: 'Your list is empty.', browse: 'Browse products', remove: 'Remove', items: 'products in your list',
      form: 'Contact details', name: 'Full name', company: 'Organisation (optional)', phone: 'Mobile number', email: 'Email (optional)',
      city: 'City', notes: 'Notes (optional)', send: 'Send request', sent: 'Request prepared',
      demo: 'This is a demo: nothing was sent to the company and your details never left this browser.',
      again: 'New request', required: 'This field is required', phoneInvalid: 'Enter a valid Saudi mobile number (e.g. 05XXXXXXXX)', emailInvalid: 'Invalid email address',
      fix: 'Please correct the highlighted fields', listEmpty: 'Add at least one product before sending',
      summary: 'Request summary', removed: 'Product removed from your list', undo: 'Undo',
    },
    contact: {
      title: 'Contact us', lead: 'We are glad to receive your enquiries and orders.',
      address: 'Address', phones: 'Phones', sales: 'Sales mobile', gm: 'General manager', mobile: 'Mobile', fax: 'Fax', email: 'Email', hours: 'Opening times',
      formTitle: 'Send a message', message: 'Message', send: 'Send message', sent: 'Message prepared',
      demo: 'Demo form: the message was not sent. To reach the company, use the phone numbers or email above.',
      hoursNote: 'Working days are not listed on the current site.',
    },
    about: {
      title: 'About us', lead: 'Mohammed Abdullah Al-Rawdan Furniture Est. — Buraidah, Qassim.',
      p1: 'The company offers a range of office furniture: desks; manager, staff and visitor chairs; student, laboratory and waiting chairs; meeting tables; sofa sets; workstations; and theater seating.',
      p2: 'The published range includes nationally made and Korean-made products, and all products are guaranteed against manufacturing defects under the published terms.',
      facts: 'Facts from the current site', missingTitle: 'Content to be supplied by management',
      missing: ['Company history and founding year', 'Showroom and team photography', 'Clients and completed projects', 'Certifications, if any', 'Official working days', 'Map location link', 'Vector (SVG) version of the logo'],
      missingNote: 'Nothing here goes beyond what the current site publishes. These items are needed before launch.',
    },
    projects: {
      title: 'Projects', lead: 'A section dedicated to completed projects.',
      emptyTitle: 'No projects published yet',
      empty: 'The “Projects” section of the current site has no published projects. We have not added placeholder projects; every project management supplies will appear here.',
      willShow: 'What each project will show', fields: ['Client name and city', 'Type of space (offices, hall, school…)', 'Products used, with direct links', 'Before-and-after gallery'],
      cta: 'Browse products',
    },
    footer: { rights: 'All rights reserved', proto: 'Proposed design prototype — not the official website.', terms: 'Terms of use', privacy: 'Privacy', explore: 'Explore', reach: 'Reach us', credits: 'Credits' },
    notFound: { title: 'Page not found', body: 'The page may have moved, or the link is incorrect.', home: 'Back to home' },
    toast: { close: 'Dismiss notification' },
  },
} as const;

export type Dict = (typeof t)['ar'];
