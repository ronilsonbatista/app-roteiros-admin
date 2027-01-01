import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeBlogPost, toBlogPostWritePayload, validateBlogPost } from './blog-post.ts';
import { normalizeBlogGuide, normalizeBlogGuideList, toBlogGuideWritePayload } from './blog-guide.ts';
import { normalizeCatalogSnapshot, toCatalogDestinationWritePayload } from './blog-destination.ts';
import { normalizeCmsDestination, toCmsDestinationWritePayload } from './blog-cms-destination.ts';
import {
  createEmptyBlogItineraryForm,
  normalizeBlogItinerary,
  normalizeBlogItineraryList,
  toBlogItineraryPayload,
  validateBlogItinerary,
} from './blog-itinerary.ts';

describe('site content mapping', () => {
  it('maps the article fields the public site shows', () => {
    const post = normalizeBlogPost({
      success: true,
      data: {
        id: 'post-1',
        title: 'O guia definitivo de massas romanas tradicionais',
        slug: 'guia-massas-romanas-tradicionais',
        excerpt: 'Entenda a diferença entre Carbonara, Cacio e Pepe, Amatriciana e Gricia.',
        summary: 'resumo antigo',
        content: 'Se você vai a Roma...',
        readTime: '4 min',
        displayDate: '15 Junho 2026',
        category: 'Experiências',
        image: '/assets/greece.png',
        coverImage: '/old.png',
        status: 'PUBLISHED',
      },
    });

    assert.equal(post.excerpt, 'Entenda a diferença entre Carbonara, Cacio e Pepe, Amatriciana e Gricia.');
    assert.equal(post.date, '15 Junho 2026');
    assert.equal(post.readTime, '4 min');
    assert.equal(post.image, '/assets/greece.png');

    const payload = toBlogPostWritePayload(post);
    assert.equal(payload.excerpt, post.excerpt);
    assert.equal(payload.displayDate, '15 Junho 2026');
    assert.equal(payload.image, '/assets/greece.png');
    assert.equal(payload.summary, post.excerpt);
    assert.equal(payload.coverImage, post.image);
    assert.equal(validateBlogPost({ ...post, excerpt: '' }).some((error) => error.includes('resumo')), true);
  });

  it('flattens a Core guide row into the fields the guide page shows', () => {
    const guides = normalizeBlogGuideList({
      success: true,
      data: [
        {
          id: 'guide-1',
          slug: 'como-planejar-viagem-lisboa',
          city: 'Lisboa',
          country: 'Portugal',
          title: 'Lisboa: Guia completo',
          visible: true,
          status: 'PUBLISHED',
          payload: {
            subtitle: 'Colinas, elétricos, Belém, Sintra e o jeito português de viajar.',
            intro: 'Lisboa é um destino...',
            attractions: [{ name: 'Torre de Belém', desc: 'Monumento icônico', priority: 'Alta' }],
            neighborhoods: [{ name: 'Alfama', pros: 'Fado', cons: 'Morros' }],
            faqs: [{ q: 'Quantos dias em Lisboa?', a: '4 a 6 dias' }],
          },
          thirtySeconds: { facts: [{ value: '4 a 6 dias', label: 'Tempo ideal', tone: 'green' }], regions: [], hotels: [] },
          attractionPins: [{ name: 'Torre de Belém', pin: { top: '56.9%', left: '36.8%' } }],
        },
      ],
    });

    assert.equal(guides[0].subtitle.includes('Colinas'), true);
    assert.equal(guides[0].attractions[0].name, 'Torre de Belém');
    assert.equal(guides[0].thirtySeconds.facts[0].label, 'Tempo ideal');
    assert.equal(guides[0].attractionPins[0].top, '56.9%');

    const payload = toBlogGuideWritePayload(guides[0]);
    assert.equal(payload.city, 'Lisboa');
    assert.equal(payload.country, 'Portugal');
    assert.equal(payload.title, 'Lisboa: Guia completo');
    assert.equal(payload.thirtySeconds.facts[0].value, '4 a 6 dias');
  });

  it('reads the catalog shape the /guias listing uses', () => {
    const catalog = normalizeCatalogSnapshot({
      success: true,
      data: {
        visibleDestinationIds: ['paris'],
        regionOptions: [{ id: 'Europa', label: 'Europa' }],
        tagOptions: [{ id: 'cidade', label: 'Cidade' }],
        destinations: [
          {
            id: 'paris',
            city: 'Paris',
            country: 'França',
            region: 'Europa',
            tags: ['cidade', 'europa'],
            desc: 'Documentos, metrô, arrondissements e o que reservar antes.',
            slug: 'como-planejar-viagem-paris',
            status: 'published',
          },
        ],
      },
    });

    assert.equal(catalog.destinations[0].city, 'Paris');
    assert.equal(catalog.destinations[0].desc.includes('Documentos'), true);
    assert.equal(catalog.destinations[0].visible, true);
    const payload = toCatalogDestinationWritePayload(catalog.destinations[0]);
    assert.equal(payload.id, 'paris');
    assert.equal(payload.slug, 'como-planejar-viagem-paris');
  });

  it('keeps CMS sheet fields used by cost, weather and attractions pages', () => {
    const sheet = normalizeCmsDestination({
      id: 'cms-1',
      slug: 'paris',
      name: 'Paris',
      country: 'França',
      payload: {
        emoji: '🇫🇷',
        description: 'A capital da luz.',
        longDescription: 'Paris é uma das maiores metrópoles.',
        image: '/assets/paris.png',
        bestTime: 'Primavera',
        visaRequired: 'Isento',
        currency: 'Euro (€)',
        language: 'Francês',
        weatherInfo: 'Clima temperado.',
        clima: 'Paris possui quatro estações.',
        mapImg: '/assets/paris.png',
        localTips: ['Compre ingressos com antecedência.'],
        restaurants: [{ name: 'Angelina', type: 'Café', priceRange: '$$', desc: 'Chocolate quente' }],
        faqs: [{ q: 'Paris exige visto?', a: 'Não.' }],
        attractions: [{ title: 'Torre Eiffel', desc: 'Monumento', rating: '4.8★', hours: '09:30 - 23:45' }],
        costs: {
          economy: { daily: 70, meal: 20, ticket: 15, transport: 5, hotel: 30 },
          comfort: { daily: 160, meal: 45, ticket: 30, transport: 10, hotel: 75 },
          luxury: { daily: 450, meal: 120, ticket: 60, transport: 50, hotel: 220 },
        },
      },
    });

    assert.equal(sheet.attractions[0].title, 'Torre Eiffel');
    assert.equal(sheet.costs.economy.daily, 70);
    const payload = toCmsDestinationWritePayload(sheet);
    assert.equal(payload.slug, 'paris');
    assert.equal(payload.restaurants[0].name, 'Angelina');
  });

  it('flattens itinerary rows and requires the Core write fields', () => {
    const item = normalizeBlogItinerary({
      id: 'itin-1',
      slug: 'paris-3-dias',
      destinationSlug: 'paris',
      title: 'Roteiro Paris 3 dias: O Clássico Essencial',
      status: 'PUBLISHED',
      payload: {
        desc: 'Um guia focado para aproveitar o melhor de Paris.',
        duration: 1,
        days: [{ day: 'Dia 1', title: 'Do Louvre à Torre Eiffel', events: [{ time: '09:00', title: 'Louvre' }] }],
      },
    });
    assert.equal(item.desc.includes('Paris'), true);
    assert.equal(item.days[0].events[0].time, '09:00');

    const list = normalizeBlogItineraryList({
      success: true,
      data: [item],
    });
    assert.equal(list.data[0].slug, 'paris-3-dias');

    const payload = toBlogItineraryPayload({
      title: item.title,
      slug: item.slug,
      destinationSlug: item.destinationSlug,
      desc: item.desc,
      duration: 1,
      days: item.days.map((day) => ({
        ...day,
        events: day.events.map((event) => ({ ...event, desc: event.desc || '' })),
      })),
      status: 'PUBLISHED',
    });
    assert.equal(payload.slug, 'paris-3-dias');
    assert.equal(payload.destinationSlug, 'paris');
    assert.equal(payload.title.includes('Paris'), true);
    assert.equal(validateBlogItinerary(createEmptyBlogItineraryForm(1)).some((error) => error.includes('título')), true);
  });
});
