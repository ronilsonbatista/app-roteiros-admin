'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CmsDestination, emptyCmsDestination } from '@/lib/blog-cms-destination';
import { slugifySiteText } from '@/lib/site-blog';
import { StringListEditor, TextArea, TextInput } from '@/components/admin/cms-form-bits';

interface Props {
  value: CmsDestination;
  onChange: (next: CmsDestination) => void;
  disabled?: boolean;
  slugLocked?: boolean;
}

export function BlogCmsDestinationEditor({ value, onChange, disabled, slugLocked }: Props) {
  const update = (patch: Partial<CmsDestination>) => onChange({ ...value, ...patch });

  return (
    <div className="space-y-6 text-xs">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <TextInput
          label="Nome *"
          value={value.name}
          disabled={disabled}
          onChange={(e) => {
            const name = e.target.value;
            update({ name, slug: slugLocked || value.slug ? value.slug : slugifySiteText(name) });
          }}
        />
        <TextInput label="Slug *" value={value.slug} disabled={disabled || slugLocked} className="font-mono" onChange={(e) => update({ slug: e.target.value })} />
        <TextInput label="País *" value={value.country} disabled={disabled} onChange={(e) => update({ country: e.target.value })} />
        <TextInput label="Emoji" value={value.emoji} disabled={disabled} onChange={(e) => update({ emoji: e.target.value })} />
        <TextInput label="Imagem" value={value.image} disabled={disabled} onChange={(e) => update({ image: e.target.value })} />
        <TextInput label="Mapa" value={value.mapImg} disabled={disabled} onChange={(e) => update({ mapImg: e.target.value })} />
        <TextInput label="Melhor época" value={value.bestTime} disabled={disabled} onChange={(e) => update({ bestTime: e.target.value })} />
        <TextInput label="Visto" value={value.visaRequired} disabled={disabled} onChange={(e) => update({ visaRequired: e.target.value })} />
        <TextInput label="Moeda" value={value.currency} disabled={disabled} onChange={(e) => update({ currency: e.target.value })} />
        <TextInput label="Idioma" value={value.language} disabled={disabled} onChange={(e) => update({ language: e.target.value })} />
      </div>
      <TextArea label="Descrição curta *" rows={3} value={value.description} disabled={disabled} onChange={(e) => update({ description: e.target.value })} />
      <TextArea label="Descrição longa" rows={4} value={value.longDescription} disabled={disabled} onChange={(e) => update({ longDescription: e.target.value })} />
      <TextArea label="Clima resumido" rows={2} value={value.weatherInfo} disabled={disabled} onChange={(e) => update({ weatherInfo: e.target.value })} />
      <TextArea label="Clima" rows={3} value={value.clima} disabled={disabled} onChange={(e) => update({ clima: e.target.value })} />
      <StringListEditor label="Dicas locais" values={value.localTips} disabled={disabled} onChange={(localTips) => update({ localTips })} />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Pontos turísticos</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ attractions: [...value.attractions, emptyCmsDestination().attractions[0]] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
          </Button>
        </div>
        {value.attractions.map((attraction, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextInput label="Título" value={attraction.title} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, title: e.target.value } : item) })} />
            <TextInput label="Nota" value={attraction.rating} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, rating: e.target.value } : item) })} />
            <TextInput label="Horário" value={attraction.hours} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, hours: e.target.value } : item) })} />
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <TextInput label="Descrição" value={attraction.desc} disabled={disabled} onChange={(e) => update({ attractions: value.attractions.map((item, i) => i === index ? { ...item, desc: e.target.value } : item) })} />
              </div>
              <Button type="button" variant="ghost" size="sm" disabled={disabled || value.attractions.length === 1} className="h-9 px-2 text-rose-600" onClick={() => update({ attractions: value.attractions.filter((_, i) => i !== index) })}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Restaurantes</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ restaurants: [...value.restaurants, emptyCmsDestination().restaurants[0]] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
          </Button>
        </div>
        {value.restaurants.map((restaurant, index) => (
          <div key={index} className="rounded-xl border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextInput label="Nome" value={restaurant.name} disabled={disabled} onChange={(e) => update({ restaurants: value.restaurants.map((item, i) => i === index ? { ...item, name: e.target.value } : item) })} />
            <TextInput label="Tipo" value={restaurant.type} disabled={disabled} onChange={(e) => update({ restaurants: value.restaurants.map((item, i) => i === index ? { ...item, type: e.target.value } : item) })} />
            <TextInput label="Faixa de preço" value={restaurant.priceRange} disabled={disabled} onChange={(e) => update({ restaurants: value.restaurants.map((item, i) => i === index ? { ...item, priceRange: e.target.value } : item) })} />
            <TextInput label="Descrição" value={restaurant.desc} disabled={disabled} onChange={(e) => update({ restaurants: value.restaurants.map((item, i) => i === index ? { ...item, desc: e.target.value } : item) })} />
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h3 className="font-bold text-slate-900 text-sm">Quanto custa</h3>
        {(['economy', 'comfort', 'luxury'] as const).map((tier) => (
          <div key={tier} className="rounded-xl border border-slate-200 p-3 grid grid-cols-2 md:grid-cols-5 gap-2">
            <p className="col-span-2 md:col-span-5 font-semibold text-slate-700">
              {tier === 'economy' ? 'Mochileiro' : tier === 'comfort' ? 'Conforto' : 'Alto Luxo'}
            </p>
            {(['daily', 'meal', 'ticket', 'transport', 'hotel'] as const).map((field) => (
              <TextInput
                key={field}
                label={field === 'daily' ? 'Diária' : field === 'meal' ? 'Refeição' : field === 'ticket' ? 'Ingresso' : field === 'transport' ? 'Transporte' : 'Hotel'}
                type="number"
                value={value.costs[tier][field]}
                disabled={disabled}
                onChange={(e) => update({
                  costs: {
                    ...value.costs,
                    [tier]: { ...value.costs[tier], [field]: Number(e.target.value) },
                  },
                })}
              />
            ))}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-sm">Perguntas frequentes</h3>
          <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-8" onClick={() => update({ faqs: [...value.faqs, { q: '', a: '' }] })}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
          </Button>
        </div>
        {value.faqs.map((faq, index) => (
          <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <TextInput label="Pergunta" value={faq.q} disabled={disabled} onChange={(e) => update({ faqs: value.faqs.map((item, i) => i === index ? { ...item, q: e.target.value } : item) })} />
            <TextInput label="Resposta" value={faq.a} disabled={disabled} onChange={(e) => update({ faqs: value.faqs.map((item, i) => i === index ? { ...item, a: e.target.value } : item) })} />
          </div>
        ))}
      </section>
    </div>
  );
}
