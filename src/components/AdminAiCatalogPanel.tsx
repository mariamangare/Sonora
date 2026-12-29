import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  AiAgentLog,
  AiCatalogAgent,
  AiCatalogDomain,
  AiCatalogPriority,
  AiCatalogSyncMode,
  AiChatThread,
} from '../types';
import {
  AI_DOMAIN_LIST,
  AI_DOMAIN_META,
  buildDefaultAiCatalogAgents,
} from '../data/aiCatalogPresets';
import { AdminAiAgentChatPanel } from './AdminAiAgentChatPanel';

interface AdminAiCatalogPanelProps {
  agents: AiCatalogAgent[];
  agentLogs: AiAgentLog[];
  actorEmail: string;
  currencyLabel: string;
  liveCounts: {
    plans: number;
    adCampaigns: number;
    interfaceRefs: number;
    brandAssets: number;
    sonoraAssets: number;
    pendingReports: number;
    ceremonies: number;
  };
  onSaveAgent: (
    agent: Omit<AiCatalogAgent, 'updatedAt'>,
    summary?: string
  ) => Promise<void>;
  onDeleteAgent: (agent: AiCatalogAgent) => Promise<void>;
  onApplyAgentNow: (agent: AiCatalogAgent) => Promise<void>;
  onSyncAllNow: () => Promise<void>;
  onInitializeCatalog: (
    defaults: Omit<AiCatalogAgent, 'updatedAt'>[]
  ) => Promise<void>;
  chatThreads?: AiChatThread[];
  platformContext?: Record<string, unknown>;
  onSaveChatThread?: (thread: Omit<AiChatThread, 'updatedAt'>) => Promise<void>;
  onDeleteChatThread?: (threadId: string) => Promise<void>;
}

const PRIORITY_META: Record<
  AiCatalogPriority,
  { label: string; badgeClass: string }
> = {
  low: {
    label: 'Basse',
    badgeClass: 'bg-zinc-800 text-zinc-200 border-zinc-600',
  },
  medium: {
    label: 'Normale',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
  },
  high: {
    label: 'Élevée',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
  },
  critical: {
    label: 'Critique',
    badgeClass: 'bg-rose-500/20 text-rose-200 border-rose-400/50',
  },
};

const MODE_LABELS: Record<AiCatalogSyncMode, string> = {
  realtime: 'Temps réel',
  scheduled: 'Programmé',
  manual: 'Manuel',
};

const fmtDate = (iso?: string) => {
  if (!iso) return 'Jamais synchronisé';
  try {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

export const AdminAiCatalogPanel: React.FC<AdminAiCatalogPanelProps> = ({
  agents,
  agentLogs,
  actorEmail,
  currencyLabel,
  liveCounts,
  onSaveAgent,
  onDeleteAgent,
  onApplyAgentNow,
  onSyncAllNow,
  onInitializeCatalog,
  chatThreads = [],
  platformContext = {},
  onSaveChatThread,
  onDeleteChatThread,
}) => {
  const [viewMode, setViewMode] = useState<'catalog' | 'chat'>('chat');
  const [domainFilter, setDomainFilter] = useState<'all' | AiCatalogDomain>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftDirective, setDraftDirective] = useState('');
  const [draftMode, setDraftMode] = useState<AiCatalogSyncMode>('realtime');
  const [draftPriority, setDraftPriority] = useState<AiCatalogPriority>('high');
  const [draftAutoApply, setDraftAutoApply] = useState(true);
  const [draftWatched, setDraftWatched] = useState<AiCatalogDomain[]>([]);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRoleTitle, setNewRoleTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDomain, setNewDomain] = useState<AiCatalogDomain>('economy');
  const [newDirective, setNewDirective] = useState('');
  const [newMode, setNewMode] = useState<AiCatalogSyncMode>('realtime');
  const [newPriority, setNewPriority] = useState<AiCatalogPriority>('high');
  const [formError, setFormError] = useState('');

  const filteredAgents = useMemo(
    () =>
      domainFilter === 'all'
        ? agents
        : agents.filter(
            (a) =>
              a.domain === domainFilter ||
              (a.watchedDomains || []).includes(domainFilter)
          ),
    [agents, domainFilter]
  );

  const activeCount = agents.filter((a) => a.enabled).length;
  const realtimeCount = agents.filter((a) => a.enabled && a.mode === 'realtime').length;
  const totalApplied = agents.reduce((sum, a) => sum + (a.appliedCount || 0), 0);

  const latestSync = useMemo(() => {
    const times = agents
      .map((a) => a.lastSyncAt)
      .filter((t): t is string => Boolean(t))
      .sort()
      .reverse();
    return times[0];
  }, [agents]);

  const startEdit = (agent: AiCatalogAgent) => {
    setEditingId(agent.id);
    setDraftDirective(agent.directive);
    setDraftMode(agent.mode);
    setDraftPriority(agent.priority);
    setDraftAutoApply(agent.autoApply);
    setDraftWatched(agent.watchedDomains?.length ? agent.watchedDomains : [agent.domain]);
  };

  const handleSaveEdit = async (agent: AiCatalogAgent) => {
    if (draftDirective.trim().length < 4) return;
    setBusyId(agent.id);
    try {
      await onSaveAgent(
        {
          id: agent.id,
          name: agent.name,
          roleTitle: agent.roleTitle,
          description: agent.description,
          domain: agent.domain,
          watchedDomains: draftWatched.length ? draftWatched : [agent.domain],
          directive: draftDirective.trim().slice(0, 1000),
          mode: draftMode,
          priority: draftPriority,
          enabled: agent.enabled,
          autoApply: draftAutoApply,
          version: (agent.version || 1) + 1,
          appliedCount: agent.appliedCount || 0,
          lastSyncAt: new Date().toISOString(),
          lastChangeSummary: `Directives mises à jour (v${(agent.version || 1) + 1}) et prêtes à être appliquées.`,
          lastAppliedByEmail: actorEmail,
          createdByEmail: agent.createdByEmail,
        },
        `Directive modifiée sur ${agent.name}`
      );
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleEnabled = async (agent: AiCatalogAgent) => {
    setBusyId(agent.id);
    try {
      const nextEnabled = !agent.enabled;
      await onSaveAgent(
        {
          id: agent.id,
          name: agent.name,
          roleTitle: agent.roleTitle,
          description: agent.description,
          domain: agent.domain,
          watchedDomains: agent.watchedDomains?.length ? agent.watchedDomains : [agent.domain],
          directive: agent.directive,
          mode: agent.mode,
          priority: agent.priority,
          enabled: nextEnabled,
          autoApply: agent.autoApply,
          version: agent.version || 1,
          appliedCount: agent.appliedCount || 0,
          lastSyncAt: new Date().toISOString(),
          lastChangeSummary: nextEnabled
            ? 'Agent réactivé en écoute temps réel.'
            : 'Agent mis en pause par l’administration.',
          lastAppliedByEmail: actorEmail,
          createdByEmail: agent.createdByEmail,
        },
        `${agent.name} ${nextEnabled ? 'activé' : 'mis en pause'}`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAutoApply = async (agent: AiCatalogAgent) => {
    setBusyId(agent.id);
    try {
      const nextAuto = !agent.autoApply;
      await onSaveAgent(
        {
          id: agent.id,
          name: agent.name,
          roleTitle: agent.roleTitle,
          description: agent.description,
          domain: agent.domain,
          watchedDomains: agent.watchedDomains?.length ? agent.watchedDomains : [agent.domain],
          directive: agent.directive,
          mode: agent.mode,
          priority: agent.priority,
          enabled: agent.enabled,
          autoApply: nextAuto,
          version: agent.version || 1,
          appliedCount: agent.appliedCount || 0,
          lastSyncAt: new Date().toISOString(),
          lastChangeSummary: nextAuto
            ? 'Application automatique activée sur chaque changement.'
            : 'Application automatique passée en validation manuelle.',
          lastAppliedByEmail: actorEmail,
          createdByEmail: agent.createdByEmail,
        },
        `Auto-application ${nextAuto ? 'activée' : 'désactivée'} sur ${agent.name}`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (newName.trim().length < 2 || newDirective.trim().length < 4) {
      setFormError('Indiquez un nom (2+ caractères) et une directive précise (4+ caractères).');
      return;
    }
    setBusyId('__create__');
    try {
      const safeId = `ai_cat_${Date.now()}`;
      await onSaveAgent(
        {
          id: safeId,
          name: newName.trim().slice(0, 120),
          roleTitle: (newRoleTitle.trim() || AI_DOMAIN_META[newDomain].label).slice(0, 140),
          description: (
            newDesc.trim() ||
            `Surveille et applique automatiquement les modifications du domaine ${AI_DOMAIN_META[newDomain].label}.`
          ).slice(0, 600),
          domain: newDomain,
          watchedDomains: [newDomain],
          directive: newDirective.trim().slice(0, 1000),
          mode: newMode,
          priority: newPriority,
          enabled: true,
          autoApply: newMode === 'realtime',
          version: 1,
          appliedCount: 0,
          lastSyncAt: new Date().toISOString(),
          lastChangeSummary: 'Agent créé et branché sur la synchronisation temps réel.',
          lastAppliedByEmail: actorEmail,
          createdByEmail: actorEmail,
        },
        `Nouvel agent IA créé : ${newName.trim()}`
      );
      setNewName('');
      setNewRoleTitle('');
      setNewDesc('');
      setNewDirective('');
      setShowCreate(false);
    } finally {
      setBusyId(null);
    }
  };

  const handleInit = async () => {
    setInitializing(true);
    try {
      await onInitializeCatalog(buildDefaultAiCatalogAgents(actorEmail));
    } finally {
      setInitializing(false);
    }
  };

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      await onSyncAllNow();
    } finally {
      setSyncingAll(false);
    }
  };

  const domainLiveHint = (d: AiCatalogDomain): string => {
    switch (d) {
      case 'economy':
        return `Devise : ${currencyLabel}`;
      case 'plans':
        return `${liveCounts.plans} formule(s)`;
      case 'ads':
        return `${liveCounts.adCampaigns} campagne(s)`;
      case 'ui_brand':
        return `${liveCounts.interfaceRefs} réf. · ${liveCounts.brandAssets} logos`;
      case 'media':
        return `${liveCounts.sonoraAssets} ressource(s)`;
      case 'moderation':
        return `${liveCounts.pendingReports} signalement(s)`;
      case 'awards':
        return `${liveCounts.ceremonies} cérémonie(s)`;
      case 'support':
        return '12 organisations';
    }
  };

  return (
    <div className="space-y-6">
      {/* Bold Spotify-style Real-Time Hero Banner */}
      <div className="sonora-panel-framed p-6 md:p-8 bg-gradient-to-br from-[#191133] via-[#130E24] to-[#0B2219]">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1DB954]/20 border-2 border-[#1DB954]/50 text-[#86efac] text-xs font-black tracking-wide uppercase">
              <Zap className="w-3.5 h-3.5" />
              Catalogue IA · Synchronisation Temps Réel Active
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-black text-white">
              Catalogue d’Intelligence Artificielle Sonora
            </h2>
            <p className="text-sm text-purple-100/80 leading-relaxed">
              À chaque modification effectuée sur la plateforme (devise, formules, publicités,
              règles UI, logo officiel, médias, cérémonies ou paramètres), les agents actifs
              ci-dessous enregistrent le changement en temps réel et l’appliquent réellement.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSyncAll}
              disabled={syncingAll || agents.length === 0}
              className="btn-spotify"
            >
              {syncingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Tout synchroniser & appliquer
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="btn-violet"
            >
              <Plus className="w-4 h-4" />
              Nouvel agent IA
            </button>
            {agents.length < 8 && (
              <button
                type="button"
                onClick={handleInit}
                disabled={initializing}
                className="btn-studio"
              >
                {initializing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 text-[#FFB800]" />
                )}
                Initialiser les 8 agents
              </button>
            )}
          </div>
        </div>

        {/* Live metrics strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-black/35 border-2 border-[#2F2358] p-4">
            <p className="text-xs font-bold text-purple-200/70">Agents actifs</p>
            <p className="text-2xl font-black text-white tabular-nums mt-1">
              {activeCount} <span className="text-sm font-bold text-purple-200/50">/ {agents.length}</span>
            </p>
          </div>
          <div className="rounded-2xl bg-black/35 border-2 border-[#1DB954]/40 p-4">
            <p className="text-xs font-bold text-emerald-200/80">En temps réel</p>
            <p className="text-2xl font-black text-[#4ade80] tabular-nums mt-1">
              {realtimeCount}
            </p>
          </div>
          <div className="rounded-2xl bg-black/35 border-2 border-[#8B2DF5]/40 p-4">
            <p className="text-xs font-bold text-purple-200/80">Modifications appliquées</p>
            <p className="text-2xl font-black text-[#c084fc] tabular-nums mt-1">
              {totalApplied}
            </p>
          </div>
          <div className="rounded-2xl bg-black/35 border-2 border-[#FFB800]/35 p-4">
            <p className="text-xs font-bold text-amber-200/80">Dernière synchro</p>
            <p className="text-sm font-black text-amber-100 mt-2 truncate">
              {fmtDate(latestSync)}
            </p>
          </div>
        </div>

        {/* Sub-mode switcher: Adaptive AI Chat vs Real-time Agents Catalog */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setViewMode('chat')}
            className={
              viewMode === 'chat'
                ? 'btn-spotify !min-h-[44px] !px-6 !text-xs'
                : 'btn-studio !min-h-[44px] !px-6 !text-xs'
            }
          >
            <MessageSquare className="w-4 h-4" />
            Discuter avec les IA ({chatThreads.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('catalog')}
            className={
              viewMode === 'catalog'
                ? 'btn-violet !min-h-[44px] !px-6 !text-xs'
                : 'btn-studio !min-h-[44px] !px-6 !text-xs'
            }
          >
            <Bot className="w-4 h-4" />
            Catalogue des agents ({agents.length})
          </button>
        </div>
      </div>

      {viewMode === 'chat' && onSaveChatThread && onDeleteChatThread && (
        <AdminAiAgentChatPanel
          agents={agents}
          threads={chatThreads}
          actorEmail={actorEmail}
          platformContext={platformContext}
          onSaveThread={onSaveChatThread}
          onDeleteThread={onDeleteChatThread}
          onApplyDirectiveToAgent={async (agent, newDirective) => {
            await onSaveAgent(
              {
                id: agent.id,
                name: agent.name,
                roleTitle: agent.roleTitle,
                description: agent.description,
                domain: agent.domain,
                watchedDomains: agent.watchedDomains?.length ? agent.watchedDomains : [agent.domain],
                directive: newDirective.slice(0, 1000),
                mode: agent.mode,
                priority: agent.priority,
                enabled: agent.enabled,
                autoApply: agent.autoApply,
                version: (agent.version || 1) + 1,
                appliedCount: (agent.appliedCount || 0) + 1,
                lastSyncAt: new Date().toISOString(),
                lastChangeSummary: 'Directive adaptée en direct depuis le chat administrateur.',
                lastAppliedByEmail: actorEmail,
                createdByEmail: agent.createdByEmail,
              },
              `${agent.name} adapté à votre nouvelle consigne !`
            );
          }}
        />
      )}

      {/* Create Form */}
      {viewMode === 'catalog' && showCreate && (
        <form
          onSubmit={handleCreate}
          className="sonora-panel-framed p-6 space-y-4 border-[#8B2DF5]/70"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-[#1DB954]" />
              Ajouter un agent au Catalogue IA
            </h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn-studio !min-h-[38px] !py-1.5 !px-4 !text-xs"
            >
              Fermer
            </button>
          </div>

          {formError && (
            <div className="rounded-2xl border-2 border-rose-500/50 bg-rose-500/15 px-4 py-3 text-xs font-bold text-rose-200">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nom de l’agent (ex. Agent Tarification ECO)"
              className="w-full px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] focus:border-[#1DB954] outline-none text-sm font-semibold text-white"
            />
            <input
              value={newRoleTitle}
              onChange={(e) => setNewRoleTitle(e.target.value)}
              placeholder="Rôle court (ex. Contrôle des tarifs et quotas)"
              className="w-full px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] focus:border-[#1DB954] outline-none text-sm font-semibold text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value as AiCatalogDomain)}
              className="px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] text-sm font-bold text-white"
            >
              {AI_DOMAIN_LIST.map((d) => (
                <option key={d} value={d}>
                  {AI_DOMAIN_META[d].label}
                </option>
              ))}
            </select>
            <select
              value={newMode}
              onChange={(e) => setNewMode(e.target.value as AiCatalogSyncMode)}
              className="px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] text-sm font-bold text-white"
            >
              <option value="realtime">Mode : Temps réel</option>
              <option value="scheduled">Mode : Programmé</option>
              <option value="manual">Mode : Manuel</option>
            </select>
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value as AiCatalogPriority)}
              className="px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] text-sm font-bold text-white"
            >
              <option value="critical">Priorité : Critique</option>
              <option value="high">Priorité : Élevée</option>
              <option value="medium">Priorité : Normale</option>
              <option value="low">Priorité : Basse</option>
            </select>
          </div>

          <input
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Description des missions de l’agent (optionnel)"
            className="w-full px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] text-sm text-white"
          />

          <textarea
            required
            rows={3}
            value={newDirective}
            onChange={(e) => setNewDirective(e.target.value)}
            placeholder="Directive appliquée par l’agent dès qu’un changement survient sur la plateforme..."
            className="w-full px-4 py-3 rounded-2xl bg-black/40 border-2 border-[#322658] focus:border-[#8B2DF5] outline-none text-sm text-white resize-none"
          />

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn-studio"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={busyId === '__create__'}
              className="btn-spotify"
            >
              {busyId === '__create__' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Enregistrer l’agent IA
            </button>
          </div>
        </form>
      )}

      {/* Domain filter pills */}
      {viewMode === 'catalog' && (
      <>
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setDomainFilter('all')}
          className={`min-h-[42px] px-5 py-2 rounded-full text-xs font-black border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            domainFilter === 'all'
              ? 'bg-[#1DB954] text-black border-[#86efac]'
              : 'bg-[#18122E] text-purple-100/80 border-[#322658] hover:border-[#8B2DF5]'
          }`}
        >
          Tous ({agents.length})
        </button>
        {AI_DOMAIN_LIST.map((d) => {
          const active = domainFilter === d;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setDomainFilter(d)}
              className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-extrabold border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#8B2DF5] text-white border-[#c084fc]'
                  : 'bg-[#18122E] text-purple-100/80 border-[#322658] hover:border-[#8B2DF5]'
              }`}
            >
              {AI_DOMAIN_META[d].label}
            </button>
          );
        })}
      </div>

      {/* Empty state */}
      {agents.length === 0 ? (
        <div className="sonora-panel-framed p-10 text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#8B2DF5]/20 border-2 border-[#8B2DF5]/60 flex items-center justify-center">
            <Bot className="w-8 h-8 text-[#c084fc]" />
          </div>
          <h3 className="text-xl font-black text-white">
            Votre Catalogue IA est prêt à être initialisé
          </h3>
          <p className="text-sm text-purple-100/70 max-w-lg mx-auto">
            Activez les 8 agents spécialisés Sonora pour qu’ils écoutent et appliquent en temps
            réel toutes vos modifications (économie ECO, abonnements, publicités, UI, médias,
            modération, awards et support).
          </p>
          <button
            type="button"
            onClick={handleInit}
            disabled={initializing}
            className="btn-spotify-xl mx-auto"
          >
            {initializing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Zap className="w-5 h-5" />
            )}
            Activer les 8 agents en temps réel
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredAgents.map((agent) => {
            const meta = AI_DOMAIN_META[agent.domain];
            const prio = PRIORITY_META[agent.priority];
            const isEditing = editingId === agent.id;
            const isBusy = busyId === agent.id;

            return (
              <article
                key={agent.id}
                className={`sonora-card-framed p-5 md:p-6 flex flex-col gap-4 ${
                  agent.enabled
                    ? 'border-[#3A2B6B]'
                    : 'opacity-75 border-zinc-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-black border ${prio.badgeClass}`}
                      >
                        {prio.label}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-purple-200/60">
                        v{agent.version || 1} · {MODE_LABELS[agent.mode]}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-white truncate">
                      {agent.name}
                    </h3>
                    <p className="text-xs font-bold text-emerald-300/90">
                      {agent.roleTitle} · {domainLiveHint(agent.domain)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleEnabled(agent)}
                    disabled={isBusy}
                    className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-black border-2 inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-all ${
                      agent.enabled
                        ? 'bg-[#1DB954]/20 text-[#86efac] border-[#1DB954]/60 hover:bg-[#1DB954]/30'
                        : 'bg-zinc-900 text-zinc-300 border-zinc-600 hover:border-white/50'
                    }`}
                  >
                    {agent.enabled ? (
                      <>
                        <PlayCircle className="w-4 h-4" />
                        Actif
                      </>
                    ) : (
                      <>
                        <PauseCircle className="w-4 h-4" />
                        En pause
                      </>
                    )}
                  </button>
                </div>

                <p className="text-xs text-purple-100/75 leading-relaxed">
                  {agent.description}
                </p>

                {/* Directive box */}
                {isEditing ? (
                  <div className="space-y-3 rounded-2xl bg-black/40 border-2 border-[#8B2DF5]/60 p-4">
                    <label className="block text-xs font-black text-purple-200">
                      Directive active
                    </label>
                    <textarea
                      rows={3}
                      value={draftDirective}
                      onChange={(e) => setDraftDirective(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#3A2B6B] text-xs text-white resize-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={draftMode}
                        onChange={(e) => setDraftMode(e.target.value as AiCatalogSyncMode)}
                        className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#3A2B6B] text-xs font-bold text-white"
                      >
                        <option value="realtime">Temps réel</option>
                        <option value="scheduled">Programmé</option>
                        <option value="manual">Manuel</option>
                      </select>
                      <select
                        value={draftPriority}
                        onChange={(e) => setDraftPriority(e.target.value as AiCatalogPriority)}
                        className="px-3 py-2 rounded-xl bg-[#0D081C] border border-[#3A2B6B] text-xs font-bold text-white"
                      >
                        <option value="critical">Critique</option>
                        <option value="high">Élevée</option>
                        <option value="medium">Normale</option>
                        <option value="low">Basse</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-bold text-emerald-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draftAutoApply}
                        onChange={(e) => setDraftAutoApply(e.target.checked)}
                        className="accent-[#1DB954] w-4 h-4"
                      />
                      Appliquer automatiquement chaque modification détectée
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {AI_DOMAIN_LIST.map((d) => {
                        const checked = draftWatched.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() =>
                              setDraftWatched((prev) =>
                                prev.includes(d)
                                  ? prev.length > 1
                                    ? prev.filter((x) => x !== d)
                                    : prev
                                  : [...prev, d]
                              )
                            }
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                              checked
                                ? 'bg-[#8B2DF5]/35 border-[#c084fc] text-white'
                                : 'bg-black/30 border-[#322658] text-purple-200/60'
                            }`}
                          >
                            {AI_DOMAIN_META[d].label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="btn-studio !min-h-[40px] !py-2 !px-4 !text-xs"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(agent)}
                        disabled={isBusy}
                        className="btn-spotify !min-h-[40px] !py-2 !px-5 !text-xs"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        Sauvegarder
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-black/35 border border-[#2C2050] p-3.5 space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-wider text-purple-200/60">
                      Directive active
                    </p>
                    <p className="text-xs text-purple-50/90 leading-relaxed">
                      {agent.directive}
                    </p>
                  </div>
                )}

                {/* Real-time Sync Status */}
                <div className="rounded-2xl bg-[#0D1A16] border border-[#1DB954]/30 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-black text-[#86efac]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {agent.appliedCount || 0} application{(agent.appliedCount || 0) > 1 ? 's' : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-purple-200/65">
                      <Clock className="w-3 h-3" />
                      {fmtDate(agent.lastSyncAt)}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-100/85">
                    {agent.lastChangeSummary || 'En attente d’une première modification.'}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 mt-auto">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onApplyAgentNow(agent)}
                      disabled={isBusy}
                      className="btn-spotify !min-h-[42px] !py-2 !px-4 !text-xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Appliquer maintenant
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(agent)}
                      className="btn-studio !min-h-[42px] !py-2 !px-4 !text-xs"
                    >
                      Configurer
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleAutoApply(agent)}
                      disabled={isBusy}
                      className={`min-h-[42px] px-3.5 py-2 rounded-full text-xs font-extrabold border-2 cursor-pointer transition-all ${
                        agent.autoApply
                          ? 'bg-[#8B2DF5]/20 border-[#A855F7]/60 text-purple-100'
                          : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                      }`}
                    >
                      Auto : {agent.autoApply ? 'OUI' : 'NON'}
                    </button>
                  </div>

                  {!agent.id.startsWith('ai_cat_') || agents.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => onDeleteAgent(agent)}
                      title="Supprimer cet agent"
                      className="w-10 h-10 rounded-full border-2 border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 flex items-center justify-center cursor-pointer transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
      </>
      )}

      {/* Live Journal */}
      {viewMode === 'catalog' && (
      <div className="sonora-panel-framed p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-black text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#1DB954]" />
            Journal temps réel des applications IA
          </h3>
          <span className="text-xs font-bold text-purple-200/65">
            {agentLogs.length} événement{agentLogs.length > 1 ? 's' : ''}
          </span>
        </div>

        {agentLogs.length === 0 ? (
          <p className="text-xs text-purple-200/60">
            Modifiez un paramètre (devise, offre, publicité, UI ou média) pour voir la trace
            d’application en temps réel ici.
          </p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {agentLogs.slice(0, 14).map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-2xl bg-black/35 border border-[#2C2050] px-4 py-3"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs font-black text-white flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        log.status === 'action'
                          ? 'bg-[#1DB954]'
                          : log.status === 'warning'
                            ? 'bg-amber-400'
                            : 'bg-sky-400'
                      }`}
                    />
                    {log.agentName}
                  </p>
                  <p className="text-xs text-purple-100/80">{log.summary}</p>
                </div>
                <span className="text-[11px] font-mono font-bold text-purple-200/50 shrink-0">
                  {log.status === 'action'
                    ? 'APPLIQUÉ'
                    : log.status === 'warning'
                      ? 'ALERTE'
                      : 'OK'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
    </div>
  );
};
