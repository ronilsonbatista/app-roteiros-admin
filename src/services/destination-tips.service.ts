import api from '@/lib/axios';

export type DestinationTipSource = 'PLACEHOLDER' | 'ITINERARY_PIN' | 'GROK';

export const HOME_TIPS_PER_DESTINATION_MAX = 3;

export interface DestinationTip {
  id: string;
  destinationKey: string;
  destinationName: string;
  providerPlaceId?: string | null;
  title: string;
  body: string;
  sortOrder: number;
  active: boolean;
  source: DestinationTipSource;
  sourceItemId?: string | null;
  sourcePlaceId?: string | null;
  generatedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ListDestinationTipsQuery {
  destinationKey?: string;
  active?: boolean;
  source?: DestinationTipSource;
  search?: string;
}

export interface CreateDestinationTipDto {
  destinationName: string;
  destinationKey?: string;
  title: string;
  body: string;
  sortOrder?: number;
  active?: boolean;
  source?: DestinationTipSource;
  providerPlaceId?: string | null;
}

export type UpdateDestinationTipDto = Partial<CreateDestinationTipDto>;

/**
 * Mirrors Core src/home/destination-key.util.ts normalizeDestinationKey.
 */
export function normalizeDestinationKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function unwrap<T>(payload: { data?: T } | T): T {
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data !== undefined) {
    return payload.data;
  }
  return payload as T;
}

function normalizeListResponse(raw: unknown): DestinationTip[] {
  const unwrapped = unwrap<unknown>(raw as { data?: unknown });
  if (Array.isArray(unwrapped)) return unwrapped as DestinationTip[];
  if (unwrapped && typeof unwrapped === 'object') {
    const obj = unwrapped as { items?: unknown; data?: unknown };
    if (Array.isArray(obj.items)) return obj.items as DestinationTip[];
    if (Array.isArray(obj.data)) return obj.data as DestinationTip[];
  }
  return [];
}

/**
 * GET /admin/destination-tips
 */
export async function listDestinationTips(
  query: ListDestinationTipsQuery = {}
): Promise<DestinationTip[]> {
  const params: Record<string, string | boolean> = {};
  if (query.destinationKey) params.destinationKey = query.destinationKey;
  if (query.active !== undefined) params.active = query.active;
  if (query.source) params.source = query.source;
  if (query.search) params.search = query.search;

  const response = await api.get('/admin/destination-tips', { params });
  return normalizeListResponse(response.data);
}

/**
 * GET /admin/destination-tips/:id
 */
export async function getDestinationTip(id: string): Promise<DestinationTip> {
  const response = await api.get(`/admin/destination-tips/${id}`);
  return unwrap<DestinationTip>(response.data);
}

/**
 * POST /admin/destination-tips
 */
export async function createDestinationTip(
  dto: CreateDestinationTipDto
): Promise<DestinationTip> {
  const response = await api.post('/admin/destination-tips', dto);
  return unwrap<DestinationTip>(response.data);
}

/**
 * PATCH /admin/destination-tips/:id
 */
export async function updateDestinationTip(
  id: string,
  dto: UpdateDestinationTipDto
): Promise<DestinationTip> {
  const response = await api.patch(`/admin/destination-tips/${id}`, dto);
  return unwrap<DestinationTip>(response.data);
}

/**
 * DELETE /admin/destination-tips/:id
 */
export async function deleteDestinationTip(id: string): Promise<void> {
  await api.delete(`/admin/destination-tips/${id}`);
}
