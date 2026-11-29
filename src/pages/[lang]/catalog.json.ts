import type { APIRoute } from 'astro';
import { langs, type Lang } from '../../lib/i18n';
import { liteProducts } from '../../lib/lite';

export function getStaticPaths() { return langs.map(lang => ({ params: { lang } })); }

export const GET: APIRoute = async ({ params }) =>
  new Response(JSON.stringify(await liteProducts(params.lang as Lang)), { headers: { 'Content-Type': 'application/json' } });
