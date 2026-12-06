import { getAppUrl } from '@/lib/env';
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getAppUrl().replace(/\/$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/discover', '/jobs', '/scan', '/impact', '/safety', '/privacy', '/worker/'],
        disallow: ['/api/', '/admin', '/dashboard', '/settings', '/chat', '/notifications'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
