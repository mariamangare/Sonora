import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BadgeCheck,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Compass,
  Flag,
  Flame,
  Globe,
  GraduationCap,
  Handshake,
  Heart,
  Landmark,
  LifeBuoy,
  Lock,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Vote,
} from 'lucide-react';
import {
  ACADEMY_CATEGORY_LABELS,
  FESTIVAL_SCOPE_LABELS,
  RECORD_TYPE_LABELS,
  SUPPORT_CATEGORY_LABELS,
} from '../data/organizationsPresets';
import {
  AcademyCertificate,
  AcademyCourse,
  AdCampaign,
  AdvertiserProfile,
  AmbassadorProfile,
  AwardCeremony,
  AwardNominee,
  BrandPartnershipProposal,
  ChallengeEntry,
  ChallengeVote,
  Community,
  CommunityPost,
  CreatorChallenge,
  CreatorCertification,
  CreatorCollaboration,
  CreatorFestival,
  CreatorRecord,
  CreatorTrophyAward,
  NewTalentPick,
  OrgNotification,
  OrgSettings,
  PaymentConfig,
  SocialChart,
  SupportTicket,
  SupportTicketCategory,
  Track,
  UserProfile,
} from '../types';
import { isSafeExternalUrl } from '../utils/adScheduler';
import { formatMoney } from '../utils/mediaStorage';

export type HubSectionKey =
  | 'communities'
  | 'festivals'
  | 'ambassadors'
  | 'collaborations'
  | 'brands'
  | 'academy'
  | 'records'
  | 'regional'
  | 'challenges'
  | 'museum'
  | 'support'
  | 'observatory';

interface ObservatoryData {
  computedAt: string;
  privacyNotice: string;
  kpis: Record<string, number>;
  categoryTrends: { category: string; tracks: number; views: number }[];
  regionalPerformance: { region: string; creators: number; communities: number }[];
  safetyIndicators: {
    pendingReports: number;
    openSupportTickets: number;
    suspendedOrBlockedAccounts: number;
    qualityScorePct: number;
  };
}

interface OrganizationsHubViewProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  currentUid?: string;
  paymentConfig: PaymentConfig;
  orgSettings: OrgSettings;
  tracks: Track[];
  allUsers: UserProfile[];
  communities: Community[];
  communityPosts: CommunityPost[];
  festivals: CreatorFestival[];
  ambassadors: AmbassadorProfile[];
  collaborations: CreatorCollaboration[];
  advertiserProfiles: AdvertiserProfile[];
  adCampaigns: AdCampaign[];
  brandPartnerships: BrandPartnershipProposal[];
  academyCourses: AcademyCourse[];
  academyCertificates: AcademyCertificate[];
  creatorRecords: CreatorRecord[];
  socialCharts: SocialChart[];
  newTalentPicks: NewTalentPick[];
  challenges: CreatorChallenge[];
  challengeEntries: ChallengeEntry[];
  myChallengeVotes: ChallengeVote[];
  awardCeremonies: AwardCeremony[];
  awardNominees: AwardNominee[];
  creatorCertifications: CreatorCertification[];
  creatorTrophies: CreatorTrophyAward[];
  supportTickets: SupportTicket[];
  orgNotifications: OrgNotification[];
  contentReportsCount: number;
  onRequireAuth: () => void;
  onOpenAdvertiserPortal: () => void;
  onCreateCommunity: (payload: {
    name: string;
    description: string;
    category: string;
    territory: string;
    visibility: 'public' | 'private';
    loyalBadgeLabel: string;
  }) => Promise<void>;
  onJoinCommunity: (community: Community) => Promise<void>;
  onCreateCommunityPost: (payload: {
    communityId: string;
    body: string;
    membersOnly: boolean;
  }) => Promise<void>;
  onLikeCommunityPost: (post: CommunityPost) => Promise<void>;
  onCreateCollaboration: (payload: {
    title: string;
    description: string;
    format: CreatorCollaboration['format'];
    category: string;
    targetName?: string;
    scheduledDate?: string;
  }) => Promise<void>;
  onJoinCollaboration: (collab: CreatorCollaboration) => Promise<void>;
  onCreateBrandPartnership: (payload: {
    creatorUid: string;
    creatorName: string;
    offerTitle: string;
    budgetAmount: number;
    deliverables: string;
  }) => Promise<void>;
  onRespondBrandPartnership: (
    proposal: BrandPartnershipProposal,
    decision: 'accepted_creator' | 'rejected'
  ) => Promise<void>;
  onSubmitAmbassadorMission: (amb: AmbassadorProfile, missionId: string) => Promise<void>;
  onCompleteAcademyCourse: (course: AcademyCourse) => Promise<void>;
  onSubmitRecordClaim: (payload: {
    type: CreatorRecord['type'];
    title: string;
    metricValueLabel: string;
    territory: string;
    periodLabel: string;
    evidenceNote: string;
  }) => Promise<void>;
  onSubmitChallengeEntry: (payload: {
    challengeId: string;
    workTitle: string;
    workUrl?: string;
    description?: string;
  }) => Promise<void>;
  onVoteChallengeEntry: (entry: ChallengeEntry) => Promise<void>;
  onCreateSupportTicket: (payload: {
    category: SupportTicketCategory;
    subject: string;
    description: string;
    relatedRef?: string;
    priority: 'normal' | 'high' | 'urgent';
  }) => Promise<void>;
  onReplySupportTicket: (ticket: SupportTicket, body: string) => Promise<void>;
  onMarkNotificationRead: (notifId: string) => Promise<void>;
}

const HUB_SECTIONS: { key: HubSectionKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'communities', label: '13. Communautés', icon: Users },
  { key: 'festivals', label: '14. Festivals', icon: Calendar },
  { key: 'ambassadors', label: '15. Ambassadeurs', icon: Flag },
  { key: 'collaborations', label: '16. Collaborations', icon: Handshake },
  { key: 'brands', label: '17. Marques & Sponsors', icon: Briefcase },
  { key: 'academy', label: '18. Académie', icon: GraduationCap },
  { key: 'records', label: '19. Exploits & Records', icon: Flame },
  { key: 'regional', label: '20. Talents Régionaux', icon: Compass },
  { key: 'challenges', label: '21. Défis & Concours', icon: Trophy },
  { key: 'museum', label: '22. Musée Numérique', icon: Landmark },
  { key: 'support', label: '23. Soutien & Protection', icon: LifeBuoy },
  { key: 'observatory', label: '24. Observatoire', icon: Activity },
];

export const OrganizationsHubView: React.FC<OrganizationsHubViewProps> = ({
  isAuthenticated,
  isAdmin,
  userProfile,
  currentUid,
  paymentConfig,
  orgSettings,
  tracks,
  allUsers,
  communities,
  communityPosts,
  festivals,
  ambassadors,
  collaborations,
  advertiserProfiles,
  adCampaigns,
  brandPartnerships,
  academyCourses,
  academyCertificates,
  creatorRecords,
  socialCharts,
  newTalentPicks,
  challenges,
  challengeEntries,
  myChallengeVotes,
  awardCeremonies,
  awardNominees,
  creatorCertifications,
  creatorTrophies,
  supportTickets,
  orgNotifications,
  contentReportsCount,
  onRequireAuth,
  onOpenAdvertiserPortal,
  onCreateCommunity,
  onJoinCommunity,
  onCreateCommunityPost,
  onLikeCommunityPost,
  onCreateCollaboration,
  onJoinCollaboration,
  onCreateBrandPartnership,
  onRespondBrandPartnership,
  onSubmitAmbassadorMission,
  onCompleteAcademyCourse,
  onSubmitRecordClaim,
  onSubmitChallengeEntry,
  onVoteChallengeEntry,
  onCreateSupportTicket,
  onReplySupportTicket,
  onMarkNotificationRead,
}) => {
  const [section, setSection] = useState<HubSectionKey>('communities');
  const [busy, setBusy] = useState(false);

  // 13. Communities local form state
  const [showNewComm, setShowNewComm] = useState(false);
  const [commName, setCommName] = useState('');
  const [commDesc, setCommDesc] = useState('');
  const [commCat, setCommCat] = useState('Musique & Culture');
  const [commTerr, setCommTerr] = useState('Côte d’Ivoire');
  const [commVis, setCommVis] = useState<'public' | 'private'>('public');
  const [commBadge, setCommBadge] = useState('Fan Fidèle');
  const [selectedCommId, setSelectedCommId] = useState<string>('');
  const [postBody, setPostBody] = useState('');
  const [postMembersOnly, setPostMembersOnly] = useState(false);

  // 16. Collaborations form state
  const [collabTitle, setCollabTitle] = useState('');
  const [collabDesc, setCollabDesc] = useState('');
  const [collabFormat, setCollabFormat] = useState<CreatorCollaboration['format']>('joint_video');
  const [collabCat, setCollabCat] = useState('Musique');
  const [collabDate, setCollabDate] = useState('');

  // 17. Brand partnership proposal form
  const [bpCreatorUid, setBpCreatorUid] = useState('');
  const [bpCreatorName, setBpCreatorName] = useState('');
  const [bpTitle, setBpTitle] = useState('');
  const [bpBudget, setBpBudget] = useState(String(orgSettings.brandMinPartnershipBudget || 25000));
  const [bpDeliverables, setBpDeliverables] = useState('');

  // 19. Record submission
  const [recType, setRecType] = useState<CreatorRecord['type']>('most_watched_month');
  const [recTitle, setRecTitle] = useState('');
  const [recMetric, setRecMetric] = useState('');
  const [recTerr, setRecTerr] = useState('Côte d’Ivoire');
  const [recPeriod, setRecPeriod] = useState('Décembre 2026');
  const [recEvidence, setRecEvidence] = useState('');

  // 20. Regional filter
  const [selectedTerritory, setSelectedTerritory] = useState<string>('ALL');

  // 21. Challenge entry form
  const [entryChallengeId, setEntryChallengeId] = useState('');
  const [entryWorkTitle, setEntryWorkTitle] = useState('');
  const [entryWorkUrl, setEntryWorkUrl] = useState('');
  const [entryDesc, setEntryDesc] = useState('');

  // 22. Museum creator filter
  const [museumFilterUid, setMuseumFilterUid] = useState<string>('ALL');

  // 23. Support ticket form
  const [ticketCat, setTicketCat] = useState<SupportTicketCategory>('technical');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketRef, setTicketRef] = useState('');
  const [ticketPriority, setTicketPriority] = useState<'normal' | 'high' | 'urgent'>('normal');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // 24. Observatory
  const [obsData, setObsData] = useState<ObservatoryData | null>(null);
  const [obsLoading, setObsLoading] = useState(false);

  const unreadNotifs = orgNotifications.filter((n) => !n.isRead);
  const myAmbassador = useMemo(
    () => ambassadors.filter((a) => isAdmin || a.userUid === currentUid),
    [ambassadors, isAdmin, currentUid]
  );

  const territories = useMemo(() => {
    const s = new Set<string>();
    socialCharts.forEach((c) => c.territoryLabel && s.add(c.territoryLabel));
    festivals.forEach((f) => f.territoryLabel && s.add(f.territoryLabel));
    communities.forEach((c) => c.territory && s.add(c.territory));
    return Array.from(s);
  }, [socialCharts, festivals, communities]);

  const museumWinners = useMemo(
    () => awardNominees.filter((n) => n.isWinner && (museumFilterUid === 'ALL' || n.creatorUid === museumFilterUid)),
    [awardNominees, museumFilterUid]
  );
  const museumTrophies = useMemo(
    () => creatorTrophies.filter((t) => museumFilterUid === 'ALL' || t.creatorUid === museumFilterUid),
    [creatorTrophies, museumFilterUid]
  );
  const museumCerts = useMemo(
    () => creatorCertifications.filter((c) => c.status === 'active' && (museumFilterUid === 'ALL' || c.creatorUid === museumFilterUid)),
    [creatorCertifications, museumFilterUid]
  );
  const verifiedRecords = useMemo(
    () => creatorRecords.filter((r) => r.status === 'verified'),
    [creatorRecords]
  );

  const refreshObservatory = async () => {
    setObsLoading(true);
    try {
      const resp = await fetch('/api/ecosystem/observatory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tracks,
          users: allUsers.length > 0 ? allUsers : userProfile ? [userProfile] : [],
          communities,
          adCampaigns,
          creatorTrophies,
          academyCertificates,
          creatorRecords,
          challenges,
          festivals,
          contentReports: Array.from({ length: contentReportsCount }, () => ({ status: 'pending' })),
          supportTickets,
          collaborations,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as ObservatoryData;
        setObsData(data);
      }
    } finally {
      setObsLoading(false);
    }
  };

  const activeComm = communities.find((c) => c.id === selectedCommId) || communities[0] || null;
  const activeCommPosts = activeComm
    ? communityPosts.filter((p) => p.communityId === activeComm.id)
    : [];
  const isMemberOfActive = Boolean(
    activeComm &&
      currentUid &&
      (activeComm.creatorUid === currentUid ||
        activeComm.memberUids.includes(currentUid) ||
        activeComm.managerUids.includes(currentUid) ||
        isAdmin)
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1C1238] via-[#130E24] to-[#0B0716] border border-[#2C2050] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
              <Sparkles className="w-4 h-4" />
              Réseau & 12 Organisations Officielles
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Écosystème des Créateurs Sonora
            </h1>
            <p className="text-sm text-purple-100/70 max-w-2xl">
              Communautés, festivals, ambassadeurs, collaborations, marques, académie, records vérifiés,
              talents régionaux, défis, musée numérique, soutien et observatoire international.
            </p>
          </div>
          {unreadNotifs.length > 0 && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#8B2DF5]/20 border border-[#8B2DF5]/40 text-xs text-purple-100">
              <Bell className="w-4 h-4 text-[#FFB800]" />
              <span className="font-semibold">{unreadNotifs.length} notification(s)</span>
            </div>
          )}
        </div>

        {/* Unread notifications drawer bar */}
        {isAuthenticated && unreadNotifs.length > 0 && (
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {unreadNotifs.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-3 rounded-xl bg-[#0F0A1F] border border-[#2C2050] p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{n.title}</p>
                  <p className="text-[11px] text-purple-100/70 line-clamp-2">{n.body}</p>
                </div>
                <button
                  onClick={() => void onMarkNotificationRead(n.id)}
                  className="shrink-0 text-[11px] font-semibold text-[#1DB954] hover:underline cursor-pointer"
                >
                  Lu
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Horizontal pill switcher for the 12 organizations */}
      <div className="flex gap-2 overflow-x-auto sonora-scroll pb-1">
        {HUB_SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                setSection(item.key);
                if (item.key === 'observatory' && !obsData) void refreshObservatory();
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer border ${
                active
                  ? 'bg-[#8B2DF5]/25 border-[#8B2DF5] text-white'
                  : 'bg-[#130E24] border-[#241B40] text-purple-100/70 hover:text-white hover:bg-[#1E1638]'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-[#FFB800]' : 'text-[#A855F7]'}`} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* 13. COMMUNAUTÉS & FANS */}
      {section === 'communities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Centre des Communautés et des Fans</h2>
              <p className="text-xs text-purple-100/60">
                Communautés publiques et privées, badges fidèles, événements et discussions réservées aux membres.
              </p>
            </div>
            {orgSettings.communitiesAllowMemberCreation && (
              <button
                onClick={() => (isAuthenticated ? setShowNewComm((v) => !v) : onRequireAuth())}
                className="btn-sunset px-4 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Créer une communauté
              </button>
            )}
          </div>

          {showNewComm && (
            <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-4 grid gap-3 md:grid-cols-2">
              <input
                value={commName}
                onChange={(e) => setCommName(e.target.value)}
                placeholder="Nom de la communauté"
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-sm text-white"
              />
              <input
                value={commCat}
                onChange={(e) => setCommCat(e.target.value)}
                placeholder="Catégorie (Musique, Humour, Tech...)"
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-sm text-white"
              />
              <input
                value={commTerr}
                onChange={(e) => setCommTerr(e.target.value)}
                placeholder="Territoire (ex: Abidjan, Côte d'Ivoire)"
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-sm text-white"
              />
              <input
                value={commBadge}
                onChange={(e) => setCommBadge(e.target.value)}
                placeholder="Badge membre fidèle"
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-sm text-white"
              />
              <select
                value={commVis}
                onChange={(e) => setCommVis(e.target.value as 'public' | 'private')}
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-sm text-white"
              >
                <option value="public">Communauté publique</option>
                <option value="private">Communauté privée (validation requise)</option>
              </select>
              <textarea
                value={commDesc}
                onChange={(e) => setCommDesc(e.target.value)}
                placeholder="Description et charte de la communauté"
                className="md:col-span-2 bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-sm text-white"
                rows={2}
              />
              <div className="md:col-span-2 flex justify-end gap-2">
                <button
                  onClick={() => setShowNewComm(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  disabled={busy || !commName.trim()}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onCreateCommunity({
                        name: commName.trim(),
                        description: commDesc.trim(),
                        category: commCat.trim() || 'Général',
                        territory: commTerr.trim() || 'International',
                        visibility: commVis,
                        loyalBadgeLabel: commBadge.trim() || 'Fan Fidèle',
                      });
                      setCommName('');
                      setCommDesc('');
                      setShowNewComm(false);
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1DB954] text-black cursor-pointer disabled:opacity-50"
                >
                  Publier la communauté
                </button>
              </div>
            </div>
          )}

          {communities.length === 0 ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
              Aucune communauté publiée pour le moment. Créez le premier groupe de fans !
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="space-y-2">
                {communities.map((c) => {
                  const selected = activeComm?.id === c.id;
                  const joined = Boolean(currentUid && c.memberUids.includes(currentUid));
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCommId(c.id)}
                      className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#8B2DF5]/20 border-[#8B2DF5]'
                          : 'bg-[#130E24] border-[#241B40] hover:bg-[#1E1638]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-bold text-white text-sm truncate">{c.name}</p>
                        {c.visibility === 'private' ? (
                          <Lock className="w-3.5 h-3.5 text-[#FFB800] shrink-0" />
                        ) : (
                          <Globe className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-purple-100/60 mt-1 line-clamp-2">{c.description}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[10px] text-purple-100/70">
                        <span className="px-2 py-0.5 rounded-full bg-white/5">{c.memberUids.length} membre(s)</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#FFB800]/15 text-[#FFB800]">{c.loyalBadgeLabel}</span>
                        {joined && <span className="text-[#1DB954] font-semibold">Membre</span>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {activeComm && (
                <div className="lg:col-span-2 rounded-2xl bg-[#130E24] border border-[#241B40] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#241B40] pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-white">{activeComm.name}</h3>
                      <p className="text-xs text-purple-100/65 mt-0.5">
                        Créateur : {activeComm.creatorName} · {activeComm.territory} · {activeComm.category}
                      </p>
                      <p className="text-xs text-purple-100/75 mt-2">{activeComm.description}</p>
                    </div>
                    {!isMemberOfActive && (
                      <button
                        onClick={() => (isAuthenticated ? void onJoinCommunity(activeComm) : onRequireAuth())}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1DB954] text-black cursor-pointer"
                      >
                        {activeComm.visibility === 'private' ? 'Demander l’accès' : 'Rejoindre'}
                      </button>
                    )}
                  </div>

                  {activeComm.events.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#FFB800] uppercase tracking-wider">Événements à venir</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {activeComm.events.map((ev) => (
                          <div key={ev.id} className="rounded-xl bg-[#0B0716] border border-[#241B40] p-3">
                            <p className="text-xs font-bold text-white">{ev.title}</p>
                            <p className="text-[11px] text-[#A855F7]">{ev.date}</p>
                            <p className="text-[11px] text-purple-100/65 mt-1">{ev.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {isMemberOfActive && (
                    <div className="rounded-xl bg-[#0B0716] border border-[#2C2050] p-3 space-y-2">
                      <textarea
                        value={postBody}
                        onChange={(e) => setPostBody(e.target.value)}
                        placeholder="Partagez un message avec la communauté..."
                        className="w-full bg-transparent text-sm text-white outline-none resize-none"
                        rows={2}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-purple-100/70">
                          <input
                            type="checkbox"
                            checked={postMembersOnly}
                            onChange={(e) => setPostMembersOnly(e.target.checked)}
                          />
                          Réservé aux membres autorisés
                        </label>
                        <button
                          disabled={busy || !postBody.trim()}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              await onCreateCommunityPost({
                                communityId: activeComm.id,
                                body: postBody.trim(),
                                membersOnly: postMembersOnly,
                              });
                              setPostBody('');
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#8B2DF5] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Publier
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {activeCommPosts.length === 0 ? (
                      <p className="text-xs text-purple-100/50">Aucune discussion pour le moment.</p>
                    ) : (
                      activeCommPosts
                        .filter((p) => !p.membersOnly || isMemberOfActive)
                        .map((p) => (
                          <div key={p.id} className="rounded-xl bg-[#0B0716] border border-[#241B40] p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                                {p.authorName}
                                {p.membersOnly && <Lock className="w-3 h-3 text-[#FFB800]" />}
                              </span>
                              <button
                                onClick={() => (isAuthenticated ? void onLikeCommunityPost(p) : onRequireAuth())}
                                className="inline-flex items-center gap-1 text-[11px] text-purple-100/70 hover:text-pink-400 cursor-pointer"
                              >
                                <Heart className="w-3.5 h-3.5" />
                                {p.likesCount}
                              </button>
                            </div>
                            <p className="text-xs text-purple-100/80 mt-1.5 whitespace-pre-wrap">{p.body}</p>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 14. FESTIVAL INTERNATIONAL DES CRÉATEURS */}
      {section === 'festivals' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Festival International des Créateurs</h2>
            <p className="text-xs text-purple-100/60">
              Festivals régionaux, nationaux, africains et internationaux : calendrier, invités officiels, compétitions et distinctions.
            </p>
          </div>
          {festivals.length === 0 ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
              Aucun festival officiel programmé pour le moment.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {festivals.map((f) => (
                <div key={f.id} className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-[#FFB800] uppercase">
                        {FESTIVAL_SCOPE_LABELS[f.scope]} · {f.editionLabel}
                      </span>
                      <h3 className="text-base font-bold text-white mt-0.5">{f.title}</h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white capitalize">
                      {f.status}
                    </span>
                  </div>
                  <p className="text-xs text-purple-100/75">{f.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-purple-100/65">
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#A855F7]" /> {f.startDate} → {f.endDate}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-[#1DB954]" /> {f.locationLabel} ({f.territoryLabel})</span>
                  </div>
                  {f.invitedCreatorNames.length > 0 && (
                    <div className="text-xs text-purple-100/75">
                      <span className="font-bold text-white">Invités officiels :</span> {f.invitedCreatorNames.join(', ')}
                    </div>
                  )}
                  {f.competitions.length > 0 && (
                    <div className="text-xs text-purple-100/75">
                      <span className="font-bold text-white">Compétitions :</span> {f.competitions.join(' · ')}
                    </div>
                  )}
                  {f.distinctions.length > 0 && (
                    <div className="text-xs text-[#FFB800]">
                      <span className="font-bold">Distinctions :</span> {f.distinctions.join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 15. CENTRE DES AMBASSADEURS & PARTENAIRES */}
      {section === 'ambassadors' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Centre des Ambassadeurs et Partenaires</h2>
            <p className="text-xs text-purple-100/60">
              Programme officiel : invitations, contrats de partenariat, missions, objectifs et récompenses vérifiées.
            </p>
          </div>
          {!isAuthenticated ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center space-y-3">
              <p className="text-sm text-purple-100/70">Connectez-vous pour consulter votre espace ambassadeur privé.</p>
              <button onClick={onRequireAuth} className="btn-sunset px-4 py-2 text-xs">Se connecter</button>
            </div>
          ) : myAmbassador.length === 0 ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
              Vous n’avez pas encore d’invitation ambassadeur active. Les ambassadeurs sont sélectionnés par l’administration selon l’impact vérifié.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myAmbassador.map((amb) => (
                <div key={amb.id} className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white">{amb.displayName}</h3>
                      <p className="text-xs text-[#A855F7]">{amb.level.toUpperCase()} · {amb.territory}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#1DB954]/20 text-[#1DB954] text-[11px] font-bold">
                      {amb.status}
                    </span>
                  </div>
                  <p className="text-xs text-purple-100/70"><strong className="text-white">Contrat :</strong> {amb.contractSummary}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#0B0716] p-2.5">
                      <span className="text-purple-100/50">Score vérifié</span>
                      <p className="font-bold text-white text-sm">{amb.verifiedScore}</p>
                    </div>
                    <div className="rounded-xl bg-[#0B0716] p-2.5">
                      <span className="text-purple-100/50">Portée campagnes</span>
                      <p className="font-bold text-white text-sm">{amb.campaignReach.toLocaleString('fr-FR')}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-white">Missions ({amb.missions.length})</p>
                    {amb.missions.map((m) => (
                      <div key={m.id} className="rounded-xl bg-[#0B0716] border border-[#241B40] p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white">{m.title}</p>
                          <p className="text-[11px] text-purple-100/60">{m.objective} · {m.rewardLabel}</p>
                        </div>
                        {m.status === 'assigned' && amb.userUid === currentUid ? (
                          <button
                            onClick={() => void onSubmitAmbassadorMission(amb, m.id)}
                            className="shrink-0 px-2.5 py-1 rounded-lg bg-[#8B2DF5] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Soumettre
                          </button>
                        ) : (
                          <span className={`shrink-0 text-[11px] font-semibold ${m.status === 'verified' ? 'text-[#1DB954]' : 'text-[#FFB800]'}`}>
                            {m.status === 'verified' ? 'Vérifiée' : 'En attente'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 16. MARCHÉ DES COLLABORATIONS */}
      {section === 'collaborations' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-4 space-y-3">
            <h2 className="text-base font-bold text-white">Marché des Collaborations entre Créateurs</h2>
            <p className="text-xs text-purple-100/60">Proposez une vidéo commune, un featuring ou un projet collectif.</p>
            <div className="grid gap-2.5 md:grid-cols-4">
              <input
                value={collabTitle}
                onChange={(e) => setCollabTitle(e.target.value)}
                placeholder="Titre du projet"
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              />
              <select
                value={collabFormat}
                onChange={(e) => setCollabFormat(e.target.value as CreatorCollaboration['format'])}
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="joint_video">Vidéo commune</option>
                <option value="collective_project">Projet collectif</option>
                <option value="featuring">Featuring musical</option>
                <option value="event">Événement commun</option>
              </select>
              <input
                value={collabCat}
                onChange={(e) => setCollabCat(e.target.value)}
                placeholder="Catégorie"
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="date"
                value={collabDate}
                onChange={(e) => setCollabDate(e.target.value)}
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              />
              <textarea
                value={collabDesc}
                onChange={(e) => setCollabDesc(e.target.value)}
                placeholder="Décrivez votre idée et le profil recherché"
                className="md:col-span-3 bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
                rows={2}
              />
              <button
                disabled={busy || !collabTitle.trim()}
                onClick={async () => {
                  if (!isAuthenticated) return onRequireAuth();
                  setBusy(true);
                  try {
                    await onCreateCollaboration({
                      title: collabTitle.trim(),
                      description: collabDesc.trim(),
                      format: collabFormat,
                      category: collabCat.trim() || 'Général',
                      scheduledDate: collabDate || undefined,
                    });
                    setCollabTitle('');
                    setCollabDesc('');
                    setCollabDate('');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="btn-sunset px-4 py-2 text-xs font-bold self-end disabled:opacity-50"
              >
                Publier la demande
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {collaborations.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
                Aucune demande de collaboration ouverte pour l’instant.
              </div>
            ) : (
              collaborations.map((col) => {
                const alreadyIn = Boolean(currentUid && (col.initiatorUid === currentUid || col.participantUids.includes(currentUid)));
                return (
                  <div key={col.id} className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-white text-sm">{col.title}</p>
                        <p className="text-[11px] text-purple-100/60">Par {col.initiatorName} · {col.category} · {col.format}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#8B2DF5]/20 text-[#A855F7] text-[10px] font-semibold">
                        {col.status}
                      </span>
                    </div>
                    <p className="text-xs text-purple-100/75">{col.description}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-purple-100/55">
                        {col.participantUids.length} participant(s) {col.scheduledDate ? `· ${col.scheduledDate}` : ''}
                      </span>
                      {!alreadyIn && col.status === 'open' && (
                        <button
                          onClick={() => (isAuthenticated ? void onJoinCollaboration(col) : onRequireAuth())}
                          className="px-3 py-1 rounded-lg bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
                        >
                          Collaborer
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 17. CENTRE DES MARQUES & SPONSORS */}
      {section === 'brands' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Centre des Marques et des Sponsors</h2>
              <p className="text-xs text-purple-100/65 mt-0.5">
                Portail professionnel : validation administrative des annonceurs, campagnes sponsorisées suivies et propositions directes de partenariats.
              </p>
            </div>
            <button onClick={onOpenAdvertiserPortal} className="btn-sunset px-4 py-2 text-xs font-bold">
              Ouvrir le Portail Annonceurs
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">Proposer un partenariat direct</h3>
              <select
                value={bpCreatorUid}
                onChange={(e) => {
                  setBpCreatorUid(e.target.value);
                  const found = tracks.find((t) => (t.ownerUid || t.artistId) === e.target.value);
                  setBpCreatorName(found?.artistName || 'Créateur');
                }}
                className="w-full bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              >
                <option value="">Sélectionner un créateur</option>
                {Array.from(
                  new Map(tracks.map((t) => [t.ownerUid || t.artistId || t.id, t.artistName])).entries()
                ).map(([uid, name]) => (
                  <option key={uid} value={uid}>{name}</option>
                ))}
              </select>
              <input
                value={bpTitle}
                onChange={(e) => setBpTitle(e.target.value)}
                placeholder="Titre de l’offre de partenariat"
                className="w-full bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              />
              <input
                type="number"
                value={bpBudget}
                onChange={(e) => setBpBudget(e.target.value)}
                placeholder={`Budget min ${orgSettings.brandMinPartnershipBudget}`}
                className="w-full bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              />
              <textarea
                value={bpDeliverables}
                onChange={(e) => setBpDeliverables(e.target.value)}
                placeholder="Livrables attendus, dates, mention « Sponsorisé » obligatoire"
                className="w-full bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
                rows={2}
              />
              <button
                disabled={busy || !bpCreatorUid || !bpTitle.trim()}
                onClick={async () => {
                  if (!isAuthenticated) return onRequireAuth();
                  setBusy(true);
                  try {
                    await onCreateBrandPartnership({
                      creatorUid: bpCreatorUid,
                      creatorName: bpCreatorName || 'Créateur',
                      offerTitle: bpTitle.trim(),
                      budgetAmount: Math.max(0, Number(bpBudget) || 0),
                      deliverables: bpDeliverables.trim(),
                    });
                    setBpTitle('');
                    setBpDeliverables('');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="w-full px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Soumettre pour validation admin
              </button>
            </div>

            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">Marques vérifiées ({advertiserProfiles.filter((a) => a.isVerified).length}) & Mes propositions</h3>
              <div className="space-y-2 max-h-72 overflow-y-auto sonora-scroll">
                {brandPartnerships.map((bp) => (
                  <div key={bp.id} className="rounded-xl bg-[#0B0716] border border-[#241B40] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white">{bp.offerTitle}</p>
                      <span className="text-[10px] font-semibold text-[#FFB800]">{bp.status}</span>
                    </div>
                    <p className="text-[11px] text-purple-100/65">
                      {bp.brandName} → {bp.creatorName} · {formatMoney(bp.budgetAmount, paymentConfig.currencySymbol)}
                    </p>
                    {bp.creatorUid === currentUid && bp.status === 'approved' && (
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => void onRespondBrandPartnership(bp, 'accepted_creator')}
                          className="px-2.5 py-1 rounded-lg bg-[#1DB954] text-black text-[11px] font-bold cursor-pointer"
                        >
                          Accepter
                        </button>
                        <button
                          onClick={() => void onRespondBrandPartnership(bp, 'rejected')}
                          className="px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-200 text-[11px] font-semibold cursor-pointer"
                        >
                          Refuser
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {brandPartnerships.length === 0 && (
                  <p className="text-xs text-purple-100/50">Aucune proposition de partenariat enregistrée.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 18. ACADÉMIE INTERNATIONALE DES CRÉATEURS */}
      {section === 'academy' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white">Académie Internationale des Créateurs</h2>
            <p className="text-xs text-purple-100/60">
              Formations vidéo, montage, communication, communauté, ressources et certifications officielles.
            </p>
          </div>
          {academyCourses.length === 0 ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
              Les cours de l’académie seront publiés prochainement par l’administration.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {academyCourses.map((course) => {
                const earned = Boolean(
                  currentUid &&
                    academyCertificates.some((c) => c.courseId === course.id && c.userUid === currentUid)
                );
                return (
                  <div key={course.id} className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold text-[#A855F7] uppercase">
                          {ACADEMY_CATEGORY_LABELS[course.category]} · {course.level} · {course.durationMinutes} min
                        </span>
                        <h3 className="text-base font-bold text-white mt-0.5">{course.title}</h3>
                      </div>
                      {earned && <CheckCircle2 className="w-5 h-5 text-[#1DB954] shrink-0" />}
                    </div>
                    <p className="text-xs text-purple-100/75">{course.description}</p>
                    {course.keyLessons.length > 0 && (
                      <ul className="space-y-1 text-xs text-purple-100/70">
                        {course.keyLessons.map((l, idx) => (
                          <li key={idx} className="flex items-center gap-1.5">
                            <BookOpen className="w-3 h-3 text-[#FFB800] shrink-0" />
                            <span>{l}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      {course.videoUrl && isSafeExternalUrl(course.videoUrl) && (
                        <a
                          href={course.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#251C45] text-white text-xs font-semibold"
                        >
                          Voir la vidéo
                        </a>
                      )}
                      {course.resourceUrl && isSafeExternalUrl(course.resourceUrl) && (
                        <a
                          href={course.resourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#251C45] text-purple-100 text-xs font-semibold"
                        >
                          {course.resourceLabel || 'Ressource'}
                        </a>
                      )}
                      {!earned ? (
                        <button
                          onClick={() => (isAuthenticated ? void onCompleteAcademyCourse(course) : onRequireAuth())}
                          className="ml-auto px-3 py-1.5 rounded-lg bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
                        >
                          Valider & obtenir le certificat
                        </button>
                      ) : (
                        <span className="ml-auto text-xs font-bold text-[#1DB954]">
                          {course.certificateTitle} obtenu
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 19. GALERIE DES EXPLOITS & RECORDS */}
      {section === 'records' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-4 space-y-3">
            <h2 className="text-base font-bold text-white">Galerie des Exploits et des Records</h2>
            <p className="text-xs text-purple-100/60">
              Chaque record est vérifié manuellement par l’administration avant sa publication officielle.
            </p>
            <div className="grid gap-2.5 md:grid-cols-3">
              <select
                value={recType}
                onChange={(e) => setRecType(e.target.value as CreatorRecord['type'])}
                className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
              >
                {Object.entries(RECORD_TYPE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>{lbl}</option>
                ))}
              </select>
              <input value={recTitle} onChange={(e) => setRecTitle(e.target.value)} placeholder="Titre du record" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
              <input value={recMetric} onChange={(e) => setRecMetric(e.target.value)} placeholder="Valeur (ex: 120 000 vues)" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
              <input value={recTerr} onChange={(e) => setRecTerr(e.target.value)} placeholder="Territoire" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
              <input value={recPeriod} onChange={(e) => setRecPeriod(e.target.value)} placeholder="Période" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
              <input value={recEvidence} onChange={(e) => setRecEvidence(e.target.value)} placeholder="Preuve / référence" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
            </div>
            <button
              disabled={busy || !recTitle.trim() || !recMetric.trim()}
              onClick={async () => {
                if (!isAuthenticated) return onRequireAuth();
                setBusy(true);
                try {
                  await onSubmitRecordClaim({
                    type: recType,
                    title: recTitle.trim(),
                    metricValueLabel: recMetric.trim(),
                    territory: recTerr.trim() || 'International',
                    periodLabel: recPeriod.trim() || '2026',
                    evidenceNote: recEvidence.trim(),
                  });
                  setRecTitle('');
                  setRecMetric('');
                  setRecEvidence('');
                } finally {
                  setBusy(false);
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#8B2DF5] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Soumettre un record à vérification
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {verifiedRecords.length === 0 ? (
              <div className="md:col-span-3 rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
                Aucun record officiellement vérifié pour le moment.
              </div>
            ) : (
              verifiedRecords.map((r) => (
                <div key={r.id} className="rounded-2xl bg-[#130E24] border border-[#FFB800]/40 p-4 space-y-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#FFB800] uppercase">
                    <ShieldCheck className="w-3.5 h-3.5" /> Record vérifié
                  </span>
                  <h3 className="font-bold text-white text-sm">{r.title}</h3>
                  <p className="text-xl font-extrabold text-[#1DB954] tabular-nums">{r.metricValueLabel}</p>
                  <p className="text-xs text-purple-100/75">{r.creatorName} · {r.territory} · {r.periodLabel}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 20. TALENTS RÉGIONAUX (LOCAL → INTERNATIONAL) */}
      {section === 'regional' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 space-y-3">
            <h2 className="text-lg font-bold text-white">Programme de Découverte des Talents Régionaux</h2>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-purple-100/80">
              {orgSettings.regionalProgressionLevels.map((lvl, idx) => (
                <React.Fragment key={lvl}>
                  <span className="px-2.5 py-1 rounded-full bg-[#8B2DF5]/20 border border-[#8B2DF5]/40 text-white">{lvl}</span>
                  {idx < orgSettings.regionalProgressionLevels.length - 1 && <span className="text-[#FFB800]">→</span>}
                </React.Fragment>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={() => setSelectedTerritory('ALL')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  selectedTerritory === 'ALL' ? 'bg-[#1DB954] text-black' : 'bg-[#0B0716] text-purple-100/70'
                }`}
              >
                Tous les territoires
              </button>
              {territories.map((terr) => (
                <button
                  key={terr}
                  onClick={() => setSelectedTerritory(terr)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    selectedTerritory === terr ? 'bg-[#1DB954] text-black' : 'bg-[#0B0716] text-purple-100/70'
                  }`}
                >
                  {terr}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-white">Classements territoriaux publiés</h3>
              {socialCharts
                .filter((c) => c.status === 'published' && (selectedTerritory === 'ALL' || c.territoryLabel === selectedTerritory))
                .map((c) => (
                  <div key={c.id} className="rounded-xl bg-[#0B0716] p-3">
                    <p className="text-xs font-bold text-white">{c.title}</p>
                    <p className="text-[11px] text-[#A855F7]">{c.territoryLabel} · {c.periodLabel} · {c.entries.length} créateurs</p>
                  </div>
                ))}
              {socialCharts.filter((c) => c.status === 'published').length === 0 && (
                <p className="text-xs text-purple-100/50">Aucun classement territorial publié.</p>
              )}
            </div>
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-white">Talents émergents repérés ({newTalentPicks.length})</h3>
              {newTalentPicks.map((t) => (
                <div key={t.id} className="rounded-xl bg-[#0B0716] p-3">
                  <p className="text-xs font-bold text-white">{t.creatorName} <span className="text-[#FFB800]">· {t.badgeLabel}</span></p>
                  <p className="text-[11px] text-purple-100/65">{t.reason}</p>
                </div>
              ))}
              {newTalentPicks.length === 0 && (
                <p className="text-xs text-purple-100/50">Aucun talent émergent sélectionné pour le moment.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 21. CENTRE DES DÉFIS & COMPÉTITIONS */}
      {section === 'challenges' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-4 space-y-3">
            <h2 className="text-base font-bold text-white">Centre des Défis et Compétitions</h2>
            <p className="text-xs text-purple-100/60">
              Participez aux défis modérés, découvrez les finalistes et votez (1 vote unique par défi et par compte).
            </p>
            {challenges.filter((c) => c.status === 'open').length > 0 && (
              <div className="grid gap-2 md:grid-cols-4 pt-1">
                <select
                  value={entryChallengeId}
                  onChange={(e) => setEntryChallengeId(e.target.value)}
                  className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="">Choisir un défi ouvert</option>
                  {challenges.filter((c) => c.status === 'open').map((ch) => (
                    <option key={ch.id} value={ch.id}>{ch.title}</option>
                  ))}
                </select>
                <input value={entryWorkTitle} onChange={(e) => setEntryWorkTitle(e.target.value)} placeholder="Titre de votre œuvre" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
                <input value={entryWorkUrl} onChange={(e) => setEntryWorkUrl(e.target.value)} placeholder="Lien vidéo (optionnel)" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
                <button
                  disabled={busy || !entryChallengeId || !entryWorkTitle.trim()}
                  onClick={async () => {
                    if (!isAuthenticated) return onRequireAuth();
                    setBusy(true);
                    try {
                      await onSubmitChallengeEntry({
                        challengeId: entryChallengeId,
                        workTitle: entryWorkTitle.trim(),
                        workUrl: entryWorkUrl.trim() || undefined,
                        description: entryDesc.trim() || undefined,
                      });
                      setEntryWorkTitle('');
                      setEntryWorkUrl('');
                      setEntryDesc('');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1DB954] text-black text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Participer
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {challenges.length === 0 ? (
              <div className="md:col-span-2 rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
                Aucun défi actif pour le moment.
              </div>
            ) : (
              challenges.map((ch) => {
                const entries = challengeEntries.filter((e) => e.challengeId === ch.id && e.moderationStatus === 'approved');
                const votedEntryId = myChallengeVotes.find((v) => v.challengeId === ch.id)?.entryId;
                return (
                  <div key={ch.id} className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-[#FFB800] uppercase">{ch.category} · {ch.territory}</span>
                        <h3 className="text-base font-bold text-white">{ch.title}</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#8B2DF5]/20 text-white text-[11px] font-semibold">{ch.status}</span>
                    </div>
                    <p className="text-xs text-purple-100/75">{ch.description}</p>
                    <p className="text-[11px] text-purple-100/60">Dates : {ch.startDate} → {ch.endDate} · Récompense : {ch.rewardLabel}</p>
                    <div className="space-y-2 pt-1">
                      {entries.map((en) => (
                        <div key={en.id} className="rounded-xl bg-[#0B0716] border border-[#241B40] p-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {en.workTitle} {en.isWinner && <span className="text-[#FFB800]">🏆 Lauréat</span>}
                            </p>
                            <p className="text-[11px] text-purple-100/60">{en.creatorName} · {en.publicVotes} vote(s)</p>
                          </div>
                          {ch.allowPublicVote && ch.status === 'voting' && (
                            <button
                              disabled={Boolean(votedEntryId)}
                              onClick={() => (isAuthenticated ? void onVoteChallengeEntry(en) : onRequireAuth())}
                              className="shrink-0 px-2.5 py-1 rounded-lg bg-[#8B2DF5] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
                            >
                              <Vote className="w-3 h-3" />
                              {votedEntryId === en.id ? 'Voté' : 'Voter'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 22. MUSÉE NUMÉRIQUE DES CRÉATEURS */}
      {section === 'museum' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Musée Numérique des Créateurs</h2>
              <p className="text-xs text-purple-100/60">
                Archive historique vivante : gagnants, trophées, cérémonies, certifications actives, records vérifiés et grands festivals.
              </p>
            </div>
            <select
              value={museumFilterUid}
              onChange={(e) => setMuseumFilterUid(e.target.value)}
              className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="ALL">Tout le musée</option>
              {currentUid && <option value={currentUid}>Ma vitrine historique</option>}
            </select>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#FFB800]">Trophées attribués ({museumTrophies.length})</h3>
              {museumTrophies.slice(0, 12).map((t) => (
                <div key={t.id} className="rounded-xl bg-[#0B0716] p-2.5 text-xs">
                  <p className="font-bold text-white">{t.trophyName}</p>
                  <p className="text-purple-100/60">{t.creatorName} · {t.category}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#1DB954]">Lauréats Awards ({museumWinners.length})</h3>
              {museumWinners.slice(0, 12).map((w) => (
                <div key={w.id} className="rounded-xl bg-[#0B0716] p-2.5 text-xs">
                  <p className="font-bold text-white">{w.creatorName}</p>
                  <p className="text-purple-100/60">{w.category} · {w.workTitle}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
              <h3 className="text-xs font-bold uppercase text-[#A855F7]">Certifications actives ({museumCerts.length})</h3>
              {museumCerts.slice(0, 12).map((c) => (
                <div key={c.id} className="rounded-xl bg-[#0B0716] p-2.5 text-xs flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 shrink-0" style={{ color: c.color }} />
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{c.creatorName}</p>
                    <p className="text-purple-100/60 truncate">{c.typeName}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 text-xs text-purple-100/75">
              <strong className="text-white block mb-1">Cérémonies archivées :</strong> {awardCeremonies.length} cérémonie(s) · {festivals.length} festival(s)
            </div>
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 text-xs text-purple-100/75">
              <strong className="text-white block mb-1">Records historiques vérifiés :</strong> {verifiedRecords.length} record(s)
            </div>
          </div>
        </div>
      )}

      {/* 23. CENTRE DE SOUTIEN & PROTECTION */}
      {section === 'support' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Centre de Soutien et de Protection des Créateurs</h2>
            <p className="text-xs text-purple-100/60">
              Assistance technique, réclamations, contestations de modération, paiements, usurpation d’identité et abus. Délai cible configuré : {orgSettings.supportSlaHours}h.
            </p>
            <div className="grid gap-2.5 md:grid-cols-3">
              <select value={ticketCat} onChange={(e) => setTicketCat(e.target.value as SupportTicketCategory)} className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white">
                {Object.entries(SUPPORT_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>{lbl}</option>
                ))}
              </select>
              <input value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder="Objet de la demande" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
              <select value={ticketPriority} onChange={(e) => setTicketPriority(e.target.value as 'normal' | 'high' | 'urgent')} className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white">
                <option value="normal">Priorité normale</option>
                <option value="high">Haute priorité</option>
                <option value="urgent">Urgente (usurpation / abus)</option>
              </select>
              <input value={ticketRef} onChange={(e) => setTicketRef(e.target.value)} placeholder="Référence liée (optionnel)" className="bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" />
              <textarea value={ticketDesc} onChange={(e) => setTicketDesc(e.target.value)} placeholder="Expliquez votre situation..." className="md:col-span-2 bg-[#0B0716] border border-[#2C2050] rounded-xl px-3 py-2 text-xs text-white" rows={2} />
            </div>
            <button
              disabled={busy || !ticketSubject.trim() || !ticketDesc.trim()}
              onClick={async () => {
                if (!isAuthenticated) return onRequireAuth();
                setBusy(true);
                try {
                  await onCreateSupportTicket({
                    category: ticketCat,
                    subject: ticketSubject.trim(),
                    description: ticketDesc.trim(),
                    relatedRef: ticketRef.trim() || undefined,
                    priority: ticketPriority,
                  });
                  setTicketSubject('');
                  setTicketDesc('');
                  setTicketRef('');
                } finally {
                  setBusy(false);
                }
              }}
              className="btn-sunset px-4 py-2 text-xs font-bold disabled:opacity-50"
            >
              Ouvrir un ticket d’assistance
            </button>
          </div>

          <div className="space-y-3">
            {supportTickets.length === 0 ? (
              <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-6 text-center text-xs text-purple-100/60">
                {isAuthenticated ? 'Aucun ticket de soutien enregistré.' : 'Connectez-vous pour suivre vos demandes d’assistance.'}
              </div>
            ) : (
              supportTickets.map((t) => (
                <div key={t.id} className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-white">{t.subject}</p>
                    <span className="text-[11px] font-semibold text-[#FFB800]">
                      {SUPPORT_CATEGORY_LABELS[t.category]} · {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-purple-100/75">{t.description}</p>
                  {t.replies.length > 0 && (
                    <div className="space-y-1.5 pl-3 border-l-2 border-[#8B2DF5]/40">
                      {t.replies.map((rep, idx) => (
                        <div key={idx} className="text-xs">
                          <span className={rep.senderRole === 'admin' ? 'font-bold text-[#1DB954]' : 'font-bold text-white'}>
                            {rep.senderName} :
                          </span>{' '}
                          <span className="text-purple-100/80">{rep.body}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <input
                      value={replyDrafts[t.id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="Ajouter une précision..."
                      className="flex-1 bg-[#0B0716] border border-[#2C2050] rounded-lg px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      onClick={async () => {
                        const msg = (replyDrafts[t.id] || '').trim();
                        if (!msg) return;
                        await onReplySupportTicket(t, msg);
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: '' }));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#8B2DF5] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Répondre
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 24. OBSERVATOIRE INTERNATIONAL DES PERFORMANCES */}
      {section === 'observatory' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#130E24] border border-[#2C2050] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">Observatoire International des Performances</h2>
              <p className="text-xs text-purple-100/60">
                Indicateurs globaux vérifiables et strictement agrégés (protection totale des données personnelles).
              </p>
            </div>
            <button
              onClick={() => void refreshObservatory()}
              disabled={obsLoading}
              className="px-4 py-2 rounded-xl bg-[#8B2DF5] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${obsLoading ? 'animate-spin' : ''}`} />
              Actualiser les statistiques
            </button>
          </div>

          {!orgSettings.observatoryPublicEnabled && !isAdmin ? (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
              L’observatoire public est actuellement restreint par l’administration.
            </div>
          ) : obsData ? (
            <div className="space-y-4">
              <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
                {[
                  { label: 'Créateurs actifs', value: obsData.kpis.activeCreators },
                  { label: 'Œuvres publiées', value: obsData.kpis.publishedWorks },
                  { label: 'Vues authentifiées', value: obsData.kpis.authenticatedViews },
                  { label: 'Communautés / Membres', value: `${obsData.kpis.communitiesCount} / ${obsData.kpis.totalCommunityMembers}` },
                  { label: 'Abonnements actifs', value: obsData.kpis.activeSubscribers },
                  { label: 'Campagnes actives', value: obsData.kpis.activeCampaigns },
                  { label: 'Trophées attribués', value: obsData.kpis.trophiesAwarded },
                  { label: 'Score qualité / sécurité', value: `${obsData.safetyIndicators.qualityScorePct}%` },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4">
                    <p className="text-[11px] text-purple-100/60">{kpi.label}</p>
                    <p className="text-xl font-extrabold text-white mt-1 tabular-nums">{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
                  <h3 className="text-sm font-bold text-white">Tendances par catégorie</h3>
                  {obsData.categoryTrends.map((ct) => (
                    <div key={ct.category} className="flex items-center justify-between text-xs bg-[#0B0716] rounded-xl px-3 py-2">
                      <span className="font-semibold text-white">{ct.category}</span>
                      <span className="text-purple-100/70 tabular-nums">{ct.tracks} œuvre(s) · {ct.views.toLocaleString('fr-FR')} vues</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-4 space-y-2">
                  <h3 className="text-sm font-bold text-white">Performances par région</h3>
                  {obsData.regionalPerformance.map((rp) => (
                    <div key={rp.region} className="flex items-center justify-between text-xs bg-[#0B0716] rounded-xl px-3 py-2">
                      <span className="font-semibold text-white">{rp.region}</span>
                      <span className="text-purple-100/70 tabular-nums">{rp.creators} créateur(s) · {rp.communities} comm.</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-purple-100/55">{obsData.privacyNotice}</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#130E24] border border-[#241B40] p-8 text-center text-sm text-purple-100/60">
              Cliquez sur « Actualiser les statistiques » pour charger les indicateurs agrégés en temps réel.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
