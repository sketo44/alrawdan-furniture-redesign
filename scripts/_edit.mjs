import fs from 'node:fs';
const F = 'src/pages/[lang]/projects.astro';
let s = fs.readFileSync(F, 'utf8');
const rep = (a, b) => { if (!s.includes(a)) throw new Error('missing ' + a.slice(0, 60)); s = s.split(a).join(b); };
rep("import { t, href, langs, type Lang } from '../../lib/i18n';", "import { t, href, langs, type Lang } from '../../lib/i18n';\nimport { catBySlug } from '../../lib/catalog';");
rep(`      <a class="btn btn--light" href={href(lang, 'products')} data-magnetic>{p.cta}<Icon name="arrow" class="arrow" /></a>`,
`      <div class="proj__btns">
        <a class="btn btn--light" href={href(lang, 'quote')} data-magnetic>{lang === 'ar' ? 'اطلب تجهيز مكتب أو مشروع' : 'Request an office or project fit-out'}<Icon name="arrow" class="arrow" /></a>
        <a class="btn btn--line-light" href={href(lang, 'products')}>{p.cta}</a>
      </div>`);
rep(`  </section>
</Base>`, `  </section>

  <section class="wrap section proj-spaces" aria-labelledby="ps">
    <p class="kicker" data-reveal>{d.spaces.kicker}</p>
    <h2 id="ps" class="display h-2" data-split>{lang === 'ar' ? 'إلى أن تُنشر المشاريع: تصفّح حسب المساحة' : 'Until projects are published: browse by space'}</h2>
    <ul class="ps__grid">
      {d.spaces.items.map((it, i) => (
        <li class="ps__item" data-reveal style={\`--d:\${(i % 3) * 0.06}s\`}>
          <span class="ps__no ltr-num">0{i + 1}</span>
          <h3>{it.t}</h3>
          <p class="muted">{it.d}</p>
          <ul class="ps__cats">{it.cats.map(sl => <li><a href={href(lang, \`categories/\${sl}\`)}>{catBySlug(sl).name[lang]} <small class="ltr-num">{catBySlug(sl).count}</small></a></li>)}</ul>
        </li>
      ))}
    </ul>
  </section>
</Base>`);
rep('<style>', `<style>
  .proj__btns { display: flex; flex-wrap: wrap; gap: .7rem; }
  .proj-spaces { display: grid; gap: 1.2rem; padding-top: 0; }
  .ps__grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; margin-top: 1.4rem; }
  .ps__item { display: grid; gap: .5rem; align-content: start; padding: 1.4rem; border-radius: 20px; border: 1px solid var(--line); background: var(--stage); }
  .ps__item h3 { font-size: var(--fs-lg); font-weight: 500; }
  .ps__no { font-size: var(--fs-xs); color: var(--ink-2); letter-spacing: .12em; }
  .ps__cats { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .3rem; }
  .ps__cats a { display: inline-flex; gap: .3rem; min-block-size: 36px; align-items: center; padding: .3rem .75rem; border-radius: 999px; border: 1px solid var(--line-strong); font-size: var(--fs-xs); transition: background .25s, color .25s; }
  .ps__cats a:hover { background: var(--navy); color: #fff; border-color: var(--navy); }
  @media (max-width: 900px) { .ps__grid { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 560px) { .ps__grid { grid-template-columns: 1fr; } }
`);
fs.writeFileSync(F, s);
console.log('ok');
