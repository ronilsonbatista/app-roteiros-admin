'use client';

import React from 'react';
import { CatalogDestination, CatalogOption } from '@/lib/blog-destination';
import { slugifySiteText } from '@/lib/site-blog';
import { TextArea, TextInput } from '@/components/admin/cms-form-bits';

interface Props {
  value: CatalogDestination;
  onChange: (next: CatalogDestination) => void;
  disabled?: boolean;
  idLocked?: boolean;
  regionOptions?: CatalogOption[];
  tagOptions?: CatalogOption[];
}

export function BlogDestinationEditor({
  value,
  onChange,
  disabled,
  idLocked,
  regionOptions = [],
  tagOptions = [],
}: Props) {
  const update = (patch: Partial<CatalogDestination>) => onChange({ ...value, ...patch });
  const tagsValue = value.tags.join(', ');

  return (
    <div className="space-y-4 text-xs">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <TextInput
          label="Cidade *"
          value={value.city}
          disabled={disabled}
          onChange={(e) => {
            const city = e.target.value;
            const id = idLocked || value.id ? value.id : slugifySiteText(city);
            update({
              city,
              id,
              slug: value.slug || (id ? `como-planejar-viagem-${id}` : ''),
            });
          }}
        />
        <TextInput label="Id *" value={value.id} disabled={disabled || idLocked} className="font-mono" onChange={(e) => update({ id: e.target.value })} />
        <TextInput label="País *" value={value.country} disabled={disabled} onChange={(e) => update({ country: e.target.value })} />
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Região *</span>
          <input
            list="catalog-region-options"
            value={value.region}
            disabled={disabled}
            onChange={(e) => update({ region: e.target.value })}
            className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
          <datalist id="catalog-region-options">
            {regionOptions.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </datalist>
        </label>
        <TextInput label="Slug do guia" value={value.slug} disabled={disabled} className="font-mono" onChange={(e) => update({ slug: e.target.value })} />
        <label className="space-y-1">
          <span className="font-semibold text-slate-700">Status</span>
          <select
            value={value.status}
            disabled={disabled}
            onChange={(e) => update({ status: e.target.value })}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="published">published</option>
            <option value="planned">planned</option>
          </select>
        </label>
        <TextInput label="Lote" value={value.batch} disabled={disabled} onChange={(e) => update({ batch: e.target.value })} />
        <label className="flex items-center gap-2 pt-6">
          <input type="checkbox" checked={value.visible} disabled={disabled} onChange={(e) => update({ visible: e.target.checked })} />
          <span className="font-semibold text-slate-700">Visível no Guia público</span>
        </label>
      </div>
      <TextArea label="Descrição do catálogo *" rows={3} value={value.desc} disabled={disabled} onChange={(e) => update({ desc: e.target.value })} />
      <TextInput
        label="Tags"
        value={tagsValue}
        disabled={disabled}
        placeholder={tagOptions.map((option) => option.id).slice(0, 4).join(', ')}
        onChange={(e) => update({ tags: e.target.value.split(',').map((tag) => tag.trim()).filter(Boolean) })}
      />
    </div>
  );
}
