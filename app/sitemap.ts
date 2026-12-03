import type { MetadataRoute } from 'next';
import { getAllSlugs } from '@/lib/content';

const BASE = 'https://slovar-urala.ru';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const slugs = getAllSlugs();

  return [
    { url: `${BASE}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${BASE}/poisk/`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE}/karta/`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE}/trenazher/`, changeFrequency: 'monthly', priority: 0.6 },
    ...slugs.map((slug) => ({
      url: `${BASE}/${slug}/`,
      changeFrequency: 'yearly' as const,
      priority: 0.7,
    })),
  ];
}
