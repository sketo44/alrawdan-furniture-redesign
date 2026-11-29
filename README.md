# مؤسسة الروضان للأثاث — نموذج إعادة تصميم
### Al-Rawdan Furniture — redesign prototype

> **نموذج تصميم مقترح للعرض على الإدارة — ليس الموقع الرسمي.** النماذج تجريبية ولا ترسل أي بيانات.
> **Proposed design prototype for management review — not the official website.** Forms are demos and send no data.

**🔗 المعاينة المباشرة / Live preview:** https://sketo44.github.io/alrawdan-furniture-redesign/ar/

![Home](docs/screenshots/final/1440-ar-home.jpg)

موقع ثنائي اللغة (عربي RTL / English) بأسلوب Modern Luxury Editorial، مبني على المحتوى والصور الأصلية لموقع
[alrawdan-furniture.com](https://www.alrawdan-furniture.com/) دون إضافة منتجات أو مشاريع أو معلومات غير منشورة.

- 88 منتجاً و11 تصنيفاً بصورها الأصلية — مطابقة 100% للموقع الأصلي بعد تدقيق آلي (`docs/audit/`)
- هيرو سينمائي: قوس الشعار ينفتح مع التمرير، وشبكة خطوط من رمز الشعار يسير عليها المعيّن الأحمر
- بحث سريع بالعربية والإنجليزية يتسامح مع اختلاف الكتابة، وفلاتر متحركة، ومعاينة صور بالتكبير والسحب
- طلب عرض سعر على 3 مراحل: ملاحظة لكل منتج، فرد أو جهة، مسودة محفوظة، مراجعة وتعديل، ونسخ ملخص بصيغة واتساب (لا يُرسل شيء)
- تفاعلات من [UI Moments](https://github.com/guanmo-ai/ui-moments) (MIT) + GSAP + Lenis، مع احترام تقليل الحركة
- Lighthouse: الكمبيوتر 100، والجوال 90–99، وإمكانية الوصول 100
- اختبارات Playwright على **Firefox** (كمبيوتر + جوال) مع فحص axe

**التقرير النهائي:** [docs/FINAL-REPORT.md](docs/FINAL-REPORT.md) · الأصول والحقوق: [docs/ASSETS.md](docs/ASSETS.md) · تقرير المرحلة الأولى: [docs/REPORT.md](docs/REPORT.md)

## Run
```bash
npm install
npm run build && npm run preview          # http://localhost:4321
npx playwright install firefox && npm test   # Firefox only
# Against the deployed site:
BASE_URL=https://sketo44.github.io/alrawdan-furniture-redesign/ npx playwright test
```

| | |
|---|---|
| ![](docs/screenshots/final/390-ar-home.jpg) | ![](docs/screenshots/final/1440-ar-products_51.jpg) |

## Stack
Astro (static) · GSAP (ScrollTrigger, SplitText, Flip) · Lenis · UI Moments helpers (MIT, vendored with license in `src/scripts/vendor/`) · Tajawal (OFL, self-hosted) · Playwright (Firefox) + axe-core · Lighthouse.

## Content
All product names, descriptions, photos, the logo and contact details belong to مؤسسة محمد عبد الله محمد الروضان للأثاث and were taken from their public website for this proposal. Raw crawl data: `data/source/`. The two office interiors are illustrative images, labelled as such on the site. See `docs/ASSETS.md`.
