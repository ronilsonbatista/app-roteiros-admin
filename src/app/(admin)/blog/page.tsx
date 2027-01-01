'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/admin/page-header';
import { EmptyState } from '@/components/admin/empty-state';
import { BlogGuideEditor } from '@/components/admin/blog-guide-editor';
import { BlogDestinationEditor } from '@/components/admin/blog-destination-editor';
import { BlogCmsDestinationEditor } from '@/components/admin/blog-cms-destination-editor';
import { BlogItineraryEditor } from '@/components/admin/blog-itinerary-editor';
import {
  createBlogPost,
  deleteBlogPost,
  listBlogPosts,
  publishBlogPost,
  updateBlogPost,
} from '@/services/blog.service';
import { deleteBlogGuide, listBlogGuides, upsertBlogGuide } from '@/services/blog-guides.service';
import { listCatalogDestinations, upsertCatalogDestination } from '@/services/blog-destinations.service';
import { listCmsDestinations, upsertCmsDestination } from '@/services/blog-cms-destinations.service';
import {
  deleteBlogItinerary,
  listAllBlogItineraries,
  upsertBlogItinerary,
} from '@/services/blog-itineraries.service';
import {
  SITE_BLOG_POST_CATEGORIES,
  SiteBlogPost,
  SiteBlogPostPayload,
  validateBlogPost,
} from '@/lib/blog-post';
import { BlogGuide, emptyBlogGuide, validateBlogGuide } from '@/lib/blog-guide';
import {
  CatalogDestination,
  CatalogSnapshot,
  emptyCatalogDestination,
  validateCatalogDestination,
} from '@/lib/blog-destination';
import { CmsDestination, emptyCmsDestination, validateCmsDestination } from '@/lib/blog-cms-destination';
import {
  BlogItinerary,
  BlogItineraryPayload,
  createEmptyBlogItineraryForm,
  validateBlogItinerary,
} from '@/lib/blog-itinerary';
import { extractApiError } from '@/lib/site-blog';

type Surface = 'posts' | 'guides' | 'destinations' | 'cms' | 'itineraries';

const SURFACES: Array<{ id: Surface; label: string; hint: string }> = [
  { id: 'posts', label: 'Artigos', hint: 'O site mostra título, resumo, data, tempo de leitura, categoria, imagem e conteúdo em /guias/:slug.' },
  { id: 'guides', label: 'Guias', hint: 'O guia público em /guias/:slug usa cidade, subtítulo, atrações, bairros, custos, 30 segundos e FAQs.' },
  { id: 'destinations', label: 'Catálogo', hint: 'A listagem /guias mostra cidade, país, região, tags e a descrição curta do catálogo.' },
  { id: 'cms', label: 'Fichas', hint: 'Quanto custa, o que fazer e melhor época leem nome, textos, atrações, restaurantes, custos e FAQs.' },
  { id: 'itineraries', label: 'Roteiros', hint: 'O roteiro mostra título, descrição, duração e a programação com horário, título e descrição.' },
];

const emptyPost = (): SiteBlogPostPayload => ({
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  readTime: '',
  displayDate: '',
  category: 'Destinos',
  image: '',
  tags: [],
  relatedDestinations: [],
  authorName: 'Equipe 2GO',
  status: 'PUBLISHED',
});

export default function SiteContentAdminPage() {
  const [surface, setSurface] = useState<Surface>('posts');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const [posts, setPosts] = useState<SiteBlogPost[]>([]);
  const [guides, setGuides] = useState<BlogGuide[]>([]);
  const [catalog, setCatalog] = useState<CatalogSnapshot>({
    visibleDestinationIds: [],
    regionOptions: [],
    tagOptions: [],
    destinations: [],
  });
  const [cmsSheets, setCmsSheets] = useState<CmsDestination[]>([]);
  const [itineraries, setItineraries] = useState<BlogItinerary[]>([]);

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [postForm, setPostForm] = useState<SiteBlogPostPayload>(emptyPost());
  const [guideForm, setGuideForm] = useState<BlogGuide>(emptyBlogGuide());
  const [destinationForm, setDestinationForm] = useState<CatalogDestination>(emptyCatalogDestination());
  const [cmsForm, setCmsForm] = useState<CmsDestination>(emptyCmsDestination());
  const [itineraryForm, setItineraryForm] = useState<BlogItineraryPayload>(createEmptyBlogItineraryForm(3));

  const loadSurface = useCallback(async (nextSurface: Surface) => {
    setIsLoading(true);
    setError(null);
    try {
      if (nextSurface === 'posts') {
        const res = await listBlogPosts({ page: 1, limit: 100 });
        setPosts(res.data);
      } else if (nextSurface === 'guides') {
        setGuides(await listBlogGuides());
      } else if (nextSurface === 'destinations') {
        setCatalog(await listCatalogDestinations());
      } else if (nextSurface === 'cms') {
        setCmsSheets(await listCmsDestinations());
      } else {
        setItineraries(await listAllBlogItineraries());
      }
    } catch (err) {
      setError(extractApiError(err, 'Não foi possível ler o conteúdo do site no Core.').message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setEditingKey(null);
    setErrors([]);
    loadSurface(surface);
  }, [surface, loadSurface]);

  const query = search.trim().toLowerCase();
  const currentHint = SURFACES.find((item) => item.id === surface)?.hint;

  const visiblePosts = useMemo(
    () => posts.filter((item) => !query || [item.title, item.slug, item.excerpt, item.category].join(' ').toLowerCase().includes(query)),
    [posts, query],
  );
  const visibleGuides = useMemo(
    () => guides.filter((item) => !query || [item.title, item.city, item.slug, item.country].join(' ').toLowerCase().includes(query)),
    [guides, query],
  );
  const visibleDestinations = useMemo(
    () => catalog.destinations.filter((item) => !query || [item.city, item.country, item.id, item.desc].join(' ').toLowerCase().includes(query)),
    [catalog.destinations, query],
  );
  const visibleCms = useMemo(
    () => cmsSheets.filter((item) => !query || [item.name, item.slug, item.country, item.description].join(' ').toLowerCase().includes(query)),
    [cmsSheets, query],
  );
  const visibleItineraries = useMemo(
    () => itineraries.filter((item) => !query || [item.title, item.slug, item.destinationSlug, item.desc].join(' ').toLowerCase().includes(query)),
    [itineraries, query],
  );

  const startCreate = () => {
    setEditingKey('new');
    setErrors([]);
    setPostForm(emptyPost());
    setGuideForm(emptyBlogGuide());
    setDestinationForm(emptyCatalogDestination());
    setCmsForm(emptyCmsDestination());
    setItineraryForm(createEmptyBlogItineraryForm(3));
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setErrors([]);
    try {
      if (surface === 'posts') {
        const nextErrors = validateBlogPost(postForm);
        if (nextErrors.length) {
          setErrors(nextErrors);
          return;
        }
        if (editingKey && editingKey !== 'new') await updateBlogPost(editingKey, postForm);
        else await createBlogPost(postForm);
      } else if (surface === 'guides') {
        const nextErrors = validateBlogGuide(guideForm);
        if (nextErrors.length) {
          setErrors(nextErrors);
          return;
        }
        await upsertBlogGuide(guideForm);
      } else if (surface === 'destinations') {
        const nextErrors = validateCatalogDestination(destinationForm);
        if (nextErrors.length) {
          setErrors(nextErrors);
          return;
        }
        await upsertCatalogDestination(destinationForm);
      } else if (surface === 'cms') {
        const nextErrors = validateCmsDestination(cmsForm);
        if (nextErrors.length) {
          setErrors(nextErrors);
          return;
        }
        await upsertCmsDestination(cmsForm);
      } else {
        const nextErrors = validateBlogItinerary(itineraryForm);
        if (nextErrors.length) {
          setErrors(nextErrors);
          return;
        }
        await upsertBlogItinerary(itineraryForm);
      }
      setEditingKey(null);
      await loadSurface(surface);
    } catch (err) {
      setErrors([extractApiError(err, 'Erro ao gravar o conteúdo no Core.').message]);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (key: string) => {
    if (!confirm('Excluir este registro do Core?')) return;
    try {
      if (surface === 'posts') await deleteBlogPost(key);
      else if (surface === 'guides') await deleteBlogGuide(key);
      else if (surface === 'itineraries') await deleteBlogItinerary(key);
      await loadSurface(surface);
    } catch (err) {
      alert(extractApiError(err, 'Erro ao excluir o registro.').message);
    }
  };

  const canDelete = surface === 'posts' || surface === 'guides' || surface === 'itineraries';

  return (
    <div className="space-y-6">
      <PageHeader
        category="CONTEÚDO & CMS"
        title="Conteúdo do site"
        subtitle="Cadastre exatamente o que o site público mostra: artigos, guias, catálogo, fichas e roteiros. A gravação passa pelo Core."
        breadcrumbs={[
          { label: 'Conteúdo', href: '/blog' },
          { label: 'Conteúdo do site' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => loadSurface(surface)} disabled={isLoading} className="text-xs h-9">
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
            <Button size="sm" onClick={startCreate} className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9">
              <Plus className="w-4 h-4 mr-1.5" />
              Novo registro
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {SURFACES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSurface(item.id)}
            className={`h-9 px-3 rounded-lg text-xs font-semibold border ${
              surface === item.id
                ? 'bg-[#001F5B] text-white border-[#001F5B]'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="text-xs text-slate-500">{currentHint}</p>

      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar pelo texto que o site mostra..."
        className="text-xs h-9 bg-white max-w-md"
      />

      {error && (
        <Card className="p-4 border-amber-200 bg-amber-50 text-xs text-amber-900">{error}</Card>
      )}

      {editingKey && (
        <Card className="p-5 bg-white border border-slate-200/90 rounded-xl">
          <form onSubmit={handleSave} className="space-y-5">
            {errors.length > 0 && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 space-y-1">
                {errors.map((item) => <p key={item}>{item}</p>)}
              </div>
            )}

            {surface === 'posts' && (
              <div className="space-y-3 text-xs">
                <label className="space-y-1 block">
                  <span className="font-semibold text-slate-700">Título *</span>
                  <Input value={postForm.title} disabled={isSaving} onChange={(e) => setPostForm({ ...postForm, title: e.target.value })} className="text-xs h-9 bg-slate-50" />
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-700">Slug</span>
                    <Input value={postForm.slug || ''} disabled={isSaving} onChange={(e) => setPostForm({ ...postForm, slug: e.target.value })} className="text-xs h-9 bg-slate-50 font-mono" />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-700">Categoria *</span>
                    <Input list="site-post-categories" value={postForm.category} disabled={isSaving} onChange={(e) => setPostForm({ ...postForm, category: e.target.value })} className="text-xs h-9 bg-slate-50" />
                    <datalist id="site-post-categories">
                      {SITE_BLOG_POST_CATEGORIES.map((category) => <option key={category} value={category} />)}
                    </datalist>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-700">Data exibida *</span>
                    <Input value={postForm.displayDate} disabled={isSaving} placeholder="15 Junho 2026" onChange={(e) => setPostForm({ ...postForm, displayDate: e.target.value })} className="text-xs h-9 bg-slate-50" />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-700">Tempo de leitura *</span>
                    <Input value={postForm.readTime} disabled={isSaving} placeholder="4 min" onChange={(e) => setPostForm({ ...postForm, readTime: e.target.value })} className="text-xs h-9 bg-slate-50" />
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-semibold text-slate-700">Resumo *</span>
                  <textarea rows={3} value={postForm.excerpt} disabled={isSaving} onChange={(e) => setPostForm({ ...postForm, excerpt: e.target.value })} className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-slate-700">Imagem *</span>
                  <Input value={postForm.image} disabled={isSaving} placeholder="/assets/greece.png" onChange={(e) => setPostForm({ ...postForm, image: e.target.value })} className="text-xs h-9 bg-slate-50" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-slate-700">Conteúdo *</span>
                  <textarea rows={10} value={postForm.content} disabled={isSaving} onChange={(e) => setPostForm({ ...postForm, content: e.target.value })} className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg" />
                </label>
                <label className="space-y-1 block">
                  <span className="font-semibold text-slate-700">Status</span>
                  <select value={postForm.status || 'DRAFT'} disabled={isSaving} onChange={(e) => setPostForm({ ...postForm, status: e.target.value as SiteBlogPostPayload['status'] })} className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg">
                    <option value="DRAFT">Rascunho</option>
                    <option value="PUBLISHED">Publicado</option>
                    <option value="ARCHIVED">Arquivado</option>
                  </select>
                </label>
              </div>
            )}

            {surface === 'guides' && (
              <BlogGuideEditor value={guideForm} onChange={setGuideForm} disabled={isSaving} slugLocked={editingKey !== 'new'} />
            )}
            {surface === 'destinations' && (
              <BlogDestinationEditor
                value={destinationForm}
                onChange={setDestinationForm}
                disabled={isSaving}
                idLocked={editingKey !== 'new'}
                regionOptions={catalog.regionOptions}
                tagOptions={catalog.tagOptions}
              />
            )}
            {surface === 'cms' && (
              <BlogCmsDestinationEditor value={cmsForm} onChange={setCmsForm} disabled={isSaving} slugLocked={editingKey !== 'new'} />
            )}
            {surface === 'itineraries' && (
              <BlogItineraryEditor value={itineraryForm} onChange={setItineraryForm} disabled={isSaving} slugLocked={editingKey !== 'new'} />
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              {surface === 'posts' && editingKey && editingKey !== 'new' && postForm.status !== 'PUBLISHED' && (
                <Button
                  type="button"
                  variant="outline"
                  className="text-xs h-9"
                  onClick={async () => {
                    try {
                      await publishBlogPost(editingKey);
                      setEditingKey(null);
                      await loadSurface('posts');
                    } catch (err) {
                      setErrors([extractApiError(err, 'Erro ao publicar o artigo.').message]);
                    }
                  }}
                >
                  Publicar artigo
                </Button>
              )}
              <Button type="button" variant="outline" className="text-xs h-9" onClick={() => setEditingKey(null)}>Cancelar</Button>
              <Button type="submit" disabled={isSaving} className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-9 px-5 font-semibold">
                {isSaving ? 'Salvando no Core...' : 'Salvar no Core'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
              <tr>
                <th className="px-4 py-3">Conteúdo</th>
                <th className="px-4 py-3">Identificador</th>
                <th className="px-4 py-3">Detalhe do site</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr><td colSpan={4} className="px-4 py-12 text-center text-slate-400">Carregando conteúdo do Core...</td></tr>
              ) : (
                <>
                  {surface === 'posts' && visiblePosts.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3"><div className="font-semibold">{item.title}</div><div className="text-[11px] text-slate-500">{item.excerpt}</div></td>
                      <td className="px-4 py-3 font-mono text-[11px]">/{item.slug}</td>
                      <td className="px-4 py-3">{item.date} · {item.readTime} · {item.category}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => { setEditingKey(item.id); setPostForm(item); }}>Editar</Button>
                        <Button variant="ghost" size="sm" className="text-xs h-7 text-rose-600" onClick={() => handleDelete(item.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                  {surface === 'guides' && visibleGuides.map((item) => (
                    <tr key={item.slug}>
                      <td className="px-4 py-3"><div className="font-semibold">{item.title || `${item.city}: Guia completo`}</div><div className="text-[11px] text-slate-500">{item.subtitle}</div></td>
                      <td className="px-4 py-3 font-mono text-[11px]">/{item.slug}</td>
                      <td className="px-4 py-3">{item.city} · {item.country}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => { setEditingKey(item.slug); setGuideForm(item); }}>Editar</Button>
                        <Button variant="ghost" size="sm" className="text-xs h-7 text-rose-600" onClick={() => handleDelete(item.slug)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                  {surface === 'destinations' && visibleDestinations.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3"><div className="font-semibold">{item.city}</div><div className="text-[11px] text-slate-500">{item.desc}</div></td>
                      <td className="px-4 py-3 font-mono text-[11px]">{item.id}</td>
                      <td className="px-4 py-3">{item.country} · {item.region}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => { setEditingKey(item.id); setDestinationForm(item); }}>Editar</Button>
                      </td>
                    </tr>
                  ))}
                  {surface === 'cms' && visibleCms.map((item) => (
                    <tr key={item.slug}>
                      <td className="px-4 py-3"><div className="font-semibold">{item.emoji} {item.name}</div><div className="text-[11px] text-slate-500">{item.description}</div></td>
                      <td className="px-4 py-3 font-mono text-[11px]">/{item.slug}</td>
                      <td className="px-4 py-3">{item.country} · {item.bestTime}</td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => { setEditingKey(item.slug); setCmsForm(item); }}>Editar</Button>
                      </td>
                    </tr>
                  ))}
                  {surface === 'itineraries' && visibleItineraries.map((item) => (
                    <tr key={item.slug}>
                      <td className="px-4 py-3"><div className="font-semibold">{item.title}</div><div className="text-[11px] text-slate-500">{item.desc}</div></td>
                      <td className="px-4 py-3 font-mono text-[11px]">/{item.slug}</td>
                      <td className="px-4 py-3">{item.destinationSlug} · {item.duration} dias</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <Button variant="outline" size="sm" className="text-xs h-7" onClick={() => {
                          setEditingKey(item.slug);
                          setItineraryForm({
                            slug: item.slug,
                            destinationSlug: item.destinationSlug,
                            title: item.title,
                            desc: item.desc,
                            duration: item.duration,
                            days: item.days,
                            status: item.status,
                          });
                        }}>Editar</Button>
                        <Button variant="ghost" size="sm" className="text-xs h-7 text-rose-600" onClick={() => handleDelete(item.slug)}><Trash2 className="w-3.5 h-3.5" /></Button>
                      </td>
                    </tr>
                  ))}
                  {!isLoading && (
                    (surface === 'posts' && visiblePosts.length === 0) ||
                    (surface === 'guides' && visibleGuides.length === 0) ||
                    (surface === 'destinations' && visibleDestinations.length === 0) ||
                    (surface === 'cms' && visibleCms.length === 0) ||
                    (surface === 'itineraries' && visibleItineraries.length === 0)
                  ) && (
                    <tr>
                      <td colSpan={4} className="p-0">
                        <EmptyState title="Nenhum registro encontrado" description="Cadastre o conteúdo com os mesmos campos que o site mostra." action={{ label: 'Novo registro', onClick: startCreate }} />
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
        {!canDelete && (
          <p className="px-4 py-3 text-[11px] text-slate-500 border-t border-slate-100">
            O Core mesclado grava catálogo e fichas com PUT. A exclusão dessas duas superfícies não existe nas rotas atuais.
          </p>
        )}
      </Card>
    </div>
  );
}
