import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Megaphone,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CHART_SCOPE_LABELS,
  DEFAULT_CERTIFICATION_TYPES,
  DEFAULT_CREATOR_PLAN_PRESETS,
  DEFAULT_TROPHY_TEMPLATES,
  OFFICIAL_AWARD_CATEGORIES,
  SOCIAL_CHART_CATEGORY_LABELS,
  TERRITORY_PRESETS,
} from '../data/creatorEcosystemPresets';
import {
  AwardCeremony,
  AwardNominee,
  AwardVotePayment,
  CeremonyPeriodicity,
  CeremonyStatus,
  CertificationType,
  ChartScopeLevel,
  CreatorCertification,
  CreatorGroup,
  CreatorTrophyAward,
  EditorialFeature,
  EditorialFeatureKind,
  NewTalentPick,
  PaymentConfig,
  PaymentNetwork,
  SocialChart,
  SocialChartCategory,
  SocialChartEntry,
  SubscriptionPlan,
  Track,
  TrophyTemplate,
  UserProfile,
} from '../types';
import { isSafeExternalUrl } from '../utils/adScheduler';
import { formatMoney } from '../utils/mediaStorage';
import { CanvasTrophyDesigner } from './CanvasTrophyDesigner';

type EcoAdminSubTab =
  | 'plans'
  | 'editorial'
  | 'groups'
  | 'certifications'
  | 'trophies'
  | 'charts'
  | 'ceremonies';

interface AdminCreatorEcosystemPanelProps {
  plans: SubscriptionPlan[];
  paymentConfig: PaymentConfig;
  networks?: PaymentNetwork[];
  users: UserProfile[];
  tracks: Track[];
  editorialFeatures: EditorialFeature[];
  creatorGroups: CreatorGroup[];
  certificationTypes: CertificationType[];
  creatorCertifications: CreatorCertification[];
  trophyTemplates: TrophyTemplate[];
  creatorTrophies: CreatorTrophyAward[];
  socialCharts: SocialChart[];
  awardCeremonies: AwardCeremony[];
  awardNominees: AwardNominee[];
  awardVotePayments?: AwardVotePayment[];
  newTalentPicks: NewTalentPick[];
  onSavePlan: (plan: SubscriptionPlan) => Promise<void>;
  onSaveEditorialFeature: (feat: Omit<EditorialFeature, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteEditorialFeature: (id: string) => Promise<void>;
  onSaveCreatorGroup: (group: Omit<CreatorGroup, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteCreatorGroup: (id: string) => Promise<void>;
  onSendGroupMessage: (group: CreatorGroup, body: string) => Promise<void>;
  onSaveCertificationType: (certType: Omit<CertificationType, 'updatedAt'>) => Promise<void>;
  onIssueCertification: (payload: {
    creator: UserProfile;
    certType: CertificationType;
    reason: string;
  }) => Promise<void>;
  onUpdateCertificationStatus: (
    cert: CreatorCertification,
    action: 'renew' | 'revoke',
    note: string
  ) => Promise<void>;
  onSaveTrophyTemplate: (tpl: Omit<TrophyTemplate, 'updatedAt'>) => Promise<void>;
  onAwardTrophy: (payload: {
    creator: UserProfile;
    trophy: TrophyTemplate;
    reason: string;
    ceremonyId?: string;
    customImageDataUrl?: string;
    catalogCardDataUrl?: string;
    sponsorName?: string;
    sponsorLogoDataUrl?: string;
    deliveryStatus?: 'pending' | 'verified' | 'delivered';
    verifiedByAgent?: string;
    publicShowcase?: boolean;
  }) => Promise<void>;
  onSaveSocialChart: (chart: Omit<SocialChart, 'updatedAt'>) => Promise<void>;
  onDeleteSocialChart: (id: string) => Promise<void>;
  onSaveAwardCeremony: (ceremony: Omit<AwardCeremony, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSaveAwardNominee: (nom: Omit<AwardNominee, 'updatedAt'>) => Promise<void>;
  onReviewVotePayment?: (
    payment: AwardVotePayment,
    decision: 'approved' | 'rejected',
    adminNote: string
  ) => Promise<void>;
  onRenewCeremonyCandidates?: (ceremony: AwardCeremony) => Promise<void>;
  onSaveNewTalentPick: (pick: Omit<NewTalentPick, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteNewTalentPick: (id: string) => Promise<void>;
}

export const AdminCreatorEcosystemPanel: React.FC<AdminCreatorEcosystemPanelProps> = ({
  plans,
  paymentConfig,
  networks = [],
  users,
  tracks,
  editorialFeatures,
  creatorGroups,
  certificationTypes,
  creatorCertifications,
  trophyTemplates,
  creatorTrophies,
  socialCharts,
  awardCeremonies,
  awardNominees,
  awardVotePayments = [],
  newTalentPicks,
  onSavePlan,
  onSaveEditorialFeature,
  onDeleteEditorialFeature,
  onSaveCreatorGroup,
  onDeleteCreatorGroup,
  onSendGroupMessage,
  onSaveCertificationType,
  onIssueCertification,
  onUpdateCertificationStatus,
  onSaveTrophyTemplate,
  onAwardTrophy,
  onSaveSocialChart,
  onDeleteSocialChart,
  onSaveAwardCeremony,
  onSaveAwardNominee,
  onReviewVotePayment,
  onRenewCeremonyCandidates,
  onSaveNewTalentPick,
  onDeleteNewTalentPick,
}) => {
  const [subTab, setSubTab] = useState<EcoAdminSubTab>('plans');
  const [busy, setBusy] = useState(false);

  // Editorial form
  const [edKind, setEdKind] = useState<EditorialFeatureKind>('editorial');
  const [edTitle, setEdTitle] = useState('');
  const [edDesc, setEdDesc] = useState('');
  const [edTargetType, setEdTargetType] = useState<'video' | 'track' | 'creator'>('track');
  const [edTargetLabel, setEdTargetLabel] = useState('');
  const [edImageUrl, setEdImageUrl] = useState('');
  const [edStart, setEdStart] = useState('');
  const [edEnd, setEdEnd] = useState('');

  // Creator group form
  const [grpName, setGrpName] = useState('');
  const [grpCriteriaType, setGrpCriteriaType] = useState<CreatorGroup['criteriaType']>('region');
  const [grpCriteriaValue, setGrpCriteriaValue] = useState('');
  const [grpEmails, setGrpEmails] = useState('');
  const [grpMsgBody, setGrpMsgBody] = useState('');

  // Certification grant form
  const [certCreatorUid, setCertCreatorUid] = useState('');
  const [certTypeId, setCertTypeId] = useState('');
  const [certReason, setCertReason] = useState('');

  // Trophy award form
  const [trCreatorUid, setTrCreatorUid] = useState('');
  const [trId, setTrId] = useState('');
  const [trReason, setTrReason] = useState('');

  // Chart computation form
  const [chCategory, setChCategory] = useState<SocialChartCategory>('best_creator');
  const [chScope, setChScope] = useState<ChartScopeLevel>('national');
  const [chTerritory, setChTerritory] = useState('Côte d’Ivoire');
  const [chPeriod, setChPeriod] = useState(
    new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  );
  const [chartDraft, setChartDraft] = useState<{
    entries: SocialChartEntry[];
    flaggedCount: number;
    note: string;
  } | null>(null);

  // Ceremony form
  const [cerTitle, setCerTitle] = useState('SOCIAL MEDIA AWARDS');
  const [cerPeriodicity, setCerPeriodicity] = useState<CeremonyPeriodicity>('annual');
  const [cerEdition, setCerEdition] = useState('Édition 2026');
  const [cerNomStart, setCerNomStart] = useState('');
  const [cerVoteStart, setCerVoteStart] = useState('');
  const [cerVoteEnd, setCerVoteEnd] = useState('');
  const [cerDate, setCerDate] = useState('');
  const [selectedCerId, setSelectedCerId] = useState('');
  const [nomCategory, setNomCategory] = useState(OFFICIAL_AWARD_CATEGORIES[0]);
  const [nomCreatorUid, setNomCreatorUid] = useState('');
  const [nomWorkTitle, setNomWorkTitle] = useState('');

  // Paid voting & Grammy Jury state
  const [cerVoteMode, setCerVoteMode] = useState<'free' | 'paid'>('free');
  const [cerVoteFee, setCerVoteFee] = useState(500);
  const [cerPlatformPct, setCerPlatformPct] = useState(30);
  const [cerAllowedNets, setCerAllowedNets] = useState<string[]>([]);
  const [cerTop5, setCerTop5] = useState<number[]>([35, 25, 18, 12, 10]);
  const [juryReport, setJuryReport] = useState<{
    totalCollected: number;
    platformAmount: number;
    prizePool: number;
    totalVotesAll: number;
    publicAnnouncement: string;
    agentReports: Array<{ agent: string; status: string; summary: string }>;
    results: Array<{
      nomineeId: string;
      creatorName: string;
      category: string;
      publicVotes: number;
      paidVotesCount: number;
      juryScore: number;
      finalRank: number;
      estimatedRewardAmount: number;
      juryVerdictNote: string;
      sharePct: number;
    }>;
  } | null>(null);
  const [voteNoteMap, setVoteNoteMap] = useState<Record<string, string>>({});
  const [proofZoom, setProofZoom] = useState<string | null>(null);
  const [copiedFb, setCopiedFb] = useState(false);

  // Subscription sync report
  const [syncReport, setSyncReport] = useState<{
    synchronized: boolean;
    message: string;
    issues: Array<{ planId: string; planName: string; issue: string }>;
  } | null>(null);

  // New talent form
  const [talCreatorUid, setTalCreatorUid] = useState('');
  const [talTrackTitle, setTalTrackTitle] = useState('');
  const [talReason, setTalReason] = useState('');

  const creatorPlans = plans.filter((p) => p.tierCode || p.targetAudience === 'artiste');

  const seedCreatorPlans = async () => {
    setBusy(true);
    try {
      for (const preset of DEFAULT_CREATOR_PLAN_PRESETS) {
        await onSavePlan({ ...preset, updatedAt: undefined });
      }
    } finally {
      setBusy(false);
    }
  };

  const seedCertTypes = async () => {
    setBusy(true);
    try {
      for (const ct of DEFAULT_CERTIFICATION_TYPES) {
        await onSaveCertificationType(ct);
      }
    } finally {
      setBusy(false);
    }
  };

  const seedTrophies = async () => {
    setBusy(true);
    try {
      for (const tr of DEFAULT_TROPHY_TEMPLATES) {
        await onSaveTrophyTemplate(tr);
      }
    } finally {
      setBusy(false);
    }
  };

  const computeChartProposal = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/creator-ecosystem/compute-charts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tracks,
          users,
          trophies: creatorTrophies,
          category: chCategory,
          scopeLevel: chScope,
          territoryLabel: chTerritory,
          periodLabel: chPeriod,
        }),
      });
      if (!res.ok) throw new Error('Calcul échoué');
      const data = await res.json();
      setChartDraft({
        entries: data.entries || [],
        flaggedCount: data.flaggedCount || 0,
        note: data.note || '',
      });
    } finally {
      setBusy(false);
    }
  };

  const publishChart = async (status: 'draft_proposal' | 'published') => {
    if (!chartDraft) return;
    await onSaveSocialChart({
      id: `sc_${chCategory}_${chScope}_${Date.now()}`,
      title: `${SOCIAL_CHART_CATEGORY_LABELS[chCategory]} — ${chTerritory}`,
      category: chCategory,
      scopeLevel: chScope,
      territoryLabel: chTerritory,
      periodLabel: chPeriod,
      status,
      entries: chartDraft.entries,
    });
    setChartDraft(null);
  };

  const suggestNominees = async () => {
    const cer = awardCeremonies.find((c) => c.id === selectedCerId) || awardCeremonies[0];
    if (!cer) return;
    setBusy(true);
    try {
      const res = await fetch('/api/creator-ecosystem/prepare-nominations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tracks, category: nomCategory }),
      });
      if (!res.ok) return;
      const data = await res.json();
      for (const prop of (data.proposals || []).slice(0, 3)) {
        await onSaveAwardNominee({
          id: `nom_${cer.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ceremonyId: cer.id,
          category: nomCategory,
          creatorUid: prop.creatorUid,
          creatorName: prop.creatorName,
          workId: prop.workId,
          workTitle: prop.workTitle,
          viewsSnapshot: prop.viewsSnapshot,
          likesSnapshot: prop.likesSnapshot,
          publicVotes: 0,
          isWinner: false,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const runSubscriptionSyncCheck = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/subscriptions/sync-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plans, currencySymbol: paymentConfig.currencySymbol }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setSyncReport({
        synchronized: Boolean(data.synchronized),
        message: String(data.message || ''),
        issues: Array.isArray(data.issues) ? data.issues : [],
      });
    } finally {
      setBusy(false);
    }
  };

  const runJuryAndSplit = async (cer: AwardCeremony) => {
    setBusy(true);
    try {
      const nomList = awardNominees.filter((n) => n.ceremonyId === cer.id);
      const approvedPayments = awardVotePayments.filter(
        (p) => p.ceremonyId === cer.id && p.status === 'approved'
      );
      const res = await fetch('/api/awards/compute-jury-split', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ceremony: cer,
          nominees: nomList,
          approvedPayments,
          currencySymbol: paymentConfig.currencySymbol,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setJuryReport(data);
    } finally {
      setBusy(false);
    }
  };

  const applyJuryReportToFirestore = async (cer: AwardCeremony) => {
    if (!juryReport) return;
    setBusy(true);
    try {
      const cerNominees = awardNominees.filter((n) => n.ceremonyId === cer.id);
      for (const r of juryReport.results) {
        const nom = cerNominees.find((n) => n.id === r.nomineeId);
        if (!nom) continue;
        await onSaveAwardNominee({
          ...nom,
          paidVotesCount: r.paidVotesCount,
          juryScore: r.juryScore,
          finalRank: r.finalRank,
          estimatedRewardAmount: r.estimatedRewardAmount,
          juryVerdictNote: r.juryVerdictNote,
        });
      }
      await onSaveAwardCeremony({
        ...cer,
        publicAnnouncement: juryReport.publicAnnouncement,
      });
    } finally {
      setBusy(false);
    }
  };

  const toggleNetSelection = (list: string[], id: string): string[] =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 bg-zinc-950 border border-zinc-800 rounded-xl overflow-x-auto">
        {(
          [
            { id: 'plans', label: `Abonnements (${creatorPlans.length})`, icon: Crown },
            { id: 'editorial', label: `Éditorial (${editorialFeatures.length})`, icon: Megaphone },
            { id: 'groups', label: `Groupes (${creatorGroups.length})`, icon: Users },
            { id: 'certifications', label: `Certifications (${creatorCertifications.length})`, icon: BadgeCheck },
            { id: 'trophies', label: `Trophées (${creatorTrophies.length})`, icon: Trophy },
            { id: 'charts', label: `Charts (${socialCharts.length})`, icon: Award },
            { id: 'ceremonies', label: `Awards & Talents (${awardCeremonies.length})`, icon: Sparkles },
          ] as { id: EcoAdminSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === t.id ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${subTab === t.id ? 'text-[#FFB800]' : ''}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. CREATOR SUBSCRIPTIONS */}
      {subTab === 'plans' && (
        <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">Formules Créateurs (Gratuit, Starter, Pro, Premium)</h3>
              <p className="text-xs text-zinc-400">
                Aucun abonnement ne garantit artificiellement des vues, des likes, un classement ou une certification.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={runSubscriptionSyncCheck}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#1DB954]" />
                Vérifier synchronisation
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={seedCreatorPlans}
                className="px-4 py-2 rounded-full bg-[#FFB800] text-black text-xs font-bold cursor-pointer"
              >
                Initialiser les 4 formules
              </button>
            </div>
          </div>
          {syncReport && (
            <div
              className={`rounded-xl p-3 border text-xs space-y-1.5 ${
                syncReport.synchronized
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              <div className="font-bold flex items-center gap-2">
                {syncReport.synchronized ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                <span>Agent de synchronisation : {syncReport.message}</span>
              </div>
              {syncReport.issues.map((it, i) => (
                <div key={`${it.planId}-${i}`} className="text-[11px]">
                  · <strong>{it.planName}</strong> : {it.issue}
                </div>
              ))}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            {creatorPlans.map((p) => (
              <div key={p.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-white text-sm">{p.name}</strong>
                  <span className="text-[#1DB954] font-bold">
                    {p.price} {paymentConfig.currencySymbol}
                  </span>
                </div>
                <div className="text-zinc-400">
                  Quotas : {p.maxVideosPerMonth ?? p.limits?.monthlyUploads ?? 0} vidéos/mois · {p.limits?.storageGb ?? 0} Go · Essai {p.trialDays ?? 0}j · Remise {p.discountPct ?? 0}%
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onSavePlan({ ...p, isActive: !p.isActive })}
                    className="px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-200 cursor-pointer"
                  >
                    {p.isActive ? 'Désactiver' : 'Activer'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSavePlan({ ...p, discountPct: p.discountPct === 20 ? 0 : 20, discountLabel: 'Promo spéciale' })
                    }
                    className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-[#1DB954] cursor-pointer"
                  >
                    {p.discountPct === 20 ? 'Retirer -20%' : 'Appliquer -20%'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. EDITORIAL FEATURES */}
      {subTab === 'editorial' && (
        <div className="space-y-4">
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Créer une mise en avant éditoriale (distincte des pubs « Sponsorisé »)</h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <select
                value={edKind}
                onChange={(e) => setEdKind(e.target.value as EditorialFeatureKind)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="editorial">Sélection éditoriale</option>
                <option value="featured_creator">Créateur à la une</option>
                <option value="thematic_collection">Sélection thématique</option>
                <option value="discovery_week">Semaine de découverte</option>
                <option value="new_talent">Nouveau talent</option>
              </select>
              <select
                value={edTargetType}
                onChange={(e) => setEdTargetType(e.target.value as 'video' | 'track' | 'creator')}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="track">Titre / Audio</option>
                <option value="video">Vidéo</option>
                <option value="creator">Créateur</option>
              </select>
              <input
                type="text"
                value={edTargetLabel}
                onChange={(e) => setEdTargetLabel(e.target.value)}
                placeholder="Nom du créateur / titre ciblé"
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={edTitle}
              onChange={(e) => setEdTitle(e.target.value)}
              placeholder="Titre de la mise en avant..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
            <textarea
              rows={2}
              value={edDesc}
              onChange={(e) => setEdDesc(e.target.value)}
              placeholder="Pourquoi ce contenu est sélectionné..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="date"
                value={edStart}
                onChange={(e) => setEdStart(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
              <input
                type="date"
                value={edEnd}
                onChange={(e) => setEdEnd(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
              <input
                type="url"
                value={edImageUrl}
                onChange={(e) => setEdImageUrl(e.target.value)}
                placeholder="Image HTTPS (optionnel)"
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (edTitle.trim().length < 2) return;
                if (edImageUrl.trim() && !isSafeExternalUrl(edImageUrl.trim())) return;
                await onSaveEditorialFeature({
                  id: `ed_${Date.now()}`,
                  kind: edKind,
                  title: edTitle.trim(),
                  description: edDesc.trim(),
                  targetType: edTargetType,
                  targetLabel: edTargetLabel.trim() || undefined,
                  imageUrl: edImageUrl.trim() || undefined,
                  startDate: edStart || undefined,
                  endDate: edEnd || undefined,
                  sortOrder: editorialFeatures.length + 1,
                  isActive: true,
                  createdByEmail: '',
                });
                setEdTitle('');
                setEdDesc('');
                setEdTargetLabel('');
                setEdImageUrl('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Publier en éditorial
            </button>
          </div>
          <div className="space-y-2">
            {editorialFeatures.map((f) => (
              <div key={f.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <strong className="text-white">{f.title}</strong>
                  <span className="text-zinc-400 ml-2">({f.kind}) {f.targetLabel ? `· ${f.targetLabel}` : ''}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteEditorialFeature(f.id)}
                  className="p-1.5 rounded-full bg-rose-500/15 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. CREATOR GROUPS & MESSAGING */}
      {subTab === 'groups' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Créer un groupe de créateurs</h3>
            <input
              type="text"
              value={grpName}
              onChange={(e) => setGrpName(e.target.value)}
              placeholder="Ex. Créateurs Abidjan — Humour"
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={grpCriteriaType}
                onChange={(e) => setGrpCriteriaType(e.target.value as CreatorGroup['criteriaType'])}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="region">Par région</option>
                <option value="category">Par catégorie</option>
                <option value="tier">Par niveau</option>
                <option value="status">Par statut</option>
              </select>
              <input
                type="text"
                value={grpCriteriaValue}
                onChange={(e) => setGrpCriteriaValue(e.target.value)}
                placeholder="Ex. Côte d’Ivoire"
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              value={grpEmails}
              onChange={(e) => setGrpEmails(e.target.value)}
              placeholder="E-mails des créateurs (séparés par virgule)"
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
            <button
              type="button"
              onClick={async () => {
                if (grpName.trim().length < 2) return;
                const emails = Array.from(
                  new Set(grpEmails.split(/[,;\n]/).map((e) => e.trim().toLowerCase()).filter((e) => e.includes('@')))
                );
                await onSaveCreatorGroup({
                  id: `cg_${Date.now()}`,
                  name: grpName.trim(),
                  criteriaType: grpCriteriaType,
                  criteriaValue: grpCriteriaValue.trim() || 'Tous',
                  memberEmails: emails,
                  createdByEmail: '',
                });
                setGrpName('');
                setGrpEmails('');
              }}
              className="px-4 py-2 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
            >
              Enregistrer le groupe
            </button>
          </div>
          <div className="space-y-3">
            <textarea
              rows={2}
              value={grpMsgBody}
              onChange={(e) => setGrpMsgBody(e.target.value)}
              placeholder="Message / invitation officielle à envoyer au groupe sélectionné..."
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
            {creatorGroups.map((g) => (
              <div key={g.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-white">{g.name}</strong>
                  <span className="text-zinc-400">{g.memberEmails.length} membre(s)</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!grpMsgBody.trim()) return;
                      await onSendGroupMessage(g, grpMsgBody.trim());
                      setGrpMsgBody('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#8B2DF5] text-white font-semibold cursor-pointer"
                  >
                    <Send className="w-3 h-3" /> Envoyer
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCreatorGroup(g.id)}
                    className="p-1.5 rounded-full bg-rose-500/15 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. CERTIFICATIONS */}
      {subTab === 'certifications' && (
        <div className="space-y-4">
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">Attribution de certifications officielles</h3>
              <button
                type="button"
                disabled={busy}
                onClick={seedCertTypes}
                className="px-3 py-1.5 rounded-full bg-zinc-800 text-xs font-semibold text-white cursor-pointer"
              >
                Charger les 6 badges officiels
              </button>
            </div>
            <p className="text-[11px] text-amber-200">
              Règle stricte : un abonnement payant n’accorde jamais automatiquement une certification.
            </p>
            <div className="grid sm:grid-cols-3 gap-2">
              <select
                value={certCreatorUid}
                onChange={(e) => setCertCreatorUid(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="">Choisir un créateur...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName} ({u.email})
                  </option>
                ))}
              </select>
              <select
                value={certTypeId}
                onChange={(e) => setCertTypeId(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="">Type de certification...</option>
                {certificationTypes.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.symbol} {ct.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={certReason}
                onChange={(e) => setCertReason(e.target.value)}
                placeholder="Motif / justification..."
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                const creator = users.find((u) => u.uid === certCreatorUid);
                const ct = certificationTypes.find((c) => c.id === certTypeId);
                if (!creator || !ct) return;
                await onIssueCertification({
                  creator,
                  certType: ct,
                  reason: certReason.trim() || 'Attribution validée après examen.',
                });
                setCertReason('');
              }}
              className="px-4 py-2 rounded-full bg-sky-500 text-black text-xs font-bold cursor-pointer"
            >
              Attribuer la certification
            </button>
          </div>
          <div className="space-y-2">
            {creatorCertifications.map((cert) => (
              <div key={cert.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span style={{ color: cert.color }} className="mr-1.5">{cert.symbol}</span>
                  <strong className="text-white">{cert.creatorName}</strong>
                  <span className="text-zinc-400 ml-2">{cert.typeName} · {cert.status}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateCertificationStatus(cert, 'renew', 'Renouvellement validé.')}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-[#1DB954] cursor-pointer"
                  >
                    Renouveler
                  </button>
                  {cert.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => onUpdateCertificationStatus(cert, 'revoke', 'Retrait administratif.')}
                      className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 cursor-pointer"
                    >
                      Retirer
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. TROPHIES STUDIO & CANVAS DESIGNER */}
      {subTab === 'trophies' && (
        <div className="space-y-4">
          <CanvasTrophyDesigner
            users={users}
            trophyTemplates={trophyTemplates}
            awardCeremonies={awardCeremonies}
            onSaveTrophyTemplate={onSaveTrophyTemplate}
            onAwardTrophy={onAwardTrophy}
          />
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white">Remise rapide d’un trophée du catalogue</h3>
              <button
                type="button"
                disabled={busy}
                onClick={seedTrophies}
                className="px-3 py-1.5 rounded-full bg-zinc-800 text-xs font-semibold text-white cursor-pointer"
              >
                Charger les 8 trophées officiels
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              <select
                value={trCreatorUid}
                onChange={(e) => setTrCreatorUid(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="">Choisir un créateur...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.displayName}
                  </option>
                ))}
              </select>
              <select
                value={trId}
                onChange={(e) => setTrId(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="">Choisir un trophée...</option>
                {trophyTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={trReason}
                onChange={(e) => setTrReason(e.target.value)}
                placeholder="Motif de remise..."
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                const creator = users.find((u) => u.uid === trCreatorUid);
                const trophy = trophyTemplates.find((t) => t.id === trId);
                if (!creator || !trophy) return;
                await onAwardTrophy({
                  creator,
                  trophy,
                  reason: trReason.trim() || 'Lauréat officiel Sonora.',
                });
                setTrReason('');
              }}
              className="px-4 py-2 rounded-full bg-[#FFB800] text-black text-xs font-bold cursor-pointer"
            >
              Remettre en vitrine profil
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2">
            {creatorTrophies.map((aw) => (
              <div key={aw.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-3 flex items-start gap-3 text-xs">
                {aw.customImageDataUrl && (
                  <img
                    src={aw.customImageDataUrl}
                    alt={aw.trophyName}
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-amber-500/40"
                  />
                )}
                <div className="min-w-0">
                  <strong className="text-white">{aw.trophyName}</strong>
                  <div className="text-purple-200">{aw.creatorName}</div>
                  <div className="text-zinc-400">{aw.reason}</div>
                  {aw.catalogCardDataUrl && (
                    <div className="text-[10px] text-[#FFB800] mt-0.5">Carte canevas attachée à la vitrine</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. SOCIAL MEDIA CHARTS & ANTI-FRAUD */}
      {subTab === 'charts' && (
        <div className="space-y-4">
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Générateur de classements officiels & anti-fraude</h3>
            <div className="grid sm:grid-cols-4 gap-2">
              <select
                value={chCategory}
                onChange={(e) => setChCategory(e.target.value as SocialChartCategory)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                {(Object.keys(SOCIAL_CHART_CATEGORY_LABELS) as SocialChartCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {SOCIAL_CHART_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
              <select
                value={chScope}
                onChange={(e) => {
                  const sc = e.target.value as ChartScopeLevel;
                  setChScope(sc);
                  setChTerritory(TERRITORY_PRESETS[sc][0] || 'Côte d’Ivoire');
                }}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                {(Object.keys(CHART_SCOPE_LABELS) as ChartScopeLevel[]).map((k) => (
                  <option key={k} value={k}>
                    {CHART_SCOPE_LABELS[k]}
                  </option>
                ))}
              </select>
              <select
                value={chTerritory}
                onChange={(e) => setChTerritory(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                {TERRITORY_PRESETS[chScope].map((ter) => (
                  <option key={ter} value={ter}>
                    {ter}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={chPeriod}
                onChange={(e) => setChPeriod(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={computeChartProposal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              Calculer la proposition serveur
            </button>

            {chartDraft && (
              <div className="space-y-3 bg-zinc-950 border border-zinc-800 rounded-xl p-4">
                <div className="text-xs flex items-center gap-2 text-amber-200">
                  {chartDraft.flaggedCount > 0 ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-[#1DB954]" />}
                  <span>{chartDraft.note}</span>
                </div>
                <div className="space-y-1 text-xs">
                  {chartDraft.entries.map((e) => (
                    <div key={e.creatorUid} className="flex justify-between gap-2 text-zinc-300">
                      <span>#{e.rank} {e.creatorName} {e.flagged ? '⚠' : ''}</span>
                      <span>{e.views} vues · {e.interactions} likes</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => publishChart('published')}
                    className="px-4 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
                  >
                    Valider & publier officiellement
                  </button>
                  <button
                    type="button"
                    onClick={() => publishChart('draft_proposal')}
                    className="px-4 py-1.5 rounded-full bg-zinc-800 text-zinc-200 text-xs cursor-pointer"
                  >
                    Sauvegarder en brouillon
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            {socialCharts.map((sc) => (
              <div key={sc.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <strong className="text-white">{sc.title}</strong>
                  <span className="text-zinc-400 ml-2">{sc.periodLabel} · {sc.status === 'published' ? 'Publié' : 'Brouillon'}</span>
                </div>
                <div className="flex items-center gap-2">
                  {sc.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() => onSaveSocialChart({ ...sc, status: 'published' })}
                      className="px-2.5 py-1 rounded-full bg-[#1DB954] text-black font-bold cursor-pointer"
                    >
                      Publier
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteSocialChart(sc.id)}
                    className="p-1.5 rounded-full bg-rose-500/15 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. CEREMONIES, PAID VOTING, GRAMMY JURY & NEW TALENTS */}
      {subTab === 'ceremonies' && (
        <div className="space-y-5">
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Programmer une cérémonie SOCIAL MEDIA AWARDS</h3>
            <div className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={cerTitle}
                onChange={(e) => setCerTitle(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
              <select
                value={cerPeriodicity}
                onChange={(e) => setCerPeriodicity(e.target.value as CeremonyPeriodicity)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              >
                <option value="monthly">Mensuelle</option>
                <option value="quarterly">Trimestrielle</option>
                <option value="annual">Annuelle</option>
              </select>
              <input
                type="text"
                value={cerEdition}
                onChange={(e) => setCerEdition(e.target.value)}
                className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <div className="grid sm:grid-cols-4 gap-2 text-xs">
              <input type="date" value={cerNomStart} onChange={(e) => setCerNomStart(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white" />
              <input type="date" value={cerVoteStart} onChange={(e) => setCerVoteStart(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white" />
              <input type="date" value={cerVoteEnd} onChange={(e) => setCerVoteEnd(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white" />
              <input type="date" value={cerDate} onChange={(e) => setCerDate(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white" />
            </div>

            {/* Paid / Free Vote Settings */}
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-3 text-xs">
              <div className="grid sm:grid-cols-3 gap-2">
                <select
                  value={cerVoteMode}
                  onChange={(e) => setCerVoteMode(e.target.value as 'free' | 'paid')}
                  className="px-3 py-2 rounded-lg bg-[#121212] border border-zinc-800 text-white"
                >
                  <option value="free">Vote gratuit</option>
                  <option value="paid">Vote électoral payant (Mobile Money)</option>
                </select>
                {cerVoteMode === 'paid' && (
                  <>
                    <input
                      type="number"
                      min={0}
                      value={cerVoteFee}
                      onChange={(e) => setCerVoteFee(Math.max(0, Number(e.target.value) || 0))}
                      placeholder={`Prix/vote (${paymentConfig.currencySymbol})`}
                      className="px-3 py-2 rounded-lg bg-[#121212] border border-zinc-800 text-white"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={cerPlatformPct}
                      onChange={(e) => setCerPlatformPct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                      placeholder="Part plateforme (%)"
                      className="px-3 py-2 rounded-lg bg-[#121212] border border-zinc-800 text-white"
                    />
                  </>
                )}
              </div>
              {cerVoteMode === 'paid' && (
                <>
                  <div className="space-y-1">
                    <span className="text-[11px] text-zinc-400">Répartition Top-5 (%) sur la cagnotte lauréats :</span>
                    <div className="grid grid-cols-5 gap-2">
                      {cerTop5.map((pct, idx) => (
                        <label key={idx} className="space-y-0.5 text-[10px] text-zinc-400">
                          <span>#{idx + 1} (%)</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={pct}
                            onChange={(e) => {
                              const next = [...cerTop5];
                              next[idx] = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                              setCerTop5(next);
                            }}
                            className="w-full px-2 py-1 rounded bg-[#121212] border border-zinc-800 text-white"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                  {networks.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[11px] text-zinc-400">Réseaux Mobile Money autorisés :</span>
                      <div className="flex flex-wrap gap-1.5">
                        {networks.filter((n) => n.isActive).map((n) => {
                          const on = cerAllowedNets.includes(n.id);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => setCerAllowedNets(toggleNetSelection(cerAllowedNets, n.id))}
                              className={`px-2.5 py-1 rounded-full text-[11px] cursor-pointer border ${
                                on
                                  ? 'bg-emerald-500/20 border-[#1DB954] text-emerald-200'
                                  : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                              }`}
                            >
                              {n.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                const today = new Date().toISOString().slice(0, 10);
                await onSaveAwardCeremony({
                  id: `cer_${Date.now()}`,
                  title: cerTitle.trim() || 'SOCIAL MEDIA AWARDS',
                  periodicity: cerPeriodicity,
                  editionLabel: cerEdition.trim() || 'Édition',
                  description: 'Cérémonie officielle récompensant les meilleurs créateurs et œuvres de Sonora.',
                  rules:
                    cerVoteMode === 'paid'
                      ? 'Vote électoral payant vérifié par Mobile Money. Les 5 premiers se partagent la cagnotte lauréats après validation admin.'
                      : '1 vote authentifié par compte et par catégorie. Validation finale par le jury et la direction.',
                  categories: OFFICIAL_AWARD_CATEGORIES,
                  responsibles: [],
                  nominationStart: cerNomStart || today,
                  votingStart: cerVoteStart || today,
                  votingEnd: cerVoteEnd || today,
                  ceremonyDate: cerDate || today,
                  status: 'voting',
                  voteMode: cerVoteMode,
                  voteFee: cerVoteMode === 'paid' ? cerVoteFee : 0,
                  allowedNetworkIds: cerAllowedNets,
                  platformSharePct: cerPlatformPct,
                  top5SharesPct: cerTop5,
                  roundNumber: 1,
                  publishedForShare: false,
                  createdByEmail: '',
                });
              }}
              className="px-4 py-2 rounded-full bg-[#FFB800] text-black text-xs font-bold cursor-pointer"
            >
              Créer la cérémonie
            </button>
          </div>

          {awardCeremonies.length > 0 && (() => {
            const cer = awardCeremonies.find((c) => c.id === (selectedCerId || awardCeremonies[0]?.id)) || awardCeremonies[0];
            const cerPayments = awardVotePayments.filter((p) => p.ceremonyId === cer.id);
            const pendingDeposits = cerPayments.filter((p) => p.status === 'submitted');
            return (
              <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-white uppercase">
                    Gestion des nominés, Jury & Répartition Top-5
                  </h4>
                  <select
                    value={cer.id}
                    onChange={(e) => {
                      setSelectedCerId(e.target.value);
                      setJuryReport(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
                  >
                    {awardCeremonies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} · {c.editionLabel} ({c.voteMode === 'paid' ? 'Payant' : 'Gratuit'})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Status & Renewal & Paid Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(['nominations', 'voting', 'deliberation', 'completed'] as CeremonyStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onSaveAwardCeremony({ ...cer, status: st })}
                        className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                          cer.status === st ? 'bg-[#1DB954] text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveAwardCeremony({
                          ...cer,
                          voteMode: cer.voteMode === 'paid' ? 'free' : 'paid',
                          voteFee: cer.voteFee || 500,
                          platformSharePct: cer.platformSharePct ?? 30,
                          top5SharesPct: cer.top5SharesPct || [35, 25, 18, 12, 10],
                        })
                      }
                      className="px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-[#FFB800] cursor-pointer"
                    >
                      Mode : {cer.voteMode === 'paid' ? `Payant (${cer.voteFee || 0} ${paymentConfig.currencySymbol})` : 'Gratuit'} (basculer)
                    </button>
                    {onRenewCeremonyCandidates && (
                      <button
                        type="button"
                        onClick={() => onRenewCeremonyCandidates(cer)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-500/40 text-sky-300 text-[11px] font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Renouveler candidats (session #{(cer.roundNumber || 1) + 1})
                      </button>
                    )}
                  </div>
                </div>

                {/* Add Nominee */}
                <div className="grid sm:grid-cols-3 gap-2">
                  <select value={nomCategory} onChange={(e) => setNomCategory(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white">
                    {OFFICIAL_AWARD_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select value={nomCreatorUid} onChange={(e) => setNomCreatorUid(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white">
                    <option value="">Créateur nominé...</option>
                    {users.map((u) => (
                      <option key={u.uid} value={u.uid}>{u.displayName}</option>
                    ))}
                  </select>
                  <input type="text" value={nomWorkTitle} onChange={(e) => setNomWorkTitle(e.target.value)} placeholder="Titre de l’œuvre" className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const creator = users.find((u) => u.uid === nomCreatorUid);
                      if (!creator) return;
                      await onSaveAwardNominee({
                        id: `nom_${cer.id}_${Date.now()}`,
                        ceremonyId: cer.id,
                        category: nomCategory,
                        creatorUid: creator.uid,
                        creatorName: creator.displayName,
                        workTitle: nomWorkTitle.trim() || 'Œuvre officielle',
                        viewsSnapshot: 0,
                        likesSnapshot: 0,
                        publicVotes: 0,
                        paidVotesCount: 0,
                        isWinner: false,
                      });
                      setNomWorkTitle('');
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
                  >
                    Ajouter nominé
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={suggestNominees}
                    className="px-4 py-1.5 rounded-full bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer"
                  >
                    Proposer des nominés (serveur)
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runJuryAndSplit(cer)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFB800] text-black text-xs font-bold cursor-pointer"
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    Lancer Jury & Calcul Top-5
                  </button>
                </div>

                {/* Multi-Agent Jury & Top-5 Split Report */}
                {juryReport && (
                  <div className="bg-zinc-950 border border-[#FFB800]/40 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-[#FFB800]">Rapport du Jury multi-agents (validation humaine requise)</strong>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => applyJuryReportToFirestore(cer)}
                          className="px-3 py-1 rounded-full bg-[#1DB954] text-black font-bold cursor-pointer"
                        >
                          Enregistrer notes & rangs
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveAwardCeremony({
                              ...cer,
                              publicAnnouncement: juryReport.publicAnnouncement,
                              publishedForShare: !cer.publishedForShare,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFB800] text-black font-bold cursor-pointer"
                        >
                          <Share2 className="w-3 h-3" />
                          {cer.publishedForShare ? 'Retirer annonce' : 'Publier pour Facebook'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(juryReport.publicAnnouncement).catch(() => {});
                            setCopiedFb(true);
                            setTimeout(() => setCopiedFb(false), 2000);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-zinc-800 text-white font-semibold cursor-pointer"
                        >
                          {copiedFb ? <Check className="w-3 h-3 text-[#1DB954]" /> : <Copy className="w-3 h-3" />}
                          {copiedFb ? 'Copié' : 'Copier'}
                        </button>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2">
                      {juryReport.agentReports.map((ag) => (
                        <div key={ag.agent} className="bg-[#121212] border border-zinc-800 rounded-lg p-2.5">
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {ag.status === 'ok' ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1DB954]" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5 text-[#FFB800]" />
                            )}
                            {ag.agent}
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">{ag.summary}</p>
                        </div>
                      ))}
                    </div>

                    {cer.voteMode === 'paid' && (
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-[#121212] border border-zinc-800 rounded-lg p-2">
                          <div className="text-[10px] text-zinc-400">Collecté validé</div>
                          <div className="font-extrabold text-white">{formatMoney(juryReport.totalCollected, paymentConfig.currencySymbol)}</div>
                        </div>
                        <div className="bg-[#121212] border border-zinc-800 rounded-lg p-2">
                          <div className="text-[10px] text-zinc-400">Part plateforme</div>
                          <div className="font-extrabold text-sky-300">{formatMoney(juryReport.platformAmount, paymentConfig.currencySymbol)}</div>
                        </div>
                        <div className="bg-[#121212] border border-zinc-800 rounded-lg p-2">
                          <div className="text-[10px] text-zinc-400">Cagnotte Top-5</div>
                          <div className="font-extrabold text-[#1DB954]">{formatMoney(juryReport.prizePool, paymentConfig.currencySymbol)}</div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-1 max-h-48 overflow-y-auto">
                      {juryReport.results.slice(0, 10).map((r) => (
                        <div key={r.nomineeId} className="flex flex-wrap justify-between gap-2 text-[11px] bg-[#121212] rounded-lg px-3 py-1.5 border border-zinc-800">
                          <span className="text-white">
                            <strong className="text-[#FFB800]">#{r.finalRank}</strong> {r.creatorName} · {r.publicVotes} vote(s) · Jury {r.juryScore}/100
                          </span>
                          {cer.voteMode === 'paid' && r.estimatedRewardAmount > 0 && (
                            <span className="text-[#1DB954] font-bold">
                              {r.sharePct}% = {formatMoney(r.estimatedRewardAmount, paymentConfig.currencySymbol)}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Paid Vote Deposit Validation Queue */}
                {cerPayments.length > 0 && onReviewVotePayment && (
                  <div className="border-t border-zinc-800 pt-4 space-y-2">
                    <h5 className="text-xs font-bold text-white uppercase">
                      Dépôts Mobile Money pour votes ({pendingDeposits.length} en attente / {cerPayments.length} total)
                    </h5>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {cerPayments.map((vp) => (
                        <div key={vp.id} className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-2 text-xs">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="font-bold text-white">
                                {vp.voterName} → <span className="text-[#FFB800]">{vp.nomineeName}</span> ({vp.votesCount} vote(s))
                              </div>
                              <div className="text-[11px] text-zinc-400">
                                {vp.networkName} · De {vp.senderPhone} · Réf <span className="font-mono text-zinc-200">{vp.referenceCode}</span>
                              </div>
                              <div className="text-[11px]">
                                Déclaré : <strong className="text-white">{formatMoney(vp.declaredAmount, paymentConfig.currencySymbol)}</strong> · Attendu :{' '}
                                <strong className="text-[#1DB954]">{formatMoney(vp.expectedAmount, paymentConfig.currencySymbol)}</strong>
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-bold ${
                                vp.status === 'approved' ? 'text-[#1DB954]' : vp.status === 'rejected' ? 'text-rose-400' : 'text-[#FFB800]'
                              }`}
                            >
                              {vp.status === 'approved' ? 'Validé' : vp.status === 'rejected' ? 'Refusé' : 'En attente'}
                            </span>
                          </div>
                          {vp.screenshotPreview && (
                            <button
                              type="button"
                              onClick={() => setProofZoom(vp.screenshotPreview || null)}
                              className="text-[11px] text-sky-300 hover:underline cursor-pointer"
                            >
                              Voir la capture de confirmation
                            </button>
                          )}
                          {vp.status === 'submitted' && (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={voteNoteMap[vp.id] || ''}
                                onChange={(e) => setVoteNoteMap((prev) => ({ ...prev, [vp.id]: e.target.value }))}
                                placeholder="Note / motif..."
                                className="flex-1 min-w-[160px] px-2.5 py-1 rounded bg-[#121212] border border-zinc-800 text-[11px] text-white"
                              />
                              <button
                                type="button"
                                onClick={() => onReviewVotePayment(vp, 'approved', voteNoteMap[vp.id] || 'Dépôt vérifié et crédité.')}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#1DB954] text-black font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" /> Approuver (+{vp.votesCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => onReviewVotePayment(vp, 'rejected', voteNoteMap[vp.id] || 'Dépôt non vérifié / référence invalide.')}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 font-bold cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Refuser
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Nominees List */}
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {awardNominees
                    .filter((n) => n.ceremonyId === cer.id)
                    .sort((a, b) => (a.finalRank ?? 999) - (b.finalRank ?? 999) || b.publicVotes - a.publicVotes)
                    .map((n) => (
                      <div key={n.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          {n.finalRank && <span className="text-[#FFB800] font-bold mr-1.5">#{n.finalRank}</span>}
                          <strong className="text-white">{n.creatorName}</strong>
                          <span className="text-zinc-400 ml-2">
                            {n.category} · {n.workTitle} · {n.publicVotes} vote(s)
                            {typeof n.juryScore === 'number' ? ` · Jury ${n.juryScore}` : ''}
                            {(n.estimatedRewardAmount || 0) > 0
                              ? ` · Prime ${formatMoney(n.estimatedRewardAmount || 0, paymentConfig.currencySymbol)}`
                              : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSaveAwardNominee({ ...n, isWinner: !n.isWinner })}
                          className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                            n.isWinner ? 'bg-[#FFB800] text-black' : 'bg-zinc-800 text-zinc-200'
                          }`}
                        >
                          {n.isWinner ? 'Gagnant ★' : 'Désigner gagnant'}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            );
          })()}

          {proofZoom && (
            <div
              className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
              onClick={() => setProofZoom(null)}
            >
              <img src={proofZoom} alt="Preuve Mobile Money" className="max-w-lg max-h-[85vh] rounded-xl border border-zinc-700" />
            </div>
          )}

          {/* New Talents */}
          <div className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase">Programme Nouveaux Talents</h4>
            <div className="grid sm:grid-cols-3 gap-2">
              <select value={talCreatorUid} onChange={(e) => setTalCreatorUid(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white">
                <option value="">Sélectionner un talent...</option>
                {users.map((u) => (
                  <option key={u.uid} value={u.uid}>{u.displayName}</option>
                ))}
              </select>
              <input type="text" value={talTrackTitle} onChange={(e) => setTalTrackTitle(e.target.value)} placeholder="Titre / vidéo remarqué" className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white" />
              <input type="text" value={talReason} onChange={(e) => setTalReason(e.target.value)} placeholder="Motif de découverte..." className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white" />
            </div>
            <button
              type="button"
              onClick={async () => {
                const creator = users.find((u) => u.uid === talCreatorUid);
                if (!creator) return;
                await onSaveNewTalentPick({
                  id: `tal_${Date.now()}`,
                  creatorUid: creator.uid,
                  creatorName: creator.displayName,
                  creatorEmail: creator.email,
                  trackTitle: talTrackTitle.trim() || undefined,
                  reason: talReason.trim() || 'Talent prometteur repéré par la direction.',
                  badgeLabel: 'Découverte Sonora',
                  status: 'promoted',
                  addedByEmail: '',
                });
                setTalTrackTitle('');
                setTalReason('');
              }}
              className="px-4 py-1.5 rounded-full bg-sky-500 text-black text-xs font-bold cursor-pointer"
            >
              Ajouter au programme
            </button>
            <div className="space-y-1.5">
              {newTalentPicks.map((p) => (
                <div key={p.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 flex items-center justify-between text-xs">
                  <span><strong className="text-white">{p.creatorName}</strong> — {p.badgeLabel}</span>
                  <button type="button" onClick={() => onDeleteNewTalentPick(p.id)} className="text-rose-400 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
