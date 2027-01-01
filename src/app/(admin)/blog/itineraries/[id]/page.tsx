'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/admin/page-header';
import { BlogItineraryEditor } from '@/components/admin/blog-itinerary-editor';
import {
  getBlogItinerary,
  publishBlogItinerary,
  updateBlogItinerary,
} from '@/services/blog-itineraries.service';
import {
  BlogItineraryPayload,
  createEmptyBlogItineraryForm,
  extractApiError,
  validateBlogItinerary,
} from '@/lib/blog-itinerary';

export default function EditBlogItineraryPage() {
  const params = useParams();
  const router = useRouter();
  const itineraryId = params.id as string;
  const [form, setForm] = useState<BlogItineraryPayload>(createEmptyBlogItineraryForm(1));
  const [status, setStatus] = useState<string>('DRAFT');
  const [errors, setErrors] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      try {
        const item = await getBlogItinerary(itineraryId);
        if (cancelled) return;
        setForm({
          slug: item.slug,
          destinationSlug: item.destinationSlug,
          title: item.title,
          desc: item.desc,
          duration: item.duration,
          days: item.days,
          status: item.status,
        });
        setStatus(item.status);
        setErrors([]);
      } catch (err) {
        if (cancelled) return;
        const apiError = extractApiError(err, 'Não foi possível carregar o roteiro no Core.');
        setErrors([
          apiError.status === 404
            ? 'O Core ainda não publicou GET /admin/blog/itineraries/:id.'
            : apiError.message,
        ]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [itineraryId]);

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validateBlogItinerary(form);
    setErrors(nextErrors);
    if (nextErrors.length) return;

    setIsSaving(true);
    try {
      const updated = await updateBlogItinerary(itineraryId, form);
      setStatus(updated.status);
      setForm({
        slug: updated.slug,
        destinationSlug: updated.destinationSlug,
        title: updated.title,
        desc: updated.desc,
        duration: updated.duration,
        days: updated.days,
        status: updated.status,
      });
    } catch (err) {
      setErrors([extractApiError(err, 'Erro ao atualizar o roteiro no Core.').message]);
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!confirm('Publicar este roteiro no blog do site?')) return;
    try {
      const published = await publishBlogItinerary(itineraryId);
      setStatus(published.status);
      setForm((current) => ({ ...current, status: published.status }));
    } catch (err) {
      setErrors([extractApiError(err, 'Erro ao publicar o roteiro.').message]);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category="CONTEÚDO & CMS"
        title="Editar roteiro do blog"
        subtitle="Atualize as informações que o site público mostra: título, descrição, duração e programação."
        breadcrumbs={[
          { label: 'Conteúdo', href: '/blog' },
          { label: 'Roteiros do blog', href: '/blog/itineraries' },
          { label: 'Editar roteiro' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/blog/itineraries">
              <Button variant="outline" size="sm" className="text-xs h-9">
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                Voltar
              </Button>
            </Link>
            {status !== 'PUBLISHED' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePublish}
                className="text-xs h-9 border-emerald-200 text-emerald-700"
              >
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                Publicar
              </Button>
            )}
          </div>
        }
      />

      <Card className="p-5 bg-white border border-slate-200/90 rounded-xl">
        {isLoading ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
            Carregando roteiro...
          </div>
        ) : (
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
              <Button type="button" variant="outline" className="text-xs h-9" onClick={() => router.push('/blog/itineraries')}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving} className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-5 font-semibold">
                {isSaving ? 'Salvando no Core...' : 'Salvar alterações'}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
