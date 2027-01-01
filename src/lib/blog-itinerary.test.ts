import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createEmptyBlogItineraryForm,
  normalizeBlogItinerary,
  normalizeBlogItineraryList,
  slugifyBlogItinerary,
  toBlogItineraryPayload,
  validateBlogItinerary,
} from './blog-itinerary.ts';

const siteItinerary = {
  slug: 'paris-3-dias',
  destinationSlug: 'paris',
  title: 'Roteiro Paris 3 dias: O Clássico Essencial',
  desc: 'Um guia focado para aproveitar o melhor de Paris em um fim de semana prolongado.',
  duration: 3,
  days: [
    {
      day: 'Dia 1',
      title: 'Do Louvre à Torre Eiffel',
      events: [
        { time: '09:00', title: 'Visita matinal guiada no Museu do Louvre' },
        { time: '13:00', title: 'Almoço no Jardin des Tuileries', desc: 'Pausa no jardim' },
      ],
    },
    {
      day: 'Dia 2',
      title: 'Catedral de Notre-Dame & Quartier Latin',
      events: [{ time: '09:30', title: 'Caminhada pela Île de la Cité' }],
    },
    {
      day: 'Dia 3',
      title: 'O Charme de Montmartre',
      events: [{ time: '09:00', title: 'Visita à basílica de Sacré-Cœur' }],
    },
  ],
};

describe('blog itinerary mapping', () => {
  it('keeps the public site fields when reading a Core envelope', () => {
    const normalized = normalizeBlogItinerary({
      success: true,
      data: {
        id: 'itin-1',
        ...siteItinerary,
        description: 'texto alternativo que não deve vencer desc',
        status: 'PUBLISHED',
      },
    }.data);

    assert.equal(normalized.slug, 'paris-3-dias');
    assert.equal(normalized.destinationSlug, 'paris');
    assert.equal(normalized.title, siteItinerary.title);
    assert.equal(normalized.desc, siteItinerary.desc);
    assert.equal(normalized.duration, 3);
    assert.equal(normalized.days[0].day, 'Dia 1');
    assert.equal(normalized.days[0].title, 'Do Louvre à Torre Eiffel');
    assert.equal(normalized.days[0].events[0].time, '09:00');
    assert.equal(normalized.days[0].events[0].title, 'Visita matinal guiada no Museu do Louvre');
    assert.equal(normalized.days[0].events[1].desc, 'Pausa no jardim');
    assert.equal(normalized.status, 'PUBLISHED');
  });

  it('accepts Core aliases description and destination_slug', () => {
    const normalized = normalizeBlogItinerary({
      id: 'itin-2',
      slug: 'roma-3-dias',
      destination_slug: 'roma',
      title: 'Roteiro Roma 3 dias',
      description: 'Explore o Coliseu e o Vaticano.',
      duration: 1,
      days: [
        {
          day: 'Dia 1',
          title: 'Roma Antiga',
          events: [{ time: '09:00', title: 'Coliseu', description: 'Fura-fila' }],
        },
      ],
    });

    assert.equal(normalized.destinationSlug, 'roma');
    assert.equal(normalized.desc, 'Explore o Coliseu e o Vaticano.');
    assert.equal(normalized.days[0].events[0].desc, 'Fura-fila');
  });

  it('unwraps the Core success envelope before listing', () => {
    const list = normalizeBlogItineraryList({
      success: true,
      data: {
        data: [{ id: 'itin-1', ...siteItinerary, status: 'DRAFT' }],
        meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
      },
      timestamp: '2027-01-01T12:00:00.000Z',
    });

    assert.equal(list.data.length, 1);
    assert.equal(list.data[0].slug, 'paris-3-dias');
    assert.equal(list.meta.total, 1);

    const withoutEnvelope = normalizeBlogItineraryList({
      data: [{ id: 'itin-1', ...siteItinerary, status: 'DRAFT' }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    });
    assert.equal(withoutEnvelope.data[0].title, siteItinerary.title);
    assert.equal(withoutEnvelope.meta.total, 1);
  });

  it('builds a payload with the same field names the site displays', () => {
    const payload = toBlogItineraryPayload({
      title: '  Roteiro Lisboa 3 dias  ',
      slug: '',
      destinationSlug: ' lisboa ',
      desc: '  Sete colinas e Belém.  ',
      duration: 1,
      status: 'DRAFT',
      days: [
        {
          day: ' Dia 1 ',
          title: ' Alfama ',
          events: [{ time: '09:00', title: ' Praça do Comércio ', desc: ' Centro histórico ' }],
        },
      ],
    });

    assert.deepEqual(payload, {
      slug: 'roteiro-lisboa-3-dias',
      destinationSlug: 'lisboa',
      title: 'Roteiro Lisboa 3 dias',
      desc: 'Sete colinas e Belém.',
      duration: 1,
      status: 'DRAFT',
      days: [
        {
          day: 'Dia 1',
          title: 'Alfama',
          events: [{ time: '09:00', title: 'Praça do Comércio', desc: 'Centro histórico' }],
        },
      ],
    });
  });

  it('rejects incomplete itineraries and duration mismatches', () => {
    const empty = createEmptyBlogItineraryForm(1);
    const errors = validateBlogItinerary(empty);
    assert.ok(errors.some((error) => error.includes('título do roteiro')));
    assert.ok(errors.some((error) => error.includes('descrição')));

    const mismatch = validateBlogItinerary({
      ...siteItinerary,
      duration: 5,
      days: siteItinerary.days.map((day) => ({
        ...day,
        events: day.events.map((event) => ({ ...event, desc: event.desc || '' })),
      })),
    });
    assert.ok(mismatch.some((error) => error.includes('duração')));
  });

  it('slugifies titles with Portuguese accents', () => {
    assert.equal(slugifyBlogItinerary('Roteiro Tóquio 3 dias'), 'roteiro-toquio-3-dias');
  });
});
