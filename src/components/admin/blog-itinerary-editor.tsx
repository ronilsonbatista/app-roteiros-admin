'use client';

import React from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  BlogItineraryPayload,
  BlogItineraryStatus,
  SITE_DESTINATION_SLUGS,
  emptyBlogItineraryDay,
  emptyBlogItineraryEvent,
  slugifyBlogItinerary,
} from '@/lib/blog-itinerary';

interface BlogItineraryEditorProps {
  value: BlogItineraryPayload;
  onChange: (next: BlogItineraryPayload) => void;
  disabled?: boolean;
  slugLocked?: boolean;
}

export function BlogItineraryEditor({ value, onChange, disabled, slugLocked }: BlogItineraryEditorProps) {
  const update = (patch: Partial<BlogItineraryPayload>) => onChange({ ...value, ...patch });

  const updateDay = (dayIndex: number, patch: Partial<BlogItineraryPayload['days'][number]>) => {
    update({
      days: value.days.map((day, index) => (index === dayIndex ? { ...day, ...patch } : day)),
    });
  };

  const updateEvent = (
    dayIndex: number,
    eventIndex: number,
    patch: Partial<BlogItineraryPayload['days'][number]['events'][number]>,
  ) => {
    const day = value.days[dayIndex];
    updateDay(dayIndex, {
      events: day.events.map((event, index) => (index === eventIndex ? { ...event, ...patch } : event)),
    });
  };

  const addDay = () => {
    const days = [...value.days, emptyBlogItineraryDay(value.days.length)];
    update({ days, duration: days.length });
  };

  const removeDay = (dayIndex: number) => {
    const days = value.days
      .filter((_, index) => index !== dayIndex)
      .map((day, index) => ({ ...day, day: day.day.startsWith('Dia ') ? `Dia ${index + 1}` : day.day }));
    update({ days, duration: days.length || 1 });
  };

  const moveDay = (dayIndex: number, direction: -1 | 1) => {
    const target = dayIndex + direction;
    if (target < 0 || target >= value.days.length) return;
    const days = [...value.days];
    const [moved] = days.splice(dayIndex, 1);
    days.splice(target, 0, moved);
    update({
      days: days.map((day, index) => ({
        ...day,
        day: day.day.startsWith('Dia ') ? `Dia ${index + 1}` : day.day,
      })),
    });
  };

  const addEvent = (dayIndex: number) => {
    const day = value.days[dayIndex];
    const lastTime = day.events[day.events.length - 1]?.time || '09:00';
    updateDay(dayIndex, { events: [...day.events, emptyBlogItineraryEvent(lastTime)] });
  };

  const removeEvent = (dayIndex: number, eventIndex: number) => {
    const day = value.days[dayIndex];
    updateDay(dayIndex, { events: day.events.filter((_, index) => index !== eventIndex) });
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="space-y-1 md:col-span-2">
          <span className="font-semibold text-slate-700">Título do roteiro *</span>
          <Input
            value={value.title}
            disabled={disabled}
            placeholder="Ex: Roteiro Paris 3 dias: O Clássico Essencial"
            onChange={(e) => {
              const title = e.target.value;
              if (slugLocked) {
                update({ title });
                return;
              }
              const nextSlug = !value.slug || value.slug === slugifyBlogItinerary(value.title)
                ? slugifyBlogItinerary(title)
                : value.slug;
              update({ title, slug: nextSlug });
            }}
            className="text-xs h-9 bg-slate-50"
          />
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Slug da URL *</span>
          <Input
            value={value.slug || ''}
            disabled={disabled || slugLocked}
            placeholder="paris-3-dias"
            onChange={(e) => update({ slug: e.target.value })}
            className="text-xs h-9 bg-slate-50 font-mono"
          />
        </label>

        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Destino (destinationSlug) *</span>
          <Input
            list="blog-itinerary-destinations"
            value={value.destinationSlug}
            disabled={disabled}
            placeholder="paris"
            onChange={(e) => update({ destinationSlug: e.target.value })}
            className="text-xs h-9 bg-slate-50 font-mono"
          />
          <datalist id="blog-itinerary-destinations">
            {SITE_DESTINATION_SLUGS.map((slug) => (
              <option key={slug} value={slug} />
            ))}
          </datalist>
        </label>
      </div>

      <label className="space-y-1 block">
        <span className="font-semibold text-slate-700">Descrição *</span>
        <textarea
          rows={3}
          disabled={disabled}
          value={value.desc}
          placeholder="Texto de apresentação que o site mostra no roteiro."
          onChange={(e) => update({ desc: e.target.value })}
          className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B]"
        />
      </label>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Duração (dias) *</span>
          <Input
            type="number"
            min={1}
            disabled={disabled}
            value={value.duration}
            onChange={(e) => update({ duration: Number(e.target.value) })}
            className="text-xs h-9 bg-slate-50"
          />
        </label>
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Status</span>
          <select
            disabled={disabled}
            value={value.status || 'DRAFT'}
            onChange={(e) => update({ status: e.target.value as BlogItineraryStatus })}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="DRAFT">Rascunho</option>
            <option value="REVIEW">Em revisão</option>
            <option value="SCHEDULED">Agendado</option>
            <option value="PUBLISHED">Publicado</option>
            <option value="ARCHIVED">Arquivado</option>
          </select>
        </label>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Programação dia a dia</h3>
            <p className="text-[11px] text-slate-500">
              Cada dia mostra o rótulo, o título e os eventos com horário, nome e descrição.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addDay} disabled={disabled} className="text-xs h-8">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Adicionar dia
          </Button>
        </div>

        {value.days.map((day, dayIndex) => (
          <div key={dayIndex} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                {day.day || `Dia ${dayIndex + 1}`}
              </span>
              <div className="flex items-center gap-1">
                <Button type="button" variant="ghost" size="sm" disabled={disabled || dayIndex === 0} onClick={() => moveDay(dayIndex, -1)} className="h-7 px-2">
                  <ArrowUp className="w-3.5 h-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={disabled || dayIndex === value.days.length - 1} onClick={() => moveDay(dayIndex, 1)} className="h-7 px-2">
                  <ArrowDown className="w-3.5 h-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" disabled={disabled || value.days.length === 1} onClick={() => removeDay(dayIndex)} className="h-7 px-2 text-rose-600">
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Rótulo do dia</span>
                <Input
                  value={day.day}
                  disabled={disabled}
                  onChange={(e) => updateDay(dayIndex, { day: e.target.value })}
                  className="text-xs h-9 bg-slate-50"
                />
              </label>
              <label className="space-y-1 md:col-span-2">
                <span className="font-semibold text-slate-700">Título do dia *</span>
                <Input
                  value={day.title}
                  disabled={disabled}
                  placeholder="Ex: Do Louvre à Torre Eiffel"
                  onChange={(e) => updateDay(dayIndex, { title: e.target.value })}
                  className="text-xs h-9 bg-slate-50"
                />
              </label>
            </div>

            <div className="space-y-2">
              {day.events.map((event, eventIndex) => (
                <div key={eventIndex} className="grid grid-cols-1 md:grid-cols-12 gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                  <label className="space-y-1 md:col-span-2">
                    <span className="font-medium text-slate-600">Horário</span>
                    <Input
                      type="time"
                      value={event.time}
                      disabled={disabled}
                      onChange={(e) => updateEvent(dayIndex, eventIndex, { time: e.target.value })}
                      className="text-xs h-9 bg-white font-mono"
                    />
                  </label>
                  <label className="space-y-1 md:col-span-4">
                    <span className="font-medium text-slate-600">Título do evento *</span>
                    <Input
                      value={event.title}
                      disabled={disabled}
                      placeholder="Ex: Visita matinal guiada no Museu do Louvre"
                      onChange={(e) => updateEvent(dayIndex, eventIndex, { title: e.target.value })}
                      className="text-xs h-9 bg-white"
                    />
                  </label>
                  <label className="space-y-1 md:col-span-5">
                    <span className="font-medium text-slate-600">Descrição do evento</span>
                    <Input
                      value={event.desc}
                      disabled={disabled}
                      placeholder="Texto curto exibido no card do evento"
                      onChange={(e) => updateEvent(dayIndex, eventIndex, { desc: e.target.value })}
                      className="text-xs h-9 bg-white"
                    />
                  </label>
                  <div className="md:col-span-1 flex items-end justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={disabled || day.events.length === 1}
                      onClick={() => removeEvent(dayIndex, eventIndex)}
                      className="h-9 px-2 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => addEvent(dayIndex)} className="text-xs h-8">
                <Plus className="w-3.5 h-3.5 mr-1" />
                Adicionar evento
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
