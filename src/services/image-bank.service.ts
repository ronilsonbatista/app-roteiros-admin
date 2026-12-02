import api from '@/lib/axios';

export type ImageBankStatus = 'DRAFT' | 'PUBLISHED';
export type ImageBankImageVariant = 'ORIGINAL' | 'THUMB' | 'CARD';

export const PUBLISHED_CITY_IMAGE_COUNT = 5;

export interface AdminSpotImage {
  id: string;
  spotName: string;
  altText: string;
  sortOrder: number;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  url: string;
  urlExpiresAt: string | null;
  variant: ImageBankImageVariant;
  storageKey: string;
}

export interface CitySummary {
  id: string;
  destinationId: string;
  slug: string;
  name: string;
  summary: string | null;
  sortOrder: number;
  status: ImageBankStatus;
  originalImageCount: number;
}

export interface AdminCityDetail extends CitySummary {
  images: AdminSpotImage[];
}

export interface AdminDestinationListItem {
  id: string;
  slug: string;
  name: string;
  country: string;
  region: string | null;
  summary: string | null;
  status: ImageBankStatus;
  publishedCityCount: number;
  draftCityCount: number;
  originalImageCount: number;
}

export interface AdminDestinationDetail {
  id: string;
  slug: string;
  name: string;
  country: string;
  region: string | null;
  summary: string | null;
  status: ImageBankStatus;
  cities: AdminCityDetail[];
}

export interface ImageBankPage<T> {
  items: T[];
  limit: number;
  offset: number;
  total: number;
}

export interface DeletedImageBankRecord {
  id: string;
  deletedImageRows: number;
}

export interface AdminListImageBankQuery {
  limit?: number;
  offset?: number;
  status?: ImageBankStatus;
}

export interface CreateImageBankDestinationDto {
  name: string;
  country: string;
  slug?: string;
  region?: string | null;
  summary?: string | null;
}

export interface UpdateImageBankDestinationDto {
  name?: string;
  country?: string;
  slug?: string;
  region?: string | null;
  summary?: string | null;
  status?: ImageBankStatus;
}

export interface CreateImageBankCityDto {
  name: string;
  slug?: string;
  summary?: string | null;
  sortOrder?: number;
}

export interface UpdateImageBankCityDto {
  name?: string;
  slug?: string;
  summary?: string | null;
  sortOrder?: number;
  status?: ImageBankStatus;
}

export interface UploadImageBankSpotImageDto {
  file: File;
  spotName: string;
  altText: string;
  sortOrder: number;
}

export interface UpdateImageBankSpotImageDto {
  spotName?: string;
  altText?: string;
  sortOrder?: number;
}

function unwrap<T>(payload: { data?: T } | T): T {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data !== undefined) {
    return payload.data;
  }
  return payload as T;
}

// 1. GET /admin/image-bank/destinations
export async function listImageBankDestinations(
  query: AdminListImageBankQuery = {}
): Promise<ImageBankPage<AdminDestinationListItem>> {
  const response = await api.get('/admin/image-bank/destinations', { params: query });
  const data = unwrap<ImageBankPage<AdminDestinationListItem>>(response.data);
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    limit: data?.limit ?? query.limit ?? 200,
    offset: data?.offset ?? query.offset ?? 0,
    total: data?.total ?? 0,
  };
}

// 2. POST /admin/image-bank/destinations
export async function createImageBankDestination(
  dto: CreateImageBankDestinationDto
): Promise<AdminDestinationDetail> {
  const response = await api.post('/admin/image-bank/destinations', dto);
  return unwrap<AdminDestinationDetail>(response.data);
}

// 3. GET /admin/image-bank/destinations/:id
export async function getImageBankDestination(id: string): Promise<AdminDestinationDetail> {
  const response = await api.get(`/admin/image-bank/destinations/${id}`);
  return unwrap<AdminDestinationDetail>(response.data);
}

// 4. PATCH /admin/image-bank/destinations/:id
export async function updateImageBankDestination(
  id: string,
  dto: UpdateImageBankDestinationDto
): Promise<AdminDestinationDetail> {
  const response = await api.patch(`/admin/image-bank/destinations/${id}`, dto);
  return unwrap<AdminDestinationDetail>(response.data);
}

// 5. DELETE /admin/image-bank/destinations/:id
export async function deleteImageBankDestination(id: string): Promise<DeletedImageBankRecord> {
  const response = await api.delete(`/admin/image-bank/destinations/${id}`);
  return unwrap<DeletedImageBankRecord>(response.data);
}

// 6. POST /admin/image-bank/destinations/:destinationId/cities
export async function createImageBankCity(
  destinationId: string,
  dto: CreateImageBankCityDto
): Promise<CitySummary> {
  const response = await api.post(`/admin/image-bank/destinations/${destinationId}/cities`, dto);
  return unwrap<CitySummary>(response.data);
}

// 7. PATCH /admin/image-bank/cities/:id
export async function updateImageBankCity(
  id: string,
  dto: UpdateImageBankCityDto
): Promise<CitySummary> {
  const response = await api.patch(`/admin/image-bank/cities/${id}`, dto);
  return unwrap<CitySummary>(response.data);
}

// 8. DELETE /admin/image-bank/cities/:id
export async function deleteImageBankCity(id: string): Promise<DeletedImageBankRecord> {
  const response = await api.delete(`/admin/image-bank/cities/${id}`);
  return unwrap<DeletedImageBankRecord>(response.data);
}

// 9. POST /admin/image-bank/cities/:cityId/images
export async function uploadImageBankSpotImage(
  cityId: string,
  dto: UploadImageBankSpotImageDto
): Promise<AdminSpotImage> {
  const formData = new FormData();
  formData.append('file', dto.file);
  formData.append('spotName', dto.spotName);
  formData.append('altText', dto.altText);
  formData.append('sortOrder', String(dto.sortOrder));

  const response = await api.post(`/admin/image-bank/cities/${cityId}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return unwrap<AdminSpotImage>(response.data);
}

// 10. PATCH /admin/image-bank/images/:id
export async function updateImageBankSpotImage(
  id: string,
  dto: UpdateImageBankSpotImageDto
): Promise<AdminSpotImage> {
  const response = await api.patch(`/admin/image-bank/images/${id}`, dto);
  return unwrap<AdminSpotImage>(response.data);
}

// 11. DELETE /admin/image-bank/images/:id
export async function deleteImageBankSpotImage(id: string): Promise<DeletedImageBankRecord> {
  const response = await api.delete(`/admin/image-bank/images/${id}`);
  return unwrap<DeletedImageBankRecord>(response.data);
}
