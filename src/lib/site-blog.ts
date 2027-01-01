export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

export function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return fallback;
}

export function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  return fallback;
}

export function slugifySiteText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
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
  if (Array.isArray(root.data) || root.meta || Array.isArray(root.items) || Array.isArray(root.destinations)) {
    return root;
  }
  if ('data' in root && root.data !== undefined) return root.data;
  return payload;
}

export function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter((item) => item.trim());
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

export function notFoundError(message: string): Error & {
  response?: { status: number; data: { message: string } };
} {
  const error = new Error(message) as Error & {
    response?: { status: number; data: { message: string } };
  };
  error.response = { status: 404, data: { message } };
  return error;
}

export const SITE_BLOG_STATUSES = [
  'DRAFT',
  'REVIEW',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
] as const;

export type SiteBlogStatus = (typeof SITE_BLOG_STATUSES)[number];

export function asSiteBlogStatus(value: unknown, fallback: SiteBlogStatus = 'DRAFT'): SiteBlogStatus {
  const raw = asString(value).toUpperCase();
  return (SITE_BLOG_STATUSES as readonly string[]).includes(raw)
    ? (raw as SiteBlogStatus)
    : fallback;
}
