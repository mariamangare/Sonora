import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  Banknote,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  Clock,
  Code2,
  Coins,
  Cpu,
  CreditCard,
  FileWarning,
  Flag,
  FolderPlus,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  Loader2,
  Megaphone,
  MessageSquare,
  Music,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UsersRound,
  UserX,
  Video,
  X,
  XCircle,
} from 'lucide-react';
import { CURRENCY_PRESETS } from '../data/seedData';
import {
  AdCampaign,
  AdCatalogOffer,
  AdminInvite,
  AdminMessage,
  AdminRolePreset,
  AdminTeamGroup,
  AdvertiserProfile,
  AiAgentLog,
  AiAutopilotConfig,
  ArtistPayout,
  ArtistVerification,
  AwardCeremony,
  AwardNominee,
  AwardVotePayment,
  BillingCycle,
  BrandConfig,
  BroadcastAnnouncement,
  BroadcastAudience,
  CertificationType,
  CommerceConfig,
  ContentReport,
  CreatorCertification,
  CreatorGroup,
  CreatorTrophyAward,
  DisputeStatus,
  DisputeType,
  EditorialFeature,
  FinancialAuditLog,
  FinancialDispute,
  HeroBannerConfig,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  MusicCatalog,
  MusicChart,
  MusicStyle,
  NetworkType,
  NewTalentPick,
  OperationalIncident,
  PaymentConfig,
  PaymentNetwork,
  PaymentRequest,
  PayoutStatus,
  PlanCategory,
  PromoVideo,
  RequestStatus,
  SaleLedgerEntry,
  SocialChart,
  SponsorAd,
  SubscriptionPlan,
  Track,
  TrophyTemplate,
  UserModerationLog,
  UserProfile,
  AcademyCourse,
  AmbassadorProfile,
  BrandPartnershipProposal,
  ChallengeEntry,
  Community,
  CreatorChallenge,
  CreatorCollaboration,
  CreatorFestival,
  CreatorRecord,
  OrgNotification,
  OrgSettings,
  SupportTicket,
  SupportTicketStatus,
  BrandAssetStatus,
  BrandIdentityAsset,
  DesignLibraryItem,
  InterfaceRefStatus,
  InterfaceReference,
  UiSpecEnginePolicy,
  SonoraAsset,
  SonoraAssetStatus,
  AiCatalogAgent,
  AiChatThread,
  AdminPublication,
  SponsorMediaItem,
  LiveShow,
  LiveChatMessage,
  LiveModerationLog,
  ChatMessageRecord,
  ConversationRecord,
  MessageReportRecord,
  AgentOrderRecord,
  SecretVoiceAgentConfig,
  SupremeActionPayload,
  SupremeAiActionType,
  SupremeEventPlan,
  SupremeFeatureRequest,
  SupremeFeatureStatus,
  ControlEngineSnapshot,
  ControlEngineVersionRecord,
  DevChangeRecord,
  SonoraReleaseRecord,
  AppWallpaperConfig,
  DesignSystemComponentRecord,
  DesignSystemTokens,
  PromoProductItem,
  ReleaseCategory,
  ReleaseStatus,
} from '../types';
import { formatMoney, getLocalVideoUrl } from '../utils/mediaStorage';
import { formatTsDate, normalizePaymentRef, REQUEST_STATUS_META } from '../utils/financeEngine';
import { AdminAiAgentsPanel } from './AdminAiAgentsPanel';
import { AdminAiResearchPanel } from './AdminAiResearchPanel';
import { AdminAdsManagerPanel } from './AdminAdsManagerPanel';
import { AdminCommercePanel } from './AdminCommercePanel';
import {
  AdminDisputesAuditPanel,
  AdminFinanceReportsPanel,
  AdminPayoutsPanel,
} from './AdminFinancePanels';
import { CanvasDesigner } from './CanvasDesigner';
import {
  AdminBrandingPanel,
  AdminCoAdminsPanel,
  AdminMessagesPanel,
  AdminSponsorsPanel,
  AdminStylesPanel,
  AdminVerificationsPanel,
  AdminVideosPanel,
} from './AdminExtraTabs';
import {
  AdminAutomationOpsPanel,
  AdminBroadcastsPanel,
  AdminIncidentsPanel,
  AdminOverviewDashboard,
  AdminTeamsPanel,
} from './AdminGovernancePanels';
import { AdminCreatorEcosystemPanel } from './AdminCreatorEcosystemPanel';
import { AdminOrganizationsPanel } from './AdminOrganizationsPanel';
import { AdminInterfaceBrandPanel } from './AdminInterfaceBrandPanel';
import { AdminDesignMediaHub } from './AdminDesignMediaHub';
import { AdminAiCatalogPanel } from './AdminAiCatalogPanel';
import { AdminPublicationMediaPanel } from './AdminPublicationMediaPanel';
import { AdminLiveProductionStudio } from './AdminLiveProductionStudio';
import { AdminSupportInboxPanel } from './AdminSupportInboxPanel';
import { AdminSupremeAiPanel } from './AdminSupremeAiPanel';
import { AdminControlEnginePanel } from './AdminControlEnginePanel';
import { AdminDevelopmentEnginePanel } from './AdminDevelopmentEnginePanel';
import { AdminReleaseManagerPanel } from './AdminReleaseManagerPanel';
import { AdminDesignSystemPanel } from './AdminDesignSystemPanel';
import { AdminWallpaperPromosPanel } from './AdminWallpaperPromosPanel';
import { AdminSectorOrchestratorPanel } from './AdminSectorOrchestratorPanel';

type AdminTab =
  | 'overview'
  | 'supreme_ai'
  | 'orchestrator'
  | 'control_engine'
  | 'dev_engine'
  | 'release_manager'
  | 'design_system'
  | 'wallpapers_promos'
  | 'validations'
  | 'payouts'
  | 'finance_reports'
  | 'disputes'
  | 'incidents'
  | 'commerce'
  | 'ads_manager'
  | 'admin_publications'
  | 'live_studio'
  | 'support_inbox'
  | 'reports'
  | 'verifications'
  | 'messages'
  | 'broadcasts'
  | 'sponsors'
  | 'videos'
  | 'styles'
  | 'plans'
  | 'catalogs'
  | 'creator_ecosystem'
  | 'organizations'
  | 'ai_agents'
  | 'ai_catalog'
  | 'automation_ops'
  | 'ai_research'
  | 'branding'
  | 'interface_brand'
  | 'design_media'
  | 'canvas'
  | 'teams'
  | 'coadmins'
  | 'networks'
  | 'settings'
  | 'users';

interface AdminConsoleViewProps {
  isAdmin: boolean;
  isAuthenticated: boolean;
  primaryAdminEmail: string;
  adminRolePreset?: AdminRolePreset;
  brand: BrandConfig;
  autopilot: AiAutopilotConfig;
  agentLogs: AiAgentLog[];
  plans: SubscriptionPlan[];
  catalogs: MusicCatalog[];
  tracks: Track[];
  charts: MusicChart[];
  sponsors: SponsorAd[];
  musicStyles: MusicStyle[];
  promoVideos: PromoVideo[];
  adminInvites: AdminInvite[];
  adminMessages: AdminMessage[];
  artistVerifications: ArtistVerification[];
  networks: PaymentNetwork[];
  paymentConfig: PaymentConfig;
  heroBanner: HeroBannerConfig | null;
  requests: PaymentRequest[];
  artistPayouts?: ArtistPayout[];
  financialDisputes?: FinancialDispute[];
  financialAuditLogs?: FinancialAuditLog[];
  contentReports?: ContentReport[];
  teamGroups?: AdminTeamGroup[];
  incidents?: OperationalIncident[];
  announcements?: BroadcastAnnouncement[];
  moderationLogs?: UserModerationLog[];
  users: UserProfile[];
  onSavePlan: (plan: SubscriptionPlan) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
  onSaveCatalog: (catalog: MusicCatalog) => Promise<void>;
  onDeleteCatalog: (catalogId: string) => Promise<void>;
  onAutoRenewCatalogs?: () => Promise<void>;
  onSaveChart: (chart: MusicChart) => Promise<void>;
  onSaveSponsor: (ad: SponsorAd) => Promise<void>;
  onDeleteSponsor: (id: string) => Promise<void>;
  onSaveStyle: (style: MusicStyle) => Promise<void>;
  onDeleteStyle: (id: string) => Promise<void>;
  onSaveVideo: (vid: PromoVideo) => Promise<void>;
  onDeleteVideo: (id: string) => Promise<void>;
  onSaveBrand: (brand: BrandConfig) => Promise<void>;
  onSaveAutopilot: (cfg: AiAutopilotConfig) => Promise<void>;
  onAddAgentLog: (log: Omit<AiAgentLog, 'id' | 'createdAt'>) => Promise<void>;
  onAddAdminInvite: (email: string, label: string, rolePreset?: AdminRolePreset) => Promise<void>;
  onDeleteAdminInvite: (emailKey: string) => Promise<void>;
  onSendAdminMessage: (target: { uid: string; email: string; name: string }, body: string) => Promise<void>;
  commerceConfig: CommerceConfig;
  salesLedger: SaleLedgerEntry[];
  adCampaigns: AdCampaign[];
  adCatalogOffers: AdCatalogOffer[];
  advertiserProfiles: AdvertiserProfile[];
  onSaveCommerceConfig: (cfg: CommerceConfig) => Promise<void>;
  onSaveAdOffer: (offer: AdCatalogOffer) => Promise<void>;
  onDeleteAdOffer: (offerId: string) => Promise<void>;
  onUpdateAdCampaign: (campaignId: string, patch: Partial<AdCampaign>) => Promise<void>;
  onCreateAdminAdCampaign?: (
    payload: Omit<AdCampaign, 'id' | 'advertiserUid' | 'spentAmount' | 'metrics' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteAdCampaign: (campaignId: string) => Promise<void>;
  onToggleVerifyAdvertiser: (adv: AdvertiserProfile, verified: boolean) => Promise<void>;
  onReviewVerification: (req: ArtistVerification, decision: 'approved' | 'rejected' | 'suspended', note: string) => Promise<void>;
  onApplyHeroBanner: (banner: HeroBannerConfig) => Promise<void>;
  onSaveNetwork: (network: PaymentNetwork) => Promise<void>;
  onDeleteNetwork: (networkId: string) => Promise<void>;
  onSavePaymentConfig: (config: PaymentConfig) => Promise<void>;
  onReviewRequest: (
    request: PaymentRequest,
    decision: 'verifying' | 'needs_info' | 'escalated' | 'approved' | 'rejected' | 'expired',
    adminNote: string,
    extra?: { verifiedIndependent?: boolean }
  ) => Promise<void>;
  onProcessPayout?: (
    payout: ArtistPayout,
    patch: {
      status: PayoutStatus;
      paidAmount?: number;
      paidDate?: string;
      beneficiaryName?: string;
      destinationNumber?: string;
      transactionRef?: string;
      proofImagePreview?: string;
      proofFileName?: string;
      adminNote?: string;
      rejectionReason?: string;
    }
  ) => Promise<void>;
  onCreateDispute?: (payload: {
    type: DisputeType;
    amount: number;
    reason: string;
    userEmail?: string;
    referenceCode?: string;
    saleLedgerId?: string;
    markSaleStatus?: 'disputed' | 'refunded';
  }) => Promise<void>;
  onUpdateDispute?: (
    dispute: FinancialDispute,
    status: DisputeStatus,
    resolutionNote: string,
    markSaleStatus?: 'available' | 'disputed' | 'refunded'
  ) => Promise<void>;
  onToggleSuspendUser: (targetUser: UserProfile, suspend: boolean, reason: string) => Promise<void>;
  onModerateUser?: (
    targetUser: UserProfile,
    action: 'suspend' | 'block' | 'restore' | 'review',
    reason: string
  ) => Promise<void>;
  onSaveTeamGroup?: (group: AdminTeamGroup) => Promise<void>;
  onDeleteTeamGroup?: (groupId: string) => Promise<void>;
  onCreateIncident?: (payload: {
    category: IncidentCategory;
    severity: IncidentSeverity;
    title: string;
    description: string;
    userEmail?: string;
    relatedEntityId?: string;
    assigneeEmail?: string;
  }) => Promise<void>;
  onUpdateIncident?: (
    incident: OperationalIncident,
    patch: { status: IncidentStatus; assigneeEmail?: string; resolutionNote?: string; note: string }
  ) => Promise<void>;
  onSaveBroadcast?: (payload: {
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
  onRunAutomationFixes?: (payload: {
    expiredSubscriptionUserIds: string[];
    expiredCampaignIds: string[];
  }) => Promise<void>;
  onToggleCertifyUser?: (targetUser: UserProfile, verified: boolean) => Promise<void>;
  onToggleMonetizeUser?: (targetUser: UserProfile, monetized: boolean) => Promise<void>;
  onDeleteUserAccount?: (targetUser: UserProfile) => Promise<void>;
  onToggleMonetizeTrack?: (track: Track, monetized: boolean) => Promise<void>;
  onDeleteTrackAdmin?: (trackId: string) => Promise<void>;
  onResolveReport?: (report: ContentReport, status: ContentReport['status'], note: string) => Promise<void>;
  editorialFeatures?: EditorialFeature[];
  creatorGroups?: CreatorGroup[];
  certificationTypes?: CertificationType[];
  creatorCertifications?: CreatorCertification[];
  trophyTemplates?: TrophyTemplate[];
  creatorTrophies?: CreatorTrophyAward[];
  socialCharts?: SocialChart[];
  awardCeremonies?: AwardCeremony[];
  awardNominees?: AwardNominee[];
  awardVotePayments?: AwardVotePayment[];
  newTalentPicks?: NewTalentPick[];
  onSaveEditorialFeature?: (feat: Omit<EditorialFeature, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteEditorialFeature?: (id: string) => Promise<void>;
  onSaveCreatorGroup?: (group: Omit<CreatorGroup, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteCreatorGroup?: (id: string) => Promise<void>;
  onSendGroupMessage?: (group: CreatorGroup, body: string) => Promise<void>;
  onSaveCertificationType?: (certType: Omit<CertificationType, 'updatedAt'>) => Promise<void>;
  onIssueCertification?: (payload: {
    creator: UserProfile;
    certType: CertificationType;
    reason: string;
  }) => Promise<void>;
  onUpdateCertificationStatus?: (
    cert: CreatorCertification,
    action: 'renew' | 'revoke',
    note: string
  ) => Promise<void>;
  onSaveTrophyTemplate?: (tpl: Omit<TrophyTemplate, 'updatedAt'>) => Promise<void>;
  onAwardTrophy?: (payload: {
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
  onSaveSocialChart?: (chart: Omit<SocialChart, 'updatedAt'>) => Promise<void>;
  onDeleteSocialChart?: (id: string) => Promise<void>;
  onSaveAwardCeremony?: (ceremony: Omit<AwardCeremony, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSaveAwardNominee?: (nom: Omit<AwardNominee, 'updatedAt'>) => Promise<void>;
  onReviewVotePayment?: (
    payment: AwardVotePayment,
    decision: 'approved' | 'rejected',
    adminNote: string
  ) => Promise<void>;
  onRenewCeremonyCandidates?: (ceremony: AwardCeremony) => Promise<void>;
  onSaveNewTalentPick?: (pick: Omit<NewTalentPick, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteNewTalentPick?: (id: string) => Promise<void>;
  orgSettings?: OrgSettings;
  communities?: Community[];
  festivals?: CreatorFestival[];
  ambassadors?: AmbassadorProfile[];
  collaborations?: CreatorCollaboration[];
  brandPartnerships?: BrandPartnershipProposal[];
  academyCourses?: AcademyCourse[];
  creatorRecords?: CreatorRecord[];
  challenges?: CreatorChallenge[];
  challengeEntries?: ChallengeEntry[];
  supportTickets?: SupportTicket[];
  onSaveOrgSettings?: (settings: OrgSettings) => Promise<void>;
  onSendOrgNotification?: (payload: {
    userUid: string;
    orgKey: OrgNotification['orgKey'];
    title: string;
    body: string;
  }) => Promise<void>;
  onUpdateCommunity?: (id: string, patch: Partial<Community>) => Promise<void>;
  onDeleteCommunity?: (id: string) => Promise<void>;
  onSaveFestival?: (festival: Omit<CreatorFestival, 'updatedAt'>) => Promise<void>;
  onDeleteFestival?: (id: string) => Promise<void>;
  onSaveAmbassador?: (amb: Omit<AmbassadorProfile, 'updatedAt'>) => Promise<void>;
  onDeleteCollaboration?: (id: string) => Promise<void>;
  onUpdateBrandPartnership?: (
    proposal: BrandPartnershipProposal,
    status: BrandPartnershipProposal['status'],
    adminNote: string
  ) => Promise<void>;
  onSaveAcademyCourse?: (course: Omit<AcademyCourse, 'updatedAt'>) => Promise<void>;
  onDeleteAcademyCourse?: (id: string) => Promise<void>;
  onReviewRecord?: (record: CreatorRecord, status: 'verified' | 'rejected') => Promise<void>;
  onSaveChallenge?: (challenge: Omit<CreatorChallenge, 'updatedAt'>) => Promise<void>;
  onDeleteChallenge?: (id: string) => Promise<void>;
  onUpdateChallengeEntry?: (entry: ChallengeEntry, patch: Partial<ChallengeEntry>) => Promise<void>;
  onUpdateSupportTicket?: (
    ticket: SupportTicket,
    status: SupportTicketStatus,
    replyBody?: string
  ) => Promise<void>;
  uiSpecPolicy?: UiSpecEnginePolicy;
  interfaceReferences?: InterfaceReference[];
  brandIdentityAssets?: BrandIdentityAsset[];
  designLibraryItems?: DesignLibraryItem[];
  onSaveUiSpecPolicy?: (policy: UiSpecEnginePolicy) => Promise<void>;
  onSaveInterfaceRef?: (
    ref: Omit<InterfaceReference, 'updatedAt'>,
    summary: string
  ) => Promise<void>;
  onReviewInterfaceRef?: (
    ref: InterfaceReference,
    decision: InterfaceRefStatus,
    note: string
  ) => Promise<void>;
  onDeleteInterfaceRef?: (ref: InterfaceReference) => Promise<void>;
  onSaveBrandAsset?: (
    asset: Omit<BrandIdentityAsset, 'updatedAt'>,
    summary: string
  ) => Promise<void>;
  onReviewBrandAsset?: (
    asset: BrandIdentityAsset,
    decision: BrandAssetStatus,
    note: string
  ) => Promise<void>;
  onPublishBrandAsset?: (asset: BrandIdentityAsset) => Promise<void>;
  onDeleteBrandAsset?: (asset: BrandIdentityAsset) => Promise<void>;
  sonoraAssets?: SonoraAsset[];
  onSaveSonoraAsset?: (
    asset: Omit<SonoraAsset, 'updatedAt'>,
    summary: string
  ) => Promise<void>;
  onUpdateSonoraAssetStatus?: (
    asset: SonoraAsset,
    status: SonoraAssetStatus,
    summary: string
  ) => Promise<void>;
  onDeleteSonoraAsset?: (asset: SonoraAsset) => Promise<void>;
  aiCatalogAgents?: AiCatalogAgent[];
  onSaveAiCatalogAgent?: (
    agent: Omit<AiCatalogAgent, 'updatedAt'>,
    summary?: string
  ) => Promise<void>;
  onDeleteAiCatalogAgent?: (agent: AiCatalogAgent) => Promise<void>;
  onApplyAiCatalogAgentNow?: (agent: AiCatalogAgent) => Promise<void>;
  onSyncAllAiCatalogNow?: () => Promise<void>;
  onInitAiCatalog?: (defaults: Omit<AiCatalogAgent, 'updatedAt'>[]) => Promise<void>;
  aiChatThreads?: AiChatThread[];
  onSaveAiChatThread?: (thread: Omit<AiChatThread, 'updatedAt'>) => Promise<void>;
  onDeleteAiChatThread?: (threadId: string) => Promise<void>;
  adminPublications?: AdminPublication[];
  sponsorMediaItems?: SponsorMediaItem[];
  onSaveAdminPublication?: (pub: Omit<AdminPublication, 'updatedAt'>) => Promise<void>;
  onDeleteAdminPublication?: (id: string) => Promise<void>;
  onSaveSponsorMedia?: (item: Omit<SponsorMediaItem, 'updatedAt'>) => Promise<void>;
  onDeleteSponsorMedia?: (id: string) => Promise<void>;
  liveShows?: LiveShow[];
  liveChatMessages?: LiveChatMessage[];
  liveModerationLogs?: LiveModerationLog[];
  onSaveLiveShow?: (show: Omit<LiveShow, 'updatedAt'>) => Promise<void>;
  onDeleteLiveShow?: (showId: string) => Promise<void>;
  onPostLiveOfficialChat?: (showId: string, body: string) => Promise<void>;
  onToggleHideLiveChat?: (msg: LiveChatMessage) => Promise<void>;
  onBlockLiveChatUser?: (show: LiveShow, uid: string, label: string) => Promise<void>;
  onLogLiveModeration?: (showId: string, action: string, targetId: string, summary: string) => Promise<void>;
  messageReports?: MessageReportRecord[];
  conversations?: ConversationRecord[];
  chatMessages?: ChatMessageRecord[];
  onAdminUpdateSupportTicket?: (ticket: SupportTicket, patch: Partial<SupportTicket>, auditSummary: string) => Promise<void>;
  onAdminReplySupportTicket?: (ticket: SupportTicket, body: string) => Promise<void>;
  onAdminAddSupportInternalNote?: (ticket: SupportTicket, note: string) => Promise<void>;
  onAuditOpenReportedConversation?: (convId: string, reportId: string) => Promise<void>;
  onUpdateMessageReportStatus?: (report: MessageReportRecord, status: MessageReportRecord['status'], adminNote: string) => Promise<void>;
  supremeFeatureRequests?: SupremeFeatureRequest[];
  voiceAgentConfig?: SecretVoiceAgentConfig | null;
  agentOrders?: AgentOrderRecord[];
  onSaveSupremeFeature?: (item: Omit<SupremeFeatureRequest, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateSupremeFeatureStatus?: (item: SupremeFeatureRequest, status: SupremeFeatureStatus, executionResult?: string) => Promise<void>;
  onDeleteSupremeFeature?: (id: string) => Promise<void>;
  onSaveVoiceAgentConfig?: (cfg: Omit<SecretVoiceAgentConfig, 'updatedAt'>) => Promise<void>;
  onSaveAgentOrder?: (order: Omit<AgentOrderRecord, 'createdAt' | 'updatedAt'>) => Promise<void>;
  onExecuteSupremeAction?: (payload: {
    actionType: SupremeAiActionType;
    actionSummary?: string;
    actionPayload?: SupremeActionPayload;
    eventPlan?: SupremeEventPlan;
    sourceLabel: string;
  }) => Promise<string>;
  isFounder?: boolean;
  controlEngineSnapshot?: ControlEngineSnapshot;
  controlEngineVersions?: ControlEngineVersionRecord[];
  devChanges?: DevChangeRecord[];
  sonoraReleases?: SonoraReleaseRecord[];
  activeControlVersionId?: string;
  activeControlVersionNumber?: number;
  onRefreshControlLive?: () => void;
  onSaveControlDraft?: (label: string, summary: string, snapshot: ControlEngineSnapshot, changedSections: string[]) => Promise<ControlEngineVersionRecord>;
  onMarkControlPreviewed?: (versionId: string) => Promise<void>;
  onValidateControlVersion?: (versionId: string, passed: boolean, errors: string[], changedSections: string[]) => Promise<void>;
  onPublishControlVersion?: (version: ControlEngineVersionRecord) => Promise<void>;
  onRejectControlVersion?: (versionId: string, reason: string) => Promise<void>;
  onRollbackControlVersion?: (version: ControlEngineVersionRecord) => Promise<void>;
  onCreateDevChange?: (payload: {
    title: string;
    reason: string;
    moduleName: string;
    riskLevel: DevChangeRecord['riskLevel'];
    affectedFiles: string[];
    patchSummary: string;
    patchDiff: string;
    identifiedRisks: string[];
    rollbackPlan: string;
  }) => Promise<DevChangeRecord>;
  onUpdateDevChange?: (id: string, patch: Partial<DevChangeRecord>, historyNote: string) => Promise<void>;
  onRecordDevRelease?: (change: DevChangeRecord, status: SonoraReleaseRecord['status'], notes: string) => Promise<void>;
  designSystemTokens?: DesignSystemTokens;
  designSystemComponents?: DesignSystemComponentRecord[];
  appWallpaper?: AppWallpaperConfig;
  promoProducts?: PromoProductItem[];
  onCreateRelease?: (payload: {
    title: string;
    summary: string;
    category: ReleaseCategory;
    changesList: string[];
  }) => Promise<SonoraReleaseRecord>;
  onUpdateReleaseStatus?: (
    release: SonoraReleaseRecord,
    nextStatus: ReleaseStatus,
    note: string,
    extra?: Partial<SonoraReleaseRecord>
  ) => Promise<void>;
  onRollbackRelease?: (release: SonoraReleaseRecord) => Promise<void>;
  onPublishDesignTokens?: (nextTokens: DesignSystemTokens, note: string) => Promise<void>;
  onSaveDesignComponent?: (comp: Omit<DesignSystemComponentRecord, 'updatedAt'>) => Promise<void>;
  onDeprecateDesignComponent?: (comp: DesignSystemComponentRecord, reason: string) => Promise<void>;
  onSaveWallpaper?: (cfg: AppWallpaperConfig) => Promise<void>;
  onSavePromoProduct?: (item: Omit<PromoProductItem, 'updatedAt'>) => Promise<void>;
  onDeletePromoProduct?: (id: string) => Promise<void>;
  onSpawnSectorAgent?: (agent: { name: string; domain: string; roleTitle: string; mission: string }) => Promise<void>;
  onOrchestratorDirectAction?: (actionType: string, payload: Record<string, unknown>) => Promise<string>;
  isEmailUnverified?: boolean;
  onResendVerification?: () => Promise<void>;
  onOpenPublishTrack: () => void;
  onSeedDefaults: () => Promise<void>;
  onRequireAuth: () => void;
}

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  isAdmin,
  isAuthenticated,
  primaryAdminEmail,
  adminRolePreset = 'super_admin',
  brand,
  autopilot,
  agentLogs,
  plans,
  catalogs,
  tracks,
  charts,
  sponsors,
  musicStyles,
  promoVideos,
  adminInvites,
  adminMessages,
  artistVerifications,
  networks,
  paymentConfig,
  heroBanner,
  requests,
  artistPayouts = [],
  financialDisputes = [],
  financialAuditLogs = [],
  contentReports = [],
  teamGroups = [],
  incidents = [],
  announcements = [],
  moderationLogs = [],
  users,
  onSavePlan,
  onDeletePlan,
  onSaveCatalog,
  onDeleteCatalog,
  onAutoRenewCatalogs,
  onSaveChart,
  onSaveSponsor,
  onDeleteSponsor,
  onSaveStyle,
  onDeleteStyle,
  onSaveVideo,
  onDeleteVideo,
  onSaveBrand,
  onSaveAutopilot,
  onAddAgentLog,
  onAddAdminInvite,
  onDeleteAdminInvite,
  onSendAdminMessage,
  commerceConfig,
  salesLedger,
  adCampaigns,
  adCatalogOffers,
  advertiserProfiles,
  onSaveCommerceConfig,
  onSaveAdOffer,
  onDeleteAdOffer,
  onUpdateAdCampaign,
  onCreateAdminAdCampaign,
  onDeleteAdCampaign,
  onToggleVerifyAdvertiser,
  onReviewVerification,
  onApplyHeroBanner,
  onSaveNetwork,
  onDeleteNetwork,
  onSavePaymentConfig,
  onReviewRequest,
  onProcessPayout,
  onCreateDispute,
  onUpdateDispute,
  onToggleSuspendUser,
  onModerateUser,
  onSaveTeamGroup,
  onDeleteTeamGroup,
  onCreateIncident,
  onUpdateIncident,
  onSaveBroadcast,
  onRunAutomationFixes,
  onToggleCertifyUser,
  onToggleMonetizeUser,
  onDeleteUserAccount,
  onToggleMonetizeTrack,
  onDeleteTrackAdmin,
  onResolveReport,
  editorialFeatures = [],
  creatorGroups = [],
  certificationTypes = [],
  creatorCertifications = [],
  trophyTemplates = [],
  creatorTrophies = [],
  socialCharts = [],
  awardCeremonies = [],
  awardNominees = [],
  awardVotePayments = [],
  newTalentPicks = [],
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
  orgSettings,
  communities = [],
  festivals = [],
  ambassadors = [],
  collaborations = [],
  brandPartnerships = [],
  academyCourses = [],
  creatorRecords = [],
  challenges = [],
  challengeEntries = [],
  supportTickets = [],
  onSaveOrgSettings,
  onSendOrgNotification,
  onUpdateCommunity,
  onDeleteCommunity,
  onSaveFestival,
  onDeleteFestival,
  onSaveAmbassador,
  onDeleteCollaboration,
  onUpdateBrandPartnership,
  onSaveAcademyCourse,
  onDeleteAcademyCourse,
  onReviewRecord,
  onSaveChallenge,
  onDeleteChallenge,
  onUpdateChallengeEntry,
  onUpdateSupportTicket,
  uiSpecPolicy,
  interfaceReferences = [],
  brandIdentityAssets = [],
  designLibraryItems = [],
  onSaveUiSpecPolicy,
  onSaveInterfaceRef,
  onReviewInterfaceRef,
  onDeleteInterfaceRef,
  onSaveBrandAsset,
  onReviewBrandAsset,
  onPublishBrandAsset,
  onDeleteBrandAsset,
  sonoraAssets = [],
  onSaveSonoraAsset,
  onUpdateSonoraAssetStatus,
  onDeleteSonoraAsset,
  aiCatalogAgents = [],
  onSaveAiCatalogAgent,
  onDeleteAiCatalogAgent,
  onApplyAiCatalogAgentNow,
  onSyncAllAiCatalogNow,
  onInitAiCatalog,
  aiChatThreads = [],
  onSaveAiChatThread,
  onDeleteAiChatThread,
  adminPublications = [],
  sponsorMediaItems = [],
  onSaveAdminPublication,
  onDeleteAdminPublication,
  onSaveSponsorMedia,
  onDeleteSponsorMedia,
  liveShows = [],
  liveChatMessages = [],
  liveModerationLogs = [],
  onSaveLiveShow,
  onDeleteLiveShow,
  onPostLiveOfficialChat,
  onToggleHideLiveChat,
  onBlockLiveChatUser,
  onLogLiveModeration,
  messageReports = [],
  conversations = [],
  chatMessages = [],
  onAdminUpdateSupportTicket,
  onAdminReplySupportTicket,
  onAdminAddSupportInternalNote,
  onAuditOpenReportedConversation,
  onUpdateMessageReportStatus,
  supremeFeatureRequests = [],
  voiceAgentConfig = null,
  agentOrders = [],
  onSaveSupremeFeature,
  onUpdateSupremeFeatureStatus,
  onDeleteSupremeFeature,
  onSaveVoiceAgentConfig,
  onSaveAgentOrder,
  onExecuteSupremeAction,
  isFounder = true,
  controlEngineSnapshot,
  controlEngineVersions = [],
  devChanges = [],
  sonoraReleases = [],
  activeControlVersionId,
  activeControlVersionNumber,
  onRefreshControlLive,
  onSaveControlDraft,
  onMarkControlPreviewed,
  onValidateControlVersion,
  onPublishControlVersion,
  onRejectControlVersion,
  onRollbackControlVersion,
  onCreateDevChange,
  onUpdateDevChange,
  onRecordDevRelease,
  designSystemTokens,
  designSystemComponents = [],
  appWallpaper,
  promoProducts = [],
  onCreateRelease,
  onUpdateReleaseStatus,
  onRollbackRelease,
  onPublishDesignTokens,
  onSaveDesignComponent,
  onDeprecateDesignComponent,
  onSaveWallpaper,
  onSavePromoProduct,
  onDeletePromoProduct,
  onSpawnSectorAgent,
  onOrchestratorDirectAction,
  isEmailUnverified = false,
  onResendVerification,
  onOpenPublishTrack,
  onSeedDefaults,
}) => {
  const canManageFinance = adminRolePreset === 'super_admin' || adminRolePreset === 'finance_agent';
  const [tab, setTab] = useState<AdminTab>('overview');
  const [reqFilter, setReqFilter] = useState<RequestStatus | 'all'>('all');
  const [inspectingReq, setInspectingReq] = useState<PaymentRequest | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [verifiedIndependent, setVerifiedIndependent] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [aiProofLoading, setAiProofLoading] = useState(false);
  const [aiProofReport, setAiProofReport] = useState<{
    verdict: string;
    summary: string;
    checks: Array<{ label: string; ok: boolean; detail: string }>;
    visualAnalysis?: string;
  } | null>(null);

  // Plan editor state
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [planFeaturesText, setPlanFeaturesText] = useState('');
  const [aiPlanGoal, setAiPlanGoal] = useState('');
  const [aiPlanLoading, setAiPlanLoading] = useState(false);

  // Catalog editor state
  const [editingCatalog, setEditingCatalog] = useState<MusicCatalog | null>(null);

  // Network editor state
  const [editingNet, setEditingNet] = useState<PaymentNetwork | null>(null);

  // Payment config editor state
  const [cfgDraft, setCfgDraft] = useState<PaymentConfig>(paymentConfig);
  const [stepsText, setStepsText] = useState((paymentConfig.instructionsSteps || []).join('\n'));
  const [suspendingUser, setSuspendingUser] = useState<UserProfile | null>(null);
  const [moderationAction, setModerationAction] = useState<'suspend' | 'block' | 'review'>('suspend');
  const [suspendReason, setSuspendReason] = useState('');
  const [historyUserUid, setHistoryUserUid] = useState<string | null>(null);

  useEffect(() => {
    setCfgDraft(paymentConfig);
    setStepsText((paymentConfig.instructionsSteps || []).join('\n'));
  }, [paymentConfig]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (inspectingReq?.videoLocalKey) {
      getLocalVideoUrl(inspectingReq.videoLocalKey).then((url) => {
        if (active && url) {
          objectUrl = url;
          setLocalVideoUrl(url);
        }
      });
    } else {
      setLocalVideoUrl(null);
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [inspectingReq]);

  const filteredRequests = requests.filter((r) =>
    reqFilter === 'all' ? true : r.status === reqFilter
  );
  const pendingCount = requests.filter((r) =>
    ['submitted', 'pending', 'verifying', 'needs_info', 'escalated'].includes(r.status)
  ).length;
  const openPayoutsCount = artistPayouts.filter((p) =>
    ['requested', 'under_review', 'processing'].includes(p.status)
  ).length;

  const openNewPlan = () => {
    setEditingPlan({
      id: `plan_${Date.now()}`,
      name: 'Nouvelle offre',
      category: 'artiste',
      tagline: '',
      price: 5000,
      billingCycle: 'monthly',
      features: ['Avantage inclus'],
      limits: {
        monthlyUploads: 25,
        boostCredits: 2,
        maxCatalogs: 5,
        storageGb: 10,
        aiInsightsPerMonth: 10,
        analyticsDepth: '90 jours',
      },
      maxAccounts: 1,
      audioQuality: 'Lossless HD',
      adFree: true,
      offlineDownloads: true,
      isUpcoming: false,
      isActive: true,
      isPopular: false,
      sortOrder: plans.length + 1,
    });
    setPlanFeaturesText('Avantage inclus\nCrédits Boost mensuels');
  };

  const openEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan({
      ...plan,
      limits: plan.limits || {
        monthlyUploads: 10,
        boostCredits: 1,
        maxCatalogs: 3,
        storageGb: 5,
        aiInsightsPerMonth: 5,
        analyticsDepth: '28 jours',
      },
    });
    setPlanFeaturesText((plan.features || []).join('\n'));
  };

  const handleAiDraftPlan = async () => {
    if (!editingPlan) return;
    setAiPlanLoading(true);
    try {
      const resp = await fetch('/api/ai/assist-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: aiPlanGoal || editingPlan.name,
          currencySymbol: paymentConfig.currencySymbol,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Erreur IA');
      setEditingPlan({
        ...editingPlan,
        name: String(data.name || editingPlan.name),
        tagline: String(data.tagline || editingPlan.tagline),
        price: Number(data.suggestedPrice ?? editingPlan.price),
        limits: {
          monthlyUploads: Number(data.monthlyUploads ?? 25),
          boostCredits: Number(data.boostCredits ?? 2),
          maxCatalogs: editingPlan.limits?.maxCatalogs ?? 5,
          storageGb: editingPlan.limits?.storageGb ?? 15,
          aiInsightsPerMonth: Number(data.aiInsightsPerMonth ?? 10),
          analyticsDepth: editingPlan.limits?.analyticsDepth ?? '90 jours',
        },
      });
      if (Array.isArray(data.features)) {
        setPlanFeaturesText(data.features.join('\n'));
      }
    } finally {
      setAiPlanLoading(false);
    }
  };

  const handlePlanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setSaving(true);
    try {
      await onSavePlan({
        ...editingPlan,
        features: planFeaturesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 12),
      });
      setEditingPlan(null);
    } finally {
      setSaving(false);
    }
  };

  const openNewCatalog = () => {
    setEditingCatalog({
      id: `cat_${Date.now()}`,
      title: 'Nouveau catalogue musical',
      description: 'Sélection créée manuellement par l’administration.',
      category: 'Afrobeats',
      trackIds: tracks.slice(0, 3).map((t) => t.id),
      isActive: true,
      sortOrder: catalogs.length + 1,
    });
  };

  const toggleCatalogTrack = (trackId: string) => {
    if (!editingCatalog) return;
    const exists = editingCatalog.trackIds.includes(trackId);
    setEditingCatalog({
      ...editingCatalog,
      trackIds: exists
        ? editingCatalog.trackIds.filter((id) => id !== trackId)
        : [...editingCatalog.trackIds, trackId].slice(0, 60),
    });
  };

  const handleCatalogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCatalog) return;
    setSaving(true);
    try {
      await onSaveCatalog(editingCatalog);
      setEditingCatalog(null);
    } finally {
      setSaving(false);
    }
  };

  const openNewNetwork = (type: NetworkType) => {
    setEditingNet({
      id: `net_${Date.now()}`,
      type,
      name: type === 'mobile' ? 'Moov Money' : 'Société Générale',
      accountName: 'SONORA STREAMING SAS',
      accountNumber: type === 'mobile' ? '+225 01 00 00 00 00' : 'CI008 01001 000000000000 00',
      instructions: '',
      accentColor: '#1db954',
      isActive: true,
      sortOrder: networks.length + 1,
    });
  };

  const handleNetworkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingNet) return;
    setSaving(true);
    try {
      await onSaveNetwork(editingNet);
      setEditingNet(null);
    } finally {
      setSaving(false);
    }
  };

  const handleConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSavePaymentConfig({
        ...cfgDraft,
        instructionsSteps: stepsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 8),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (
    decision: 'verifying' | 'needs_info' | 'escalated' | 'approved' | 'rejected' | 'expired'
  ) => {
    if (!inspectingReq) return;
    setReviewError('');
    if (decision === 'rejected' && adminNote.trim().length < 4) {
      setReviewError('Veuillez indiquer le motif de refus avant de confirmer.');
      return;
    }
    if (decision === 'needs_info' && adminNote.trim().length < 4) {
      setReviewError('Précisez les informations complémentaires attendues.');
      return;
    }
    if (decision === 'approved') {
      if (!canManageFinance) {
        setReviewError('La validation finale est réservée aux rôles Super Admin et Agent financier.');
        return;
      }
      const normRef = normalizePaymentRef(inspectingReq.normalizedRef || inspectingReq.referenceCode);
      if (normRef) {
        const dup = requests.find(
          (r) =>
            r.id !== inspectingReq.id &&
            r.status === 'approved' &&
            normalizePaymentRef(r.normalizedRef || r.referenceCode) === normRef
        );
        if (dup) {
          setReviewError(
            `Double validation bloquée : la référence « ${normRef} » a déjà validé la demande de ${dup.userEmail}.`
          );
          return;
        }
      }
    }

    setSaving(true);
    try {
      await onReviewRequest(inspectingReq, decision, adminNote.trim(), {
        verifiedIndependent,
      });
      setInspectingReq(null);
      setAdminNote('');
      setVerifiedIndependent(false);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin && !isEmailUnverified) {
    return null;
  }
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="space-y-6 pb-12 max-w-6xl mx-auto">
      {isEmailUnverified && (
        <div className="rounded-2xl border-2 border-amber-400/60 bg-amber-500/15 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-base font-black text-amber-200">
              Confirmation de votre adresse e-mail requise
            </h2>
            <p className="text-xs text-amber-100/90 leading-relaxed">
              Vous êtes automatiquement redirigé vers votre espace réservé ({primaryAdminEmail}).
              Pour activer la sauvegarde sécurisée dans la base de données, cliquez sur le lien de
              vérification reçu par e-mail (ou connectez-vous avec Google pour une validation
              immédiate), puis rechargez la page.
            </p>
          </div>
          {onResendVerification && (
            <button
              type="button"
              onClick={onResendVerification}
              className="btn-spotify !min-h-[44px] !px-5 !text-xs shrink-0"
            >
              Renvoyer l’e-mail de vérification
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Administration Sonora
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Devise active : {paymentConfig.currencyName} ({paymentConfig.currencySymbol}) ·{' '}
            {plans.length} offres · {catalogs.length} catalogues · {pendingCount} validation
            {pendingCount > 1 ? 's' : ''} en attente
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onOpenPublishTrack}
            className="btn-spotify"
          >
            <Plus className="w-4 h-4" />
            Publier une chanson
          </button>
          <button
            onClick={onSeedDefaults}
            className="btn-studio"
          >
            <RefreshCw className="w-4 h-4 text-[#A855F7]" />
            Synchroniser ({plans.length} offres & catalogues)
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 p-2 bg-[#130E24] border-2 border-[#2F2358] rounded-2xl overflow-x-auto shadow-[0_10px_28px_rgba(0,0,0,0.4)]">
        {(
          [
            { id: 'overview', label: 'Vue centrale', icon: LayoutDashboard },
            { id: 'supreme_ai', label: `IA Suprême & Vocal (${supremeFeatureRequests.length})`, icon: Sparkles },
            { id: 'orchestrator', label: `Orchestrateur (${aiCatalogAgents.length})`, icon: Cpu },
            { id: 'control_engine', label: `Control Engine (${controlEngineVersions.length})`, icon: SlidersHorizontal },
            { id: 'dev_engine', label: `Dev Engine (${devChanges.length})`, icon: Code2 },
            { id: 'release_manager', label: `Release Manager (${sonoraReleases.length})`, icon: History },
            { id: 'design_system', label: `Design System (${designSystemComponents.length})`, icon: Palette },
            { id: 'wallpapers_promos', label: `Fonds & Produits (${promoProducts.length})`, icon: ImageIcon },
            { id: 'validations', label: `Validations (${pendingCount})`, icon: CheckCircle2 },
            { id: 'payouts', label: `Reversements (${openPayoutsCount})`, icon: Banknote },
            { id: 'finance_reports', label: 'Rapports financiers', icon: BarChart3 },
            { id: 'disputes', label: `Litiges & Audit (${financialDisputes.filter((d) => d.status === 'open').length})`, icon: Scale },
            {
              id: 'incidents',
              label: `Incidents (${incidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length})`,
              icon: FileWarning,
            },
            { id: 'commerce', label: 'Commerce & Commissions', icon: Coins },
            {
              id: 'ads_manager',
              label: `Publicité (${adCampaigns.length})`,
              icon: Megaphone,
            },
            {
              id: 'admin_publications',
              label: `Publications & Sponsors (${adminPublications.length + sponsorMediaItems.length})`,
              icon: Megaphone,
            },
            {
              id: 'live_studio',
              label: `Sonora Live Studio (${liveShows.length})`,
              icon: Radio,
            },
            {
              id: 'reports',
              label: `Signalements (${contentReports.filter((r) => r.status === 'pending').length})`,
              icon: Flag,
            },
            {
              id: 'verifications',
              label: `Vérifications (${artistVerifications.filter((v) => v.status === 'pending').length})`,
              icon: BadgeCheck,
            },
            {
              id: 'support_inbox',
              label: `Support Inbox (${supportTickets.length + messageReports.filter((r) => r.status === 'NEW').length})`,
              icon: MessageSquare,
            },
            { id: 'messages', label: 'Messagerie', icon: MessageSquare },
            { id: 'broadcasts', label: `Annonces (${announcements.length})`, icon: Radio },
            { id: 'sponsors', label: `Sponsors (${sponsors.length})`, icon: Megaphone },
            { id: 'videos', label: `Vidéos (${promoVideos.length})`, icon: Video },
            { id: 'styles', label: `Styles (${musicStyles.length})`, icon: Music },
            { id: 'plans', label: `Offres (${plans.length})`, icon: CreditCard },
            { id: 'catalogs', label: 'Catalogues', icon: FolderPlus },
            { id: 'creator_ecosystem', label: 'Écosystème & Awards', icon: Sparkles },
            { id: 'organizations', label: '12 Organisations', icon: Building2 },
            { id: 'automation_ops', label: '108 Agents & Auto', icon: Bot },
            {
              id: 'ai_catalog',
              label: `Catalogue IA (${aiCatalogAgents.length})`,
              icon: Sparkles,
            },
            { id: 'ai_agents', label: 'Agents IA & Bourses', icon: Sparkles },
            { id: 'ai_research', label: 'Recherche IA & Images', icon: Sparkles },
            { id: 'branding', label: 'Logo & Nom', icon: ImageIcon },
            {
              id: 'interface_brand',
              label: `Références & Identité (${interfaceReferences.length + brandIdentityAssets.length})`,
              icon: Layers,
            },
            {
              id: 'design_media',
              label: `Studio & Médias (${sonoraAssets.length})`,
              icon: ImageIcon,
            },
            { id: 'canvas', label: 'Canvas', icon: Palette },
            { id: 'teams', label: `Équipes (${teamGroups.length})`, icon: UsersRound },
            { id: 'coadmins', label: `Co-Admins (${adminInvites.length})`, icon: ShieldCheck },
            { id: 'networks', label: 'Réseaux', icon: Smartphone },
            { id: 'settings', label: 'Devise', icon: Coins },
            { id: 'users', label: `Membres (${users.length})`, icon: Users },
          ] as { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-full text-xs font-extrabold border-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1DB954] text-black border-[#86efac]/80 shadow-[0_6px_18px_rgba(29,185,84,0.3)]'
                  : 'bg-[#191230] text-purple-100/80 border-[#2F2358] hover:border-[#8B2DF5] hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-black' : 'text-[#A855F7]'}`} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 0: CENTRAL OVERVIEW DASHBOARD */}
      {tab === 'overview' && (
        <AdminOverviewDashboard
          users={users}
          tracks={tracks}
          salesLedger={salesLedger}
          paymentRequests={requests}
          artistPayouts={artistPayouts}
          adCampaigns={adCampaigns}
          sponsors={sponsors}
          adminMessages={adminMessages}
          incidents={incidents}
          contentReports={contentReports}
          agentLogs={agentLogs}
          financialAuditLogs={financialAuditLogs}
          teamGroups={teamGroups}
          onNavigateTab={(next) => setTab(next as AdminTab)}
        />
      )}

      {/* TAB: TEAMS & PERMISSIONS */}
      {tab === 'teams' && onSaveTeamGroup && onDeleteTeamGroup && (
        <AdminTeamsPanel
          teamGroups={teamGroups}
          financialAuditLogs={financialAuditLogs}
          moderationLogs={moderationLogs}
          onSaveTeamGroup={onSaveTeamGroup}
          onDeleteTeamGroup={onDeleteTeamGroup}
        />
      )}

      {/* TAB: INCIDENTS & CLAIMS */}
      {tab === 'incidents' && onCreateIncident && onUpdateIncident && (
        <AdminIncidentsPanel
          incidents={incidents}
          onCreateIncident={onCreateIncident}
          onUpdateIncident={onUpdateIncident}
        />
      )}

      {/* TAB: BROADCAST ANNOUNCEMENTS */}
      {tab === 'broadcasts' && onSaveBroadcast && (
        <AdminBroadcastsPanel
          announcements={announcements}
          users={users}
          advertiserProfiles={advertiserProfiles}
          onSaveBroadcast={onSaveBroadcast}
        />
      )}

      {/* TAB: 108 AGENTS & SERVER AUTOMATIONS */}
      {tab === 'automation_ops' && onRunAutomationFixes && (
        <AdminAutomationOpsPanel
          users={users}
          tracks={tracks}
          paymentRequests={requests}
          artistVerifications={artistVerifications}
          contentReports={contentReports}
          artistPayouts={artistPayouts}
          adCampaigns={adCampaigns}
          incidents={incidents}
          announcements={announcements}
          plans={plans}
          networks={networks}
          catalogs={catalogs}
          musicStyles={musicStyles}
          teamGroups={teamGroups}
          salesLedger={salesLedger}
          paymentConfig={paymentConfig}
          commerceConfig={commerceConfig}
          onAddAgentLog={onAddAgentLog}
          onRunAutomationFixes={onRunAutomationFixes}
        />
      )}

      {/* TAB: CREATOR ECOSYSTEM, SOCIAL CHARTS & AWARDS */}
      {tab === 'creator_ecosystem' &&
        onSaveEditorialFeature &&
        onDeleteEditorialFeature &&
        onSaveCreatorGroup &&
        onDeleteCreatorGroup &&
        onSendGroupMessage &&
        onSaveCertificationType &&
        onIssueCertification &&
        onUpdateCertificationStatus &&
        onSaveTrophyTemplate &&
        onAwardTrophy &&
        onSaveSocialChart &&
        onDeleteSocialChart &&
        onSaveAwardCeremony &&
        onSaveAwardNominee &&
        onSaveNewTalentPick &&
        onDeleteNewTalentPick && (
          <AdminCreatorEcosystemPanel
            plans={plans}
            paymentConfig={paymentConfig}
            networks={networks}
            users={users}
            tracks={tracks}
            editorialFeatures={editorialFeatures}
            creatorGroups={creatorGroups}
            certificationTypes={certificationTypes}
            creatorCertifications={creatorCertifications}
            trophyTemplates={trophyTemplates}
            creatorTrophies={creatorTrophies}
            socialCharts={socialCharts}
            awardCeremonies={awardCeremonies}
            awardNominees={awardNominees}
            awardVotePayments={awardVotePayments}
            newTalentPicks={newTalentPicks}
            onSavePlan={onSavePlan}
            onSaveEditorialFeature={onSaveEditorialFeature}
            onDeleteEditorialFeature={onDeleteEditorialFeature}
            onSaveCreatorGroup={onSaveCreatorGroup}
            onDeleteCreatorGroup={onDeleteCreatorGroup}
            onSendGroupMessage={onSendGroupMessage}
            onSaveCertificationType={onSaveCertificationType}
            onIssueCertification={onIssueCertification}
            onUpdateCertificationStatus={onUpdateCertificationStatus}
            onSaveTrophyTemplate={onSaveTrophyTemplate}
            onAwardTrophy={onAwardTrophy}
            onSaveSocialChart={onSaveSocialChart}
            onDeleteSocialChart={onDeleteSocialChart}
            onSaveAwardCeremony={onSaveAwardCeremony}
            onSaveAwardNominee={onSaveAwardNominee}
            onReviewVotePayment={onReviewVotePayment}
            onRenewCeremonyCandidates={onRenewCeremonyCandidates}
            onSaveNewTalentPick={onSaveNewTalentPick}
            onDeleteNewTalentPick={onDeleteNewTalentPick}
          />
        )}

      {/* TAB: 12 ADDITIONAL ORGANIZATIONS (13-24) */}
      {tab === 'organizations' &&
        orgSettings &&
        onSaveOrgSettings &&
        onSendOrgNotification &&
        onUpdateCommunity &&
        onDeleteCommunity &&
        onSaveFestival &&
        onDeleteFestival &&
        onSaveAmbassador &&
        onDeleteCollaboration &&
        onUpdateBrandPartnership &&
        onSaveAcademyCourse &&
        onDeleteAcademyCourse &&
        onReviewRecord &&
        onSaveChallenge &&
        onDeleteChallenge &&
        onUpdateChallengeEntry &&
        onUpdateSupportTicket && (
          <AdminOrganizationsPanel
            users={users}
            orgSettings={orgSettings}
            communities={communities}
            festivals={festivals}
            ambassadors={ambassadors}
            collaborations={collaborations}
            brandPartnerships={brandPartnerships}
            academyCourses={academyCourses}
            creatorRecords={creatorRecords}
            challenges={challenges}
            challengeEntries={challengeEntries}
            supportTickets={supportTickets}
            onSaveOrgSettings={onSaveOrgSettings}
            onSendOrgNotification={onSendOrgNotification}
            onUpdateCommunity={onUpdateCommunity}
            onDeleteCommunity={onDeleteCommunity}
            onSaveFestival={onSaveFestival}
            onDeleteFestival={onDeleteFestival}
            onSaveAmbassador={onSaveAmbassador}
            onDeleteCollaboration={onDeleteCollaboration}
            onUpdateBrandPartnership={onUpdateBrandPartnership}
            onSaveAcademyCourse={onSaveAcademyCourse}
            onDeleteAcademyCourse={onDeleteAcademyCourse}
            onReviewRecord={onReviewRecord}
            onSaveChallenge={onSaveChallenge}
            onDeleteChallenge={onDeleteChallenge}
            onUpdateChallengeEntry={onUpdateChallengeEntry}
            onUpdateSupportTicket={onUpdateSupportTicket}
          />
        )}

      {tab === 'supreme_ai' &&
        onSaveSupremeFeature &&
        onUpdateSupremeFeatureStatus &&
        onDeleteSupremeFeature &&
        onSaveVoiceAgentConfig &&
        onSaveAgentOrder &&
        onExecuteSupremeAction && (
          <AdminSupremeAiPanel
            actorEmail={primaryAdminEmail}
            platformContext={{
              currencyName: paymentConfig.currencyName,
              currencySymbol: paymentConfig.currencySymbol,
              tracksCount: tracks.length,
              usersCount: users.length,
              plansCount: plans.length,
              festivalsCount: festivals.length,
              pendingPayments: pendingCount,
            }}
            featureRequests={supremeFeatureRequests}
            voiceAgentConfig={voiceAgentConfig}
            agentOrders={agentOrders}
            onSaveFeatureRequest={onSaveSupremeFeature}
            onUpdateFeatureStatus={onUpdateSupremeFeatureStatus}
            onDeleteFeatureRequest={onDeleteSupremeFeature}
            onSaveVoiceAgentConfig={onSaveVoiceAgentConfig}
            onSaveAgentOrder={onSaveAgentOrder}
            onExecuteSupremeAction={onExecuteSupremeAction}
          />
        )}

      {tab === 'control_engine' &&
        controlEngineSnapshot &&
        onRefreshControlLive &&
        onSaveControlDraft &&
        onMarkControlPreviewed &&
        onValidateControlVersion &&
        onPublishControlVersion &&
        onRejectControlVersion &&
        onRollbackControlVersion && (
          <AdminControlEnginePanel
            actorEmail={primaryAdminEmail}
            adminRolePreset={adminRolePreset}
            isFounder={isFounder}
            liveSnapshot={controlEngineSnapshot}
            versions={controlEngineVersions}
            releases={sonoraReleases}
            activeVersionId={activeControlVersionId}
            activeVersionNumber={activeControlVersionNumber}
            onRefreshLive={onRefreshControlLive}
            onSaveDraft={onSaveControlDraft}
            onMarkPreviewed={onMarkControlPreviewed}
            onValidateVersion={onValidateControlVersion}
            onPublishVersion={onPublishControlVersion}
            onRejectVersion={onRejectControlVersion}
            onRollbackToVersion={onRollbackControlVersion}
          />
        )}

      {tab === 'dev_engine' &&
        onCreateDevChange &&
        onUpdateDevChange &&
        onRecordDevRelease && (
          <AdminDevelopmentEnginePanel
            actorEmail={primaryAdminEmail}
            isFounder={isFounder}
            changes={devChanges}
            releases={sonoraReleases}
            onCreateChange={onCreateDevChange}
            onUpdateChange={onUpdateDevChange}
            onRecordDevRelease={onRecordDevRelease}
          />
        )}

      {tab === 'orchestrator' &&
        onSpawnSectorAgent &&
        onOrchestratorDirectAction && (
          <AdminSectorOrchestratorPanel
            actorEmail={primaryAdminEmail}
            agents={aiCatalogAgents}
            platformContext={{
              currencyName: paymentConfig.currencyName,
              currencySymbol: paymentConfig.currencySymbol,
              workflowMode: paymentConfig.workflowMode || 'manual_deposit',
              tracksCount: tracks.length,
              usersCount: users.length,
              plansCount: plans.length,
            }}
            onSpawnSectorAgent={onSpawnSectorAgent}
            onExecuteDirectAction={onOrchestratorDirectAction}
          />
        )}

      {tab === 'release_manager' &&
        onCreateRelease &&
        onUpdateReleaseStatus &&
        onRollbackRelease && (
          <AdminReleaseManagerPanel
            actorEmail={primaryAdminEmail}
            isFounder={isFounder}
            releases={sonoraReleases}
            onCreateRelease={onCreateRelease}
            onUpdateReleaseStatus={onUpdateReleaseStatus}
            onRollbackRelease={onRollbackRelease}
          />
        )}

      {tab === 'design_system' &&
        designSystemTokens &&
        onPublishDesignTokens &&
        onSaveDesignComponent &&
        onDeprecateDesignComponent && (
          <AdminDesignSystemPanel
            actorEmail={primaryAdminEmail}
            isFounder={isFounder}
            tokens={designSystemTokens}
            components={designSystemComponents}
            onPublishTokens={onPublishDesignTokens}
            onSaveComponent={onSaveDesignComponent}
            onDeprecateComponent={onDeprecateDesignComponent}
          />
        )}

      {tab === 'wallpapers_promos' &&
        appWallpaper &&
        onSaveWallpaper &&
        onSavePromoProduct &&
        onDeletePromoProduct && (
          <AdminWallpaperPromosPanel
            actorEmail={primaryAdminEmail}
            wallpaper={appWallpaper}
            promoProducts={promoProducts}
            onSaveWallpaper={onSaveWallpaper}
            onSavePromoProduct={onSavePromoProduct}
            onDeletePromoProduct={onDeletePromoProduct}
            onJumpToTab={(t) => setTab(t)}
          />
        )}

      {/* TAB 1: VALIDATIONS */}
      {tab === 'validations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              ['all', 'submitted', 'pending', 'verifying', 'needs_info', 'escalated', 'approved', 'rejected', 'expired'] as (
                | RequestStatus
                | 'all'
              )[]
            ).map((f) => (
              <button
                key={f}
                onClick={() => setReqFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  reqFilter === f ? 'bg-white text-black' : 'bg-zinc-900 text-zinc-400 hover:text-white'
                }`}
              >
                {f === 'all' ? 'Toutes' : REQUEST_STATUS_META[f].shortLabel}
              </button>
            ))}
          </div>

          {filteredRequests.length === 0 ? (
            <div className="bg-[#121212] border border-zinc-800 rounded-xl p-12 text-center text-sm text-zinc-400">
              Aucune demande de paiement dans cette catégorie.
            </div>
          ) : (
            <div className="bg-[#121212] border border-zinc-800 rounded-xl divide-y divide-zinc-800/70">
              {filteredRequests.map((req) => {
                const meta = REQUEST_STATUS_META[req.status] || REQUEST_STATUS_META.pending;
                const normRef = normalizePaymentRef(req.normalizedRef || req.referenceCode);
                const hasMismatch =
                  typeof req.declaredAmount === 'number' &&
                  req.declaredAmount > 0 &&
                  Math.round(req.declaredAmount) !== Math.round(req.amount);
                const isScreenshotOnly = Boolean(req.screenshotPreview && !normRef);
                return (
                  <div key={req.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-white">
                        {req.userName || req.userEmail}{' '}
                        <span className="text-xs font-normal text-zinc-500">· {req.userEmail}</span>
                      </p>
                      <p className="text-xs text-zinc-300">
                        {req.purchaseType === 'track_purchase' ? 'Achat titre' : 'Offre'}{' '}
                        <strong>{req.trackTitle || req.planName}</strong> ·{' '}
                        <span className="font-mono text-[#1db954]">
                          {formatMoney(req.amount, req.currencySymbol)}
                        </span>{' '}
                        · {req.networkName}
                      </p>
                      <p className="text-xs text-zinc-500">
                        N° dépôt : <span className="font-mono text-zinc-300">{req.senderPhone}</span>
                        {normRef && (
                          <>
                            {' '}· Réf : <span className="font-mono text-zinc-200">{normRef}</span>
                          </>
                        )}{' '}
                        · {formatTsDate(req.createdAt, true)}
                      </p>
                      {(hasMismatch || isScreenshotOnly) && (
                        <p className="text-[11px] text-amber-300 inline-flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          {hasMismatch
                            ? `Écart montant : déclaré ${formatMoney(req.declaredAmount || 0, req.currencySymbol)}`
                            : 'Capture seule sans référence indépendante'}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${meta.bgClass}`}>
                        {req.status === 'approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : req.status === 'rejected' || req.status === 'expired' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {meta.shortLabel}
                      </span>
                      <button
                        onClick={() => {
                          setInspectingReq(req);
                          setAdminNote(req.adminNote || req.infoRequestNote || req.rejectionReason || '');
                          setVerifiedIndependent(Boolean(req.verifiedIndependent));
                          setReviewError('');
                          setAiProofReport(null);
                        }}
                        className="px-4 py-2 rounded-full bg-white text-black text-xs font-bold cursor-pointer"
                      >
                        Examiner
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 15+ PLANS & BOOSTS */}
      {tab === 'plans' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">
              Modifiez les prix, avantages et limites numériques de chaque offre ou créez-en de nouvelles.
            </p>
            <button
              onClick={openNewPlan}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Créer une offre
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plans.map((plan) => (
              <div key={plan.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-500 capitalize">{plan.category || 'auditeur'}</span>
                    <span className={`text-xs font-semibold ${plan.isActive ? 'text-[#1db954]' : 'text-zinc-500'}`}>
                      {plan.isActive ? 'Actif' : 'Masqué'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <p className="text-xl font-mono font-extrabold text-white">
                    {formatMoney(plan.price, paymentConfig.currencySymbol)}
                  </p>
                  {plan.limits && (
                    <p className="text-[11px] text-zinc-400">
                      {plan.limits.monthlyUploads >= 999 ? 'Illimité' : `${plan.limits.monthlyUploads} titres/m`} ·{' '}
                      {plan.limits.boostCredits} boosts · {plan.limits.aiInsightsPerMonth} IA/m
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-zinc-800/70">
                  <button
                    onClick={() => openEditPlan(plan)}
                    className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => onDeletePlan(plan.id)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-rose-950 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: DYNAMIC MUSIC CATALOGS */}
      {tab === 'catalogs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">
              Créez et modifiez vos catalogues d’accueil manuellement sans jamais toucher au code.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {onAutoRenewCatalogs && (
                <button
                  onClick={onAutoRenewCatalogs}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#8B2DF5] hover:bg-[#A855F7] text-white font-bold text-xs cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  Renouveler automatiquement
                </button>
              )}
              <button
                onClick={onOpenPublishTrack}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-bold text-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Ajouter une chanson
              </button>
              <button
                onClick={openNewCatalog}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                Nouveau catalogue
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {catalogs.map((cat) => (
              <div key={cat.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#1db954]">{cat.category || 'Général'}</p>
                    <h3 className="text-lg font-bold text-white">{cat.title}</h3>
                    <p className="text-xs text-zinc-400 mt-0.5">{cat.description}</p>
                  </div>
                  <span className={`text-xs font-semibold ${cat.isActive ? 'text-[#1db954]' : 'text-zinc-500'}`}>
                    {cat.isActive ? 'Visible' : 'Masqué'}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 tabular-nums">
                  {cat.trackIds.length} chansons dans ce catalogue
                </p>
                <div className="flex gap-2 pt-2 border-t border-zinc-800/60">
                  <button
                    onClick={() => setEditingCatalog({ ...cat })}
                    className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Gérer les titres
                  </button>
                  <button
                    onClick={() => onDeleteCatalog(cat.id)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-rose-950 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AI 24/7 AGENTS */}
      {tab === 'ai_agents' && (
        <AdminAiAgentsPanel
          tracks={tracks}
          charts={charts}
          musicStyles={musicStyles}
          currencySymbol={paymentConfig.currencySymbol}
          usersCount={users.length}
          pendingPayments={pendingCount}
          pendingVerifications={artistVerifications.filter((v) => v.status === 'pending').length}
          sponsorsCount={sponsors.filter((s) => s.isActive).length}
          autopilot={autopilot}
          agentLogs={agentLogs}
          onSaveChart={onSaveChart}
          onSaveAutopilot={onSaveAutopilot}
          onAddAgentLog={onAddAgentLog}
        />
      )}

      {tab === 'ai_research' && (
        <AdminAiResearchPanel
          brand={brand}
          platformContext={{
            tracksCount: tracks.length,
            usersCount: users.length,
            plansCount: plans.length,
            currencySymbol: paymentConfig.currencySymbol,
            pendingPayments: pendingCount,
          }}
          onApplyHeroBanner={onApplyHeroBanner}
          onSaveBrand={onSaveBrand}
        />
      )}

      {tab === 'payouts' && onProcessPayout && (
        <AdminPayoutsPanel
          payouts={artistPayouts}
          commerceConfig={commerceConfig}
          currencySymbol={paymentConfig.currencySymbol}
          canManageFinance={canManageFinance}
          onProcessPayout={onProcessPayout}
        />
      )}

      {tab === 'finance_reports' && (
        <AdminFinanceReportsPanel
          requests={requests}
          salesLedger={salesLedger}
          payouts={artistPayouts}
          disputes={financialDisputes}
          currencySymbol={paymentConfig.currencySymbol}
          canExport={canManageFinance}
        />
      )}

      {tab === 'disputes' && onCreateDispute && onUpdateDispute && (
        <AdminDisputesAuditPanel
          disputes={financialDisputes}
          auditLogs={financialAuditLogs}
          salesLedger={salesLedger}
          currencySymbol={paymentConfig.currencySymbol}
          canManageFinance={canManageFinance}
          onCreateDispute={onCreateDispute}
          onUpdateDispute={onUpdateDispute}
        />
      )}

      {tab === 'commerce' && (
        <AdminCommercePanel
          commerceConfig={commerceConfig}
          salesLedger={salesLedger}
          currencySymbol={paymentConfig.currencySymbol}
          onSaveCommerceConfig={onSaveCommerceConfig}
        />
      )}

      {tab === 'ads_manager' && (
        <AdminAdsManagerPanel
          currencySymbol={paymentConfig.currencySymbol}
          campaigns={adCampaigns}
          promoVideos={promoVideos}
          offers={adCatalogOffers}
          advertisers={advertiserProfiles}
          onSaveOffer={onSaveAdOffer}
          onDeleteOffer={onDeleteAdOffer}
          onCreateAdminCampaign={onCreateAdminAdCampaign}
          onUpdateCampaign={onUpdateAdCampaign}
          onDeleteCampaign={onDeleteAdCampaign}
          onSaveVideo={onSaveVideo}
          onToggleVerifyAdvertiser={onToggleVerifyAdvertiser}
        />
      )}

      {tab === 'admin_publications' &&
        onSaveAdminPublication &&
        onDeleteAdminPublication &&
        onSaveSponsorMedia &&
        onDeleteSponsorMedia && (
          <AdminPublicationMediaPanel
            actorEmail={primaryAdminEmail}
            currencySymbol={paymentConfig.currencySymbol}
            publications={adminPublications}
            sponsorMediaItems={sponsorMediaItems}
            sponsors={sponsors}
            sonoraAssets={sonoraAssets}
            adCampaigns={adCampaigns}
            onSavePublication={onSaveAdminPublication}
            onDeletePublication={onDeleteAdminPublication}
            onSaveSponsorMedia={onSaveSponsorMedia}
            onDeleteSponsorMedia={onDeleteSponsorMedia}
            onUpdateCampaign={onUpdateAdCampaign}
            onOpenAdsManager={() => setTab('ads_manager')}
          />
        )}

      {tab === 'live_studio' &&
        onSaveLiveShow &&
        onDeleteLiveShow &&
        onPostLiveOfficialChat &&
        onToggleHideLiveChat &&
        onBlockLiveChatUser &&
        onLogLiveModeration && (
          <AdminLiveProductionStudio
            actorEmail={primaryAdminEmail}
            shows={liveShows}
            chatMessages={liveChatMessages}
            moderationLogs={liveModerationLogs}
            tracks={tracks}
            sonoraAssets={sonoraAssets}
            sponsors={sponsors}
            aiAgents={aiCatalogAgents}
            onSaveShow={onSaveLiveShow}
            onDeleteShow={onDeleteLiveShow}
            onPostOfficialChat={onPostLiveOfficialChat}
            onToggleHideChat={onToggleHideLiveChat}
            onBlockChatUser={onBlockLiveChatUser}
            onLogModeration={onLogLiveModeration}
          />
        )}

      {tab === 'support_inbox' &&
        onAdminUpdateSupportTicket &&
        onAdminReplySupportTicket &&
        onAdminAddSupportInternalNote &&
        onAuditOpenReportedConversation &&
        onUpdateMessageReportStatus && (
          <AdminSupportInboxPanel
            tickets={supportTickets}
            messageReports={messageReports}
            conversations={conversations}
            chatMessages={chatMessages}
            actorEmail={primaryAdminEmail}
            onUpdateTicket={onAdminUpdateSupportTicket}
            onReplyTicket={onAdminReplySupportTicket}
            onAddInternalNote={onAdminAddSupportInternalNote}
            onAuditOpenReportedConversation={onAuditOpenReportedConversation}
            onUpdateReportStatus={onUpdateMessageReportStatus}
          />
        )}

      {tab === 'sponsors' && (
        <AdminSponsorsPanel
          sponsors={sponsors}
          onSaveSponsor={onSaveSponsor}
          onDeleteSponsor={onDeleteSponsor}
        />
      )}

      {tab === 'videos' && (
        <AdminVideosPanel
          videos={promoVideos}
          onSaveVideo={onSaveVideo}
          onDeleteVideo={onDeleteVideo}
        />
      )}

      {tab === 'styles' && (
        <AdminStylesPanel
          styles={musicStyles}
          onSaveStyle={onSaveStyle}
          onDeleteStyle={onDeleteStyle}
        />
      )}

      {tab === 'branding' && (
        <AdminBrandingPanel brand={brand} onSaveBrand={onSaveBrand} />
      )}

      {tab === 'interface_brand' &&
        uiSpecPolicy &&
        onSaveUiSpecPolicy &&
        onSaveInterfaceRef &&
        onReviewInterfaceRef &&
        onDeleteInterfaceRef &&
        onSaveBrandAsset &&
        onReviewBrandAsset &&
        onPublishBrandAsset &&
        onDeleteBrandAsset && (
          <AdminInterfaceBrandPanel
            currentEmail={primaryAdminEmail}
            brandName={brand.brandName}
            brandTagline={brand.tagline}
            uiSpecPolicy={uiSpecPolicy}
            interfaceReferences={interfaceReferences}
            brandIdentityAssets={brandIdentityAssets}
            designLibraryItems={designLibraryItems}
            onSaveUiSpecPolicy={onSaveUiSpecPolicy}
            onSaveInterfaceRef={onSaveInterfaceRef}
            onReviewInterfaceRef={onReviewInterfaceRef}
            onDeleteInterfaceRef={onDeleteInterfaceRef}
            onSaveBrandAsset={onSaveBrandAsset}
            onReviewBrandAsset={onReviewBrandAsset}
            onPublishBrandAsset={onPublishBrandAsset}
            onDeleteBrandAsset={onDeleteBrandAsset}
          />
        )}

      {tab === 'design_media' &&
        onSaveSonoraAsset &&
        onUpdateSonoraAssetStatus &&
        onDeleteSonoraAsset && (
          <AdminDesignMediaHub
            currentEmail={primaryAdminEmail}
            assets={sonoraAssets}
            onSaveAsset={onSaveSonoraAsset}
            onUpdateAssetStatus={onUpdateSonoraAssetStatus}
            onDeleteAsset={onDeleteSonoraAsset}
          />
        )}

      {tab === 'ai_catalog' &&
        onSaveAiCatalogAgent &&
        onDeleteAiCatalogAgent &&
        onApplyAiCatalogAgentNow &&
        onSyncAllAiCatalogNow &&
        onInitAiCatalog && (
          <AdminAiCatalogPanel
            agents={aiCatalogAgents}
            agentLogs={agentLogs}
            actorEmail={primaryAdminEmail}
            currencyLabel={`${paymentConfig.currencyName} (${paymentConfig.currencySymbol})`}
            liveCounts={{
              plans: plans.length,
              adCampaigns: adCampaigns.length,
              interfaceRefs: interfaceReferences.length,
              brandAssets: brandIdentityAssets.length,
              sonoraAssets: sonoraAssets.length,
              pendingReports: contentReports.filter((r) => r.status === 'pending').length,
              ceremonies: awardCeremonies.length,
            }}
            onSaveAgent={onSaveAiCatalogAgent}
            onDeleteAgent={onDeleteAiCatalogAgent}
            onApplyAgentNow={onApplyAiCatalogAgentNow}
            onSyncAllNow={onSyncAllAiCatalogNow}
            onInitializeCatalog={onInitAiCatalog}
            chatThreads={aiChatThreads}
            onSaveChatThread={onSaveAiChatThread}
            onDeleteChatThread={onDeleteAiChatThread}
            platformContext={{
              brandName: brand.brandName,
              currencyName: paymentConfig.currencyName,
              currencySymbol: paymentConfig.currencySymbol,
              totalPlans: plans.length,
              totalTracks: tracks.length,
              totalUsers: users.length,
              totalSponsors: sponsors.length,
              totalSponsorMediaItems: sponsorMediaItems.length,
              totalAdCampaigns: adCampaigns.length,
              activeAdCampaigns: adCampaigns.filter((c) => c.status === 'active').length,
              totalAdminPublications: adminPublications.length,
              publishedAdminPublications: adminPublications.filter((p) => p.status === 'PUBLISHED').length,
              totalSonoraAssets: sonoraAssets.length,
              pendingReports: contentReports.filter((r) => r.status === 'pending').length,
              totalCeremonies: awardCeremonies.length,
              pendingPayments: requests.filter((r) => r.status === 'pending').length,
              openIncidents: incidents.filter((i) => !['resolved', 'closed'].includes(i.status)).length,
            }}
          />
        )}

      {tab === 'coadmins' && (
        <AdminCoAdminsPanel
          invites={adminInvites}
          primaryAdminEmail={primaryAdminEmail}
          onAddInvite={onAddAdminInvite}
          onDeleteInvite={onDeleteAdminInvite}
        />
      )}

      {tab === 'messages' && (
        <AdminMessagesPanel
          users={users}
          messages={adminMessages}
          onSendMessage={onSendAdminMessage}
        />
      )}

      {tab === 'verifications' && (
        <AdminVerificationsPanel
          verifications={artistVerifications}
          onReview={onReviewVerification}
        />
      )}

      {/* TAB: SIGNALEMENTS, MONÉTISATION & MODÉRATION */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Flag className="w-5 h-5 text-rose-400" />
              Signalements utilisateurs ({contentReports.length})
            </h2>
            {contentReports.length === 0 ? (
              <div className="bg-[#130E24] border border-[#241B40] rounded-2xl p-8 text-center text-sm text-purple-200/60">
                Aucun signalement reçu pour le moment.
              </div>
            ) : (
              <div className="bg-[#130E24] border border-[#241B40] rounded-2xl divide-y divide-[#241B40]">
                {contentReports.map((rep) => (
                  <div key={rep.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-bold text-white">
                        {rep.targetType === 'track' ? 'Titre' : 'Compte'} :{' '}
                        <span className="text-[#A855F7]">{rep.targetTitle || rep.targetId}</span>
                      </p>
                      <p className="text-xs text-rose-300 font-semibold">Motif : {rep.reason}</p>
                      {rep.details && <p className="text-xs text-purple-200/70">{rep.details}</p>}
                      <p className="text-[11px] text-purple-200/45">
                        Signalé par : {rep.reporterEmail || rep.reporterUid} · Statut : {rep.status}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {onResolveReport && rep.status === 'pending' && (
                        <>
                          <button
                            onClick={() => onResolveReport(rep, 'resolved', 'Traité par l’administration.')}
                            className="px-3.5 py-1.5 rounded-full bg-[#1DB954] text-black text-xs font-bold cursor-pointer"
                          >
                            Résolu
                          </button>
                          <button
                            onClick={() => onResolveReport(rep, 'dismissed', 'Signalement classé sans suite.')}
                            className="px-3.5 py-1.5 rounded-full bg-[#241B40] text-purple-100 text-xs font-semibold cursor-pointer"
                          >
                            Ignorer
                          </button>
                        </>
                      )}
                      {rep.targetType === 'track' && onDeleteTrackAdmin && (
                        <button
                          onClick={() => onDeleteTrackAdmin(rep.targetId)}
                          className="px-3.5 py-1.5 rounded-full bg-rose-600/20 text-rose-300 border border-rose-500/30 text-xs font-semibold cursor-pointer"
                        >
                          Supprimer le titre
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Coins className="w-5 h-5 text-[#FFB800]" />
              Contrôle de monétisation & suppression des titres ({tracks.length})
            </h2>
            <p className="text-xs text-purple-200/60">
              Activez ou désactivez manuellement la monétisation pour chaque chanson. Les écoutes seules ne déclenchent aucun paiement automatique.
            </p>
            <div className="bg-[#130E24] border border-[#241B40] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm text-left min-w-[680px]">
                <thead className="text-xs text-purple-200/50 border-b border-[#241B40]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Titre</th>
                    <th className="py-3 px-4 font-medium">Artiste</th>
                    <th className="py-3 px-4 font-medium">Écoutes</th>
                    <th className="py-3 px-4 font-medium">Monétisation</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tracks.map((trk) => (
                    <tr key={trk.id} className="border-b last:border-b-0 border-[#241B40]/60">
                      <td className="py-3 px-4 font-semibold text-white">{trk.title}</td>
                      <td className="py-3 px-4 text-purple-200/70">{trk.artistName}</td>
                      <td className="py-3 px-4 font-mono text-xs text-purple-100">
                        {new Intl.NumberFormat('fr-FR').format(trk.playsCount)}
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {trk.isMonetized ? (
                          <span className="text-[#1DB954]">Activée</span>
                        ) : (
                          <span className="text-[#FFB800]">Désactivée</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          {onToggleMonetizeTrack && (
                            <button
                              onClick={() => onToggleMonetizeTrack(trk, !trk.isMonetized)}
                              className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                                trk.isMonetized
                                  ? 'bg-[#241B40] text-purple-100'
                                  : 'bg-[#1DB954] text-black'
                              }`}
                            >
                              {trk.isMonetized ? 'Couper' : 'Monétiser'}
                            </button>
                          )}
                          {onDeleteTrackAdmin && (
                            <button
                              onClick={() => onDeleteTrackAdmin(trk.id)}
                              title="Supprimer ce titre"
                              className="p-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CANVAS DESIGNER */}
      {tab === 'canvas' && (
        <CanvasDesigner
          currentBanner={heroBanner}
          onApplyBanner={onApplyHeroBanner}
        />
      )}

      {/* TAB 6: NETWORKS */}
      {tab === 'networks' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">
              Gérez vos numéros Mobile Money et vos comptes bancaires.
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => openNewNetwork('mobile')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1db954] text-black font-bold text-xs cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                Ajouter Mobile Money
              </button>
              <button
                onClick={() => openNewNetwork('bank')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-bold text-xs cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                Ajouter Banque
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {networks.map((net) => (
              <div key={net.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-zinc-500">
                      {net.type === 'mobile' ? 'Mobile Money' : 'Réseau Bancaire'}
                    </p>
                    <h3 className="text-lg font-bold text-white">{net.name}</h3>
                    {net.accountName && (
                      <p className="text-xs text-zinc-400">{net.accountName}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSaveNetwork({ ...net, isActive: !net.isActive })}
                    className={`text-xs font-semibold px-3 py-1 rounded-full border cursor-pointer ${
                      net.isActive
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-[#1db954]'
                        : 'bg-zinc-900 border-zinc-700 text-zinc-400'
                    }`}
                  >
                    {net.isActive ? 'Actif' : 'Désactivé'}
                  </button>
                </div>
                <p className="text-base font-mono font-bold text-zinc-100 break-all">{net.accountNumber}</p>
                {net.instructions && (
                  <p className="text-xs text-zinc-400 line-clamp-2">{net.instructions}</p>
                )}
                <div className="flex gap-2 pt-2 border-t border-zinc-800/60">
                  <button
                    onClick={() => setEditingNet({ ...net })}
                    className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white cursor-pointer"
                  >
                    Modifier
                  </button>
                  <button
                    onClick={() => onDeleteNetwork(net.id)}
                    className="p-2 rounded-lg bg-zinc-900 hover:bg-rose-950 text-zinc-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: MANUAL CURRENCY & SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={handleConfigSubmit}
          className="bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-6 max-w-3xl"
        >
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-white">Devise librement modifiable</h2>
            <div className="flex flex-wrap gap-1.5">
              {CURRENCY_PRESETS.map((p) => (
                <button
                  type="button"
                  key={p.symbol}
                  onClick={() =>
                    setCfgDraft({ ...cfgDraft, currencyName: p.name, currencySymbol: p.symbol })
                  }
                  className="px-3 py-1 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] text-zinc-300 cursor-pointer"
                >
                  {p.name} ({p.symbol})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Nom de la devise</label>
              <input
                type="text"
                required
                value={cfgDraft.currencyName}
                onChange={(e) => setCfgDraft({ ...cfgDraft, currencyName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">Symbole / Code</label>
              <input
                type="text"
                required
                value={cfgDraft.currencySymbol}
                onChange={(e) => setCfgDraft({ ...cfgDraft, currencySymbol: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-zinc-800/80">
            <h2 className="text-lg font-bold text-white">Fonctionnement des abonnements</h2>
            <textarea
              rows={3}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white resize-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-zinc-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={cfgDraft.requireSenderPhone} onChange={(e) => setCfgDraft({ ...cfgDraft, requireSenderPhone: e.target.checked })} className="accent-[#1db954]" />
                Exiger numéro de dépôt
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={cfgDraft.requireScreenshot} onChange={(e) => setCfgDraft({ ...cfgDraft, requireScreenshot: e.target.checked })} className="accent-[#1db954]" />
                Exiger capture d’écran
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={cfgDraft.requireVideo} onChange={(e) => setCfgDraft({ ...cfgDraft, requireVideo: e.target.checked })} className="accent-[#1db954]" />
                Exiger petite vidéo
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(cfgDraft.requireReference)} onChange={(e) => setCfgDraft({ ...cfgDraft, requireReference: e.target.checked })} className="accent-[#1db954]" />
                Exiger code référence
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1db954] text-black font-bold text-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            Enregistrer
          </button>
        </form>
      )}

      {/* TAB 8: USERS (CO-ADMIN PROMOTION & SUSPENSION) */}
      {tab === 'users' && (
        <div className="bg-[#121212] border border-zinc-800 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[780px]">
            <thead className="text-xs text-zinc-500 border-b border-zinc-800/80">
              <tr>
                <th className="py-3 px-4 font-medium">Utilisateur</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Statut</th>
                <th className="py-3 px-4 font-medium">Offre</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const emailLower = (u.email || '').toLowerCase();
                const isPrimary = emailLower === primaryAdminEmail.toLowerCase();
                const isCoAdmin = adminInvites.some((inv) => inv.email.toLowerCase() === emailLower && inv.active);
                const suspended = Boolean(u.isSuspended);
                const blocked = Boolean(u.isBlocked);
                const userLogs = moderationLogs.filter((m) => m.targetUid === u.uid);
                const showingHistory = historyUserUid === u.uid;
                return (
                  <React.Fragment key={u.uid}>
                    <tr className="border-b last:border-b-0 border-zinc-800/50">
                      <td className="py-3 px-4 font-medium text-white">
                        <div>{u.displayName}</div>
                        {(suspended || blocked) && (
                          <div className="text-[10px] text-rose-300 mt-0.5 max-w-[200px] truncate">
                            Motif : {blocked ? u.blockedReason : u.suspendedReason || 'Non précisé'}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-zinc-400">{u.email}</td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {isPrimary ? (
                          <span className="text-[#1db954]">Admin Principal</span>
                        ) : blocked ? (
                          <span className="text-red-400">Bloqué</span>
                        ) : suspended ? (
                          <span className="text-rose-400">Suspendu</span>
                        ) : isCoAdmin ? (
                          <span className="text-sky-400">Co-Admin</span>
                        ) : (
                          <span className="text-zinc-300">Actif</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {u.subscriptionStatus === 'active' ? (
                          <span className="text-[#1db954] font-semibold">{u.activePlanName}</span>
                        ) : (
                          <span className="text-zinc-500">Découverte Libre</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {!isPrimary && (
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {onToggleCertifyUser && (
                              <button
                                type="button"
                                onClick={() => onToggleCertifyUser(u, !u.artistVerified)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                  u.artistVerified
                                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                    : 'bg-[#241B40] text-purple-100 hover:bg-[#322658]'
                                }`}
                              >
                                <BadgeCheck className="w-3.5 h-3.5" />
                                {u.artistVerified ? 'Décertifier' : 'Certifier'}
                              </button>
                            )}
                            {onToggleMonetizeUser && (
                              <button
                                type="button"
                                onClick={() => onToggleMonetizeUser(u, !u.isMonetized)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                  u.isMonetized
                                    ? 'bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/40'
                                    : 'bg-[#241B40] text-[#FFB800]'
                                }`}
                              >
                                <Coins className="w-3.5 h-3.5" />
                                {u.isMonetized ? 'Monétisé' : 'Monétiser'}
                              </button>
                            )}
                            {isCoAdmin ? (
                              <button
                                type="button"
                                onClick={() => onDeleteAdminInvite(emailLower)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-200 cursor-pointer whitespace-nowrap"
                              >
                                Retirer Co-Admin
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onAddAdminInvite(emailLower, 'Co-Administrateur')}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-[#1db954] cursor-pointer whitespace-nowrap"
                              >
                                <UserPlus className="w-3.5 h-3.5" /> Co-Admin
                              </button>
                            )}
                            {(suspended || blocked) ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSuspendingUser(u);
                                    setModerationAction('review');
                                    setSuspendReason(blocked ? u.blockedReason || '' : u.suspendedReason || '');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  Réexaminer
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (onModerateUser) {
                                      await onModerateUser(u, 'restore', 'Compte restauré après réexamen administratif.');
                                    } else {
                                      await onToggleSuspendUser(u, false, '');
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#1db954] text-black text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  <UserCheck className="w-3.5 h-3.5" /> Restaurer
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSuspendingUser(u);
                                    setModerationAction('suspend');
                                    setSuspendReason('');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  <UserX className="w-3.5 h-3.5" /> Suspendre
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSuspendingUser(u);
                                    setModerationAction('block');
                                    setSuspendReason('');
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                >
                                  <Ban className="w-3.5 h-3.5" /> Bloquer
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setHistoryUserUid(showingHistory ? null : u.uid)}
                              title={`Historique (${userLogs.length})`}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] cursor-pointer"
                            >
                              <History className="w-3.5 h-3.5" />
                              {userLogs.length}
                            </button>
                            {onDeleteUserAccount && (
                              <button
                                type="button"
                                onClick={() => onDeleteUserAccount(u)}
                                title="Supprimer ce compte"
                                className="p-1.5 rounded-full bg-rose-600/20 hover:bg-rose-600/35 text-rose-300 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                    {showingHistory && (
                      <tr className="bg-zinc-950/60 border-b border-zinc-800/50">
                        <td colSpan={5} className="px-4 py-3">
                          <div className="text-[11px] font-semibold text-zinc-400 mb-2">
                            Historique de modération immuable — {u.email}
                          </div>
                          {userLogs.length === 0 ? (
                            <p className="text-xs text-zinc-500">Aucune décision enregistrée pour ce compte.</p>
                          ) : (
                            <div className="space-y-1.5">
                              {userLogs.map((log) => (
                                <div key={log.id} className="text-xs bg-zinc-900 border border-zinc-800 rounded-lg p-2 flex flex-wrap justify-between gap-2">
                                  <div>
                                    <span className="font-semibold text-white uppercase text-[10px] mr-2">
                                      {log.action}
                                    </span>
                                    <span className="text-zinc-300">{log.reason}</span>
                                  </div>
                                  <span className="text-[10px] text-zinc-500">
                                    {log.actorEmail} · {formatTsDate(log.createdAt)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Moderate User Modal (Suspend / Block / Review) */}
      {suspendingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setSuspendingUser(null)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              {moderationAction === 'block' ? (
                <Ban className="w-5 h-5 text-red-400" />
              ) : (
                <UserX className="w-5 h-5 text-amber-400" />
              )}
              {moderationAction === 'block'
                ? 'Bloquer ce compte'
                : moderationAction === 'review'
                  ? 'Réexaminer la décision'
                  : 'Suspendre ce compte'}
            </h3>
            <p className="text-xs text-zinc-400">
              {suspendingUser.displayName} ({suspendingUser.email}). Toute décision est journalisée dans l’historique immuable et reste réversible.
            </p>
            <textarea
              rows={3}
              required
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="Indiquez le motif précis et proportionné de cette décision..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendingUser(null)}
                className="btn-studio px-4 py-2 text-xs"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={async () => {
                  const finalReason =
                    suspendReason.trim() ||
                    (moderationAction === 'block'
                      ? 'Compte bloqué par l’administration.'
                      : moderationAction === 'review'
                        ? 'Décision réexaminée par l’administration.'
                        : 'Compte suspendu par l’administration.');
                  if (onModerateUser) {
                    await onModerateUser(suspendingUser, moderationAction, finalReason);
                  } else {
                    await onToggleSuspendUser(suspendingUser, moderationAction !== 'review', finalReason);
                  }
                  setSuspendingUser(null);
                }}
                className={`px-5 py-2 rounded-full text-white text-xs font-bold cursor-pointer ${
                  moderationAction === 'block'
                    ? 'bg-red-600 hover:bg-red-500'
                    : moderationAction === 'review'
                      ? 'bg-amber-600 hover:bg-amber-500'
                      : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {moderationAction === 'block'
                  ? 'Confirmer le blocage'
                  : moderationAction === 'review'
                    ? 'Enregistrer le réexamen'
                    : 'Confirmer la suspension'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Payment Proof Modal */}
      {inspectingReq && (() => {
        const normRef = normalizePaymentRef(inspectingReq.normalizedRef || inspectingReq.referenceCode);
        const dupReq = normRef
          ? requests.find(
              (r) =>
                r.id !== inspectingReq.id &&
                r.status === 'approved' &&
                normalizePaymentRef(r.normalizedRef || r.referenceCode) === normRef
            )
          : null;
        const hasAmountMismatch =
          typeof inspectingReq.declaredAmount === 'number' &&
          inspectingReq.declaredAmount > 0 &&
          Math.round(inspectingReq.declaredAmount) !== Math.round(inspectingReq.amount);
        const screenshotOnly = Boolean(inspectingReq.screenshotPreview && !normRef);

        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-2xl bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 relative my-8">
              <button onClick={() => setInspectingReq(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
              <div>
                <p className="text-xs text-[#1db954] font-semibold">Vérification manuelle de paiement</p>
                <h3 className="text-xl font-bold text-white mt-0.5">
                  {inspectingReq.trackTitle || inspectingReq.planName} ·{' '}
                  {formatMoney(inspectingReq.amount, inspectingReq.currencySymbol)}
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  {inspectingReq.userName} ({inspectingReq.userEmail}) · N° dépôt : {inspectingReq.senderPhone} · {inspectingReq.networkName}
                </p>
                <p className="text-xs text-zinc-300 mt-1 font-mono">
                  Référence normalisée : {normRef || 'Non fournie'} · Montant déclaré :{' '}
                  {formatMoney(inspectingReq.declaredAmount ?? inspectingReq.amount, inspectingReq.currencySymbol)}
                </p>
              </div>

              {(dupReq || hasAmountMismatch || screenshotOnly) && (
                <div className="space-y-1.5">
                  {dupReq && (
                    <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Double référence détectée : déjà utilisée pour valider {dupReq.userEmail} ({dupReq.planName}). Approbation bloquée.
                    </div>
                  )}
                  {hasAmountMismatch && (
                    <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Écart montant : déclaré {formatMoney(inspectingReq.declaredAmount || 0, inspectingReq.currencySymbol)} vs attendu {formatMoney(inspectingReq.amount, inspectingReq.currencySymbol)}.
                    </div>
                  )}
                  {screenshotOnly && (
                    <div className="p-2.5 rounded-lg bg-orange-500/15 border border-orange-500/40 text-xs text-orange-200 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Capture seule sans référence de transaction — vérifiez impérativement le relevé opérateur avant de valider.
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inspectingReq.screenshotPreview ? (
                  <img src={inspectingReq.screenshotPreview} alt="Capture" className="w-full max-h-60 object-contain rounded-lg bg-black border border-zinc-800" />
                ) : (
                  <div className="h-32 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs text-zinc-500">Aucune capture</div>
                )}
                {localVideoUrl ? (
                  <video src={localVideoUrl} controls className="w-full max-h-60 rounded-lg bg-black border border-zinc-800" />
                ) : inspectingReq.videoUrl ? (
                  <a href={inspectingReq.videoUrl} target="_blank" rel="noreferrer" className="h-32 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center gap-2 text-xs text-[#1db954]">
                    <Video className="w-5 h-5" /> Ouvrir le lien vidéo
                  </a>
                ) : inspectingReq.videoPoster ? (
                  <img src={inspectingReq.videoPoster} alt="Aperçu vidéo" className="w-full max-h-60 object-contain rounded-lg bg-black border border-zinc-800" />
                ) : (
                  <div className="h-32 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-center text-xs text-zinc-500">Aucune vidéo</div>
                )}
              </div>

              {/* AI Pre-Verification Agent */}
              <div className="rounded-xl border border-purple-500/35 bg-purple-950/20 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FFB800]" />
                    Agent IA de pré-vérification du dépôt
                  </span>
                  <button
                    type="button"
                    disabled={aiProofLoading}
                    onClick={async () => {
                      setAiProofLoading(true);
                      setAiProofReport(null);
                      try {
                        const resp = await fetch('/api/ai/verify-payment-proof', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            expectedAmount: inspectingReq.amount,
                            declaredAmount: inspectingReq.declaredAmount ?? inspectingReq.amount,
                            currencySymbol: inspectingReq.currencySymbol,
                            networkName: inspectingReq.networkName,
                            senderPhone: inspectingReq.senderPhone,
                            referenceCode: normRef || inspectingReq.referenceCode || '',
                            duplicateRefDetected: Boolean(dupReq),
                            screenshotDataUrl: inspectingReq.screenshotPreview || '',
                          }),
                        });
                        const data = await resp.json();
                        if (resp.ok) setAiProofReport(data);
                        else setReviewError(data.error || 'Pré-vérification indisponible.');
                      } catch {
                        setReviewError('Impossible de joindre l’agent IA de pré-vérification.');
                      } finally {
                        setAiProofLoading(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {aiProofLoading ? 'Analyse en cours…' : 'Lancer la pré-vérification IA'}
                  </button>
                </div>
                {aiProofReport && (
                  <div className="space-y-2 text-[11px]">
                    <p
                      className={`font-bold ${
                        aiProofReport.verdict === 'READY_TO_APPROVE' ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {aiProofReport.summary}
                    </p>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {aiProofReport.checks.map((c, idx) => (
                        <div
                          key={idx}
                          className={`rounded-lg px-2.5 py-1.5 border ${
                            c.ok
                              ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200'
                              : 'bg-rose-950/30 border-rose-500/30 text-rose-200'
                          }`}
                        >
                          <strong>{c.ok ? '✓' : '⚠'} {c.label} :</strong> {c.detail}
                        </div>
                      ))}
                    </div>
                    {aiProofReport.visualAnalysis && (
                      <p className="text-zinc-200 bg-black/40 border border-zinc-700 rounded-lg p-2.5 leading-relaxed">
                        <strong className="text-purple-300">Lecture capture :</strong> {aiProofReport.visualAnalysis}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedIndependent}
                  onChange={(e) => setVerifiedIndependent(e.target.checked)}
                  className="accent-[#1db954] w-4 h-4"
                />
                J’ai vérifié la réception réelle des fonds sur le compte opérateur (indépendamment de la capture).
              </label>

              <textarea
                rows={2}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Note interne, informations demandées, ou motif de refus (obligatoire pour refuser / demander des infos)..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
              />

              {reviewError && <p className="text-xs text-rose-400 font-semibold">{reviewError}</p>}

              <div className="flex flex-wrap justify-end gap-2">
                <button disabled={saving} onClick={() => handleDecision('verifying')} className="px-3.5 py-2 rounded-full bg-purple-500/20 text-purple-200 border border-purple-500/30 font-semibold text-xs cursor-pointer">
                  En vérification
                </button>
                <button disabled={saving} onClick={() => handleDecision('needs_info')} className="px-3.5 py-2 rounded-full bg-orange-500/20 text-orange-200 border border-orange-500/30 font-semibold text-xs cursor-pointer">
                  Demander infos
                </button>
                <button disabled={saving} onClick={() => handleDecision('escalated')} className="px-3.5 py-2 rounded-full bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-500/30 font-semibold text-xs cursor-pointer">
                  Escalader
                </button>
                <button disabled={saving} onClick={() => handleDecision('expired')} className="px-3.5 py-2 rounded-full bg-zinc-800 text-zinc-300 font-semibold text-xs cursor-pointer">
                  Expirer
                </button>
                <button disabled={saving} onClick={() => handleDecision('rejected')} className="px-4 py-2 rounded-full bg-rose-600/20 text-rose-300 border border-rose-500/30 font-bold text-xs cursor-pointer">
                  Refuser
                </button>
                <button
                  disabled={saving || !canManageFinance || Boolean(dupReq)}
                  onClick={() => handleDecision('approved')}
                  className="px-5 py-2 rounded-full bg-[#1db954] text-black font-extrabold text-xs cursor-pointer disabled:opacity-40"
                >
                  Valider & activer
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Plan Editor Modal with AI Assistant */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handlePlanSubmit} className="w-full max-w-xl bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 relative my-6">
            <button type="button" onClick={() => setEditingPlan(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white">Configurer l’offre & limites</h3>

            <div className="flex gap-2">
              <input
                value={aiPlanGoal}
                onChange={(e) => setAiPlanGoal(e.target.value)}
                placeholder="Ex : Pack VIP DJ pour week-end..."
                className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
              <button
                type="button"
                disabled={aiPlanLoading}
                onClick={handleAiDraftPlan}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-[#1db954] cursor-pointer whitespace-nowrap shrink-0"
              >
                {aiPlanLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
                Suggérer via IA
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required value={editingPlan.name} onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })} placeholder="Nom" className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white" />
              <input type="number" min={0} required value={editingPlan.price} onChange={(e) => setEditingPlan({ ...editingPlan, price: Number(e.target.value) })} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm font-mono text-white" />
              <select value={editingPlan.category || 'auditeur'} onChange={(e) => setEditingPlan({ ...editingPlan, category: e.target.value as PlanCategory })} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white">
                <option value="auditeur">Auditeur</option>
                <option value="artiste">Artiste</option>
                <option value="label">Label</option>
                <option value="boost">Boost</option>
                <option value="avenir">À venir</option>
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-zinc-500 block mb-1">Titres/mois</label>
                <input type="number" min={0} value={editingPlan.limits?.monthlyUploads ?? 10} onChange={(e) => setEditingPlan({ ...editingPlan, limits: { ...(editingPlan.limits || { boostCredits: 0, maxCatalogs: 2, storageGb: 5, aiInsightsPerMonth: 5, analyticsDepth: '28 jours' }), monthlyUploads: Number(e.target.value) } })} className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Crédits Boost</label>
                <input type="number" min={0} value={editingPlan.limits?.boostCredits ?? 0} onChange={(e) => setEditingPlan({ ...editingPlan, limits: { ...(editingPlan.limits || { monthlyUploads: 10, maxCatalogs: 2, storageGb: 5, aiInsightsPerMonth: 5, analyticsDepth: '28 jours' }), boostCredits: Number(e.target.value) } })} className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">IA/mois</label>
                <input type="number" min={0} value={editingPlan.limits?.aiInsightsPerMonth ?? 5} onChange={(e) => setEditingPlan({ ...editingPlan, limits: { ...(editingPlan.limits || { monthlyUploads: 10, boostCredits: 0, maxCatalogs: 2, storageGb: 5, analyticsDepth: '28 jours' }), aiInsightsPerMonth: Number(e.target.value) } })} className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Facturation</label>
                <select value={editingPlan.billingCycle} onChange={(e) => setEditingPlan({ ...editingPlan, billingCycle: e.target.value as BillingCycle })} className="w-full px-2 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-white">
                  <option value="monthly">Mensuel</option>
                  <option value="yearly">Annuel</option>
                  <option value="once">Unique</option>
                </select>
              </div>
            </div>

            <input value={editingPlan.tagline || ''} onChange={(e) => setEditingPlan({ ...editingPlan, tagline: e.target.value })} placeholder="Description courte" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <label className="text-zinc-500 block mb-1">Durée (jours)</label>
                <input type="number" min={1} value={editingPlan.durationDays ?? 30} onChange={(e) => setEditingPlan({ ...editingPlan, durationDays: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-white" />
              </div>
              <div>
                <label className="text-zinc-500 block mb-1">Quota hors ligne</label>
                <input type="number" min={0} value={editingPlan.downloadQuota ?? 0} onChange={(e) => setEditingPlan({ ...editingPlan, downloadQuota: Number(e.target.value) })} className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 font-mono text-white" />
              </div>
              <div className="col-span-2">
                <label className="text-zinc-500 block mb-1">Public cible</label>
                <select value={editingPlan.targetAudience || 'all'} onChange={(e) => setEditingPlan({ ...editingPlan, targetAudience: e.target.value as SubscriptionPlan['targetAudience'] })} className="w-full px-2 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-white">
                  <option value="all">Tous</option>
                  <option value="auditeur">Auditeurs</option>
                  <option value="artiste">Artistes</option>
                  <option value="label">Labels</option>
                  <option value="annonceur">Annonceurs</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <input value={editingPlan.expirationTerms || ''} onChange={(e) => setEditingPlan({ ...editingPlan, expirationTerms: e.target.value })} placeholder="Conditions d’expiration" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white" />
              <input value={editingPlan.renewalTerms || ''} onChange={(e) => setEditingPlan({ ...editingPlan, renewalTerms: e.target.value })} placeholder="Conditions de renouvellement" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white" />
            </div>
            <textarea rows={3} value={planFeaturesText} onChange={(e) => setPlanFeaturesText(e.target.value)} placeholder="Avantages réels uniquement (1 ligne par avantage)" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white resize-none" />
            <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editingPlan.offlineDownloads !== false} onChange={(e) => setEditingPlan({ ...editingPlan, offlineDownloads: e.target.checked })} className="accent-[#1db954]" />
                Téléchargement hors ligne
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editingPlan.isActive} onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })} className="accent-[#1db954]" />
                Active
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(editingPlan.isPopular)} onChange={(e) => setEditingPlan({ ...editingPlan, isPopular: e.target.checked })} className="accent-[#1db954]" />
                Populaire
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={Boolean(editingPlan.isUpcoming)} onChange={(e) => setEditingPlan({ ...editingPlan, isUpcoming: e.target.checked })} className="accent-[#1db954]" />
                Offre à venir
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingPlan(null)} className="px-4 py-2 text-sm text-zinc-400 cursor-pointer">Annuler</button>
              <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-[#1db954] text-black font-bold text-sm cursor-pointer">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {/* Catalog Editor Modal */}
      {editingCatalog && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleCatalogSubmit} className="w-full max-w-lg bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 relative my-6">
            <button type="button" onClick={() => setEditingCatalog(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white">Éditer le catalogue musical</h3>
            <input required value={editingCatalog.title} onChange={(e) => setEditingCatalog({ ...editingCatalog, title: e.target.value })} placeholder="Titre du catalogue" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white" />
            <input value={editingCatalog.description || ''} onChange={(e) => setEditingCatalog({ ...editingCatalog, description: e.target.value })} placeholder="Description" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white" />
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              <p className="text-xs text-zinc-400">Cochez les chansons à inclure :</p>
              {tracks.map((t) => (
                <label key={t.id} className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-zinc-900 text-xs text-zinc-200 cursor-pointer">
                  <input type="checkbox" checked={editingCatalog.trackIds.includes(t.id)} onChange={() => toggleCatalogTrack(t.id)} className="accent-[#1db954]" />
                  <span className="font-semibold">{t.title}</span>
                  <span className="text-zinc-500">· {t.artistName}</span>
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input type="checkbox" checked={editingCatalog.isActive} onChange={(e) => setEditingCatalog({ ...editingCatalog, isActive: e.target.checked })} className="accent-[#1db954]" />
              Afficher sur la page d’accueil
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingCatalog(null)} className="px-4 py-2 text-sm text-zinc-400 cursor-pointer">Annuler</button>
              <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-[#1db954] text-black font-bold text-sm cursor-pointer">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {/* Network Editor Modal */}
      {editingNet && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleNetworkSubmit} className="w-full max-w-lg bg-[#121212] border border-zinc-800 rounded-2xl p-6 space-y-4 relative">
            <button type="button" onClick={() => setEditingNet(null)} className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white">Réseau / Numéro de réception</h3>
            <div className="flex flex-wrap gap-1.5">
              {['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money', 'Ecobank', 'UBA'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setEditingNet({
                      ...editingNet,
                      name: preset,
                      type: ['Ecobank', 'UBA'].includes(preset) ? 'bank' : 'mobile',
                    })
                  }
                  className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 hover:border-[#1db954] text-[11px] text-zinc-200 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select value={editingNet.type} onChange={(e) => setEditingNet({ ...editingNet, type: e.target.value as NetworkType })} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white">
                <option value="mobile">Mobile Money</option>
                <option value="bank">Réseau Bancaire</option>
              </select>
              <input required value={editingNet.name} onChange={(e) => setEditingNet({ ...editingNet, name: e.target.value })} placeholder="Opérateur / Nom" className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white" />
            </div>
            <input required value={editingNet.accountNumber} onChange={(e) => setEditingNet({ ...editingNet, accountNumber: e.target.value })} placeholder="Numéro / RIB" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm font-mono text-white" />
            <input value={editingNet.accountName || ''} onChange={(e) => setEditingNet({ ...editingNet, accountName: e.target.value })} placeholder="Nom du bénéficiaire" className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white" />
            <textarea
              rows={2}
              value={editingNet.instructions || ''}
              onChange={(e) => setEditingNet({ ...editingNet, instructions: e.target.value })}
              placeholder="Instructions de paiement affichées aux utilisateurs (USSD, frais, délai...)"
              className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-white resize-none"
            />
            <label className="flex items-center gap-2 text-xs text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={editingNet.isActive}
                onChange={(e) => setEditingNet({ ...editingNet, isActive: e.target.checked })}
                className="accent-[#1db954] w-4 h-4"
              />
              Numéro actif et visible dans le catalogue de paiement
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingNet(null)} className="px-4 py-2 text-sm text-zinc-400 cursor-pointer">Annuler</button>
              <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-[#1db954] text-black font-bold text-sm cursor-pointer">Enregistrer</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
