/**
 * Blog itinerary fields currently displayed by the public site
 * (cms.js, ItineraryClient, shared itinerary pages).
 *
 * Site itinerary:
 * - slug, destinationSlug, title, desc, duration
 * - days[].day, days[].title
 * - days[].events[].time, days[].events[].title, days[].events[].desc
 *
 * Core write contract (merged):
 * - PUT /admin/blog/itineraries/:slug
 * - required: slug, destinationSlug, title
 * - remaining site fields travel in the same body / payload
 */

export const BLOG_ITINERARY_STATUSES = [
  'DRAFT',
  'REVIEW',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
] as const;

export type BlogItineraryStatus = (typeof BLOG_ITINERARY_STATUSES)[number];

export interface BlogItineraryEvent {
  time: string;
  title: string;
  desc: string;
}

export interface BlogItineraryDay {
  day: string;
  title: string;
  events: BlogItineraryEvent[];
}

export interface BlogItinerary {
  id: string;
  slug: string;
  destinationSlug: string;
  title: string;
  desc: string;
  duration: number;
  days: BlogItineraryDay[];
  status: BlogItineraryStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BlogItineraryPayload {
  slug?: string;
  destinationSlug: string;
  title: string;
  desc: string;
  duration: number;
  days: BlogItineraryDay[];
  status?: BlogItineraryStatus;
}

export interface BlogItineraryListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BlogItineraryListResponse {
  data: BlogItinerary[];
  meta: BlogItineraryListMeta;
}

export interface BlogItineraryListQuery {
  page?: number;
  limit?: number;
  status?: string;
  destinationSlug?: string;
  search?: string;
}

export const SITE_DESTINATION_SLUGS = [
  'paris',
  'roma',
  'lisboa',
  'londres',
  'toquio',
  'santorini',
  'noruega',
  'capadocia',
  'gramado',
  'italia',
  'japao',
] as const;

export const CORE_BLOG_ITINERARY_ROUTES = [
  'GET /admin/blog/itineraries',
  'PUT /admin/blog/itineraries/:slug',
  'DELETE /admin/blog/itineraries/:slug',
  'GET /blog/itineraries',
  'GET /blog/itineraries/:slug',
] as const;

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function slugifyBlogItinerary(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function emptyBlogItineraryEvent(time = '09:00'): BlogItineraryEvent {
  return { time, title: '', desc: '' };
}

export function emptyBlogItineraryDay(index: number): BlogItineraryDay {
  return {
    day: `Dia ${index + 1}`,
    title: '',
    events: [emptyBlogItineraryEvent('09:00')],
  };
}

export function createEmptyBlogItineraryForm(dayCount = 3): BlogItineraryPayload {
  const days = Array.from({ length: dayCount }, (_, index) => emptyBlogItineraryDay(index));
  return {
    slug: '',
    destinationSlug: 'paris',
    title: '',
    desc: '',
    duration: days.length,
    days,
    status: 'PUBLISHED',
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return fallback;
}

function asStatus(value: unknown, fallback: BlogItineraryStatus = 'DRAFT'): BlogItineraryStatus {
  const raw = asString(value).toUpperCase();
  return (BLOG_ITINERARY_STATUSES as readonly string[]).includes(raw)
    ? (raw as BlogItineraryStatus)
    : fallback;
}

export function unwrapCorePayload(payload: unknown): unknown {
  const root = asRecord(payload);
  if (!root) return payload;
  if ('data' in root && root.data !== undefined) return root.data;
  return payload;
}

export function unwrapCoreListPayload(payload: unknown): unknown {
  const root = asRecord(payload);
  if (!root) return payload;
  if (Array.isArray(root.data) || root.meta || Array.isArray(root.items)) {
    return root;
  }
  if ('data' in root && root.data !== undefined) return root.data;
  return payload;
}

function flattenItinerarySource(raw: unknown): Record<string, unknown> {
  const item = asRecord(raw) || {};
  const payload = asRecord(item.payload);
  if (!payload) return item;
  return {
    ...payload,
    id: item.id ?? payload.id,
    slug: item.slug || payload.slug,
    destinationSlug: item.destinationSlug || payload.destinationSlug,
    title: item.title || payload.title,
    status: item.status || payload.status,
    createdAt: item.createdAt || payload.createdAt,
    updatedAt: item.updatedAt || payload.updatedAt,
  };
}

function normalizeEvent(raw: unknown): BlogItineraryEvent {
  const event = asRecord(raw) || {};
  return {
    time: asString(event.time),
    title: asString(event.title),
    desc: asString(event.desc || event.description),
  };
}

function normalizeDay(raw: unknown, index: number): BlogItineraryDay {
  const day = asRecord(raw) || {};
  const events = Array.isArray(day.events) ? day.events.map(normalizeEvent) : [];
  return {
    day: asString(day.day, `Dia ${index + 1}`),
    title: asString(day.title),
    events,
  };
}

export function normalizeBlogItineraryResponse(raw: unknown): BlogItinerary {
  const unwrapped = unwrapCorePayload(raw);
  const record = asRecord(unwrapped);
  if (record && record.data && asRecord(record.data)?.slug) {
    return normalizeBlogItinerary(record.data);
  }
  return normalizeBlogItinerary(unwrapped);
}

export function normalizeBlogItinerary(raw: unknown): BlogItinerary {
  const item = flattenItinerarySource(raw);
  const days = Array.isArray(item.days) ? item.days.map(normalizeDay) : [];
  const duration = asNumber(item.duration, days.length);
  return {
    id: asString(item.id),
    slug: asString(item.slug),
    destinationSlug: asString(item.destinationSlug || item.destination_slug),
    title: asString(item.title),
    desc: asString(item.desc || item.description),
    duration: duration || days.length,
    days,
    status: asStatus(item.status, item.status ? 'DRAFT' : 'PUBLISHED'),
    publishedAt: item.publishedAt ? asString(item.publishedAt) : null,
    createdAt: asString(item.createdAt),
    updatedAt: asString(item.updatedAt),
  };
}

export function normalizeBlogItineraryList(
  raw: unknown,
  fallback: { page?: number; limit?: number } = {},
): BlogItineraryListResponse {
  const unwrapped = unwrapCoreListPayload(raw);
  const page = fallback.page || 1;
  const limit = fallback.limit || 10;

  if (Array.isArray(unwrapped)) {
    const data = unwrapped.map(normalizeBlogItinerary);
    return {
      data,
      meta: {
        total: data.length,
        page: 1,
        limit: data.length || limit,
        totalPages: 1,
      },
    };
  }

  const obj = asRecord(unwrapped) || {};
  const nested = unwrapCoreListPayload(obj);
  const nestedRecord = asRecord(nested);
  const listSource = Array.isArray(obj.data)
    ? obj.data
    : Array.isArray(obj.items)
      ? obj.items
      : Array.isArray(nested)
        ? nested
        : Array.isArray(nestedRecord?.data)
          ? nestedRecord.data
          : [];
  const data = listSource.map(normalizeBlogItinerary);
  const metaSource = asRecord(obj.meta) || {};
  const total = asNumber(metaSource.total ?? obj.total, data.length);
  const resolvedLimit = asNumber(metaSource.limit, limit) || limit;
  const resolvedPage = asNumber(metaSource.page, page) || page;
  const totalPages =
    asNumber(metaSource.totalPages, Math.max(1, Math.ceil(total / resolvedLimit))) || 1;

  return {
    data,
    meta: {
      total,
      page: resolvedPage,
      limit: resolvedLimit,
      totalPages,
    },
  };
}

export function filterBlogItineraries(
  items: BlogItinerary[],
  query: BlogItineraryListQuery = {},
): BlogItineraryListResponse {
  const page = query.page && query.page > 0 ? query.page : 1;
  const limit = query.limit && query.limit > 0 ? query.limit : 10;
  const search = query.search?.trim().toLowerCase() || '';
  const status = query.status?.trim().toUpperCase() || '';
  const destinationSlug = query.destinationSlug?.trim() || '';

  const filtered = items.filter((item) => {
    if (status && item.status !== status) return false;
    if (destinationSlug && item.destinationSlug !== destinationSlug) return false;
    if (!search) return true;
    return [item.title, item.slug, item.desc, item.destinationSlug]
      .join(' ')
      .toLowerCase()
      .includes(search);
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const resolvedPage = Math.min(page, totalPages);
  const start = (resolvedPage - 1) * limit;

  return {
    data: filtered.slice(start, start + limit),
    meta: {
      total,
      page: resolvedPage,
      limit,
      totalPages,
    },
  };
}

export function toBlogItineraryPayload(form: BlogItineraryPayload): BlogItineraryPayload {
  const days = form.days.map((day, index) => ({
    day: day.day.trim() || `Dia ${index + 1}`,
    title: day.title.trim(),
    events: day.events.map((event) => ({
      time: event.time.trim(),
      title: event.title.trim(),
      desc: event.desc.trim(),
    })),
  }));

  return {
    slug: form.slug?.trim() || slugifyBlogItinerary(form.title),
    destinationSlug: form.destinationSlug.trim(),
    title: form.title.trim(),
    desc: form.desc.trim(),
    duration: form.duration || days.length,
    days,
    status: form.status || 'DRAFT',
  };
}

export function validateBlogItinerary(form: BlogItineraryPayload): string[] {
  const errors: string[] = [];
  const slug = form.slug?.trim() || slugifyBlogItinerary(form.title);
  if (!slug) errors.push('Informe o slug do roteiro.');
  if (!form.title.trim()) errors.push('Informe o título do roteiro.');
  if (!form.destinationSlug.trim()) errors.push('Informe o slug do destino.');
  if (!form.desc.trim()) errors.push('Informe a descrição do roteiro.');
  if (!Number.isInteger(form.duration) || form.duration < 1) {
    errors.push('A duração precisa ser um número inteiro de dias.');
  }
  if (!form.days.length) errors.push('Cadastre pelo menos um dia.');

  form.days.forEach((day, dayIndex) => {
    if (!day.title.trim()) {
      errors.push(`Informe o título do ${day.day || `Dia ${dayIndex + 1}`}.`);
    }
    if (!day.events.length) {
      errors.push(`Cadastre pelo menos um evento no ${day.day || `Dia ${dayIndex + 1}`}.`);
    }
    day.events.forEach((event, eventIndex) => {
      if (!TIME_PATTERN.test(event.time.trim())) {
        errors.push(
          `Horário inválido no ${day.day || `Dia ${dayIndex + 1}`}, evento ${eventIndex + 1}. Use HH:MM.`,
        );
      }
      if (!event.title.trim()) {
        errors.push(
          `Informe o título do evento ${eventIndex + 1} no ${day.day || `Dia ${dayIndex + 1}`}.`,
        );
      }
    });
  });

  if (form.duration !== form.days.length) {
    errors.push('A duração precisa coincidir com a quantidade de dias cadastrados.');
  }

  return errors;
}

export function extractApiError(err: unknown, fallback: string): { status?: number; message: string } {
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { status?: number; data?: { message?: string | string[] } } })
      .response;
    const raw = response?.data?.message;
    const message = Array.isArray(raw)
      ? raw.join(', ')
      : typeof raw === 'string' && raw.trim()
        ? raw
        : fallback;
    return { status: response?.status, message };
  }
  return { message: fallback };
}
