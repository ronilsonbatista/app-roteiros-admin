import api from '@/lib/axios';
import {
  CmsDestination,
  findCmsDestination,
  normalizeCmsDestination,
  normalizeCmsDestinationList,
  toCmsDestinationWritePayload,
} from '@/lib/blog-cms-destination';

export type { CmsDestination } from '@/lib/blog-cms-destination';

export async function listCmsDestinations(): Promise<CmsDestination[]> {
  const res = await api.get('/admin/blog/cms-destinations');
  return normalizeCmsDestinationList(res.data);
}

export async function getCmsDestination(slug: string): Promise<CmsDestination> {
  return findCmsDestination(await listCmsDestinations(), slug);
}

export async function upsertCmsDestination(form: CmsDestination): Promise<CmsDestination> {
  const payload = toCmsDestinationWritePayload(form);
  const res = await api.put(`/admin/blog/cms-destinations/${encodeURIComponent(payload.slug)}`, payload);
  return normalizeCmsDestination(res.data);
}
