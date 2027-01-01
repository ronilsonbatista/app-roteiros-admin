'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/admin/page-header';
import { BlogItineraryEditor } from '@/components/admin/blog-itinerary-editor';
import { createBlogItinerary } from '@/services/blog-itineraries.service';
import {
  BlogItineraryPayload,
  createEmptyBlogItineraryForm,
  extractApiError,
  validateBlogItinerary,
} from '@/lib/blog-itinerary';

export default function NewBlogItineraryPage() {
  const router = useRouter();
  const [form, setForm] = useState<BlogItineraryPayload>(createEmptyBlogItineraryForm(3));
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateBlogItinerary(form);
    setErrors(nextErrors);
    if (nextErrors.length) return;

    setIsSaving(true);
    try {
      const created = await createBlogItinerary(form);
      router.push(created.id ? `/blog/itineraries/${created.id}` : '/blog/itineraries');
    } catch (err) {
      const apiError = extractApiError(err, 'Erro ao salvar o roteiro no Core.');
      setErrors([
        apiError.status === 404
          ? 'O Core ainda não publicou POST /admin/blog/itineraries. O cadastro não grava o roteiro só no site.'
          : apiError.message,
      ]);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category="CONTEÚDO & CMS"
        title="Novo roteiro do blog"
        subtitle="Preencha título, destino, descrição, duração e a programação diária que o site exibe."
        breadcrumbs={[
          { label: 'Conteúdo', href: '/blog' },
          { label: 'Roteiros do blog', href: '/blog/itineraries' },
          { label: 'Novo roteiro' },
        ]}
        actions={
          <Link href="/blog/itineraries">
            <Button variant="outline" size="sm" className="text-xs h-9">
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
              Voltar
            </Button>
          </Link>
        }
      />

      <Card className="p-5 bg-white border border-slate-200/90 rounded-xl">
        <form onSubmit={handleSave} className="space-y-5">
          {errors.length > 0 && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
              {errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          )}
          <BlogItineraryEditor value={form} onChange={setForm} disabled={isSaving} />
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Link href="/blog/itineraries">
              <Button type="button" variant="outline" className="text-xs h-9">Cancelar</Button>
            </Link>
            <Button type="submit" disabled={isSaving} className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-5 font-semibold">
              {isSaving ? 'Salvando no Core...' : 'Salvar roteiro'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
