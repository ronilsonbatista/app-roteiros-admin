import {
  asBoolean,
  asRecord,
  asString,
  notFoundError,
  slugifySiteText,
  stringList,
  unwrapCorePayload,
} from './site-blog.ts';

export interface CatalogOption {
  id: string;
  label: string;
}

export interface CatalogDestination {
  id: string;
  city: string;
  country: string;
  region: string;
  tags: string[];
  desc: string;
  slug: string;
  status: string;
  batch: string;
  visible: boolean;
}

export interface CatalogSnapshot {
  visibleDestinationIds: string[];
  regionOptions: CatalogOption[];
  tagOptions: CatalogOption[];
  destinations: CatalogDestination[];
}

function optionList(value: unknown): CatalogOption[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => {
    if (typeof entry === 'string') return { id: entry, label: entry };
    const row = asRecord(entry) || {};
    const id = asString(row.id || row.label);
    return { id, label: asString(row.label, id) };
  }).filter((item) => item.id);
}

export function emptyCatalogDestination(): CatalogDestination {
  return {
    id: '',
    city: '',
    country: '',
    region: '',
    tags: [],
    desc: '',
    slug: '',
    status: 'published',
    batch: 'cms',
    visible: true,
  };
}

export function normalizeCatalogDestination(raw: unknown, visibleIds: string[] = []): CatalogDestination {
  const item = asRecord(raw) || {};
  const payload = asRecord(item.payload) || item;
  const id = asString(payload.id || item.id);
  return {
    id,
    city: asString(payload.city || item.city),
    country: asString(payload.country || item.country),
    region: asString(payload.region || item.region),
    tags: stringList(payload.tags),
    desc: asString(payload.desc || payload.description),
    slug: asString(payload.slug || item.slug),
    status: asString(payload.status || item.status, 'published'),
    batch: asString(payload.batch, 'cms'),
    visible: asBoolean(payload.visible ?? item.visible, visibleIds.includes(id)),
  };
}

export function normalizeCatalogSnapshot(raw: unknown): CatalogSnapshot {
  const unwrapped = unwrapCorePayload(raw);
  const root = asRecord(unwrapped) || {};
  const nested = asRecord(root.data) || root;
  const visibleDestinationIds = stringList(nested.visibleDestinationIds);
  const destinationsSource = Array.isArray(nested.destinations)
    ? nested.destinations
    : Array.isArray(unwrapped)
      ? unwrapped
      : [];
  return {
    visibleDestinationIds,
    regionOptions: optionList(nested.regionOptions),
    tagOptions: optionList(nested.tagOptions),
    destinations: destinationsSource.map((entry) => normalizeCatalogDestination(entry, visibleDestinationIds)),
  };
}

export function toCatalogDestinationWritePayload(form: CatalogDestination) {
  const city = form.city.trim();
  const id = form.id.trim() || slugifySiteText(city);
  const slug = form.slug.trim() || (id ? `como-planejar-viagem-${id}` : '');
  return {
    id,
    city,
    country: form.country.trim(),
    region: form.region.trim(),
    tags: form.tags.map((tag) => tag.trim()).filter(Boolean),
    desc: form.desc.trim(),
    slug,
    status: form.status.trim() || 'published',
    batch: form.batch.trim() || 'cms',
    visible: form.visible,
  };
}

export function validateCatalogDestination(form: CatalogDestination): string[] {
  const payload = toCatalogDestinationWritePayload(form);
  const errors: string[] = [];
  if (!payload.id) errors.push('Informe o id do destino.');
  if (!payload.city) errors.push('Informe a cidade.');
  if (!payload.country) errors.push('Informe o país.');
  if (!payload.region) errors.push('Informe a região.');
  if (!payload.desc) errors.push('Informe a descrição curta do catálogo.');
  return errors;
}

export function findCatalogDestination(items: CatalogDestination[], id: string): CatalogDestination {
  const found = items.find((item) => item.id === id);
  if (!found) throw notFoundError('Destino não encontrado.');
  return found;
}
