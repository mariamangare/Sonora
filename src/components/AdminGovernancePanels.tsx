import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  Banknote,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  FileWarning,
  Flag,
  Lock,
  Megaphone,
  MessageSquare,
  Music,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import {
  AGENT_DOMAIN_LABELS,
  AgentDomain,
  AUTOMATED_AGENTS_REGISTRY,
  AutomatedAgentDef,
  runDeterministicAgentCheck,
} from '../data/agentRegistry';
import {
  AdCampaign,
  AdminMessage,
  AdminPermission,
  AdminRolePreset,
  AdminTeamGroup,
  AdvertiserProfile,
  AiAgentLog,
  ArtistPayout,
  ArtistVerification,
  BroadcastAnnouncement,
  BroadcastAudience,
  CommerceConfig,
  ContentReport,
  FinancialAuditLog,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  MusicCatalog,
  MusicStyle,
  OperationalIncident,
  PaymentConfig,
  PaymentNetwork,
  PaymentRequest,
  SaleLedgerEntry,
  SponsorAd,
  SubscriptionPlan,
  Track,
  UserModerationLog,
  UserProfile,
} from '../types';
import { isSafeExternalUrl } from '../utils/adScheduler';
import { formatTsDate, timestampToMs } from '../utils/financeEngine';

interface SystemStatusResponse {
  ok: boolean;
  service: string;
  nodeVersion: string;
  uptimeSec: number;
  memoryMb: number;
  heapUsedMb: number;
  aiConfigured: boolean;
  environment: string;
  timestamp: string;
  activeServices: string[];
  externalServicesRequired: Array<{ id: string; label: string; reason: string }>;
}

interface AutomationCheckResponse {
  ok: boolean;
  checkedAt: string;
  financialSafety: string;
  expiredSubscriptionUserIds: string[];
  expiringSoonUsers: Array<{ uid: string; email: string; daysLeft: number }>;
  expiredCampaignIds: string[];
  unpaidActiveCampaignIds: string[];
  stuckPaymentIds: string[];
  duplicateRefs: Array<{ ref: string; count: number }>;
  overduePayoutIds: string[];
  criticalOpenIncidents: number;
  dueAnnouncementIds: string[];
  checks: Array<{ id: string; label: string; count: number; severity: 'ok' | 'warning' | 'critical' }>;
}

const PERMISSION_LABELS: Record<AdminPermission, string> = {
  validate_payments: 'Valider les paiements',
  process_payouts: 'Traiter les reversements',
  manage_users: 'Gérer les comptes',
  manage_ads: 'Gérer la publicité',
  manage_broadcasts: 'Envoyer des annonces',
  manage_incidents: 'Gérer les incidents',
  run_agents: 'Lancer les agents',
  export_reports: 'Exporter rapports & sauvegardes',
};

const ALL_PERMISSIONS: AdminPermission[] = [
  'validate_payments',
  'process_payouts',
  'manage_users',
  'manage_ads',
  'manage_broadcasts',
  'manage_incidents',
  'run_agents',
  'export_reports',
];

const INCIDENT_CATEGORY_LABELS: Record<IncidentCategory, string> = {
  payment_missing: 'Paiement manquant',
  bad_reference: 'Référence invalide',
  duplicate_payment: 'Doublon de paiement',
  download_failed: 'Téléchargement échoué',
  subscription_not_activated: 'Abonnement non activé',
  payout_delayed: 'Reversement en retard',
  ad_not_delivered: 'Publicité non diffusée',
  claim: 'Réclamation utilisateur',
  refund: 'Demande de remboursement',
  other: 'Autre incident',
};

const INCIDENT_SEVERITY_LABELS: Record<IncidentSeverity, string> = {
  low: 'Faible',
  medium: 'Moyen',
  high: 'Élevé',
  critical: 'Critique',
};

const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  open: 'Ouvert',
  assigned: 'Assigné',
  investigating: 'En enquête',
  escalated: 'Escaladé',
  resolved: 'Résolu',
  closed: 'Clôturé',
};

const AUDIENCE_LABELS: Record<BroadcastAudience, string> = {
  all: 'Tous les utilisateurs',
  listeners: 'Auditeurs',
  artists: 'Artistes & créateurs',
  advertisers: 'Annonceurs',
  partners: 'Partenaires & certifiés',
};

/* ============================================================================
   1. CENTRAL ADMIN OVERVIEW DASHBOARD (14 DOMAINS + LIVE DIAGNOSTICS)
============================================================================ */
interface AdminOverviewProps {
  users: UserProfile[];
  tracks: Track[];
  salesLedger: SaleLedgerEntry[];
  paymentRequests: PaymentRequest[];
  artistPayouts: ArtistPayout[];
  adCampaigns: AdCampaign[];
  sponsors: SponsorAd[];
  adminMessages: AdminMessage[];
  incidents: OperationalIncident[];
  contentReports: ContentReport[];
  agentLogs: AiAgentLog[];
  financialAuditLogs: FinancialAuditLog[];
  teamGroups: AdminTeamGroup[];
  onNavigateTab: (tab: string) => void;
}

export const AdminOverviewDashboard: React.FC<AdminOverviewProps> = ({
  users,
  tracks,
  salesLedger,
  paymentRequests,
  artistPayouts,
  adCampaigns,
  sponsors,
  adminMessages,
  incidents,
  contentReports,
  agentLogs,
  financialAuditLogs,
  teamGroups,
  onNavigateTab,
}) => {
  const [sysStatus, setSysStatus] = useState<SystemStatusResponse | null>(null);
  const [loadingSys, setLoadingSys] = useState(false);
  const [sysError, setSysError] = useState('');

  const fetchStatus = async () => {
    setLoadingSys(true);
    setSysError('');
    try {
      const res = await fetch('/api/system/status');
      if (!res.ok) throw new Error('Statut serveur indisponible');
      const data = (await res.json()) as SystemStatusResponse;
      setSysStatus(data);
    } catch (err) {
      setSysError(err instanceof Error ? err.message : 'Erreur de diagnostic.');
    } finally {
      setLoadingSys(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const artistsCount = users.filter((u) => u.role === 'artist' || u.accountType === 'artist').length;
  const certifiedCount = users.filter((u) => u.artistVerified).length;
  const activeSubsCount = users.filter((u) => u.subscriptionStatus === 'active').length;
  const trackPurchasesCount = salesLedger.filter((s) => s.purchaseType === 'track_purchase').length;
  const pendingPaymentsCount = paymentRequests.filter((r) =>
    ['submitted', 'pending', 'verifying', 'needs_info', 'escalated'].includes(r.status)
  ).length;
  const openPayoutsCount = artistPayouts.filter((p) =>
    ['requested', 'under_review', 'processing'].includes(p.status)
  ).length;
  const openIncidentsCount = incidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length;
  const pendingReportsCount = contentReports.filter((r) => r.status === 'pending').length;

  const cards = [
    { label: 'Utilisateurs', value: users.length, icon: Users, tab: 'users', tone: 'text-sky-400' },
    { label: 'Artistes', value: artistsCount, icon: Music, tab: 'users', tone: 'text-purple-400' },
    { label: 'Artistes certifiés', value: certifiedCount, icon: BadgeCheck, tab: 'verifications', tone: 'text-emerald-400' },
    { label: 'Chansons publiées', value: tracks.length, icon: Music, tab: 'catalogs', tone: 'text-indigo-400' },
    { label: 'Abonnements actifs', value: activeSubsCount, icon: CreditCard, tab: 'plans', tone: 'text-[#1db954]' },
    { label: 'Achats unitaires', value: trackPurchasesCount, icon: ShoppingBag, tab: 'finance_reports', tone: 'text-amber-400' },
    { label: 'Paiements à vérifier', value: pendingPaymentsCount, icon: CheckCircle2, tab: 'validations', tone: pendingPaymentsCount > 0 ? 'text-rose-400' : 'text-zinc-300' },
    { label: 'Reversements ouverts', value: openPayoutsCount, icon: Banknote, tab: 'payouts', tone: openPayoutsCount > 0 ? 'text-amber-400' : 'text-zinc-300' },
    { label: 'Campagnes pub', value: adCampaigns.length, icon: Megaphone, tab: 'ads_manager', tone: 'text-fuchsia-400' },
    { label: 'Sponsors', value: sponsors.length, icon: Megaphone, tab: 'sponsors', tone: 'text-cyan-400' },
    { label: 'Messages', value: adminMessages.length, icon: MessageSquare, tab: 'messages', tone: 'text-sky-300' },
    { label: 'Incidents & plaintes', value: openIncidentsCount + pendingReportsCount, icon: FileWarning, tab: 'incidents', tone: openIncidentsCount + pendingReportsCount > 0 ? 'text-rose-400' : 'text-zinc-300' },
    { label: 'Activité des agents', value: agentLogs.length, icon: Bot, tab: 'automation_ops', tone: 'text-violet-400' },
    { label: 'Journaux d’audit', value: financialAuditLogs.length, icon: ClipboardList, tab: 'disputes', tone: 'text-emerald-300' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => onNavigateTab(c.tab)}
              className="text-left p-3.5 rounded-xl bg-[#121212] border border-zinc-800 hover:border-zinc-600 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <Icon className={`w-4 h-4 ${c.tone}`} />
                <span className="text-[10px] text-zinc-500 font-medium">Voir</span>
              </div>
              <div className="text-xl font-extrabold text-white">{c.value}</div>
              <div className="text-[11px] text-zinc-400 leading-tight mt-0.5">{c.label}</div>
            </button>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Live Server Diagnostics */}
        <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-[#1db954]" />
              Diagnostic serveur en direct
            </h3>
            <button
              type="button"
              onClick={fetchStatus}
              disabled={loadingSys}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingSys ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
          {sysError && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
              {sysError}
            </p>
          )}
          {sysStatus && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                  <div className="text-zinc-500">Node.js</div>
                  <div className="text-white font-semibold">{sysStatus.nodeVersion}</div>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                  <div className="text-zinc-500">Disponibilité</div>
                  <div className="text-white font-semibold">{sysStatus.uptimeSec}s</div>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                  <div className="text-zinc-500">Mémoire RSS</div>
                  <div className="text-white font-semibold">{sysStatus.memoryMb} Mo</div>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                  <div className="text-zinc-500">Clé IA serveur</div>
                  <div className={`font-semibold ${sysStatus.aiConfigured ? 'text-[#1db954]' : 'text-amber-400'}`}>
                    {sysStatus.aiConfigured ? 'Configurée' : 'Non configurée'}
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-zinc-400">Services actifs :</div>
                {sysStatus.activeServices.map((s) => (
                  <div key={s} className="text-xs text-zinc-300 flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1db954] shrink-0" />
                    <span>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Transparent External Infrastructure Disclosure */}
        <div className="bg-[#121212] border border-amber-500/30 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Transparence technique & services externes requis
          </h3>
          <p className="text-xs text-zinc-400">
            Conformément au cahier des charges, aucune fonction fictive n’est simulée. Les briques ci-dessous nécessitent un service externe dédié pour fonctionner de façon autonome hors navigateur :
          </p>
          <div className="space-y-2">
            {(sysStatus?.externalServicesRequired || []).map((ext) => (
              <div key={ext.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                <div className="text-xs font-semibold text-white">{ext.label}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5">{ext.reason}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
            <span className="text-zinc-300">Équipes actives : <strong>{teamGroups.filter((t) => t.isActive).length}</strong></span>
            <span className="text-zinc-600">·</span>
            <span className="text-zinc-300">Agents coordonnés : <strong>{AUTOMATED_AGENTS_REGISTRY.length}</strong> (sans accès financier)</span>
          </div>
        </div>
      </div>

      {/* Phase 1 / Phase 2 Roadmap */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-2.5">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1db954]" />
            Phase 1 — Opérationnel immédiatement
          </h4>
          {[
            'Console centrale sur les 14 domaines avec données temps réel',
            'Suspension, blocage, motif traçable, réexamen & restauration',
            'Messagerie individuelle, annonces ciblées & programmées',
            'Équipes déléguées, permissions granulaires & journalisation',
            'Registre de 108 agents non financiers avec escalade humaine',
            'Suivi des incidents, réclamations & export JSON de sauvegarde',
          ].map((item) => (
            <div key={item} className="text-xs text-zinc-300 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#1db954] shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
        <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-2.5">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-sky-400" />
            Phase 2 — Extension sur infrastructure externe
          </h4>
          {[
            'Tâches automatisées 24/7 même navigateur fermé (Cloud Scheduler)',
            'Appels audio/vidéo de groupe entre équipes (LiveKit / WebRTC)',
            'Webhooks opérateurs Mobile Money officiels (Wave, Orange, MTN, Moov)',
            'Sauvegardes cloud programmées & restauration ponctuelle (Firestore PITR)',
          ].map((item) => (
            <div key={item} className="text-xs text-zinc-400 flex items-center gap-2">
              <CalendarClock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. TEAM GROUPS & PERMISSIONS PANEL
============================================================================ */
interface AdminTeamsPanelProps {
  teamGroups: AdminTeamGroup[];
  financialAuditLogs: FinancialAuditLog[];
  moderationLogs: UserModerationLog[];
  onSaveTeamGroup: (group: AdminTeamGroup) => Promise<void>;
  onDeleteTeamGroup: (groupId: string) => Promise<void>;
}

export const AdminTeamsPanel: React.FC<AdminTeamsPanelProps> = ({
  teamGroups,
  financialAuditLogs,
  moderationLogs,
  onSaveTeamGroup,
  onDeleteTeamGroup,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [rolePreset, setRolePreset] = useState<AdminRolePreset>('support_moderator');
  const [permissions, setPermissions] = useState<AdminPermission[]>(['manage_incidents', 'manage_users']);
  const [memberInput, setMemberInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<string>('');

  const resetForm = () => {
    setName('');
    setDescription('');
    setRolePreset('support_moderator');
    setPermissions(['manage_incidents', 'manage_users']);
    setMemberInput('');
    setEditingId(null);
  };

  const togglePermission = (perm: AdminPermission) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setSaving(true);
    try {
      const existing = teamGroups.find((g) => g.id === editingId);
      const parsedEmails = Array.from(
        new Set(
          memberInput
            .split(/[,;\n]/)
            .map((m) => m.trim().toLowerCase())
            .filter((m) => m.includes('@'))
        )
      );
      await onSaveTeamGroup({
        id: editingId || `team_${Date.now()}`,
        name: name.trim(),
        description: description.trim(),
        rolePreset,
        permissions,
        memberEmails: parsedEmails,
        isActive: existing ? existing.isActive : true,
        createdByEmail: existing?.createdByEmail || '',
      });
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (g: AdminTeamGroup) => {
    setEditingId(g.id);
    setName(g.name);
    setDescription(g.description || '');
    setRolePreset(g.rolePreset);
    setPermissions(g.permissions);
    setMemberInput(g.memberEmails.join(', '));
  };

  const filteredAudit = useMemo(() => {
    if (!selectedEmail) return [];
    const target = selectedEmail.toLowerCase();
    const fin = financialAuditLogs
      .filter((l) => l.actorEmail.toLowerCase() === target)
      .map((l) => ({ id: l.id, kind: 'Audit', action: l.action, summary: l.summary, ts: l.createdAt }));
    const mod = moderationLogs
      .filter((m) => m.actorEmail.toLowerCase() === target)
      .map((m) => ({
        id: m.id,
        kind: 'Modération',
        action: m.action,
        summary: `${m.targetEmail} — ${m.reason}`,
        ts: m.createdAt,
      }));
    return [...fin, ...mod].sort((a, b) => timestampToMs(b.ts) - timestampToMs(a.ts)).slice(0, 20);
  }, [selectedEmail, financialAuditLogs, moderationLogs]);

  return (
    <div className="space-y-6">
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <strong>Appels de groupe :</strong> la gestion des équipes, permissions et historiques d’actions est active en temps réel. Les appels audio/vidéo de groupe nécessitent l’intégration d’un service externe WebRTC / LiveKit non connecté ici.
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-5">
        <form onSubmit={handleSubmit} className="lg:col-span-2 bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <UsersRound className="w-4 h-4 text-[#1db954]" />
              {editingId ? 'Modifier le groupe' : 'Créer un groupe d’équipe'}
            </h3>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
                Annuler
              </button>
            )}
          </div>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Équipe Finance & Vérifications"
            className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mission du groupe..."
            className="w-full px-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
          />
          <div>
            <label className="text-[11px] font-semibold text-zinc-400 block mb-1">Profil de rôle</label>
            <select
              value={rolePreset}
              onChange={(e) => setRolePreset(e.target.value as AdminRolePreset)}
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            >
              <option value="super_admin">Super Administrateur</option>
              <option value="finance_agent">Agent Finance</option>
              <option value="support_moderator">Modérateur & Support</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-zinc-400 block mb-1.5">Permissions granulaires</label>
            <div className="grid grid-cols-1 gap-1.5">
              {ALL_PERMISSIONS.map((perm) => (
                <label key={perm} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm)}
                    onChange={() => togglePermission(perm)}
                    className="accent-[#1db954]"
                  />
                  <span>{PERMISSION_LABELS[perm]}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-zinc-400 block mb-1">
              E-mails des membres (séparés par virgules)
            </label>
            <textarea
              rows={2}
              value={memberInput}
              onChange={(e) => setMemberInput(e.target.value)}
              placeholder="agent1@sonora.app, agent2@sonora.app"
              className="w-full px-3.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold cursor-pointer"
          >
            {saving ? 'Enregistrement...' : editingId ? 'Mettre à jour le groupe' : 'Créer le groupe'}
          </button>
        </form>

        <div className="lg:col-span-3 space-y-4">
          {teamGroups.length === 0 ? (
            <div className="bg-[#121212] border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-500">
              Aucun groupe d’équipe configuré pour le moment.
            </div>
          ) : (
            teamGroups.map((g) => (
              <div key={g.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{g.name}</span>
                      <span
                        className={`text-[10px] font-semibold ${
                          g.isActive ? 'text-[#1db954]' : 'text-rose-400'
                        }`}
                      >
                        {g.isActive ? 'Actif' : 'Suspendu'}
                      </span>
                    </div>
                    {g.description && <p className="text-xs text-zinc-400 mt-0.5">{g.description}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(g)}
                      className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveTeamGroup({ ...g, isActive: !g.isActive })}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        g.isActive
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-[#1db954]/20 text-[#1db954]'
                      }`}
                    >
                      {g.isActive ? 'Suspendre' : 'Réactiver'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTeamGroup(g.id)}
                      className="p-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                      title="Supprimer le groupe"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-[11px] text-zinc-400">
                  Permissions : {g.permissions.map((p) => PERMISSION_LABELS[p] || p).join(' · ') || 'Aucune'}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {g.memberEmails.length === 0 ? (
                    <span className="text-[11px] text-zinc-500">Aucun membre assigné</span>
                  ) : (
                    g.memberEmails.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setSelectedEmail(em)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-950 border border-zinc-800 hover:border-[#1db954] text-[11px] text-zinc-200 cursor-pointer"
                        title="Voir les actions de ce membre"
                      >
                        {em}
                      </button>
                    ))
                  )}
                </div>
              </div>
            ))
          )}

          {selectedEmail && (
            <div className="bg-[#121212] border border-sky-500/30 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white">
                  Historique d’actions de {selectedEmail}
                </h4>
                <button type="button" onClick={() => setSelectedEmail('')} className="text-zinc-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {filteredAudit.length === 0 ? (
                <p className="text-xs text-zinc-500">Aucune action enregistrée pour cet e-mail.</p>
              ) : (
                <div className="space-y-1.5 max-h-56 overflow-y-auto">
                  {filteredAudit.map((entry) => (
                    <div key={entry.id} className="text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">
                          [{entry.kind}] {entry.action}
                        </span>
                        <span className="text-[10px] text-zinc-500">{formatTsDate(entry.ts)}</span>
                      </div>
                      <div className="text-zinc-400 mt-0.5">{entry.summary}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. OPERATIONAL INCIDENTS & CLAIMS PANEL
============================================================================ */
interface AdminIncidentsPanelProps {
  incidents: OperationalIncident[];
  onCreateIncident: (payload: {
    category: IncidentCategory;
    severity: IncidentSeverity;
    title: string;
    description: string;
    userEmail?: string;
    relatedEntityId?: string;
    assigneeEmail?: string;
  }) => Promise<void>;
  onUpdateIncident: (
    incident: OperationalIncident,
    patch: {
      status: IncidentStatus;
      assigneeEmail?: string;
      resolutionNote?: string;
      note: string;
    }
  ) => Promise<void>;
}

export const AdminIncidentsPanel: React.FC<AdminIncidentsPanelProps> = ({
  incidents,
  onCreateIncident,
  onUpdateIncident,
}) => {
  const [category, setCategory] = useState<IncidentCategory>('payment_missing');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [relatedEntityId, setRelatedEntityId] = useState('');
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeIncident, setActiveIncident] = useState<OperationalIncident | null>(null);
  const [nextStatus, setNextStatus] = useState<IncidentStatus>('investigating');
  const [updateAssignee, setUpdateAssignee] = useState('');
  const [updateNote, setUpdateNote] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');

  const filtered = useMemo(() => {
    return incidents.filter((i) => statusFilter === 'all' || i.status === statusFilter);
  }, [incidents, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 2 || description.trim().length < 2) return;
    await onCreateIncident({
      category,
      severity,
      title: title.trim(),
      description: description.trim(),
      userEmail: userEmail.trim() || undefined,
      relatedEntityId: relatedEntityId.trim() || undefined,
      assigneeEmail: assigneeEmail.trim() || undefined,
    });
    setTitle('');
    setDescription('');
    setUserEmail('');
    setRelatedEntityId('');
    setAssigneeEmail('');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleCreate} className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <FileWarning className="w-4 h-4 text-rose-400" />
          Déclarer un incident ou une réclamation
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as IncidentCategory)}
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            {(Object.keys(INCIDENT_CATEGORY_LABELS) as IncidentCategory[]).map((k) => (
              <option key={k} value={k}>
                {INCIDENT_CATEGORY_LABELS[k]}
              </option>
            ))}
          </select>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            {(Object.keys(INCIDENT_SEVERITY_LABELS) as IncidentSeverity[]).map((k) => (
              <option key={k} value={k}>
                Gravité : {INCIDENT_SEVERITY_LABELS[k]}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={assigneeEmail}
            onChange={(e) => setAssigneeEmail(e.target.value)}
            placeholder="Assigner à (e-mail, optionnel)"
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Objet de l’incident..."
            className="sm:col-span-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            type="email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            placeholder="E-mail utilisateur concerné"
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            type="text"
            value={relatedEntityId}
            onChange={(e) => setRelatedEntityId(e.target.value)}
            placeholder="Réf. paiement / campagne / titre"
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
        </div>
        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description précise des faits..."
          className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Ouvrir le ticket
          </button>
        </div>
      </form>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['all', 'open', 'assigned', 'investigating', 'escalated', 'resolved', 'closed'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              statusFilter === st ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {st === 'all' ? `Tous (${incidents.length})` : INCIDENT_STATUS_LABELS[st]}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-500">
            Aucun incident dans cette catégorie.
          </div>
        ) : (
          filtered.map((inc) => (
            <div key={inc.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{inc.title}</span>
                    <span
                      className={`text-[10px] font-bold ${
                        inc.severity === 'critical'
                          ? 'text-rose-400'
                          : inc.severity === 'high'
                            ? 'text-orange-400'
                            : inc.severity === 'medium'
                              ? 'text-amber-300'
                              : 'text-zinc-400'
                      }`}
                    >
                      {INCIDENT_SEVERITY_LABELS[inc.severity]}
                    </span>
                    <span className="text-[10px] text-sky-400 font-semibold">
                      {INCIDENT_STATUS_LABELS[inc.status]}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    {INCIDENT_CATEGORY_LABELS[inc.category]}
                    {inc.userEmail ? ` · Utilisateur : ${inc.userEmail}` : ''}
                    {inc.assigneeEmail ? ` · Assigné à : ${inc.assigneeEmail}` : ''}
                    {inc.relatedEntityId ? ` · Réf : ${inc.relatedEntityId}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveIncident(inc);
                    setNextStatus(inc.status);
                    setUpdateAssignee(inc.assigneeEmail || '');
                    setResolutionNote(inc.resolutionNote || '');
                    setUpdateNote('');
                  }}
                  className="px-3 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Traiter / Historique
                </button>
              </div>
              <p className="text-xs text-zinc-300">{inc.description}</p>
              {inc.resolutionNote && (
                <div className="text-xs text-[#1db954] bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2">
                  Résolution : {inc.resolutionNote}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {activeIncident && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setActiveIncident(null)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-white pr-6">{activeIncident.title}</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Nouveau statut</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as IncidentStatus)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                >
                  {(Object.keys(INCIDENT_STATUS_LABELS) as IncidentStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {INCIDENT_STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-zinc-400 block mb-1">Responsable assigné</label>
                <input
                  type="email"
                  value={updateAssignee}
                  onChange={(e) => setUpdateAssignee(e.target.value)}
                  placeholder="agent@sonora.app"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
            </div>
            <textarea
              rows={2}
              value={updateNote}
              onChange={(e) => setUpdateNote(e.target.value)}
              placeholder="Note de suivi ajoutée à l’historique..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
            <textarea
              rows={2}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Note de résolution finale (optionnelle)..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveIncident(null)}
                className="px-4 py-2 rounded-full border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onUpdateIncident(activeIncident, {
                    status: nextStatus,
                    assigneeEmail: updateAssignee.trim() || undefined,
                    resolutionNote: resolutionNote.trim() || undefined,
                    note: updateNote.trim() || `Statut passé à ${INCIDENT_STATUS_LABELS[nextStatus]}.`,
                  });
                  setActiveIncident(null);
                }}
                className="px-5 py-2 rounded-full bg-[#1db954] text-black text-xs font-bold cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
            <div className="border-t border-zinc-800 pt-3 space-y-2">
              <div className="text-[11px] font-semibold text-zinc-400">Historique immuable</div>
              {(activeIncident.history || []).map((h, i) => (
                <div key={`${h.at}-${i}`} className="text-xs bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                  <div className="flex justify-between text-[10px] text-zinc-400">
                    <span className="font-semibold text-white">{h.byEmail} — {INCIDENT_STATUS_LABELS[h.status]}</span>
                    <span>{new Date(h.at).toLocaleString('fr-FR')}</span>
                  </div>
                  {h.note && <div className="text-zinc-300 mt-1">{h.note}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   4. TARGETED & SCHEDULED BROADCAST ANNOUNCEMENTS PANEL
============================================================================ */
interface AdminBroadcastsPanelProps {
  announcements: BroadcastAnnouncement[];
  users: UserProfile[];
  advertiserProfiles: AdvertiserProfile[];
  onSaveBroadcast: (payload: {
    id?: string;
    title: string;
    body: string;
    audience: BroadcastAudience;
    attachmentLabel?: string;
    attachmentUrl?: string;
    scheduledFor?: string;
    status: 'scheduled' | 'sent' | 'cancelled';
    recipientCount: number;
  }) => Promise<void>;
}

export const AdminBroadcastsPanel: React.FC<AdminBroadcastsPanelProps> = ({
  announcements,
  users,
  advertiserProfiles,
  onSaveBroadcast,
}) => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<BroadcastAudience>('all');
  const [attachmentLabel, setAttachmentLabel] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const countAudience = (aud: BroadcastAudience): number => {
    switch (aud) {
      case 'listeners':
        return users.filter((u) => u.role === 'listener' && (!u.accountType || u.accountType === 'listener')).length;
      case 'artists':
        return users.filter((u) => u.role === 'artist' || ['artist', 'producer', 'composer_rights'].includes(u.accountType || '')).length;
      case 'advertisers':
        return advertiserProfiles.length;
      case 'partners':
        return users.filter((u) => u.artistVerified).length;
      case 'all':
      default:
        return users.length;
    }
  };

  const handleSubmit = async (mode: 'sent' | 'scheduled') => {
    setError('');
    if (title.trim().length < 2 || body.trim().length < 2) {
      setError('Veuillez saisir un titre et un message.');
      return;
    }
    if (attachmentUrl.trim() && !isSafeExternalUrl(attachmentUrl.trim())) {
      setError('Le lien du document doit commencer par https:// ou http://.');
      return;
    }
    if (mode === 'scheduled' && !scheduledFor) {
      setError('Choisissez une date et heure de programmation.');
      return;
    }
    setSending(true);
    try {
      await onSaveBroadcast({
        title: title.trim(),
        body: body.trim(),
        audience,
        attachmentLabel: attachmentLabel.trim() || undefined,
        attachmentUrl: attachmentUrl.trim() || undefined,
        scheduledFor: mode === 'scheduled' ? scheduledFor : undefined,
        status: mode,
        recipientCount: countAudience(audience),
      });
      setTitle('');
      setBody('');
      setAttachmentLabel('');
      setAttachmentUrl('');
      setScheduledFor('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#1db954]" />
            Diffuser ou programmer une annonce
          </h3>
          <span className="text-xs text-zinc-400">
            Destinataires estimés : <strong className="text-white">{countAudience(audience)}</strong>
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titre de l’annonce..."
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value as BroadcastAudience)}
            className="px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            {(Object.keys(AUDIENCE_LABELS) as BroadcastAudience[]).map((k) => (
              <option key={k} value={k}>
                {AUDIENCE_LABELS[k]} ({countAudience(k)})
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message envoyé dans la messagerie intégrée de chaque destinataire ciblé..."
          className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
        />

        <div className="grid sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={attachmentLabel}
            onChange={(e) => setAttachmentLabel(e.target.value)}
            placeholder="Nom du document joint (optionnel)"
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            type="url"
            value={attachmentUrl}
            onChange={(e) => setAttachmentUrl(e.target.value)}
            placeholder="Lien HTTPS du document (optionnel)"
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
          <input
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          />
        </div>

        {error && <p className="text-xs text-rose-400">{error}</p>}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={sending}
            onClick={() => handleSubmit('scheduled')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-700 hover:border-zinc-500 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            Programmer
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => handleSubmit('sent')}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Envoyer maintenant
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
          Historique des annonces ({announcements.length})
        </h4>
        {announcements.length === 0 ? (
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-8 text-center text-xs text-zinc-500">
            Aucune annonce enregistrée.
          </div>
        ) : (
          announcements.map((a) => (
            <div key={a.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{a.title}</span>
                    <span
                      className={`text-[10px] font-bold ${
                        a.status === 'sent'
                          ? 'text-[#1db954]'
                          : a.status === 'scheduled'
                            ? 'text-sky-400'
                            : 'text-zinc-500'
                      }`}
                    >
                      {a.status === 'sent' ? 'Envoyée' : a.status === 'scheduled' ? 'Programmée' : 'Annulée'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">
                    Cible : {AUDIENCE_LABELS[a.audience]} · {a.recipientCount} destinataire(s)
                    {a.scheduledFor ? ` · Prévue : ${new Date(a.scheduledFor).toLocaleString('fr-FR')}` : ''}
                    {a.sentAt ? ` · Envoyée : ${new Date(a.sentAt).toLocaleString('fr-FR')}` : ''}
                  </div>
                </div>
                {a.status === 'scheduled' && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveBroadcast({
                          id: a.id,
                          title: a.title,
                          body: a.body,
                          audience: a.audience,
                          attachmentLabel: a.attachmentLabel,
                          attachmentUrl: a.attachmentUrl,
                          scheduledFor: a.scheduledFor,
                          status: 'sent',
                          recipientCount: countAudience(a.audience),
                        })
                      }
                      className="px-3 py-1 rounded-full bg-[#1db954] text-black text-[11px] font-bold cursor-pointer"
                    >
                      Envoyer
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveBroadcast({
                          id: a.id,
                          title: a.title,
                          body: a.body,
                          audience: a.audience,
                          attachmentLabel: a.attachmentLabel,
                          attachmentUrl: a.attachmentUrl,
                          scheduledFor: a.scheduledFor,
                          status: 'cancelled',
                          recipientCount: a.recipientCount,
                        })
                      }
                      className="px-3 py-1 rounded-full bg-zinc-800 text-zinc-300 text-[11px] font-semibold cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs text-zinc-300 whitespace-pre-wrap">{a.body}</p>
              {a.attachmentUrl && isSafeExternalUrl(a.attachmentUrl) && (
                <a
                  href={a.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-sky-400 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {a.attachmentLabel || 'Ouvrir le document joint'}
                </a>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   5. 108 COORDINATED AGENTS + SERVER AUTOMATIONS + BACKUP EXPORT
============================================================================ */
interface AdminAutomationOpsProps {
  users: UserProfile[];
  tracks: Track[];
  paymentRequests: PaymentRequest[];
  artistVerifications: ArtistVerification[];
  contentReports: ContentReport[];
  artistPayouts: ArtistPayout[];
  adCampaigns: AdCampaign[];
  incidents: OperationalIncident[];
  announcements: BroadcastAnnouncement[];
  plans: SubscriptionPlan[];
  networks: PaymentNetwork[];
  catalogs: MusicCatalog[];
  musicStyles: MusicStyle[];
  teamGroups: AdminTeamGroup[];
  salesLedger: SaleLedgerEntry[];
  paymentConfig: PaymentConfig;
  commerceConfig: CommerceConfig;
  onAddAgentLog: (log: Omit<AiAgentLog, 'id' | 'createdAt'>) => Promise<void>;
  onRunAutomationFixes: (payload: {
    expiredSubscriptionUserIds: string[];
    expiredCampaignIds: string[];
  }) => Promise<void>;
}

const DISABLED_AGENTS_KEY = 'sonora_disabled_agents_v1';

export const AdminAutomationOpsPanel: React.FC<AdminAutomationOpsProps> = ({
  users,
  tracks,
  paymentRequests,
  artistVerifications,
  contentReports,
  artistPayouts,
  adCampaigns,
  incidents,
  announcements,
  plans,
  networks,
  catalogs,
  musicStyles,
  teamGroups,
  salesLedger,
  paymentConfig,
  commerceConfig,
  onAddAgentLog,
  onRunAutomationFixes,
}) => {
  const [domainFilter, setDomainFilter] = useState<'all' | AgentDomain>('all');
  const [query, setQuery] = useState('');
  const [disabledIds, setDisabledIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(DISABLED_AGENTS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [lastResults, setLastResults] = useState<Record<string, { status: string; summary: string; checkedAt: string }>>({});
  const [runningBatch, setRunningBatch] = useState(false);
  const [autoResult, setAutoResult] = useState<AutomationCheckResponse | null>(null);
  const [checkingServer, setCheckingServer] = useState(false);
  const [applyingFixes, setApplyingFixes] = useState(false);

  const toggleAgent = (id: string) => {
    setDisabledIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(DISABLED_AGENTS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const agentCtx = useMemo(
    () => ({
      users,
      tracks,
      paymentRequests,
      artistVerifications,
      contentReports,
      artistPayouts,
      adCampaigns,
      incidents,
    }),
    [users, tracks, paymentRequests, artistVerifications, contentReports, artistPayouts, adCampaigns, incidents]
  );

  const visibleAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AUTOMATED_AGENTS_REGISTRY.filter((a) => {
      if (domainFilter !== 'all' && a.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.code.toLowerCase().includes(q) ||
        a.mission.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, query]);

  const runSingle = async (agent: AutomatedAgentDef) => {
    const res = runDeterministicAgentCheck(agent, agentCtx);
    setLastResults((prev) => ({
      ...prev,
      [agent.id]: { status: res.status, summary: res.summary, checkedAt: res.checkedAt },
    }));
    await onAddAgentLog({
      agentId: agent.id,
      agentName: `${agent.code} · ${agent.name}`,
      status: res.status,
      summary: res.summary,
    });
  };

  const runDomainBatch = async () => {
    const activeVisible = visibleAgents.filter((a) => !disabledIds.includes(a.id));
    if (activeVisible.length === 0) return;
    setRunningBatch(true);
    try {
      const nextMap: Record<string, { status: string; summary: string; checkedAt: string }> = {};
      let warnings = 0;
      let actions = 0;
      for (const a of activeVisible) {
        const res = runDeterministicAgentCheck(a, agentCtx);
        nextMap[a.id] = { status: res.status, summary: res.summary, checkedAt: res.checkedAt };
        if (res.status === 'warning') warnings += 1;
        if (res.status === 'action') actions += 1;
      }
      setLastResults((prev) => ({ ...prev, ...nextMap }));
      await onAddAgentLog({
        agentId: `batch_${domainFilter}`,
        agentName:
          domainFilter === 'all'
            ? `Lot complet (${activeVisible.length} agents)`
            : `${AGENT_DOMAIN_LABELS[domainFilter]} (${activeVisible.length} agents)`,
        status: actions > 0 ? 'action' : warnings > 0 ? 'warning' : 'ok',
        summary: `Exécution réelle terminée : ${activeVisible.length} agents vérifiés (${actions} escalade(s) critique(s), ${warnings} avertissement(s)). Aucun mouvement financier effectué.`,
      });
    } finally {
      setRunningBatch(false);
    }
  };

  const runServerAutomationCheck = async () => {
    setCheckingServer(true);
    try {
      const res = await fetch('/api/automations/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          users: users.map((u) => ({
            uid: u.uid,
            email: u.email,
            subscriptionStatus: u.subscriptionStatus,
            subscriptionExpiresAt: u.subscriptionExpiresAt,
          })),
          payments: paymentRequests.map((p) => ({
            id: p.id,
            status: p.status,
            referenceCode: p.referenceCode,
            normalizedRef: p.normalizedRef,
            createdAtMs: timestampToMs(p.createdAt),
          })),
          campaigns: adCampaigns.map((c) => ({
            id: c.id,
            status: c.status,
            paymentStatus: c.paymentStatus,
            endDate: c.endDate,
            endTime: c.endTime,
          })),
          payouts: artistPayouts.map((p) => ({
            id: p.id,
            status: p.status,
            createdAtMs: timestampToMs(p.createdAt),
          })),
          incidents: incidents.map((i) => ({
            id: i.id,
            severity: i.severity,
            status: i.status,
          })),
          announcements: announcements.map((a) => ({
            id: a.id,
            status: a.status,
            scheduledFor: a.scheduledFor,
          })),
        }),
      });
      if (!res.ok) throw new Error('Échec du contrôle serveur');
      const data = (await res.json()) as AutomationCheckResponse;
      setAutoResult(data);
    } finally {
      setCheckingServer(false);
    }
  };

  const handleExportBackup = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      platform: 'Sonora',
      version: 'cahier-4-sur-4',
      paymentConfig,
      commerceConfig,
      plans,
      networks,
      catalogs,
      musicStyles,
      teamGroups,
      incidents,
      announcements,
      salesLedger,
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sonora-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Server Automations Runner */}
      <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Server className="w-4 h-4 text-[#1db954]" />
              Contrôles automatisés côté serveur
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Vérifie expirations, doublons, paiements bloqués et campagnes échues sans jamais toucher aux fonds.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-zinc-700 hover:border-zinc-500 text-xs font-semibold text-zinc-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Sauvegarde JSON
            </button>
            <button
              type="button"
              onClick={runServerAutomationCheck}
              disabled={checkingServer}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1db954] hover:bg-[#1ed760] text-black text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {checkingServer ? 'Analyse...' : 'Lancer le contrôle serveur'}
            </button>
          </div>
        </div>

        <div className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2.5">
          Exécution autonome 24/7 (navigateurs fermés) : nécessite un planificateur cloud externe (Cloud Scheduler / Cloud Functions) connecté à <code>/api/automations/check</code>.
        </div>

        {autoResult && (
          <div className="space-y-3">
            <div className="grid sm:grid-cols-3 gap-2.5">
              {autoResult.checks.map((c) => (
                <div
                  key={c.id}
                  className={`p-3 rounded-lg border text-xs ${
                    c.severity === 'critical'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      : c.severity === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-300'
                  }`}
                >
                  <div className="font-bold text-base">{c.count}</div>
                  <div>{c.label}</div>
                </div>
              ))}
            </div>
            {(autoResult.expiredSubscriptionUserIds.length > 0 || autoResult.expiredCampaignIds.length > 0) && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-lg p-3">
                <span className="text-xs text-zinc-300">
                  Corrections sûres disponibles : {autoResult.expiredSubscriptionUserIds.length} abonnement(s) expiré(s) et {autoResult.expiredCampaignIds.length} campagne(s) terminée(s).
                </span>
                <button
                  type="button"
                  disabled={applyingFixes}
                  onClick={async () => {
                    setApplyingFixes(true);
                    try {
                      await onRunAutomationFixes({
                        expiredSubscriptionUserIds: autoResult.expiredSubscriptionUserIds,
                        expiredCampaignIds: autoResult.expiredCampaignIds,
                      });
                      await runServerAutomationCheck();
                    } finally {
                      setApplyingFixes(false);
                    }
                  }}
                  className="px-4 py-1.5 rounded-full bg-amber-500 text-black text-xs font-bold cursor-pointer"
                >
                  {applyingFixes ? 'Application...' : 'Appliquer les clôtures sûres'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 108 Coordinated Agents Registry */}
      <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-purple-400" />
              Registre des {AUTOMATED_AGENTS_REGISTRY.length} agents coordonnés (9 domaines)
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Aucun agent n’a accès aux paiements ni aux reversements. Toute anomalie critique est escaladée vers un administrateur humain.
            </p>
          </div>
          <button
            type="button"
            onClick={runDomainBatch}
            disabled={runningBatch}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningBatch ? 'animate-spin' : ''}`} />
            {runningBatch ? 'Exécution...' : `Exécuter la sélection (${visibleAgents.filter((a) => !disabledIds.includes(a.id)).length})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un agent par nom, code ou mission..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value as 'all' | AgentDomain)}
            className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
          >
            <option value="all">Tous les domaines (108)</option>
            {(Object.keys(AGENT_DOMAIN_LABELS) as AgentDomain[]).map((d) => (
              <option key={d} value={d}>
                {AGENT_DOMAIN_LABELS[d]} (12)
              </option>
            ))}
          </select>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
          {visibleAgents.map((agent) => {
            const enabled = !disabledIds.includes(agent.id);
            const result = lastResults[agent.id];
            return (
              <div
                key={agent.id}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  enabled ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-950/50 border-zinc-900 opacity-60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono text-purple-300">{agent.code}</div>
                    <div className="text-xs font-bold text-white leading-tight">{agent.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleAgent(agent.id)}
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full cursor-pointer ${
                      enabled ? 'bg-[#1db954]/20 text-[#1db954]' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {enabled ? 'Actif' : 'Pause'}
                  </button>
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">{agent.mission}</p>
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <Lock className="w-3 h-3" /> Sans accès financier
                  </span>
                  <span>·</span>
                  <span>Escalade humaine</span>
                </div>
                {result && (
                  <div
                    className={`text-[11px] p-2 rounded-lg border ${
                      result.status === 'action'
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                        : result.status === 'warning'
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                          : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    }`}
                  >
                    {result.summary}
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!enabled}
                    onClick={() => runSingle(agent)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[10px] font-semibold text-white cursor-pointer disabled:opacity-40"
                  >
                    <Play className="w-2.5 h-2.5" /> Exécuter
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 11 Mandatory Readiness Checklist */}
      <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-2.5">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-sky-400" />
          Vérifications obligatoires avant déploiement large
        </h3>
        <div className="grid sm:grid-cols-2 gap-2 text-xs text-zinc-300">
          {[
            'Lecture audio gratuite & téléchargements soumis aux droits',
            'Vérification manuelle des paiements avec verrou anti-doublon',
            'Reversements artistes avec preuve obligatoire',
            'Contrôle d’accès admin & délégation par groupes',
            'Modération traçable (suspension, blocage, réexamen, restauration)',
            'Export JSON de sauvegarde disponible avant toute mise en prod',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#1db954] shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
