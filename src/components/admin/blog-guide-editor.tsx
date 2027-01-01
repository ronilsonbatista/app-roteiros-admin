'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BlogGuide, emptyBlogGuide } from '@/lib/blog-guide';
import { slugifySiteText } from '@/lib/site-blog';
import { StringListEditor, TextArea, TextInput } from '@/components/admin/cms-form-bits';

interface Props {
  value: BlogGuide;
  onChange: (next: BlogGuide) => void;
  disabled?: boolean;
  slugLocked?: boolean;
}

export function BlogGuideEditor({ value, onChange, disabled, slugLocked }: Props) {
  const update = (patch: Partial<BlogGuide>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-6 text-xs">
      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Guia de Viagem</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <TextInput
            label="Cidade *"
            value={value.city}
            disabled={disabled}
            onChange={(e) => {
              const city = e.target.value;
              update({
                city,
                title: value.title || (city ? `${city}: Guia completo` : value.title),
                slug: slugLocked || value.slug ? value.slug : slugifySiteText(`como-planejar-viagem-${city}`),
              });
            }}
          />
          <TextInput label="País *" value={value.country} disabled={disabled} onChange={(e) => update({ country: e.target.value })} />
          <TextInput
            label="Título *"
            value={value.title}
            disabled={disabled}
            placeholder="Lisboa: Guia completo"
            onChange={(e) => update({ title: e.target.value })}
          />
          <TextInput
            label="Slug da URL *"
            value={value.slug}
            disabled={disabled || slugLocked}
            className="font-mono"
            onChange={(e) => update({ slug: e.target.value })}
          />
          <TextInput label="Subtítulo" value={value.subtitle} disabled={disabled} onChange={(e) => update({ subtitle: e.target.value })} />
          <TextInput label="Emoji" value={value.emoji} disabled={disabled} onChange={(e) => update({ emoji: e.target.value })} />
          <TextInput label="Moeda" value={value.currency} disabled={disabled} onChange={(e) => update({ currency: e.target.value })} />
          <TextInput label="Idioma" value={value.language} disabled={disabled} onChange={(e) => update({ language: e.target.value })} />
          <TextInput label="Imagem do topo" value={value.heroImage} disabled={disabled} onChange={(e) => update({ heroImage: e.target.value })} />
          <TextInput label="Título SEO" value={value.metaTitle} disabled={disabled} onChange={(e) => update({ metaTitle: e.target.value })} />
          <TextInput label="Descrição SEO" value={value.metaDescription} disabled={disabled} onChange={(e) => update({ metaDescription: e.target.value })} />
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Status</span>
            <select
              disabled={disabled}
              value={value.status}
              onChange={(e) => update({ status: e.target.value as BlogGuide['status'] })}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="DRAFT">Rascunho</option>
              <option value="REVIEW">Em revisão</option>
              <option value="SCHEDULED">Agendado</option>
              <option value="PUBLISHED">Publicado</option>
              <option value="ARCHIVED">Arquivado</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pt-6">
            <input
              type="checkbox"
              checked={value.visible}
              disabled={disabled}
              onChange={(e) => update({ visible: e.target.checked })}
            />
            <span className="font-semibold text-slate-700">Visível no Guia público</span>
          </label>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Por que visitar</h3>
        <TextArea label="Resumo" rows={3} value={value.summaryText} disabled={disabled} onChange={(e) => update({ summaryText: e.target.value })} />
        <TextArea label="Antes de montar o dia a dia" rows={3} value={value.intro} disabled={disabled} onChange={(e) => update({ intro: e.target.value })} />
        <TextArea label="Por que visitar" rows={3} value={value.whyVisit} disabled={disabled} onChange={(e) => update({ whyVisit: e.target.value })} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <TextArea label="Melhor época" rows={3} value={value.whenToGo} disabled={disabled} onChange={(e) => update({ whenToGo: e.target.value })} />
          <TextArea label="Quantos dias ficar" rows={3} value={value.idealDays} disabled={disabled} onChange={(e) => update({ idealDays: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <TextInput label="Época (chip)" value={value.chipFacts.season} disabled={disabled} onChange={(e) => update({ chipFacts: { ...value.chipFacts, season: e.target.value } })} />
          <TextInput label="Dias (chip)" value={value.chipFacts.days} disabled={disabled} onChange={(e) => update({ chipFacts: { ...value.chipFacts, days: e.target.value } })} />
          <TextInput label="Transporte (chip)" value={value.chipFacts.transport} disabled={disabled} onChange={(e) => update({ chipFacts: { ...value.chipFacts, transport: e.target.value } })} />
          <TextInput label="Custo (chip)" value={value.chipFacts.cost} disabled={disabled} onChange={(e) => update({ chipFacts: { ...value.chipFacts, cost: e.target.value } })} />
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Informações essenciais</h3>
        <TextArea label="Como chegar" rows={3} value={value.howToGet} disabled={disabled} onChange={(e) => update({ howToGet: e.target.value })} />
        <TextArea label="Como se locomover" rows={3} value={value.transportDetails} disabled={disabled} onChange={(e) => update({ transportDetails: e.target.value })} />
        <TextArea label="Documentação" rows={2} value={value.documentation} disabled={disabled} onChange={(e) => update({ documentation: e.target.value })} />
        <TextArea label="Seguro" rows={2} value={value.insurance} disabled={disabled} onChange={(e) => update({ insurance: e.target.value })} />
        <TextArea label="Internet" rows={2} value={value.internet} disabled={disabled} onChange={(e) => update({ internet: e.target.value })} />
        <TextArea label="Moeda & pagamentos" rows={2} value={value.currencyInfo} disabled={disabled} onChange={(e) => update({ currencyInfo: e.target.value })} />
        <TextArea label="Idioma" rows={2} value={value.languageInfo} disabled={disabled} onChange={(e) => update({ languageInfo: e.target.value })} />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Imperdíveis</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ attractions: [...value.attractions, emptyBlogGuide().attractions[0]] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar atração
          </Button>
        </div>
        {value.attractions.map((attraction, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 space-y-2">
            <div className="flex justify-between">
              <span className="font-semibold text-slate-700">Atração {index + 1}</span>
              <Button type="button" variant="ghost" size="sm" disabled={disabled || value.attractions.length === 1} className="h-7 px-2 text-rose-600" onClick={() => update({ attractions: value.attractions.filter((_, i) => i !== index) })}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <TextInput label="Nome" value={attraction.name} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, name: e.target.value } : item) })} />
              <TextInput label="Prioridade" value={attraction.priority} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, priority: e.target.value } : item) })} />
              <TextArea label="Descrição" rows={2} value={attraction.desc} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, desc: e.target.value } : item) })} />
              <TextArea label="Por que visitar" rows={2} value={attraction.whyVisit} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, whyVisit: e.target.value } : item) })} />
              <TextInput label="Tempo recomendado" value={attraction.recommendedTime} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, recommendedTime: e.target.value } : item) })} />
              <TextInput label="Melhor horário" value={attraction.bestTime} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, bestTime: e.target.value } : item) })} />
              <TextInput label="Duração" value={attraction.duration} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, duration: e.target.value } : item) })} />
              <TextInput label="Transporte" value={attraction.transport} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, transport: e.target.value } : item) })} />
              <TextInput label="Preço" value={attraction.price} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, price: e.target.value } : item) })} />
              <TextInput label="Reserva" value={attraction.reservation} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, reservation: e.target.value } : item) })} />
              <TextInput label="Dica 2GO" value={attraction.tip2GO} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, tip2GO: e.target.value } : item) })} />
              <TextInput label="Imagem" value={attraction.image} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, image: e.target.value } : item) })} />
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Onde ficar</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ neighborhoods: [...value.neighborhoods, { name: '', pros: '', cons: '' }] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar bairro
          </Button>
        </div>
        {value.neighborhoods.map((neighborhood, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-3 gap-2">
            <TextInput label="Bairro" value={neighborhood.name} disabled={disabled} onChange={(e) => update({ neighborhoods: value.neighborhoods.map((item, i) => i === index ? { ...item, name: e.target.value } : item) })} />
            <TextInput label="Prós" value={neighborhood.pros} disabled={disabled} onChange={(e) => update({ neighborhoods: value.neighborhoods.map((item, i) => i === index ? { ...item, pros: e.target.value } : item) })} />
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <TextInput label="Contras" value={neighborhood.cons} disabled={disabled} onChange={(e) => update({ neighborhoods: value.neighborhoods.map((item, i) => i === index ? { ...item, cons: e.target.value } : item) })} />
              </div>
              <Button type="button" variant="ghost" size="sm" disabled={disabled || value.neighborhoods.length === 1} className="h-9 px-2 text-rose-600" onClick={() => update({ neighborhoods: value.neighborhoods.filter((_, i) => i !== index) })}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Roteiro sugerido</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ suggestedItinerary: [...value.suggestedItinerary, { day: `Dia ${value.suggestedItinerary.length + 1}`, title: '', details: '' }] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar dia
          </Button>
        </div>
        {value.suggestedItinerary.map((day, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-12 gap-2">
            <div className="md:col-span-2">
              <TextInput label="Dia" value={day.day} disabled={disabled} onChange={(e) => update({ suggestedItinerary: value.suggestedItinerary.map((item, i) => i === index ? { ...item, day: e.target.value } : item) })} />
            </div>
            <div className="md:col-span-4">
              <TextInput label="Título" value={day.title} disabled={disabled} onChange={(e) => update({ suggestedItinerary: value.suggestedItinerary.map((item, i) => i === index ? { ...item, title: e.target.value } : item) })} />
            </div>
            <div className="md:col-span-5">
              <TextInput label="Detalhes" value={day.details} disabled={disabled} onChange={(e) => update({ suggestedItinerary: value.suggestedItinerary.map((item, i) => i === index ? { ...item, details: e.target.value } : item) })} />
            </div>
            <div className="md:col-span-1 flex items-end">
              <Button type="button" variant="ghost" size="sm" disabled={disabled || value.suggestedItinerary.length === 1} className="h-9 px-2 text-rose-600" onClick={() => update({ suggestedItinerary: value.suggestedItinerary.filter((_, i) => i !== index) })}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StringListEditor label="Gastronomia" values={value.gastronomy} disabled={disabled} onChange={(gastronomy) => update({ gastronomy })} />
        <StringListEditor label="Compras" values={value.shopping} disabled={disabled} onChange={(shopping) => update({ shopping })} />
        <StringListEditor label="Noite" values={value.nightlife} disabled={disabled} onChange={(nightlife) => update({ nightlife })} />
        <StringListEditor label="Bate-voltas" values={value.dayTrips} disabled={disabled} onChange={(dayTrips) => update({ dayTrips })} />
        <StringListEditor label="Erros comuns" values={value.commonMistakes} disabled={disabled} onChange={(commonMistakes) => update({ commonMistakes })} />
        <StringListEditor label="Dicas importantes" values={value.importantTips} disabled={disabled} onChange={(importantTips) => update({ importantTips })} />
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Custos médios</h3>
        {(['economy', 'comfort', 'luxury'] as const).map((tier) => (
          <div key={tier} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-4 gap-2">
            <p className="md:col-span-4 font-semibold text-slate-700">
              {tier === 'economy' ? 'Econômico' : tier === 'comfort' ? 'Intermediário' : 'Luxo'}
            </p>
            <TextInput label="Por dia" value={value.costsTable[tier].daily} disabled={disabled} onChange={(e) => update({ costsTable: { ...value.costsTable, [tier]: { ...value.costsTable[tier], daily: e.target.value } } })} />
            <TextInput label="Hospedagem" value={value.costsTable[tier].hotel} disabled={disabled} onChange={(e) => update({ costsTable: { ...value.costsTable, [tier]: { ...value.costsTable[tier], hotel: e.target.value } } })} />
            <TextInput label="Alimentação" value={value.costsTable[tier].food} disabled={disabled} onChange={(e) => update({ costsTable: { ...value.costsTable, [tier]: { ...value.costsTable[tier], food: e.target.value } } })} />
            <TextInput label="Transporte" value={value.costsTable[tier].transport} disabled={disabled} onChange={(e) => update({ costsTable: { ...value.costsTable, [tier]: { ...value.costsTable[tier], transport: e.target.value } } })} />
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Em 30 segundos</h3>
        {value.thirtySeconds.facts.map((fact, index) => (
          <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <TextInput label="Valor" value={fact.value} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, facts: value.thirtySeconds.facts.map((item, i) => i === index ? { ...item, value: e.target.value } : item) } })} />
            <TextInput label="Rótulo" value={fact.label} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, facts: value.thirtySeconds.facts.map((item, i) => i === index ? { ...item, label: e.target.value } : item) } })} />
            <TextInput label="Tom" value={fact.tone} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, facts: value.thirtySeconds.facts.map((item, i) => i === index ? { ...item, tone: e.target.value } : item) } })} />
          </div>
        ))}
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">Mapa por regiões</span>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ thirtySeconds: { ...value.thirtySeconds, regions: [...value.thirtySeconds.regions, { id: '', name: '', blurb: '', color: '', image: '', pinTop: '', pinLeft: '', hotel: '' }] } })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar região
          </Button>
        </div>
        {value.thirtySeconds.regions.map((region, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextInput label="Nome da região" value={region.name} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, regions: value.thirtySeconds.regions.map((item, i) => i === index ? { ...item, name: e.target.value } : item) } })} />
            <TextInput label="Texto curto" value={region.blurb} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, regions: value.thirtySeconds.regions.map((item, i) => i === index ? { ...item, blurb: e.target.value } : item) } })} />
            <TextInput label="Hotel sugerido" value={region.hotel} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, regions: value.thirtySeconds.regions.map((item, i) => i === index ? { ...item, hotel: e.target.value } : item) } })} />
            <TextInput label="Imagem" value={region.image} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, regions: value.thirtySeconds.regions.map((item, i) => i === index ? { ...item, image: e.target.value } : item) } })} />
            <TextInput label="Pin topo" value={region.pinTop} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, regions: value.thirtySeconds.regions.map((item, i) => i === index ? { ...item, pinTop: e.target.value } : item) } })} />
            <TextInput label="Pin esquerda" value={region.pinLeft} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, regions: value.thirtySeconds.regions.map((item, i) => i === index ? { ...item, pinLeft: e.target.value } : item) } })} />
          </div>
        ))}
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">Hotéis recomendados</span>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ thirtySeconds: { ...value.thirtySeconds, hotels: [...value.thirtySeconds.hotels, { id: '', name: '', neighborhood: '', address: '', note: '', image: '', imageIllustrative: true, color: '', pinTop: '', pinLeft: '' }] } })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar hotel
          </Button>
        </div>
        {value.thirtySeconds.hotels.map((hotel, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextInput label="Nome do hotel" value={hotel.name} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, name: e.target.value } : item) } })} />
            <TextInput label="Bairro" value={hotel.neighborhood} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, neighborhood: e.target.value } : item) } })} />
            <TextInput label="Endereço" value={hotel.address} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, address: e.target.value } : item) } })} />
            <TextInput label="Nota" value={hotel.note} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, note: e.target.value } : item) } })} />
            <TextInput label="Imagem" value={hotel.image} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, image: e.target.value } : item) } })} />
            <TextInput label="Pin topo" value={hotel.pinTop} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, pinTop: e.target.value } : item) } })} />
            <TextInput label="Pin esquerda" value={hotel.pinLeft} disabled={disabled} onChange={(e) => update({ thirtySeconds: { ...value.thirtySeconds, hotels: value.thirtySeconds.hotels.map((item, i) => i === index ? { ...item, pinLeft: e.target.value } : item) } })} />
          </div>
        ))}
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-700">Principais atrações no mapa</span>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ attractionPins: [...value.attractionPins, { name: '', top: '', left: '' }] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar pin
          </Button>
        </div>
        {value.attractionPins.map((pin, index) => (
          <div key={index} className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <TextInput label="Atração" value={pin.name} disabled={disabled} onChange={(e) => update({ attractionPins: value.attractionPins.map((item, i) => i === index ? { ...item, name: e.target.value } : item) })} />
            <TextInput label="Pin topo" value={pin.top} disabled={disabled} onChange={(e) => update({ attractionPins: value.attractionPins.map((item, i) => i === index ? { ...item, top: e.target.value } : item) })} />
            <TextInput label="Pin esquerda" value={pin.left} disabled={disabled} onChange={(e) => update({ attractionPins: value.attractionPins.map((item, i) => i === index ? { ...item, left: e.target.value } : item) })} />
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Perguntas frequentes</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ faqs: [...value.faqs, { q: '', a: '' }] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar pergunta
          </Button>
        </div>
        {value.faqs.map((faq, index) => (
          <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextInput label="Pergunta" value={faq.q} disabled={disabled} onChange={(e) => update({ faqs: value.faqs.map((item, i) => i === index ? { ...item, q: e.target.value } : item) })} />
            <TextInput label="Resposta" value={faq.a} disabled={disabled} onChange={(e) => update({ faqs: value.faqs.map((item, i) => i === index ? { ...item, a: e.target.value } : item) })} />
          </div>
        ))}
      </section>
      <Input type="hidden" value={value.id} readOnly />
    </div>
  );
}
