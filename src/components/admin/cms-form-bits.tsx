'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold text-slate-700">{children}</span>;
}

export function TextInput(props: React.ComponentProps<typeof Input> & { label: string }) {
  const { label, className, ...rest } = props;
  return (
    <label className="space-y-1 block">
      <FieldLabel>{label}</FieldLabel>
      <Input {...rest} className={`text-xs h-9 bg-slate-50 ${className || ''}`} />
    </label>
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const { label, className, ...rest } = props;
  return (
    <label className="space-y-1 block">
      <FieldLabel>{label}</FieldLabel>
      <textarea
        {...rest}
        className={`w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] ${className || ''}`}
      />
    </label>
  );
}

export function StringListEditor({
  label,
  values,
  onChange,
  disabled,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const items = values.length ? values : [''];
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <FieldLabel>{label}</FieldLabel>
        <Button type="button" variant="outline" size="sm" disabled={disabled} className="text-xs h-7" onClick={() => onChange([...items, ''])}>
          <Plus className="w-3.5 h-3.5 mr-1" />
          Adicionar
        </Button>
      </div>
      {items.map((value, index) => (
        <div key={index} className="flex gap-2">
          <Input
            value={value}
            disabled={disabled}
            placeholder={placeholder}
            onChange={(e) => onChange(items.map((item, itemIndex) => (itemIndex === index ? e.target.value : item)))}
            className="text-xs h-9 bg-slate-50"
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled || items.length === 1}
            className="h-9 px-2 text-rose-600"
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}
