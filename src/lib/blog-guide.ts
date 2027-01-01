import {
  asBoolean,
  asRecord,
  asSiteBlogStatus,
  asString,
  notFoundError,
  slugifySiteText,
  stringList,
  unwrapCoreListPayload,
  unwrapCorePayload,
} from './site-blog.ts';
import type { SiteBlogStatus } from './site-blog.ts';

export interface GuideNeighborhood {
  name: string;
  pros: string;
  cons: string;
}

export interface GuideAttraction {
  name: string;
  priority: string;
  desc: string;
  whyVisit: string;
  recommendedTime: string;
  bestTime: string;
  duration: string;
  transport: string;
  price: string;
  reservation: string;
  tip2GO: string;
  image: string;
}

export interface GuideItineraryDay {
  day: string;
  title: string;
  details: string;
}

export interface GuideCostTier {
  daily: string;
  hotel: string;
  food: string;
  transport: string;
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface GuideThirtyFact {
  value: string;
  label: string;
  tone: string;
}

export interface GuideThirtyRegion {
  id: string;
  name: string;
  blurb: string;
  color: string;
  image: string;
  pinTop: string;
  pinLeft: string;
  hotel: string;
}

export interface GuideThirtyHotel {
  id: string;
  name: string;
  neighborhood: string;
  address: string;
  note: string;
  image: string;
  imageIllustrative: boolean;
  color: string;
  pinTop: string;
  pinLeft: string;
}

export interface GuideAttractionPin {
  name: string;
  top: string;
  left: string;
}

export interface BlogGuide {
  id: string;
  slug: string;
  city: string;
  country: string;
  emoji: string;
  currency: string;
  language: string;
  title: string;
  subtitle: string;
  category: string;
  categoryLabel: string;
  metaTitle: string;
  metaDescription: string;
  heroImage: string;
  images: string[];
  summaryText: string;
  intro: string;
  whyVisit: string;
  whenToGo: string;
  idealDays: string;
  chipFacts: { season: string; days: string; transport: string; cost: string };
  howToGet: string;
  documentation: string;
  insurance: string;
  internet: string;
  currencyInfo: string;
  languageInfo: string;
  neighborhoods: GuideNeighborhood[];
  transportDetails: string;
  attractions: GuideAttraction[];
  suggestedItinerary: GuideItineraryDay[];
  dayTrips: string[];
  gastronomy: string[];
  shopping: string[];
  nightlife: string[];
  costsTable: { economy: GuideCostTier; comfort: GuideCostTier; luxury: GuideCostTier };
  commonMistakes: string[];
  importantTips: string[];
  faqs: GuideFaq[];
  thirtySeconds: {
    facts: GuideThirtyFact[];
    regions: GuideThirtyRegion[];
    hotels: GuideThirtyHotel[];
  };
  attractionPins: GuideAttractionPin[];
  visible: boolean;
  status: SiteBlogStatus;
}

function emptyCostTier(): GuideCostTier {
  return { daily: '', hotel: '', food: '', transport: '' };
}

export function emptyBlogGuide(): BlogGuide {
  return {
    id: '',
    slug: '',
    city: '',
    country: '',
    emoji: '',
    currency: '',
    language: '',
    title: '',
    subtitle: '',
    category: 'Destinos',
    categoryLabel: 'Guia de destino',
    metaTitle: '',
    metaDescription: '',
    heroImage: '',
    images: [],
    summaryText: '',
    intro: '',
    whyVisit: '',
    whenToGo: '',
    idealDays: '',
    chipFacts: { season: '', days: '', transport: '', cost: '' },
    howToGet: '',
    documentation: '',
    insurance: '',
    internet: '',
    currencyInfo: '',
    languageInfo: '',
    neighborhoods: [{ name: '', pros: '', cons: '' }],
    transportDetails: '',
    attractions: [{
      name: '',
      priority: 'Alta',
      desc: '',
      whyVisit: '',
      recommendedTime: '',
      bestTime: '',
      duration: '',
      transport: '',
      price: '',
      reservation: '',
      tip2GO: '',
      image: '',
    }],
    suggestedItinerary: [{ day: 'Dia 1', title: '', details: '' }],
    dayTrips: [''],
    gastronomy: [''],
    shopping: [''],
    nightlife: [''],
    costsTable: { economy: emptyCostTier(), comfort: emptyCostTier(), luxury: emptyCostTier() },
    commonMistakes: [''],
    importantTips: [''],
    faqs: [{ q: '', a: '' }],
    thirtySeconds: {
      facts: [
        { value: '', label: 'Tempo ideal', tone: 'green' },
        { value: '', label: 'Por dia (média)', tone: 'yellow' },
        { value: '', label: 'Rápido e eficiente', tone: 'orange' },
        { value: '', label: 'Para as principais atrações', tone: 'blue' },
      ],
      regions: [],
      hotels: [],
    },
    attractionPins: [],
    visible: true,
    status: 'PUBLISHED',
  };
}

function flattenGuide(raw: unknown): Record<string, unknown> {
  const item = asRecord(raw) || {};
  const payload = asRecord(item.payload) || {};
  return {
    ...payload,
    ...item,
    payload: undefined,
    thirtySeconds: item.thirtySeconds ?? payload.thirtySeconds,
    attractionPins: item.attractionPins ?? payload.attractionPins,
  };
}

function pinOf(value: unknown): { top: string; left: string } {
  const pin = asRecord(value) || {};
  return { top: asString(pin.top), left: asString(pin.left) };
}

function costTier(raw: unknown): GuideCostTier {
  const item = asRecord(raw) || {};
  return {
    daily: asString(item.daily),
    hotel: asString(item.hotel),
    food: asString(item.food),
    transport: asString(item.transport),
  };
}

export function normalizeBlogGuide(raw: unknown): BlogGuide {
  const unwrapped = unwrapCorePayload(raw);
  const item = flattenGuide(unwrapped);
  const empty = emptyBlogGuide();
  const chip = asRecord(item.chipFacts) || {};
  const costs = asRecord(item.costsTable) || {};
  const thirty = asRecord(item.thirtySeconds) || {};
  const neighborhoods = Array.isArray(item.neighborhoods)
    ? item.neighborhoods.map((entry) => {
        const row = asRecord(entry) || {};
        return { name: asString(row.name), pros: asString(row.pros), cons: asString(row.cons) };
      })
    : empty.neighborhoods;
  const attractions = Array.isArray(item.attractions)
    ? item.attractions.map((entry) => {
        const row = asRecord(entry) || {};
        return {
          name: asString(row.name),
          priority: asString(row.priority),
          desc: asString(row.desc),
          whyVisit: asString(row.whyVisit),
          recommendedTime: asString(row.recommendedTime),
          bestTime: asString(row.bestTime),
          duration: asString(row.duration),
          transport: asString(row.transport),
          price: asString(row.price),
          reservation: asString(row.reservation),
          tip2GO: asString(row.tip2GO),
          image: asString(row.image),
        };
      })
    : empty.attractions;
  return {
    id: asString(item.id),
    slug: asString(item.slug),
    city: asString(item.city),
    country: asString(item.country),
    emoji: asString(item.emoji),
    currency: asString(item.currency),
    language: asString(item.language),
    title: asString(item.title),
    subtitle: asString(item.subtitle),
    category: asString(item.category, 'Destinos'),
    categoryLabel: asString(item.categoryLabel, 'Guia de destino'),
    metaTitle: asString(item.metaTitle),
    metaDescription: asString(item.metaDescription),
    heroImage: asString(item.heroImage),
    images: stringList(item.images),
    summaryText: asString(item.summaryText),
    intro: asString(item.intro),
    whyVisit: asString(item.whyVisit),
    whenToGo: asString(item.whenToGo),
    idealDays: asString(item.idealDays),
    chipFacts: {
      season: asString(chip.season),
      days: asString(chip.days),
      transport: asString(chip.transport),
      cost: asString(chip.cost),
    },
    howToGet: asString(item.howToGet),
    documentation: asString(item.documentation),
    insurance: asString(item.insurance),
    internet: asString(item.internet),
    currencyInfo: asString(item.currencyInfo),
    languageInfo: asString(item.languageInfo),
    neighborhoods: neighborhoods.length ? neighborhoods : empty.neighborhoods,
    transportDetails: asString(item.transportDetails),
    attractions: attractions.length ? attractions : empty.attractions,
    suggestedItinerary: Array.isArray(item.suggestedItinerary)
      ? item.suggestedItinerary.map((entry, index) => {
          const row = asRecord(entry) || {};
          return {
            day: asString(row.day, `Dia ${index + 1}`),
            title: asString(row.title),
            details: asString(row.details),
          };
        })
      : empty.suggestedItinerary,
    dayTrips: stringList(item.dayTrips).length ? stringList(item.dayTrips) : [''],
    gastronomy: stringList(item.gastronomy).length ? stringList(item.gastronomy) : [''],
    shopping: stringList(item.shopping).length ? stringList(item.shopping) : [''],
    nightlife: stringList(item.nightlife).length ? stringList(item.nightlife) : [''],
    costsTable: {
      economy: costTier(costs.economy),
      comfort: costTier(costs.comfort),
      luxury: costTier(costs.luxury),
    },
    commonMistakes: stringList(item.commonMistakes).length ? stringList(item.commonMistakes) : [''],
    importantTips: stringList(item.importantTips).length ? stringList(item.importantTips) : [''],
    faqs: Array.isArray(item.faqs)
      ? item.faqs.map((entry) => {
          const row = asRecord(entry) || {};
          return { q: asString(row.q), a: asString(row.a) };
        })
      : empty.faqs,
    thirtySeconds: {
      facts: Array.isArray(thirty.facts)
        ? thirty.facts.map((entry) => {
            const row = asRecord(entry) || {};
            return { value: asString(row.value), label: asString(row.label), tone: asString(row.tone) };
          })
        : empty.thirtySeconds.facts,
      regions: Array.isArray(thirty.regions)
        ? thirty.regions.map((entry) => {
            const row = asRecord(entry) || {};
            const pin = pinOf(row.pin);
            return {
              id: asString(row.id),
              name: asString(row.name),
              blurb: asString(row.blurb),
              color: asString(row.color),
              image: asString(row.image),
              pinTop: pin.top,
              pinLeft: pin.left,
              hotel: asString(row.hotel),
            };
          })
        : [],
      hotels: Array.isArray(thirty.hotels)
        ? thirty.hotels.map((entry) => {
            const row = asRecord(entry) || {};
            const pin = pinOf(row.pin);
            return {
              id: asString(row.id),
              name: asString(row.name),
              neighborhood: asString(row.neighborhood),
              address: asString(row.address),
              note: asString(row.note),
              image: asString(row.image),
              imageIllustrative: asBoolean(row.imageIllustrative),
              color: asString(row.color),
              pinTop: pin.top,
              pinLeft: pin.left,
            };
          })
        : [],
    },
    attractionPins: Array.isArray(item.attractionPins)
      ? item.attractionPins.map((entry) => {
          const row = asRecord(entry) || {};
          const pin = pinOf(row.pin);
          return { name: asString(row.name), top: pin.top, left: pin.left };
        })
      : [],
    visible: asBoolean(item.visible),
    status: asSiteBlogStatus(item.status, item.status ? 'DRAFT' : 'PUBLISHED'),
  };
}

export function normalizeBlogGuideList(raw: unknown): BlogGuide[] {
  const unwrapped = unwrapCoreListPayload(raw);
  if (Array.isArray(unwrapped)) return unwrapped.map(normalizeBlogGuide);
  const obj = asRecord(unwrapped) || {};
  const list = Array.isArray(obj.data) ? obj.data : Array.isArray(obj.items) ? obj.items : [];
  return list.map(normalizeBlogGuide);
}

function compactStrings(values: string[]): string[] {
  return values.map((value) => value.trim()).filter(Boolean);
}

export function toBlogGuideWritePayload(form: BlogGuide) {
  const slug = form.slug.trim() || slugifySiteText(form.title || form.city);
  const title = form.title.trim() || (form.city.trim() ? `${form.city.trim()}: Guia completo` : '');
  return {
    slug,
    city: form.city.trim(),
    country: form.country.trim(),
    emoji: form.emoji.trim(),
    currency: form.currency.trim(),
    language: form.language.trim(),
    title,
    subtitle: form.subtitle.trim(),
    category: form.category.trim() || 'Destinos',
    categoryLabel: form.categoryLabel.trim() || 'Guia de destino',
    metaTitle: form.metaTitle.trim() || title,
    metaDescription: form.metaDescription.trim() || form.subtitle.trim(),
    heroImage: form.heroImage.trim(),
    images: compactStrings(form.images),
    summaryText: form.summaryText.trim(),
    intro: form.intro.trim(),
    whyVisit: form.whyVisit.trim(),
    whenToGo: form.whenToGo.trim(),
    idealDays: form.idealDays.trim(),
    chipFacts: {
      season: form.chipFacts.season.trim(),
      days: form.chipFacts.days.trim(),
      transport: form.chipFacts.transport.trim(),
      cost: form.chipFacts.cost.trim(),
    },
    howToGet: form.howToGet.trim(),
    documentation: form.documentation.trim(),
    insurance: form.insurance.trim(),
    internet: form.internet.trim(),
    currencyInfo: form.currencyInfo.trim(),
    languageInfo: form.languageInfo.trim(),
    neighborhoods: form.neighborhoods
      .map((item) => ({ name: item.name.trim(), pros: item.pros.trim(), cons: item.cons.trim() }))
      .filter((item) => item.name),
    transportDetails: form.transportDetails.trim(),
    attractions: form.attractions
      .map((item) => ({
        name: item.name.trim(),
        priority: item.priority.trim(),
        desc: item.desc.trim(),
        whyVisit: item.whyVisit.trim(),
        recommendedTime: item.recommendedTime.trim(),
        bestTime: item.bestTime.trim(),
        duration: item.duration.trim(),
        transport: item.transport.trim(),
        price: item.price.trim(),
        reservation: item.reservation.trim(),
        tip2GO: item.tip2GO.trim(),
        image: item.image.trim(),
      }))
      .filter((item) => item.name),
    suggestedItinerary: form.suggestedItinerary
      .map((item, index) => ({
        day: item.day.trim() || `Dia ${index + 1}`,
        title: item.title.trim(),
        details: item.details.trim(),
      }))
      .filter((item) => item.title || item.details),
    dayTrips: compactStrings(form.dayTrips),
    gastronomy: compactStrings(form.gastronomy),
    shopping: compactStrings(form.shopping),
    nightlife: compactStrings(form.nightlife),
    costsTable: {
      economy: {
        daily: form.costsTable.economy.daily.trim(),
        hotel: form.costsTable.economy.hotel.trim(),
        food: form.costsTable.economy.food.trim(),
        transport: form.costsTable.economy.transport.trim(),
      },
      comfort: {
        daily: form.costsTable.comfort.daily.trim(),
        hotel: form.costsTable.comfort.hotel.trim(),
        food: form.costsTable.comfort.food.trim(),
        transport: form.costsTable.comfort.transport.trim(),
      },
      luxury: {
        daily: form.costsTable.luxury.daily.trim(),
        hotel: form.costsTable.luxury.hotel.trim(),
        food: form.costsTable.luxury.food.trim(),
        transport: form.costsTable.luxury.transport.trim(),
      },
    },
    commonMistakes: compactStrings(form.commonMistakes),
    importantTips: compactStrings(form.importantTips),
    faqs: form.faqs
      .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
      .filter((item) => item.q || item.a),
    thirtySeconds: {
      facts: form.thirtySeconds.facts
        .map((item) => ({
          value: item.value.trim(),
          label: item.label.trim(),
          tone: item.tone.trim(),
        }))
        .filter((item) => item.value || item.label),
      regions: form.thirtySeconds.regions
        .map((item) => ({
          id: item.id.trim() || slugifySiteText(item.name),
          name: item.name.trim(),
          blurb: item.blurb.trim(),
          color: item.color.trim(),
          image: item.image.trim(),
          pin: { top: item.pinTop.trim(), left: item.pinLeft.trim() },
          hotel: item.hotel.trim(),
        }))
        .filter((item) => item.name),
      hotels: form.thirtySeconds.hotels
        .map((item) => ({
          id: item.id.trim() || slugifySiteText(item.name),
          name: item.name.trim(),
          neighborhood: item.neighborhood.trim(),
          address: item.address.trim(),
          note: item.note.trim(),
          image: item.image.trim(),
          imageIllustrative: item.imageIllustrative,
          color: item.color.trim(),
          pin: { top: item.pinTop.trim(), left: item.pinLeft.trim() },
        }))
        .filter((item) => item.name),
    },
    attractionPins: form.attractionPins
      .map((item) => ({
        name: item.name.trim(),
        pin: { top: item.top.trim(), left: item.left.trim() },
      }))
      .filter((item) => item.name),
    visible: form.visible,
    status: form.status,
  };
}

export function validateBlogGuide(form: BlogGuide): string[] {
  const errors: string[] = [];
  const payload = toBlogGuideWritePayload(form);
  if (!payload.slug) errors.push('Informe o slug do guia.');
  if (!payload.city) errors.push('Informe a cidade do guia.');
  if (!payload.country) errors.push('Informe o país do guia.');
  if (!payload.title) errors.push('Informe o título do guia.');
  return errors;
}

export function findBlogGuide(items: BlogGuide[], slug: string): BlogGuide {
  const found = items.find((item) => item.slug === slug);
  if (!found) throw notFoundError('Guia não encontrado.');
  return found;
}
