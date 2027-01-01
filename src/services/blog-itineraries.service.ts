import api from '@/lib/axios';
import {
  BlogItinerary,
  BlogItineraryListQuery,
  BlogItineraryListResponse,
  BlogItineraryPayload,
  filterBlogItineraries,
  normalizeBlogItineraryList,
  normalizeBlogItineraryResponse,
  toBlogItineraryPayload,
} from '@/lib/blog-itinerary';

export type {
  BlogItinerary,
  BlogItineraryDay,
  BlogItineraryEvent,
  BlogItineraryListResponse,
  BlogItineraryPayload,
  BlogItineraryStatus,
} from '@/lib/blog-itinerary';

export {
  CORE_BLOG_ITINERARY_ROUTES,
  SITE_DESTINATION_SLUGS,
} from '@/lib/blog-itinerary';

export async function listAllBlogItineraries(): Promise<BlogItinerary[]> {
  const res = await api.get('/admin/blog/itineraries');
  return normalizeBlogItineraryList(res.data).data;
}

export async function listBlogItineraries(
  params: BlogItineraryListQuery = {},
): Promise<BlogItineraryListResponse> {
  const items = await listAllBlogItineraries();
  return filterBlogItineraries(items, params);
}

export async function getBlogItinerary(slug: string): Promise<BlogItinerary> {
  const items = await listAllBlogItineraries();
  const found = items.find((item) => item.slug === slug);
  if (!found) {
    const error = new Error('Roteiro não encontrado.') as Error & {
      response?: { status: number; data: { message: string } };
    };
    error.response = { status: 404, data: { message: 'Roteiro não encontrado.' } };
    throw error;
  }
  return found;
}

export async function upsertBlogItinerary(data: BlogItineraryPayload): Promise<BlogItinerary> {
  const payload = toBlogItineraryPayload(data);
  const slug = payload.slug || '';
  const res = await api.put(`/admin/blog/itineraries/${encodeURIComponent(slug)}`, payload);
  return normalizeBlogItineraryResponse(res.data);
}

export async function createBlogItinerary(data: BlogItineraryPayload): Promise<BlogItinerary> {
  return upsertBlogItinerary(data);
}

export async function updateBlogItinerary(
  slug: string,
  data: BlogItineraryPayload,
): Promise<BlogItinerary> {
  return upsertBlogItinerary({ ...data, slug: data.slug || slug });
}

export async function publishBlogItinerary(item: BlogItinerary): Promise<BlogItinerary> {
  return upsertBlogItinerary({
    slug: item.slug,
    destinationSlug: item.destinationSlug,
    title: item.title,
    desc: item.desc,
    duration: item.duration,
    days: item.days,
    status: 'PUBLISHED',
  });
}

export async function deleteBlogItinerary(slug: string): Promise<void> {
  await api.delete(`/admin/blog/itineraries/${encodeURIComponent(slug)}`);
}
