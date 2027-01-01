import api from '@/lib/axios';
import {
  BlogGuide,
  findBlogGuide,
  normalizeBlogGuide,
  normalizeBlogGuideList,
  toBlogGuideWritePayload,
} from '@/lib/blog-guide';

export type { BlogGuide } from '@/lib/blog-guide';

export async function listBlogGuides(): Promise<BlogGuide[]> {
  const res = await api.get('/admin/blog/guides');
  return normalizeBlogGuideList(res.data);
}

export async function getBlogGuide(slug: string): Promise<BlogGuide> {
  return findBlogGuide(await listBlogGuides(), slug);
}

export async function upsertBlogGuide(form: BlogGuide): Promise<BlogGuide> {
  const payload = toBlogGuideWritePayload(form);
  const res = await api.put(`/admin/blog/guides/${encodeURIComponent(payload.slug)}`, payload);
  return normalizeBlogGuide(res.data);
}

export async function deleteBlogGuide(slug: string): Promise<void> {
  await api.delete(`/admin/blog/guides/${encodeURIComponent(slug)}`);
}
