# مؤسسة الروضان للأثاث — نموذج إعادة تصميم
### Al-Rawdan Furniture — redesign prototype

> **نموذج تصميم مقترح للعرض على الإدارة — ليس الموقع الرسمي.** النماذج تجريبية ولا ترسل أي بيانات.
> **Proposed design prototype for management review — not the official website.** Forms are demos and send no data.

**🔗 المعاينة المباشرة / Live preview:** https://sketo44.github.io/alrawdan-furniture-redesign/

![Home](docs/screenshots/desktop-ar-home.jpg)

موقع ثنائي اللغة (عربي RTL / English) بأسلوب Modern Luxury Editorial، مبني على المحتوى والصور الأصلية لموقع
[alrawdan-furniture.com](https://www.alrawdan-furniture.com/) دون إضافة منتجات أو مشاريع أو معلومات غير منشورة.

- 88 منتجاً و 11 تصنيفاً بصورها الأصلية، 218 صفحة ثابتة
- هيرو سينمائي: قوس الشعار ينفتح مع التمرير
- شبكة خطوط من رمز الشعار على الأقسام الكحلية، والمعيّن الأحمر يسير عليها
- استعراض المنتجات بفلاتر متحركة، Cover Flow، معرض صور بالسحب
- طلب عرض سعر تجريبي (يُحفظ في المتصفح فقط)
- تفاعلات من [UI Moments](https://github.com/guanmo-ai/ui-moments) (MIT) + GSAP
- 138 اختبار Playwright ناجح + فحص axe للوصولية

**التقرير الكامل:** [docs/REPORT.md](docs/REPORT.md) — يشمل ما تم استخراجه، المعلومات الناقصة، الاختبارات والأداء.

## Run
```bash
npm install
npm run build && npm run preview   # http://localhost:4321
npx playwright install chromium && npm test
```

| | |
|---|---|
| ![](docs/screenshots/mobile-ar-home.jpg) | ![](docs/screenshots/desktop-ar-products_51.jpg) |

## Stack
Astro (static) · GSAP (ScrollTrigger, SplitText, Flip) · UI Moments helpers (MIT, vendored with license in `src/scripts/vendor/`) · Tajawal (OFL, self-hosted) · Playwright + axe-core.

## Content
All product names, descriptions, photos, the logo and contact details belong to مؤسسة محمد عبد الله محمد الروضان للأثاث and were taken from their public website for this proposal. Raw crawl data: `data/source/`.
