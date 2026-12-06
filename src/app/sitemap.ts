import { WORKERS_SEED } from '@/data/seed';
import { getAppUrl } from '@/lib/env';
import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getAppUrl().replace(/\/$/, '');
  const now = new Date();

  const staticRoutes = [
    '/',
    '/discover',
    '/jobs',
    '/scan',
    '/impact',
    '/safety',
    '/team-builder',
    '/privacy',
    '/auth',
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: path === '/' ? 1 : 0.8,
  }));

  const workerRoutes = WORKERS_SEED.map((w) => ({
    url: `${baseUrl}/worker/${w.worker_id}`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...workerRoutes];
}
