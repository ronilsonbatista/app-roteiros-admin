'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Map,
  Plus,
  RefreshCw,
  Edit,
  Trash2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/admin/page-header';
import { FilterBar } from '@/components/admin/filter-bar';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';
import {
  deleteBlogItinerary,
  listBlogItineraries,
  publishBlogItinerary,
  BlogItinerary,
  EXPECTED_CORE_BLOG_ITINERARY_ROUTES,
  SITE_DESTINATION_SLUGS,
} from '@/services/blog-itineraries.service';
import { extractApiError } from '@/lib/blog-itinerary';

export default function BlogItinerariesPage() {
  const router = useRouter();
  const [items, setItems] = useState<BlogItinerary[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('');

  const fetchItems = useCallback(async (pageToLoad = 1) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listBlogItineraries({
        page: pageToLoad,
        limit: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        destinationSlug: destinationFilter || undefined,
      });
      setItems(res.data);
      setMeta(res.meta);
    } catch (err) {
      const apiError = extractApiError(err, 'Não foi possível carregar os roteiros do blog no Core.');
      setItems([]);
      setError(
        apiError.status === 404
          ? 'O Core ainda não publicou as rotas de roteiros do blog. O cadastro chama o Core e não grava o conteúdo só no site.'
          : apiError.message,
      );
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter, destinationFilter]);

  useEffect(() => {
    fetchItems(1);
  }, [fetchItems]);

  const handlePublish = async (id: string) => {
    if (!confirm('Publicar este roteiro no blog do site?')) return;
    try {
      await publishBlogItinerary(id);
      await fetchItems(meta.page);
    } catch (err) {
      alert(extractApiError(err, 'Erro ao publicar o roteiro.').message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este roteiro do blog?')) return;
    try {
      await deleteBlogItinerary(id);
      await fetchItems(meta.page);
    } catch (err) {
      alert(extractApiError(err, 'Erro ao excluir o roteiro.').message);
    }
  };

  const hasActiveFilters = Boolean(search.trim() || statusFilter || destinationFilter);

  return (
    <div className="space-y-6">
      <PageHeader
        category="CONTEÚDO & CMS"
        title="Roteiros do blog"
        subtitle="Cadastre os roteiros com as mesmas informações que o site público mostra hoje. A gravação passa pelo Core."
        breadcrumbs={[
          { label: 'Conteúdo', href: '/blog' },
          { label: 'Blog & CMS', href: '/blog' },
          { label: 'Roteiros do blog' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchItems(meta.page)}
              disabled={isLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={() => router.push('/blog/itineraries/new')}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Novo roteiro
            </Button>
          </div>
        }
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar por título, slug ou descrição..."
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => {
          setSearch('');
          setStatusFilter('');
          setDestinationFilter('');
        }}
      >
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg text-slate-700"
        >
          <option value="">Todos os status</option>
          <option value="DRAFT">Rascunho</option>
          <option value="REVIEW">Em revisão</option>
          <option value="SCHEDULED">Agendado</option>
          <option value="PUBLISHED">Publicado</option>
          <option value="ARCHIVED">Arquivado</option>
        </select>
        <select
          value={destinationFilter}
          onChange={(e) => setDestinationFilter(e.target.value)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg text-slate-700"
        >
          <option value="">Todos os destinos</option>
          {SITE_DESTINATION_SLUGS.map((slug) => (
            <option key={slug} value={slug}>{slug}</option>
          ))}
        </select>
      </FilterBar>

      {error && (
        <Card className="p-4 border-amber-200 bg-amber-50 text-xs text-amber-900 space-y-2">
          <p className="font-semibold">{error}</p>
          <p>Rotas esperadas no Core:</p>
          <ul className="font-mono text-[11px] space-y-0.5">
            {EXPECTED_CORE_BLOG_ITINERARY_ROUTES.map((route) => (
              <li key={route}>{route}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
              <tr>
                <th className="px-4 py-3">Roteiro</th>
                <th className="px-4 py-3">Destino</th>
                <th className="px-4 py-3">Duração</th>
                <th className="px-4 py-3">Dias</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
                    Carregando roteiros do blog...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-0">
                    <EmptyState
                      icon={Map}
                      title="Nenhum roteiro encontrado"
                      description="Cadastre o primeiro roteiro do blog com título, destino, duração e programação diária."
                      action={{ label: 'Novo roteiro', onClick: () => router.push('/blog/itineraries/new') }}
                    />
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500 font-mono">/{item.slug}</div>
                      <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">{item.desc}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">{item.destinationSlug}</td>
                    <td className="px-4 py-3">{item.duration} {item.duration === 1 ? 'dia' : 'dias'}</td>
                    <td className="px-4 py-3">{item.days.length}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {item.status !== 'PUBLISHED' && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handlePublish(item.id)}
                            className="text-xs h-7 px-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                            Publicar
                          </Button>
                        )}
                        <Link href={`/blog/itineraries/${item.id}`} aria-label={`Editar ${item.title}`}>
                          <Button variant="outline" size="sm" className="text-xs h-7 px-2 border-slate-200 text-slate-700" title="Editar roteiro">
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(item.id)}
                          className="text-xs h-7 px-2 text-rose-600 hover:bg-rose-50"
                          title="Excluir roteiro"
                          aria-label={`Excluir ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/40 text-xs text-slate-600">
          <div>
            Mostrando <b>{items.length}</b> de <b>{meta.total}</b> registros (Página {meta.page} de {meta.totalPages || 1})
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page <= 1 || isLoading}
              onClick={() => fetchItems(meta.page - 1)}
              className="h-7 text-xs px-2.5 bg-white border-slate-200 text-slate-700"
            >
              <ChevronLeft className="w-3.5 h-3.5 mr-1" />
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={meta.page >= meta.totalPages || isLoading}
              onClick={() => fetchItems(meta.page + 1)}
              className="h-7 text-xs px-2.5 bg-white border-slate-200 text-slate-700"
            >
              Próxima
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
