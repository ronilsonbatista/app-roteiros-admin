'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@/app/(admin)/layout';
import {
  listUsers,
  getUserDetails,
  blockUser,
  unblockUser,
  archiveUser,
  restoreUser,
  changeUserPassword,
  revokeUserSessions,
  getUserTrips,
  getUserTravelProfile,
  updateUser,
  createUser,
  User,
  UserTrip,
  UserTravelProfile,
} from '@/services/users.service';

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/admin/page-header';
import { FilterBar } from '@/components/admin/filter-bar';
import { StatusBadge } from '@/components/admin/status-badge';
import { EmptyState } from '@/components/admin/empty-state';

import {
  UserCheck,
  UserX,
  UserPlus,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Users,
  Phone,
  Archive,
  RotateCcw,
  KeyRound,
} from 'lucide-react';

function UserAvatar({
  user,
  size = 'sm',
  failed,
  onError,
}: {
  user: Pick<User, 'fullName' | 'email' | 'photoUrl'>;
  size?: 'sm' | 'md';
  failed: boolean;
  onError: () => void;
}) {
  const dim = size === 'md' ? 'w-11 h-11 text-sm' : 'w-8 h-8 text-xs';
  const initial = (user.fullName || user.email || 'U').charAt(0).toUpperCase();

  if (user.photoUrl && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.photoUrl}
        alt={user.fullName || user.email}
        onError={onError}
        className={`${dim} rounded-full object-cover border border-slate-200 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} rounded-full bg-[#001F5B]/10 text-[#001F5B] font-bold flex items-center justify-center shrink-0 border border-[#001F5B]/15`}
    >
      {initial}
    </div>
  );
}

export default function UserManagement({ role = 'USER' }: { role?: 'USER' | 'ADMIN' }) {
  const { user: currentUser } = useUser();
  const [users, setUsers] = useState<User[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  // Search state
  const [searchInput, setSearchInput] = useState('');

  // Loading and error states
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Detail sheet state
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedUserTrips, setSelectedUserTrips] = useState<UserTrip[]>([]);
  const [selectedUserTravelProfile, setSelectedUserTravelProfile] = useState<UserTravelProfile | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  // Phone edit state
  const [phoneInput, setPhoneInput] = useState('');
  const [isSavingPhone, setIsSavingPhone] = useState(false);
  const [phoneSaveSuccess, setPhoneSaveSuccess] = useState(false);

  // Change password state
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordSaveSuccess, setPasswordSaveSuccess] = useState(false);

  // Create user state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const markAvatarFailed = (userId: string) => {
    setFailedAvatars((prev) => (prev[userId] ? prev : { ...prev, [userId]: true }));
  };

  const fetchUsersList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await listUsers(page, limit, searchInput.trim() || undefined, role);
      setUsers(response.data);
      setTotalUsers(response.meta.total);
      setTotalPages(response.meta.totalPages);
    } catch (err) {
      console.error('Failed to load users:', err);
      setError('Não foi possível carregar os usuários.');
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, searchInput, role]);

  useEffect(() => {
    fetchUsersList();
  }, [fetchUsersList]);

  const handleOpenDetails = async (userToView: User) => {
    setSelectedUser(userToView);
    setPhoneInput(userToView.phone || '');
    setPhoneSaveSuccess(false);
    setNewPasswordInput('');
    setPasswordSaveSuccess(false);
    setIsDetailsOpen(true);
    setIsDetailsLoading(true);
    setSelectedUserTrips([]);
    setSelectedUserTravelProfile(null);

    try {
      const [detailData, tripsData, profileData] = await Promise.all([
        getUserDetails(userToView.id).catch(() => null),
        getUserTrips(userToView.id).catch(() => []),
        getUserTravelProfile(userToView.id).catch(() => null),
      ]);
      if (detailData) {
        setSelectedUser((prev) => (prev ? { ...prev, ...detailData } : detailData));
        setPhoneInput(detailData.phone || '');
      }
      setSelectedUserTrips(tripsData);
      setSelectedUserTravelProfile(profileData);
    } catch (err) {
      console.error('Failed to load user detail sub-data:', err);
    } finally {
      setIsDetailsLoading(false);
    }
  };

  const handleSavePhone = async () => {
    if (!selectedUser) return;
    setIsSavingPhone(true);
    try {
      const clean = phoneInput.trim() || undefined;
      const updated = await updateUser(selectedUser.id, { phone: clean });
      const newPhone = updated.phone !== undefined ? updated.phone : clean;
      setSelectedUser((prev) => (prev ? { ...prev, phone: newPhone } : null));
      setUsers((prev) => prev.map((u) => (u.id === selectedUser.id ? { ...u, phone: newPhone } : u)));
      setPhoneSaveSuccess(true);
      setTimeout(() => setPhoneSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao salvar telefone');
    } finally {
      setIsSavingPhone(false);
    }
  };

  const handleChangePassword = async () => {
    if (!selectedUser) return;
    if (newPasswordInput.trim().length < 6) {
      alert('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    setIsSavingPassword(true);
    try {
      await changeUserPassword(selectedUser.id, newPasswordInput.trim());
      setNewPasswordInput('');
      setPasswordSaveSuccess(true);
      setTimeout(() => setPasswordSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao alterar senha do usuário.');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleBlockUser = async (userId: string) => {
    if (!confirm('Deseja realmente bloquear o acesso deste usuário?')) return;
    setIsActionLoading(userId);
    try {
      const updated = await blockUser(userId);
      await fetchUsersList();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) => (prev ? { ...prev, blockedAt: updated.blockedAt || new Date().toISOString() } : null));
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao bloquear usuário.');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleUnblockUser = async (userId: string) => {
    setIsActionLoading(userId);
    try {
      await unblockUser(userId);
      await fetchUsersList();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) => (prev ? { ...prev, blockedAt: null } : null));
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao desbloquear usuário.');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleArchiveUser = async (userId: string) => {
    if (!confirm('Deseja realmente arquivar a conta deste usuário?')) return;
    setIsActionLoading(userId);
    try {
      const updated = await archiveUser(userId);
      await fetchUsersList();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) =>
          prev ? { ...prev, archivedAt: updated.archivedAt || new Date().toISOString() } : null,
        );
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao arquivar usuário.');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleRestoreUser = async (userId: string) => {
    setIsActionLoading(userId);
    try {
      await restoreUser(userId);
      await fetchUsersList();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) => (prev ? { ...prev, archivedAt: null } : null));
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao restaurar usuário.');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleRevokeSessions = async (userId: string) => {
    if (!confirm('Deseja encerrar todas as sessões ativas deste usuário?')) return;
    setIsActionLoading(userId);
    try {
      await revokeUserSessions(userId);
      alert('Sessões encerradas com sucesso.');
    } catch (err: any) {
      alert(err.response?.data?.message || 'Erro ao revogar sessões.');
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.fullName.trim() || !createForm.email.trim()) {
      setCreateError('Nome e e-mail são obrigatórios.');
      return;
    }
    setIsCreatingUser(true);
    setCreateError(null);
    try {
      await createUser({
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim().toLowerCase(),
        phone: createForm.phone.trim() || undefined,
        password: createForm.password.trim() || 'Senha123*',
        role,
      });
      setIsCreateOpen(false);
      setCreateForm({ fullName: '', email: '', phone: '', password: '' });
      await fetchUsersList();
    } catch (err: any) {
      console.error('Failed to create user:', err);
      setCreateError(err.response?.data?.message || err.message || 'Erro ao cadastrar usuário.');
    } finally {
      setIsCreatingUser(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        category={role === 'ADMIN' ? 'CONFIGURAÇÕES' : 'CLIENTES & CRM'}
        title={role === 'ADMIN' ? 'Administradores' : 'Viajantes'}
        subtitle={
          role === 'ADMIN'
            ? 'Equipe com acesso ao painel de gestão e controles de acesso.'
            : 'Todos os viajantes cadastrados na plataforma, seus perfis e viagens.'
        }
        breadcrumbs={[
          { label: role === 'ADMIN' ? 'Configurações' : 'Clientes & CRM' },
          { label: role === 'ADMIN' ? 'Administradores' : 'Viajantes' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchUsersList}
              disabled={isLoading}
              className="text-xs h-9 bg-white border-slate-200 text-slate-700"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin text-[#001F5B]' : ''}`} />
              Atualizar
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setCreateForm({ fullName: '', email: '', phone: '', password: '' });
                setCreateError(null);
                setIsCreateOpen(true);
              }}
              className="text-xs h-9 bg-[#001F5B] hover:bg-[#001744] text-white"
            >
              <UserPlus className="w-3.5 h-3.5 mr-1.5" />
              {role === 'ADMIN' ? 'Novo Administrador' : 'Novo Viajante'}
            </Button>
          </div>
        }
      />

      <FilterBar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Buscar por nome ou e-mail..."
        hasActiveFilters={Boolean(searchInput.trim())}
        onResetFilters={() => setSearchInput('')}
      />

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Users Table */}
      <Card className="bg-white border border-slate-200/90 shadow-2xs overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold uppercase text-[10px] tracking-wider font-mono">
              <tr>
                <th className="px-4 py-3">Nome / Usuário</th>
                <th className="px-4 py-3">E-mail</th>
                <th className="px-4 py-3">Papel (RBAC)</th>
                <th className="px-4 py-3">Status da Conta</th>
                <th className="px-4 py-3">Data de Cadastro</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#001F5B]" />
                    Carregando usuários do sistema...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-0">
                    <EmptyState
                      icon={Users}
                      title="Nenhum usuário encontrado"
                      description="Não foram encontrados usuários para a pesquisa realizada."
                    />
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.email === currentUser?.email;
                  const isBlocked = Boolean(u.blockedAt);
                  const isArchived = Boolean(u.archivedAt);

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar
                            user={u}
                            failed={Boolean(failedAvatars[u.id])}
                            onError={() => markAvatarFailed(u.id)}
                          />
                          <span className="font-semibold text-slate-900">{u.fullName || 'Sem Nome'}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{u.email}</div>
                        {u.phone && (
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-emerald-600" />
                            <span>{u.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-[#001F5B]/10 text-[#001F5B]">
                          {u.role || 'USER'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          {isArchived && <StatusBadge status="ARCHIVED" />}
                          {isBlocked && <StatusBadge status="BLOCKED" />}
                          {!isArchived && !isBlocked && <StatusBadge status="ACTIVE" />}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenDetails(u)}
                            className="text-xs h-7 px-2 border-slate-200 text-slate-700 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            Ver Perfil
                          </Button>

                          {isBlocked ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isActionLoading === u.id}
                              onClick={() => handleUnblockUser(u.id)}
                              className="text-xs h-7 px-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            >
                              <UserCheck className="w-3.5 h-3.5 mr-1" />
                              Desbloquear
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isActionLoading === u.id || isSelf}
                              onClick={() => handleBlockUser(u.id)}
                              className="text-xs h-7 px-2 text-rose-600 hover:bg-rose-50"
                            >
                              <UserX className="w-3.5 h-3.5 mr-1" />
                              Bloquear
                            </Button>
                          )}

                          {isArchived ? (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={isActionLoading === u.id}
                              onClick={() => handleRestoreUser(u.id)}
                              className="text-xs h-7 px-2 border-blue-200 text-blue-700 hover:bg-blue-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5 mr-1" />
                              Restaurar
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isActionLoading === u.id || isSelf}
                              onClick={() => handleArchiveUser(u.id)}
                              className="text-xs h-7 px-2 text-slate-600 hover:bg-slate-100"
                            >
                              <Archive className="w-3.5 h-3.5 mr-1" />
                              Arquivar
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 bg-slate-50/40 text-xs text-slate-600">
          <div>
            Mostrando <b>{users.length}</b> de <b>{totalUsers}</b> registros (Página {page} de {totalPages || 1})
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              className="h-7 text-xs px-2.5 bg-white border-slate-200 text-slate-700"
            >
              <ChevronLeft className="w-3.5 h-3.5 mr-1" />
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => setPage((prev) => prev + 1)}
              className="h-7 text-xs px-2.5 bg-white border-slate-200 text-slate-700"
            >
              Próxima
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </Card>

      {/* User Details Sheet */}
      <Sheet open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg bg-white border-l border-slate-200 p-6 space-y-4 overflow-y-auto text-xs">
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {selectedUser?.role === 'ADMIN' ? 'Perfil do Administrador' : 'Perfil do Viajante'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              {selectedUser?.role === 'ADMIN'
                ? 'Informações da conta administrativa e status de acesso ao painel.'
                : 'Informações de acesso, viagens e preferências.'}
            </SheetDescription>
          </SheetHeader>

          {selectedUser && (
            <div className="space-y-4 pt-2">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatar
                      user={selectedUser}
                      size="md"
                      failed={Boolean(failedAvatars[selectedUser.id])}
                      onError={() => markAvatarFailed(selectedUser.id)}
                    />
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 text-sm block truncate">
                        {selectedUser.fullName || 'Sem Nome'}
                      </span>
                      <p className="text-slate-500 truncate">{selectedUser.email}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    {selectedUser.archivedAt && <StatusBadge status="ARCHIVED" />}
                    {selectedUser.blockedAt && <StatusBadge status="BLOCKED" />}
                    {!selectedUser.archivedAt && !selectedUser.blockedAt && <StatusBadge status="ACTIVE" />}
                  </div>
                </div>

                {/* Telefone / WhatsApp */}
                <div className="pt-2 border-t border-slate-200/60">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-emerald-600" />
                      WhatsApp / Telefone
                    </span>
                    {selectedUser.phone && (
                      <a
                        href={`https://wa.me/${selectedUser.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-emerald-600 hover:underline font-bold"
                      >
                        Abrir WhatsApp ↗
                      </a>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Ex: +5511999999999"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] bg-white text-slate-800"
                    />
                    <Button
                      size="sm"
                      onClick={handleSavePhone}
                      disabled={isSavingPhone}
                      className="h-7 px-2.5 text-xs bg-[#001F5B] hover:bg-[#001744] text-white"
                    >
                      {isSavingPhone ? 'Salvando...' : phoneSaveSuccess ? 'Salvo!' : 'Salvar'}
                    </Button>
                  </div>
                  {phoneSaveSuccess && (
                    <span className="text-[10px] text-emerald-600 font-semibold block mt-1">
                      ✓ Telefone atualizado com sucesso!
                    </span>
                  )}
                </div>

                {/* Alterar Senha */}
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1 mb-1.5">
                    <KeyRound className="w-3 h-3 text-[#001F5B]" />
                    Redefinir Senha
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      placeholder="Nova senha (mín. 6 caracteres)"
                      value={newPasswordInput}
                      onChange={(e) => setNewPasswordInput(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] bg-white text-slate-800"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleChangePassword}
                      disabled={isSavingPassword || newPasswordInput.trim().length < 6}
                      className="h-7 px-2.5 text-xs border-slate-200 text-slate-700 hover:bg-slate-100"
                    >
                      {isSavingPassword ? 'Alterando...' : 'Alterar'}
                    </Button>
                  </div>
                  {passwordSaveSuccess && (
                    <span className="text-[10px] text-emerald-600 font-semibold block mt-1">
                      ✓ Senha redefinida com sucesso!
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60">
                  <span className="text-[10px] font-mono text-slate-400">ID: {selectedUser.id}</span>
                  <div className="flex items-center gap-1.5">
                    {selectedUser.archivedAt ? (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isActionLoading === selectedUser.id}
                        onClick={() => handleRestoreUser(selectedUser.id)}
                        className="text-[11px] h-7 text-blue-700 border-blue-200 hover:bg-blue-50"
                      >
                        <RotateCcw className="w-3 h-3 mr-1" />
                        Restaurar
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isActionLoading === selectedUser.id || selectedUser.email === currentUser?.email}
                        onClick={() => handleArchiveUser(selectedUser.id)}
                        className="text-[11px] h-7 text-slate-700 border-slate-200 hover:bg-slate-100"
                      >
                        <Archive className="w-3 h-3 mr-1" />
                        Arquivar
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isActionLoading === selectedUser.id}
                      onClick={() => handleRevokeSessions(selectedUser.id)}
                      className="text-[11px] h-7 text-rose-600 border-rose-200 hover:bg-rose-50"
                    >
                      <LogOut className="w-3 h-3 mr-1" />
                      Encerrar Sessões
                    </Button>
                  </div>
                </div>
              </div>

              {isDetailsLoading ? (
                <div className="py-6 text-center text-slate-400">
                  <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1.5 text-[#001F5B]" />
                  Carregando dados detalhados...
                </div>
              ) : selectedUser.role === 'ADMIN' ? (
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-200/60 text-slate-600 space-y-1.5">
                  <p className="font-semibold text-slate-900">Acesso Administrativo</p>
                  <p className="text-xs text-slate-500">
                    Este usuário é um administrador do sistema. Contas administrativas possuem acesso completo ao painel de gestão e não gerenciam viagens de lazer pessoais como viajante do app.
                  </p>
                </div>
              ) : (
                <Tabs defaultValue="trips" className="space-y-3">
                  <TabsList className="bg-slate-100 p-1 rounded-lg">
                    <TabsTrigger value="trips" className="text-xs font-semibold px-3 py-1">
                      Viagens ({selectedUserTrips.length})
                    </TabsTrigger>
                    <TabsTrigger value="profile" className="text-xs font-semibold px-3 py-1">
                      Perfil de Viagem
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="trips">
                    {selectedUserTrips.length === 0 ? (
                      <p className="text-slate-400 py-4 text-center">Nenhuma viagem criada por este usuário.</p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {selectedUserTrips.map((t) => (
                          <div key={t.id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/60 flex items-center justify-between">
                            <div>
                              <p className="font-semibold text-slate-900">{t.destination}</p>
                              <p className="text-[11px] text-slate-500">{t.title || 'Roteiro'}</p>
                            </div>
                            <StatusBadge status={t.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="profile">
                    {selectedUserTravelProfile ? (
                      <pre className="p-3 bg-slate-900 text-emerald-400 rounded-lg font-mono text-[11px] whitespace-pre-wrap">
                        {JSON.stringify(selectedUserTravelProfile, null, 2)}
                      </pre>
                    ) : (
                      <p className="text-slate-400 py-4 text-center">Nenhum perfil de viagem preenchido.</p>
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Create User Sheet */}
      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md bg-white border-l border-slate-200 p-6 space-y-4 overflow-y-auto text-xs">
          <SheetHeader className="border-b border-slate-100 pb-3">
            <SheetTitle className="text-base font-bold text-slate-900">
              {role === 'ADMIN' ? 'Cadastrar Administrador' : 'Cadastrar Novo Viajante'}
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500">
              Preencha os dados cadastrais para criar um novo usuário no sistema.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleCreateUser} className="space-y-4 pt-2">
            {createError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                {createError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700">Nome Completo *</label>
              <input
                type="text"
                required
                placeholder="Ex: Maurício Vieira"
                value={createForm.fullName}
                onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] bg-white text-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700">E-mail *</label>
              <input
                type="email"
                required
                placeholder="Ex: mauricio.vieira@email.com"
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] bg-white text-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700">WhatsApp / Telefone</label>
              <input
                type="text"
                placeholder="Ex: +5511987654321"
                value={createForm.phone}
                onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] bg-white text-slate-800"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-700">Senha Provisória (opcional)</label>
              <input
                type="password"
                placeholder="Padrão: Senha123*"
                value={createForm.password}
                onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#001F5B] bg-white text-slate-800"
              />
            </div>

            <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateOpen(false)}
                className="text-xs h-9 border-slate-200 text-slate-700"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isCreatingUser}
                className="text-xs h-9 bg-[#001F5B] hover:bg-[#001744] text-white"
              >
                {isCreatingUser ? 'Cadastrando...' : 'Cadastrar'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
