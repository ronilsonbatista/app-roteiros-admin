import {
  asNumber,
  asRecord,
  asString,
  notFoundError,
  slugifySiteText,
  stringList,
  unwrapCoreListPayload,
  unwrapCorePayload,
} from './site-blog.ts';

export interface CmsRestaurant {
  name: string;
  type: string;
  priceRange: string;
  desc: string;
}

export interface CmsAttraction {
  title: string;
  desc: string;
  rating: string;
  hours: string;
}

export interface CmsFaq {
  q: string;
  a: string;
}

export interface CmsCostTier {
  daily: number;
  meal: number;
  ticket: number;
  transport: number;
  hotel: number;
}

export interface CmsDestination {
  id: string;
  name: string;
  slug: string;
  country: string;
  emoji: string;
  description: string;
  longDescription: string;
  image: string;
  bestTime: string;
  visaRequired: string;
  currency: string;
  language: string;
  weatherInfo: string;
  clima: string;
  mapImg: string;
  localTips: string[];
  restaurants: CmsRestaurant[];
  faqs: CmsFaq[];
  attractions: CmsAttraction[];
  costs: { economy: CmsCostTier; comfort: CmsCostTier; luxury: CmsCostTier };
}

function emptyCost(): CmsCostTier {
  return { daily: 0, meal: 0, ticket: 0, transport: 0, hotel: 0 };
}

export function emptyCmsDestination(): CmsDestination {
  return {
    id: '',
    name: '',
    slug: '',
    country: '',
    emoji: '',
    description: '',
    longDescription: '',
    image: '',
    bestTime: '',
    visaRequired: '',
    currency: '',
    language: '',
    weatherInfo: '',
    clima: '',
    mapImg: '',
    localTips: [''],
    restaurants: [{ name: '', type: '', priceRange: '', desc: '' }],
    faqs: [{ q: '', a: '' }],
    attractions: [{ title: '', desc: '', rating: '', hours: '' }],
    costs: { economy: emptyCost(), comfort: emptyCost(), luxury: emptyCost() },
  };
}

function costTier(raw: unknown): CmsCostTier {
  const item = asRecord(raw) || {};
  return {
    daily: asNumber(item.daily),
    meal: asNumber(item.meal),
    ticket: asNumber(item.ticket),
    transport: asNumber(item.transport),
    hotel: asNumber(item.hotel),
  };
}

function flattenCms(raw: unknown): Record<string, unknown> {
  const item = asRecord(raw) || {};
  const payload = asRecord(item.payload);
  if (!payload) return item;
  return {
    ...payload,
    id: item.id ?? payload.id,
    slug: item.slug || payload.slug,
    name: item.name || payload.name,
    country: item.country || payload.country,
  };
}

export function normalizeCmsDestination(raw: unknown): CmsDestination {
  const item = flattenCms(unwrapCorePayload(raw));
  const empty = emptyCmsDestination();
  const costs = asRecord(item.costs) || {};
  return {
    id: asString(item.id),
    name: asString(item.name),
    slug: asString(item.slug),
    country: asString(item.country),
    emoji: asString(item.emoji),
    description: asString(item.description),
    longDescription: asString(item.longDescription),
    image: asString(item.image),
    bestTime: asString(item.bestTime),
    visaRequired: asString(item.visaRequired),
    currency: asString(item.currency),
    language: asString(item.language),
    weatherInfo: asString(item.weatherInfo),
    clima: asString(item.clima),
    mapImg: asString(item.mapImg),
    localTips: stringList(item.localTips).length ? stringList(item.localTips) : [''],
    restaurants: Array.isArray(item.restaurants)
      ? item.restaurants.map((entry) => {
          const row = asRecord(entry) || {};
          return {
            name: asString(row.name),
            type: asString(row.type),
            priceRange: asString(row.priceRange),
            desc: asString(row.desc),
          };
        })
      : empty.restaurants,
    faqs: Array.isArray(item.faqs)
      ? item.faqs.map((entry) => {
          const row = asRecord(entry) || {};
          return { q: asString(row.q), a: asString(row.a) };
        })
      : empty.faqs,
    attractions: Array.isArray(item.attractions)
      ? item.attractions.map((entry) => {
          const row = asRecord(entry) || {};
          return {
            title: asString(row.title),
            desc: asString(row.desc),
            rating: asString(row.rating),
            hours: asString(row.hours),
          };
        })
      : empty.attractions,
    costs: {
      economy: costTier(costs.economy),
      comfort: costTier(costs.comfort),
      luxury: costTier(costs.luxury),
    },
  };
}

export function normalizeCmsDestinationList(raw: unknown): CmsDestination[] {
  const unwrapped = unwrapCoreListPayload(raw);
  if (Array.isArray(unwrapped)) return unwrapped.map(normalizeCmsDestination);
  const obj = asRecord(unwrapped) || {};
  const list = Array.isArray(obj.data) ? obj.data : Array.isArray(obj.items) ? obj.items : [];
  return list.map(normalizeCmsDestination);
}

function compactCost(tier: CmsCostTier): CmsCostTier {
  return {
    daily: Number(tier.daily) || 0,
    meal: Number(tier.meal) || 0,
    ticket: Number(tier.ticket) || 0,
    transport: Number(tier.transport) || 0,
    hotel: Number(tier.hotel) || 0,
  };
}

export function toCmsDestinationWritePayload(form: CmsDestination) {
  const name = form.name.trim();
  const slug = form.slug.trim() || slugifySiteText(name);
  return {
    id: form.id.trim() || slug,
    name,
    slug,
    country: form.country.trim(),
    emoji: form.emoji.trim(),
    description: form.description.trim(),
    longDescription: form.longDescription.trim(),
    image: form.image.trim(),
    bestTime: form.bestTime.trim(),
    visaRequired: form.visaRequired.trim(),
    currency: form.currency.trim(),
    language: form.language.trim(),
    weatherInfo: form.weatherInfo.trim(),
    clima: form.clima.trim(),
    mapImg: form.mapImg.trim() || form.image.trim(),
    localTips: form.localTips.map((item) => item.trim()).filter(Boolean),
    restaurants: form.restaurants
      .map((item) => ({
        name: item.name.trim(),
        type: item.type.trim(),
        priceRange: item.priceRange.trim(),
        desc: item.desc.trim(),
      }))
      .filter((item) => item.name),
    faqs: form.faqs
      .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
      .filter((item) => item.q || item.a),
    attractions: form.attractions
      .map((item) => ({
        title: item.title.trim(),
        desc: item.desc.trim(),
        rating: item.rating.trim(),
        hours: item.hours.trim(),
      }))
      .filter((item) => item.title),
    costs: {
      economy: compactCost(form.costs.economy),
      comfort: compactCost(form.costs.comfort),
      luxury: compactCost(form.costs.luxury),
    },
  };
}

export function validateCmsDestination(form: CmsDestination): string[] {
  const payload = toCmsDestinationWritePayload(form);
  const errors: string[] = [];
  if (!payload.slug) errors.push('Informe o slug da ficha.');
  if (!payload.name) errors.push('Informe o nome do destino.');
  if (!payload.country) errors.push('Informe o país.');
  if (!payload.description) errors.push('Informe a descrição curta.');
  return errors;
}

export function findCmsDestination(items: CmsDestination[], slug: string): CmsDestination {
  const found = items.find((item) => item.slug === slug);
  if (!found) throw notFoundError('Ficha do destino não encontrada.');
  return found;
}
