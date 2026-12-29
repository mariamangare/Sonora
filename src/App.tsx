/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  Home,
  Library,
  LogIn,
  LogOut,
  MailCheck,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  isPrimaryAdminEmail,
  OperationType,
  registerWithEmail,
  resendVerificationEmail,
  resetUserPassword,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import {
  DEFAULT_AD_CATALOG_OFFERS,
  DEFAULT_ARTISTS,
  DEFAULT_AUTOPILOT_CONFIG,
  DEFAULT_BRAND_CONFIG,
  DEFAULT_CATALOGS,
  DEFAULT_CHARTS,
  DEFAULT_COMMERCE_CONFIG,
  DEFAULT_COMMENTS,
  DEFAULT_MUSIC_STYLES,
  DEFAULT_NETWORKS,
  DEFAULT_PAYMENT_CONFIG,
  DEFAULT_PLAYLISTS,
  DEFAULT_PLANS,
  DEFAULT_PROMO_VIDEOS,
  DEFAULT_SPONSORS,
  DEFAULT_TRACKS,
} from './data/seedData';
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
  AppView,
  ArtistComment,
  ArtistPayout,
  ArtistProfile,
  ArtistVerification,
  AwardCeremony,
  AwardNominee,
  AwardVote,
  AwardVotePayment,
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
  NewTalentPick,
  OperationalIncident,
  PaymentConfig,
  PaymentNetwork,
  PaymentRequest,
  PayoutStatus,
  Playlist,
  PromoVideo,
  ReleaseType,
  SaleLedgerEntry,
  SocialChart,
  SponsorAd,
  SubscriptionPlan,
  SynthPreset,
  Track,
  TrackCredits,
  TrackShortVideo,
  TrophyTemplate,
  UserModerationLog,
  UserProfile,
  AcademyCertificate,
  AcademyCourse,
  AmbassadorProfile,
  BrandPartnershipProposal,
  ChallengeEntry,
  ChallengeVote,
  Community,
  CommunityPost,
  CreatorChallenge,
  CreatorCollaboration,
  CreatorFestival,
  CreatorRecord,
  OrgNotification,
  OrgSettings,
  SupportTicket,
  SupportTicketCategory,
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
  AiCatalogDomain,
  AiChatThread,
  AdminPublication,
  SponsorMediaItem,
  LiveShow,
  LiveChatMessage,
  LiveModerationLog,
  SupportInternalNote,
  ConversationRecord,
  ChatMessageRecord,
  MessageReportRecord,
  UserBlockRecord,
  ArtistMessagingSettings,
  UserNotificationRecord,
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
} from './types';
import { DEFAULT_ORG_SETTINGS } from './data/organizationsPresets';
import { DEFAULT_UI_SPEC_POLICY } from './data/interfaceMediaPresets';
import {
  buildOrderedLaunchQueue,
  EMPTY_AD_METRICS,
  getEligibleCampaignsByFormat,
  isCampaignAutoCompleted,
} from './utils/adScheduler';
import { audioEngine } from './utils/audioEngine';
import {
  buildAutoRenewedChart,
  getIsoWeekKey,
  getTodayKey,
} from './utils/dailyRotation';
import {
  computeArtistBalances,
  computeSaleSplit,
  normalizePaymentRef,
  PAYOUT_STATUS_META,
  REQUEST_STATUS_META,
  timestampToMs,
} from './utils/financeEngine';
import {
  clearAllOfflineTracks,
  formatMoney,
  getAllOfflineTrackIds,
  getLocalAudioUrl,
  getOfflineStorageStats,
  getOfflineTrackUrl,
  OfflineStorageStats,
  removeOfflineTrack,
  saveOfflineTrack,
} from './utils/mediaStorage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { Sidebar } from './components/Sidebar';
import { PlayerBar } from './components/PlayerBar';
import { RightDrawer } from './components/RightDrawer';
import { HomeView } from './components/HomeView';
import { SearchView } from './components/SearchView';
import { ChartsView } from './components/ChartsView';
import { LibraryView } from './components/LibraryView';
import { PlaylistDetailView, SpecialLibraryView } from './components/PlaylistDetailView';
import { MessagesView } from './components/MessagesView';
import { SubscriptionsView } from './components/SubscriptionsView';
import { CheckoutCatalogView } from './components/CheckoutCatalogView';
import { ArtistStudioView } from './components/ArtistStudioView';
import { ArtistPublishView } from './components/ArtistPublishView';
import { AdminConsoleView } from './components/AdminConsoleView';
import { SettingsView } from './components/SettingsView';
import { DesignSystemView } from './components/DesignSystemView';
import { AdvertiserPortalView } from './components/AdvertiserPortalView';
import { CreatorEcosystemView } from './components/CreatorEcosystemView';
import { OrganizationsHubView } from './components/OrganizationsHubView';
import { PublicLivePlayerView } from './components/PublicLivePlayerView';
import { LaunchAdOverlay } from './components/SponsoredPlacements';
import { FullPlayerModal } from './components/FullPlayerModal';
import { AlbumDetailModal } from './components/AlbumDetailModal';
import { ArtistProfileModal } from './components/ArtistProfileModal';
import { ReportContentModal } from './components/ReportContentModal';
import { AuthModal } from './components/AuthModal';
import { PublishTrackModal } from './components/PublishTrackModal';
import { ArtistVerificationModal } from './components/ArtistVerificationModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

function makeSafeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) out[k] = v;
  });
  return out;
}

function SonoraApp() {
  // Navigation
  const [view, setView] = useState<AppView>('home');
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [checkoutTrackPurchase, setCheckoutTrackPurchase] = useState<Track | null>(null);
  const [selectedAlbumName, setSelectedAlbumName] = useState<string | null>(null);
  const [storageStats, setStorageStats] = useState<OfflineStorageStats>({
    count: 0,
    usedBytes: 0,
    quotaBytes: 100 * 1024 * 1024,
    browserUsageBytes: 0,
  });
  const [downloadQueuePaused, setDownloadQueuePaused] = useState(false);
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});
  const [activeDownloadCount, setActiveDownloadCount] = useState(0);
  const [drawerTab, setDrawerTab] = useState<'lyrics' | 'queue' | null>(null);

  // Auth & delegated co-admin status
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isInvitedCoAdmin, setIsInvitedCoAdmin] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | undefined>(undefined);

  // Core collections (hydrated with rich defaults, synced live with Firestore)
  const [tracks, setTracks] = useState<Track[]>(DEFAULT_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(DEFAULT_PLAYLISTS);
  const [catalogs, setCatalogs] = useState<MusicCatalog[]>(DEFAULT_CATALOGS);
  const [charts, setCharts] = useState<MusicChart[]>(DEFAULT_CHARTS);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(DEFAULT_PLANS);
  const [networks, setNetworks] = useState<PaymentNetwork[]>(DEFAULT_NETWORKS);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [heroBanner, setHeroBanner] = useState<HeroBannerConfig | null>(null);
  const [brand, setBrand] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
  const [autopilot, setAutopilot] = useState<AiAutopilotConfig>(DEFAULT_AUTOPILOT_CONFIG);
  const [sponsors, setSponsors] = useState<SponsorAd[]>(DEFAULT_SPONSORS);
  const [musicStyles, setMusicStyles] = useState<MusicStyle[]>(DEFAULT_MUSIC_STYLES);
  const [promoVideos, setPromoVideos] = useState<PromoVideo[]>(DEFAULT_PROMO_VIDEOS);
  const [comments, setComments] = useState<ArtistComment[]>(DEFAULT_COMMENTS);

  // Privileged & real-time collections
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [contentReports, setContentReports] = useState<ContentReport[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [adminInvites, setAdminInvites] = useState<AdminInvite[]>([]);
  const [adminMessages, setAdminMessages] = useState<AdminMessage[]>([]);
  const [artistVerifications, setArtistVerifications] = useState<ArtistVerification[]>([]);
  const [agentLogs, setAgentLogs] = useState<AiAgentLog[]>([]);
  const [commerceConfig, setCommerceConfig] = useState<CommerceConfig>(DEFAULT_COMMERCE_CONFIG);
  const [salesLedger, setSalesLedger] = useState<SaleLedgerEntry[]>([]);
  const [artistPayouts, setArtistPayouts] = useState<ArtistPayout[]>([]);
  const [financialDisputes, setFinancialDisputes] = useState<FinancialDispute[]>([]);
  const [financialAuditLogs, setFinancialAuditLogs] = useState<FinancialAuditLog[]>([]);
  const [teamGroups, setTeamGroups] = useState<AdminTeamGroup[]>([]);
  const [incidents, setIncidents] = useState<OperationalIncident[]>([]);
  const [announcements, setAnnouncements] = useState<BroadcastAnnouncement[]>([]);
  const [moderationLogs, setModerationLogs] = useState<UserModerationLog[]>([]);
  const [editorialFeatures, setEditorialFeatures] = useState<EditorialFeature[]>([]);
  const [creatorGroups, setCreatorGroups] = useState<CreatorGroup[]>([]);
  const [certificationTypes, setCertificationTypes] = useState<CertificationType[]>([]);
  const [creatorCertifications, setCreatorCertifications] = useState<CreatorCertification[]>([]);
  const [trophyTemplates, setTrophyTemplates] = useState<TrophyTemplate[]>([]);
  const [creatorTrophies, setCreatorTrophies] = useState<CreatorTrophyAward[]>([]);
  const [socialCharts, setSocialCharts] = useState<SocialChart[]>([]);
  const [awardCeremonies, setAwardCeremonies] = useState<AwardCeremony[]>([]);
  const [awardNominees, setAwardNominees] = useState<AwardNominee[]>([]);
  const [myAwardVotes, setMyAwardVotes] = useState<AwardVote[]>([]);
  const [awardVotePayments, setAwardVotePayments] = useState<AwardVotePayment[]>([]);
  const [newTalentPicks, setNewTalentPicks] = useState<NewTalentPick[]>([]);
  const [orgSettings, setOrgSettings] = useState<OrgSettings>(DEFAULT_ORG_SETTINGS);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [festivals, setFestivals] = useState<CreatorFestival[]>([]);
  const [ambassadors, setAmbassadors] = useState<AmbassadorProfile[]>([]);
  const [collaborations, setCollaborations] = useState<CreatorCollaboration[]>([]);
  const [brandPartnerships, setBrandPartnerships] = useState<BrandPartnershipProposal[]>([]);
  const [academyCourses, setAcademyCourses] = useState<AcademyCourse[]>([]);
  const [academyCertificates, setAcademyCertificates] = useState<AcademyCertificate[]>([]);
  const [creatorRecords, setCreatorRecords] = useState<CreatorRecord[]>([]);
  const [challenges, setChallenges] = useState<CreatorChallenge[]>([]);
  const [challengeEntries, setChallengeEntries] = useState<ChallengeEntry[]>([]);
  const [myChallengeVotes, setMyChallengeVotes] = useState<ChallengeVote[]>([]);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [orgNotifications, setOrgNotifications] = useState<OrgNotification[]>([]);
  const [uiSpecPolicy, setUiSpecPolicy] = useState<UiSpecEnginePolicy>(DEFAULT_UI_SPEC_POLICY);
  const [interfaceReferences, setInterfaceReferences] = useState<InterfaceReference[]>([]);
  const [brandIdentityAssets, setBrandIdentityAssets] = useState<BrandIdentityAsset[]>([]);
  const [designLibraryItems, setDesignLibraryItems] = useState<DesignLibraryItem[]>([]);
  const [sonoraAssets, setSonoraAssets] = useState<SonoraAsset[]>([]);
  const [aiCatalogAgents, setAiCatalogAgents] = useState<AiCatalogAgent[]>([]);
  const [aiChatThreads, setAiChatThreads] = useState<AiChatThread[]>([]);
  const [adminPublications, setAdminPublications] = useState<AdminPublication[]>([]);
  const [sponsorMediaItems, setSponsorMediaItems] = useState<SponsorMediaItem[]>([]);
  const [liveShows, setLiveShows] = useState<LiveShow[]>([]);
  const [liveChatMessages, setLiveChatMessages] = useState<LiveChatMessage[]>([]);
  const [liveModerationLogs, setLiveModerationLogs] = useState<LiveModerationLog[]>([]);
  const [conversations, setConversations] = useState<ConversationRecord[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageRecord[]>([]);
  const [reportedConversations, setReportedConversations] = useState<ConversationRecord[]>([]);
  const [reportedChatMessages, setReportedChatMessages] = useState<ChatMessageRecord[]>([]);
  const [messageReports, setMessageReports] = useState<MessageReportRecord[]>([]);
  const [userBlocks, setUserBlocks] = useState<UserBlockRecord[]>([]);
  const [artistMessagingSettings, setArtistMessagingSettings] = useState<ArtistMessagingSettings[]>([]);
  const [userNotifications, setUserNotifications] = useState<UserNotificationRecord[]>([]);
  const [supremeFeatureRequests, setSupremeFeatureRequests] = useState<SupremeFeatureRequest[]>([]);
  const [voiceAgentConfig, setVoiceAgentConfig] = useState<SecretVoiceAgentConfig | null>(null);
  const [agentOrders, setAgentOrders] = useState<AgentOrderRecord[]>([]);
  const [controlEngineVersions, setControlEngineVersions] = useState<ControlEngineVersionRecord[]>([]);
  const [devChanges, setDevChanges] = useState<DevChangeRecord[]>([]);
  const [sonoraReleases, setSonoraReleases] = useState<SonoraReleaseRecord[]>([]);
  const [controlEngineDoc, setControlEngineDoc] = useState<{
    colors?: ControlEngineSnapshot['colors'];
    menus?: ControlEngineSnapshot['menus'];
    featuredCategories?: string[];
    permissions?: ControlEngineSnapshot['permissions'];
    featureFlags?: ControlEngineSnapshot['featureFlags'];
    displaySettings?: ControlEngineSnapshot['displaySettings'];
    activeVersionId?: string;
    activeVersionNumber?: number;
  } | null>(null);
  const [designSystemTokens, setDesignSystemTokens] = useState<DesignSystemTokens>({
    version: '1.0.0',
    primaryColor: '#1DB954',
    secondaryColor: '#8B2DF5',
    accentColor: '#FF2D85',
    surfaceColor: '#110C22',
    surfaceAltColor: '#191230',
    textColor: '#F4F4F5',
    textMutedColor: '#A1A1AA',
    borderColor: '#2F2358',
    fontFamilyDisplay: 'Plus Jakarta Sans, sans-serif',
    fontFamilyBody: 'Inter, system-ui, sans-serif',
    baseFontSizePx: 14,
    headingWeight: 800,
    cardRadiusPx: 16,
    buttonRadiusPx: 9999,
    sectionGapPx: 24,
    buttonSize: 'generous',
    mobileCols: 1,
    tabletCols: 2,
    desktopCols: 4,
    founderApproved: true,
  });
  const [designSystemComponents, setDesignSystemComponents] = useState<DesignSystemComponentRecord[]>([]);
  const [appWallpaper, setAppWallpaper] = useState<AppWallpaperConfig>({
    enabled: false,
    overlayOpacity: 0.72,
    blurPx: 0,
    fitMode: 'cover',
    position: 'center',
  });
  const [promoProducts, setPromoProducts] = useState<PromoProductItem[]>([]);
  const [adCatalogOffers, setAdCatalogOffers] = useState<AdCatalogOffer[]>(DEFAULT_AD_CATALOG_OFFERS);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>([]);
  const [advertiserProfiles, setAdvertiserProfiles] = useState<AdvertiserProfile[]>([]);
  const [myAdvertiserProfile, setMyAdvertiserProfile] = useState<AdvertiserProfile | null>(null);
  const [launchAdDismissed, setLaunchAdDismissed] = useState(false);

  // Local fallback for guest likes, artist follows, offline in-app downloads & recently played
  const [guestLikes, setGuestLikes] = useState<string[]>(['trk_couronne_lagune', 'trk_nuit_abidjan']);
  const [guestFollows, setGuestFollows] = useState<string[]>(['art_kofi']);
  const [guestDownloads, setGuestDownloads] = useState<string[]>([]);
  const [guestRecent, setGuestRecent] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sonora_recent_ids');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string').slice(0, 40);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Modals & toast
  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);
  const [selectedArtistProfile, setSelectedArtistProfile] = useState<ArtistProfile | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    targetType: 'track' | 'account';
    targetId: string;
    targetTitle: string;
    targetOwnerUid?: string;
  } | null>(null);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [addToPlaylistTrackId, setAddToPlaylistTrackId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Audio player state
  const [queue, setQueue] = useState<Track[]>(DEFAULT_TRACKS);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(DEFAULT_TRACKS[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);

  const timerRef = useRef<number | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const usingHtmlAudioRef = useRef<boolean>(false);
  const playbackNonceRef = useRef<number>(0);
  const seededOnceRef = useRef(false);
  const didAutoRouteAdminRef = useRef<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3400);
  }, []);

  const isPrimaryAdminAccount = Boolean(user && isPrimaryAdminEmail(user.email));
  const isAdmin = Boolean(
    user &&
      user.emailVerified &&
      (isPrimaryAdminEmail(user.email) || isInvitedCoAdmin || userProfile?.role === 'admin')
  );
  const isPrimaryAdminUnverified = Boolean(isPrimaryAdminAccount && user && !user.emailVerified);
  const adminRolePreset: AdminRolePreset = useMemo(() => {
    if (!user?.email) return 'support_moderator';
    if (isPrimaryAdminEmail(user.email)) return 'super_admin';
    const inv = adminInvites.find((i) => i.email.toLowerCase() === user.email?.toLowerCase());
    return inv?.rolePreset || 'super_admin';
  }, [user, adminInvites]);

  // Never leave a non-admin user on the admin view (primary admin emails always allowed to see admin / verification banner)
  useEffect(() => {
    if (view === 'admin' && !isAdmin && !isPrimaryAdminAccount) {
      setView('home');
    }
  }, [view, isAdmin, isPrimaryAdminAccount]);

  // Guaranteed automatic redirect to Admin space on sign-up / sign-in for primary admin emails
  useEffect(() => {
    if (!authReady || !user) {
      didAutoRouteAdminRef.current = null;
      return;
    }
    if (isPrimaryAdminEmail(user.email) && didAutoRouteAdminRef.current !== user.uid) {
      didAutoRouteAdminRef.current = user.uid;
      setView('admin');
      setAuthModalOpen(false);
    }
  }, [authReady, user]);

  const likedTrackIds = user ? userProfile?.likedTrackIds || [] : guestLikes;
  const followedArtistIds = user ? userProfile?.followedArtistIds || [] : guestFollows;
  const purchasedTrackIds = useMemo(
    () => userProfile?.purchasedTrackIds || [],
    [userProfile?.purchasedTrackIds]
  );
  const hasOfflineSubRight = Boolean(
    isAdmin || userProfile?.subscriptionStatus === 'active'
  );
  const downloadedTrackIds = useMemo(() => {
    const merged = new Set<string>([...guestDownloads, ...(userProfile?.downloadedTrackIds || [])]);
    return Array.from(merged);
  }, [guestDownloads, userProfile?.downloadedTrackIds]);
  const recentlyPlayedIds = user ? userProfile?.recentlyPlayedIds || guestRecent : guestRecent;
  const myMusicTracks = useMemo(
    () => (user ? tracks.filter((t) => t.ownerUid === user.uid) : []),
    [tracks, user]
  );

  const refreshStorageStats = useCallback(() => {
    getOfflineStorageStats()
      .then((st) => setStorageStats(st))
      .catch(() => {});
  }, []);

  // Hydrate offline in-app downloads from IndexedDB on mount
  useEffect(() => {
    getAllOfflineTrackIds()
      .then((ids) => {
        setGuestDownloads(ids);
        refreshStorageStats();
      })
      .catch(() => {});
  }, [refreshStorageStats]);

  const stopAllAudio = useCallback(() => {
    audioEngine.stop();
    if (htmlAudioRef.current) htmlAudioRef.current.pause();
    usingHtmlAudioRef.current = false;
  }, []);

  const startTrackAudio = useCallback(
    async (track: Track, resumeFromSec?: number) => {
      const nonce = ++playbackNonceRef.current;
      audioEngine.stop();
      if (htmlAudioRef.current) htmlAudioRef.current.pause();

      const tryPlayBlobUrl = async (blobUrl: string | null) => {
        if (!blobUrl) return false;
        if (nonce !== playbackNonceRef.current) {
          URL.revokeObjectURL(blobUrl);
          return true;
        }
        if (activeObjectUrlRef.current) URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = blobUrl;
        if (!htmlAudioRef.current) htmlAudioRef.current = new Audio();
        const el = htmlAudioRef.current;
        el.src = blobUrl;
        el.volume = muted ? 0 : volume;
        if (typeof resumeFromSec === 'number' && resumeFromSec > 0) {
          el.currentTime = resumeFromSec;
        }
        usingHtmlAudioRef.current = true;
        try {
          await el.play();
          return true;
        } catch {
          usingHtmlAudioRef.current = false;
          return false;
        }
      };

      // 1. Prefer offline in-app cached audio (IndexedDB offline_downloads)
      const offlineUrl = await getOfflineTrackUrl(track.id);
      if (offlineUrl && (await tryPlayBlobUrl(offlineUrl))) return;

      // 2. Otherwise check uploaded local audio key
      if (track.localAudioKey) {
        const blobUrl = await getLocalAudioUrl(track.localAudioKey);
        if (await tryPlayBlobUrl(blobUrl)) return;
      }

      if (nonce !== playbackNonceRef.current) return;
      usingHtmlAudioRef.current = false;
      audioEngine.start(track.synthPreset, track.bpm || 104);
    },
    [muted, volume]
  );

  // Update browser tab title dynamically when admin edits brand name
  useEffect(() => {
    document.title = `${brand.brandName || 'Sonora'} — Streaming Musical & Réseau Artiste`;
  }, [brand.brandName]);

  // 1. Auth readiness listener + check delegated co-admin invite by email
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
      if (!fbUser) {
        setUserProfile(null);
        setIsInvitedCoAdmin(false);
        setPaymentRequests([]);
        setContentReports([]);
        setAllUsers([]);
        setAdminInvites([]);
        setAdminMessages([]);
        setArtistVerifications([]);
        setAgentLogs([]);
      } else if (fbUser.email) {
        const key = fbUser.email.toLowerCase();
        getDoc(doc(db, 'adminInvites', key))
          .then((snap) => setIsInvitedCoAdmin(snap.exists() && snap.data()?.active === true))
          .catch(() => setIsInvitedCoAdmin(false));
      }
    });
    return unsub;
  }, []);

  // 2. Load public collections from Firestore
  useEffect(() => {
    let cancelled = false;
    async function loadPublicData() {
      try {
        const [
          plansSnap,
          netsSnap,
          cfgSnap,
          heroSnap,
          brandSnap,
          autoSnap,
          catalogsSnap,
          chartsSnap,
          sponsorsSnap,
          stylesSnap,
          videosSnap,
          tracksSnap,
          playlistsSnap,
          commentsSnap,
          commerceSnap,
          adOffersSnap,
          publicAdsSnap,
          controlCfgSnap,
          designSysSnap,
          wallpaperSnap,
          promoProdsSnap,
        ] = await Promise.all([
          getDocs(query(collection(db, 'subscriptionPlans'), limit(40))),
          getDocs(query(collection(db, 'paymentNetworks'), limit(30))),
          getDoc(doc(db, 'appConfig', 'payments')),
          getDoc(doc(db, 'appConfig', 'heroBanner')),
          getDoc(doc(db, 'appConfig', 'branding')),
          getDoc(doc(db, 'appConfig', 'aiAutopilot')),
          getDocs(query(collection(db, 'catalogs'), limit(40))),
          getDocs(query(collection(db, 'charts'), limit(20))),
          getDocs(query(collection(db, 'sponsors'), limit(40))),
          getDocs(query(collection(db, 'musicStyles'), limit(80))),
          getDocs(query(collection(db, 'promoVideos'), limit(40))),
          getDocs(query(collection(db, 'tracks'), limit(100))),
          getDocs(query(collection(db, 'playlists'), where('isPublic', '==', true), limit(40))),
          getDocs(query(collection(db, 'artistComments'), limit(40))),
          getDoc(doc(db, 'appConfig', 'commerce')),
          getDocs(query(collection(db, 'adCatalogOffers'), limit(40))),
          getDocs(
            query(
              collection(db, 'adCampaigns'),
              where('paymentStatus', '==', 'paid'),
              where('status', 'in', ['approved', 'scheduled', 'active']),
              limit(60)
            )
          ),
          getDoc(doc(db, 'appConfig', 'controlEngine')),
          getDoc(doc(db, 'appConfig', 'designSystem')),
          getDoc(doc(db, 'appConfig', 'wallpapers')),
          getDocs(query(collection(db, 'promoProducts'), limit(40))),
        ]);

        if (cancelled) return;

        if (!plansSnap.empty) setPlans(plansSnap.docs.map((d) => d.data() as SubscriptionPlan));
        if (!netsSnap.empty) setNetworks(netsSnap.docs.map((d) => d.data() as PaymentNetwork));
        if (cfgSnap.exists()) setPaymentConfig(cfgSnap.data() as PaymentConfig);
        if (heroSnap.exists()) setHeroBanner(heroSnap.data() as HeroBannerConfig);
        if (brandSnap.exists()) {
          setBrand({ ...DEFAULT_BRAND_CONFIG, ...(brandSnap.data() as BrandConfig) });
        }
        if (autoSnap.exists()) {
          setAutopilot({ ...DEFAULT_AUTOPILOT_CONFIG, ...(autoSnap.data() as AiAutopilotConfig) });
        }
        if (controlCfgSnap.exists()) {
          const cd = controlCfgSnap.data() as Record<string, unknown>;
          setControlEngineDoc({
            colors: cd.colors as ControlEngineSnapshot['colors'] | undefined,
            menus: cd.menus as ControlEngineSnapshot['menus'] | undefined,
            featuredCategories: cd.featuredCategories as string[] | undefined,
            permissions: cd.permissions as ControlEngineSnapshot['permissions'] | undefined,
            featureFlags: cd.featureFlags as ControlEngineSnapshot['featureFlags'] | undefined,
            displaySettings: cd.displaySettings as ControlEngineSnapshot['displaySettings'] | undefined,
            activeVersionId: typeof cd.activeVersionId === 'string' ? cd.activeVersionId : undefined,
            activeVersionNumber: typeof cd.activeVersionNumber === 'number' ? cd.activeVersionNumber : undefined,
          });
        }
        if (designSysSnap.exists()) {
          setDesignSystemTokens((prev) => ({
            ...prev,
            ...(designSysSnap.data() as Partial<DesignSystemTokens>),
          }));
        }
        if (wallpaperSnap.exists()) {
          setAppWallpaper((prev) => ({
            ...prev,
            ...(wallpaperSnap.data() as Partial<AppWallpaperConfig>),
          }));
        }
        if (!promoProdsSnap.empty) {
          const list = promoProdsSnap.docs.map((d) => d.data() as PromoProductItem);
          list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
          setPromoProducts(list);
        }
        if (!catalogsSnap.empty) setCatalogs(catalogsSnap.docs.map((d) => d.data() as MusicCatalog));
        if (!chartsSnap.empty) setCharts(chartsSnap.docs.map((d) => d.data() as MusicChart));
        if (!sponsorsSnap.empty) setSponsors(sponsorsSnap.docs.map((d) => d.data() as SponsorAd));
        if (!stylesSnap.empty) setMusicStyles(stylesSnap.docs.map((d) => d.data() as MusicStyle));
        if (!videosSnap.empty) setPromoVideos(videosSnap.docs.map((d) => d.data() as PromoVideo));
        if (!tracksSnap.empty) {
          const loadedTracks = tracksSnap.docs.map((d) => d.data() as Track);
          setTracks(loadedTracks);
          setQueue(loadedTracks);
          setCurrentTrack((prev) => prev || loadedTracks[0] || null);
        }
        if (!playlistsSnap.empty) {
          const pubPlaylists = playlistsSnap.docs.map((d) => d.data() as Playlist);
          setPlaylists((prev) => {
            const ids = new Set(pubPlaylists.map((p) => p.id));
            return [...pubPlaylists, ...prev.filter((p) => !ids.has(p.id) && p.ownerUid === user?.uid)];
          });
        }
        if (!commentsSnap.empty) {
          setComments(commentsSnap.docs.map((d) => d.data() as ArtistComment));
        }
        if (commerceSnap.exists()) {
          setCommerceConfig({ ...DEFAULT_COMMERCE_CONFIG, ...(commerceSnap.data() as CommerceConfig) });
        }
        if (!adOffersSnap.empty) {
          setAdCatalogOffers(adOffersSnap.docs.map((d) => d.data() as AdCatalogOffer));
        }
        if (!publicAdsSnap.empty) {
          const loadedAds = publicAdsSnap.docs.map((d) => d.data() as AdCampaign);
          setAdCampaigns((prev) => {
            const ids = new Set(loadedAds.map((a) => a.id));
            return [...loadedAds, ...prev.filter((a) => !ids.has(a.id))];
          });
        }
        try {
          const pubPostsSnap = await getDocs(
            query(collection(db, 'adminPublications'), where('status', '==', 'PUBLISHED'), limit(30))
          );
          if (!cancelled && !pubPostsSnap.empty) {
            const pubList = pubPostsSnap.docs.map((d) => d.data() as AdminPublication);
            setAdminPublications((prev) => {
              const ids = new Set(pubList.map((p) => p.id));
              return [...pubList, ...prev.filter((p) => !ids.has(p.id))];
            });
          }
        } catch {
          // Public publications may not exist yet
        }
      } catch (err) {
        console.warn('Chargement catalogue Firestore:', err);
      }
    }
    loadPublicData();
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  // Live real-time sync for wallpapers, design system tokens & promotional products (visible to all users immediately)
  useEffect(() => {
    const uDesign = onSnapshot(
      doc(db, 'appConfig', 'designSystem'),
      (snap) => {
        if (snap.exists()) {
          setDesignSystemTokens((prev) => ({
            ...prev,
            ...(snap.data() as Partial<DesignSystemTokens>),
          }));
        }
      },
      () => {}
    );
    const uWall = onSnapshot(
      doc(db, 'appConfig', 'wallpapers'),
      (snap) => {
        if (snap.exists()) {
          setAppWallpaper((prev) => ({
            ...prev,
            ...(snap.data() as Partial<AppWallpaperConfig>),
          }));
        }
      },
      () => {}
    );
    const uPromos = onSnapshot(
      query(collection(db, 'promoProducts'), limit(60)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PromoProductItem);
        list.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        setPromoProducts(list);
      },
      () => {}
    );
    return () => {
      uDesign();
      uWall();
      uPromos();
    };
  }, []);

  // Apply centralized SONORA_DESIGN_SYSTEM tokens live to document CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--sonora-primary', designSystemTokens.primaryColor);
    root.style.setProperty('--sonora-secondary', designSystemTokens.secondaryColor);
    root.style.setProperty('--sonora-accent', designSystemTokens.accentColor);
    root.style.setProperty('--sonora-surface', designSystemTokens.surfaceColor);
    root.style.setProperty('--sonora-surface-alt', designSystemTokens.surfaceAltColor);
    root.style.setProperty('--sonora-text', designSystemTokens.textColor);
    root.style.setProperty('--sonora-text-muted', designSystemTokens.textMutedColor);
    root.style.setProperty('--sonora-border', designSystemTokens.borderColor);
    root.style.setProperty('--sonora-card-radius', `${designSystemTokens.cardRadiusPx}px`);
    root.style.setProperty('--sonora-btn-radius', `${designSystemTokens.buttonRadiusPx}px`);
    root.style.setProperty('--sonora-gap', `${designSystemTokens.sectionGapPx}px`);
    root.style.setProperty('--sonora-font-size', `${designSystemTokens.baseFontSizePx}px`);
    root.style.setProperty('--sonora-font-display', designSystemTokens.fontFamilyDisplay);
    root.style.setProperty('--sonora-font-body', designSystemTokens.fontFamilyBody);
    root.style.setProperty('--sonora-heading-weight', String(designSystemTokens.headingWeight));
  }, [designSystemTokens]);

  // 3. Real-time sync for user profile, playlists, messages, verifications, payments
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const userRef = doc(db, 'users', uid);
    getDoc(userRef)
      .then((snap) => {
        const isPrimary = isPrimaryAdminEmail(user.email) && user.emailVerified;
        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            uid,
            displayName: (user.displayName || user.email?.split('@')[0] || 'Utilisateur').slice(0, 100),
            email: user.email || '',
            photoURL: user.photoURL || '',
            role: isPrimary || isInvitedCoAdmin ? 'admin' : 'listener',
            artistName: (user.displayName || 'Artiste Sonora').slice(0, 100),
            artistVerified: isPrimary || isInvitedCoAdmin,
            verificationStatus: isPrimary || isInvitedCoAdmin ? 'approved' : 'none',
            activePlanId: 'plan_free',
            activePlanName: isPrimary || isInvitedCoAdmin ? 'Administrateur Illimité' : 'Découverte Libre',
            activeFeatures: DEFAULT_PLANS[0].features,
            activeLimits: DEFAULT_PLANS[0].limits,
            boostCredits: isPrimary || isInvitedCoAdmin ? 99999 : 0,
            uploadsThisMonth: 0,
            subscriptionStatus: isPrimary || isInvitedCoAdmin ? 'active' : 'free',
            likedTrackIds: [],
            followedArtistIds: [],
          };
          setDoc(userRef, {
            ...initialProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((e) => console.warn('Création profil:', e));
        } else if (isPrimary) {
          const existingData = snap.data() as UserProfile;
          if (existingData.role !== 'admin') {
            updateDoc(userRef, {
              role: 'admin',
              artistVerified: true,
              verificationStatus: 'approved',
              activePlanName: 'Administrateur Illimité',
              subscriptionStatus: 'active',
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      })
      .catch(() => {});

    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) setUserProfile(snap.data() as UserProfile);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    const userPlQuery = query(collection(db, 'playlists'), where('ownerUid', '==', uid), limit(30));
    const unsubPlaylists = onSnapshot(
      userPlQuery,
      (snap) => {
        const mine = snap.docs.map((d) => d.data() as Playlist);
        setPlaylists((prev) => {
          const others = prev.filter((p) => p.ownerUid !== uid);
          return [...mine, ...others];
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'playlists')
    );

    return () => {
      unsubProfile();
      unsubPlaylists();
    };
  }, [authReady, user, isInvitedCoAdmin]);

  // Live paymentRequests, adminMessages & artistVerifications (admin sees all; user sees theirs)
  useEffect(() => {
    if (!authReady || !user) return;
    const reqQuery = isAdmin
      ? query(collection(db, 'paymentRequests'), limit(100))
      : query(collection(db, 'paymentRequests'), where('userId', '==', user.uid), limit(50));
    const msgQuery = isAdmin
      ? query(collection(db, 'adminMessages'), limit(200))
      : query(collection(db, 'adminMessages'), where('userId', '==', user.uid), limit(100));
    const verQuery = isAdmin
      ? query(collection(db, 'artistVerifications'), limit(100))
      : query(collection(db, 'artistVerifications'), where('userId', '==', user.uid), limit(20));

    const repQuery = isAdmin
      ? query(collection(db, 'contentReports'), limit(120))
      : query(collection(db, 'contentReports'), where('reporterUid', '==', user.uid), limit(40));

    const u1 = onSnapshot(
      reqQuery,
      (s) => setPaymentRequests(s.docs.map((d) => d.data() as PaymentRequest)),
      (err) => console.warn('paymentRequests:', err)
    );
    const u2 = onSnapshot(
      msgQuery,
      (s) => setAdminMessages(s.docs.map((d) => d.data() as AdminMessage)),
      (err) => console.warn('adminMessages:', err)
    );
    const u3 = onSnapshot(
      verQuery,
      (s) => setArtistVerifications(s.docs.map((d) => d.data() as ArtistVerification)),
      (err) => console.warn('artistVerifications:', err)
    );
    const u4 = onSnapshot(
      repQuery,
      (s) => setContentReports(s.docs.map((d) => d.data() as ContentReport)),
      (err) => console.warn('contentReports:', err)
    );

    return () => {
      u1();
      u2();
      u3();
      u4();
    };
  }, [authReady, user, isAdmin]);

  // Admin: load users, co-admin invites, and AI agent logs
  useEffect(() => {
    if (!authReady || !isAdmin) return;
    getDocs(query(collection(db, 'users'), limit(150)))
      .then((snap) => setAllUsers(snap.docs.map((d) => d.data() as UserProfile)))
      .catch(() => {});
    const uInv = onSnapshot(
      query(collection(db, 'adminInvites'), limit(50)),
      (snap) => setAdminInvites(snap.docs.map((d) => d.data() as AdminInvite)),
      () => {}
    );
    const uLogs = onSnapshot(
      query(collection(db, 'aiAgentLogs'), limit(40)),
      (snap) => setAgentLogs(snap.docs.map((d) => d.data() as AiAgentLog)),
      () => {}
    );
    const uLedger = onSnapshot(
      query(collection(db, 'salesLedger'), limit(200)),
      (snap) => setSalesLedger(snap.docs.map((d) => d.data() as SaleLedgerEntry)),
      () => {}
    );
    const uPayouts = onSnapshot(
      query(collection(db, 'artistPayouts'), limit(200)),
      (snap) => setArtistPayouts(snap.docs.map((d) => d.data() as ArtistPayout)),
      () => {}
    );
    const uDisputes = onSnapshot(
      query(collection(db, 'financialDisputes'), limit(150)),
      (snap) => setFinancialDisputes(snap.docs.map((d) => d.data() as FinancialDispute)),
      () => {}
    );
    const uAudit = onSnapshot(
      query(collection(db, 'financialAuditLogs'), limit(150)),
      (snap) => setFinancialAuditLogs(snap.docs.map((d) => d.data() as FinancialAuditLog)),
      () => {}
    );
    const uAdvs = onSnapshot(
      query(collection(db, 'advertiserProfiles'), limit(100)),
      (snap) => setAdvertiserProfiles(snap.docs.map((d) => d.data() as AdvertiserProfile)),
      () => {}
    );
    const uAllAds = onSnapshot(
      query(collection(db, 'adCampaigns'), limit(150)),
      (snap) => setAdCampaigns(snap.docs.map((d) => d.data() as AdCampaign)),
      () => {}
    );
    const uVideos = onSnapshot(
      query(collection(db, 'promoVideos'), limit(60)),
      (snap) => {
        if (!snap.empty) {
          setPromoVideos(snap.docs.map((d) => d.data() as PromoVideo));
        }
      },
      () => {}
    );
    const uSponsors = onSnapshot(
      query(collection(db, 'sponsors'), limit(60)),
      (snap) => {
        if (!snap.empty) {
          setSponsors(snap.docs.map((d) => d.data() as SponsorAd));
        }
      },
      () => {}
    );
    const uTeams = onSnapshot(
      query(collection(db, 'teamGroups'), limit(80)),
      (snap) => setTeamGroups(snap.docs.map((d) => d.data() as AdminTeamGroup)),
      () => {}
    );
    const uIncidents = onSnapshot(
      query(collection(db, 'incidents'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as OperationalIncident);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setIncidents(list);
      },
      () => {}
    );
    const uAnnouncements = onSnapshot(
      query(collection(db, 'announcements'), limit(120)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as BroadcastAnnouncement);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setAnnouncements(list);
      },
      () => {}
    );
    const uModLogs = onSnapshot(
      query(collection(db, 'moderationLogs'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as UserModerationLog);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setModerationLogs(list);
      },
      () => {}
    );
    const uUiPolicy = onSnapshot(
      doc(db, 'uiSpecPolicies', 'default'),
      (snap) => {
        if (snap.exists()) {
          setUiSpecPolicy(snap.data() as UiSpecEnginePolicy);
        }
      },
      () => {}
    );
    const uInterfaceRefs = onSnapshot(
      query(collection(db, 'interfaceReferences'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as InterfaceReference);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setInterfaceReferences(list);
      },
      () => {}
    );
    const uBrandAssets = onSnapshot(
      query(collection(db, 'brandIdentityAssets'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as BrandIdentityAsset);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setBrandIdentityAssets(list);
      },
      () => {}
    );
    const uDesignLib = onSnapshot(
      query(collection(db, 'designLibraryItems'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DesignLibraryItem);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setDesignLibraryItems(list);
      },
      () => {}
    );
    const uSonoraAssets = onSnapshot(
      query(collection(db, 'sonoraAssets'), limit(200)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SonoraAsset);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setSonoraAssets(list);
      },
      () => {}
    );
    const uAiCatalog = onSnapshot(
      query(collection(db, 'aiCatalogAgents'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AiCatalogAgent);
        list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        setAiCatalogAgents(list);
      },
      () => {}
    );
    const uAiChats = onSnapshot(
      query(collection(db, 'aiChatThreads'), limit(50)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AiChatThread);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setAiChatThreads(list);
      },
      () => {}
    );
    const uAdminPubs = onSnapshot(
      query(collection(db, 'adminPublications'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AdminPublication);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setAdminPublications(list);
      },
      () => {}
    );
    const uSponsorMedia = onSnapshot(
      query(collection(db, 'sponsorMediaItems'), limit(120)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SponsorMediaItem);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setSponsorMediaItems(list);
      },
      () => {}
    );
    const uLiveModLogs = onSnapshot(
      query(collection(db, 'liveModerationLogs'), limit(150)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LiveModerationLog);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setLiveModerationLogs(list);
      },
      () => {}
    );
    return () => {
      uInv();
      uLogs();
      uLedger();
      uPayouts();
      uDisputes();
      uAudit();
      uAdvs();
      uAllAds();
      uVideos();
      uSponsors();
      uTeams();
      uIncidents();
      uAnnouncements();
      uModLogs();
      uUiPolicy();
      uInterfaceRefs();
      uBrandAssets();
      uDesignLib();
      uSonoraAssets();
      uAiCatalog();
      uAiChats();
      uAdminPubs();
      uSponsorMedia();
      uLiveModLogs();
    };
  }, [authReady, isAdmin]);

  // Public real-time listeners for Sonora Live shows & chat messages
  useEffect(() => {
    const uShows = onSnapshot(
      query(collection(db, 'liveShows'), limit(30)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LiveShow);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setLiveShows(list);
      },
      () => {}
    );
    const chatQ = isAdmin
      ? query(collection(db, 'liveChatMessages'), limit(200))
      : query(collection(db, 'liveChatMessages'), where('hidden', '==', false), limit(120));
    const uChat = onSnapshot(
      chatQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LiveChatMessage);
        list.sort((a, b) => timestampToMs(a.createdAt) - timestampToMs(b.createdAt));
        setLiveChatMessages(list);
      },
      () => {}
    );
    return () => {
      uShows();
      uChat();
    };
  }, [isAdmin]);

  // SON-MESSAGING-004: public artist messaging settings + scoped user conversations/notifications/blocks
  useEffect(() => {
    const uArtSet = onSnapshot(
      query(collection(db, 'artistMessagingSettings'), limit(200)),
      (snap) => setArtistMessagingSettings(snap.docs.map((d) => d.data() as ArtistMessagingSettings)),
      () => {}
    );
    return () => uArtSet();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setConversations([]);
      setChatMessages([]);
      setUserBlocks([]);
      setUserNotifications([]);
      setMessageReports([]);
      return;
    }
    const uConv = onSnapshot(
      query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', user.uid),
        limit(100)
      ),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ConversationRecord);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setConversations(list);
      },
      () => {}
    );
    const uMsgs = onSnapshot(
      query(
        collection(db, 'chatMessages'),
        where('participants', 'array-contains', user.uid),
        limit(300)
      ),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChatMessageRecord);
        list.sort((a, b) => timestampToMs(a.createdAt) - timestampToMs(b.createdAt));
        setChatMessages(list);
      },
      () => {}
    );
    let blocksOut: UserBlockRecord[] = [];
    let blocksIn: UserBlockRecord[] = [];
    const syncBlocks = () => {
      const merged = new Map<string, UserBlockRecord>();
      [...blocksOut, ...blocksIn].forEach((b) => merged.set(b.id, b));
      setUserBlocks(Array.from(merged.values()));
    };
    const uBlkOut = onSnapshot(
      query(collection(db, 'userBlocks'), where('blockerUid', '==', user.uid), limit(100)),
      (snap) => {
        blocksOut = snap.docs.map((d) => d.data() as UserBlockRecord);
        syncBlocks();
      },
      () => {}
    );
    const uBlkIn = onSnapshot(
      query(collection(db, 'userBlocks'), where('blockedUid', '==', user.uid), limit(100)),
      (snap) => {
        blocksIn = snap.docs.map((d) => d.data() as UserBlockRecord);
        syncBlocks();
      },
      () => {}
    );
    const uNotifs = onSnapshot(
      query(collection(db, 'userNotifications'), where('recipientUid', '==', user.uid), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as UserNotificationRecord);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setUserNotifications(list);
      },
      () => {}
    );
    const reportsQ = isAdmin
      ? query(collection(db, 'messageReports'), limit(100))
      : query(collection(db, 'messageReports'), where('reporterUid', '==', user.uid), limit(50));
    const uReports = onSnapshot(
      reportsQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as MessageReportRecord);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setMessageReports(list);
      },
      () => {}
    );
    return () => {
      uConv();
      uMsgs();
      uBlkOut();
      uBlkIn();
      uNotifs();
      uReports();
    };
  }, [authReady, user, isAdmin]);

  // Admin moderation: strictly ONLY reported conversations & reported messages
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setReportedConversations([]);
      setReportedChatMessages([]);
      return;
    }
    const uRepConv = onSnapshot(
      query(collection(db, 'conversations'), where('conversationStatus', '==', 'reported'), limit(100)),
      (snap) => setReportedConversations(snap.docs.map((d) => d.data() as ConversationRecord)),
      () => {}
    );
    const uRepMsg = onSnapshot(
      query(collection(db, 'chatMessages'), where('conversationStatus', '==', 'reported'), limit(300)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChatMessageRecord);
        list.sort((a, b) => timestampToMs(a.createdAt) - timestampToMs(b.createdAt));
        setReportedChatMessages(list);
      },
      () => {}
    );
    const uSupReqs = onSnapshot(
      query(collection(db, 'supremeFeatureRequests'), limit(120)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SupremeFeatureRequest);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setSupremeFeatureRequests(list);
      },
      () => {}
    );
    const uVoiceCfg = onSnapshot(
      doc(db, 'secretVoiceAgentConfig', 'default'),
      (snap) => {
        if (snap.exists()) setVoiceAgentConfig(snap.data() as SecretVoiceAgentConfig);
      },
      () => {}
    );
    const uOrders = onSnapshot(
      query(collection(db, 'agentOrders'), limit(120)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AgentOrderRecord);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setAgentOrders(list);
      },
      () => {}
    );
    const uCtrlVers = onSnapshot(
      query(collection(db, 'controlEngineVersions'), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ControlEngineVersionRecord);
        list.sort((a, b) => (b.versionNumber || 0) - (a.versionNumber || 0));
        setControlEngineVersions(list);
      },
      () => {}
    );
    const uDevChgs = onSnapshot(
      query(collection(db, 'developmentChanges'), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DevChangeRecord);
        list.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
        setDevChanges(list);
      },
      () => {}
    );
    const uReleases = onSnapshot(
      query(collection(db, 'sonoraReleases'), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SonoraReleaseRecord);
        list.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
        setSonoraReleases(list);
      },
      () => {}
    );
    const uDesignComps = onSnapshot(
      query(collection(db, 'designSystemComponents'), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DesignSystemComponentRecord);
        list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        setDesignSystemComponents(list);
      },
      () => {}
    );
    return () => {
      uRepConv();
      uRepMsg();
      uSupReqs();
      uVoiceCfg();
      uOrders();
      uCtrlVers();
      uDevChgs();
      uReleases();
      uDesignComps();
    };
  }, [authReady, user, isAdmin]);

  // Non-admin signed-in artists: load their own sales & payout history strictly scoped by UID
  useEffect(() => {
    if (!authReady || !user || isAdmin) return;
    const uMySales = onSnapshot(
      query(collection(db, 'salesLedger'), where('sellerUid', '==', user.uid), limit(100)),
      (snap) => setSalesLedger(snap.docs.map((d) => d.data() as SaleLedgerEntry)),
      () => {}
    );
    const uMyPayouts = onSnapshot(
      query(collection(db, 'artistPayouts'), where('artistUid', '==', user.uid), limit(50)),
      (snap) => setArtistPayouts(snap.docs.map((d) => d.data() as ArtistPayout)),
      () => {}
    );
    return () => {
      uMySales();
      uMyPayouts();
    };
  }, [authReady, user, isAdmin]);

  // Creator Ecosystem public collections (real-time listeners)
  useEffect(() => {
    if (!authReady) return;
    const uEd = onSnapshot(
      query(collection(db, 'editorialFeatures'), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as EditorialFeature);
        list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setEditorialFeatures(list);
      },
      () => {}
    );
    const uCertTypes = onSnapshot(
      query(collection(db, 'certificationTypes'), limit(40)),
      (snap) => setCertificationTypes(snap.docs.map((d) => d.data() as CertificationType)),
      () => {}
    );
    const uCerts = onSnapshot(
      query(collection(db, 'creatorCertifications'), limit(150)),
      (snap) => setCreatorCertifications(snap.docs.map((d) => d.data() as CreatorCertification)),
      () => {}
    );
    const uTrophies = onSnapshot(
      query(collection(db, 'trophies'), limit(60)),
      (snap) => setTrophyTemplates(snap.docs.map((d) => d.data() as TrophyTemplate)),
      () => {}
    );
    const uAwards = onSnapshot(
      query(collection(db, 'creatorTrophies'), limit(150)),
      (snap) => setCreatorTrophies(snap.docs.map((d) => d.data() as CreatorTrophyAward)),
      () => {}
    );
    const uCeremonies = onSnapshot(
      query(collection(db, 'awardCeremonies'), limit(50)),
      (snap) => setAwardCeremonies(snap.docs.map((d) => d.data() as AwardCeremony)),
      () => {}
    );
    const uNominees = onSnapshot(
      query(collection(db, 'awardNominees'), limit(250)),
      (snap) => setAwardNominees(snap.docs.map((d) => d.data() as AwardNominee)),
      () => {}
    );
    const uTalents = onSnapshot(
      query(collection(db, 'newTalentPicks'), limit(100)),
      (snap) => setNewTalentPicks(snap.docs.map((d) => d.data() as NewTalentPick)),
      () => {}
    );
    return () => {
      uEd();
      uCertTypes();
      uCerts();
      uTrophies();
      uAwards();
      uCeremonies();
      uNominees();
      uTalents();
    };
  }, [authReady]);

  // Social Charts (non-admins strictly query published charts to satisfy security rules)
  useEffect(() => {
    if (!authReady) return;
    const chartsQuery = isAdmin
      ? query(collection(db, 'socialCharts'), limit(100))
      : query(collection(db, 'socialCharts'), where('status', '==', 'published'), limit(100));
    const unsub = onSnapshot(
      chartsQuery,
      (snap) => setSocialCharts(snap.docs.map((d) => d.data() as SocialChart)),
      () => {}
    );
    return () => unsub();
  }, [authReady, isAdmin]);

  // Creator Groups (admin-only)
  useEffect(() => {
    if (!authReady || !isAdmin) {
      setCreatorGroups([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'creatorGroups'), limit(80)),
      (snap) => setCreatorGroups(snap.docs.map((d) => d.data() as CreatorGroup)),
      () => {}
    );
    return () => unsub();
  }, [authReady, isAdmin]);

  // Authenticated user's Award Votes (strictly scoped by voterUid)
  useEffect(() => {
    if (!authReady || !user) {
      setMyAwardVotes([]);
      return;
    }
    const unsub = onSnapshot(
      query(collection(db, 'awardVotes'), where('voterUid', '==', user.uid), limit(200)),
      (snap) => setMyAwardVotes(snap.docs.map((d) => d.data() as AwardVote)),
      () => {}
    );
    return () => unsub();
  }, [authReady, user]);

  // Paid Electoral Vote Deposits (admin reads all, user reads own)
  useEffect(() => {
    if (!authReady || !user) {
      setAwardVotePayments([]);
      return;
    }
    const q = isAdmin
      ? query(collection(db, 'awardVotePayments'), limit(300))
      : query(collection(db, 'awardVotePayments'), where('voterUid', '==', user.uid), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => setAwardVotePayments(snap.docs.map((d) => d.data() as AwardVotePayment)),
      () => {}
    );
    return () => unsub();
  }, [authReady, user, isAdmin]);

  // 12 Additional Organizations (13-24) live Firestore listeners
  useEffect(() => {
    if (!authReady) return;
    const uCfg = onSnapshot(
      doc(db, 'appConfig', 'orgSettings'),
      (snap) => {
        if (snap.exists()) {
          setOrgSettings({ ...DEFAULT_ORG_SETTINGS, ...(snap.data() as OrgSettings) });
        }
      },
      () => {}
    );
    const uFest = onSnapshot(
      query(collection(db, 'festivals'), limit(60)),
      (snap) => setFestivals(snap.docs.map((d) => d.data() as CreatorFestival)),
      () => {}
    );
    const uCollabs = onSnapshot(
      query(collection(db, 'collaborations'), limit(100)),
      (snap) => setCollaborations(snap.docs.map((d) => d.data() as CreatorCollaboration)),
      () => {}
    );
    const uCerts = onSnapshot(
      query(collection(db, 'academyCertificates'), limit(200)),
      (snap) => setAcademyCertificates(snap.docs.map((d) => d.data() as AcademyCertificate)),
      () => {}
    );
    const uCh = onSnapshot(
      query(collection(db, 'challenges'), limit(80)),
      (snap) => setChallenges(snap.docs.map((d) => d.data() as CreatorChallenge)),
      () => {}
    );
    const uChEntries = onSnapshot(
      query(collection(db, 'challengeEntries'), limit(200)),
      (snap) => setChallengeEntries(snap.docs.map((d) => d.data() as ChallengeEntry)),
      () => {}
    );
    const uComm = onSnapshot(
      isAdmin
        ? query(collection(db, 'communities'), limit(80))
        : query(collection(db, 'communities'), where('visibility', '==', 'public'), limit(80)),
      (snap) => setCommunities(snap.docs.map((d) => d.data() as Community)),
      () => {}
    );
    const uPosts = onSnapshot(
      user || isAdmin
        ? query(collection(db, 'communityPosts'), limit(150))
        : query(collection(db, 'communityPosts'), where('membersOnly', '==', false), limit(150)),
      (snap) => setCommunityPosts(snap.docs.map((d) => d.data() as CommunityPost)),
      () => {}
    );
    const uCourses = onSnapshot(
      isAdmin
        ? query(collection(db, 'academyCourses'), limit(80))
        : query(collection(db, 'academyCourses'), where('isPublished', '==', true), limit(80)),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AcademyCourse);
        list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        setAcademyCourses(list);
      },
      () => {}
    );
    const uRecords = onSnapshot(
      isAdmin
        ? query(collection(db, 'creatorRecords'), limit(100))
        : query(collection(db, 'creatorRecords'), where('status', '==', 'verified'), limit(100)),
      (snap) => setCreatorRecords(snap.docs.map((d) => d.data() as CreatorRecord)),
      () => {}
    );
    return () => {
      uCfg();
      uFest();
      uCollabs();
      uCerts();
      uCh();
      uChEntries();
      uComm();
      uPosts();
      uCourses();
      uRecords();
    };
  }, [authReady, isAdmin, user]);

  // Scoped private listeners for the 12 Organizations
  useEffect(() => {
    if (!authReady || !user) {
      setAmbassadors([]);
      setBrandPartnerships([]);
      setMyChallengeVotes([]);
      setSupportTickets([]);
      setOrgNotifications([]);
      return;
    }
    const uAmb = onSnapshot(
      isAdmin
        ? query(collection(db, 'ambassadors'), limit(100))
        : query(collection(db, 'ambassadors'), where('userUid', '==', user.uid), limit(10)),
      (snap) => setAmbassadors(snap.docs.map((d) => d.data() as AmbassadorProfile)),
      () => {}
    );
    const uChVotes = onSnapshot(
      query(collection(db, 'challengeVotes'), where('voterUid', '==', user.uid), limit(200)),
      (snap) => setMyChallengeVotes(snap.docs.map((d) => d.data() as ChallengeVote)),
      () => {}
    );
    const uTickets = onSnapshot(
      isAdmin
        ? query(collection(db, 'supportTickets'), limit(150))
        : query(collection(db, 'supportTickets'), where('userUid', '==', user.uid), limit(50)),
      (snap) => setSupportTickets(snap.docs.map((d) => d.data() as SupportTicket)),
      () => {}
    );
    const uNotifs = onSnapshot(
      query(collection(db, 'orgNotifications'), where('userUid', '==', user.uid), limit(60)),
      (snap) => setOrgNotifications(snap.docs.map((d) => d.data() as OrgNotification)),
      () => {}
    );
    let uBrandMine = () => {};
    let uBrandCreator = () => {};
    if (isAdmin) {
      uBrandMine = onSnapshot(
        query(collection(db, 'brandPartnerships'), limit(120)),
        (snap) => setBrandPartnerships(snap.docs.map((d) => d.data() as BrandPartnershipProposal)),
        () => {}
      );
    } else {
      const mergeBp = (incoming: BrandPartnershipProposal[], key: 'brandUid' | 'creatorUid') => {
        setBrandPartnerships((prev) => {
          const others = prev.filter((x) => x[key] !== user.uid);
          const map = new Map<string, BrandPartnershipProposal>();
          [...others, ...incoming].forEach((x) => map.set(x.id, x));
          return Array.from(map.values());
        });
      };
      uBrandMine = onSnapshot(
        query(collection(db, 'brandPartnerships'), where('brandUid', '==', user.uid), limit(50)),
        (snap) => mergeBp(snap.docs.map((d) => d.data() as BrandPartnershipProposal), 'brandUid'),
        () => {}
      );
      uBrandCreator = onSnapshot(
        query(collection(db, 'brandPartnerships'), where('creatorUid', '==', user.uid), limit(50)),
        (snap) => mergeBp(snap.docs.map((d) => d.data() as BrandPartnershipProposal), 'creatorUid'),
        () => {}
      );
    }
    return () => {
      uAmb();
      uChVotes();
      uTickets();
      uNotifs();
      uBrandMine();
      uBrandCreator();
    };
  }, [authReady, user, isAdmin]);

  // Signed-in advertiser profile & own campaigns
  useEffect(() => {
    if (!authReady || !user) {
      setMyAdvertiserProfile(null);
      return;
    }
    const uAdv = onSnapshot(
      doc(db, 'advertiserProfiles', user.uid),
      (snap) => setMyAdvertiserProfile(snap.exists() ? (snap.data() as AdvertiserProfile) : null),
      () => {}
    );
    const uMyAds = !isAdmin
      ? onSnapshot(
          query(collection(db, 'adCampaigns'), where('advertiserUid', '==', user.uid), limit(50)),
          (snap) => {
            const mine = snap.docs.map((d) => d.data() as AdCampaign);
            setAdCampaigns((prev) => {
              const mineIds = new Set(mine.map((a) => a.id));
              return [...mine, ...prev.filter((a) => !mineIds.has(a.id))];
            });
          },
          () => {}
        )
      : () => {};
    return () => {
      uAdv();
      uMyAds();
    };
  }, [authReady, user, isAdmin]);

  // Auto-complete expired or budget-exhausted paid campaigns (admin runs silently)
  useEffect(() => {
    if (!isAdmin || adCampaigns.length === 0) return;
    const toComplete = adCampaigns.filter(
      (c) =>
        c.paymentStatus === 'paid' &&
        (c.status === 'active' || c.status === 'scheduled' || c.status === 'approved') &&
        isCampaignAutoCompleted(c)
    );
    toComplete.forEach((c) => {
      updateDoc(doc(db, 'adCampaigns', c.id), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    });
  }, [isAdmin, adCampaigns]);

  // Admin helper: seed all defaults (15 plans, catalogs, charts, sponsors, 32 styles, videos, tracks)
  const seedDefaultsToFirestore = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'appConfig', 'payments'), {
        ...DEFAULT_PAYMENT_CONFIG,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'appConfig', 'branding'), {
        ...DEFAULT_BRAND_CONFIG,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'appConfig', 'aiAutopilot'), {
        ...DEFAULT_AUTOPILOT_CONFIG,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'appConfig', 'commerce'), {
        ...DEFAULT_COMMERCE_CONFIG,
        updatedAt: serverTimestamp(),
      });
      DEFAULT_AD_CATALOG_OFFERS.forEach((o) => {
        batch.set(doc(db, 'adCatalogOffers', o.id), {
          ...stripUndefined(o as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_PLANS.forEach((p) => {
        batch.set(doc(db, 'subscriptionPlans', p.id), {
          ...stripUndefined(p as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_NETWORKS.forEach((n) => {
        batch.set(doc(db, 'paymentNetworks', n.id), { ...n, updatedAt: serverTimestamp() });
      });
      DEFAULT_CATALOGS.forEach((c) => {
        batch.set(doc(db, 'catalogs', c.id), { ...c, updatedAt: serverTimestamp() });
      });
      DEFAULT_CHARTS.forEach((ch) => {
        batch.set(doc(db, 'charts', ch.id), { ...ch, updatedAt: serverTimestamp() });
      });
      DEFAULT_SPONSORS.forEach((sp) => {
        batch.set(doc(db, 'sponsors', sp.id), {
          ...stripUndefined(sp as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      });
      DEFAULT_MUSIC_STYLES.forEach((st) => {
        batch.set(doc(db, 'musicStyles', st.id), { ...st, updatedAt: serverTimestamp() });
      });
      DEFAULT_PROMO_VIDEOS.forEach((vid) => {
        batch.set(doc(db, 'promoVideos', vid.id), {
          ...stripUndefined(vid as unknown as Record<string, unknown>),
          createdAt: serverTimestamp(),
        });
      });
      DEFAULT_TRACKS.forEach((t) => {
        batch.set(doc(db, 'tracks', t.id), {
          ...stripUndefined(t as unknown as Record<string, unknown>),
          ownerUid: user?.uid || 'seed_sonora',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      setPaymentConfig(DEFAULT_PAYMENT_CONFIG);
      setPlans(DEFAULT_PLANS);
      setNetworks(DEFAULT_NETWORKS);
      setCatalogs(DEFAULT_CATALOGS);
      setCharts(DEFAULT_CHARTS);
      setSponsors(DEFAULT_SPONSORS);
      setMusicStyles(DEFAULT_MUSIC_STYLES);
      setPromoVideos(DEFAULT_PROMO_VIDEOS);
      showToast('15 offres, 32 styles, sponsors, vidéos et catalogues synchronisés !');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed_defaults');
    }
  }, [isAdmin, user?.uid, showToast]);

  // Auto-seed once for admin if Firestore plans are empty
  useEffect(() => {
    if (!isAdmin || seededOnceRef.current) return;
    getDocs(query(collection(db, 'subscriptionPlans'), limit(1)))
      .then((snap) => {
        if (snap.empty && !seededOnceRef.current) {
          seededOnceRef.current = true;
          seedDefaultsToFirestore();
        } else {
          seededOnceRef.current = true;
        }
      })
      .catch(() => {});
  }, [isAdmin, seedDefaultsToFirestore]);

  // Volume & mute sync
  useEffect(() => {
    audioEngine.setVolume(volume);
    if (htmlAudioRef.current) htmlAudioRef.current.volume = muted ? 0 : volume;
  }, [volume, muted]);

  useEffect(() => {
    audioEngine.setMuted(muted);
  }, [muted]);

  const handleNext = useCallback(() => {
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack?.id);
    const nextIdx = shuffle ? Math.floor(Math.random() * queue.length) : (idx + 1) % queue.length;
    const nextTrack = queue[nextIdx];
    setCurrentTrack(nextTrack);
    setProgressSec(0);
    setIsPlaying(true);
    void startTrackAudio(nextTrack, 0);
  }, [queue, currentTrack?.id, shuffle, startTrackAudio]);

  useEffect(() => {
    if (!isPlaying || !currentTrack) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      if (usingHtmlAudioRef.current && htmlAudioRef.current) {
        const el = htmlAudioRef.current;
        if (el.ended) {
          if (repeatMode === 'one') {
            el.currentTime = 0;
            void el.play().catch(() => {});
            setProgressSec(0);
          } else if (repeatMode === 'all' || queue.length > 1) {
            handleNext();
          } else {
            setIsPlaying(false);
            stopAllAudio();
          }
          return;
        }
        setProgressSec(Math.floor(el.currentTime));
        return;
      }

      setProgressSec((prev) => {
        const limitSec = currentTrack.durationSec || 210;
        if (prev + 1 >= limitSec) {
          if (repeatMode === 'one') return 0;
          if (repeatMode === 'all' || queue.length > 1) {
            window.setTimeout(handleNext, 0);
          } else {
            setIsPlaying(false);
            stopAllAudio();
          }
          return 0;
        }
        return prev + 1;
      });
    }, 500);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isPlaying, currentTrack, repeatMode, queue.length, handleNext, stopAllAudio]);

  useEffect(() => {
    return () => {
      stopAllAudio();
      if (activeObjectUrlRef.current) URL.revokeObjectURL(activeObjectUrlRef.current);
    };
  }, [stopAllAudio]);

  const recordRecentPlay = useCallback(
    (trackId: string) => {
      setGuestRecent((prev) => {
        const next = [trackId, ...prev.filter((id) => id !== trackId)].slice(0, 40);
        try {
          localStorage.setItem('sonora_recent_ids', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      if (user) {
        const prevRemote = userProfile?.recentlyPlayedIds || [];
        const nextRemote = [trackId, ...prevRemote.filter((id) => id !== trackId)].slice(0, 40);
        updateDoc(doc(db, 'users', user.uid), {
          recentlyPlayedIds: nextRemote,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [user, userProfile?.recentlyPlayedIds]
  );

  const handlePlayTrack = useCallback(
    (track: Track, list?: Track[]) => {
      if (list && list.length > 0) setQueue(list);
      if (currentTrack?.id === track.id) {
        if (isPlaying) {
          setIsPlaying(false);
          stopAllAudio();
        } else {
          setIsPlaying(true);
          void startTrackAudio(track, progressSec);
        }
        return;
      }
      setCurrentTrack(track);
      setProgressSec(0);
      setIsPlaying(true);
      recordRecentPlay(track.id);
      // Increment real playsCount (+1) respecting Firestore rules
      const nextPlays = (track.playsCount || 0) + 1;
      setTracks((prev) =>
        prev.map((t) => (t.id === track.id ? { ...t, playsCount: nextPlays } : t))
      );
      if (user) {
        updateDoc(doc(db, 'tracks', track.id), {
          playsCount: nextPlays,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      void startTrackAudio(track, 0);
    },
    [currentTrack?.id, isPlaying, progressSec, recordRecentPlay, startTrackAudio, stopAllAudio, user]
  );

  const handleTogglePlay = () => {
    if (!currentTrack) return;
    if (isPlaying) {
      setIsPlaying(false);
      stopAllAudio();
    } else {
      setIsPlaying(true);
      void startTrackAudio(currentTrack, progressSec);
    }
  };

  const handlePrev = () => {
    if (queue.length === 0) return;
    if (progressSec > 5) {
      setProgressSec(0);
      if (usingHtmlAudioRef.current && htmlAudioRef.current) htmlAudioRef.current.currentTime = 0;
      return;
    }
    const idx = queue.findIndex((t) => t.id === currentTrack?.id);
    const prevIdx = (idx - 1 + queue.length) % queue.length;
    const prevTrack = queue[prevIdx];
    setCurrentTrack(prevTrack);
    setProgressSec(0);
    setIsPlaying(true);
    void startTrackAudio(prevTrack, 0);
  };

  const handleSeek = (sec: number) => {
    setProgressSec(sec);
    if (usingHtmlAudioRef.current && htmlAudioRef.current) htmlAudioRef.current.currentTime = sec;
  };

  const requireAuth = (reason?: string) => {
    setAuthReason(reason);
    setAuthModalOpen(true);
  };

  // Likes & Artist Follows
  const handleToggleLike = async (trackId: string) => {
    if (!user) {
      setGuestLikes((prev) =>
        prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId]
      );
      showToast('Favoris mis à jour (local). Connectez-vous pour synchroniser.');
      return;
    }
    const current = userProfile?.likedTrackIds || [];
    const next = current.includes(trackId)
      ? current.filter((id) => id !== trackId)
      : [...current, trackId];
    await updateDoc(doc(db, 'users', user.uid), {
      likedTrackIds: next,
      updatedAt: serverTimestamp(),
    });
  };

  const handleToggleFollow = async (artistId: string) => {
    const currentlyFollowed = followedArtistIds.includes(artistId);
    if (!user) {
      setGuestFollows((prev) =>
        currentlyFollowed ? prev.filter((id) => id !== artistId) : [...prev, artistId]
      );
      showToast(currentlyFollowed ? 'Désabonné (local).' : 'Abonné à l’artiste (local).');
      return;
    }
    const next = currentlyFollowed
      ? followedArtistIds.filter((id) => id !== artistId)
      : [...followedArtistIds, artistId];
    await updateDoc(doc(db, 'users', user.uid), {
      followedArtistIds: next,
      updatedAt: serverTimestamp(),
    });
    showToast(currentlyFollowed ? 'Abonnement retiré.' : 'Abonné à l’artiste !');
  };

  // Strictly in-app offline downloads with rights check, pause/resume, error handling & storage tracking
  const handleToggleDownload = async (track: Track) => {
    const exists = downloadedTrackIds.includes(track.id);
    if (exists) {
      await removeOfflineTrack(track.id);
      const next = guestDownloads.filter((id) => id !== track.id);
      setGuestDownloads(next);
      setDownloadErrors((prev) => {
        const copy = { ...prev };
        delete copy[track.id];
        return copy;
      });
      if (user) {
        const nextRemote = (userProfile?.downloadedTrackIds || []).filter((id) => id !== track.id);
        await updateDoc(doc(db, 'users', user.uid), {
          downloadedTrackIds: nextRemote,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      refreshStorageStats();
      showToast(`« ${track.title} » retiré des téléchargements Sonora.`);
      return;
    }

    if (downloadQueuePaused) {
      showToast('File de téléchargement en pause. Reprenez la file pour télécharger.');
      return;
    }

    const isPurchased = purchasedTrackIds.includes(track.id);
    const source: 'purchase' | 'subscription' | 'free' = isPurchased
      ? 'purchase'
      : hasOfflineSubRight
        ? 'subscription'
        : 'free';

    setActiveDownloadCount((c) => c + 1);
    try {
      await saveOfflineTrack(
        {
          trackId: track.id,
          title: track.title,
          artistName: track.artistName,
          savedAt: new Date().toISOString(),
          source,
          synthPreset: track.synthPreset,
        },
        track.localAudioKey
      );
      const next = Array.from(new Set([track.id, ...guestDownloads]));
      setGuestDownloads(next);
      setDownloadErrors((prev) => {
        const copy = { ...prev };
        delete copy[track.id];
        return copy;
      });
      if (user) {
        const nextRemote = Array.from(
          new Set([track.id, ...(userProfile?.downloadedTrackIds || [])])
        ).slice(0, 200);
        await updateDoc(doc(db, 'users', user.uid), {
          downloadedTrackIds: nextRemote,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      refreshStorageStats();
      showToast(
        isPurchased
          ? `« ${track.title} » re-téléchargé (achat définitif).`
          : hasOfflineSubRight
            ? `« ${track.title} » sauvegardé hors-ligne (abonnement actif).`
            : `« ${track.title} » sauvegardé localement dans Sonora.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur de téléchargement';
      setDownloadErrors((prev) => ({ ...prev, [track.id]: msg }));
      showToast(`Erreur hors-ligne : ${msg}`);
    } finally {
      setActiveDownloadCount((c) => Math.max(0, c - 1));
    }
  };

  const handleDownloadAll = async (list: Track[]) => {
    if (list.length === 0) return;
    if (downloadQueuePaused) {
      showToast('File de téléchargement en pause. Reprenez la file d’abord.');
      return;
    }
    setActiveDownloadCount((c) => c + list.length);
    let added = 0;
    const merged = new Set(guestDownloads);
    try {
      for (const tr of list) {
        if (downloadQueuePaused) break;
        if (!merged.has(tr.id)) {
          const isPurchased = purchasedTrackIds.includes(tr.id);
          try {
            await saveOfflineTrack(
              {
                trackId: tr.id,
                title: tr.title,
                artistName: tr.artistName,
                savedAt: new Date().toISOString(),
                source: isPurchased ? 'purchase' : hasOfflineSubRight ? 'subscription' : 'free',
                synthPreset: tr.synthPreset,
              },
              tr.localAudioKey
            );
            merged.add(tr.id);
            added++;
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Erreur de sauvegarde';
            setDownloadErrors((prev) => ({ ...prev, [tr.id]: msg }));
          }
        }
      }
      const next = Array.from(merged);
      setGuestDownloads(next);
      if (user) {
        const nextRemote = Array.from(
          new Set([...(userProfile?.downloadedTrackIds || []), ...next])
        ).slice(0, 200);
        await updateDoc(doc(db, 'users', user.uid), {
          downloadedTrackIds: nextRemote,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
      refreshStorageStats();
      showToast(
        added > 0
          ? `${added} titre(s) sauvegardé(s) hors-ligne dans l’application.`
          : 'Tous ces titres sont déjà disponibles hors-ligne dans Sonora.'
      );
    } finally {
      setActiveDownloadCount((c) => Math.max(0, c - list.length));
    }
  };

  const handleSyncOfflineLibrary = async () => {
    const ids = await getAllOfflineTrackIds();
    setGuestDownloads(ids);
    refreshStorageStats();
    showToast('Bibliothèque hors-ligne et droits synchronisés.');
  };

  const handleClearAllDownloads = async () => {
    await clearAllOfflineTracks();
    setGuestDownloads([]);
    setDownloadErrors({});
    if (user) {
      await updateDoc(doc(db, 'users', user.uid), {
        downloadedTrackIds: [],
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    refreshStorageStats();
    showToast('Tous les fichiers hors-ligne locaux ont été supprimés.');
  };

  const handleBuyTrack = (track: Track) => {
    if (!user) {
      requireAuth('Connectez-vous pour acheter une chanson individuellement.');
      return;
    }
    if (purchasedTrackIds.includes(track.id)) {
      showToast('Vous possédez déjà ce titre — re-téléchargeable sans repayer !');
      return;
    }
    const price = track.forSale && track.price && track.price > 0 ? track.price : 0;
    if (price <= 0) {
      showToast('Ce titre est entièrement gratuit en ligne.');
      return;
    }
    setCheckoutTrackPurchase(track);
    setCheckoutPlan({
      id: `trk_${track.id}`,
      name: track.title,
      category: 'auditeur',
      tagline: `Achat individuel permanent · ${track.artistName}`,
      price,
      billingCycle: 'once',
      features: [
        'Achat définitif dans « Mes achats »',
        'Re-téléchargement hors-ligne illimité sans repayer',
        'Écoute haute qualité',
      ],
      isActive: true,
    });
    setView('checkout');
  };

  const handleUpdateProfilePrefs = async (patch: Partial<UserProfile>) => {
    if (!user) {
      requireAuth('Connectez-vous pour sauvegarder vos préférences et votre profil.');
      return;
    }
    const safePatch = stripUndefined({
      displayName: patch.displayName,
      accountType: patch.accountType,
      artistBio: patch.artistBio,
      publicInfo: patch.publicInfo,
      country: patch.country,
      city: patch.city,
      ageGroup: patch.ageGroup,
      notificationsEnabled: patch.notificationsEnabled,
      dataSaver: patch.dataSaver,
      audioQualityPref: patch.audioQualityPref,
      language: patch.language,
    });
    await updateDoc(doc(db, 'users', user.uid), {
      ...safePatch,
      updatedAt: serverTimestamp(),
    });
    showToast('Paramètres et profil enregistrés.');
  };

  // Real user/track reporting
  const handleSubmitReport = async (payload: {
    targetType: 'track' | 'account';
    targetId: string;
    targetTitle: string;
    targetOwnerUid?: string;
    reason: string;
    details: string;
  }) => {
    if (!user) {
      requireAuth('Connectez-vous pour envoyer un signalement vérifié.');
      return;
    }
    const id = makeSafeId('rep');
    const docData: ContentReport = {
      id,
      targetType: payload.targetType,
      targetId: payload.targetId,
      targetTitle: payload.targetTitle.slice(0, 140),
      ...(payload.targetOwnerUid ? { targetOwnerUid: payload.targetOwnerUid } : {}),
      reason: payload.reason.slice(0, 120),
      details: payload.details.slice(0, 800),
      reporterUid: user.uid,
      reporterEmail: user.email || '',
      status: 'pending',
    };
    await setDoc(doc(db, 'contentReports', id), {
      ...stripUndefined(docData as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (payload.targetType === 'track') {
      const targetTr = tracks.find((t) => t.id === payload.targetId);
      if (targetTr) {
        updateDoc(doc(db, 'tracks', targetTr.id), {
          reportsCount: (targetTr.reportsCount || 0) + 1,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
    showToast('Signalement envoyé à l’équipe de modération.');
  };

  const handleOpenArtistByName = (name: string) => {
    const found = DEFAULT_ARTISTS.find((a) => a.name.toLowerCase() === name.toLowerCase());
    if (found) {
      setSelectedArtistProfile(found);
      return;
    }
    setSelectedArtistProfile({
      id: `art_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      name,
      genre: currentTrack?.genre || 'Afrobeats',
      followers: 12000,
      monthlyListeners: 48000,
      verified: true,
      coverTheme: currentTrack?.coverTheme || 'violet',
    });
  };

  // Playlists CRUD
  const handleCreatePlaylistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      requireAuth('Connectez-vous pour créer et sauvegarder vos playlists.');
      return;
    }
    if (!newPlaylistTitle.trim()) return;
    const id = makeSafeId('pl');
    const newPl: Playlist = {
      id,
      title: newPlaylistTitle.trim().slice(0, 100),
      description: newPlaylistDesc.trim().slice(0, 300),
      ownerUid: user.uid,
      ownerName: (userProfile?.displayName || user.displayName || 'Moi').slice(0, 100),
      isPublic: false,
      trackIds: [],
      coverTheme: 'emerald',
    };
    await setDoc(doc(db, 'playlists', id), {
      ...newPl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setNewPlaylistTitle('');
    setNewPlaylistDesc('');
    setCreatePlaylistOpen(false);
    setSelectedPlaylistId(id);
    setView('playlist');
    showToast(`Playlist « ${newPl.title} » créée.`);
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'playlists', playlistId));
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    if (selectedPlaylistId === playlistId) {
      setView('library');
      setSelectedPlaylistId(null);
    }
    showToast('Playlist supprimée.');
  };

  const handleAddTrackToPlaylist = async (playlistId: string, trackId: string) => {
    if (!user) {
      requireAuth('Connectez-vous pour modifier vos playlists.');
      return;
    }
    const target = playlists.find((p) => p.id === playlistId);
    if (!target || target.ownerUid !== user.uid) return;
    const nextTracks = target.trackIds.includes(trackId)
      ? target.trackIds
      : [...target.trackIds, trackId].slice(0, 100);
    await updateDoc(doc(db, 'playlists', playlistId), {
      trackIds: nextTracks,
      updatedAt: serverTimestamp(),
    });
    setAddToPlaylistTrackId(null);
    showToast(`Titre ajouté à « ${target.title} ».`);
  };

  const handleRemoveTrackFromPlaylist = async (playlistId: string, trackId: string) => {
    if (!user) return;
    const target = playlists.find((p) => p.id === playlistId);
    if (!target || target.ownerUid !== user.uid) return;
    await updateDoc(doc(db, 'playlists', playlistId), {
      trackIds: target.trackIds.filter((id) => id !== trackId),
      updatedAt: serverTimestamp(),
    });
  };

  // Plans / Checkout (Admin has unlimited privileges without paying)
  const handleBuyPlan = (plan: SubscriptionPlan) => {
    if (isAdmin) {
      showToast('En tant qu’administrateur, vous bénéficiez déjà de tout en illimité gratuitement.');
      return;
    }
    if (plan.price === 0) {
      showToast('Vous profitez déjà gratuitement de Sonora.');
      return;
    }
    setCheckoutPlan(plan);
    setView('checkout');
  };

  const appendAuditLog = async (entry: {
    action: string;
    targetType: FinancialAuditLog['targetType'];
    targetId: string;
    summary: string;
    metadata?: Record<string, string | number | boolean>;
  }) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('aud');
    await setDoc(
      doc(db, 'financialAuditLogs', id),
      stripUndefined({
        id,
        actorUid: user.uid,
        actorEmail: user.email || ADMIN_EMAIL,
        action: entry.action.slice(0, 80),
        targetType: entry.targetType,
        targetId: entry.targetId.slice(0, 128),
        summary: entry.summary.slice(0, 500),
        ...(entry.metadata ? { metadata: entry.metadata } : {}),
        createdAt: serverTimestamp(),
      })
    ).catch(() => {});
  };

  const handleSubmitProof = async (
    payload: Omit<PaymentRequest, 'id' | 'userId' | 'status' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) throw new Error('Connexion requise');
    const normalizedRef = normalizePaymentRef(payload.normalizedRef || payload.referenceCode);
    const id = makeSafeId('req');
    await setDoc(doc(db, 'paymentRequests', id), {
      ...stripUndefined(payload as unknown as Record<string, unknown>),
      ...(normalizedRef ? { normalizedRef } : {}),
      id,
      userId: user.uid,
      status: 'submitted',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const notifId = makeSafeId('ntf');
    await setDoc(doc(db, 'userNotifications', notifId), {
      id: notifId,
      recipientUid: user.uid,
      kind: 'system',
      title: 'Preuve de dépôt reçue',
      body: `Votre soumission pour « ${payload.trackTitle || payload.planName} » (${payload.declaredAmount ?? payload.amount} ${payload.currencySymbol}) est en cours de vérification.`,
      isRead: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});
    showToast('Preuve de dépôt soumise pour vérification.');
  };

  const openPublishModal = () => {
    navigate('publish');
  };

  const handlePublishTrack = async (payload: {
    title: string;
    artistName: string;
    album: string;
    releaseType: ReleaseType;
    price?: number;
    forSale?: boolean;
    credits?: TrackCredits;
    galleryImages?: string[];
    shortVideos?: TrackShortVideo[];
    rightsDeclared: boolean;
    genre: string;
    durationSec: number;
    synthPreset: SynthPreset;
    coverTheme: string;
    coverPreview?: string;
    localAudioKey?: string;
    audioFileName?: string;
    lyrics?: string;
    status: 'published' | 'draft';
  }) => {
    if (!user) return;
    const id = makeSafeId('trk');
    const rawArtistName = payload.artistName.trim().slice(0, 100);
    const lowerArtist = rawArtistName.toLowerCase();
    const userEmailLower = (user.email || '').toLowerCase();
    const safeArtistName =
      isAdmin &&
      (!rawArtistName ||
        lowerArtist.includes('admin') ||
        (userEmailLower && lowerArtist.includes(userEmailLower)))
        ? 'Sonora Studio'
        : rawArtistName || 'Artiste Sonora';
    const newTrack: Track = {
      id,
      title: payload.title.slice(0, 120),
      artistId: user.uid,
      artistName: safeArtistName,
      album: payload.album.slice(0, 120),
      releaseType: payload.releaseType,
      ...(payload.forSale ? { forSale: true } : {}),
      ...(payload.price && payload.price > 0 ? { price: payload.price } : {}),
      ...(payload.credits ? { credits: payload.credits } : {}),
      ...(payload.galleryImages ? { galleryImages: payload.galleryImages } : {}),
      ...(payload.shortVideos ? { shortVideos: payload.shortVideos } : {}),
      rightsDeclared: payload.rightsDeclared,
      genre: payload.genre.slice(0, 60),
      durationSec: payload.durationSec,
      coverTheme: payload.coverTheme,
      ...(payload.coverPreview ? { coverPreview: payload.coverPreview } : {}),
      ...(payload.localAudioKey ? { localAudioKey: payload.localAudioKey } : {}),
      ...(payload.audioFileName ? { audioFileName: payload.audioFileName } : {}),
      ...(payload.lyrics ? { lyrics: payload.lyrics } : {}),
      bpm: 104,
      synthPreset: payload.synthPreset,
      playsCount: 1,
      likesCount: 0,
      retentionPct: 85,
      status: payload.status,
      ownerUid: user.uid,
    };
    await setDoc(doc(db, 'tracks', id), {
      ...stripUndefined(newTrack as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', user.uid), {
      uploadsThisMonth: (userProfile?.uploadsThisMonth || 0) + 1,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    setTracks((prev) => [newTrack, ...prev]);
    if (newTrack.status === 'published') {
      setQueue((prev) => [newTrack, ...prev]);
    }
    showToast(
      newTrack.status === 'draft'
        ? `Brouillon « ${newTrack.title} » enregistré.`
        : `« ${newTrack.title} » publié dans le catalogue !`
    );
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (!user) return;
    await deleteDoc(doc(db, 'tracks', trackId));
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    showToast('Titre supprimé.');
  };

  const handleAddComment = async (track: Track, content: string) => {
    if (!user) return;
    const id = makeSafeId('cmt');
    const newComment: ArtistComment = {
      id,
      trackId: track.id,
      trackTitle: track.title.slice(0, 120),
      authorUid: user.uid,
      authorName: (userProfile?.displayName || user.displayName || 'Auditeur').slice(0, 100),
      content: content.slice(0, 500),
    };
    await setDoc(doc(db, 'artistComments', id), {
      ...newComment,
      createdAt: serverTimestamp(),
    });
    setComments((prev) => [newComment, ...prev]);
    showToast('Commentaire publié.');
  };

  // Direct Messaging (User -> Admin & Admin -> User)
  const handleUserSendMessage = async (body: string) => {
    if (!user) return;
    const id = makeSafeId('msg');
    await setDoc(doc(db, 'adminMessages', id), {
      id,
      userId: user.uid,
      userEmail: user.email || '',
      userName: (userProfile?.displayName || user.displayName || 'Utilisateur').slice(0, 100),
      senderRole: 'user',
      senderUid: user.uid,
      senderName: (userProfile?.displayName || user.displayName || 'Utilisateur').slice(0, 100),
      body: body.slice(0, 1200),
      readByAdmin: false,
      readByUser: true,
      createdAt: serverTimestamp(),
    });
    showToast('Message envoyé à l’équipe Sonora.');
  };

  const handleAdminSendMessage = async (
    target: { uid: string; email: string; name: string },
    body: string
  ) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('msg');
    await setDoc(doc(db, 'adminMessages', id), {
      id,
      userId: target.uid,
      userEmail: target.email,
      userName: target.name,
      senderRole: 'admin',
      senderUid: user.uid,
      senderName: (userProfile?.displayName || user.displayName || 'Admin Sonora').slice(0, 100),
      body: body.slice(0, 1200),
      readByAdmin: true,
      readByUser: false,
      createdAt: serverTimestamp(),
    });
    showToast(`Message transmis à ${target.name}.`);
  };

  // Spotify-style Artist Certification (identity, coordinates, rights, suspension & history)
  const handleSubmitVerification = async (payload: {
    stageName: string;
    realName: string;
    contactPhone: string;
    country: string;
    primaryStyle: string;
    bio: string;
    socialLink: string;
    distributorName: string;
    rightsDeclaration: boolean;
    proofImagePreview?: string;
    agreedTerms: boolean;
  }) => {
    if (!user) throw new Error('Connexion requise');
    const id = makeSafeId('ver');
    await setDoc(doc(db, 'artistVerifications', id), {
      ...stripUndefined(payload as unknown as Record<string, unknown>),
      id,
      userId: user.uid,
      userEmail: user.email || '',
      status: 'pending',
      history: [
        {
          action: 'Demande soumise',
          status: 'pending',
          note: 'Dossier vendeur et droits déclarés.',
          by: user.email || user.uid,
          at: new Date().toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', user.uid), {
      verificationStatus: 'pending',
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    showToast('Demande de certification artiste soumise !');
  };

  const handleReviewVerification = async (
    req: ArtistVerification,
    decision: 'approved' | 'rejected' | 'suspended',
    note: string
  ) => {
    if (!user || !isAdmin) return;
    const actionLabel =
      decision === 'approved'
        ? 'Approuvée'
        : decision === 'suspended'
          ? 'Suspendue'
          : 'Refusée';
    const nextHistory = [
      ...(req.history || []),
      {
        action: actionLabel,
        status: decision,
        note: note.slice(0, 400),
        by: user.email || user.uid,
        at: new Date().toISOString(),
      },
    ].slice(-30);
    await updateDoc(doc(db, 'artistVerifications', req.id), {
      status: decision,
      adminNote: note.slice(0, 400),
      ...(decision === 'suspended' ? { suspensionReason: note.slice(0, 400) } : {}),
      reviewedBy: user.uid,
      history: nextHistory,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', req.userId), {
      artistVerified: decision === 'approved',
      verificationStatus: decision === 'suspended' ? 'rejected' : decision,
      updatedAt: serverTimestamp(),
    });
    showToast(
      decision === 'approved'
        ? `Certification approuvée pour ${req.stageName} !`
        : decision === 'suspended'
          ? `Certification de ${req.stageName} suspendue.`
          : 'Demande de certification refusée.'
    );
  };

  // Commerce config & Advertiser portal handlers
  const handleSaveCommerceConfig = async (cfg: CommerceConfig) => {
    if (!isAdmin) return;
    await setDoc(doc(db, 'appConfig', 'commerce'), {
      ...stripUndefined(cfg as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setCommerceConfig(cfg);
    await appendAuditLog({
      action: 'COMMERCE_CONFIG_UPDATED',
      targetType: 'config',
      targetId: 'commerce',
      summary: `Règles commerciales mises à jour (frais ${cfg.processingFeePct ?? 0}%, Sonora ${cfg.sonoraSharePct}%, Artiste ${cfg.artistSharePct}%, Ayants droit ${cfg.rightsHolderSharePct}%).`,
    });
    void notifyAiAgentsOfChange(
      'economy',
      `Règles commerciales appliquées (Sonora ${cfg.sonoraSharePct}%, Artiste ${cfg.artistSharePct}%, Ayants droit ${cfg.rightsHolderSharePct}%, frais ${cfg.processingFeePct ?? 0}%).`
    );
    showToast('Règles de prix et commissions enregistrées (ventes futures).');
  };

  const handleSaveAdOffer = async (offer: AdCatalogOffer) => {
    if (!isAdmin) return;
    await setDoc(doc(db, 'adCatalogOffers', offer.id), {
      ...stripUndefined(offer as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setAdCatalogOffers((prev) =>
      prev.some((o) => o.id === offer.id) ? prev.map((o) => (o.id === offer.id ? offer : o)) : [...prev, offer]
    );
    showToast(`Offre pub « ${offer.name} » enregistrée.`);
  };

  const handleDeleteAdOffer = async (offerId: string) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'adCatalogOffers', offerId));
    setAdCatalogOffers((prev) => prev.filter((o) => o.id !== offerId));
    showToast('Offre publicitaire supprimée.');
  };

  const handleSaveAdvertiserProfile = async (
    profile: Omit<AdvertiserProfile, 'uid' | 'isVerified' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const isExisting = Boolean(myAdvertiserProfile);
    await setDoc(
      doc(db, 'advertiserProfiles', user.uid),
      {
        ...stripUndefined(profile as unknown as Record<string, unknown>),
        uid: user.uid,
        isVerified: myAdvertiserProfile?.isVerified ?? false,
        ...(isExisting ? {} : { createdAt: serverTimestamp() }),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    showToast('Profil entreprise annonceur enregistré.');
  };

  const handleToggleVerifyAdvertiser = async (adv: AdvertiserProfile, verified: boolean) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'advertiserProfiles', adv.uid), {
      isVerified: verified,
      updatedAt: serverTimestamp(),
    });
    showToast(verified ? `${adv.companyName} vérifié.` : `Vérification retirée pour ${adv.companyName}.`);
  };

  const handleCreateAdCampaign = async (
    payload: Omit<AdCampaign, 'id' | 'advertiserUid' | 'spentAmount' | 'metrics' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user) return;
    const id = makeSafeId('camp');
    await setDoc(doc(db, 'adCampaigns', id), {
      ...stripUndefined(payload as unknown as Record<string, unknown>),
      id,
      advertiserUid: user.uid,
      paymentStatus: 'unpaid',
      spentAmount: 0,
      metrics: {
        impressions: 0,
        views: 0,
        completedViews: 0,
        watchDurationSec: 0,
        clicks: 0,
        conversions: 0,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    showToast('Campagne publicitaire soumise !');
  };

  const handleCreateAdminAdCampaign = async (
    payload: Omit<AdCampaign, 'id' | 'advertiserUid' | 'spentAmount' | 'metrics' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('camp');
    await setDoc(doc(db, 'adCampaigns', id), {
      ...stripUndefined(payload as unknown as Record<string, unknown>),
      id,
      advertiserUid: user.uid,
      paymentStatus: 'paid',
      status: payload.status || 'active',
      spentAmount: 0,
      metrics: { ...EMPTY_AD_METRICS },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    showToast(`Publicité « ${payload.title} » programmée !`);
  };

  const handleUpdateAdCampaign = async (campaignId: string, patch: Partial<AdCampaign>) => {
    if (!user) return;
    await updateDoc(doc(db, 'adCampaigns', campaignId), {
      ...stripUndefined(patch as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setAdCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, ...patch } : c))
    );
    if (isAdmin) {
      void notifyAiAgentsOfChange(
        'ads',
        `Campagne publicitaire ${campaignId} mise à jour${patch.status ? ` → ${patch.status}` : ''}.`
      );
    }
    showToast('Campagne mise à jour.');
  };

  const handleDeleteAdCampaign = async (campaignId: string) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'adCampaigns', campaignId));
    setAdCampaigns((prev) => prev.filter((c) => c.id !== campaignId));
    showToast('Campagne supprimée.');
  };

  const handleTrackAdEvent = useCallback(
    async (
      campaign: AdCampaign,
      type: 'impression' | 'view' | 'complete' | 'click' | 'conversion',
      placement: string,
      watchSec?: number
    ) => {
      if (!user) return;
      if (campaign.paymentStatus !== 'paid') return;
      try {
        const evId = makeSafeId('adev');
        await setDoc(doc(db, 'adEvents', evId), {
          id: evId,
          campaignId: campaign.id,
          type,
          placement: placement.slice(0, 80),
          viewerUid: user.uid,
          ...(typeof watchSec === 'number' && watchSec >= 0 ? { watchSec: Math.round(watchSec) } : {}),
          createdAt: serverTimestamp(),
        });
        const cur = campaign.metrics || {
          impressions: 0,
          views: 0,
          completedViews: 0,
          watchDurationSec: 0,
          clicks: 0,
          conversions: 0,
        };
        const nextMetrics = {
          impressions: cur.impressions + (type === 'impression' ? 1 : 0),
          views: cur.views + (type === 'view' ? 1 : 0),
          completedViews: cur.completedViews + (type === 'complete' ? 1 : 0),
          watchDurationSec: cur.watchDurationSec + (watchSec ? Math.round(watchSec) : 0),
          clicks: cur.clicks + (type === 'click' ? 1 : 0),
          conversions: cur.conversions + (type === 'conversion' ? 1 : 0),
        };
        const addCost =
          type === 'impression'
            ? (campaign.cpmRate || 0) / 1000
            : type === 'click'
              ? campaign.cpcRate || 0
              : 0;
        const nextSpent = Math.min(
          campaign.budget + 1000,
          Math.round(((campaign.spentAmount || 0) + addCost) * 100) / 100
        );
        await updateDoc(doc(db, 'adCampaigns', campaign.id), {
          metrics: nextMetrics,
          spentAmount: nextSpent,
          updatedAt: serverTimestamp(),
        });
        setAdCampaigns((prev) =>
          prev.map((c) =>
            c.id === campaign.id ? { ...c, metrics: nextMetrics, spentAmount: nextSpent } : c
          )
        );
      } catch {
        // silent telemetry failure must never disrupt listening
      }
    },
    [user]
  );

  const handleTrackPromoVideoEvent = useCallback(
    async (
      video: PromoVideo,
      type: 'impression' | 'view' | 'complete' | 'click',
      watchSec?: number
    ) => {
      if (!user) return;
      try {
        const cur = video.metrics || EMPTY_AD_METRICS;
        const nextMetrics = {
          impressions: cur.impressions + (type === 'impression' ? 1 : 0),
          views: cur.views + (type === 'view' ? 1 : 0),
          completedViews: cur.completedViews + (type === 'complete' ? 1 : 0),
          watchDurationSec: cur.watchDurationSec + (watchSec ? Math.round(watchSec) : 0),
          clicks: cur.clicks + (type === 'click' ? 1 : 0),
          conversions: cur.conversions || 0,
        };
        await updateDoc(doc(db, 'promoVideos', video.id), {
          metrics: nextMetrics,
          updatedAt: serverTimestamp(),
        });
        setPromoVideos((prev) =>
          prev.map((v) => (v.id === video.id ? { ...v, metrics: nextMetrics } : v))
        );
      } catch {
        // silent telemetry failure must never disrupt user experience
      }
    },
    [user]
  );

  // Admin CRUD actions
  const handleSavePlan = async (plan: SubscriptionPlan) => {
    await setDoc(doc(db, 'subscriptionPlans', plan.id), {
      ...stripUndefined(plan as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setPlans((prev) =>
      prev.some((p) => p.id === plan.id) ? prev.map((p) => (p.id === plan.id ? plan : p)) : [...prev, plan]
    );
    void notifyAiAgentsOfChange(
      'plans',
      `Formule « ${plan.name} » synchronisée (${plan.price} ${paymentConfig.currencySymbol}).`
    );
    showToast(`Offre « ${plan.name} » enregistrée.`);
  };

  const handleDeletePlan = async (planId: string) => {
    await deleteDoc(doc(db, 'subscriptionPlans', planId));
    setPlans((prev) => prev.filter((p) => p.id !== planId));
    showToast('Offre supprimée.');
  };

  const handleSaveCatalog = async (catalog: MusicCatalog) => {
    await setDoc(doc(db, 'catalogs', catalog.id), {
      ...stripUndefined(catalog as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setCatalogs((prev) =>
      prev.some((c) => c.id === catalog.id)
        ? prev.map((c) => (c.id === catalog.id ? catalog : c))
        : [...prev, catalog]
    );
    showToast(`Catalogue « ${catalog.title} » enregistré.`);
  };

  const handleDeleteCatalog = async (catalogId: string) => {
    await deleteDoc(doc(db, 'catalogs', catalogId));
    setCatalogs((prev) => prev.filter((c) => c.id !== catalogId));
    showToast('Catalogue supprimé.');
  };

  const handleSaveChart = async (chart: MusicChart) => {
    await setDoc(doc(db, 'charts', chart.id), {
      ...stripUndefined(chart as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setCharts((prev) =>
      prev.some((c) => c.id === chart.id) ? prev.map((c) => (c.id === chart.id ? chart : c)) : [...prev, chart]
    );
    showToast(`Classement « ${chart.chartTitle} » publié.`);
  };

  const handleSaveSponsor = async (ad: SponsorAd) => {
    await setDoc(doc(db, 'sponsors', ad.id), {
      ...stripUndefined(ad as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setSponsors((prev) =>
      prev.some((s) => s.id === ad.id) ? prev.map((s) => (s.id === ad.id ? ad : s)) : [ad, ...prev]
    );
    showToast(`Publicité « ${ad.title} » enregistrée.`);
  };

  const handleDeleteSponsor = async (id: string) => {
    await deleteDoc(doc(db, 'sponsors', id));
    setSponsors((prev) => prev.filter((s) => s.id !== id));
    showToast('Campagne sponsor supprimée.');
  };

  const handleSaveStyle = async (st: MusicStyle) => {
    await setDoc(doc(db, 'musicStyles', st.id), {
      ...stripUndefined(st as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setMusicStyles((prev) =>
      prev.some((s) => s.id === st.id) ? prev.map((s) => (s.id === st.id ? st : s)) : [...prev, st]
    );
    showToast(`Style « ${st.name} » enregistré.`);
  };

  const handleDeleteStyle = async (id: string) => {
    await deleteDoc(doc(db, 'musicStyles', id));
    setMusicStyles((prev) => prev.filter((s) => s.id !== id));
    showToast('Style musical supprimé.');
  };

  const handleSaveVideo = async (vid: PromoVideo) => {
    const exists = promoVideos.some((v) => v.id === vid.id) && Boolean(vid.createdAt);
    if (exists) {
      const { createdAt: _keep, ...rest } = vid;
      void _keep;
      await updateDoc(doc(db, 'promoVideos', vid.id), {
        ...stripUndefined(rest as unknown as Record<string, unknown>),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'promoVideos', vid.id), {
        ...stripUndefined(vid as unknown as Record<string, unknown>),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    setPromoVideos((prev) =>
      prev.some((v) => v.id === vid.id) ? prev.map((v) => (v.id === vid.id ? vid : v)) : [vid, ...prev]
    );
    showToast(exists ? `Promo « ${vid.title} » mise à jour.` : `Promo « ${vid.title} » publiée.`);
  };

  const handleDeleteVideo = async (id: string) => {
    await deleteDoc(doc(db, 'promoVideos', id));
    setPromoVideos((prev) => prev.filter((v) => v.id !== id));
    showToast('Vidéo supprimée.');
  };

  const handleSaveBrand = async (cfg: BrandConfig) => {
    await setDoc(doc(db, 'appConfig', 'branding'), {
      ...stripUndefined(cfg as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setBrand(cfg);
    showToast('Logo et identité Sonora mis à jour partout !');
  };

  const handleSaveAutopilot = async (cfg: AiAutopilotConfig) => {
    await setDoc(doc(db, 'appConfig', 'aiAutopilot'), {
      ...stripUndefined(cfg as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setAutopilot(cfg);
    showToast(cfg.autopilotEnabled ? 'Agents IA 24h/24 activés.' : 'Mode autonome mis en pause.');
  };

  const handleAddAgentLog = async (log: Omit<AiAgentLog, 'id' | 'createdAt'>) => {
    const id = makeSafeId('log');
    await setDoc(doc(db, 'aiAgentLogs', id), {
      ...log,
      id,
      createdAt: serverTimestamp(),
    });
  };

  const handleAddAdminInvite = async (
    email: string,
    label: string,
    rolePreset: AdminRolePreset = 'super_admin'
  ) => {
    const key = email.trim().toLowerCase();
    await setDoc(doc(db, 'adminInvites', key), {
      email: key,
      label: label.slice(0, 100),
      rolePreset,
      addedBy: user?.email || ADMIN_EMAIL,
      active: true,
      createdAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'ADMIN_INVITE_SET',
      targetType: 'admin',
      targetId: key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100),
      summary: `Collaborateur ${key} autorisé avec le rôle ${rolePreset}.`,
    });
    showToast(`${key} autorisé (${rolePreset}).`);
  };

  const handleDeleteAdminInvite = async (emailKey: string) => {
    await deleteDoc(doc(db, 'adminInvites', emailKey));
    showToast('Accès co-administrateur retiré.');
  };

  const handleToggleSuspendUser = async (
    targetUser: UserProfile,
    suspend: boolean,
    reason: string
  ) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'users', targetUser.uid), {
      isSuspended: suspend,
      suspendedReason: suspend ? reason.slice(0, 300) : '',
      updatedAt: serverTimestamp(),
    });
    setAllUsers((prev) =>
      prev.map((u) =>
        u.uid === targetUser.uid
          ? { ...u, isSuspended: suspend, suspendedReason: suspend ? reason.slice(0, 300) : '' }
          : u
      )
    );
    showToast(
      suspend
        ? `${targetUser.displayName} a été suspendu.`
        : `${targetUser.displayName} a été réactivé.`
    );
  };

  const handleModerateUser = async (
    targetUser: UserProfile,
    action: 'suspend' | 'block' | 'restore' | 'review',
    reason: string
  ) => {
    if (!isAdmin || !user) return;
    const cleanReason = reason.trim().slice(0, 300) || 'Décision administrative.';
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (action === 'suspend') {
      patch.isSuspended = true;
      patch.suspendedReason = cleanReason;
    } else if (action === 'block') {
      patch.isBlocked = true;
      patch.blockedReason = cleanReason;
    } else if (action === 'restore') {
      patch.isSuspended = false;
      patch.suspendedReason = '';
      patch.isBlocked = false;
      patch.blockedReason = '';
    } else if (action === 'review') {
      if (targetUser.isBlocked) patch.blockedReason = cleanReason;
      if (targetUser.isSuspended) patch.suspendedReason = cleanReason;
    }
    await updateDoc(doc(db, 'users', targetUser.uid), patch);
    setAllUsers((prev) =>
      prev.map((u) => {
        if (u.uid !== targetUser.uid) return u;
        if (action === 'suspend') return { ...u, isSuspended: true, suspendedReason: cleanReason };
        if (action === 'block') return { ...u, isBlocked: true, blockedReason: cleanReason };
        if (action === 'restore') {
          return { ...u, isSuspended: false, suspendedReason: '', isBlocked: false, blockedReason: '' };
        }
        return {
          ...u,
          ...(u.isBlocked ? { blockedReason: cleanReason } : {}),
          ...(u.isSuspended ? { suspendedReason: cleanReason } : {}),
        };
      })
    );
    const logId = makeSafeId('mod');
    await setDoc(doc(db, 'moderationLogs', logId), {
      id: logId,
      targetUid: targetUser.uid,
      targetEmail: targetUser.email,
      action,
      reason: cleanReason,
      actorUid: user.uid,
      actorEmail: user.email || ADMIN_EMAIL,
      createdAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: `user_${action}`,
      targetType: 'user',
      targetId: targetUser.uid,
      summary: `${action.toUpperCase()} sur ${targetUser.email} : ${cleanReason}`,
    });
    const labels: Record<typeof action, string> = {
      suspend: 'suspendu',
      block: 'bloqué',
      restore: 'restauré',
      review: 'réexaminé',
    };
    showToast(`${targetUser.displayName} : compte ${labels[action]}.`);
  };

  const handleSaveTeamGroup = async (group: AdminTeamGroup) => {
    if (!isAdmin || !user) return;
    const isExisting = teamGroups.some((g) => g.id === group.id);
    const payload = stripUndefined({
      id: group.id,
      name: group.name.slice(0, 100),
      description: group.description?.slice(0, 400),
      rolePreset: group.rolePreset,
      permissions: group.permissions.slice(0, 16),
      memberEmails: group.memberEmails.slice(0, 100),
      isActive: Boolean(group.isActive),
      createdByEmail: group.createdByEmail || user.email || ADMIN_EMAIL,
      updatedAt: serverTimestamp(),
    });
    if (isExisting) {
      await updateDoc(doc(db, 'teamGroups', group.id), payload);
    } else {
      await setDoc(doc(db, 'teamGroups', group.id), { ...payload, createdAt: serverTimestamp() });
    }
    await appendAuditLog({
      action: isExisting ? 'team_update' : 'team_create',
      targetType: 'team',
      targetId: group.id,
      summary: `Groupe « ${group.name} » (${group.memberEmails.length} membre(s), actif: ${group.isActive}).`,
    });
    showToast(isExisting ? 'Groupe d’équipe mis à jour.' : 'Groupe d’équipe créé.');
  };

  const handleDeleteTeamGroup = async (groupId: string) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'teamGroups', groupId));
    await appendAuditLog({
      action: 'team_delete',
      targetType: 'team',
      targetId: groupId,
      summary: `Suppression du groupe d’équipe ${groupId}.`,
    });
    showToast('Groupe supprimé.');
  };

  const handleCreateIncident = async (payload: {
    category: IncidentCategory;
    severity: IncidentSeverity;
    title: string;
    description: string;
    userEmail?: string;
    relatedEntityId?: string;
    assigneeEmail?: string;
  }) => {
    if (!user) return;
    const id = makeSafeId('inc');
    const nowIso = new Date().toISOString();
    await setDoc(
      doc(db, 'incidents', id),
      stripUndefined({
        id,
        category: payload.category,
        severity: payload.severity,
        status: 'open',
        title: payload.title.slice(0, 140),
        description: payload.description.slice(0, 1000),
        userEmail: payload.userEmail?.slice(0, 180),
        relatedEntityId: payload.relatedEntityId?.slice(0, 128),
        assigneeEmail: payload.assigneeEmail?.slice(0, 180),
        history: [
          {
            action: 'create',
            status: 'open',
            byEmail: user.email || ADMIN_EMAIL,
            note: 'Ticket ouvert.',
            at: nowIso,
          },
        ],
        createdByUid: user.uid,
        createdByEmail: user.email || ADMIN_EMAIL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: 'incident_create',
      targetType: 'incident',
      targetId: id,
      summary: `Incident [${payload.severity}] : ${payload.title}`,
    });
    showToast('Incident enregistré.');
  };

  const handleUpdateIncident = async (
    incident: OperationalIncident,
    patch: { status: IncidentStatus; assigneeEmail?: string; resolutionNote?: string; note: string }
  ) => {
    if (!isAdmin || !user) return;
    const nextHistory = [
      ...(incident.history || []),
      {
        action: 'update',
        status: patch.status,
        byEmail: user.email || ADMIN_EMAIL,
        note: patch.note.slice(0, 300),
        at: new Date().toISOString(),
      },
    ].slice(-50);
    await updateDoc(
      doc(db, 'incidents', incident.id),
      stripUndefined({
        status: patch.status,
        assigneeEmail: patch.assigneeEmail?.slice(0, 180),
        resolutionNote: patch.resolutionNote?.slice(0, 600),
        history: nextHistory,
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: 'incident_update',
      targetType: 'incident',
      targetId: incident.id,
      summary: `Incident « ${incident.title} » → ${patch.status}.`,
    });
    showToast('Incident mis à jour.');
  };

  const handleSaveBroadcast = async (payload: {
    id?: string;
    title: string;
    body: string;
    audience: BroadcastAudience;
    attachmentLabel?: string;
    attachmentUrl?: string;
    scheduledFor?: string;
    status: 'scheduled' | 'sent' | 'cancelled';
    recipientCount: number;
  }) => {
    if (!isAdmin || !user) return;
    const id = payload.id || makeSafeId('ann');
    const isExisting = Boolean(payload.id && announcements.some((a) => a.id === payload.id));
    const docData = stripUndefined({
      id,
      title: payload.title.slice(0, 140),
      body: payload.body.slice(0, 1500),
      audience: payload.audience,
      attachmentLabel: payload.attachmentLabel?.slice(0, 120),
      attachmentUrl: payload.attachmentUrl?.slice(0, 500),
      scheduledFor: payload.scheduledFor?.slice(0, 64),
      status: payload.status,
      recipientCount: payload.recipientCount,
      createdByUid: user.uid,
      createdByEmail: user.email || ADMIN_EMAIL,
      sentAt: payload.status === 'sent' ? new Date().toISOString() : undefined,
      updatedAt: serverTimestamp(),
    });
    if (isExisting) {
      await updateDoc(doc(db, 'announcements', id), docData);
    } else {
      await setDoc(doc(db, 'announcements', id), { ...docData, createdAt: serverTimestamp() });
    }

    if (payload.status === 'sent') {
      const targets = allUsers.filter((u) => {
        if (payload.audience === 'listeners') {
          return u.role === 'listener' && (!u.accountType || u.accountType === 'listener');
        }
        if (payload.audience === 'artists') {
          return (
            u.role === 'artist' ||
            ['artist', 'producer', 'composer_rights'].includes(u.accountType || '')
          );
        }
        if (payload.audience === 'partners') return Boolean(u.artistVerified);
        if (payload.audience === 'advertisers') {
          return advertiserProfiles.some((adv) => adv.uid === u.uid);
        }
        return true;
      });
      const msgText = `${payload.title}\n\n${payload.body}${
        payload.attachmentUrl
          ? `\n\nDocument : ${payload.attachmentLabel || 'Consulter'} (${payload.attachmentUrl})`
          : ''
      }`.slice(0, 1180);
      for (const target of targets.slice(0, 40)) {
        const msgId = makeSafeId('msg');
        await setDoc(doc(db, 'adminMessages', msgId), {
          id: msgId,
          userId: target.uid,
          userEmail: target.email,
          userName: target.displayName,
          senderRole: 'admin',
          senderUid: user.uid,
          senderName: brand.brandName || 'Sonora Admin',
          body: msgText,
          readByAdmin: true,
          readByUser: false,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(`Annonce diffusée à ${Math.min(targets.length, 40)} compte(s).`);
    } else if (payload.status === 'scheduled') {
      showToast('Annonce programmée.');
    } else {
      showToast('Annonce annulée.');
    }

    await appendAuditLog({
      action: `broadcast_${payload.status}`,
      targetType: 'broadcast',
      targetId: id,
      summary: `Annonce « ${payload.title} » (${payload.audience}, statut: ${payload.status}).`,
    });
  };

  const handleRunAutomationFixes = async (payload: {
    expiredSubscriptionUserIds: string[];
    expiredCampaignIds: string[];
  }) => {
    if (!isAdmin) return;
    let count = 0;
    for (const uid of payload.expiredSubscriptionUserIds.slice(0, 50)) {
      await updateDoc(doc(db, 'users', uid), {
        subscriptionStatus: 'expired',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      count += 1;
    }
    for (const cid of payload.expiredCampaignIds.slice(0, 50)) {
      await updateDoc(doc(db, 'adCampaigns', cid), {
        status: 'completed',
        updatedAt: serverTimestamp(),
      }).catch(() => {});
      count += 1;
    }
    await appendAuditLog({
      action: 'automation_cleanup',
      targetType: 'agent',
      targetId: 'server_checker',
      summary: `Clôture sûre exécutée : ${payload.expiredSubscriptionUserIds.length} abonnement(s) expiré(s), ${payload.expiredCampaignIds.length} campagne(s) terminée(s).`,
    });
    showToast(`${count} clôture(s) administrative(s) appliquée(s).`);
  };

  const handleToggleCertifyUser = async (targetUser: UserProfile, verified: boolean) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'users', targetUser.uid), {
      artistVerified: verified,
      verificationStatus: verified ? 'approved' : 'none',
      updatedAt: serverTimestamp(),
    });
    setAllUsers((prev) =>
      prev.map((u) =>
        u.uid === targetUser.uid
          ? { ...u, artistVerified: verified, verificationStatus: verified ? 'approved' : 'none' }
          : u
      )
    );
    showToast(
      verified
        ? `Compte ${targetUser.displayName} certifié.`
        : `Certification retirée pour ${targetUser.displayName}.`
    );
  };

  const handleToggleMonetizeUser = async (targetUser: UserProfile, monetized: boolean) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'users', targetUser.uid), {
      isMonetized: monetized,
      updatedAt: serverTimestamp(),
    });
    setAllUsers((prev) =>
      prev.map((u) => (u.uid === targetUser.uid ? { ...u, isMonetized: monetized } : u))
    );
    showToast(
      monetized
        ? `Monétisation activée pour ${targetUser.displayName}.`
        : `Monétisation désactivée pour ${targetUser.displayName}.`
    );
  };

  const handleDeleteUserAccount = async (targetUser: UserProfile) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'users', targetUser.uid));
    setAllUsers((prev) => prev.filter((u) => u.uid !== targetUser.uid));
    showToast(`Profil ${targetUser.displayName} supprimé.`);
  };

  const handleToggleMonetizeTrack = async (track: Track, monetized: boolean) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'tracks', track.id), {
      isMonetized: monetized,
      updatedAt: serverTimestamp(),
    });
    setTracks((prev) =>
      prev.map((t) => (t.id === track.id ? { ...t, isMonetized: monetized } : t))
    );
    showToast(
      monetized
        ? `Monétisation activée sur « ${track.title} ».`
        : `Monétisation désactivée sur « ${track.title} ».`
    );
  };

  const handleDeleteTrackAdmin = async (trackId: string) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'tracks', trackId));
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setQueue((prev) => prev.filter((t) => t.id !== trackId));
    showToast('Chanson supprimée par la modération.');
  };

  const handleResolveReport = async (
    report: ContentReport,
    status: ContentReport['status'],
    note: string
  ) => {
    if (!isAdmin || !user) return;
    await updateDoc(doc(db, 'contentReports', report.id), {
      status,
      adminNote: note.slice(0, 400),
      reviewedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    setContentReports((prev) =>
      prev.map((r) => (r.id === report.id ? { ...r, status, adminNote: note } : r))
    );
    showToast('Statut du signalement mis à jour.');
  };

  const handleAutoRenewCatalogs = async () => {
    if (!isAdmin || tracks.length === 0) return;
    const batch = writeBatch(db);
    const updatedCatalogs: MusicCatalog[] = [];
    const byPlays = [...tracks].sort((a, b) => (b.playsCount || 0) - (a.playsCount || 0));
    catalogs.forEach((cat, idx) => {
      const catGenre = cat.category?.toLowerCase() || '';
      let matched = byPlays.filter(
        (t) => catGenre && (t.genre || '').toLowerCase().includes(catGenre.split(' ')[0])
      );
      if (matched.length < 3) {
        const start = (idx * 2) % Math.max(1, byPlays.length);
        matched = [...byPlays.slice(start), ...byPlays.slice(0, start)].slice(0, 6);
      } else {
        matched = matched.slice(0, 6);
      }
      const renewed: MusicCatalog = {
        ...cat,
        trackIds: matched.map((t) => t.id),
      };
      updatedCatalogs.push(renewed);
      batch.set(doc(db, 'catalogs', renewed.id), {
        ...stripUndefined(renewed as unknown as Record<string, unknown>),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    setCatalogs(updatedCatalogs);
    showToast('Catalogues renouvelés automatiquement selon les écoutes récentes !');
  };

  const handleApplyHeroBanner = async (banner: HeroBannerConfig) => {
    await setDoc(doc(db, 'appConfig', 'heroBanner'), {
      ...stripUndefined(banner as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setHeroBanner(banner);
    showToast('Bannière Canvas appliquée sur la page d’accueil !');
  };

  const handleSaveNetwork = async (network: PaymentNetwork) => {
    await setDoc(doc(db, 'paymentNetworks', network.id), { ...network, updatedAt: serverTimestamp() });
    setNetworks((prev) =>
      prev.some((n) => n.id === network.id)
        ? prev.map((n) => (n.id === network.id ? network : n))
        : [...prev, network]
    );
    await appendAuditLog({
      action: 'PAYMENT_NETWORK_UPDATED',
      targetType: 'network',
      targetId: network.id,
      summary: `Numéro ${network.name} (${network.accountNumber}) ${network.isActive ? 'activé' : 'désactivé'}.`,
    });
    showToast(`Réseau « ${network.name} » enregistré.`);
  };

  const handleDeleteNetwork = async (networkId: string) => {
    await deleteDoc(doc(db, 'paymentNetworks', networkId));
    setNetworks((prev) => prev.filter((n) => n.id !== networkId));
    showToast('Réseau supprimé.');
  };

  const handleSavePaymentConfig = async (cfg: PaymentConfig) => {
    await setDoc(doc(db, 'appConfig', 'payments'), { ...cfg, updatedAt: serverTimestamp() });
    setPaymentConfig(cfg);
    void notifyAiAgentsOfChange(
      'economy',
      `Devise active mise à jour : ${cfg.currencyName} (${cfg.currencySymbol}).`
    );
    showToast('Devise et fonctionnement mis à jour.');
  };

  const handleReviewRequest = async (
    req: PaymentRequest,
    decision: 'verifying' | 'needs_info' | 'escalated' | 'approved' | 'rejected' | 'expired',
    adminNote: string,
    extra?: { verifiedIndependent?: boolean }
  ) => {
    if (!user) return;
    const normRef = normalizePaymentRef(req.normalizedRef || req.referenceCode);

    const requestPatch: Record<string, unknown> = {
      status: decision,
      adminNote: adminNote.slice(0, 500),
      reviewedBy: user.uid,
      reviewedByEmail: user.email || ADMIN_EMAIL,
      verifiedIndependent: Boolean(extra?.verifiedIndependent ?? req.verifiedIndependent),
      updatedAt: serverTimestamp(),
    };
    if (decision === 'needs_info') requestPatch.infoRequestNote = adminNote.slice(0, 500);
    if (decision === 'escalated') requestPatch.escalationNote = adminNote.slice(0, 500);
    if (decision === 'rejected') requestPatch.rejectionReason = adminNote.slice(0, 500);

    if (decision !== 'approved') {
      await updateDoc(doc(db, 'paymentRequests', req.id), requestPatch);
      await appendAuditLog({
        action: `PAYMENT_${decision.toUpperCase()}`,
        targetType: 'payment',
        targetId: req.id,
        summary: `Demande ${req.planName} (${req.userEmail}) passée à « ${REQUEST_STATUS_META[decision].shortLabel} ».`,
      });
      if (decision === 'needs_info' || decision === 'rejected' || decision === 'expired') {
        const msgId = makeSafeId('msg');
        await setDoc(doc(db, 'adminMessages', msgId), {
          id: msgId,
          userId: req.userId,
          userEmail: req.userEmail,
          userName: req.userName || req.userEmail,
          senderRole: 'admin',
          senderUid: user.uid,
          senderName: 'Trésorerie Sonora',
          body:
            decision === 'needs_info'
              ? `Complément demandé pour votre paiement « ${req.trackTitle || req.planName} » : ${adminNote}`
              : decision === 'rejected'
                ? `Votre paiement « ${req.trackTitle || req.planName} » a été refusé. Motif : ${adminNote}`
                : `Votre demande de paiement « ${req.trackTitle || req.planName} » a expiré.`,
          readByAdmin: true,
          readByUser: false,
          createdAt: serverTimestamp(),
        }).catch(() => {});
        const notifId = makeSafeId('ntf');
        await setDoc(doc(db, 'userNotifications', notifId), {
          id: notifId,
          recipientUid: req.userId,
          kind: 'system',
          title:
            decision === 'rejected'
              ? 'Paiement refusé'
              : decision === 'needs_info'
                ? 'Complément demandé sur votre dépôt'
                : 'Demande de paiement expirée',
          body: (adminNote || `Statut mis à jour : ${REQUEST_STATUS_META[decision].shortLabel}.`).slice(0, 320),
          isRead: false,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }
      showToast(`Statut mis à jour : ${REQUEST_STATUS_META[decision].shortLabel}.`);
      return;
    }

    // Approval path: atomically lock normalized payment reference (if provided) + update request + write immutable salesLedger entry
    const matchedTrack = req.trackId ? tracks.find((t) => t.id === req.trackId) : undefined;
    const split = computeSaleSplit(req.amount, commerceConfig);
    const saleId = makeSafeId('sale');

    const batch = writeBatch(db);
    if (normRef && normRef.length >= 2) {
      const refLockRef = doc(db, 'paymentReferences', normRef);
      batch.set(refLockRef, {
        normalizedRef: normRef,
        paymentRequestId: req.id,
        userId: req.userId,
        amount: split.grossAmount,
        networkName: req.networkName,
        createdAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'paymentRequests', req.id), requestPatch);
    batch.set(
      doc(db, 'salesLedger', saleId),
      stripUndefined({
        id: saleId,
        paymentRequestId: req.id,
        purchaseType: req.purchaseType === 'track_purchase' ? 'track_purchase' : 'subscription',
        itemTitle: (req.trackTitle || req.planName || 'Offre Sonora').slice(0, 160),
        trackId: req.trackId,
        planId: req.planId,
        buyerUid: req.userId,
        buyerEmail: req.userEmail,
        sellerUid: matchedTrack?.ownerUid,
        sellerName: matchedTrack?.artistName,
        operatorName: req.networkName,
        paymentReference: normRef || req.referenceCode || '',
        grossAmount: split.grossAmount,
        processingFeePct: split.processingFeePct,
        processingFeeAmount: split.processingFeeAmount,
        netDistributableAmount: split.netDistributableAmount,
        currencySymbol: req.currencySymbol,
        sonoraSharePct: split.sonoraSharePct,
        artistSharePct: split.artistSharePct,
        rightsHolderSharePct: split.rightsHolderSharePct,
        sonoraAmount: split.sonoraAmount,
        artistAmount: split.artistAmount,
        rightsHolderAmount: split.rightsHolderAmount,
        settlementStatus: 'available',
        commercialTermsSnapshot: commerceConfig.commercialTerms.slice(0, 1000),
        createdAt: serverTimestamp(),
      })
    );

    try {
      await batch.commit();
    } catch {
      throw new Error(
        normRef
          ? `Impossible de valider : la référence « ${normRef} » est déjà utilisée ou protégée.`
          : 'Erreur lors de la validation atomique du paiement.'
      );
    }

    await appendAuditLog({
      action: 'PAYMENT_APPROVED',
      targetType: 'payment',
      targetId: req.id,
      summary: `Paiement validé : ${req.trackTitle || req.planName} (${req.userEmail}) · ${split.grossAmount} ${req.currencySymbol}${normRef ? ` · Réf ${normRef}` : ''}.`,
      metadata: { gross: split.grossAmount, fee: split.processingFeeAmount, saleId },
    });

    const msgId = makeSafeId('msg');
    await setDoc(doc(db, 'adminMessages', msgId), {
      id: msgId,
      userId: req.userId,
      userEmail: req.userEmail,
      userName: req.userName || req.userEmail,
      senderRole: 'admin',
      senderUid: user.uid,
      senderName: 'Trésorerie Sonora',
      body: `Votre paiement pour « ${req.trackTitle || req.planName} » (${formatMoney(split.grossAmount, req.currencySymbol)}) a été validé. Vos droits sont immédiatement actifs.`,
      readByAdmin: true,
      readByUser: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});
    const okNotifId = makeSafeId('ntf');
    await setDoc(doc(db, 'userNotifications', okNotifId), {
      id: okNotifId,
      recipientUid: req.userId,
      kind: 'system',
      title: 'Paiement validé !',
      body: `Vos droits pour « ${req.trackTitle || req.planName} » (${formatMoney(split.grossAmount, req.currencySymbol)}) sont maintenant actifs.`,
      isRead: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});

    const existingUser = allUsers.find((u) => u.uid === req.userId);
    if (req.purchaseType === 'track_purchase' && req.trackId) {
      const nextPurchased = Array.from(
        new Set([...(existingUser?.purchasedTrackIds || []), req.trackId])
      ).slice(0, 300);
      await updateDoc(doc(db, 'users', req.userId), {
        purchasedTrackIds: nextPurchased,
        updatedAt: serverTimestamp(),
      });
      setAllUsers((prev) =>
        prev.map((u) =>
          u.uid === req.userId ? { ...u, purchasedTrackIds: nextPurchased } : u
        )
      );
      showToast(`Achat individuel « ${req.trackTitle || req.planName} » validé !`);
      return;
    }

    const matchedPlan = plans.find((p) => p.id === req.planId);
    const expires = new Date();
    expires.setDate(expires.getDate() + (req.billingCycle === 'yearly' ? 365 : 30));

    const addedBoosts = matchedPlan?.limits?.boostCredits ?? 0;
    const nextBoostCredits = (existingUser?.boostCredits ?? 0) + addedBoosts;

    const profileUpdate: Record<string, unknown> = {
      activePlanId: req.planId,
      activePlanName: req.planName,
      activeFeatures: (matchedPlan?.features || []).slice(0, 20),
      boostCredits: nextBoostCredits,
      subscriptionStatus: 'active',
      subscriptionExpiresAt: expires.toISOString(),
      updatedAt: serverTimestamp(),
    };
    if (matchedPlan?.limits) profileUpdate.activeLimits = matchedPlan.limits;

    await updateDoc(doc(db, 'users', req.userId), profileUpdate);
    setAllUsers((prev) =>
      prev.map((u) =>
        u.uid === req.userId
          ? {
              ...u,
              activePlanId: req.planId,
              activePlanName: req.planName,
              activeFeatures: (matchedPlan?.features || []).slice(0, 20),
              activeLimits: matchedPlan?.limits || u.activeLimits,
              boostCredits: nextBoostCredits,
              subscriptionStatus: 'active',
              subscriptionExpiresAt: expires.toISOString(),
            }
          : u
      )
    );
    showToast(`Offre ${req.planName} validée — avantages et limites activés !`);
  };

  const handleRequestPayout = async (payload: {
    operatorName: string;
    beneficiaryName: string;
    destinationNumber: string;
    requestedAmount: number;
    artistNote?: string;
  }) => {
    if (!user) throw new Error('Connexion requise.');
    const bal = computeArtistBalances(user.uid, salesLedger, artistPayouts);
    const threshold = commerceConfig.payoutThreshold ?? 10000;
    if (payload.requestedAmount < threshold) {
      throw new Error(
        `Le montant minimum de reversement est ${formatMoney(threshold, paymentConfig.currencySymbol)}.`
      );
    }
    if (payload.requestedAmount > bal.availableBalance) {
      throw new Error('Solde disponible insuffisant pour cette demande.');
    }
    const id = makeSafeId('pay');
    await setDoc(
      doc(db, 'artistPayouts', id),
      stripUndefined({
        id,
        artistUid: user.uid,
        artistName: (userProfile?.artistName || userProfile?.displayName || 'Artiste Sonora').slice(0, 120),
        artistEmail: user.email || '',
        operatorName: payload.operatorName.slice(0, 80),
        beneficiaryName: payload.beneficiaryName.slice(0, 120),
        destinationNumber: payload.destinationNumber.slice(0, 120),
        requestedAmount: Math.round(payload.requestedAmount),
        currencySymbol: paymentConfig.currencySymbol,
        status: 'requested',
        artistNote: payload.artistNote?.slice(0, 400),
        estimatedDelay: (commerceConfig.payoutDelayLabel || '2 à 5 jours ouvrés').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    showToast('Demande de reversement transmise à la trésorerie.');
  };

  const handleProcessPayout = async (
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
  ) => {
    if (!user || !isAdmin) throw new Error('Action non autorisée.');
    const updateData: Record<string, unknown> = {
      status: patch.status,
      processedByUid: user.uid,
      processedByEmail: user.email || ADMIN_EMAIL,
      updatedAt: serverTimestamp(),
    };
    if (patch.beneficiaryName) updateData.beneficiaryName = patch.beneficiaryName.slice(0, 120);
    if (patch.destinationNumber) updateData.destinationNumber = patch.destinationNumber.slice(0, 120);
    if (patch.adminNote !== undefined) updateData.adminNote = patch.adminNote.slice(0, 500);
    if (patch.rejectionReason !== undefined) updateData.rejectionReason = patch.rejectionReason.slice(0, 500);
    if (patch.paidAmount !== undefined) updateData.paidAmount = Math.round(patch.paidAmount);
    if (patch.paidDate) updateData.paidDate = patch.paidDate.slice(0, 40);
    if (patch.transactionRef) updateData.transactionRef = patch.transactionRef.slice(0, 100);
    if (patch.proofImagePreview) updateData.proofImagePreview = patch.proofImagePreview;
    if (patch.proofFileName) updateData.proofFileName = patch.proofFileName.slice(0, 160);

    await updateDoc(doc(db, 'artistPayouts', payout.id), updateData);
    await appendAuditLog({
      action: `PAYOUT_${patch.status.toUpperCase()}`,
      targetType: 'payout',
      targetId: payout.id,
      summary: `Reversement ${payout.artistName} (${patch.paidAmount ?? payout.requestedAmount} ${payout.currencySymbol}) → ${PAYOUT_STATUS_META[patch.status].shortLabel}${patch.transactionRef ? ` · Réf ${patch.transactionRef}` : ''}.`,
    });

    const msgId = makeSafeId('msg');
    await setDoc(doc(db, 'adminMessages', msgId), {
      id: msgId,
      userId: payout.artistUid,
      userEmail: payout.artistEmail,
      userName: payout.artistName,
      senderRole: 'admin',
      senderUid: user.uid,
      senderName: 'Trésorerie Sonora',
      body:
        patch.status === 'paid'
          ? `Votre reversement de ${formatMoney(patch.paidAmount ?? payout.requestedAmount, payout.currencySymbol)} via ${payout.operatorName} a été effectué. Référence : ${patch.transactionRef}.`
          : patch.status === 'rejected'
            ? `Votre demande de reversement (${formatMoney(payout.requestedAmount, payout.currencySymbol)}) a été refusée. Motif : ${patch.rejectionReason}`
            : `Mise à jour de votre reversement (${formatMoney(payout.requestedAmount, payout.currencySymbol)}) : ${PAYOUT_STATUS_META[patch.status].label}.`,
      readByAdmin: true,
      readByUser: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});

    showToast(`Reversement mis à jour : ${PAYOUT_STATUS_META[patch.status].shortLabel}.`);
  };

  const handleCreateDispute = async (payload: {
    type: DisputeType;
    amount: number;
    reason: string;
    userEmail?: string;
    referenceCode?: string;
    saleLedgerId?: string;
    markSaleStatus?: 'disputed' | 'refunded';
  }) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('dsp');
    await setDoc(
      doc(db, 'financialDisputes', id),
      stripUndefined({
        id,
        type: payload.type,
        status: 'open',
        amount: Math.max(0, Math.round(payload.amount)),
        currencySymbol: paymentConfig.currencySymbol,
        reason: payload.reason.slice(0, 500),
        userEmail: payload.userEmail?.slice(0, 180),
        referenceCode: payload.referenceCode?.slice(0, 100),
        saleLedgerId: payload.saleLedgerId,
        createdByUid: user.uid,
        createdByEmail: user.email || ADMIN_EMAIL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    if (payload.saleLedgerId && payload.markSaleStatus) {
      await updateDoc(doc(db, 'salesLedger', payload.saleLedgerId), {
        settlementStatus: payload.markSaleStatus,
      }).catch(() => {});
    }
    await appendAuditLog({
      action: 'DISPUTE_OPENED',
      targetType: 'dispute',
      targetId: id,
      summary: `Dossier ${payload.type} ouvert (${payload.amount} ${paymentConfig.currencySymbol}) : ${payload.reason}`,
    });
    showToast('Dossier financier enregistré.');
  };

  const handleUpdateDispute = async (
    dispute: FinancialDispute,
    status: DisputeStatus,
    resolutionNote: string,
    markSaleStatus?: 'available' | 'disputed' | 'refunded'
  ) => {
    if (!user || !isAdmin) return;
    await updateDoc(doc(db, 'financialDisputes', dispute.id), {
      status,
      resolutionNote: resolutionNote.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    if (dispute.saleLedgerId && markSaleStatus) {
      await updateDoc(doc(db, 'salesLedger', dispute.saleLedgerId), {
        settlementStatus: markSaleStatus,
      }).catch(() => {});
    }
    await appendAuditLog({
      action: `DISPUTE_${status.toUpperCase()}`,
      targetType: 'dispute',
      targetId: dispute.id,
      summary: `Dossier ${dispute.type} (${dispute.id}) → ${status}.`,
    });
    showToast(`Dossier mis à jour (${status}).`);
  };

  // --- Creator Ecosystem, Editorial, Groups, Certifications, Trophies, Social Charts & Awards ---
  const handleSaveEditorialFeature = async (
    feat: Omit<EditorialFeature, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    const id = feat.id || makeSafeId('ed');
    const clean = stripUndefined({
      ...feat,
      id,
      title: feat.title.slice(0, 140),
      description: feat.description.slice(0, 800),
      targetId: feat.targetId?.trim() || undefined,
      targetLabel: feat.targetLabel?.trim() || undefined,
      imageUrl: feat.imageUrl?.trim() || undefined,
      startDate: feat.startDate?.trim() || undefined,
      endDate: feat.endDate?.trim() || undefined,
      createdByEmail: (feat.createdByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'editorialFeatures', id), clean, { merge: true });
    await appendAuditLog({
      action: 'EDITORIAL_SAVED',
      targetType: 'editorial',
      targetId: id,
      summary: `Mise en avant éditoriale enregistrée : ${feat.title}`,
    });
    showToast('Mise en avant éditoriale enregistrée.');
  };

  const handleDeleteEditorialFeature = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'editorialFeatures', id));
    await appendAuditLog({
      action: 'EDITORIAL_DELETED',
      targetType: 'editorial',
      targetId: id,
      summary: `Mise en avant éditoriale supprimée (${id}).`,
    });
    showToast('Mise en avant éditoriale supprimée.');
  };

  const handleSaveCreatorGroup = async (
    group: Omit<CreatorGroup, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    const id = group.id || makeSafeId('grp');
    const clean = stripUndefined({
      ...group,
      id,
      name: group.name.slice(0, 120),
      criteriaValue: group.criteriaValue.slice(0, 120),
      description: group.description?.trim().slice(0, 400) || undefined,
      memberEmails: group.memberEmails.slice(0, 200),
      createdByEmail: (group.createdByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'creatorGroups', id), clean, { merge: true });
    await appendAuditLog({
      action: 'CREATOR_GROUP_SAVED',
      targetType: 'creator_group',
      targetId: id,
      summary: `Groupe créateurs enregistré : ${group.name} (${group.memberEmails.length} membres)`,
    });
    showToast('Groupe de créateurs enregistré.');
  };

  const handleDeleteCreatorGroup = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'creatorGroups', id));
    await appendAuditLog({
      action: 'CREATOR_GROUP_DELETED',
      targetType: 'creator_group',
      targetId: id,
      summary: `Groupe créateurs supprimé (${id}).`,
    });
    showToast('Groupe supprimé.');
  };

  const handleSendGroupMessage = async (group: CreatorGroup, body: string) => {
    if (!user || !isAdmin) return;
    const trimmed = body.trim();
    if (!trimmed) return;
    const emailSet = new Set(group.memberEmails.map((e) => e.trim().toLowerCase()).filter(Boolean));
    const targets = allUsers.filter((u) => emailSet.has((u.email || '').trim().toLowerCase()));
    if (targets.length === 0) {
      showToast('Aucun membre correspondant trouvé pour ce groupe.');
      return;
    }
    const batch = writeBatch(db);
    const senderName = (userProfile?.displayName || user.displayName || 'Admin Sonora').slice(0, 100);
    for (const target of targets.slice(0, 100)) {
      const msgId = makeSafeId('msg');
      batch.set(doc(db, 'adminMessages', msgId), {
        id: msgId,
        userId: target.uid,
        userEmail: target.email || '',
        userName: (target.artistName || target.displayName || target.email || 'Créateur').slice(0, 100),
        senderRole: 'admin',
        senderUid: user.uid,
        senderName,
        body: `[${group.name}] ${trimmed}`.slice(0, 1200),
        readByAdmin: true,
        readByUser: false,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await appendAuditLog({
      action: 'CREATOR_GROUP_MESSAGE',
      targetType: 'creator_group',
      targetId: group.id,
      summary: `Message envoyé au groupe « ${group.name} » (${targets.length} destinataire(s)).`,
    });
    showToast(`Message envoyé à ${targets.length} créateur(s).`);
  };

  const handleSaveCertificationType = async (
    certType: Omit<CertificationType, 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    const id = certType.id || makeSafeId('certtype');
    const clean = stripUndefined({
      ...certType,
      id,
      name: certType.name.slice(0, 100),
      symbol: certType.symbol.slice(0, 12),
      color: certType.color.slice(0, 24),
      criteria: certType.criteria.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'certificationTypes', id), clean, { merge: true });
    await appendAuditLog({
      action: 'CERT_TYPE_SAVED',
      targetType: 'certification',
      targetId: id,
      summary: `Type de certification configuré : ${certType.name}`,
    });
    showToast('Type de certification enregistré.');
  };

  const handleIssueCertification = async (payload: {
    creator: UserProfile;
    certType: CertificationType;
    reason: string;
  }) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('cert');
    const nowIso = new Date().toISOString();
    const expiresAt = payload.certType.durationDays
      ? new Date(Date.now() + payload.certType.durationDays * 86400000).toISOString()
      : undefined;
    const clean = stripUndefined({
      id,
      creatorUid: payload.creator.uid,
      creatorName: (payload.creator.artistName || payload.creator.displayName || 'Créateur').slice(0, 120),
      creatorEmail: (payload.creator.email || '').slice(0, 180),
      typeId: payload.certType.id,
      typeName: payload.certType.name.slice(0, 100),
      symbol: payload.certType.symbol.slice(0, 12),
      color: payload.certType.color.slice(0, 24),
      status: 'active',
      reason: payload.reason.slice(0, 400),
      grantedAt: nowIso,
      expiresAt,
      history: [
        {
          action: 'granted',
          at: nowIso,
          byEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
          note: payload.reason.slice(0, 240),
        },
      ],
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'creatorCertifications', id), clean);
    await appendAuditLog({
      action: 'CERTIFICATION_GRANTED',
      targetType: 'certification',
      targetId: id,
      summary: `Certification « ${payload.certType.name} » accordée à ${payload.creator.displayName}.`,
    });
    showToast(`Certification « ${payload.certType.name} » attribuée.`);
  };

  const handleUpdateCertificationStatus = async (
    cert: CreatorCertification,
    action: 'renew' | 'revoke',
    note: string
  ) => {
    if (!user || !isAdmin) return;
    const nowIso = new Date().toISOString();
    const newStatus = action === 'renew' ? 'active' : 'revoked';
    const nextExpires =
      action === 'renew'
        ? new Date(Date.now() + 365 * 86400000).toISOString()
        : cert.expiresAt;
    const nextHistory = [
      ...(cert.history || []).slice(-48),
      {
        action: action === 'renew' ? 'renewed' : 'revoked',
        at: nowIso,
        byEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
        note: (note || (action === 'renew' ? 'Renouvellement validé' : 'Retrait manuel')).slice(0, 240),
      },
    ];
    await updateDoc(
      doc(db, 'creatorCertifications', cert.id),
      stripUndefined({
        status: newStatus,
        ...(nextExpires ? { expiresAt: nextExpires } : {}),
        history: nextHistory,
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: action === 'renew' ? 'CERTIFICATION_RENEWED' : 'CERTIFICATION_REVOKED',
      targetType: 'certification',
      targetId: cert.id,
      summary: `Certification ${cert.typeName} (${cert.creatorName}) → ${newStatus}.`,
    });
    showToast(action === 'renew' ? 'Certification renouvelée.' : 'Certification révoquée.');
  };

  const handleSaveTrophyTemplate = async (tpl: Omit<TrophyTemplate, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = tpl.id || makeSafeId('trophy');
    const clean = stripUndefined({
      ...tpl,
      id,
      name: tpl.name.slice(0, 120),
      description: tpl.description.slice(0, 500),
      category: tpl.category.slice(0, 80),
      criteria: tpl.criteria.slice(0, 500),
      accentColor: tpl.accentColor.slice(0, 24),
      imageUrl: tpl.imageUrl?.trim() || undefined,
      customImageDataUrl:
        tpl.customImageDataUrl && tpl.customImageDataUrl.length <= 200000
          ? tpl.customImageDataUrl
          : undefined,
      validityPeriod: tpl.validityPeriod?.trim() || undefined,
      rewardValueLabel: tpl.rewardValueLabel?.trim() || undefined,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'trophies', id), clean, { merge: true });
    await appendAuditLog({
      action: 'TROPHY_TEMPLATE_SAVED',
      targetType: 'trophy',
      targetId: id,
      summary: `Trophée configuré : ${tpl.name}`,
    });
    showToast('Trophée enregistré.');
  };

  const handleAwardTrophy = async (payload: {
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
  }) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('awd');
    const nowIso = new Date().toISOString();
    const imgUrl = payload.customImageDataUrl || payload.trophy.customImageDataUrl;
    const clean = stripUndefined({
      id,
      trophyId: payload.trophy.id,
      trophyName: payload.trophy.name.slice(0, 120),
      category: payload.trophy.category.slice(0, 80),
      iconStyle: payload.trophy.iconStyle,
      accentColor: payload.trophy.accentColor.slice(0, 24),
      rewardValueLabel: payload.trophy.rewardValueLabel?.trim().slice(0, 160) || undefined,
      customImageDataUrl: imgUrl && imgUrl.length <= 200000 ? imgUrl : undefined,
      catalogCardDataUrl:
        payload.catalogCardDataUrl && payload.catalogCardDataUrl.length <= 250000
          ? payload.catalogCardDataUrl
          : undefined,
      sponsorName: payload.sponsorName?.trim().slice(0, 120) || undefined,
      sponsorLogoDataUrl:
        payload.sponsorLogoDataUrl && payload.sponsorLogoDataUrl.length <= 70000
          ? payload.sponsorLogoDataUrl
          : undefined,
      deliveryStatus: payload.deliveryStatus || 'verified',
      verifiedByAgent: payload.verifiedByAgent?.trim().slice(0, 120) || 'Agent Récompenses Sonora',
      publicShowcase: payload.publicShowcase ?? true,
      creatorUid: payload.creator.uid,
      creatorName: (payload.creator.artistName || payload.creator.displayName || 'Créateur').slice(0, 120),
      creatorEmail: (payload.creator.email || '').slice(0, 180),
      ceremonyId: payload.ceremonyId?.trim() || undefined,
      reason: payload.reason.slice(0, 400),
      awardedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      awardedAt: nowIso,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'creatorTrophies', id), clean);
    // Notify recipient directly (no public discussion thread created)
    const notifId = makeSafeId('ntf');
    await setDoc(doc(db, 'userNotifications', notifId), {
      id: notifId,
      recipientUid: payload.creator.uid,
      kind: 'trophy',
      title: `Nouveau trophée reçu : ${payload.trophy.name.slice(0, 80)}`,
      body: (payload.reason || 'Une distinction officielle a été ajoutée à votre profil.').slice(0, 320),
      isRead: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});
    await appendAuditLog({
      action: payload.deliveryStatus === 'verified' ? 'TROPHY_DELIVERY_VERIFIED' : payload.catalogCardDataUrl ? 'TROPHY_CARD_SENT' : 'TROPHY_AWARDED',
      targetType: payload.deliveryStatus === 'verified' ? 'trophy_delivery' : payload.catalogCardDataUrl ? 'trophy_card' : 'trophy',
      targetId: id,
      summary: `Trophée « ${payload.trophy.name} » livré et vérifié sur le profil de ${payload.creator.displayName}${payload.sponsorName ? ` (sponsor : ${payload.sponsorName})` : ''}.`,
    });
    showToast(`Trophée « ${payload.trophy.name} » livré et vérifié sur le profil.`);
  };

  const handleSaveSocialChart = async (chart: Omit<SocialChart, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = chart.id || makeSafeId('schart');
    const clean = stripUndefined({
      ...chart,
      id,
      title: chart.title.slice(0, 140),
      territoryLabel: chart.territoryLabel.slice(0, 100),
      periodLabel: chart.periodLabel.slice(0, 80),
      validatedByEmail:
        chart.status === 'published' ? (user.email || ADMIN_EMAIL).slice(0, 180) : undefined,
      entries: (chart.entries || []).slice(0, 50),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'socialCharts', id), clean, { merge: true });
    await appendAuditLog({
      action: chart.status === 'published' ? 'SOCIAL_CHART_PUBLISHED' : 'SOCIAL_CHART_SAVED',
      targetType: 'chart',
      targetId: id,
      summary: `Classement « ${chart.title} » (${chart.status === 'published' ? 'publié' : 'proposition'}).`,
    });
    showToast(
      chart.status === 'published' ? 'Classement validé et publié.' : 'Proposition de classement enregistrée.'
    );
  };

  const handleDeleteSocialChart = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'socialCharts', id));
    await appendAuditLog({
      action: 'SOCIAL_CHART_DELETED',
      targetType: 'chart',
      targetId: id,
      summary: `Classement supprimé (${id}).`,
    });
    showToast('Classement supprimé.');
  };

  const handleSaveAwardCeremony = async (
    ceremony: Omit<AwardCeremony, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    const id = ceremony.id || makeSafeId('cer');
    const clean = stripUndefined({
      ...ceremony,
      id,
      title: ceremony.title.slice(0, 140),
      editionLabel: ceremony.editionLabel.slice(0, 80),
      description: ceremony.description.slice(0, 1000),
      rules: ceremony.rules.slice(0, 1500),
      categories: (ceremony.categories || []).slice(0, 20),
      responsibles: (ceremony.responsibles || []).slice(0, 20),
      createdByEmail: (ceremony.createdByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'awardCeremonies', id), clean, { merge: true });
    await appendAuditLog({
      action: 'CEREMONY_SAVED',
      targetType: 'ceremony',
      targetId: id,
      summary: `Cérémonie « ${ceremony.title} » (${ceremony.status}).`,
    });
    showToast('Cérémonie enregistrée.');
  };

  const handleSaveAwardNominee = async (nom: Omit<AwardNominee, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = nom.id || makeSafeId('nom');
    const clean = stripUndefined({
      ...nom,
      id,
      category: nom.category.slice(0, 120),
      creatorName: nom.creatorName.slice(0, 120),
      creatorPhoto: nom.creatorPhoto?.trim() || undefined,
      workTitle: nom.workTitle.slice(0, 140),
      workId: nom.workId?.trim() || undefined,
      publicVotes: Math.max(0, Math.round(nom.publicVotes || 0)),
      viewsSnapshot: Math.max(0, Math.round(nom.viewsSnapshot || 0)),
      likesSnapshot: Math.max(0, Math.round(nom.likesSnapshot || 0)),
      juryScore:
        typeof nom.juryScore === 'number' && !Number.isNaN(nom.juryScore)
          ? Math.max(0, Math.min(100, nom.juryScore))
          : undefined,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'awardNominees', id), clean, { merge: true });
    await appendAuditLog({
      action: 'NOMINEE_SAVED',
      targetType: 'ceremony',
      targetId: id,
      summary: `Nominé « ${nom.creatorName} » (${nom.category}${nom.isWinner ? ' · LAURÉAT' : ''}).`,
    });
    showToast(nom.isWinner ? 'Lauréat confirmé !' : 'Nominé enregistré.');
  };

  const handleSaveNewTalentPick = async (
    pick: Omit<NewTalentPick, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    const id = pick.id || makeSafeId('tal');
    const clean = stripUndefined({
      ...pick,
      id,
      creatorName: pick.creatorName.slice(0, 120),
      creatorEmail: pick.creatorEmail.slice(0, 180),
      trackTitle: pick.trackTitle?.trim().slice(0, 140) || undefined,
      reason: pick.reason.slice(0, 500),
      badgeLabel: pick.badgeLabel.slice(0, 60),
      promoExpiresAt: pick.promoExpiresAt?.trim() || undefined,
      addedByEmail: (pick.addedByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'newTalentPicks', id), clean, { merge: true });
    await appendAuditLog({
      action: 'NEW_TALENT_SAVED',
      targetType: 'talent',
      targetId: id,
      summary: `Nouveau talent mis en lumière : ${pick.creatorName} (${pick.status}).`,
    });
    showToast('Nouveau talent enregistré.');
  };

  const handleDeleteNewTalentPick = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'newTalentPicks', id));
    await appendAuditLog({
      action: 'NEW_TALENT_DELETED',
      targetType: 'talent',
      targetId: id,
      summary: `Nouveau talent retiré (${id}).`,
    });
    showToast('Talent retiré.');
  };

  const handleCastAwardVote = async (nominee: AwardNominee) => {
    if (!user) {
      requireAuth('Connectez-vous pour voter aux Social Media Awards.');
      return;
    }
    const safeCat =
      nominee.category
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '')
        .slice(0, 36) || 'cat';
    const cerPart = nominee.ceremonyId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    const uidPart = user.uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    const voteId = `${cerPart}_${safeCat}_${uidPart}`;

    const alreadyVoted = myAwardVotes.some(
      (v) => v.ceremonyId === nominee.ceremonyId && v.category === nominee.category
    );
    if (alreadyVoted) {
      showToast('Vous avez déjà voté dans cette catégorie.');
      return;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'awardVotes', voteId), {
      id: voteId,
      ceremonyId: nominee.ceremonyId,
      category: nominee.category,
      nomineeId: nominee.id,
      voterUid: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'awardNominees', nominee.id), {
      publicVotes: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    showToast(`Vote enregistré pour ${nominee.creatorName} !`);
  };

  const handleSubmitVotePayment = async (payload: {
    ceremony: AwardCeremony;
    nominee: AwardNominee;
    votesCount: number;
    network: PaymentNetwork;
    senderPhone: string;
    referenceCode: string;
    declaredAmount: number;
    screenshotPreview?: string;
  }) => {
    if (!user) {
      requireAuth('Connectez-vous pour soumettre votre dépôt de vote.');
      return;
    }
    const id = makeSafeId('avp');
    const unitFee = Math.max(0, Math.round(payload.ceremony.voteFee || 0));
    const votesCount = Math.max(1, Math.min(1000, Math.round(payload.votesCount)));
    const expectedAmount = unitFee * votesCount;
    const clean = stripUndefined({
      id,
      ceremonyId: payload.ceremony.id,
      category: payload.nominee.category.slice(0, 120),
      nomineeId: payload.nominee.id,
      nomineeName: payload.nominee.creatorName.slice(0, 120),
      voterUid: user.uid,
      voterEmail: (user.email || '').slice(0, 180),
      voterName: (userProfile?.displayName || user.displayName || 'Votant').slice(0, 120),
      votesCount,
      unitFee,
      expectedAmount,
      declaredAmount: Math.max(0, Math.round(payload.declaredAmount || expectedAmount)),
      networkId: payload.network.id.slice(0, 128),
      networkName: payload.network.name.slice(0, 80),
      recipientNumber: payload.network.accountNumber.slice(0, 60),
      senderPhone: payload.senderPhone.trim().slice(0, 60),
      referenceCode: payload.referenceCode.trim().slice(0, 120),
      screenshotPreview:
        payload.screenshotPreview && payload.screenshotPreview.length <= 200000
          ? payload.screenshotPreview
          : undefined,
      status: 'submitted' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'awardVotePayments', id), clean);
    showToast('Dépôt de vote soumis ! Vos votes seront crédités après validation admin.');
  };

  const handleReviewVotePayment = async (
    payment: AwardVotePayment,
    decision: 'approved' | 'rejected',
    adminNote: string
  ) => {
    if (!user || !isAdmin || payment.status !== 'submitted') return;
    const nowIso = new Date().toISOString();
    const batch = writeBatch(db);
    batch.update(doc(db, 'awardVotePayments', payment.id), {
      status: decision,
      adminNote: adminNote.slice(0, 500),
      reviewedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      reviewedAt: nowIso,
      updatedAt: serverTimestamp(),
    });
    if (decision === 'approved') {
      batch.update(doc(db, 'awardNominees', payment.nomineeId), {
        publicVotes: increment(payment.votesCount),
        paidVotesCount: increment(payment.votesCount),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await appendAuditLog({
      action: decision === 'approved' ? 'VOTE_PAYMENT_APPROVED' : 'VOTE_PAYMENT_REJECTED',
      targetType: 'vote_payment',
      targetId: payment.id,
      summary: `Dépôt vote ${decision === 'approved' ? 'approuvé' : 'refusé'} : ${payment.votesCount} vote(s) pour ${payment.nomineeName} (Réf ${payment.referenceCode}).`,
    });
    showToast(
      decision === 'approved'
        ? `${payment.votesCount} vote(s) validé(s) et crédité(s) à ${payment.nomineeName} !`
        : 'Dépôt de vote refusé.'
    );
  };

  const handleRenewCeremonyCandidates = async (ceremony: AwardCeremony) => {
    if (!user || !isAdmin) return;
    const nextRound = Math.max(1, (ceremony.roundNumber || 1) + 1);
    const nomList = awardNominees.filter((n) => n.ceremonyId === ceremony.id);
    const batch = writeBatch(db);
    batch.set(
      doc(db, 'awardCeremonies', ceremony.id),
      stripUndefined({
        ...ceremony,
        roundNumber: nextRound,
        status: 'nominations' as const,
        publishedForShare: false,
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    for (const nom of nomList) {
      batch.update(doc(db, 'awardNominees', nom.id), {
        publicVotes: 0,
        paidVotesCount: 0,
        finalRank: 1,
        estimatedRewardAmount: 0,
        isWinner: false,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    await appendAuditLog({
      action: 'CEREMONY_RENEWED',
      targetType: 'ceremony',
      targetId: ceremony.id,
      summary: `Session #${nextRound} lancée pour « ${ceremony.title} » (compteurs réinitialisés, trophées archivés conservés).`,
    });
    showToast(`Nouvelle édition #${nextRound} prête — les trophées précédents restent archivés.`);
  };

  /* ---------- HANDLERS DES 12 ORGANISATIONS SUPPLÉMENTAIRES (13–24) ---------- */

  const handleSaveOrgSettings = async (settings: OrgSettings) => {
    if (!user || !isAdmin) return;
    await setDoc(
      doc(db, 'appConfig', 'orgSettings'),
      stripUndefined({ ...settings, updatedAt: serverTimestamp() }),
      { merge: true }
    );
    await appendAuditLog({
      action: 'ORG_SETTINGS_SAVED',
      targetType: 'org_settings',
      targetId: 'orgSettings',
      summary: 'Paramètres globaux des 12 organisations mis à jour.',
    });
    void notifyAiAgentsOfChange(
      'support',
      `Paramètres des 12 organisations appliqués (SLA support ${settings.supportSlaHours}h).`
    );
    showToast('Paramètres des 12 organisations enregistrés.');
  };

  const handleSendOrgNotification = async (payload: {
    userUid: string;
    orgKey: OrgNotification['orgKey'];
    title: string;
    body: string;
  }) => {
    if (!user || !isAdmin) return;
    const id = makeSafeId('notif');
    await setDoc(doc(db, 'orgNotifications', id), {
      id,
      userUid: payload.userUid,
      orgKey: payload.orgKey,
      title: payload.title.slice(0, 140),
      body: payload.body.slice(0, 600),
      isRead: false,
      createdAt: serverTimestamp(),
    });
    showToast('Notification envoyée.');
  };

  const handleMarkNotificationRead = async (notifId: string) => {
    if (!user) return;
    await updateDoc(doc(db, 'orgNotifications', notifId), { isRead: true }).catch(() => {});
  };

  const handleCreateCommunity = async (payload: {
    name: string;
    description: string;
    category: string;
    territory: string;
    visibility: 'public' | 'private';
    loyalBadgeLabel: string;
  }) => {
    if (!user) return;
    const id = makeSafeId('comm');
    const creatorName = (userProfile?.artistName || userProfile?.displayName || user.displayName || 'Créateur').slice(0, 120);
    await setDoc(doc(db, 'communities', id), {
      id,
      name: payload.name.slice(0, 120),
      description: payload.description.slice(0, 800),
      category: payload.category.slice(0, 60),
      territory: payload.territory.slice(0, 100),
      visibility: payload.visibility,
      creatorUid: user.uid,
      creatorName,
      managerUids: [user.uid],
      memberUids: [user.uid],
      pendingMemberUids: [],
      loyalBadgeLabel: payload.loyalBadgeLabel.slice(0, 60),
      events: [],
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    showToast('Communauté créée avec succès.');
  };

  const handleJoinCommunity = async (community: Community) => {
    if (!user) return;
    if (community.visibility === 'public') {
      const next = Array.from(new Set([...community.memberUids, user.uid])).slice(0, 500);
      await updateDoc(doc(db, 'communities', community.id), {
        memberUids: next,
        updatedAt: serverTimestamp(),
      });
      showToast(`Vous avez rejoint « ${community.name} ».`);
    } else {
      const next = Array.from(new Set([...community.pendingMemberUids, user.uid])).slice(0, 200);
      await updateDoc(doc(db, 'communities', community.id), {
        pendingMemberUids: next,
        updatedAt: serverTimestamp(),
      });
      showToast('Demande d’adhésion transmise aux responsables.');
    }
  };

  const handleUpdateCommunity = async (id: string, patch: Partial<Community>) => {
    if (!user || !isAdmin) return;
    await updateDoc(
      doc(db, 'communities', id),
      stripUndefined({ ...patch, updatedAt: serverTimestamp() })
    );
    showToast('Communauté mise à jour.');
  };

  const handleDeleteCommunity = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'communities', id));
    await appendAuditLog({
      action: 'COMMUNITY_DELETED',
      targetType: 'community',
      targetId: id,
      summary: `Communauté supprimée (${id}).`,
    });
    showToast('Communauté supprimée.');
  };

  const handleCreateCommunityPost = async (payload: {
    communityId: string;
    body: string;
    membersOnly: boolean;
  }) => {
    if (!user) return;
    const id = makeSafeId('cpost');
    await setDoc(doc(db, 'communityPosts', id), {
      id,
      communityId: payload.communityId,
      authorUid: user.uid,
      authorName: (userProfile?.artistName || userProfile?.displayName || 'Membre').slice(0, 120),
      body: payload.body.slice(0, 1500),
      membersOnly: payload.membersOnly,
      likesCount: 0,
      createdAt: serverTimestamp(),
    });
  };

  const handleLikeCommunityPost = async (post: CommunityPost) => {
    if (!user) return;
    await updateDoc(doc(db, 'communityPosts', post.id), {
      likesCount: increment(1),
    }).catch(() => {});
  };

  const handleSaveFestival = async (festival: Omit<CreatorFestival, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = festival.id || makeSafeId('fest');
    await setDoc(
      doc(db, 'festivals', id),
      stripUndefined({
        ...festival,
        id,
        title: festival.title.slice(0, 140),
        territoryLabel: festival.territoryLabel.slice(0, 100),
        editionLabel: festival.editionLabel.slice(0, 80),
        description: festival.description.slice(0, 1000),
        locationLabel: festival.locationLabel.slice(0, 120),
        createdByEmail: (festival.createdByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    await appendAuditLog({
      action: 'FESTIVAL_SAVED',
      targetType: 'festival',
      targetId: id,
      summary: `Festival enregistré : ${festival.title}`,
    });
    showToast('Festival enregistré.');
  };

  const handleDeleteFestival = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'festivals', id));
    showToast('Festival supprimé.');
  };

  const handleSaveAmbassador = async (amb: Omit<AmbassadorProfile, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = amb.id || makeSafeId('amb');
    await setDoc(
      doc(db, 'ambassadors', id),
      stripUndefined({
        ...amb,
        id,
        displayName: amb.displayName.slice(0, 120),
        email: amb.email.slice(0, 180),
        territory: amb.territory.slice(0, 100),
        contractSummary: amb.contractSummary.slice(0, 1000),
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    await appendAuditLog({
      action: 'AMBASSADOR_SAVED',
      targetType: 'ambassador',
      targetId: id,
      summary: `Ambassadeur mis à jour : ${amb.displayName} (${amb.status})`,
    });
    showToast('Profil ambassadeur enregistré.');
  };

  const handleSubmitAmbassadorMission = async (amb: AmbassadorProfile, missionId: string) => {
    if (!user) return;
    const nextMissions = amb.missions.map((m) =>
      m.id === missionId ? { ...m, status: 'submitted' as const } : m
    );
    await updateDoc(doc(db, 'ambassadors', amb.id), {
      missions: nextMissions,
      updatedAt: serverTimestamp(),
    });
    showToast('Mission soumise pour vérification.');
  };

  const handleCreateCollaboration = async (payload: {
    title: string;
    description: string;
    format: CreatorCollaboration['format'];
    category: string;
    targetName?: string;
    scheduledDate?: string;
  }) => {
    if (!user) return;
    const id = makeSafeId('collab');
    await setDoc(
      doc(db, 'collaborations', id),
      stripUndefined({
        id,
        title: payload.title.slice(0, 140),
        description: payload.description.slice(0, 1000),
        format: payload.format,
        category: payload.category.slice(0, 60),
        initiatorUid: user.uid,
        initiatorName: (userProfile?.artistName || userProfile?.displayName || 'Créateur').slice(0, 120),
        targetName: payload.targetName?.slice(0, 120) || undefined,
        participantUids: [user.uid],
        scheduledDate: payload.scheduledDate || undefined,
        status: 'open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    showToast('Demande de collaboration publiée.');
  };

  const handleJoinCollaboration = async (collab: CreatorCollaboration) => {
    if (!user) return;
    const next = Array.from(new Set([...collab.participantUids, user.uid])).slice(0, 30);
    await updateDoc(doc(db, 'collaborations', collab.id), {
      participantUids: next,
      status: 'requested',
      updatedAt: serverTimestamp(),
    });
    showToast('Demande de collaboration envoyée !');
  };

  const handleDeleteCollaboration = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'collaborations', id));
    showToast('Collaboration supprimée.');
  };

  const handleCreateBrandPartnership = async (payload: {
    creatorUid: string;
    creatorName: string;
    offerTitle: string;
    budgetAmount: number;
    deliverables: string;
  }) => {
    if (!user) return;
    const id = makeSafeId('bp');
    await setDoc(doc(db, 'brandPartnerships', id), {
      id,
      brandUid: user.uid,
      brandName: (myAdvertiserProfile?.companyName || userProfile?.displayName || 'Marque').slice(0, 120),
      creatorUid: payload.creatorUid,
      creatorName: payload.creatorName.slice(0, 120),
      offerTitle: payload.offerTitle.slice(0, 140),
      budgetAmount: Math.max(0, payload.budgetAmount),
      deliverables: payload.deliverables.slice(0, 800),
      status: 'pending_admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    showToast('Proposition transmise pour validation administrative.');
  };

  const handleUpdateBrandPartnership = async (
    proposal: BrandPartnershipProposal,
    status: BrandPartnershipProposal['status'],
    adminNote: string
  ) => {
    if (!user || !isAdmin) return;
    await updateDoc(doc(db, 'brandPartnerships', proposal.id), {
      status,
      adminNote: adminNote.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'PARTNERSHIP_REVIEWED',
      targetType: 'partnership',
      targetId: proposal.id,
      summary: `Partenariat « ${proposal.offerTitle} » → ${status}.`,
    });
    showToast('Partenariat mis à jour.');
  };

  const handleRespondBrandPartnership = async (
    proposal: BrandPartnershipProposal,
    decision: 'accepted_creator' | 'rejected'
  ) => {
    if (!user) return;
    await updateDoc(doc(db, 'brandPartnerships', proposal.id), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
    showToast(decision === 'accepted_creator' ? 'Partenariat accepté !' : 'Partenariat refusé.');
  };

  const handleSaveAcademyCourse = async (course: Omit<AcademyCourse, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = course.id || makeSafeId('course');
    await setDoc(
      doc(db, 'academyCourses', id),
      stripUndefined({
        ...course,
        id,
        title: course.title.slice(0, 140),
        description: course.description.slice(0, 1000),
        certificateTitle: course.certificateTitle.slice(0, 120),
        videoUrl: course.videoUrl?.trim() || undefined,
        resourceUrl: course.resourceUrl?.trim() || undefined,
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    showToast('Cours enregistré dans l’Académie.');
  };

  const handleDeleteAcademyCourse = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'academyCourses', id));
    showToast('Cours supprimé.');
  };

  const handleCompleteAcademyCourse = async (course: AcademyCourse) => {
    if (!user) return;
    const certId = `${course.id.slice(0, 50)}_${user.uid.slice(0, 50)}`;
    await setDoc(doc(db, 'academyCertificates', certId), {
      id: certId,
      courseId: course.id,
      courseTitle: course.title.slice(0, 140),
      certificateTitle: course.certificateTitle.slice(0, 120),
      userUid: user.uid,
      userName: (userProfile?.artistName || userProfile?.displayName || 'Créateur').slice(0, 120),
      issuedAt: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
    showToast(`Félicitations ! ${course.certificateTitle} obtenu.`);
  };

  const handleSubmitRecordClaim = async (payload: {
    type: CreatorRecord['type'];
    title: string;
    metricValueLabel: string;
    territory: string;
    periodLabel: string;
    evidenceNote: string;
  }) => {
    if (!user) return;
    const id = makeSafeId('rec');
    await setDoc(doc(db, 'creatorRecords', id), {
      id,
      type: payload.type,
      title: payload.title.slice(0, 140),
      metricValueLabel: payload.metricValueLabel.slice(0, 80),
      creatorUid: user.uid,
      creatorName: (userProfile?.artistName || userProfile?.displayName || 'Créateur').slice(0, 120),
      territory: payload.territory.slice(0, 100),
      periodLabel: payload.periodLabel.slice(0, 80),
      evidenceNote: payload.evidenceNote.slice(0, 600),
      status: 'pending_verification',
      updatedAt: serverTimestamp(),
    });
    showToast('Record soumis pour vérification officielle.');
  };

  const handleReviewRecord = async (record: CreatorRecord, status: 'verified' | 'rejected') => {
    if (!user || !isAdmin) return;
    await updateDoc(
      doc(db, 'creatorRecords', record.id),
      stripUndefined({
        status,
        verifiedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
        verifiedAt: status === 'verified' ? new Date().toISOString() : undefined,
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: status === 'verified' ? 'RECORD_VERIFIED' : 'RECORD_REJECTED',
      targetType: 'record',
      targetId: record.id,
      summary: `Record « ${record.title} » → ${status}.`,
    });
    showToast(status === 'verified' ? 'Record vérifié et publié !' : 'Record refusé.');
  };

  const handleSaveChallenge = async (challenge: Omit<CreatorChallenge, 'updatedAt'>) => {
    if (!user || !isAdmin) return;
    const id = challenge.id || makeSafeId('ch');
    await setDoc(
      doc(db, 'challenges', id),
      stripUndefined({
        ...challenge,
        id,
        title: challenge.title.slice(0, 140),
        category: challenge.category.slice(0, 60),
        description: challenge.description.slice(0, 1000),
        rules: challenge.rules.slice(0, 1500),
        sponsorName: challenge.sponsorName?.trim() || undefined,
        territory: challenge.territory.slice(0, 100),
        rewardLabel: challenge.rewardLabel.slice(0, 160),
        createdByEmail: (challenge.createdByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
        updatedAt: serverTimestamp(),
      }),
      { merge: true }
    );
    showToast('Défi enregistré.');
  };

  const handleDeleteChallenge = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'challenges', id));
    showToast('Défi supprimé.');
  };

  const handleSubmitChallengeEntry = async (payload: {
    challengeId: string;
    workTitle: string;
    workUrl?: string;
    description?: string;
  }) => {
    if (!user) return;
    const id = makeSafeId('cent');
    await setDoc(
      doc(db, 'challengeEntries', id),
      stripUndefined({
        id,
        challengeId: payload.challengeId,
        creatorUid: user.uid,
        creatorName: (userProfile?.artistName || userProfile?.displayName || 'Créateur').slice(0, 120),
        workTitle: payload.workTitle.slice(0, 140),
        workUrl: payload.workUrl?.trim() || undefined,
        description: payload.description?.slice(0, 600) || undefined,
        moderationStatus: orgSettings.challengesRequireModeration ? 'pending' : 'approved',
        isFinalist: false,
        isWinner: false,
        publicVotes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    showToast('Participation enregistrée !');
  };

  const handleUpdateChallengeEntry = async (
    entry: ChallengeEntry,
    patch: Partial<ChallengeEntry>
  ) => {
    if (!user || !isAdmin) return;
    await updateDoc(
      doc(db, 'challengeEntries', entry.id),
      stripUndefined({ ...patch, updatedAt: serverTimestamp() })
    );
    showToast('Participation mise à jour.');
  };

  const handleVoteChallengeEntry = async (entry: ChallengeEntry) => {
    if (!user) return;
    const voteId = `${entry.challengeId.slice(0, 48)}_${user.uid.slice(0, 48)}`;
    const already = myChallengeVotes.some((v) => v.challengeId === entry.challengeId);
    if (already) {
      showToast('Vous avez déjà voté dans ce défi.');
      return;
    }
    const batch = writeBatch(db);
    batch.set(doc(db, 'challengeVotes', voteId), {
      id: voteId,
      challengeId: entry.challengeId,
      entryId: entry.id,
      voterUid: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'challengeEntries', entry.id), {
      publicVotes: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    showToast('Vote enregistré !');
  };

  const handleCreateSupportTicket = async (payload: {
    category: SupportTicketCategory;
    subject: string;
    description: string;
    relatedRef?: string;
    priority: 'normal' | 'high' | 'urgent';
  }) => {
    if (!user) return;
    const id = makeSafeId('tkt');
    await setDoc(
      doc(db, 'supportTickets', id),
      stripUndefined({
        id,
        userUid: user.uid,
        userName: (userProfile?.displayName || user.displayName || 'Utilisateur').slice(0, 120),
        userEmail: (user.email || '').slice(0, 180),
        category: payload.category,
        subject: payload.subject.slice(0, 160),
        description: payload.description.slice(0, 1500),
        relatedRef: payload.relatedRef?.slice(0, 120) || undefined,
        priority: payload.priority,
        status: 'NEW',
        replies: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    showToast('Demande d’assistance transmise à l’équipe Sonora.');
  };

  const handleReplySupportTicket = async (ticket: SupportTicket, body: string) => {
    if (!user) return;
    const nextReplies = [
      ...(ticket.replies || []).slice(-98),
      {
        senderRole: isAdmin ? ('admin' as const) : ('user' as const),
        senderName: (userProfile?.displayName || user.displayName || 'Utilisateur').slice(0, 80),
        body: body.slice(0, 800),
        at: new Date().toISOString(),
      },
    ];
    await updateDoc(doc(db, 'supportTickets', ticket.id), {
      replies: nextReplies,
      updatedAt: serverTimestamp(),
    });
    showToast('Réponse ajoutée au ticket.');
  };

  const handleUpdateSupportTicket = async (
    ticket: SupportTicket,
    status: SupportTicketStatus,
    replyBody?: string
  ) => {
    if (!user || !isAdmin) return;
    const nextReplies = replyBody?.trim()
      ? [
          ...(ticket.replies || []).slice(-98),
          {
            senderRole: 'admin' as const,
            senderName: (userProfile?.displayName || 'Équipe Sonora').slice(0, 80),
            body: replyBody.trim().slice(0, 800),
            at: new Date().toISOString(),
          },
        ]
      : ticket.replies || [];
    await updateDoc(doc(db, 'supportTickets', ticket.id), {
      status,
      assignedEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      replies: nextReplies,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SUPPORT_TICKET_UPDATED',
      targetType: 'support',
      targetId: ticket.id,
      summary: `Ticket « ${ticket.subject} » → ${status}.`,
    });
    showToast(`Ticket mis à jour (${status}).`);
  };

  // ---------- PROFILE PHOTO (7-DAY COOLDOWN) & SON-MESSAGING-004 HANDLERS ----------
  const handleUpdateProfilePhoto = async (photoDataUrl: string) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), {
      photoDataUrl,
      photoUpdatedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  };

  const handleSaveArtistMessagingSettings = async (
    acceptFrom: ArtistMessagingSettings['acceptFrom'],
    autoReply: string
  ) => {
    if (!user) return;
    const clean = stripUndefined({
      artistUid: user.uid,
      artistName: (userProfile?.artistName || userProfile?.displayName || 'Créateur Sonora').slice(0, 120),
      acceptFrom,
      autoReply: autoReply.trim().slice(0, 240) || undefined,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'artistMessagingSettings', user.uid), clean);
  };

  const handleCreateConversation = async (
    targetUid: string,
    targetName: string,
    type: 'direct' | 'artist',
    firstMessage: string
  ): Promise<string | null> => {
    if (!user) {
      requireAuth('Connectez-vous pour démarrer une conversation.');
      return null;
    }
    const cleanText = firstMessage.trim().slice(0, 2000);
    if (!cleanText || !targetUid || targetUid === user.uid) return null;

    const existingConv = conversations.find(
      (c) =>
        c.type !== 'support' &&
        c.participants.length === 2 &&
        c.participants.includes(user.uid) &&
        c.participants.includes(targetUid)
    );
    if (existingConv) {
      await handleSendChatMessage(existingConv, cleanText);
      return existingConv.id;
    }

    const convId = makeSafeId('cnv');
    const msgId = makeSafeId('msg');
    const myName = (userProfile?.artistName || userProfile?.displayName || user.displayName || 'Membre Sonora').slice(0, 120);
    const participants = [user.uid, targetUid].sort();
    const convDoc = {
      id: convId,
      participants,
      participantNames: {
        [user.uid]: myName,
        [targetUid]: targetName.slice(0, 120),
      },
      type,
      conversationStatus: 'active' as const,
      lastMessagePreview: cleanText.slice(0, 220),
      lastSenderId: user.uid,
      unreadBy: {
        [user.uid]: 0,
        [targetUid]: 1,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'conversations', convId), convDoc);
    await setDoc(doc(db, 'chatMessages', msgId), {
      id: msgId,
      conversationId: convId,
      participants,
      senderId: user.uid,
      senderName: myName,
      messageContent: cleanText,
      messageStatus: 'sent',
      conversationStatus: 'active',
      createdAt: serverTimestamp(),
    });
    const notifId = makeSafeId('ntf');
    await setDoc(doc(db, 'userNotifications', notifId), {
      id: notifId,
      recipientUid: targetUid,
      kind: 'message',
      title: `Nouveau message de ${myName}`,
      body: cleanText.slice(0, 200),
      conversationId: convId,
      isRead: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});
    showToast(`Conversation ouverte avec ${targetName}.`);
    return convId;
  };

  const handleSendChatMessage = async (conversation: ConversationRecord, content: string) => {
    if (!user) return;
    const cleanText = content.trim().slice(0, 2000);
    if (!cleanText) return;
    const msgId = makeSafeId('msg');
    const myName = (userProfile?.artistName || userProfile?.displayName || user.displayName || 'Membre Sonora').slice(0, 120);
    const nextUnread: Record<string, number> = { ...(conversation.unreadBy || {}) };
    nextUnread[user.uid] = 0;
    conversation.participants.forEach((uid) => {
      if (uid !== user.uid) {
        nextUnread[uid] = (nextUnread[uid] || 0) + 1;
      }
    });
    await setDoc(doc(db, 'chatMessages', msgId), {
      id: msgId,
      conversationId: conversation.id,
      participants: conversation.participants,
      senderId: user.uid,
      senderName: myName,
      messageContent: cleanText,
      messageStatus: 'sent',
      conversationStatus: conversation.conversationStatus || 'active',
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'conversations', conversation.id), {
      lastMessagePreview: cleanText.slice(0, 220),
      lastSenderId: user.uid,
      unreadBy: nextUnread,
      updatedAt: serverTimestamp(),
    });
    const others = conversation.participants.filter((uid) => uid !== user.uid);
    for (const recipientUid of others) {
      const notifId = makeSafeId('ntf');
      await setDoc(doc(db, 'userNotifications', notifId), {
        id: notifId,
        recipientUid,
        kind: 'message',
        title: `Message de ${myName}`,
        body: cleanText.slice(0, 200),
        conversationId: conversation.id,
        isRead: false,
        createdAt: serverTimestamp(),
      }).catch(() => {});
    }
  };

  const handleMarkConversationRead = async (conversation: ConversationRecord) => {
    if (!user) return;
    const curUnread = conversation.unreadBy?.[user.uid] || 0;
    if (curUnread > 0) {
      await updateDoc(doc(db, 'conversations', conversation.id), {
        unreadBy: {
          ...(conversation.unreadBy || {}),
          [user.uid]: 0,
        },
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    const nowIso = new Date().toISOString();
    const unreadIncoming = chatMessages.filter(
      (m) => m.conversationId === conversation.id && m.senderId !== user.uid && m.messageStatus !== 'read'
    );
    for (const m of unreadIncoming.slice(-20)) {
      await updateDoc(doc(db, 'chatMessages', m.id), {
        readAt: nowIso,
        messageStatus: 'read',
      }).catch(() => {});
    }
  };

  const handleReportConversation = async (
    conversationId: string,
    reason: string,
    messageId?: string,
    reportedUid?: string
  ) => {
    if (!user) return;
    const reportId = makeSafeId('mrp');
    const cleanReason = reason.trim().slice(0, 600);
    if (cleanReason.length < 3) {
      showToast('Précisez brièvement le motif du signalement.');
      return;
    }
    await setDoc(
      doc(db, 'messageReports', reportId),
      stripUndefined({
        id: reportId,
        conversationId,
        messageId: messageId || undefined,
        reportedUid: reportedUid || undefined,
        reporterUid: user.uid,
        reporterName: (userProfile?.displayName || user.displayName || 'Membre').slice(0, 120),
        reason: cleanReason,
        status: 'NEW',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await updateDoc(doc(db, 'conversations', conversationId), {
      conversationStatus: 'reported',
      updatedAt: serverTimestamp(),
    }).catch(() => {});
    const targetMsgs = chatMessages.filter((m) => m.conversationId === conversationId);
    for (const m of targetMsgs.slice(-40)) {
      await updateDoc(doc(db, 'chatMessages', m.id), {
        conversationStatus: 'reported',
        ...(messageId && m.id === messageId ? { messageStatus: 'reported' } : {}),
      }).catch(() => {});
    }
    showToast('Signalement transmis à l’équipe de modération.');
  };

  const handleBlockUser = async (blockedUid: string, blockedName: string) => {
    if (!user || !blockedUid || blockedUid === user.uid) return;
    const id = `${user.uid}_${blockedUid}`;
    await setDoc(doc(db, 'userBlocks', id), {
      id,
      blockerUid: user.uid,
      blockedUid,
      blockedName: blockedName.slice(0, 120),
      createdAt: serverTimestamp(),
    });
    showToast(`${blockedName} a été bloqué(e).`);
  };

  const handleUnblockUser = async (blockedUid: string) => {
    if (!user || !blockedUid) return;
    const id = `${user.uid}_${blockedUid}`;
    await deleteDoc(doc(db, 'userBlocks', id));
    showToast('Utilisateur débloqué.');
  };

  const handleMarkUserNotificationRead = async (notifId: string) => {
    if (!user) return;
    await updateDoc(doc(db, 'userNotifications', notifId), {
      isRead: true,
    }).catch(() => {});
  };

  const handleAdminUpdateSupportTicket = async (
    ticket: SupportTicket,
    patch: Partial<SupportTicket>,
    auditSummary: string
  ) => {
    if (!user || !isAdmin) return;
    const cleanPatch = stripUndefined({
      ...patch,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'supportTickets', ticket.id), cleanPatch);
    await appendAuditLog({
      action: 'SUPPORT_TICKET_UPDATED',
      targetType: 'support',
      targetId: ticket.id,
      summary: auditSummary.slice(0, 260),
    });
    showToast('Demande support mise à jour.');
  };

  const handleAdminReplySupportTicket = async (ticket: SupportTicket, body: string) => {
    if (!user || !isAdmin) return;
    const cleanBody = body.trim().slice(0, 800);
    if (!cleanBody) return;
    const nextReplies = [
      ...(ticket.replies || []).slice(-98),
      {
        senderRole: 'admin' as const,
        senderName: 'Support Sonora',
        body: cleanBody,
        at: new Date().toISOString(),
      },
    ];
    await updateDoc(doc(db, 'supportTickets', ticket.id), {
      replies: nextReplies,
      status: ticket.status === 'NEW' || ticket.status === 'open' ? 'IN_PROGRESS' : ticket.status,
      updatedAt: serverTimestamp(),
    });
    const notifId = makeSafeId('ntf');
    await setDoc(doc(db, 'userNotifications', notifId), {
      id: notifId,
      recipientUid: ticket.userUid,
      kind: 'support',
      title: `Réponse du support Sonora`,
      body: cleanBody.slice(0, 220),
      isRead: false,
      createdAt: serverTimestamp(),
    }).catch(() => {});
    await appendAuditLog({
      action: 'SUPPORT_TICKET_REPLIED',
      targetType: 'support',
      targetId: ticket.id,
      summary: `Réponse envoyée sur « ${ticket.subject} ».`,
    });
    showToast('Réponse envoyée à l’utilisateur.');
  };

  const handleAdminAddSupportInternalNote = async (ticket: SupportTicket, note: string) => {
    if (!user || !isAdmin) return;
    const cleanNote = note.trim().slice(0, 800);
    if (!cleanNote) return;
    const entry: SupportInternalNote = {
      authorEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      note: cleanNote,
      at: new Date().toISOString(),
    };
    await updateDoc(doc(db, 'supportTickets', ticket.id), {
      internalNotes: [...(ticket.internalNotes || []).slice(-49), entry],
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SUPPORT_INTERNAL_NOTE_ADDED',
      targetType: 'support',
      targetId: ticket.id,
      summary: `Note interne ajoutée sur « ${ticket.subject} ».`,
    });
    showToast('Note interne enregistrée (invisible pour l’utilisateur).');
  };

  const handleAuditOpenReportedConversation = async (convId: string, reportId: string) => {
    if (!user || !isAdmin) return;
    await appendAuditLog({
      action: 'OPEN_REPORTED_CONV',
      targetType: 'conversation',
      targetId: convId,
      summary: `Consultation auditée de la conversation signalée ${convId} (signalement ${reportId}).`,
    });
  };

  const handleUpdateMessageReportStatus = async (
    report: MessageReportRecord,
    status: MessageReportRecord['status'],
    adminNote: string
  ) => {
    if (!user || !isAdmin) return;
    await updateDoc(
      doc(db, 'messageReports', report.id),
      stripUndefined({
        status,
        adminNote: adminNote.trim().slice(0, 500) || undefined,
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: 'MESSAGE_REPORT_UPDATED',
      targetType: 'message_report',
      targetId: report.id,
      summary: `Signalement ${report.id} → ${status}.`,
    });
    showToast(`Signalement mis à jour (${status}).`);
  };

  // ---------- IA SUPRÊME, CATALOGUE PRIVÉ & AGENT SECRET VOCAL (ADMIN ONLY) ----------
  const handleSaveSupremeFeature = async (
    item: Omit<SupremeFeatureRequest, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    await setDoc(
      doc(db, 'supremeFeatureRequests', item.id),
      stripUndefined({
        ...item,
        createdByEmail: (item.createdByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: 'SUPREME_FEATURE_SAVED',
      targetType: 'supreme_ai',
      targetId: item.id,
      summary: `Fiche catalogue privé : « ${item.title} ».`,
    }).catch(() => {});
  };

  const handleUpdateSupremeFeatureStatus = async (
    item: SupremeFeatureRequest,
    status: SupremeFeatureStatus,
    executionResult?: string
  ) => {
    if (!user || !isAdmin) return;
    await updateDoc(
      doc(db, 'supremeFeatureRequests', item.id),
      stripUndefined({
        status,
        executedAt: status === 'EXECUTED' ? new Date().toISOString() : item.executedAt,
        executionResult: executionResult?.slice(0, 500) || item.executionResult,
        updatedAt: serverTimestamp(),
      })
    );
    await appendAuditLog({
      action: `SUPREME_FEATURE_${status}`,
      targetType: 'supreme_ai',
      targetId: item.id,
      summary: `Catalogue privé « ${item.title} » → ${status}.`,
    }).catch(() => {});
  };

  const handleDeleteSupremeFeature = async (id: string) => {
    if (!user || !isAdmin) return;
    await deleteDoc(doc(db, 'supremeFeatureRequests', id));
    showToast('Fiche retirée du catalogue privé.');
  };

  const handleSaveVoiceAgentConfig = async (
    cfg: Omit<SecretVoiceAgentConfig, 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    await setDoc(doc(db, 'secretVoiceAgentConfig', 'default'), {
      id: 'default',
      name: cfg.name.trim().slice(0, 60) || 'Zola',
      codename: cfg.codename.trim().slice(0, 40) || 'SENTINELLE-01',
      role: cfg.role.trim().slice(0, 180),
      voice: cfg.voice,
      voiceStyle: cfg.voiceStyle.trim().slice(0, 160),
      instructions: cfg.instructions.trim().slice(0, 1000),
      updatedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SECRET_VOICE_AGENT_UPDATED',
      targetType: 'agent_order',
      targetId: 'default',
      summary: `Agent secret vocal mis à jour : ${cfg.name} (${cfg.codename}).`,
    }).catch(() => {});
  };

  const handleSaveAgentOrder = async (
    order: Omit<AgentOrderRecord, 'createdAt' | 'updatedAt'>
  ) => {
    if (!user || !isAdmin) return;
    await setDoc(
      doc(db, 'agentOrders', order.id),
      stripUndefined({
        ...order,
        issuedByEmail: (order.issuedByEmail || user.email || ADMIN_EMAIL).slice(0, 180),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  };

  const handleExecuteSupremeAction = async (payload: {
    actionType: SupremeAiActionType;
    actionSummary?: string;
    actionPayload?: SupremeActionPayload;
    eventPlan?: SupremeEventPlan;
    sourceLabel: string;
  }): Promise<string> => {
    if (!user || !isAdmin) {
      throw new Error('Action réservée à l’administration.');
    }
    const p = payload.actionPayload || {};

    if (payload.actionType === 'create_event') {
      const ev = payload.eventPlan || {};
      const festId = makeSafeId('fest');
      const title = (ev.title || p.title || 'Événement Spécial Sonora').slice(0, 140);
      await handleSaveFestival({
        id: festId,
        title,
        scope: 'african',
        territoryLabel: (ev.country || 'Afrique & Diaspora').slice(0, 100),
        editionLabel: (ev.dateLabel || 'Édition 2026').slice(0, 80),
        description: (
          ev.description ||
          p.description ||
          'Événement officiel programmé avec le centre IA Sonora.'
        ).slice(0, 1000),
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        locationLabel: [ev.city, ev.country].filter(Boolean).join(', ') || 'En ligne sur Sonora',
        invitedCreatorNames: [],
        competitions: (ev.checklist || ['Sélection officielle', 'Vote public']).slice(0, 10),
        distinctions: ev.prizes ? [ev.prizes.slice(0, 120)] : ['Trophée Sonora d’Or'],
        status: 'upcoming',
        createdByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      });
      return `Événement « ${title} » créé et publié dans Sonora.`;
    }

    if (payload.actionType === 'create_announcement' || payload.actionType === 'send_global_notification') {
      const title = (p.title || payload.actionSummary || 'Annonce officielle Sonora').slice(0, 140);
      const body = (p.body || payload.actionSummary || 'Nouvelle information officielle sur Sonora.').slice(0, 1500);
      await handleSaveBroadcast({
        title,
        body,
        audience: 'all',
        status: 'sent',
        recipientCount: allUsers.length,
      });
      return `Annonce globale « ${title} » publiée et diffusée.`;
    }

    if (payload.actionType === 'update_currency') {
      const nextName = (p.currencyName || paymentConfig.currencyName || 'ECO').trim().slice(0, 40);
      const nextSymbol = (p.currencySymbol || nextName).trim().slice(0, 16);
      await handleSavePaymentConfig({
        ...paymentConfig,
        currencyName: nextName,
        currencySymbol: nextSymbol,
      });
      return `Devise globale mise à jour en temps réel : ${nextName} (${nextSymbol}).`;
    }

    if (payload.actionType === 'create_ai_agent') {
      const id = makeSafeId('agt');
      const name = (p.name || 'Agent Exécutif Sonora').slice(0, 100);
      const rawDomain = String(p.domain || '').toLowerCase();
      const domainAliases: Record<string, AiCatalogDomain> = {
        branding: 'ui_brand',
        ui_brand: 'ui_brand',
        catalogs: 'media',
        charts: 'media',
        publications: 'media',
        live: 'media',
        media: 'media',
        economy: 'economy',
        plans: 'plans',
        awards: 'awards',
        ads: 'ads',
        messaging: 'support',
        support: 'support',
        moderation: 'moderation',
      };
      const domain: AiCatalogDomain = domainAliases[rawDomain] ?? 'support';
      await handleSaveAiCatalogAgent(
        {
          id,
          name,
          roleTitle: (p.mission || 'Agent autonome créé par ordre vocal').slice(0, 120),
          description: (p.mission || 'Agent déployé en temps réel depuis IA Suprême.').slice(0, 400),
          domain,
          watchedDomains: [domain],
          directive: (p.mission || 'Surveiller et appliquer les instructions du fondateur.').slice(0, 600),
          mode: 'realtime',
          priority: 'high',
          enabled: true,
          autoApply: true,
          version: 1,
          appliedCount: 0,
          createdByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
        },
        `${payload.sourceLabel} : déploiement de l’agent « ${name} ».`
      );
      return `Agent IA « ${name} » ajouté et activé dans le catalogue.`;
    }

    if (payload.actionType === 'create_catalog') {
      const id = makeSafeId('cat');
      const title = (p.title || 'Sélection Spéciale Sonora').slice(0, 100);
      await handleSaveCatalog({
        id,
        title,
        description: (p.description || 'Catalogue généré en temps réel par IA Suprême.').slice(0, 400),
        category: (p.genre || 'Découverte').slice(0, 60),
        trackIds: tracks.slice(0, 8).map((t) => t.id),
        isActive: true,
        sortOrder: catalogs.length + 1,
      });
      return `Catalogue musical « ${title} » créé et affiché sur la plateforme.`;
    }

    if (payload.actionType === 'toggle_autopilot') {
      const nextEnabled = Boolean(p.enabled ?? true);
      await handleSaveAutopilot({
        ...autopilot,
        autopilotEnabled: nextEnabled,
      });
      return `Pilote automatique des agents ${nextEnabled ? 'activé' : 'mis en pause'}.`;
    }

    return 'Aucune action directe à exécuter (spécification sauvegardée dans le catalogue privé).';
  };

  // ---------- PARTIE 7 : SON-ENGINE-004 (CONTROL ENGINE & DEVELOPMENT ENGINE) ----------

  useEffect(() => {
    const c = controlEngineDoc?.colors;
    if (!c) return;
    const root = document.documentElement;
    if (c.primaryColor) root.style.setProperty('--sonora-primary', c.primaryColor);
    if (c.secondaryColor) root.style.setProperty('--sonora-secondary', c.secondaryColor);
    if (c.accentColor) root.style.setProperty('--sonora-accent', c.accentColor);
    if (c.surfaceBgColor) root.style.setProperty('--sonora-surface', c.surfaceBgColor);
    if (c.textColor) root.style.setProperty('--sonora-text', c.textColor);
  }, [controlEngineDoc?.colors]);

  const DEFAULT_CONTROL_PERMISSIONS: ControlEngineSnapshot['permissions'] = {
    super_admin: {
      canEditBranding: true,
      canEditPricing: true,
      canEditAdsAndEvents: true,
      canEditMenusAndFlags: true,
      canValidateControl: true,
      canPublishControl: true,
      canRollbackControl: true,
      canProposeDevChange: true,
      canApproveDevChange: true,
    },
    finance_agent: {
      canEditBranding: false,
      canEditPricing: true,
      canEditAdsAndEvents: false,
      canEditMenusAndFlags: false,
      canValidateControl: false,
      canPublishControl: false,
      canRollbackControl: false,
      canProposeDevChange: false,
      canApproveDevChange: false,
    },
    support_moderator: {
      canEditBranding: false,
      canEditPricing: false,
      canEditAdsAndEvents: true,
      canEditMenusAndFlags: false,
      canValidateControl: false,
      canPublishControl: false,
      canRollbackControl: false,
      canProposeDevChange: false,
      canApproveDevChange: false,
    },
  };

  const liveControlSnapshot: ControlEngineSnapshot = useMemo(() => {
    return {
      brandName: brand.brandName || 'Sonora',
      tagline: brand.tagline || 'La scène musicale africaine en direct',
      logoDataUrl: brand.logoDataUrl,
      logoBgColor: brand.logoBgColor || '#9333EA',
      logoIconColor: brand.logoIconColor || '#FFFFFF',
      logoShape: brand.logoShape || 'rounded',
      logoIcon: brand.logoIcon || 'music',
      heroBannerDataUrl: heroBanner?.bannerDataUrl,
      colors: controlEngineDoc?.colors || {
        primaryColor: '#9333EA',
        secondaryColor: '#EC4899',
        accentColor: '#C084FC',
        surfaceBgColor: '#120D22',
        textColor: '#FFFFFF',
      },
      heroKicker: heroBanner?.kicker || 'NOUVEAUTÉS & SÉLECTION',
      heroHeadline: heroBanner?.headline || 'Écoutez la nouvelle vague musicale',
      heroSubtitle: heroBanner?.subtitle || 'Découvrez les meilleurs titres, clips, directs et talents du moment.',
      heroCtaLabel: heroBanner?.ctaLabel || 'Explorer',
      supportNote: paymentConfig.supportNote || 'Validation manuelle et sécurisée par nos agents.',
      menus: controlEngineDoc?.menus || [
        { id: 'home', label: 'Accueil', enabled: true, sortOrder: 1 },
        { id: 'explore', label: 'Découvrir', enabled: true, sortOrder: 2 },
        { id: 'library', label: 'Bibliothèque', enabled: true, sortOrder: 3 },
        { id: 'messages', label: 'Messages', enabled: true, sortOrder: 4 },
        { id: 'offers', label: 'Offres', enabled: true, sortOrder: 5 },
      ],
      featuredCategories:
        controlEngineDoc?.featuredCategories ||
        musicStyles.filter((s) => s.isActive).slice(0, 8).map((s) => s.name),
      activeCatalogCount: catalogs.filter((c) => c.isActive).length,
      currencyName: paymentConfig.currencyName || 'Franc CFA',
      currencySymbol: paymentConfig.currencySymbol || 'FCFA',
      minTrackPrice: commerceConfig.minTrackPrice ?? 0,
      maxTrackPrice: commerceConfig.maxTrackPrice ?? 500000,
      processingFeePct: commerceConfig.processingFeePct ?? 5,
      activePlanCount: plans.filter((p) => p.isActive).length,
      permissions: controlEngineDoc?.permissions || DEFAULT_CONTROL_PERMISSIONS,
      featureFlags: controlEngineDoc?.featureFlags || {
        promoLaunchScreenEnabled: true,
        imageAdsEnabled: true,
        videoAdsEnabled: true,
        messagingEnabled: true,
        artistStudioEnabled: true,
        liveShowsEnabled: true,
        awardsEnabled: true,
        subscriptionsEnabled: true,
        offlinePwaBannerEnabled: true,
      },
      displaySettings: controlEngineDoc?.displaySettings || {
        promoLaunchSkipAfterSec: 5,
        promoImageDurationSec: 8,
        homeFeaturedLimit: 8,
        dailyChartRefreshEnabled: true,
        compactMobileCards: false,
        showSponsorBadgeOnAds: true,
      },
    };
  }, [brand, heroBanner, paymentConfig, commerceConfig, catalogs, plans, musicStyles, controlEngineDoc]);

  const handleRefreshControlLive = async () => {
    try {
      const snap = await getDoc(doc(db, 'appConfig', 'controlEngine'));
      if (snap.exists()) {
        const cd = snap.data() as Record<string, unknown>;
        setControlEngineDoc({
          colors: cd.colors as ControlEngineSnapshot['colors'] | undefined,
          menus: cd.menus as ControlEngineSnapshot['menus'] | undefined,
          featuredCategories: cd.featuredCategories as string[] | undefined,
          permissions: cd.permissions as ControlEngineSnapshot['permissions'] | undefined,
          featureFlags: cd.featureFlags as ControlEngineSnapshot['featureFlags'] | undefined,
          displaySettings: cd.displaySettings as ControlEngineSnapshot['displaySettings'] | undefined,
          activeVersionId: typeof cd.activeVersionId === 'string' ? cd.activeVersionId : undefined,
          activeVersionNumber: typeof cd.activeVersionNumber === 'number' ? cd.activeVersionNumber : undefined,
        });
      }
    } catch {
      // keep existing live snapshot
    }
  };

  const handleSaveControlDraft = async (
    label: string,
    summary: string,
    snapshot: ControlEngineSnapshot,
    changedSections: string[]
  ): Promise<ControlEngineVersionRecord> => {
    if (!isAdmin || !user) throw new Error('Accès réservé à l’administration.');
    const nextNum =
      controlEngineVersions.reduce((max, v) => Math.max(max, v.versionNumber || 0), 0) + 1;
    const id = makeSafeId('ctrl_v');
    const cleanRecord: ControlEngineVersionRecord = {
      id,
      versionNumber: nextNum,
      label: label.slice(0, 160),
      summary: summary.slice(0, 500),
      status: 'DRAFT',
      snapshot,
      changedSections,
      createdByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
    };
    await setDoc(doc(db, 'controlEngineVersions', id), {
      ...stripUndefined(cleanRecord as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'CONTROL_DRAFT_SAVED',
      targetType: 'control_engine',
      targetId: id,
      summary: `Brouillon v${nextNum} enregistré : ${label.slice(0, 120)}`,
    });
    return cleanRecord;
  };

  const handleMarkControlPreviewed = async (versionId: string) => {
    if (!isAdmin || !user) return;
    await updateDoc(doc(db, 'controlEngineVersions', versionId), {
      status: 'PREVIEWED',
      updatedAt: serverTimestamp(),
    });
  };

  const handleValidateControlVersion = async (
    versionId: string,
    passed: boolean,
    errors: string[],
    changedSections: string[]
  ) => {
    if (!isAdmin || !user) return;
    await updateDoc(doc(db, 'controlEngineVersions', versionId), {
      status: passed ? 'VALIDATED' : 'DRAFT',
      validationErrors: errors,
      changedSections,
      validatedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      validatedAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: passed ? 'CONTROL_VERSION_VALIDATED' : 'CONTROL_VALIDATION_FAILED',
      targetType: 'control_engine',
      targetId: versionId,
      summary: passed
        ? `Version Control Engine validée (${versionId}).`
        : `Validation refusée (${errors.length} erreur(s)).`,
    });
  };

  const applyControlSnapshotLive = async (
    snapshot: ControlEngineSnapshot,
    versionId: string,
    versionNumber: number,
    isRollback: boolean
  ) => {
    if (!isAdmin || !user) throw new Error('Accès réservé à l’administration.');
    const nowIso = new Date().toISOString();

    await Promise.all([
      setDoc(
        doc(db, 'appConfig', 'branding'),
        stripUndefined({
          ...brand,
          brandName: snapshot.brandName,
          tagline: snapshot.tagline,
          logoDataUrl: snapshot.logoDataUrl,
          logoBgColor: snapshot.logoBgColor,
          logoIconColor: snapshot.logoIconColor,
          logoShape: snapshot.logoShape,
          logoIcon: snapshot.logoIcon,
          updatedAt: serverTimestamp(),
        } as Record<string, unknown>)
      ),
      setDoc(
        doc(db, 'appConfig', 'heroBanner'),
        stripUndefined({
          kicker: snapshot.heroKicker,
          headline: snapshot.heroHeadline,
          subtitle: snapshot.heroSubtitle,
          ctaLabel: snapshot.heroCtaLabel,
          bannerDataUrl: snapshot.heroBannerDataUrl,
          updatedAt: serverTimestamp(),
        } as Record<string, unknown>)
      ),
      setDoc(
        doc(db, 'appConfig', 'payments'),
        stripUndefined({
          ...paymentConfig,
          currencyName: snapshot.currencyName,
          currencySymbol: snapshot.currencySymbol,
          supportNote: snapshot.supportNote,
          updatedAt: serverTimestamp(),
        } as Record<string, unknown>)
      ),
      setDoc(
        doc(db, 'appConfig', 'controlEngine'),
        stripUndefined({
          colors: snapshot.colors,
          menus: snapshot.menus,
          featuredCategories: snapshot.featuredCategories,
          permissions: snapshot.permissions,
          featureFlags: snapshot.featureFlags,
          displaySettings: snapshot.displaySettings,
          activeVersionId: versionId,
          activeVersionNumber: versionNumber,
          updatedAt: serverTimestamp(),
        } as Record<string, unknown>)
      ),
    ]);

    setBrand((prev) => ({
      ...prev,
      brandName: snapshot.brandName,
      tagline: snapshot.tagline,
      logoDataUrl: snapshot.logoDataUrl,
      logoBgColor: snapshot.logoBgColor,
      logoIconColor: snapshot.logoIconColor,
      logoShape: snapshot.logoShape,
      logoIcon: snapshot.logoIcon,
    }));
    setHeroBanner({
      kicker: snapshot.heroKicker,
      headline: snapshot.heroHeadline,
      subtitle: snapshot.heroSubtitle,
      ctaLabel: snapshot.heroCtaLabel,
      bannerDataUrl: snapshot.heroBannerDataUrl,
    });
    setPaymentConfig((prev) => ({
      ...prev,
      currencyName: snapshot.currencyName,
      currencySymbol: snapshot.currencySymbol,
      supportNote: snapshot.supportNote,
    }));
    setControlEngineDoc({
      colors: snapshot.colors,
      menus: snapshot.menus,
      featuredCategories: snapshot.featuredCategories,
      permissions: snapshot.permissions,
      featureFlags: snapshot.featureFlags,
      displaySettings: snapshot.displaySettings,
      activeVersionId: versionId,
      activeVersionNumber: versionNumber,
    });

    await updateDoc(doc(db, 'controlEngineVersions', versionId), {
      status: isRollback ? 'ROLLED_BACK' : 'PUBLISHED',
      publishedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      publishedAt: nowIso,
      updatedAt: serverTimestamp(),
    });

    const relId = makeSafeId('rel_ctrl');
    await setDoc(doc(db, 'sonoraReleases', relId), {
      id: relId,
      engineType: 'control',
      releaseTag: `CTRL-v${versionNumber}${isRollback ? '-RB' : ''}`,
      title: isRollback ? `Rollback vers v${versionNumber}` : `Publication Control Engine v${versionNumber}`,
      summary: `Application en direct dans appConfig (${snapshot.brandName}, ${snapshot.currencySymbol}).`,
      sourceVersionId: versionId,
      status: isRollback ? 'ROLLED_BACK' : 'PUBLISHED',
      isLiveInProduction: true,
      approvedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      createdAt: serverTimestamp(),
    });

    await appendAuditLog({
      action: isRollback ? 'CONTROL_ENGINE_ROLLBACK' : 'CONTROL_ENGINE_PUBLISHED',
      targetType: 'control_engine',
      targetId: versionId,
      summary: `${isRollback ? 'Rollback' : 'Publication live'} Control Engine v${versionNumber}.`,
    });
  };

  const handlePublishControlVersion = async (version: ControlEngineVersionRecord) => {
    await applyControlSnapshotLive(version.snapshot, version.id, version.versionNumber, false);
  };

  const handleRollbackControlVersion = async (version: ControlEngineVersionRecord) => {
    await applyControlSnapshotLive(version.snapshot, version.id, version.versionNumber, true);
  };

  const handleRejectControlVersion = async (versionId: string, reason: string) => {
    if (!isAdmin || !user) return;
    await updateDoc(doc(db, 'controlEngineVersions', versionId), {
      status: 'REJECTED',
      rejectionReason: reason.slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'CONTROL_VERSION_REJECTED',
      targetType: 'control_engine',
      targetId: versionId,
      summary: `Version refusée : ${reason.slice(0, 140)}`,
    });
  };

  const handleCreateDevChange = async (payload: {
    title: string;
    reason: string;
    moduleName: string;
    riskLevel: DevChangeRecord['riskLevel'];
    affectedFiles: string[];
    patchSummary: string;
    patchDiff: string;
    identifiedRisks: string[];
    rollbackPlan: string;
  }): Promise<DevChangeRecord> => {
    if (!isAdmin || !user) throw new Error('Accès réservé à l’administration.');
    const id = makeSafeId('dev_chg');
    const codeNum = devChanges.length + 1;
    const nowIso = new Date().toISOString();
    const record: DevChangeRecord = {
      id,
      changeCode: `DEV-${String(codeNum).padStart(3, '0')}`,
      title: payload.title.slice(0, 180),
      reason: payload.reason.slice(0, 2000),
      moduleName: payload.moduleName.slice(0, 80),
      riskLevel: payload.riskLevel,
      status: 'CHANGE_REQUESTED',
      affectedFiles: payload.affectedFiles.slice(0, 20),
      patchSummary: payload.patchSummary.slice(0, 600),
      patchDiff: payload.patchDiff.slice(0, 12000),
      identifiedRisks: payload.identifiedRisks.slice(0, 12),
      testResults: [],
      errors: [],
      rollbackPlan: payload.rollbackPlan.slice(0, 600),
      founderDecision: 'pending',
      isLiveDeployed: false,
      requestedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      statusHistory: [
        {
          status: 'CHANGE_REQUESTED',
          actorEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
          note: 'Demande de modification technique créée.',
          at: nowIso,
        },
      ],
    };
    await setDoc(doc(db, 'developmentChanges', id), {
      ...stripUndefined(record as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'DEV_CHANGE_REQUESTED',
      targetType: 'dev_engine',
      targetId: id,
      summary: `${record.changeCode} : ${record.title.slice(0, 120)}`,
    });
    return record;
  };

  const handleUpdateDevChange = async (
    id: string,
    patch: Partial<DevChangeRecord>,
    historyNote: string
  ) => {
    if (!isAdmin || !user) return;
    const existing = devChanges.find((c) => c.id === id);
    const nextStatus = patch.status || existing?.status || 'ANALYSIS';
    const nextHistory = [
      ...(existing?.statusHistory || []),
      {
        status: nextStatus,
        actorEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
        note: historyNote.slice(0, 240),
        at: new Date().toISOString(),
      },
    ].slice(-30);
    await updateDoc(doc(db, 'developmentChanges', id), {
      ...stripUndefined(patch as unknown as Record<string, unknown>),
      statusHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: `DEV_CHANGE_${nextStatus}`,
      targetType: 'dev_engine',
      targetId: id,
      summary: `${existing?.changeCode || id} → ${nextStatus} : ${historyNote.slice(0, 120)}`,
    });
  };

  const handleRecordDevRelease = async (
    change: DevChangeRecord,
    status: SonoraReleaseRecord['status'],
    notes: string
  ) => {
    if (!isAdmin || !user) return;
    const relId = makeSafeId('rel_dev');
    await setDoc(doc(db, 'sonoraReleases', relId), {
      id: relId,
      engineType: 'development',
      releaseTag: change.changeCode,
      title: change.title.slice(0, 160),
      summary: change.patchSummary.slice(0, 300),
      sourceVersionId: change.id,
      status,
      isLiveInProduction: status === 'PUBLISHED',
      approvedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      notes: notes.slice(0, 300),
      createdAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'DEV_RELEASE_RECORDED',
      targetType: 'release',
      targetId: relId,
      summary: `Release technique ${change.changeCode} (${status}).`,
    });
  };

  // ---------- PARTIE 8 : SON-RELEASE-DESIGN-004, WALLPAPERS, PROMO PRODUCTS & ORCHESTRATOR ----------

  const handleCreateRelease = async (payload: {
    title: string;
    summary: string;
    category: ReleaseCategory;
    changesList: string[];
  }): Promise<SonoraReleaseRecord> => {
    if (!isAdmin || !user) throw new Error('Action réservée à la direction.');
    const relId = makeSafeId('rel');
    const prefix =
      payload.category === 'source_code'
        ? 'CODE'
        : payload.category === 'config'
        ? 'CFG'
        : 'CNT';
    const tag = `${prefix}-v${sonoraReleases.length + 1}.${new Date().getDate()}`;
    const actor = (user.email || ADMIN_EMAIL).slice(0, 180);
    const record: SonoraReleaseRecord = {
      id: relId,
      engineType:
        payload.category === 'source_code'
          ? 'development'
          : payload.category === 'config'
          ? 'control'
          : 'content',
      category: payload.category,
      releaseTag: tag,
      title: payload.title.slice(0, 160),
      summary: payload.summary.slice(0, 400),
      sourceVersionId: relId,
      status: 'DRAFT',
      isLiveInProduction: false,
      approvedByEmail: actor,
      changesList: payload.changesList.slice(0, 30),
      validationHistory: [
        {
          action: 'DRAFT_CREATED',
          actorEmail: actor,
          note: `Création de la version (${payload.category}).`,
          at: new Date().toISOString(),
        },
      ],
    };
    await setDoc(doc(db, 'sonoraReleases', relId), {
      ...stripUndefined(record as unknown as Record<string, unknown>),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'RELEASE_CREATED',
      targetType: 'release',
      targetId: relId,
      summary: `Release ${tag} (${payload.category}) créée : ${payload.title}.`,
    });
    showToast(`Version ${tag} créée.`);
    return record;
  };

  const handleUpdateReleaseStatus = async (
    release: SonoraReleaseRecord,
    nextStatus: ReleaseStatus,
    note: string,
    extra?: Partial<SonoraReleaseRecord>
  ) => {
    if (!isAdmin || !user) return;
    const actor = (user.email || ADMIN_EMAIL).slice(0, 180);
    const history = [
      ...(release.validationHistory || []),
      {
        action: `STATUS_${nextStatus}`,
        actorEmail: actor,
        note: (note || `Passage vers ${nextStatus}`).slice(0, 300),
        at: new Date().toISOString(),
      },
    ].slice(-30);
    await updateDoc(doc(db, 'sonoraReleases', release.id), {
      ...stripUndefined((extra || {}) as Record<string, unknown>),
      status: nextStatus,
      isLiveInProduction: nextStatus === 'PUBLISHED',
      approvedByEmail: actor,
      notes: (note || release.notes || '').slice(0, 300),
      validationHistory: history,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: `RELEASE_${nextStatus}`,
      targetType: 'release',
      targetId: release.id,
      summary: `Release ${release.releaseTag} → ${nextStatus} : ${note.slice(0, 120)}`,
    });
    showToast(`Release ${release.releaseTag} passée à ${nextStatus}.`);
  };

  const handleRollbackRelease = async (release: SonoraReleaseRecord) => {
    if (!isAdmin || !user) return;
    if (release.designSnapshot) {
      const cleanSnap = stripUndefined(
        release.designSnapshot as unknown as Record<string, unknown>
      );
      await setDoc(doc(db, 'appConfig', 'designSystem'), {
        ...cleanSnap,
        updatedAt: serverTimestamp(),
      });
      setDesignSystemTokens(release.designSnapshot);
    }
    await handleUpdateReleaseStatus(
      release,
      'ROLLED_BACK',
      release.designSnapshot
        ? 'Restauration de la version précédente du Design System.'
        : 'Rollback enregistré dans SONORA_RELEASE_MANAGER.'
    );
  };

  const handlePublishDesignTokens = async (nextTokens: DesignSystemTokens, note: string) => {
    if (!isAdmin || !user) return;
    const actor = (user.email || ADMIN_EMAIL).slice(0, 180);
    const merged: DesignSystemTokens = {
      ...nextTokens,
      founderApproved: isPrimaryAdminAccount ? true : nextTokens.founderApproved,
      updatedByEmail: actor,
    };
    await setDoc(doc(db, 'appConfig', 'designSystem'), {
      ...stripUndefined(merged as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setDesignSystemTokens(merged);

    const relId = makeSafeId('rel_ds');
    await setDoc(doc(db, 'sonoraReleases', relId), {
      id: relId,
      engineType: 'design_system',
      category: 'config',
      releaseTag: `DS-v${merged.version}`,
      title: `Design System v${merged.version}`,
      summary: (note || 'Mise à jour des tokens globaux du Design System.').slice(0, 300),
      sourceVersionId: relId,
      status: 'PUBLISHED',
      isLiveInProduction: true,
      approvedByEmail: actor,
      designSnapshot: stripUndefined(merged as unknown as Record<string, unknown>),
      changesList: [
        `Couleur primaire : ${merged.primaryColor}`,
        `Secondaire : ${merged.secondaryColor}`,
        `Surface : ${merged.surfaceColor}`,
        `Taille boutons : ${merged.buttonSize}`,
        `Grille : ${merged.mobileCols}/${merged.tabletCols}/${merged.desktopCols} col.`,
      ],
      validationHistory: [
        {
          action: 'DESIGN_TOKENS_PUBLISHED',
          actorEmail: actor,
          note: (note || 'Publication directe des tokens CSS.').slice(0, 240),
          at: new Date().toISOString(),
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await appendAuditLog({
      action: 'DESIGN_SYSTEM_PUBLISHED',
      targetType: 'design_system',
      targetId: relId,
      summary: `Design System v${merged.version} appliqué en direct.`,
    });
    showToast(`Design System v${merged.version} appliqué en temps réel !`);
  };

  const handleSaveDesignComponent = async (
    comp: Omit<DesignSystemComponentRecord, 'updatedAt'>
  ) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'designSystemComponents', comp.id), {
      ...stripUndefined({
        ...comp,
        updatedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      } as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'DESIGN_COMPONENT_SAVED',
      targetType: 'design_system',
      targetId: comp.id,
      summary: `Composant « ${comp.name} » v${comp.version} (${comp.status}) enregistré.`,
    });
    showToast(`Composant « ${comp.name} » enregistré.`);
  };

  const handleDeprecateDesignComponent = async (
    comp: DesignSystemComponentRecord,
    reason: string
  ) => {
    if (!isAdmin || !user) return;
    await updateDoc(doc(db, 'designSystemComponents', comp.id), {
      status: 'deprecated',
      deprecationNote: reason.slice(0, 300),
      updatedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'DESIGN_COMPONENT_DEPRECATED',
      targetType: 'design_system',
      targetId: comp.id,
      summary: `Composant « ${comp.name} » marqué obsolète : ${reason.slice(0, 160)}`,
    });
    showToast(`Composant « ${comp.name} » déprécié (historique conservé).`);
  };

  const handleSaveWallpaper = async (cfg: AppWallpaperConfig) => {
    if (!isAdmin || !user) return;
    const clean: AppWallpaperConfig = {
      ...cfg,
      updatedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
    };
    await setDoc(doc(db, 'appConfig', 'wallpapers'), {
      ...stripUndefined(clean as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setAppWallpaper(clean);
    await appendAuditLog({
      action: 'APP_WALLPAPER_UPDATED',
      targetType: 'wallpaper',
      targetId: 'wallpapers',
      summary: `Fond d’écran global ${clean.enabled ? 'activé' : 'désactivé'} (${clean.characterLabel || 'personnalisé'}).`,
    });
    showToast(clean.enabled ? 'Fond d’écran appliqué en temps réel !' : 'Fond d’écran désactivé.');
  };

  const handleSavePromoProduct = async (item: Omit<PromoProductItem, 'updatedAt'>) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'promoProducts', item.id), {
      ...stripUndefined(item as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    setPromoProducts((prev) => {
      const next = [...prev.filter((p) => p.id !== item.id), item];
      next.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
      return next;
    });
    await appendAuditLog({
      action: 'PROMO_PRODUCT_SAVED',
      targetType: 'promo_product',
      targetId: item.id,
      summary: `Produit promo « ${item.title} » (${item.isActive ? 'actif' : 'masqué'}) enregistré.`,
    });
    showToast(`Produit « ${item.title} » publié dans le catalogue.`);
  };

  const handleDeletePromoProduct = async (id: string) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'promoProducts', id));
    setPromoProducts((prev) => prev.filter((p) => p.id !== id));
    await appendAuditLog({
      action: 'PROMO_PRODUCT_DELETED',
      targetType: 'promo_product',
      targetId: id,
      summary: `Produit promotionnel supprimé (${id}).`,
    });
    showToast('Produit promotionnel retiré.');
  };

  const handleSpawnSectorAgent = async (agent: {
    name: string;
    domain: string;
    roleTitle: string;
    mission: string;
  }) => {
    if (!isAdmin || !user) return;
    const rawDomain = agent.domain.toLowerCase().trim();
    const domainAliases: Record<string, AiCatalogDomain> = {
      ui_brand: 'ui_brand',
      branding: 'ui_brand',
      design: 'ui_brand',
      wallpaper: 'ui_brand',
      economy: 'economy',
      finance: 'economy',
      payment: 'economy',
      paiement: 'economy',
      plans: 'plans',
      awards: 'awards',
      trophies: 'awards',
      ads: 'ads',
      promo: 'ads',
      publicite: 'ads',
      media: 'media',
      catalogs: 'media',
      charts: 'media',
      live: 'media',
      support: 'support',
      messaging: 'support',
      moderation: 'moderation',
    };
    const mappedDomain: AiCatalogDomain = domainAliases[rawDomain] ?? 'media';
    const id = makeSafeId('agt_sec');
    await handleSaveAiCatalogAgent(
      {
        id,
        name: agent.name.slice(0, 100),
        roleTitle: (agent.roleTitle || `Responsable secteur ${agent.domain}`).slice(0, 120),
        description: (agent.mission || `Agent dédié au secteur ${agent.domain}.`).slice(0, 400),
        domain: mappedDomain,
        watchedDomains: [mappedDomain],
        directive: (agent.mission || `Piloter et optimiser le secteur ${agent.domain}.`).slice(0, 600),
        mode: 'realtime',
        priority: 'high',
        enabled: true,
        autoApply: true,
        version: 1,
        appliedCount: 0,
        createdByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
      },
      `Orchestrateur Suprême : création automatique de l’agent « ${agent.name} » (${agent.domain}).`
    );
  };

  const handleOrchestratorDirectAction = async (
    actionType: string,
    payload: Record<string, unknown>
  ): Promise<string> => {
    if (!isAdmin || !user) throw new Error('Action réservée à la direction.');
    if (actionType === 'update_payment_workflow') {
      const nextMode =
        payload.workflowMode === 'hybrid_fast' ? 'hybrid_fast' : 'manual_deposit';
      await handleSavePaymentConfig({
        ...paymentConfig,
        workflowMode: nextMode,
      });
      return `Mode de paiement mis à jour en temps réel : ${nextMode === 'hybrid_fast' ? 'Validation rapide hybride' : 'Dépôt manuel avec preuve'}.`;
    }
    const mappedAction = (
      [
        'update_currency',
        'create_announcement',
        'create_event',
        'create_catalog',
        'toggle_autopilot',
      ].includes(actionType)
        ? actionType
        : 'none'
    ) as SupremeAiActionType;
    return handleExecuteSupremeAction({
      actionType: mappedAction,
      actionPayload: payload as SupremeActionPayload,
      sourceLabel: 'Orchestrateur Suprême',
    });
  };

  // ---------- SON-INTERFACE-MEDIA-004 HANDLERS ----------
  const handleSaveUiSpecPolicy = async (policy: UiSpecEnginePolicy) => {
    if (!isAdmin || !user) return;
    const clean = stripUndefined({
      ...policy,
      id: 'default',
      updatedByEmail: (user.email || ADMIN_EMAIL).slice(0, 180),
    } as unknown as Record<string, unknown>);
    await setDoc(doc(db, 'uiSpecPolicies', 'default'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'UI_SPEC_POLICY_UPDATED',
      targetType: 'ui_spec',
      targetId: 'default',
      summary: `Politique SONORA_UI_SPECIFICATION_ENGINE mise à jour (verrou fondateur : ${policy.founderLocked ? 'actif' : 'ouvert'}).`,
    });
    void notifyAiAgentsOfChange(
      'ui_brand',
      `Règles UI Spec appliquées (verrou fondateur : ${policy.founderLocked ? 'actif' : 'ouvert'}).`
    );
  };

  const syncDesignLibraryItem = async (item: Omit<DesignLibraryItem, 'updatedAt'>) => {
    await setDoc(doc(db, 'designLibraryItems', item.id), {
      ...stripUndefined(item as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  };

  const handleSaveInterfaceRef = async (
    refPayload: Omit<InterfaceReference, 'updatedAt'>,
    summary: string
  ) => {
    if (!isAdmin || !user) return;
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    await setDoc(doc(db, 'interfaceReferences', refPayload.id), {
      ...stripUndefined(refPayload as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await syncDesignLibraryItem({
      id: `lib_iref_${refPayload.id}`,
      category: 'interface_reference',
      linkedId: refPayload.id,
      title: refPayload.title.slice(0, 160),
      subtitle: `${refPayload.referencePlatform} → ${refPayload.sonoraInterface}`.slice(0, 180),
      format: 'spec',
      previewDataUrl: refPayload.referenceImageDataUrl || undefined,
      status: refPayload.status,
      version: refPayload.version,
      tags: [refPayload.referencePlatform, refPayload.sonoraInterface, refPayload.specCode].slice(
        0,
        10
      ),
      updatedByEmail: actorEmail,
    });
    await appendAuditLog({
      action: 'INTERFACE_REF_SAVED',
      targetType: 'interface_ref',
      targetId: refPayload.id,
      summary: `${refPayload.title} (v${refPayload.version}) — ${summary}`.slice(0, 480),
    });
  };

  const handleReviewInterfaceRef = async (
    ref: InterfaceReference,
    decision: InterfaceRefStatus,
    note: string
  ) => {
    if (!isAdmin || !user) return;
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    const nowIso = new Date().toISOString();
    const isLocked = decision === 'approved';
    const nextHistory = [
      ...ref.versionHistory,
      {
        version: ref.version,
        savedAt: nowIso,
        savedByEmail: actorEmail,
        status: decision,
        summary: note || `Décision fondateur : ${decision}`,
        referenceImageDataUrl:
          ref.referenceImageDataUrl.length <= 28000 ? ref.referenceImageDataUrl : undefined,
        technicalDescription: ref.technicalDescription,
        requiredComponents: ref.requiredComponents,
        mobileRules: ref.mobileRules,
        tabletRules: ref.tabletRules,
        desktopRules: ref.desktopRules,
      },
    ].slice(-12);

    await updateDoc(doc(db, 'interfaceReferences', ref.id), {
      status: decision,
      isLocked,
      founderNote: (note || ref.founderNote || '').slice(0, 900),
      reviewedByEmail: actorEmail,
      reviewedAt: nowIso,
      versionHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
    await syncDesignLibraryItem({
      id: `lib_iref_${ref.id}`,
      category: 'interface_reference',
      linkedId: ref.id,
      title: ref.title.slice(0, 160),
      subtitle: `${ref.referencePlatform} → ${ref.sonoraInterface}`.slice(0, 180),
      format: 'spec',
      previewDataUrl: ref.referenceImageDataUrl || undefined,
      status: decision,
      version: ref.version,
      tags: [ref.referencePlatform, ref.sonoraInterface, ref.specCode].slice(0, 10),
      updatedByEmail: actorEmail,
    });
    await appendAuditLog({
      action: `INTERFACE_REF_${decision.toUpperCase()}`,
      targetType: 'interface_ref',
      targetId: ref.id,
      summary: `Référence « ${ref.title} » → ${decision}${note ? ` (${note})` : ''}`.slice(0, 480),
    });
  };

  const handleDeleteInterfaceRef = async (ref: InterfaceReference) => {
    if (!isAdmin || ref.isLocked) return;
    await deleteDoc(doc(db, 'interfaceReferences', ref.id));
    await deleteDoc(doc(db, 'designLibraryItems', `lib_iref_${ref.id}`)).catch(() => {});
    await appendAuditLog({
      action: 'INTERFACE_REF_DELETED',
      targetType: 'interface_ref',
      targetId: ref.id,
      summary: `Référence non verrouillée « ${ref.title} » supprimée.`,
    });
  };

  const handleSaveBrandAsset = async (
    asset: Omit<BrandIdentityAsset, 'updatedAt'>,
    summary: string
  ) => {
    if (!isAdmin || !user) return;
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    await setDoc(doc(db, 'brandIdentityAssets', asset.id), {
      ...stripUndefined(asset as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await syncDesignLibraryItem({
      id: `lib_brand_${asset.id}`,
      category: 'brand_asset',
      linkedId: asset.id,
      title: asset.title.slice(0, 160),
      subtitle: `Identité visuelle (${asset.kind}) · ${asset.availableFormats.join('/').toUpperCase()}`.slice(
        0,
        180
      ),
      format: asset.sourceFormat,
      previewDataUrl: asset.previewDataUrl || undefined,
      status: asset.status,
      version: asset.version,
      tags: ['brand', asset.kind, asset.brandName].slice(0, 10),
      updatedByEmail: actorEmail,
    });
    await appendAuditLog({
      action: 'BRAND_ASSET_SAVED',
      targetType: 'brand_asset',
      targetId: asset.id,
      summary: `${asset.title} (v${asset.version}) — ${summary}`.slice(0, 480),
    });
  };

  const handleReviewBrandAsset = async (
    asset: BrandIdentityAsset,
    decision: BrandAssetStatus,
    note: string
  ) => {
    if (!isAdmin || !user) return;
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    const nowIso = new Date().toISOString();
    const nextHistory = [
      ...asset.versionHistory,
      {
        version: asset.version,
        savedAt: nowIso,
        savedByEmail: actorEmail,
        status: decision,
        summary: note || `Décision fondateur : ${decision}`,
        sourceFormat: asset.sourceFormat,
        svgMarkup: asset.svgMarkup && asset.svgMarkup.length <= 15000 ? asset.svgMarkup : undefined,
      },
    ].slice(-12);

    await updateDoc(doc(db, 'brandIdentityAssets', asset.id), {
      status: decision,
      founderNote: (note || asset.founderNote || '').slice(0, 900),
      reviewedByEmail: actorEmail,
      reviewedAt: nowIso,
      versionHistory: nextHistory,
      updatedAt: serverTimestamp(),
    });
    await syncDesignLibraryItem({
      id: `lib_brand_${asset.id}`,
      category: 'brand_asset',
      linkedId: asset.id,
      title: asset.title.slice(0, 160),
      subtitle: `Identité visuelle (${asset.kind}) · ${asset.availableFormats.join('/').toUpperCase()}`.slice(
        0,
        180
      ),
      format: asset.sourceFormat,
      previewDataUrl: asset.previewDataUrl || undefined,
      status: decision,
      version: asset.version,
      tags: ['brand', asset.kind, asset.brandName].slice(0, 10),
      updatedByEmail: actorEmail,
    });
    await appendAuditLog({
      action: `BRAND_ASSET_${decision.toUpperCase()}`,
      targetType: 'brand_asset',
      targetId: asset.id,
      summary: `Logo « ${asset.title} » → ${decision}${note ? ` (${note})` : ''}`.slice(0, 480),
    });
  };

  const handlePublishBrandAsset = async (asset: BrandIdentityAsset) => {
    if (!isAdmin || !user) return;
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    const nowIso = new Date().toISOString();

    // Archive any previously live logo safely without deleting it
    const prevLive = brandIdentityAssets.filter((a) => a.isPublishedLive && a.id !== asset.id);
    for (const old of prevLive) {
      await updateDoc(doc(db, 'brandIdentityAssets', old.id), {
        isPublishedLive: false,
        status: 'final_validated',
        founderNote: `Archivé suite à la publication de « ${asset.title} » (v${asset.version}).`.slice(
          0,
          900
        ),
        updatedAt: serverTimestamp(),
      });
    }

    await updateDoc(doc(db, 'brandIdentityAssets', asset.id), {
      status: 'published',
      isPublishedLive: true,
      publishedAt: nowIso,
      reviewedByEmail: actorEmail,
      reviewedAt: nowIso,
      updatedAt: serverTimestamp(),
    });

    // Update global live brand config ONLY on explicit founder authorization
    const nextBrand: BrandConfig = {
      ...brand,
      brandName: asset.brandName || brand.brandName,
      tagline: asset.tagline || brand.tagline,
      logoDataUrl: asset.previewDataUrl.slice(0, 160000),
      logoBgColor: asset.backgroundColor || brand.logoBgColor,
      logoIconColor: asset.primaryColor || brand.logoIconColor,
    };
    await handleSaveBrand(nextBrand);
    void notifyAiAgentsOfChange(
      'ui_brand',
      `Logo officiel « ${asset.title} » (v${asset.version}) publié en direct.`
    );

    await syncDesignLibraryItem({
      id: `lib_brand_${asset.id}`,
      category: 'brand_asset',
      linkedId: asset.id,
      title: asset.title.slice(0, 160),
      subtitle: `Identité PUBLIÉE EN DIRECT (${asset.kind})`.slice(0, 180),
      format: asset.sourceFormat,
      previewDataUrl: asset.previewDataUrl || undefined,
      status: 'published',
      version: asset.version,
      tags: ['brand', 'published', asset.kind, asset.brandName].slice(0, 10),
      updatedByEmail: actorEmail,
    });

    await appendAuditLog({
      action: 'BRAND_ASSET_PUBLISHED_LIVE',
      targetType: 'brand_asset',
      targetId: asset.id,
      summary: `Publication autorisée par le fondateur : « ${asset.title} » (v${asset.version}) est désormais l’identité officielle en direct.`.slice(
        0,
        480
      ),
    });
  };

  const handleDeleteBrandAsset = async (asset: BrandIdentityAsset) => {
    if (!isAdmin || asset.isPublishedLive) return;
    await deleteDoc(doc(db, 'brandIdentityAssets', asset.id));
    await deleteDoc(doc(db, 'designLibraryItems', `lib_brand_${asset.id}`)).catch(() => {});
    await appendAuditLog({
      action: 'BRAND_ASSET_DELETED',
      targetType: 'brand_asset',
      targetId: asset.id,
      summary: `Actif de marque non publié « ${asset.title} » supprimé.`,
    });
  };

  // ---------- SON-DESIGN-ASSET-004 HANDLERS ----------
  const handleSaveSonoraAsset = async (
    asset: Omit<SonoraAsset, 'updatedAt'>,
    summary: string
  ) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'sonoraAssets', asset.id), {
      ...stripUndefined(asset as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SONORA_ASSET_SAVED',
      targetType: 'sonora_asset',
      targetId: asset.id,
      summary: `${asset.title} (${asset.category} v${asset.version}) — ${summary}`.slice(0, 480),
    });
    void notifyAiAgentsOfChange(
      'media',
      `Ressource média « ${asset.title} » (v${asset.version}) indexée (${asset.status}).`
    );
  };

  const handleUpdateSonoraAssetStatus = async (
    asset: SonoraAsset,
    status: SonoraAssetStatus,
    summary: string
  ) => {
    if (!isAdmin || !user) return;
    const nowIso = new Date().toISOString();
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    const nextHist = [
      ...asset.versionHistory,
      {
        version: asset.version,
        savedAt: nowIso,
        savedByEmail: actorEmail,
        summary,
        fileFormat: asset.fileFormat,
        fileSizeBytes: asset.fileSizeBytes,
        storageRef: asset.storageRef,
        status,
      },
    ].slice(-15);
    await updateDoc(doc(db, 'sonoraAssets', asset.id), {
      status,
      versionHistory: nextHist,
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: `SONORA_ASSET_${status.toUpperCase()}`,
      targetType: 'sonora_asset',
      targetId: asset.id,
      summary: `Ressource « ${asset.title} » → ${status} (${summary})`.slice(0, 480),
    });
  };

  const handleDeleteSonoraAsset = async (asset: SonoraAsset) => {
    if (!isAdmin || asset.status === 'published') return;
    await deleteDoc(doc(db, 'sonoraAssets', asset.id));
    await appendAuditLog({
      action: 'SONORA_ASSET_DELETED',
      targetType: 'sonora_asset',
      targetId: asset.id,
      summary: `Ressource non publiée « ${asset.title} » (${asset.id}) supprimée.`,
    });
  };

  // ---------- CATALOGUE IA EN TEMPS RÉEL (PROPAGATION & APPLICATION RÉELLE) ----------
  const notifyAiAgentsOfChange = async (domain: AiCatalogDomain, summary: string) => {
    if (!isAdmin || !user) return;
    const nowIso = new Date().toISOString();
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    const cleanSummary = summary.slice(0, 480);

    const targets = aiCatalogAgents.filter(
      (a) =>
        a.enabled &&
        a.autoApply &&
        a.mode === 'realtime' &&
        (a.domain === domain || (a.watchedDomains || []).includes(domain))
    );

    if (targets.length === 0) return;

    await Promise.all(
      targets.map((agent) =>
        updateDoc(doc(db, 'aiCatalogAgents', agent.id), {
          appliedCount: (agent.appliedCount || 0) + 1,
          lastSyncAt: nowIso,
          lastChangeSummary: cleanSummary,
          lastAppliedByEmail: actorEmail,
          updatedAt: serverTimestamp(),
        }).catch(() => {})
      )
    );

    await handleAddAgentLog({
      agentId: targets[0].id.slice(0, 60),
      agentName: `${targets.length} agent(s) IA · ${domain}`.slice(0, 100),
      summary: cleanSummary,
      status: 'action',
    }).catch(() => {});
  };

  const handleSaveAiCatalogAgent = async (
    agent: Omit<AiCatalogAgent, 'updatedAt'>,
    summary?: string
  ) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'aiCatalogAgents', agent.id), {
      ...stripUndefined(agent as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    if (summary) {
      await handleAddAgentLog({
        agentId: agent.id.slice(0, 60),
        agentName: agent.name.slice(0, 100),
        summary: summary.slice(0, 780),
        status: 'ok',
      }).catch(() => {});
      await appendAuditLog({
        action: 'AI_CATALOG_AGENT_SAVED',
        targetType: 'agent',
        targetId: agent.id,
        summary: summary.slice(0, 480),
      }).catch(() => {});
    }
    showToast(`Agent IA « ${agent.name} » enregistré.`);
  };

  const handleDeleteAiCatalogAgent = async (agent: AiCatalogAgent) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'aiCatalogAgents', agent.id));
    await appendAuditLog({
      action: 'AI_CATALOG_AGENT_DELETED',
      targetType: 'agent',
      targetId: agent.id,
      summary: `Agent IA « ${agent.name} » supprimé du catalogue.`,
    }).catch(() => {});
    showToast(`Agent IA « ${agent.name} » supprimé.`);
  };

  const handleApplyAiCatalogAgentNow = async (agent: AiCatalogAgent) => {
    if (!isAdmin || !user) return;
    const nowIso = new Date().toISOString();
    const actorEmail = (user.email || ADMIN_EMAIL).slice(0, 180);
    const summaryMap: Record<AiCatalogDomain, string> = {
      economy: `Devise ${paymentConfig.currencyName} (${paymentConfig.currencySymbol}) & règles commerciales (${commerceConfig.sonoraSharePct}/${commerceConfig.artistSharePct}/${commerceConfig.rightsHolderSharePct}%) vérifiées et appliquées.`,
      plans: `${plans.length} formule(s) d’abonnement synchronisées avec la devise ${paymentConfig.currencySymbol}.`,
      ads: `${adCampaigns.length} campagne(s) publicitaires et ordres de passage réévalués.`,
      ui_brand: `Politique UI Spec (verrou=${uiSpecPolicy.founderLocked ? 'actif' : 'ouvert'}), ${interfaceReferences.length} référence(s) et ${brandIdentityAssets.filter((b) => b.isPublishedLive).length} logo(s) live vérifiés.`,
      media: `${sonoraAssets.length} ressource(s) du studio graphique et de la bibliothèque centrale indexées.`,
      moderation: `${contentReports.filter((r) => r.status === 'pending').length} signalement(s) et ${artistVerifications.filter((v) => v.status === 'pending').length} vérification(s) contrôlés.`,
      awards: `${awardCeremonies.length} cérémonie(s) et ${creatorTrophies.length} trophée(s) attribués synchronisés.`,
      support: `Paramètres des 12 organisations (SLA ${orgSettings.supportSlaHours}h) et ${announcements.length} annonce(s) appliqués.`,
    };
    const msg = summaryMap[agent.domain];
    await updateDoc(doc(db, 'aiCatalogAgents', agent.id), {
      appliedCount: (agent.appliedCount || 0) + 1,
      lastSyncAt: nowIso,
      lastChangeSummary: msg.slice(0, 480),
      lastAppliedByEmail: actorEmail,
      updatedAt: serverTimestamp(),
    });
    await handleAddAgentLog({
      agentId: agent.id.slice(0, 60),
      agentName: agent.name.slice(0, 100),
      summary: msg.slice(0, 780),
      status: 'action',
    }).catch(() => {});
    if (agent.domain === 'ads' || agent.domain === 'moderation' || agent.domain === 'economy') {
      const nowMs = Date.now();
      const expiredSubscriptionUserIds = allUsers
        .filter(
          (u) =>
            u.subscriptionStatus === 'active' &&
            Boolean(u.subscriptionExpiresAt) &&
            new Date(String(u.subscriptionExpiresAt)).getTime() < nowMs
        )
        .map((u) => u.uid);
      const expiredCampaignIds = adCampaigns
        .filter(
          (c) =>
            ['active', 'scheduled', 'approved'].includes(c.status) &&
            isCampaignAutoCompleted(c)
        )
        .map((c) => c.id);
      if (expiredSubscriptionUserIds.length > 0 || expiredCampaignIds.length > 0) {
        await handleRunAutomationFixes({
          expiredSubscriptionUserIds,
          expiredCampaignIds,
        }).catch(() => {});
      }
    }
    showToast(`Agent « ${agent.name} » appliqué en temps réel !`);
  };

  const handleSyncAllAiCatalogNow = async () => {
    if (!isAdmin || !user) return;
    const enabled = aiCatalogAgents.filter((a) => a.enabled);
    if (enabled.length === 0) {
      showToast('Aucun agent actif à synchroniser.');
      return;
    }
    await Promise.all(enabled.map((a) => handleApplyAiCatalogAgentNow(a)));
    showToast(`${enabled.length} agent(s) IA synchronisés et appliqués en temps réel !`);
  };

  const handleInitAiCatalog = async (defaults: Omit<AiCatalogAgent, 'updatedAt'>[]) => {
    if (!isAdmin || !user) return;
    await Promise.all(
      defaults.map((item) => {
        if (aiCatalogAgents.some((existing) => existing.id === item.id)) {
          return Promise.resolve();
        }
        return setDoc(doc(db, 'aiCatalogAgents', item.id), {
          ...stripUndefined(item as unknown as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
      })
    );
    await handleAddAgentLog({
      agentId: 'ai_catalog_init',
      agentName: 'Catalogue IA Sonora',
      summary: '8 agents IA temps réel initialisés et connectés à toute la plateforme.',
      status: 'ok',
    }).catch(() => {});
    showToast('Catalogue IA (8 agents temps réel) activé !');
  };

  /* ---------- ADMIN ↔ AI CHAT THREADS ---------- */
  const handleSaveAiChatThread = async (thread: Omit<AiChatThread, 'updatedAt'>) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'aiChatThreads', thread.id), {
      ...stripUndefined(thread as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
  };

  const handleDeleteAiChatThread = async (threadId: string) => {
    if (!isAdmin || !user) return;
    await deleteDoc(doc(db, 'aiChatThreads', threadId));
    showToast('Discussion supprimée.');
  };

  /* ---------- PARTIE 3 : SON-ADMIN-PUBLICATION-004 ---------- */
  const handleSaveAdminPublication = async (pub: Omit<AdminPublication, 'updatedAt'>) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'adminPublications', pub.id), {
      ...stripUndefined(pub as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SAVE_ADMIN_PUBLICATION',
      targetType: 'admin_publication',
      targetId: pub.id,
      summary: `Publication « ${pub.title} » (${pub.status}, v${pub.version})`,
    }).catch(() => {});
    await notifyAiAgentsOfChange('media', `Publication officielle : ${pub.title} (${pub.status}).`);
    showToast(pub.status === 'PUBLISHED' ? 'Publication officielle publiée !' : 'Publication officielle enregistrée.');
  };

  const handleDeleteAdminPublication = async (id: string) => {
    if (!isAdmin || !user) return;
    await deleteDoc(doc(db, 'adminPublications', id));
    await appendAuditLog({
      action: 'DELETE_ADMIN_PUBLICATION',
      targetType: 'admin_publication',
      targetId: id,
      summary: 'Publication officielle supprimée.',
    }).catch(() => {});
    showToast('Publication supprimée.');
  };

  const handleSaveSponsorMedia = async (item: Omit<SponsorMediaItem, 'updatedAt'>) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'sponsorMediaItems', item.id), {
      ...stripUndefined(item as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SAVE_SPONSOR_MEDIA',
      targetType: 'sponsor_media',
      targetId: item.id,
      summary: `Média sponsor « ${item.title} » (${item.status}, droits: ${item.rightsVerified ? 'vérifiés' : 'à vérifier'})`,
    }).catch(() => {});
    await notifyAiAgentsOfChange('ads', `Média sponsor mis à jour : ${item.title} (${item.status}).`);
    showToast('Média sponsor enregistré.');
  };

  const handleDeleteSponsorMedia = async (id: string) => {
    if (!isAdmin || !user) return;
    await deleteDoc(doc(db, 'sponsorMediaItems', id));
    await appendAuditLog({
      action: 'DELETE_SPONSOR_MEDIA',
      targetType: 'sponsor_media',
      targetId: id,
      summary: 'Média sponsor supprimé.',
    }).catch(() => {});
    showToast('Média sponsor supprimé.');
  };

  const handleResendAdminVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      showToast('E-mail de vérification envoyé ! Vérifiez votre boîte mail.');
    } catch {
      showToast('Impossible de renvoyer pour le moment. Réessayez dans une minute.');
    }
  };

  /* ---------- DAILY & WEEKLY AUTO-RENEWED CHARTS ---------- */
  const effectiveCharts = useMemo(() => {
    const todayKey = getTodayKey();
    const weekKey = getIsoWeekKey();
    const list = [...charts];
    if (tracks.length > 0) {
      if (!list.some((c) => c.id === 'chart_top_jour' && c.chartTitle.includes(todayKey))) {
        list.unshift(buildAutoRenewedChart(tracks, 'daily'));
      }
      if (!list.some((c) => c.id === 'chart_top_semaine' && c.chartTitle.includes(weekKey))) {
        list.splice(1, 0, buildAutoRenewedChart(tracks, 'weekly'));
      }
    }
    return list;
  }, [charts, tracks]);

  const handleRenewDailyWeeklyCharts = async () => {
    if (!isAdmin || !user || tracks.length === 0) return;
    const dailyChart = buildAutoRenewedChart(tracks, 'daily', 'Agent Quotidien');
    const weeklyChart = buildAutoRenewedChart(tracks, 'weekly', 'Agent Hebdo');
    await Promise.all([
      setDoc(doc(db, 'charts', dailyChart.id), { ...dailyChart, updatedAt: serverTimestamp() }),
      setDoc(doc(db, 'charts', weeklyChart.id), { ...weeklyChart, updatedAt: serverTimestamp() }),
    ]);
    await appendAuditLog({
      action: 'RENEW_DAILY_WEEKLY_CHARTS',
      targetType: 'daily_chart',
      targetId: dailyChart.id,
      summary: `Classements renouvelés : ${dailyChart.chartTitle} & ${weeklyChart.chartTitle}.`,
    }).catch(() => {});
    await notifyAiAgentsOfChange('awards', `Top du Jour & Top de la Semaine renouvelés (${getTodayKey()}).`);
    showToast('Top du Jour et Top de la Semaine renouvelés et publiés !');
  };

  /* ---------- PARTIE 4 : SON-LIVE-PRODUCTION-004 ---------- */
  const handleLogLiveModeration = async (
    showId: string,
    action: string,
    targetId: string,
    summary: string
  ) => {
    if (!isAdmin || !user) return;
    const id = `lmod_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    await setDoc(doc(db, 'liveModerationLogs', id), {
      id,
      showId,
      actorEmail: user.email || ADMIN_EMAIL,
      action: action.slice(0, 80),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 500),
      createdAt: serverTimestamp(),
    });
  };

  const handleSaveLiveShow = async (show: Omit<LiveShow, 'updatedAt'>) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'liveShows', show.id), {
      ...stripUndefined(show as unknown as Record<string, unknown>),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog({
      action: 'SAVE_LIVE_SHOW',
      targetType: 'live_show',
      targetId: show.id,
      summary: `Émission Sonora Live « ${show.title} » (${show.status})`,
    }).catch(() => {});
    showToast('Émission Sonora Live enregistrée.');
  };

  const handleDeleteLiveShow = async (showId: string) => {
    if (!isAdmin || !user) return;
    await deleteDoc(doc(db, 'liveShows', showId));
    await appendAuditLog({
      action: 'DELETE_LIVE_SHOW',
      targetType: 'live_show',
      targetId: showId,
      summary: 'Émission Sonora Live supprimée.',
    }).catch(() => {});
    showToast('Émission supprimée.');
  };

  const handleSendPublicLiveChat = async (showId: string, body: string) => {
    if (!user) return;
    const id = `lchat_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    await setDoc(doc(db, 'liveChatMessages', id), {
      id,
      showId,
      senderUid: user.uid,
      senderName: (userProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'Auditeur').slice(0, 100),
      body: body.slice(0, 800),
      isOfficial: false,
      hidden: false,
      createdAt: serverTimestamp(),
    });
  };

  const handlePostLiveOfficialChat = async (showId: string, body: string) => {
    if (!isAdmin || !user) return;
    const id = `lchat_off_${Date.now()}`;
    await setDoc(doc(db, 'liveChatMessages', id), {
      id,
      showId,
      senderUid: user.uid,
      senderName: 'Sonora Officiel',
      body: body.slice(0, 800),
      isOfficial: true,
      hidden: false,
      createdAt: serverTimestamp(),
    });
    await handleLogLiveModeration(showId, 'OFFICIAL_ANNOUNCEMENT', id, `Annonce publiée : ${body.slice(0, 140)}`);
    showToast('Annonce officielle publiée dans le chat.');
  };

  const handleToggleHideLiveChat = async (msg: LiveChatMessage) => {
    if (!isAdmin || !user) return;
    const nextHidden = !msg.hidden;
    await updateDoc(doc(db, 'liveChatMessages', msg.id), { hidden: nextHidden });
    await handleLogLiveModeration(
      msg.showId,
      nextHidden ? 'HIDE_MESSAGE' : 'RESTORE_MESSAGE',
      msg.id,
      `Message de ${msg.senderName} ${nextHidden ? 'masqué' : 'réaffiché'}.`
    );
  };

  const handleBlockLiveChatUser = async (show: LiveShow, uid: string, label: string) => {
    if (!isAdmin || !user) return;
    if (show.liveChatBlockedUids.includes(uid)) return;
    const nextBlocked = [...show.liveChatBlockedUids, uid].slice(0, 300);
    await handleSaveLiveShow({ ...show, liveChatBlockedUids: nextBlocked });
    await handleLogLiveModeration(show.id, 'BLOCK_USER', uid, `Utilisateur « ${label} » bloqué du chat.`);
  };

  // Resolved playlist detail
  const selectedPlaylist = useMemo(
    () => playlists.find((p) => p.id === selectedPlaylistId) || null,
    [playlists, selectedPlaylistId]
  );

  const selectedPlaylistTracks = useMemo(() => {
    if (selectedPlaylistId === 'liked') return tracks.filter((t) => likedTrackIds.includes(t.id));
    if (selectedPlaylistId === 'downloaded')
      return tracks.filter((t) => downloadedTrackIds.includes(t.id));
    if (selectedPlaylistId === 'purchases')
      return tracks.filter((t) => purchasedTrackIds.includes(t.id));
    if (selectedPlaylistId === 'my_music') return myMusicTracks;
    if (selectedPlaylistId === 'recent')
      return recentlyPlayedIds
        .map((id) => tracks.find((t) => t.id === id))
        .filter((t): t is Track => Boolean(t));
    if (!selectedPlaylist) return [];
    return selectedPlaylist.trackIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
  }, [
    selectedPlaylistId,
    selectedPlaylist,
    tracks,
    likedTrackIds,
    downloadedTrackIds,
    purchasedTrackIds,
    myMusicTracks,
    recentlyPlayedIds,
  ]);

  const userOwnedPlaylists = useMemo(
    () => (user ? playlists.filter((p) => p.ownerUid === user.uid) : []),
    [playlists, user]
  );

  const pendingRequestsCount = useMemo(
    () => (isAdmin ? paymentRequests.filter((r) => r.status === 'pending').length : 0),
    [isAdmin, paymentRequests]
  );

  const pendingReportsCount = useMemo(
    () => (isAdmin ? contentReports.filter((r) => r.status === 'pending').length : 0),
    [isAdmin, contentReports]
  );

  const myVerification = useMemo(
    () =>
      user
        ? artistVerifications.find((v) => v.userId === user.uid && v.status === 'pending') || null
        : null,
    [artistVerifications, user]
  );

  const uploadsUsed = userProfile?.uploadsThisMonth || 0;
  const uploadsLimit = isAdmin ? 999999 : userProfile?.activeLimits?.monthlyUploads ?? 5;

  const navigate = (nextView: AppView, plId?: string) => {
    if (nextView === 'admin' && !isAdmin) return;
    if (nextView !== 'checkout') setCheckoutTrackPurchase(null);
    setView(nextView);
    if (plId !== undefined) setSelectedPlaylistId(plId);
  };

  const specialPlaylistView: SpecialLibraryView =
    selectedPlaylistId === 'liked'
      ? 'liked'
      : selectedPlaylistId === 'downloaded'
        ? 'downloaded'
        : selectedPlaylistId === 'purchases'
          ? 'purchases'
          : selectedPlaylistId === 'my_music'
            ? 'my_music'
            : selectedPlaylistId === 'recent'
              ? 'recent'
              : null;

  const currentViewLabel: Record<AppView, string> = {
    home: 'Accueil',
    search: 'Explorer',
    charts: 'Classements IA',
    live: 'Sonora Live',
    ecosystem: 'Social & Awards',
    hub: 'Réseau & 12 Orgs',
    library: 'Ma bibliothèque',
    playlist:
      specialPlaylistView === 'liked'
        ? 'Mes favoris'
        : specialPlaylistView === 'downloaded'
          ? 'Mes téléchargements'
          : specialPlaylistView === 'purchases'
            ? 'Mes achats individuels'
            : specialPlaylistView === 'my_music'
              ? 'Ma musique'
              : specialPlaylistView === 'recent'
                ? 'Récemment écoutés'
                : selectedPlaylist?.title || 'Playlist',
    messages: 'Messagerie',
    subscriptions: 'Offres & Boosts',
    checkout: checkoutTrackPurchase ? 'Achat de chanson' : 'Validation de paiement',
    studio: 'Studio Artiste',
    publish: 'Publier une chanson · Sonora for Artists',
    settings: 'Profil & Paramètres',
    design_system: 'Charte visuelle Sonora',
    advertisers: 'Portail Annonceurs & Sponsors',
    admin: isAdmin ? 'Administration Sonora' : 'Accueil',
  };

  // Eligible scheduled ad campaigns (works offline from admin; blocks unpaid/unapproved/expired)
  const homeAdCampaigns = useMemo(
    () =>
      getEligibleCampaignsByFormat(adCampaigns, [
        'home_sponsored',
        'sponsored_artist',
        'sponsored_album',
        'timed_campaign',
      ]),
    [adCampaigns]
  );
  const discoveryAdCampaigns = useMemo(
    () =>
      getEligibleCampaignsByFormat(adCampaigns, [
        'discovery_slot',
        'sponsored_artist',
        'sponsored_album',
      ]),
    [adCampaigns]
  );
  const launchPromoQueue = useMemo(
    () => buildOrderedLaunchQueue(adCampaigns, promoVideos),
    [adCampaigns, promoVideos]
  );
  const myAdCampaigns = useMemo(
    () => (user ? adCampaigns.filter((c) => c.advertiserUid === user.uid) : []),
    [adCampaigns, user]
  );

  const audioQualityLabel =
    isAdmin || userProfile?.subscriptionStatus === 'active' ? 'Lossless HD' : 'Standard 160k';

  const isSuspendedBlocked = Boolean(
    user && (userProfile?.isSuspended || userProfile?.isBlocked) && !isAdmin
  );

  useEffect(() => {
    if (isSuspendedBlocked) {
      setIsPlaying(false);
      stopAllAudio();
    }
  }, [isSuspendedBlocked, stopAllAudio]);

  if (isSuspendedBlocked) {
    const isHardBlocked = Boolean(userProfile?.isBlocked);
    return (
      <div className="h-screen w-screen bg-[#09090b] text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#121212] border border-rose-500/30 rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-rose-500/15 text-rose-400 flex items-center justify-center mx-auto">
            <X className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            {isHardBlocked ? 'Compte bloqué' : 'Compte suspendu'}
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {(isHardBlocked ? userProfile?.blockedReason : userProfile?.suspendedReason) ||
              'Votre compte a été temporairement restreint par l’administration de Sonora.'}
          </p>
          <button onClick={() => signOutUser()} className="btn-studio px-6 py-2.5 text-sm mx-auto">
            <LogOut className="w-4 h-4" />
            Se déconnecter
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen flex flex-col bg-[#090612] text-zinc-100 overflow-hidden">
      {appWallpaper.enabled && appWallpaper.imageDataUrl && (
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
          <img
            src={appWallpaper.imageDataUrl}
            alt={appWallpaper.characterLabel || 'Fond d’écran Sonora'}
            className="w-full h-full"
            style={{
              objectFit: appWallpaper.fitMode || 'cover',
              objectPosition: appWallpaper.position || 'center',
              filter: appWallpaper.blurPx > 0 ? `blur(${appWallpaper.blurPx}px)` : undefined,
              transform: appWallpaper.blurPx > 0 ? 'scale(1.04)' : undefined,
            }}
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: `rgba(9, 6, 18, ${appWallpaper.overlayOpacity ?? 0.72})` }}
          />
        </div>
      )}
      <div className="relative z-10 flex-1 flex min-h-0 overflow-hidden">
        <Sidebar
          currentView={view}
          selectedPlaylistId={selectedPlaylistId}
          playlists={playlists}
          brand={brand}
          likedCount={likedTrackIds.length}
          downloadedCount={downloadedTrackIds.length}
          isAdmin={isAdmin}
          pendingRequestsCount={pendingRequestsCount}
          pendingReportsCount={pendingReportsCount}
          hasLiveNow={liveShows.some((s) => s.status === 'LIVE')}
          onNavigate={navigate}
          onCreatePlaylist={() =>
            user ? setCreatePlaylistOpen(true) : requireAuth('Connectez-vous pour créer une playlist.')
          }
          onOpenPublish={openPublishModal}
        />

        <main
          className={`flex-1 flex flex-col min-w-0 lg:rounded-2xl lg:my-2 lg:mr-2 overflow-hidden border-l lg:border border-[#241B40] ${
            appWallpaper.enabled && appWallpaper.imageDataUrl ? 'bg-transparent' : 'sonora-cosmic-bg'
          }`}
        >
          {/* Top Bar */}
          <header className="h-16 px-4 md:px-6 flex items-center justify-between gap-4 border-b border-[#241B40]/80 bg-[#0D081C]/90 backdrop-blur-md shrink-0 z-20">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => navigate('home')}
                className="lg:hidden flex items-center shrink-0 cursor-pointer"
              >
                <BrandLogo brand={brand} size="sm" showName />
              </button>
              <span className="hidden lg:inline text-sm font-semibold text-zinc-100 truncate">
                {currentViewLabel[view]}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openPublishModal}
                className={`inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-black border-2 cursor-pointer whitespace-nowrap shrink-0 transition-all shadow-[0_8px_22px_rgba(29,185,84,0.3)] ${
                  view === 'publish'
                    ? 'bg-white text-black border-white'
                    : 'bg-[#1DB954] hover:bg-[#1ed760] text-black border-[#86efac]/70'
                }`}
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">Publier une chanson</span>
                <span className="sm:hidden">Publier</span>
              </button>
              <PWAInstallButton />
              {user ? (
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => navigate('settings')}
                    title="Mon profil et paramètres"
                    className="inline-flex items-center gap-2.5 min-h-[44px] pl-1.5 pr-4 py-1.5 rounded-full bg-[#191230] hover:bg-[#241B40] border-2 border-[#3A2B6B] hover:border-[#8B2DF5] text-xs sm:text-sm font-extrabold text-white max-w-[210px] truncate cursor-pointer transition-all shadow-[0_6px_18px_rgba(0,0,0,0.35)]"
                  >
                    {userProfile?.photoURL ? (
                      <img
                        src={userProfile.photoURL}
                        alt={userProfile.displayName}
                        className="w-7 h-7 rounded-full object-cover shrink-0 ring-2 ring-[#1DB954]/60"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#1DB954] to-[#8B2DF5] flex items-center justify-center shrink-0">
                        <UserIcon className="w-4 h-4 text-white" />
                      </span>
                    )}
                    <span className="hidden sm:inline truncate">
                      {userProfile?.displayName || user.displayName || 'Mon profil'}
                    </span>
                  </button>
                  <button
                    onClick={() => signOutUser()}
                    title="Se déconnecter"
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full bg-[#1F173A] hover:bg-[#2C2050] border-2 border-[#3A2B6B] hover:border-rose-400/60 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0 transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline">Déconnexion</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => requireAuth()}
                  className="btn-sunset !min-h-[44px] !py-2 !px-5 !text-sm"
                >
                  <LogIn className="w-4 h-4" />
                  Connexion
                </button>
              )}
            </div>
          </header>

          {/* Email Verification Reminder Banner for Email/Password accounts */}
          {user && !user.emailVerified && (
            <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200 shrink-0">
              <span className="inline-flex items-center gap-2">
                <MailCheck className="w-4 h-4 shrink-0" />
                Vérifiez votre adresse e-mail ({user.email}) pour activer la sécurité complète et les privilèges vérifiés.
              </span>
              <button
                onClick={async () => {
                  await resendVerificationEmail();
                  showToast('E-mail de vérification renvoyé !');
                }}
                className="font-bold underline cursor-pointer"
              >
                Renvoyer le lien
              </button>
            </div>
          )}

          {/* Scrollable view body */}
          <div className="flex-1 overflow-y-auto sonora-scroll px-4 md:px-7 pt-6">
            {view === 'home' && (
              <HomeView
                tracks={tracks}
                playlists={playlists}
                catalogs={catalogs}
                sponsors={sponsors}
                promoVideos={promoVideos}
                musicStyles={musicStyles}
                artists={DEFAULT_ARTISTS}
                heroBanner={heroBanner}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                likedTrackIds={likedTrackIds}
                downloadedTrackIds={downloadedTrackIds}
                followedArtistIds={followedArtistIds}
                onPlayTrack={handlePlayTrack}
                onOpenPlaylist={(id) => navigate('playlist', id)}
                onOpenArtistProfile={(art) => setSelectedArtistProfile(art)}
                onToggleLike={handleToggleLike}
                onToggleDownload={handleToggleDownload}
                onToggleFollow={handleToggleFollow}
                onAddToPlaylist={(tid) =>
                  user
                    ? setAddToPlaylistTrackId(tid)
                    : requireAuth('Connectez-vous pour ajouter ce titre à une playlist.')
                }
                onReportTrack={(tr) =>
                  setReportTarget({
                    targetType: 'track',
                    targetId: tr.id,
                    targetTitle: tr.title,
                    targetOwnerUid: tr.ownerUid,
                  })
                }
                onOpenCharts={() => navigate('charts')}
                onOpenSearch={() => navigate('search')}
                onOpenPublish={openPublishModal}
                homeAdCampaigns={homeAdCampaigns}
                onTrackAdEvent={handleTrackAdEvent}
                onTrackPromoVideoEvent={handleTrackPromoVideoEvent}
                onOpenAlbum={(name) => setSelectedAlbumName(name)}
                officialPublications={adminPublications}
                liveShows={liveShows}
                onOpenLive={() => navigate('live')}
                onOpenMessages={() => navigate('messages')}
                promoProducts={promoProducts}
              />
            )}

            {view === 'search' && (
              <SearchView
                tracks={tracks}
                playlists={playlists}
                artists={DEFAULT_ARTISTS}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                likedTrackIds={likedTrackIds}
                downloadedTrackIds={downloadedTrackIds}
                recentlyPlayedIds={recentlyPlayedIds}
                onPlayTrack={handlePlayTrack}
                onOpenPlaylist={(id) => navigate('playlist', id)}
                onOpenAlbum={(name) => setSelectedAlbumName(name)}
                onOpenArtistProfile={(art) => setSelectedArtistProfile(art)}
                onOpenCharts={() => navigate('charts')}
                onToggleLike={handleToggleLike}
                onToggleDownload={handleToggleDownload}
                onAddToPlaylist={(tid) =>
                  user
                    ? setAddToPlaylistTrackId(tid)
                    : requireAuth('Connectez-vous pour ajouter ce titre à une playlist.')
                }
                discoveryAdCampaigns={discoveryAdCampaigns}
                onTrackAdEvent={handleTrackAdEvent}
              />
            )}

            {view === 'charts' && (
              <ChartsView
                charts={effectiveCharts}
                tracks={tracks}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                onPlayTrack={handlePlayTrack}
                isAdmin={isAdmin}
                onRenewDailyWeekly={handleRenewDailyWeeklyCharts}
              />
            )}

            {view === 'live' && (
              <PublicLivePlayerView
                shows={liveShows}
                chatMessages={liveChatMessages}
                sponsors={sponsors}
                currentUserUid={user?.uid}
                currentUserName={userProfile?.displayName || user?.displayName || undefined}
                onSendChatMessage={handleSendPublicLiveChat}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour participer au chat en direct.')
                }
              />
            )}

            {view === 'ecosystem' && (
              <CreatorEcosystemView
                plans={plans}
                paymentConfig={paymentConfig}
                networks={networks}
                editorialFeatures={editorialFeatures}
                sponsoredCampaigns={adCampaigns}
                socialCharts={socialCharts.filter((c) => c.status === 'published')}
                creatorCertifications={creatorCertifications}
                creatorTrophies={creatorTrophies}
                awardCeremonies={awardCeremonies}
                awardNominees={awardNominees}
                myAwardVotes={myAwardVotes}
                myVotePayments={awardVotePayments.filter((p) => p.voterUid === user?.uid)}
                newTalentPicks={newTalentPicks}
                isAuthenticated={Boolean(user)}
                onSelectPlan={handleBuyPlan}
                onCastAwardVote={handleCastAwardVote}
                onSubmitVotePayment={handleSubmitVotePayment}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour voter aux Social Media Awards.')
                }
              />
            )}

            {view === 'hub' && (
              <OrganizationsHubView
                isAuthenticated={Boolean(user)}
                isAdmin={isAdmin}
                userProfile={userProfile}
                currentUid={user?.uid}
                paymentConfig={paymentConfig}
                orgSettings={orgSettings}
                tracks={tracks}
                allUsers={allUsers}
                communities={communities}
                communityPosts={communityPosts}
                festivals={festivals}
                ambassadors={ambassadors}
                collaborations={collaborations}
                advertiserProfiles={advertiserProfiles}
                adCampaigns={adCampaigns}
                brandPartnerships={brandPartnerships}
                academyCourses={academyCourses}
                academyCertificates={academyCertificates}
                creatorRecords={creatorRecords}
                socialCharts={socialCharts}
                newTalentPicks={newTalentPicks}
                challenges={challenges}
                challengeEntries={challengeEntries}
                myChallengeVotes={myChallengeVotes}
                awardCeremonies={awardCeremonies}
                awardNominees={awardNominees}
                creatorCertifications={creatorCertifications}
                creatorTrophies={creatorTrophies}
                supportTickets={supportTickets}
                orgNotifications={orgNotifications}
                contentReportsCount={contentReports.filter((r) => r.status === 'pending').length}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour participer au réseau des créateurs.')
                }
                onOpenAdvertiserPortal={() => navigate('advertisers')}
                onCreateCommunity={handleCreateCommunity}
                onJoinCommunity={handleJoinCommunity}
                onCreateCommunityPost={handleCreateCommunityPost}
                onLikeCommunityPost={handleLikeCommunityPost}
                onCreateCollaboration={handleCreateCollaboration}
                onJoinCollaboration={handleJoinCollaboration}
                onCreateBrandPartnership={handleCreateBrandPartnership}
                onRespondBrandPartnership={handleRespondBrandPartnership}
                onSubmitAmbassadorMission={handleSubmitAmbassadorMission}
                onCompleteAcademyCourse={handleCompleteAcademyCourse}
                onSubmitRecordClaim={handleSubmitRecordClaim}
                onSubmitChallengeEntry={handleSubmitChallengeEntry}
                onVoteChallengeEntry={handleVoteChallengeEntry}
                onCreateSupportTicket={handleCreateSupportTicket}
                onReplySupportTicket={handleReplySupportTicket}
                onMarkNotificationRead={handleMarkNotificationRead}
              />
            )}

            {view === 'library' && (
              <LibraryView
                playlists={playlists}
                tracks={tracks}
                likedCount={likedTrackIds.length}
                downloadedCount={downloadedTrackIds.length}
                purchasedCount={purchasedTrackIds.length}
                myMusicCount={myMusicTracks.length}
                recentCount={recentlyPlayedIds.length}
                currentUid={user?.uid}
                onOpenPlaylist={(id) => navigate('playlist', id)}
                onOpenAlbum={(name) => setSelectedAlbumName(name)}
                onCreatePlaylist={() =>
                  user
                    ? setCreatePlaylistOpen(true)
                    : requireAuth('Connectez-vous pour créer une playlist.')
                }
                onDeletePlaylist={handleDeletePlaylist}
                onOpenSettings={() => navigate('settings')}
              />
            )}

            {view === 'playlist' && (
              <PlaylistDetailView
                playlist={selectedPlaylist}
                specialView={specialPlaylistView}
                tracks={selectedPlaylistTracks}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                likedTrackIds={likedTrackIds}
                downloadedTrackIds={downloadedTrackIds}
                purchasedTrackIds={purchasedTrackIds}
                paymentConfig={paymentConfig}
                hasOfflineSubRight={hasOfflineSubRight}
                storageStats={storageStats}
                downloadQueuePaused={downloadQueuePaused}
                downloadErrors={downloadErrors}
                activeDownloadCount={activeDownloadCount}
                canEdit={Boolean(user && selectedPlaylist && selectedPlaylist.ownerUid === user.uid)}
                onBack={() => navigate('library')}
                onPlayTrack={handlePlayTrack}
                onToggleLike={handleToggleLike}
                onToggleDownload={handleToggleDownload}
                onDownloadAll={handleDownloadAll}
                onBuyTrack={handleBuyTrack}
                onTogglePauseDownloads={() => setDownloadQueuePaused((p) => !p)}
                onRetryDownload={(tr) => void handleToggleDownload(tr)}
                onSyncOfflineLibrary={() => void handleSyncOfflineLibrary()}
                onClearAllDownloads={() => void handleClearAllDownloads()}
                onRemoveTrack={
                  selectedPlaylist
                    ? (tid) => handleRemoveTrackFromPlaylist(selectedPlaylist.id, tid)
                    : undefined
                }
              />
            )}

            {view === 'messages' && (
              <MessagesView
                isAuthenticated={Boolean(user)}
                messages={adminMessages}
                currentUid={user?.uid}
                currentDisplayName={userProfile?.displayName || user?.displayName || 'Membre Sonora'}
                onSendMessage={handleUserSendMessage}
                onRequireAuth={() => requireAuth('Connectez-vous pour échanger avec Sonora.')}
                artists={DEFAULT_ARTISTS}
                followedArtistIds={followedArtistIds}
                conversations={conversations}
                chatMessages={chatMessages}
                supportTickets={supportTickets}
                userBlocks={userBlocks}
                artistMessagingSettings={artistMessagingSettings}
                userNotifications={userNotifications}
                onCreateConversation={handleCreateConversation}
                onSendChatMessage={handleSendChatMessage}
                onMarkConversationRead={handleMarkConversationRead}
                onReportConversation={handleReportConversation}
                onBlockUser={handleBlockUser}
                onUnblockUser={handleUnblockUser}
                onCreateSupportTicket={handleCreateSupportTicket}
                onReplySupportTicket={handleReplySupportTicket}
                onMarkNotificationRead={handleMarkUserNotificationRead}
                onNotify={showToast}
              />
            )}

            {view === 'subscriptions' && (
              <SubscriptionsView
                plans={plans}
                paymentConfig={paymentConfig}
                userProfile={userProfile}
                myRequests={user ? paymentRequests.filter((r) => r.userId === user.uid) : []}
                onBuyPlan={handleBuyPlan}
              />
            )}

            {view === 'checkout' && checkoutPlan && (
              <CheckoutCatalogView
                plan={checkoutPlan}
                purchaseType={checkoutTrackPurchase ? 'track_purchase' : 'subscription'}
                trackId={checkoutTrackPurchase?.id}
                trackTitle={checkoutTrackPurchase?.title}
                networks={networks}
                paymentConfig={paymentConfig}
                userEmail={user?.email || undefined}
                userName={userProfile?.displayName || user?.displayName || undefined}
                isAuthenticated={Boolean(user)}
                onBack={() => {
                  if (checkoutTrackPurchase) {
                    setCheckoutTrackPurchase(null);
                    navigate('library');
                  } else {
                    navigate('subscriptions');
                  }
                }}
                onSubmitProof={handleSubmitProof}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour soumettre votre preuve de paiement.')
                }
              />
            )}

            {view === 'studio' && (
              <ArtistStudioView
                tracks={tracks}
                comments={comments}
                paymentConfig={paymentConfig}
                commerceConfig={commerceConfig}
                paymentNetworks={networks}
                salesLedger={salesLedger}
                artistPayouts={artistPayouts}
                userProfile={userProfile}
                allUsers={allUsers}
                artistDisplayName={
                  userProfile?.artistName || userProfile?.displayName || 'Kofi Mansa'
                }
                currentUid={user?.uid}
                followersBonus={followedArtistIds.length}
                isAdmin={isAdmin}
                isAuthenticated={Boolean(user)}
                onPlayTrack={(t) => handlePlayTrack(t, tracks)}
                onOpenPublish={openPublishModal}
                onOpenVerification={() =>
                  user
                    ? setVerificationModalOpen(true)
                    : requireAuth('Connectez-vous pour demander votre vérification artiste.')
                }
                onOpenSubscriptions={() => navigate('subscriptions')}
                onDeleteTrack={handleDeleteTrack}
                onAddComment={handleAddComment}
                onRequestPayout={handleRequestPayout}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour publier un titre ou un commentaire.')
                }
              />
            )}

            {view === 'publish' && (
              <ArtistPublishView
                tracks={tracks}
                currentUid={user?.uid}
                isAuthenticated={Boolean(user)}
                isAdmin={isAdmin}
                defaultArtistName={
                  isAdmin
                    ? 'Sonora Studio'
                    : userProfile?.artistName || userProfile?.displayName || 'Artiste Sonora'
                }
                allUsers={allUsers}
                musicStyles={musicStyles}
                currencySymbol={paymentConfig.currencySymbol}
                minTrackPrice={commerceConfig.minTrackPrice}
                maxTrackPrice={commerceConfig.maxTrackPrice}
                requireCertifiedForSale={commerceConfig.requireCertifiedForSale}
                isCertifiedArtist={Boolean(userProfile?.artistVerified)}
                uploadsUsed={uploadsUsed}
                uploadsLimit={uploadsLimit}
                onPublish={handlePublishTrack}
                onPlayTrack={(t) => handlePlayTrack(t, tracks)}
                onDeleteTrack={handleDeleteTrack}
                onOpenStudio={() => navigate('studio')}
                onOpenAdmin={isAdmin ? () => navigate('admin') : undefined}
                onOpenVerification={() =>
                  user
                    ? setVerificationModalOpen(true)
                    : requireAuth('Connectez-vous pour demander votre vérification artiste.')
                }
                onOpenSubscriptions={() => navigate('subscriptions')}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour publier votre chanson sur Sonora.')
                }
              />
            )}

            {view === 'settings' && (
              <SettingsView
                userProfile={userProfile}
                isAdmin={isAdmin}
                likedCount={likedTrackIds.length}
                playlistsCount={playlists.length}
                publishedCount={myMusicTracks.length}
                downloadedCount={downloadedTrackIds.length}
                myTrophies={creatorTrophies.filter(
                  (t) =>
                    (user?.uid && t.creatorUid === user.uid) ||
                    (user?.email && t.creatorEmail?.toLowerCase() === user.email.toLowerCase())
                )}
                artistMessagingSettings={
                  user?.uid
                    ? artistMessagingSettings.find((s) => s.artistUid === user.uid) || null
                    : null
                }
                onSaveArtistMessagingSettings={handleSaveArtistMessagingSettings}
                onUpdateProfilePhoto={handleUpdateProfilePhoto}
                onOpenAuth={() => requireAuth()}
                onSignOut={() => signOutUser()}
                onOpenStudio={() => navigate('studio')}
                onOpenLibrary={() => navigate('library')}
                onOpenSubscriptions={() => navigate('subscriptions')}
                onOpenMessages={() => navigate('messages')}
                onOpenAdmin={isAdmin ? () => navigate('admin') : undefined}
                onOpenDesignSystem={() => navigate('design_system')}
                onUpdatePrefs={handleUpdateProfilePrefs}
                onNotify={showToast}
              />
            )}

            {view === 'design_system' && (
              <DesignSystemView onBack={() => navigate('settings')} />
            )}

            {view === 'advertisers' && (
              <AdvertiserPortalView
                isAuthenticated={Boolean(user)}
                userEmail={user?.email || ''}
                userName={userProfile?.displayName || user?.displayName || 'Annonceur'}
                userUid={user?.uid || ''}
                currencySymbol={paymentConfig.currencySymbol}
                advertiserProfile={myAdvertiserProfile}
                adCatalogOffers={adCatalogOffers}
                myCampaigns={myAdCampaigns}
                paymentNetworks={networks}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous pour accéder au portail annonceurs & sponsors.')
                }
                onSaveProfile={handleSaveAdvertiserProfile}
                onCreateCampaign={handleCreateAdCampaign}
                onUpdateCampaign={handleUpdateAdCampaign}
                onOpenMessages={() => navigate('messages')}
              />
            )}

            {view === 'admin' && (isAdmin || isPrimaryAdminAccount) && (
              <AdminConsoleView
                isAdmin={isAdmin}
                isAuthenticated={Boolean(user)}
                primaryAdminEmail={ADMIN_EMAIL}
                isEmailUnverified={isPrimaryAdminUnverified}
                onResendVerification={handleResendAdminVerification}
                adminRolePreset={adminRolePreset}
                brand={brand}
                autopilot={autopilot}
                agentLogs={agentLogs}
                plans={plans}
                catalogs={catalogs}
                tracks={tracks}
                charts={charts}
                sponsors={sponsors}
                musicStyles={musicStyles}
                promoVideos={promoVideos}
                adminInvites={adminInvites}
                adminMessages={adminMessages}
                artistVerifications={artistVerifications}
                networks={networks}
                paymentConfig={paymentConfig}
                heroBanner={heroBanner}
                requests={paymentRequests}
                artistPayouts={artistPayouts}
                financialDisputes={financialDisputes}
                financialAuditLogs={financialAuditLogs}
                contentReports={contentReports}
                teamGroups={teamGroups}
                incidents={incidents}
                announcements={announcements}
                moderationLogs={moderationLogs}
                users={allUsers}
                onSavePlan={handleSavePlan}
                onDeletePlan={handleDeletePlan}
                onSaveCatalog={handleSaveCatalog}
                onDeleteCatalog={handleDeleteCatalog}
                onAutoRenewCatalogs={handleAutoRenewCatalogs}
                onSaveChart={handleSaveChart}
                onSaveSponsor={handleSaveSponsor}
                onDeleteSponsor={handleDeleteSponsor}
                onSaveStyle={handleSaveStyle}
                onDeleteStyle={handleDeleteStyle}
                onSaveVideo={handleSaveVideo}
                onDeleteVideo={handleDeleteVideo}
                onSaveBrand={handleSaveBrand}
                onSaveAutopilot={handleSaveAutopilot}
                onAddAgentLog={handleAddAgentLog}
                onAddAdminInvite={handleAddAdminInvite}
                onDeleteAdminInvite={handleDeleteAdminInvite}
                onSendAdminMessage={handleAdminSendMessage}
                commerceConfig={commerceConfig}
                salesLedger={salesLedger}
                adCampaigns={adCampaigns}
                adCatalogOffers={adCatalogOffers}
                advertiserProfiles={advertiserProfiles}
                onSaveCommerceConfig={handleSaveCommerceConfig}
                onSaveAdOffer={handleSaveAdOffer}
                onDeleteAdOffer={handleDeleteAdOffer}
                onUpdateAdCampaign={handleUpdateAdCampaign}
                onCreateAdminAdCampaign={handleCreateAdminAdCampaign}
                onDeleteAdCampaign={handleDeleteAdCampaign}
                onToggleVerifyAdvertiser={handleToggleVerifyAdvertiser}
                onReviewVerification={handleReviewVerification}
                onApplyHeroBanner={handleApplyHeroBanner}
                onSaveNetwork={handleSaveNetwork}
                onDeleteNetwork={handleDeleteNetwork}
                onSavePaymentConfig={handleSavePaymentConfig}
                onReviewRequest={handleReviewRequest}
                onProcessPayout={handleProcessPayout}
                onCreateDispute={handleCreateDispute}
                onUpdateDispute={handleUpdateDispute}
                onToggleSuspendUser={handleToggleSuspendUser}
                onModerateUser={handleModerateUser}
                onSaveTeamGroup={handleSaveTeamGroup}
                onDeleteTeamGroup={handleDeleteTeamGroup}
                onCreateIncident={handleCreateIncident}
                onUpdateIncident={handleUpdateIncident}
                onSaveBroadcast={handleSaveBroadcast}
                onRunAutomationFixes={handleRunAutomationFixes}
                onToggleCertifyUser={handleToggleCertifyUser}
                onToggleMonetizeUser={handleToggleMonetizeUser}
                onDeleteUserAccount={handleDeleteUserAccount}
                onToggleMonetizeTrack={handleToggleMonetizeTrack}
                onDeleteTrackAdmin={handleDeleteTrackAdmin}
                onResolveReport={handleResolveReport}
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
                onSaveEditorialFeature={handleSaveEditorialFeature}
                onDeleteEditorialFeature={handleDeleteEditorialFeature}
                onSaveCreatorGroup={handleSaveCreatorGroup}
                onDeleteCreatorGroup={handleDeleteCreatorGroup}
                onSendGroupMessage={handleSendGroupMessage}
                onSaveCertificationType={handleSaveCertificationType}
                onIssueCertification={handleIssueCertification}
                onUpdateCertificationStatus={handleUpdateCertificationStatus}
                onSaveTrophyTemplate={handleSaveTrophyTemplate}
                onAwardTrophy={handleAwardTrophy}
                onSaveSocialChart={handleSaveSocialChart}
                onDeleteSocialChart={handleDeleteSocialChart}
                onSaveAwardCeremony={handleSaveAwardCeremony}
                onSaveAwardNominee={handleSaveAwardNominee}
                onReviewVotePayment={handleReviewVotePayment}
                onRenewCeremonyCandidates={handleRenewCeremonyCandidates}
                onSaveNewTalentPick={handleSaveNewTalentPick}
                onDeleteNewTalentPick={handleDeleteNewTalentPick}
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
                onSaveOrgSettings={handleSaveOrgSettings}
                onSendOrgNotification={handleSendOrgNotification}
                onUpdateCommunity={handleUpdateCommunity}
                onDeleteCommunity={handleDeleteCommunity}
                onSaveFestival={handleSaveFestival}
                onDeleteFestival={handleDeleteFestival}
                onSaveAmbassador={handleSaveAmbassador}
                onDeleteCollaboration={handleDeleteCollaboration}
                onUpdateBrandPartnership={handleUpdateBrandPartnership}
                onSaveAcademyCourse={handleSaveAcademyCourse}
                onDeleteAcademyCourse={handleDeleteAcademyCourse}
                onReviewRecord={handleReviewRecord}
                onSaveChallenge={handleSaveChallenge}
                onDeleteChallenge={handleDeleteChallenge}
                onUpdateChallengeEntry={handleUpdateChallengeEntry}
                onUpdateSupportTicket={handleUpdateSupportTicket}
                uiSpecPolicy={uiSpecPolicy}
                interfaceReferences={interfaceReferences}
                brandIdentityAssets={brandIdentityAssets}
                designLibraryItems={designLibraryItems}
                onSaveUiSpecPolicy={handleSaveUiSpecPolicy}
                onSaveInterfaceRef={handleSaveInterfaceRef}
                onReviewInterfaceRef={handleReviewInterfaceRef}
                onDeleteInterfaceRef={handleDeleteInterfaceRef}
                onSaveBrandAsset={handleSaveBrandAsset}
                onReviewBrandAsset={handleReviewBrandAsset}
                onPublishBrandAsset={handlePublishBrandAsset}
                onDeleteBrandAsset={handleDeleteBrandAsset}
                sonoraAssets={sonoraAssets}
                onSaveSonoraAsset={handleSaveSonoraAsset}
                onUpdateSonoraAssetStatus={handleUpdateSonoraAssetStatus}
                onDeleteSonoraAsset={handleDeleteSonoraAsset}
                aiCatalogAgents={aiCatalogAgents}
                onSaveAiCatalogAgent={handleSaveAiCatalogAgent}
                onDeleteAiCatalogAgent={handleDeleteAiCatalogAgent}
                onApplyAiCatalogAgentNow={handleApplyAiCatalogAgentNow}
                onSyncAllAiCatalogNow={handleSyncAllAiCatalogNow}
                onInitAiCatalog={handleInitAiCatalog}
                aiChatThreads={aiChatThreads}
                onSaveAiChatThread={handleSaveAiChatThread}
                onDeleteAiChatThread={handleDeleteAiChatThread}
                adminPublications={adminPublications}
                sponsorMediaItems={sponsorMediaItems}
                onSaveAdminPublication={handleSaveAdminPublication}
                onDeleteAdminPublication={handleDeleteAdminPublication}
                onSaveSponsorMedia={handleSaveSponsorMedia}
                onDeleteSponsorMedia={handleDeleteSponsorMedia}
                liveShows={liveShows}
                liveChatMessages={liveChatMessages}
                liveModerationLogs={liveModerationLogs}
                onSaveLiveShow={handleSaveLiveShow}
                onDeleteLiveShow={handleDeleteLiveShow}
                onPostLiveOfficialChat={handlePostLiveOfficialChat}
                onToggleHideLiveChat={handleToggleHideLiveChat}
                onBlockLiveChatUser={handleBlockLiveChatUser}
                onLogLiveModeration={handleLogLiveModeration}
                messageReports={messageReports}
                conversations={reportedConversations}
                chatMessages={reportedChatMessages}
                onAdminUpdateSupportTicket={handleAdminUpdateSupportTicket}
                onAdminReplySupportTicket={handleAdminReplySupportTicket}
                onAdminAddSupportInternalNote={handleAdminAddSupportInternalNote}
                onAuditOpenReportedConversation={handleAuditOpenReportedConversation}
                onUpdateMessageReportStatus={handleUpdateMessageReportStatus}
                supremeFeatureRequests={supremeFeatureRequests}
                voiceAgentConfig={voiceAgentConfig}
                agentOrders={agentOrders}
                onSaveSupremeFeature={handleSaveSupremeFeature}
                onUpdateSupremeFeatureStatus={handleUpdateSupremeFeatureStatus}
                onDeleteSupremeFeature={handleDeleteSupremeFeature}
                onSaveVoiceAgentConfig={handleSaveVoiceAgentConfig}
                onSaveAgentOrder={handleSaveAgentOrder}
                onExecuteSupremeAction={handleExecuteSupremeAction}
                isFounder={isPrimaryAdminAccount}
                controlEngineSnapshot={liveControlSnapshot}
                controlEngineVersions={controlEngineVersions}
                devChanges={devChanges}
                sonoraReleases={sonoraReleases}
                activeControlVersionId={controlEngineDoc?.activeVersionId}
                activeControlVersionNumber={controlEngineDoc?.activeVersionNumber}
                onRefreshControlLive={handleRefreshControlLive}
                onSaveControlDraft={handleSaveControlDraft}
                onMarkControlPreviewed={handleMarkControlPreviewed}
                onValidateControlVersion={handleValidateControlVersion}
                onPublishControlVersion={handlePublishControlVersion}
                onRejectControlVersion={handleRejectControlVersion}
                onRollbackControlVersion={handleRollbackControlVersion}
                onCreateDevChange={handleCreateDevChange}
                onUpdateDevChange={handleUpdateDevChange}
                onRecordDevRelease={handleRecordDevRelease}
                designSystemTokens={designSystemTokens}
                designSystemComponents={designSystemComponents}
                appWallpaper={appWallpaper}
                promoProducts={promoProducts}
                onCreateRelease={handleCreateRelease}
                onUpdateReleaseStatus={handleUpdateReleaseStatus}
                onRollbackRelease={handleRollbackRelease}
                onPublishDesignTokens={handlePublishDesignTokens}
                onSaveDesignComponent={handleSaveDesignComponent}
                onDeprecateDesignComponent={handleDeprecateDesignComponent}
                onSaveWallpaper={handleSaveWallpaper}
                onSavePromoProduct={handleSavePromoProduct}
                onDeletePromoProduct={handleDeletePromoProduct}
                onSpawnSectorAgent={handleSpawnSectorAgent}
                onOrchestratorDirectAction={handleOrchestratorDirectAction}
                onOpenPublishTrack={openPublishModal}
                onSeedDefaults={seedDefaultsToFirestore}
                onRequireAuth={() =>
                  requireAuth('Connectez-vous à votre compte Sonora.')
                }
              />
            )}
          </div>
        </main>

        {drawerTab && (
          <RightDrawer
            tab={drawerTab}
            currentTrack={currentTrack}
            queue={queue}
            progressSec={progressSec}
            durationSec={currentTrack?.durationSec || 210}
            onSelectTrack={(t) => handlePlayTrack(t)}
            onSwitchTab={setDrawerTab}
            onClose={() => setDrawerTab(null)}
          />
        )}
      </div>

      {/* Mobile Bottom Nav (matches cosmic Sonora reference; Admin strictly hidden for non-admins) */}
      <nav className="lg:hidden flex items-center justify-around bg-[#0B0716]/98 backdrop-blur-md border-t-2 border-[#2F2358] h-16 px-2 shrink-0 shadow-[0_-10px_28px_rgba(0,0,0,0.5)]">
        {(
          [
            { id: 'home', label: 'Accueil', icon: Home },
            { id: 'search', label: 'Explorer', icon: Search },
            { id: 'ecosystem', label: 'Awards', icon: Award },
            { id: 'library', label: 'Bibliothèque', icon: Library },
            { id: 'settings', label: 'Profil', icon: Settings },
            ...(isAdmin ? [{ id: 'admin' as AppView, label: 'Admin', icon: ShieldCheck }] : []),
          ] as { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((item) => {
          const Icon = item.icon;
          const active =
            view === item.id ||
            (item.id === 'library' && view === 'playlist');
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
                active ? 'text-[#A855F7]' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Audio Player */}
      <PlayerBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        progressSec={progressSec}
        durationSec={currentTrack?.durationSec || 210}
        shuffle={shuffle}
        repeatMode={repeatMode}
        volume={volume}
        muted={muted}
        isLiked={currentTrack ? likedTrackIds.includes(currentTrack.id) : false}
        isDownloaded={currentTrack ? downloadedTrackIds.includes(currentTrack.id) : false}
        audioQuality={audioQualityLabel}
        drawerTab={drawerTab}
        onTogglePlay={handleTogglePlay}
        onNext={handleNext}
        onPrev={handlePrev}
        onSeek={handleSeek}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={() =>
          setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
        }
        onVolumeChange={(v) => {
          setVolume(v);
          if (v > 0 && muted) setMuted(false);
        }}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleLike={() => currentTrack && handleToggleLike(currentTrack.id)}
        onToggleDownload={() => currentTrack && void handleToggleDownload(currentTrack)}
        onOpenFullPlayer={() => setFullPlayerOpen(true)}
        onToggleDrawer={(tab) => setDrawerTab((prev) => (prev === tab ? null : tab))}
      />

      <OfflineIndicator />

      {/* Full-Screen Now Playing Modal */}
      <FullPlayerModal
        open={fullPlayerOpen}
        track={currentTrack}
        isPlaying={isPlaying}
        progressSec={progressSec}
        durationSec={currentTrack?.durationSec || 210}
        shuffle={shuffle}
        repeatMode={repeatMode}
        isLiked={currentTrack ? likedTrackIds.includes(currentTrack.id) : false}
        isDownloaded={currentTrack ? downloadedTrackIds.includes(currentTrack.id) : false}
        isPurchased={currentTrack ? purchasedTrackIds.includes(currentTrack.id) : false}
        unitPriceLabel={
          currentTrack?.forSale && currentTrack.price && currentTrack.price > 0
            ? formatMoney(currentTrack.price, paymentConfig.currencySymbol)
            : undefined
        }
        onClose={() => setFullPlayerOpen(false)}
        onTogglePlay={handleTogglePlay}
        onNext={handleNext}
        onPrev={handlePrev}
        onSeek={handleSeek}
        onToggleShuffle={() => setShuffle((s) => !s)}
        onCycleRepeat={() =>
          setRepeatMode((m) => (m === 'off' ? 'all' : m === 'all' ? 'one' : 'off'))
        }
        onToggleLike={() => currentTrack && handleToggleLike(currentTrack.id)}
        onToggleDownload={() => currentTrack && void handleToggleDownload(currentTrack)}
        onBuyTrack={handleBuyTrack}
        onOpenAlbum={(albumName) => setSelectedAlbumName(albumName)}
        onOpenArtist={(name) => {
          setFullPlayerOpen(false);
          handleOpenArtistByName(name);
        }}
        onReportTrack={(tr) =>
          setReportTarget({
            targetType: 'track',
            targetId: tr.id,
            targetTitle: tr.title,
            targetOwnerUid: tr.ownerUid,
          })
        }
      />

      {/* Album Detail Modal */}
      <AlbumDetailModal
        albumName={selectedAlbumName}
        tracks={tracks}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        likedTrackIds={likedTrackIds}
        downloadedTrackIds={downloadedTrackIds}
        purchasedTrackIds={purchasedTrackIds}
        paymentConfig={paymentConfig}
        onClose={() => setSelectedAlbumName(null)}
        onPlayTrack={(t, list) => handlePlayTrack(t, list)}
        onToggleLike={handleToggleLike}
        onToggleDownload={(t) => void handleToggleDownload(t)}
        onDownloadAll={(list) => void handleDownloadAll(list)}
        onBuyTrack={handleBuyTrack}
        onOpenArtist={(name) => handleOpenArtistByName(name)}
      />

      {/* Artist Profile Modal */}
      <ArtistProfileModal
        artist={selectedArtistProfile}
        tracks={tracks}
        promoVideos={promoVideos}
        creatorTrophies={creatorTrophies}
        isFollowing={
          selectedArtistProfile ? followedArtistIds.includes(selectedArtistProfile.id) : false
        }
        likedTrackIds={likedTrackIds}
        downloadedTrackIds={downloadedTrackIds}
        currentTrackId={currentTrack?.id || null}
        isPlaying={isPlaying}
        onClose={() => setSelectedArtistProfile(null)}
        onToggleFollow={handleToggleFollow}
        onPlayTrack={(t, list) => handlePlayTrack(t, list)}
        onToggleLike={handleToggleLike}
        onToggleDownload={handleToggleDownload}
        onOpenAlbum={(albumName) => setSelectedAlbumName(albumName)}
        onReportTrack={(tr) =>
          setReportTarget({
            targetType: 'track',
            targetId: tr.id,
            targetTitle: tr.title,
            targetOwnerUid: tr.ownerUid,
          })
        }
        onReportArtist={(art) =>
          setReportTarget({
            targetType: 'account',
            targetId: art.id,
            targetTitle: art.name,
          })
        }
        onNotify={showToast}
      />

      {/* Report Track / Account Modal */}
      <ReportContentModal
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmit={handleSubmitReport}
      />

      {/* Independent Email + Google Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        brand={brand}
        onClose={() => setAuthModalOpen(false)}
        onSignInGoogle={async () => {
          await signInWithGoogle();
          showToast('Connexion Google réussie.');
        }}
        onSignInEmail={async (em, pw) => {
          await signInWithEmail(em, pw);
          showToast('Connexion réussie.');
        }}
        onRegisterEmail={async (name, em, pw) => {
          await registerWithEmail(name, em, pw);
          showToast('Compte créé ! Vérifiez votre boîte e-mail.');
        }}
        onResetPassword={async (em) => {
          await resetUserPassword(em);
        }}
        reason={authReason}
      />

      {/* Publish Track Modal with dynamic 32+ styles & unlimited admin */}
      <PublishTrackModal
        isOpen={publishModalOpen}
        defaultArtistName={
          isAdmin
            ? 'Sonora Studio'
            : userProfile?.artistName || userProfile?.displayName || 'Artiste Sonora'
        }
        currencySymbol={paymentConfig.currencySymbol}
        minTrackPrice={commerceConfig.minTrackPrice}
        maxTrackPrice={commerceConfig.maxTrackPrice}
        requireCertifiedForSale={commerceConfig.requireCertifiedForSale}
        isCertifiedArtist={Boolean(userProfile?.artistVerified)}
        onOpenVerification={() => setVerificationModalOpen(true)}
        musicStyles={musicStyles}
        isUnlimitedAdmin={isAdmin}
        uploadsUsed={uploadsUsed}
        uploadsLimit={uploadsLimit}
        onClose={() => setPublishModalOpen(false)}
        onPublish={handlePublishTrack}
      />

      {/* Spotify-style Artist Verification Modal */}
      <ArtistVerificationModal
        isOpen={verificationModalOpen}
        defaultStageName={userProfile?.artistName || userProfile?.displayName || ''}
        userEmail={user?.email || ''}
        musicStyles={musicStyles}
        existingRequest={myVerification}
        onClose={() => setVerificationModalOpen(false)}
        onSubmit={handleSubmitVerification}
      />

      {/* Create Playlist Modal */}
      {createPlaylistOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreatePlaylistSubmit}
            className="w-full max-w-md bg-[#130E24] border border-[#2C2050] rounded-3xl p-6 space-y-4 relative shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setCreatePlaylistOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white">Créer une playlist</h3>
            <div className="space-y-3">
              <input
                required
                type="text"
                value={newPlaylistTitle}
                onChange={(e) => setNewPlaylistTitle(e.target.value)}
                placeholder="Nom de la playlist"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white focus:outline-none focus:border-[#8B2DF5]"
              />
              <textarea
                rows={2}
                value={newPlaylistDesc}
                onChange={(e) => setNewPlaylistDesc(e.target.value)}
                placeholder="Description (optionnel)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D081C] border border-[#2C2050] text-sm text-white resize-none focus:outline-none focus:border-[#8B2DF5]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreatePlaylistOpen(false)}
                className="px-4 py-2 text-sm text-zinc-400 hover:text-white cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full btn-violet text-white font-bold text-sm cursor-pointer"
              >
                Créer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add to Playlist Modal */}
      {addToPlaylistTrackId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#130E24] border border-[#2C2050] rounded-3xl p-5 space-y-4 relative shadow-2xl">
            <button
              onClick={() => setAddToPlaylistTrackId(null)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-lg font-bold text-white">Ajouter à une playlist</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {userOwnedPlaylists.length === 0 ? (
                <p className="text-xs text-zinc-400 py-3">
                  Vous n’avez pas encore de playlist personnelle.
                </p>
              ) : (
                userOwnedPlaylists.map((pl) => (
                  <button
                    key={pl.id}
                    onClick={() => handleAddTrackToPlaylist(pl.id, addToPlaylistTrackId)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#1A1333] hover:bg-[#241B40] border border-[#2C2050] text-sm text-white cursor-pointer"
                  >
                    <span className="truncate">{pl.title}</span>
                    <Plus className="w-4 h-4 text-[#A855F7] shrink-0" />
                  </button>
                ))
              )}
            </div>
            <button
              onClick={() => {
                setAddToPlaylistTrackId(null);
                setCreatePlaylistOpen(true);
              }}
              className="w-full py-2.5 rounded-full btn-sunset font-bold text-xs cursor-pointer"
            >
              Nouvelle playlist
            </button>
          </div>
        </div>
      )}

      {/* Launch / Interstitial ordered full-screen queue — NEVER interrupts active audio playback or active downloads */}
      {!launchAdDismissed &&
        controlEngineDoc?.featureFlags?.promoLaunchScreenEnabled !== false &&
        !isPlaying &&
        activeDownloadCount === 0 &&
        launchPromoQueue.length > 0 && (
          <LaunchAdOverlay
            queue={launchPromoQueue}
            onTrackEvent={handleTrackAdEvent}
            onTrackPromoVideoEvent={handleTrackPromoVideoEvent}
            onContactAdmin={() => {
              setLaunchAdDismissed(true);
              navigate('messages');
            }}
            onClose={() => setLaunchAdDismissed(true)}
          />
        )}

      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-[#1B1234] border border-[#8B2DF5]/60 text-white px-5 py-2.5 rounded-full text-xs font-bold shadow-xl shadow-violet-950/60 whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SonoraApp />
    </ErrorBoundary>
  );
}
