'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  BookOpen,
  FlaskConical,
  Plus,
  Trash2,
  RefreshCw,
  Edit,
  Power,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/admin/page-header';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';
import {
  listGuidelines,
  updateGuideline,
  listKnowledgeArticles,
  createKnowledgeArticle,
  updateKnowledgeArticle,
  deleteKnowledgeArticle,
  AIGuideline,
  KnowledgeArticle,
  ContentStatus,
} from '@/services/ai-intelligence.service';

export default function IntelligenceHubPage() {
  const [guidelines, setGuidelines] = useState<AIGuideline[]>([]);
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Guideline Edit Modal State
  const [editingGuideline, setEditingGuideline] = useState<AIGuideline | null>(null);
  const [guidelineContent, setGuidelineContent] = useState('');
  const [guidelineActive, setGuidelineActive] = useState(true);
  const [isSavingGuideline, setIsSavingGuideline] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  // Knowledge Article Modal State (Create & Edit)
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [articleTitle, setArticleTitle] = useState('');
  const [articleSlug, setArticleSlug] = useState('');
  const [articleCategory, setArticleCategory] = useState('DESTINATION');
  const [articleDestination, setArticleDestination] = useState('');
  const [articleSummary, setArticleSummary] = useState('');
  const [articleContent, setArticleContent] = useState('');
  const [articleStatus, setArticleStatus] = useState<ContentStatus>('DRAFT');
  const [isSavingArticle, setIsSavingArticle] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [gRes, aRes] = await Promise.all([
        listGuidelines(),
        listKnowledgeArticles(),
      ]);
      setGuidelines(Array.isArray(gRes) ? gRes : []);
      setArticles(Array.isArray(aRes) ? aRes : []);
    } catch (err) {
      console.error('Failed to load intelligence hub data', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenEditGuideline = (g: AIGuideline) => {
    setEditingGuideline(g);
    setGuidelineContent(g.content);
    setGuidelineActive(g.active);
  };

  const handleSaveGuideline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGuideline) return;
    if (!guidelineContent.trim()) {
      alert('Preencha o conteúdo da diretriz.');
      return;
    }

    setIsSavingGuideline(true);
    try {
      await updateGuideline(editingGuideline.key, {
        content: guidelineContent.trim(),
        active: guidelineActive,
      });
      setEditingGuideline(null);
      await fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao atualizar diretriz.');
    } finally {
      setIsSavingGuideline(false);
    }
  };

  const handleToggleGuidelineActive = async (g: AIGuideline) => {
    setTogglingKey(g.key);
    try {
      await updateGuideline(g.key, {
        content: g.content,
        active: !g.active,
      });
      await fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao alterar status da diretriz.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleOpenCreateArticle = () => {
    setEditingArticleId(null);
    setArticleTitle('');
    setArticleSlug('');
    setArticleCategory('DESTINATION');
    setArticleDestination('');
    setArticleSummary('');
    setArticleContent('');
    setArticleStatus('DRAFT');
    setIsArticleModalOpen(true);
  };

  const handleOpenEditArticle = (a: KnowledgeArticle) => {
    setEditingArticleId(a.id);
    setArticleTitle(a.title);
    setArticleSlug(a.slug || '');
    setArticleCategory(a.category);
    setArticleDestination(a.destination || '');
    setArticleSummary(a.summary || '');
    setArticleContent(a.content);
    setArticleStatus(a.status || 'DRAFT');
    setIsArticleModalOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleTitle.trim() || !articleContent.trim()) {
      alert('Preencha título e conteúdo do artigo de conhecimento.');
      return;
    }

    setIsSavingArticle(true);
    try {
      const payload = {
        title: articleTitle.trim(),
        slug: articleSlug.trim() || undefined,
        category: articleCategory,
        destination: articleDestination.trim() || undefined,
        summary: articleSummary.trim() || undefined,
        content: articleContent.trim(),
        status: articleStatus,
      };

      if (editingArticleId) {
        await updateKnowledgeArticle(editingArticleId, payload);
      } else {
        await createKnowledgeArticle(payload);
      }

      setIsArticleModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao salvar artigo.');
    } finally {
      setIsSavingArticle(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Deseja excluir este artigo da base de conhecimento?')) return;
    try {
      await deleteKnowledgeArticle(id);
      await fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao excluir artigo.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category="INTELIGÊNCIA ARTIFICIAL"
        title="Central de IA, Diretrizes & Conhecimento"
        subtitle="Gerencie as diretrizes editoriais, tom de voz e a base de conhecimento utilizada pelo modelo OpenAI 2GO"
        breadcrumbs={[
          { label: 'Inteligência', href: '/intelligence' },
          { label: 'Central de IA' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={isLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Link href="/intelligence/playground">
              <Button size="sm" className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs transition-colors cursor-pointer">
                <FlaskConical className="w-3.5 h-3.5 mr-1.5" />
                Playground & Simulação
              </Button>
            </Link>
          </div>
        }
      />

      {/* Tabs */}
      <Tabs defaultValue="guidelines" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <TabsList className="bg-white p-1 border border-slate-200/90 rounded-xl shadow-2xs">
            <TabsTrigger value="guidelines" className="text-xs font-semibold px-4 py-1.5">
              Diretrizes de IA ({guidelines.length})
            </TabsTrigger>
            <TabsTrigger value="knowledge" className="text-xs font-semibold px-4 py-1.5">
              Base de Conhecimento ({articles.length})
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={handleOpenCreateArticle}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Novo Artigo de Conhecimento
            </Button>
          </div>
        </div>

        {/* Guidelines Tab */}
        <TabsContent value="guidelines" className="space-y-4">
          {isLoading ? (
            <Card className="p-12 text-center text-slate-400 text-xs bg-white border border-slate-200/90">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
              Carregando diretrizes de IA...
            </Card>
          ) : guidelines.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="Nenhuma diretriz encontrada"
              description="As diretrizes padrão do Core são provisionadas automaticamente."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {guidelines.map((g) => (
                <Card key={g.id} className="p-5 bg-white border border-slate-200/90 shadow-2xs rounded-xl space-y-3 flex flex-col justify-between hover:shadow-xs transition-all">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-mono">
                        {g.key}
                      </span>
                      <StatusBadge status={g.active ? 'ACTIVE' : 'INACTIVE'} />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{g.name}</h3>
                    {g.description && (
                      <p className="text-xs text-slate-500">{g.description}</p>
                    )}
                    <p className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/60 font-mono text-[11px]">
                      {g.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                    <span>Atualizado em {new Date(g.updatedAt).toLocaleDateString('pt-BR')}</span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={togglingKey === g.key}
                        onClick={() => handleToggleGuidelineActive(g)}
                        className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100"
                      >
                        <Power className="w-3 h-3 mr-1" />
                        {g.active ? 'Desativar' : 'Ativar'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditGuideline(g)}
                        className="text-xs h-7 px-2 border-[#001F5B]/30 text-[#001F5B] hover:bg-[#001F5B] hover:text-white"
                      >
                        <Edit className="w-3 h-3 mr-1" />
                        Editar
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Knowledge Articles Tab */}
        <TabsContent value="knowledge" className="space-y-4">
          {isLoading ? (
            <Card className="p-12 text-center text-slate-400 text-xs bg-white border border-slate-200/90">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
              Carregando base de conhecimento...
            </Card>
          ) : articles.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="Nenhum artigo de conhecimento"
              description="Cadastre informações locais de destinos para alimentar o contexto do modelo."
              action={{ label: 'Novo Artigo de Conhecimento', onClick: handleOpenCreateArticle }}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {articles.map((a) => (
                <Card key={a.id} className="p-5 bg-white border border-slate-200/90 shadow-2xs rounded-xl space-y-3 flex flex-col justify-between hover:shadow-xs transition-all">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-0.5 rounded font-mono">
                        {a.category} {a.destination ? `• ${a.destination}` : ''}
                      </span>
                      <StatusBadge status={a.status || 'DRAFT'} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{a.title}</h3>
                      <p className="text-[10px] text-slate-400 font-mono">
                        /{a.slug} • v{a.version}
                      </p>
                    </div>
                    {a.summary && (
                      <p className="text-xs text-slate-700 font-medium">{a.summary}</p>
                    )}
                    <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                      {a.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                    <span>Atualizado em {new Date(a.updatedAt || a.createdAt).toLocaleDateString('pt-BR')}</span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenEditArticle(a)}
                        className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100"
                      >
                        <Edit className="w-3.5 h-3.5 mr-1" />
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteArticle(a.id)}
                        className="text-xs h-7 text-rose-600 hover:bg-rose-50 px-2"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        Excluir
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal: Edit Guideline */}
      {editingGuideline && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveGuideline} className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-fade-in text-xs">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">Editar Diretriz: {editingGuideline.name}</h3>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  {editingGuideline.key}
                </span>
              </div>
              {editingGuideline.description && (
                <p className="text-xs text-slate-500 mt-1">{editingGuideline.description}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Conteúdo / Prompt da Diretriz *</label>
              <textarea
                rows={6}
                placeholder="Escreva a instrução exata para o modelo..."
                value={guidelineContent}
                onChange={(e) => setGuidelineContent(e.target.value)}
                required
                className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={guidelineActive}
                onChange={(e) => setGuidelineActive(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-[#001F5B]"
              />
              Diretriz ativa na plataforma
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setEditingGuideline(null)} className="text-xs h-8">
                Cancelar
              </Button>
              <Button type="submit" disabled={isSavingGuideline} className="bg-[#001F5B] text-white text-xs h-8 px-4 font-semibold">
                {isSavingGuideline ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Knowledge Article (Create / Edit) */}
      {isArticleModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSaveArticle} className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-fade-in text-xs max-h-[90vh] overflow-y-auto">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingArticleId ? 'Editar Artigo de Conhecimento' : 'Novo Artigo de Conhecimento'}
              </h3>
              <p className="text-xs text-slate-500">
                Adicione fatos locais e recomendações para a base editorial da plataforma.
              </p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Título do Artigo *</label>
              <Input
                type="text"
                placeholder="Ex: Segredos Gastronômicos de Roma"
                value={articleTitle}
                onChange={(e) => setArticleTitle(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Slug (Opcional)</label>
                <Input
                  type="text"
                  placeholder="segredos-gastronomicos-roma"
                  value={articleSlug}
                  onChange={(e) => setArticleSlug(e.target.value)}
                  className="text-xs h-9 bg-slate-50 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Status</label>
                <select
                  value={articleStatus}
                  onChange={(e) => setArticleStatus(e.target.value as ContentStatus)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="DRAFT">Rascunho (DRAFT)</option>
                  <option value="REVIEW">Em Revisão (REVIEW)</option>
                  <option value="SCHEDULED">Agendado (SCHEDULED)</option>
                  <option value="PUBLISHED">Publicado (PUBLISHED)</option>
                  <option value="ARCHIVED">Arquivado (ARCHIVED)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Categoria *</label>
                <select
                  value={articleCategory}
                  onChange={(e) => setArticleCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="DESTINATION">Destino</option>
                  <option value="SAFETY">Segurança</option>
                  <option value="GASTRONOMY">Gastronomia</option>
                  <option value="TRANSPORT">Transporte</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Destino (Opcional)</label>
                <Input
                  type="text"
                  placeholder="Ex: Roma"
                  value={articleDestination}
                  onChange={(e) => setArticleDestination(e.target.value)}
                  className="text-xs h-9 bg-slate-50"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Resumo (Opcional)</label>
              <Input
                type="text"
                placeholder="Breve resumo do conhecimento..."
                value={articleSummary}
                onChange={(e) => setArticleSummary(e.target.value)}
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Conteúdo de Conhecimento *</label>
              <textarea
                rows={5}
                placeholder="Fatos, dicas de transporte, regras de ouro do destino..."
                value={articleContent}
                onChange={(e) => setArticleContent(e.target.value)}
                required
                className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsArticleModalOpen(false)} className="text-xs h-8">
                Cancelar
              </Button>
              <Button type="submit" disabled={isSavingArticle} className="bg-[#001F5B] text-white text-xs h-8 px-4 font-semibold">
                {isSavingArticle ? 'Salvando...' : editingArticleId ? 'Salvar Alterações' : 'Salvar Artigo'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
