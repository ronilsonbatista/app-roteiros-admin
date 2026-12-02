'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Megaphone,
  Plus,
  Send,
  Play,
  Mail,
  ShieldAlert,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/admin/page-header';
import { FilterBar } from '@/components/admin/filter-bar';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';
import {
  listCampaigns,
  createCampaign,
  dryRunCampaign,
  sendTestEmail,
  scheduleOrSendCampaign,
  cancelCampaign,
  Campaign,
  CampaignDryRunResult,
  listSegments,
  listTemplates,
  Segment,
  EmailTemplate,
} from '@/services/marketing.service';

export default function MarketingCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('');

  // New Campaign Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newPreheader, setNewPreheader] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newSegmentId, setNewSegmentId] = useState('');
  const [newTemplateId, setNewTemplateId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dry Run Modal State
  const [dryRunResult, setDryRunResult] = useState<CampaignDryRunResult | null>(null);
  const [isDryRunning, setIsDryRunning] = useState(false);

  // Send Test Modal State
  const [testCampaignId, setTestCampaignId] = useState<string | null>(null);
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  const fetchCampaigns = useCallback(async () => {
    setIsLoading(true);
    try {
      const [cRes, sRes, tRes] = await Promise.all([
        listCampaigns({ page: 1, limit: 50 }),
        listSegments(),
        listTemplates(),
      ]);
      const allCampaigns = cRes.data || [];
      setCampaigns(
        filterStatus
          ? allCampaigns.filter((c) => c.status === filterStatus)
          : allCampaigns,
      );
      setSegments(sRes);
      setTemplates(tRes);
    } catch (err) {
      console.error('Failed to load campaigns', err);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleSelectTemplate = (templateId: string) => {
    setNewTemplateId(templateId);
    const tpl = templates.find((t) => t.id === templateId);
    if (tpl) {
      if (!newSubject) setNewSubject(tpl.subject);
      if (!newPreheader && tpl.preheader) setNewPreheader(tpl.preheader);
      if (!newContent) setNewContent(tpl.content);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSubject.trim() || !newContent.trim()) {
      alert('Por favor, preencha Nome, Assunto e Conteúdo da campanha.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createCampaign({
        name: newName.trim(),
        subject: newSubject.trim(),
        preheader: newPreheader.trim() || undefined,
        content: newContent.trim(),
        segmentId: newSegmentId || undefined,
        templateId: newTemplateId || undefined,
      });

      setIsCreateModalOpen(false);
      setNewName('');
      setNewSubject('');
      setNewPreheader('');
      setNewContent('');
      setNewSegmentId('');
      setNewTemplateId('');
      await fetchCampaigns();
    } catch (err: any) {
      console.error('Failed to create campaign', err);
      alert(err.response?.data?.message || 'Erro ao criar campanha.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDryRun = async (id: string) => {
    setIsDryRunning(true);
    setDryRunResult(null);
    try {
      const res = await dryRunCampaign(id);
      setDryRunResult(res);
    } catch (err) {
      console.error('Dry run failed', err);
      alert('Erro ao executar simulação de audiência.');
    } finally {
      setIsDryRunning(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testCampaignId || !testEmailAddress.trim()) return;

    setIsSendingTest(true);
    try {
      await sendTestEmail(testCampaignId, testEmailAddress.trim());
      alert(`E-mail de teste enviado com sucesso para ${testEmailAddress}!`);
      setTestCampaignId(null);
      setTestEmailAddress('');
    } catch (err: any) {
      console.error('Send test email failed', err);
      alert(err.response?.data?.message || 'Erro ao enviar e-mail de teste.');
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleTriggerSend = async (id: string) => {
    if (!confirm('Deseja iniciar o envio / agendamento desta campanha?')) return;
    try {
      await scheduleOrSendCampaign(id);
      await fetchCampaigns();
    } catch (err: any) {
      console.error('Trigger send failed', err);
      alert(err.response?.data?.message || 'Erro ao processar disparo.');
    }
  };

  const handleCancelCampaign = async (id: string) => {
    if (!confirm('Deseja cancelar esta campanha?')) return;
    try {
      await cancelCampaign(id);
      await fetchCampaigns();
    } catch (err) {
      console.error('Cancel campaign failed', err);
      alert('Erro ao cancelar campanha.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category="MARKETING & REMARKETING"
        title="Campanhas de E-mail & Engajamento"
        subtitle="Ferramenta de Growth: crie campanhas, teste templates, simule audiência (Dry-Run) e acompanhe disparos"
        breadcrumbs={[
          { label: 'Marketing', href: '/marketing' },
          { label: 'Campanhas' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchCampaigns}
              disabled={isLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs font-semibold h-9 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Nova Campanha
            </Button>
          </div>
        }
      />

      {/* Production Safety Banner */}
      <div className="p-3 bg-[#001F5B]/5 border border-[#001F5B]/15 rounded-xl flex items-center justify-between text-xs text-slate-700">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-md bg-[#001F5B] text-white shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-slate-900">Trava de Segurança de Produção: </span>
            <span className="text-slate-600">
              <code className="bg-slate-200/80 text-slate-800 px-1 py-0.5 rounded font-mono font-bold">MARKETING_EMAIL_ENABLED=false</code>.
              Nenhum e-mail de lote é disparado em produção sem liberação prévia do servidor. Use os botões de <b>Simulação (Dry-Run)</b> e <b>Envio de Teste</b> com segurança.
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2">
        <Link href="/marketing" className="px-3 py-1.5 rounded-lg bg-[#001F5B] text-white text-xs font-semibold">
          Campanhas ({campaigns.length})
        </Link>
        <Link href="/marketing/templates" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-slate-600 hover:bg-slate-50 text-xs font-medium">
          Templates de E-mail ({templates.length})
        </Link>
        <Link href="/marketing/segments" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-slate-600 hover:bg-slate-50 text-xs font-medium">
          Segmentos de Audiência ({segments.length})
        </Link>
      </div>

      {/* Filter Bar */}
      <FilterBar
        hasActiveFilters={Boolean(filterStatus)}
        onResetFilters={() => setFilterStatus('')}
      >
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-9 px-3 text-xs bg-slate-50/70 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#001F5B] text-slate-700"
        >
          <option value="">Todos os Status de Campanha</option>
          <option value="DRAFT">DRAFT (Rascunho)</option>
          <option value="SCHEDULED">SCHEDULED (Agendado)</option>
          <option value="PROCESSING">PROCESSING (Em Processamento)</option>
          <option value="SENT">SENT (Enviado)</option>
          <option value="PARTIALLY_SENT">PARTIALLY_SENT (Envio Parcial)</option>
          <option value="FAILED">FAILED (Falhou)</option>
          <option value="CANCELLED">CANCELLED (Cancelado)</option>
        </select>
      </FilterBar>

      {/* Campaigns Table */}
      <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
              <tr>
                <th className="px-4 py-3">Nome / Assunto</th>
                <th className="px-4 py-3">Segmento Alvo</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center">Audiência (Alvo)</th>
                <th className="px-4 py-3 text-center">Enviados</th>
                <th className="px-4 py-3">Criada em</th>
                <th className="px-4 py-3 text-right">Ações de Operação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
                    Carregando módulo de marketing...
                  </td>
                </tr>
              ) : campaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-0">
                    <EmptyState
                      icon={Megaphone}
                      title="Nenhuma campanha encontrada"
                      description="Crie a primeira campanha de marketing ou ajuste o filtro de status."
                      action={{ label: 'Nova Campanha', onClick: () => setIsCreateModalOpen(true) }}
                    />
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500 italic">&quot;{c.subject}&quot;</div>
                    </td>

                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200">
                        {c.segment?.name || 'Toda a Base LGPD'}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>

                    <td className="px-4 py-3 text-center font-bold text-slate-900 font-sans">
                      {c.totalAudience || 0}
                    </td>

                    <td className="px-4 py-3 text-center font-bold text-emerald-700 font-sans">
                      {c.sentCount || 0}
                    </td>

                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {new Date(c.createdAt).toLocaleDateString('pt-BR')}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDryRun(c.id)}
                          disabled={isDryRunning}
                          className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100"
                          title="Simulação Dry-Run de Audiência"
                        >
                          <Play className="w-3.5 h-3.5 mr-1 text-[#FF6A00]" />
                          Dry-Run
                        </Button>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setTestCampaignId(c.id)}
                          className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100"
                          title="Enviar E-mail de Teste"
                        >
                          <Mail className="w-3.5 h-3.5 mr-1 text-[#001F5B]" />
                          Teste
                        </Button>

                        {c.status === 'DRAFT' && (
                          <Button
                            size="sm"
                            onClick={() => handleTriggerSend(c.id)}
                            className="bg-[#001F5B] hover:bg-[#FF6A00] text-white text-xs h-7 px-2.5 font-semibold cursor-pointer"
                          >
                            <Send className="w-3 h-3 mr-1" />
                            Disparar
                          </Button>
                        )}

                        {c.status === 'SCHEDULED' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCancelCampaign(c.id)}
                            className="text-xs h-7 px-2 text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="w-3.5 h-3.5 mr-1" />
                            Cancelar
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal: Create Campaign */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleCreateCampaign}
            className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 space-y-4 animate-fade-in text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Nova Campanha de E-mail</h3>
              <p className="text-xs text-slate-500">
                Use variáveis como <code className="font-mono">{'{{name}}'}</code>, <code className="font-mono">{'{{destination}}'}</code> e <code className="font-mono">{'{{ctaUrl}}'}</code>.
              </p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Nome da Campanha *</label>
              <Input
                type="text"
                placeholder="Ex: Remarketing Destinos Europa"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Segmento Alvo</label>
                <select
                  value={newSegmentId}
                  onChange={(e) => setNewSegmentId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="">Toda a base LGPD (opt-in)</option>
                  {segments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.cachedCount})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Template Base (Opcional)</label>
                <select
                  value={newTemplateId}
                  onChange={(e) => handleSelectTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="">Sem template</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Assunto do E-mail *</label>
              <Input
                type="text"
                placeholder="Ex: Olá {{name}}, seu roteiro para {{destination}} espera por você"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                required
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Preheader (Opcional)</label>
              <Input
                type="text"
                placeholder="Texto complementar de pré-visualização na caixa de entrada"
                value={newPreheader}
                onChange={(e) => setNewPreheader(e.target.value)}
                className="text-xs h-9 bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Conteúdo HTML *</label>
              <textarea
                rows={7}
                placeholder="Escreva o HTML da campanha..."
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                required
                className="w-full p-2.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} className="text-xs h-8">
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-[#001F5B] text-white text-xs h-8 px-4 font-semibold">
                {isSubmitting ? 'Criando...' : 'Criar Campanha'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Dry Run Result */}
      {dryRunResult && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Play className="w-4 h-4 text-[#FF6A00]" />
                Resultado da Simulação (Dry-Run)
              </h3>
              <Button variant="ghost" size="sm" onClick={() => setDryRunResult(null)} className="h-7 text-xs">
                Fechar
              </Button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-1">
                <p className="font-semibold text-slate-800">
                  Total de Destinatários Elegíveis:{' '}
                  <span className="text-lg font-bold text-[#001F5B]">{dryRunResult.audience?.totalEligible ?? 0}</span>
                </p>
                <p className="text-slate-600">
                  Suprimidos sem consentimento LGPD:{' '}
                  <b>{dryRunResult.audience?.totalSuppressedNoConsent ?? 0}</b>
                </p>
                <p className="text-slate-500">
                  Regra LGPD: Apenas usuários com consentimento ativo de marketing são computados.
                </p>
              </div>

              {dryRunResult.audience?.samples && dryRunResult.audience.samples.length > 0 && (
                <div>
                  <span className="font-bold text-slate-700 block mb-1">Amostra de E-mails Selecionados:</span>
                  <div className="max-h-40 overflow-y-auto p-2 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] space-y-1">
                    {dryRunResult.audience.samples.map((u, idx) => (
                      <div key={u.id || idx} className="truncate">
                        {u.email} ({u.fullName})
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button onClick={() => setDryRunResult(null)} className="bg-[#001F5B] text-white text-xs h-8 px-4 font-semibold">
                Entendido
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Send Test Email */}
      {testCampaignId && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSendTest} className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4 animate-fade-in">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Enviar E-mail de Teste</h3>
              <p className="text-xs text-slate-500">Dispara uma prévia real da campanha para o e-mail informado.</p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">E-mail de Destino do Teste *</label>
              <input
                type="email"
                placeholder="seu.email@roteiros2go.com"
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setTestCampaignId(null)} className="text-xs h-8">
                Cancelar
              </Button>
              <Button type="submit" disabled={isSendingTest} className="bg-[#001F5B] text-white text-xs h-8 px-4 font-semibold">
                {isSendingTest ? 'Enviando...' : 'Enviar E-mail de Teste'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
