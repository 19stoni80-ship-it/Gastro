import 'server-only';
import type { Metadata } from 'next';
import { restaurantForRequest } from './tenant';
import { pick, type Lang } from './site';

export async function siteMetadata(lang: Lang): Promise<Metadata> {
  const r = await restaurantForRequest();
  if (!r) return {};
  const s = r.settings;
  const kind = pick(lang, s.kind, s.kind_en);
  return {
    title: [r.name, kind, s.city].filter(Boolean).join(' · '),
    description: pick(lang, s.tagline, s.tagline_en) || undefined,
    robots: { index: true, follow: true },
    alternates: s.english === false ? undefined : { languages: { de: '/', en: '/en' } },
  };
}
