import api from '@/lib/axios';
import {
  BlogItinerary,
  BlogItineraryListResponse,
  BlogItineraryPayload,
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
  EXPECTED_CORE_BLOG_ITINERARY_ROUTES,
  SITE_DESTINATION_SLUGS,
} from '@/lib/blog-itinerary';

export async function listBlogItineraries(params: {
  page?: number;
  limit?: number;
  status?: string;
  destinationSlug?: string;
  search?: string;
} = {}): Promise<BlogItineraryListResponse> {
  const res = await api.get('/admin/blog/itineraries', { params });
  return normalizeBlogItineraryList(res.data, { page: params.page, limit: params.limit });
}

export async function getBlogItinerary(id: string): Promise<BlogItinerary> {
  const res = await api.get(`/admin/blog/itineraries/${id}`);
  return normalizeBlogItineraryResponse(res.data);
}

export async function createBlogItinerary(data: BlogItineraryPayload): Promise<BlogItinerary> {
  const res = await api.post('/admin/blog/itineraries', toBlogItineraryPayload(data));
  return normalizeBlogItineraryResponse(res.data);
}

export async function updateBlogItinerary(
  id: string,
  data: BlogItineraryPayload,
): Promise<BlogItinerary> {
  const res = await api.patch(`/admin/blog/itineraries/${id}`, toBlogItineraryPayload(data));
  return normalizeBlogItineraryResponse(res.data);
}

export async function publishBlogItinerary(id: string): Promise<BlogItinerary> {
  const res = await api.patch(`/admin/blog/itineraries/${id}/publish`);
  return normalizeBlogItineraryResponse(res.data);
}

export async function deleteBlogItinerary(id: string): Promise<void> {
  await api.delete(`/admin/blog/itineraries/${id}`);
}
