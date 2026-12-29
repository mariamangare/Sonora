export type AppView =
  | 'home'
  | 'search'
  | 'charts'
  | 'library'
  | 'playlist'
  | 'messages'
  | 'subscriptions'
  | 'checkout'
  | 'studio'
  | 'publish'
  | 'settings'
  | 'design_system'
  | 'advertisers'
  | 'ecosystem'
  | 'hub'
  | 'live'
  | 'admin';

export type SynthPreset =
  | 'afrobeats'
  | 'acoustic'
  | 'rnb'
  | 'electro'
  | 'hiphop'
  | 'jazz'
  | 'podcast';

export type BillingCycle = 'monthly' | 'yearly' | 'once';
export type PlanCategory = 'auditeur' | 'artiste' | 'label' | 'boost' | 'avenir';
export type NetworkType = 'mobile' | 'bank';
export type RequestStatus =
  | 'submitted'
  | 'pending'
  | 'verifying'
  | 'needs_info'
  | 'escalated'
  | 'approved'
  | 'rejected'
  | 'expired';
export type AdminRolePreset = 'super_admin' | 'finance_agent' | 'support_moderator';
export type UserRole = 'listener' | 'artist' | 'admin';
export type AccountType = 'listener' | 'artist' | 'producer' | 'composer_rights' | 'admin';
export type ReleaseType = 'single' | 'ep' | 'album' | 'homemade';

export interface TrackCredits {
  producer?: string;
  composer?: string;
  lyricist?: string;
  rightsHolder?: string;
  label?: string;
  isrc?: string;
}

export interface TrackShortVideo {
  title: string;
  localKey?: string;
  videoUrl?: string;
  posterDataUrl?: string;
  durationSec?: number;
}

export interface PlanLimits {
  monthlyUploads: number;
  boostCredits: number;
  maxCatalogs: number;
  storageGb: number;
  aiInsightsPerMonth: number;
  analyticsDepth: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  photoDataUrl?: string;
  photoUpdatedAt?: unknown;
  role: UserRole;
  accountType?: AccountType;
  artistName?: string;
  artistBio?: string;
  artistBannerUrl?: string;
  publicInfo?: string;
  artistVerified?: boolean;
  verificationStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  activePlanId?: string;
  activePlanName?: string;
  activeFeatures?: string[];
  activeLimits?: PlanLimits;
  boostCredits?: number;
  uploadsThisMonth?: number;
  subscriptionStatus: 'free' | 'pending' | 'active' | 'expired';
  subscriptionExpiresAt?: string;
  likedTrackIds: string[];
  followedArtistIds: string[];
  downloadedTrackIds?: string[];
  purchasedTrackIds?: string[];
  recentlyPlayedIds?: string[];
  country?: string;
  city?: string;
  ageGroup?: string;
  isMonetized?: boolean;
  notificationsEnabled?: boolean;
  dataSaver?: boolean;
  audioQualityPref?: string;
  language?: string;
  isSuspended?: boolean;
  suspendedReason?: string;
  isBlocked?: boolean;
  blockedReason?: string;
  trophyHallTheme?: TrophyHallTheme;
  trophyHallTitle?: string;
  followerCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminInvite {
  email: string;
  label?: string;
  rolePreset?: AdminRolePreset;
  addedBy?: string;
  active: boolean;
  createdAt?: unknown;
}

export interface SponsorAd {
  id: string;
  title: string;
  sponsorName: string;
  description?: string;
  ctaLabel?: string;
  targetUrl?: string;
  placement: 'home_banner' | 'catalog_card' | 'partner_promo' | 'audio_spot';
  imageDataUrl?: string;
  accentColor?: string;
  budgetLabel?: string;
  isActive: boolean;
  sortOrder?: number;
  colorHex?: string;
  pinToTop?: boolean;
  isAiCategory?: boolean;
  updatedAt?: unknown;
}

export interface MusicStyle {
  id: string;
  name: string;
  category?: string;
  description?: string;
  accentColor?: string;
  isUpcoming: boolean;
  isActive: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface PromoVideo {
  id: string;
  title: string;
  description?: string;
  category?: string;
  mediaType?: 'video' | 'image';
  imageDataUrl?: string;
  videoUrl?: string;
  videoLocalKey?: string;
  posterDataUrl?: string;
  durationSec?: number;
  sponsorName?: string;
  ctaLabel?: string;
  targetUrl?: string;
  showOnLaunch?: boolean;
  sortOrder?: number;
  skipAfterSec?: number;
  displayDurationSec?: number;
  startDate?: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  daysOfWeek?: number[];
  dailyStartHour?: string;
  dailyEndHour?: string;
  timezone?: string;
  metrics?: AdCampaignMetrics;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminMessage {
  id: string;
  userId: string;
  userEmail?: string;
  userName?: string;
  senderRole: 'admin' | 'user';
  senderUid: string;
  senderName?: string;
  body: string;
  readByAdmin?: boolean;
  readByUser?: boolean;
  createdAt?: unknown;
}

export interface VerificationHistoryEntry {
  action: string;
  status: RequestStatus | 'suspended';
  note?: string;
  by?: string;
  at: string;
}

export interface ArtistVerification {
  id: string;
  userId: string;
  userEmail: string;
  stageName: string;
  realName: string;
  contactPhone?: string;
  country?: string;
  primaryStyle?: string;
  bio?: string;
  socialLink?: string;
  distributorName?: string;
  rightsDeclaration?: boolean;
  proofImagePreview?: string;
  agreedTerms: boolean;
  status: RequestStatus | 'suspended';
  adminNote?: string;
  suspensionReason?: string;
  reviewedBy?: string;
  history?: VerificationHistoryEntry[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AiAgentLog {
  id: string;
  agentId: string;
  agentName: string;
  summary: string;
  status: 'ok' | 'warning' | 'action';
  createdAt?: unknown;
}

export interface BrandConfig {
  brandName: string;
  tagline?: string;
  logoDataUrl?: string;
  logoBgColor: string;
  logoIconColor: string;
  logoShape: 'circle' | 'rounded' | 'diamond';
  logoIcon: 'music' | 'disc' | 'radio' | 'sparkles' | 'zap';
  updatedAt?: unknown;
}

export interface AiAutopilotConfig {
  autopilotEnabled: boolean;
  intervalMinutes: number;
  lastRunAt?: string;
  updatedAt?: unknown;
}

export interface Track {
  id: string;
  title: string;
  artistId?: string;
  artistName: string;
  album?: string;
  releaseType?: ReleaseType;
  price?: number;
  forSale?: boolean;
  credits?: TrackCredits;
  galleryImages?: string[];
  shortVideos?: TrackShortVideo[];
  rightsDeclared?: boolean;
  genre?: string;
  durationSec: number;
  coverUrl?: string;
  coverPreview?: string;
  coverTheme?: string;
  localAudioKey?: string;
  audioFileName?: string;
  lyrics?: string;
  isBoosted?: boolean;
  isMonetized?: boolean;
  monetizationNote?: string;
  reportsCount?: number;
  bpm?: number;
  synthPreset: SynthPreset;
  playsCount: number;
  likesCount: number;
  retentionPct?: number;
  status: 'published' | 'draft';
  ownerUid: string;
  isAiGenerated?: boolean;
  aiModelNote?: string;
  isHomemade?: boolean;
  independentArtist?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Playlist {
  id: string;
  title: string;
  description?: string;
  ownerUid: string;
  ownerName?: string;
  isPublic: boolean;
  trackIds: string[];
  coverTheme?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MusicCatalog {
  id: string;
  title: string;
  description?: string;
  category?: string;
  trackIds: string[];
  isActive: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface ChartEntry {
  rank: number;
  trackId: string;
  score: number;
  movement: string;
  comment: string;
  detailedReason?: string;
}

export interface ContentReport {
  id: string;
  targetType: 'track' | 'account';
  targetId: string;
  targetTitle?: string;
  targetOwnerUid?: string;
  reason: string;
  details?: string;
  reporterUid: string;
  reporterEmail?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MusicChart {
  id: string;
  category: string;
  chartTitle: string;
  editorialSummary?: string;
  voiceAnnouncement?: string;
  winnerTrackId?: string;
  winnerReason?: string;
  agentType?: string;
  entries: ChartEntry[];
  updatedAt?: unknown;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  category?: PlanCategory;
  tagline?: string;
  price: number;
  billingCycle: BillingCycle;
  features: string[];
  limits?: PlanLimits;
  maxAccounts?: number;
  audioQuality?: string;
  adFree?: boolean;
  offlineDownloads?: boolean;
  durationDays?: number;
  downloadQuota?: number;
  maxVideosPerMonth?: number;
  trialDays?: number;
  discountPct?: number;
  discountLabel?: string;
  accessConditions?: string;
  tierCode?: 'free' | 'starter' | 'pro' | 'premium';
  expirationTerms?: string;
  renewalTerms?: string;
  targetAudience?: 'all' | 'auditeur' | 'artiste' | 'label' | 'annonceur';
  isUpcoming?: boolean;
  isActive: boolean;
  isPopular?: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface PaymentNetwork {
  id: string;
  type: NetworkType;
  name: string;
  accountName?: string;
  accountNumber: string;
  instructions?: string;
  accentColor?: string;
  isActive: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface PaymentConfig {
  currencyName: string;
  currencySymbol: string;
  workflowMode: 'manual_deposit' | 'hybrid_fast';
  instructionsTitle?: string;
  instructionsSteps: string[];
  requireScreenshot: boolean;
  requireVideo: boolean;
  requireSenderPhone: boolean;
  requireReference?: boolean;
  autoRedirectCheckout?: boolean;
  supportNote?: string;
  updatedAt?: unknown;
}

export interface HeroBannerConfig {
  bannerDataUrl?: string;
  kicker?: string;
  headline?: string;
  subtitle?: string;
  ctaLabel?: string;
  updatedAt?: unknown;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName?: string;
  planId: string;
  planName: string;
  purchaseType?: 'subscription' | 'track_purchase';
  trackId?: string;
  trackTitle?: string;
  amount: number;
  declaredAmount?: number;
  currencyName?: string;
  currencySymbol: string;
  billingCycle?: BillingCycle;
  networkId?: string;
  networkName: string;
  networkType: NetworkType;
  recipientNumber?: string;
  senderPhone: string;
  referenceCode?: string;
  normalizedRef?: string;
  screenshotPreview?: string;
  screenshotName?: string;
  videoPoster?: string;
  videoName?: string;
  videoDurationSec?: number;
  videoLocalKey?: string;
  videoUrl?: string;
  userNote?: string;
  status: RequestStatus;
  infoRequestNote?: string;
  escalationNote?: string;
  rejectionReason?: string;
  adminNote?: string;
  reviewedBy?: string;
  reviewedByEmail?: string;
  verifiedIndependent?: boolean;
  expiresAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ArtistComment {
  id: string;
  trackId: string;
  trackTitle?: string;
  authorUid: string;
  authorName: string;
  content: string;
  createdAt?: unknown;
}

export interface ArtistProfile {
  id: string;
  ownerUid?: string;
  name: string;
  genre: string;
  roleLabel?: string;
  bio?: string;
  publicInfo?: string;
  bannerUrl?: string;
  monthlyListeners: number;
  followers: number;
  avatarUrl?: string;
  coverTheme: string;
  verified: boolean;
}

/* ---------- CAHIER DES CHARGES 2/4 : COMMERCE, COMMISSIONS & PUBLICITÉ ---------- */

export interface CommerceConfig {
  minTrackPrice: number;
  maxTrackPrice: number;
  sonoraSharePct: number;
  artistSharePct: number;
  rightsHolderSharePct: number;
  processingFeePct?: number;
  payoutThreshold: number;
  payoutDelayLabel?: string;
  requireCertifiedForSale: boolean;
  commercialTerms: string;
  updatedAt?: unknown;
}

export interface SaleLedgerEntry {
  id: string;
  paymentRequestId: string;
  purchaseType: 'subscription' | 'track_purchase';
  itemTitle: string;
  trackId?: string;
  planId?: string;
  buyerUid: string;
  buyerEmail: string;
  sellerUid?: string;
  sellerName?: string;
  operatorName?: string;
  paymentReference?: string;
  grossAmount: number;
  processingFeePct?: number;
  processingFeeAmount?: number;
  netDistributableAmount?: number;
  currencySymbol: string;
  sonoraSharePct: number;
  artistSharePct: number;
  rightsHolderSharePct: number;
  sonoraAmount: number;
  artistAmount: number;
  rightsHolderAmount: number;
  settlementStatus?: 'pending_clearance' | 'available' | 'refunded' | 'disputed';
  commercialTermsSnapshot: string;
  createdAt?: unknown;
}

export interface AdvertiserProfile {
  uid: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  sector?: string;
  website?: string;
  description?: string;
  logoDataUrl?: string;
  isVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AdFormat =
  | 'app_launch_video'
  | 'fullscreen_interstitial'
  | 'home_sponsored'
  | 'sponsored_artist'
  | 'sponsored_album'
  | 'sponsored_video'
  | 'discovery_slot'
  | 'timed_campaign';

export type AdCampaignStatus =
  | 'quote_requested'
  | 'negotiating'
  | 'awaiting_payment'
  | 'pending_approval'
  | 'approved'
  | 'scheduled'
  | 'active'
  | 'paused'
  | 'suspended'
  | 'rejected'
  | 'cancelled'
  | 'completed';

export type AdPaymentStatus = 'unpaid' | 'pending_verification' | 'paid';

export interface AdCatalogOffer {
  id: string;
  name: string;
  format: AdFormat;
  description: string;
  basePrice: number;
  durationDays: number;
  cpmRate?: number;
  cpcRate?: number;
  includedPlacements: string[];
  isActive: boolean;
  sortOrder?: number;
  updatedAt?: unknown;
}

export interface AdQuoteMessage {
  senderRole: 'advertiser' | 'admin';
  senderName: string;
  text: string;
  proposedAmount?: number;
  at: string;
}

export interface AdCampaignMetrics {
  impressions: number;
  views: number;
  completedViews: number;
  watchDurationSec: number;
  clicks: number;
  conversions: number;
}

export interface AdCampaign {
  id: string;
  advertiserUid: string;
  advertiserName: string;
  advertiserEmail: string;
  offerId?: string;
  title: string;
  description?: string;
  format: AdFormat;
  ctaLabel?: string;
  targetUrl?: string;
  targetEntityId?: string;
  mediaType: 'image' | 'video' | 'artist' | 'album';
  mediaDataUrl?: string;
  videoLocalKey?: string;
  videoUrl?: string;
  status: AdCampaignStatus;
  paymentStatus: AdPaymentStatus;
  paymentSenderPhone?: string;
  paymentReference?: string;
  paymentProofPreview?: string;
  budget: number;
  quoteAmount?: number;
  spentAmount: number;
  cpmRate: number;
  cpcRate: number;
  impressionsLimit?: number;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endDate: string;   // YYYY-MM-DD
  endTime: string;   // HH:MM
  daysOfWeek: number[]; // 0 = Sun ... 6 = Sat
  dailyStartHour: string; // HH:MM
  dailyEndHour: string;   // HH:MM
  timezone: string;
  sortOrder?: number;
  skipAfterSec?: number;
  displayDurationSec?: number;
  adminNote?: string;
  rejectionReason?: string;
  quoteHistory?: AdQuoteMessage[];
  creativeAssetId?: string;
  placementId?: string;
  campaignHistory?: {
    at: string;
    actorEmail: string;
    action: string;
    note?: string;
  }[];
  metrics: AdCampaignMetrics;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdEvent {
  id: string;
  campaignId: string;
  type: 'impression' | 'view' | 'complete' | 'click' | 'conversion';
  watchSec?: number;
  placement: string;
  viewerUid?: string;
  createdAt?: unknown;
}

/* ---------- CAHIER DES CHARGES 3/4 : PAIEMENTS MOBILE MONEY, COMPTABILITÉ & REVERSEMENTS ---------- */

export type PayoutStatus =
  | 'requested'
  | 'under_review'
  | 'processing'
  | 'paid'
  | 'rejected'
  | 'cancelled';

export interface ArtistPayout {
  id: string;
  artistUid: string;
  artistEmail: string;
  artistName: string;
  requestedAmount: number;
  currencySymbol: string;
  operatorName: string;
  beneficiaryName: string;
  destinationNumber: string;
  status: PayoutStatus;
  paidAmount?: number;
  paidDate?: string;
  transactionRef?: string;
  proofImagePreview?: string;
  proofFileName?: string;
  estimatedDelay?: string;
  artistNote?: string;
  adminNote?: string;
  rejectionReason?: string;
  processedByUid?: string;
  processedByEmail?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DisputeType = 'refund' | 'dispute' | 'reconciliation';
export type DisputeStatus = 'open' | 'investigating' | 'resolved' | 'refunded' | 'rejected';

export interface FinancialDispute {
  id: string;
  type: DisputeType;
  status: DisputeStatus;
  paymentRequestId?: string;
  saleLedgerId?: string;
  payoutId?: string;
  userUid?: string;
  userEmail?: string;
  amount: number;
  currencySymbol: string;
  referenceCode?: string;
  reason: string;
  resolutionNote?: string;
  createdByUid: string;
  createdByEmail?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialAuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType:
    | 'payment'
    | 'payout'
    | 'sale'
    | 'config'
    | 'network'
    | 'dispute'
    | 'admin'
    | 'team'
    | 'incident'
    | 'user'
    | 'broadcast'
    | 'agent'
    | 'editorial'
    | 'creator_group'
    | 'certification'
    | 'trophy'
    | 'chart'
    | 'ceremony'
    | 'talent'
    | 'community'
    | 'festival'
    | 'ambassador'
    | 'collaboration'
    | 'partnership'
    | 'academy'
    | 'record'
    | 'challenge'
    | 'support'
    | 'org_settings'
    | 'control_engine'
    | 'dev_engine'
    | 'release'
    | 'permission_policy'
    | 'design_system'
    | 'wallpaper'
    | 'promo_product'
    | 'permission'
    | 'quality_engine'
    | 'trophy_hall'
    | 'social_follow'
    | 'vote_payment'
    | 'trophy_card'
    | 'interface_ref'
    | 'brand_asset'
    | 'design_library'
    | 'ui_spec'
    | 'sonora_asset'
    | 'admin_publication'
    | 'sponsor_media'
    | 'ai_chat'
    | 'live_show'
    | 'live_chat'
    | 'supreme_ai'
    | 'agent_order'
    | 'daily_chart'
    | 'conversation'
    | 'message_report'
    | 'trophy_delivery';
  targetId: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt?: unknown;
}

/* ---------- CAHIER DES CHARGES 4/4 : ÉQUIPES, INCIDENTS, ANNONCES & MODÉRATION ---------- */

export type AdminPermission =
  | 'validate_payments'
  | 'process_payouts'
  | 'manage_users'
  | 'manage_ads'
  | 'manage_broadcasts'
  | 'manage_incidents'
  | 'run_agents'
  | 'export_reports';

export interface AdminTeamGroup {
  id: string;
  name: string;
  description?: string;
  rolePreset: AdminRolePreset;
  permissions: AdminPermission[];
  memberEmails: string[];
  isActive: boolean;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type IncidentCategory =
  | 'payment_missing'
  | 'bad_reference'
  | 'duplicate_payment'
  | 'download_failed'
  | 'subscription_not_activated'
  | 'payout_delayed'
  | 'ad_not_delivered'
  | 'claim'
  | 'refund'
  | 'other';

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus =
  | 'open'
  | 'assigned'
  | 'investigating'
  | 'escalated'
  | 'resolved'
  | 'closed';

export interface IncidentHistoryEntry {
  action: string;
  status: IncidentStatus;
  byEmail: string;
  note?: string;
  at: string;
}

export interface OperationalIncident {
  id: string;
  category: IncidentCategory;
  severity: IncidentSeverity;
  status: IncidentStatus;
  title: string;
  description: string;
  assigneeEmail?: string;
  userEmail?: string;
  relatedEntityId?: string;
  resolutionNote?: string;
  history: IncidentHistoryEntry[];
  createdByUid: string;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BroadcastAudience = 'all' | 'listeners' | 'artists' | 'advertisers' | 'partners';
export type BroadcastStatus = 'scheduled' | 'sent' | 'cancelled';

export interface BroadcastAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: BroadcastAudience;
  attachmentLabel?: string;
  attachmentUrl?: string;
  scheduledFor?: string;
  status: BroadcastStatus;
  recipientCount: number;
  createdByUid: string;
  createdByEmail: string;
  sentAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserModerationLog {
  id: string;
  targetUid: string;
  targetEmail: string;
  action: 'suspend' | 'block' | 'restore' | 'review';
  reason: string;
  actorUid: string;
  actorEmail: string;
  createdAt?: unknown;
}

/* ---------- ÉCOSYSTÈME CRÉATEURS, CHARTS, CERTIFICATIONS, TROPHÉES & AWARDS ---------- */

export type EditorialFeatureKind =
  | 'editorial'
  | 'featured_creator'
  | 'thematic_collection'
  | 'discovery_week'
  | 'new_talent';

export interface EditorialFeature {
  id: string;
  kind: EditorialFeatureKind;
  title: string;
  description: string;
  targetType: 'video' | 'track' | 'creator';
  targetId?: string;
  targetLabel?: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
  sortOrder: number;
  isActive: boolean;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CreatorGroup {
  id: string;
  name: string;
  criteriaType: 'category' | 'region' | 'tier' | 'status';
  criteriaValue: string;
  description?: string;
  memberEmails: string[];
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CertificationType {
  id: string;
  name: string;
  symbol: string;
  color: string;
  criteria: string;
  durationDays?: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface CertificationHistoryEntry {
  action: 'grant' | 'renew' | 'revoke';
  byEmail: string;
  note: string;
  at: string;
}

export interface CreatorCertification {
  id: string;
  creatorUid: string;
  creatorName: string;
  creatorEmail: string;
  typeId: string;
  typeName: string;
  symbol: string;
  color: string;
  status: 'active' | 'expired' | 'revoked';
  reason: string;
  grantedAt: string;
  expiresAt?: string;
  history: CertificationHistoryEntry[];
  updatedAt?: unknown;
}

export interface TrophyTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  criteria: string;
  iconStyle: 'crown' | 'trophy' | 'star' | 'flame' | 'globe' | 'award' | 'sparkles' | 'heart';
  accentColor: string;
  imageUrl?: string;
  customImageDataUrl?: string;
  validityPeriod?: string;
  maxWinners?: number;
  rewardValueLabel?: string;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface CreatorTrophyAward {
  id: string;
  trophyId: string;
  trophyName: string;
  category: string;
  iconStyle: TrophyTemplate['iconStyle'];
  accentColor: string;
  rewardValueLabel?: string;
  customImageDataUrl?: string;
  catalogCardDataUrl?: string;
  sponsorName?: string;
  sponsorLogoDataUrl?: string;
  deliveryStatus?: 'pending' | 'verified' | 'delivered';
  verifiedByAgent?: string;
  publicShowcase?: boolean;
  creatorUid: string;
  creatorName: string;
  creatorEmail: string;
  ceremonyId?: string;
  reason: string;
  awardedByEmail: string;
  awardedAt: string;
  createdAt?: unknown;
}

export type SocialChartCategory =
  | 'best_creator'
  | 'comedy'
  | 'education'
  | 'culture'
  | 'sports'
  | 'music'
  | 'entertainment'
  | 'best_new_creator'
  | 'creator_of_year'
  | 'audience_prize';

export type ChartScopeLevel =
  | 'city'
  | 'department'
  | 'region'
  | 'national'
  | 'african_continental'
  | 'international';

export interface SocialChartEntry {
  rank: number;
  creatorUid: string;
  creatorName: string;
  photoURL?: string;
  trackId?: string;
  trackTitle?: string;
  views: number;
  interactions: number;
  watchScore: number;
  movement: string;
  awardsCount: number;
  flagged?: boolean;
  flagReason?: string;
}

export interface SocialChart {
  id: string;
  title: string;
  category: SocialChartCategory;
  scopeLevel: ChartScopeLevel;
  territoryLabel: string;
  periodLabel: string;
  status: 'draft_proposal' | 'published';
  validatedByEmail?: string;
  entries: SocialChartEntry[];
  updatedAt?: unknown;
}

export type CeremonyPeriodicity = 'monthly' | 'quarterly' | 'annual';
export type CeremonyStatus = 'draft' | 'nominations' | 'voting' | 'deliberation' | 'completed';

export interface AwardCeremony {
  id: string;
  title: string;
  periodicity: CeremonyPeriodicity;
  editionLabel: string;
  description: string;
  rules: string;
  categories: string[];
  responsibles: string[];
  nominationStart: string;
  votingStart: string;
  votingEnd: string;
  ceremonyDate: string;
  status: CeremonyStatus;
  voteMode?: 'free' | 'paid';
  voteFee?: number;
  allowedNetworkIds?: string[];
  platformSharePct?: number;
  top5SharesPct?: number[];
  roundNumber?: number;
  publicAnnouncement?: string;
  publishedForShare?: boolean;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AwardNominee {
  id: string;
  ceremonyId: string;
  category: string;
  creatorUid: string;
  creatorName: string;
  creatorPhoto?: string;
  workTitle: string;
  workId?: string;
  viewsSnapshot: number;
  likesSnapshot: number;
  publicVotes: number;
  paidVotesCount?: number;
  juryScore?: number;
  juryVerdictNote?: string;
  finalRank?: number;
  estimatedRewardAmount?: number;
  isWinner: boolean;
  trophyAwarded?: boolean;
  updatedAt?: unknown;
}

export interface AwardVotePayment {
  id: string;
  ceremonyId: string;
  category: string;
  nomineeId: string;
  nomineeName: string;
  voterUid: string;
  voterEmail: string;
  voterName: string;
  votesCount: number;
  unitFee: number;
  expectedAmount: number;
  declaredAmount: number;
  networkId: string;
  networkName: string;
  recipientNumber: string;
  senderPhone: string;
  referenceCode: string;
  screenshotPreview?: string;
  status: 'submitted' | 'approved' | 'rejected';
  adminNote?: string;
  reviewedByEmail?: string;
  reviewedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AwardVote {
  id: string;
  ceremonyId: string;
  category: string;
  nomineeId: string;
  voterUid: string;
  createdAt?: unknown;
}

export interface NewTalentPick {
  id: string;
  creatorUid: string;
  creatorName: string;
  creatorEmail: string;
  trackTitle?: string;
  reason: string;
  badgeLabel: string;
  status: 'spotted' | 'invited' | 'promoted';
  promoExpiresAt?: string;
  addedByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

/* ---------- 12 ORGANISATIONS SUPPLÉMENTAIRES PRIORITAIRES (13–24) ---------- */

// 13. Centre des Communautés et des Fans
export interface CommunityEvent {
  id: string;
  title: string;
  date: string;
  description: string;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  category: string;
  territory: string;
  visibility: 'public' | 'private';
  creatorUid: string;
  creatorName: string;
  managerUids: string[];
  memberUids: string[];
  pendingMemberUids: string[];
  loyalBadgeLabel: string;
  events: CommunityEvent[];
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityPost {
  id: string;
  communityId: string;
  authorUid: string;
  authorName: string;
  body: string;
  membersOnly: boolean;
  isLoyalHighlight?: boolean;
  likesCount: number;
  createdAt?: unknown;
}

// 14. Festival International des Créateurs
export type FestivalScope = 'regional' | 'national' | 'african' | 'international';
export type FestivalStatus = 'upcoming' | 'invitations' | 'live' | 'completed';

export interface CreatorFestival {
  id: string;
  title: string;
  scope: FestivalScope;
  territoryLabel: string;
  editionLabel: string;
  description: string;
  startDate: string;
  endDate: string;
  locationLabel: string;
  invitedCreatorNames: string[];
  competitions: string[];
  distinctions: string[];
  status: FestivalStatus;
  createdByEmail: string;
  updatedAt?: unknown;
}

// 15. Centre des Ambassadeurs et Partenaires
export interface AmbassadorMission {
  id: string;
  title: string;
  objective: string;
  rewardLabel: string;
  status: 'assigned' | 'submitted' | 'verified';
}

export interface AmbassadorProfile {
  id: string;
  userUid: string;
  displayName: string;
  email: string;
  territory: string;
  level: 'local' | 'national' | 'african' | 'international';
  status: 'invited' | 'active' | 'paused' | 'revoked';
  contractSummary: string;
  missions: AmbassadorMission[];
  verifiedScore: number;
  rewardsEarnedLabel?: string;
  campaignReach: number;
  updatedAt?: unknown;
}

// 16. Marché des Collaborations entre Créateurs
export type CollaborationStatus = 'open' | 'requested' | 'accepted' | 'in_progress' | 'completed' | 'declined';

export interface CreatorCollaboration {
  id: string;
  title: string;
  description: string;
  format: 'joint_video' | 'collective_project' | 'featuring' | 'event';
  category: string;
  initiatorUid: string;
  initiatorName: string;
  targetUid?: string;
  targetName?: string;
  participantUids: string[];
  scheduledDate?: string;
  status: CollaborationStatus;
  outcomeNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// 17. Propositions directes Marques & Sponsors (relié à advertiserProfiles & adCampaigns)
export interface BrandPartnershipProposal {
  id: string;
  brandUid: string;
  brandName: string;
  creatorUid: string;
  creatorName: string;
  offerTitle: string;
  budgetAmount: number;
  deliverables: string;
  status: 'pending_admin' | 'approved' | 'accepted_creator' | 'rejected' | 'completed';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// 18. Académie Internationale des Créateurs
export type AcademyCategory =
  | 'publication'
  | 'editing'
  | 'communication'
  | 'community'
  | 'monetization'
  | 'rights';

export interface AcademyCourse {
  id: string;
  title: string;
  description: string;
  category: AcademyCategory;
  level: 'debutant' | 'intermediaire' | 'avance';
  durationMinutes: number;
  videoUrl?: string;
  resourceUrl?: string;
  resourceLabel?: string;
  keyLessons: string[];
  certificateTitle: string;
  isPublished: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface AcademyCertificate {
  id: string;
  courseId: string;
  courseTitle: string;
  certificateTitle: string;
  userUid: string;
  userName: string;
  issuedAt: string;
  createdAt?: unknown;
}

// 19. Galerie des Exploits et des Records
export type RecordType =
  | 'most_watched_month'
  | 'growth_record'
  | 'follower_surge'
  | 'best_collaboration'
  | 'regional_performance'
  | 'popular_streak';

export interface CreatorRecord {
  id: string;
  type: RecordType;
  title: string;
  metricValueLabel: string;
  creatorUid: string;
  creatorName: string;
  territory: string;
  periodLabel: string;
  evidenceNote: string;
  status: 'pending_verification' | 'verified' | 'rejected';
  verifiedByEmail?: string;
  verifiedAt?: string;
  updatedAt?: unknown;
}

// 21. Centre des Défis et Compétitions
export type ChallengeStatus = 'draft' | 'open' | 'jury' | 'voting' | 'completed';

export interface CreatorChallenge {
  id: string;
  title: string;
  category: string;
  description: string;
  rules: string;
  sponsorName?: string;
  territory: string;
  startDate: string;
  endDate: string;
  allowPublicVote: boolean;
  rewardLabel: string;
  status: ChallengeStatus;
  moderationNote?: string;
  createdByEmail: string;
  updatedAt?: unknown;
}

export interface ChallengeEntry {
  id: string;
  challengeId: string;
  creatorUid: string;
  creatorName: string;
  workTitle: string;
  workUrl?: string;
  description?: string;
  moderationStatus: 'pending' | 'approved' | 'rejected';
  isFinalist: boolean;
  isWinner: boolean;
  juryScore?: number;
  publicVotes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChallengeVote {
  id: string;
  challengeId: string;
  entryId: string;
  voterUid: string;
  createdAt?: unknown;
}

// 23. Centre de Soutien et Protection des Créateurs
export type SupportTicketCategory =
  | 'general'
  | 'technical'
  | 'claim'
  | 'moderation_appeal'
  | 'content_report'
  | 'account'
  | 'subscription'
  | 'payment'
  | 'assistance'
  | 'impersonation'
  | 'abuse';

export type SupportTicketStatus =
  | 'open'
  | 'in_review'
  | 'waiting_user'
  | 'resolved'
  | 'rejected'
  | 'NEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_USER'
  | 'RESOLVED'
  | 'CLOSED';

export interface SupportTicketReply {
  senderRole: 'user' | 'admin';
  senderName: string;
  body: string;
  at: string;
}

export interface SupportInternalNote {
  authorEmail: string;
  note: string;
  at: string;
}

export interface SupportTicket {
  id: string;
  userUid: string;
  userName: string;
  userEmail: string;
  category: SupportTicketCategory;
  subject: string;
  description: string;
  relatedRef?: string;
  department?: string;
  priority: 'normal' | 'high' | 'urgent';
  status: SupportTicketStatus;
  assignedEmail?: string;
  internalNotes?: SupportInternalNote[];
  replies: SupportTicketReply[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Notifications transversales des 12 organisations
export interface OrgNotification {
  id: string;
  userUid: string;
  orgKey:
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
  title: string;
  body: string;
  isRead: boolean;
  createdAt?: unknown;
}

// Paramètres configurables sans programmation (appConfig/orgSettings)
export interface OrgSettings {
  communitiesAllowMemberCreation: boolean;
  communityPostsRequireApproval: boolean;
  challengesRequireModeration: boolean;
  challengePublicVoteDefault: boolean;
  ambassadorAutoInviteThreshold: number;
  brandMinPartnershipBudget: number;
  academyCertMinMinutes: number;
  supportSlaHours: number;
  regionalProgressionLevels: string[];
  observatoryPublicEnabled: boolean;
  updatedAt?: unknown;
}

/* ---------- SON-INTERFACE-MEDIA-004 : CENTRE DE RÉFÉRENCES & IDENTITÉ VISUELLE ---------- */

export type InterfaceRefStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'revision_requested'
  | 'rejected';

export interface InterfaceRefVersion {
  version: number;
  savedAt: string;
  savedByEmail: string;
  status: InterfaceRefStatus;
  summary: string;
  referenceImageDataUrl?: string;
  technicalDescription: string;
  requiredComponents: string[];
  mobileRules: string;
  tabletRules: string;
  desktopRules: string;
}

export interface InterfaceReference {
  id: string;
  specCode: string;
  title: string;
  referencePlatform: string;
  sonoraInterface: string;
  cahierRef: string;
  referenceImageDataUrl: string;
  referenceImageName?: string;
  technicalDescription: string;
  displayDimensions: string;
  displayRules: string;
  requiredComponents: string[];
  expectedInteractions: string;
  mobileRules: string;
  tabletRules: string;
  desktopRules: string;
  status: InterfaceRefStatus;
  isLocked: boolean;
  version: number;
  founderNote?: string;
  reviewedByEmail?: string;
  reviewedAt?: string;
  versionHistory: InterfaceRefVersion[];
  createdByEmail: string;
  updatedAt?: unknown;
}

export interface UiSpecEnginePolicy {
  id: string;
  specCode: string;
  FIXED_LAYOUT: boolean;
  NO_AUTONOMOUS_REDESIGN: boolean;
  COMPONENT_SPEC: 'REQUIRED' | 'OPTIONAL';
  REFERENCE_IMAGE_REQUIRED: boolean;
  RESPONSIVE_LAYOUT: 'REQUIRED' | 'OPTIONAL';
  DESIGN_APPROVAL_REQUIRED: boolean;
  NO_UNAPPROVED_COMPONENT_REPLACEMENT: boolean;
  founderLocked: boolean;
  updatedByEmail: string;
  updatedAt?: unknown;
}

export type BrandAssetKind =
  | 'main_logo'
  | 'brand_symbol'
  | 'horizontal_logo'
  | 'vertical_logo'
  | 'light_version'
  | 'dark_version'
  | 'monochrome_version'
  | 'android_icon'
  | 'web_favicon'
  | 'small_screen_logo';

export type BrandAssetFormat = 'svg' | 'png' | 'jpeg';

export type BrandAssetStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'revision_requested'
  | 'rejected'
  | 'final_validated'
  | 'published';

export interface BrandAssetVersion {
  version: number;
  savedAt: string;
  savedByEmail: string;
  status: BrandAssetStatus;
  summary: string;
  sourceFormat: BrandAssetFormat;
  svgMarkup?: string;
  previewDataUrl?: string;
}

export interface BrandIdentityAsset {
  id: string;
  title: string;
  kind: BrandAssetKind;
  conceptDescription: string;
  brandName: string;
  tagline?: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  svgMarkup?: string;
  previewDataUrl: string;
  sourceFormat: BrandAssetFormat;
  availableFormats: BrandAssetFormat[];
  status: BrandAssetStatus;
  isPublishedLive: boolean;
  version: number;
  founderNote?: string;
  reviewedByEmail?: string;
  reviewedAt?: string;
  publishedAt?: string;
  versionHistory: BrandAssetVersion[];
  createdByEmail: string;
  updatedAt?: unknown;
}

export interface DesignLibraryItem {
  id: string;
  category: 'interface_reference' | 'brand_asset';
  linkedId: string;
  title: string;
  subtitle?: string;
  format: 'svg' | 'png' | 'jpeg' | 'spec';
  previewDataUrl?: string;
  status: string;
  version: number;
  tags: string[];
  updatedByEmail: string;
  updatedAt?: unknown;
}

/* ---------- SON-DESIGN-ASSET-004 : DESIGN STUDIO, ASSET LIBRARY & MEDIA CENTER ---------- */

export type SonoraAssetCategory =
  | 'logo'
  | 'icon'
  | 'photo'
  | 'avatar'
  | 'cover_art'
  | 'poster'
  | 'banner'
  | 'ad_creative'
  | 'promo_video'
  | 'sponsor_asset'
  | 'event_asset';

export type SonoraAssetStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'archived';

export type SonoraEditorKind =
  | 'LogoEditor'
  | 'BannerEditor'
  | 'CoverArtEditor'
  | 'ArtistVisualEditor'
  | 'ContestPosterEditor'
  | 'EventPosterEditor'
  | 'SponsorVisualEditor'
  | 'AppIconEditor'
  | 'AdminInterfaceThemeEditor';

export interface SonoraAssetVersion {
  version: number;
  savedAt: string;
  savedByEmail: string;
  summary: string;
  fileFormat: string;
  fileSizeBytes: number;
  storageRef: string;
  status: SonoraAssetStatus;
}

export interface SonoraAsset {
  id: string; // asset_id unique
  title: string;
  description?: string;
  category: SonoraAssetCategory;
  editorKind?: SonoraEditorKind;
  ownerEmail: string;
  importedAt: string;
  fileFormat: string;
  fileSizeBytes: number;
  width?: number;
  height?: number;
  version: number;
  usageRights: string;
  storageRef: string;
  localVideoKey?: string;
  previewDataUrl: string;
  designSceneJson?: string; // JSON layers snapshot for re-editing in SONORA_DESIGN_STUDIO
  scheduledPublishAt?: string;
  status: SonoraAssetStatus;
  versionHistory: SonoraAssetVersion[];
  updatedAt?: unknown;
}

/* ---------- CATALOGUE IA EN TEMPS RÉEL (ADMIN) ---------- */

export type AiCatalogDomain =
  | 'economy'
  | 'plans'
  | 'ads'
  | 'ui_brand'
  | 'media'
  | 'moderation'
  | 'awards'
  | 'support';

export type AiCatalogSyncMode = 'realtime' | 'scheduled' | 'manual';
export type AiCatalogPriority = 'low' | 'medium' | 'high' | 'critical';

export interface AiCatalogAgent {
  id: string;
  name: string;
  roleTitle: string;
  description: string;
  domain: AiCatalogDomain;
  watchedDomains: AiCatalogDomain[];
  directive: string;
  mode: AiCatalogSyncMode;
  priority: AiCatalogPriority;
  enabled: boolean;
  autoApply: boolean;
  version: number;
  appliedCount: number;
  lastSyncAt?: string;
  lastChangeSummary?: string;
  lastAppliedByEmail?: string;
  createdByEmail: string;
  updatedAt?: unknown;
}

/* ---------- PARTIE 3 : SON-ADMIN-PUBLICATION-004 ---------- */

export type AdminPublicationType =
  | 'official_announcement'
  | 'photo'
  | 'promo_video'
  | 'artist_spotlight'
  | 'contest_announcement'
  | 'event'
  | 'important_info'
  | 'partner_presentation'
  | 'promo_campaign';

export type AdminPublicationStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'PAUSED'
  | 'ARCHIVED';

export interface AdminPublication {
  id: string;
  title: string;
  description: string;
  type: AdminPublicationType;
  category: string;
  mediaAssetIds: string[];
  previewDataUrl?: string;
  ctaLabel?: string;
  targetUrl?: string;
  scheduledFor?: string;
  authorEmail: string;
  status: AdminPublicationStatus;
  version: number;
  createdAt?: string;
  updatedAt?: unknown;
}

export type SponsorMediaKind = 'logo' | 'image' | 'video' | 'banner';

export type SponsorMediaStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'published'
  | 'archived';

export interface SponsorMediaVersionEntry {
  version: number;
  at: string;
  actorEmail: string;
  note: string;
}

export interface SponsorMediaItem {
  id: string;
  sponsorId: string;
  sponsorName: string;
  title: string;
  mediaKind: SponsorMediaKind;
  assetId?: string;
  previewDataUrl?: string;
  contractRef?: string;
  linkedEventOrCampaign?: string;
  usageRightsNote?: string;
  rightsVerified: boolean;
  status: SponsorMediaStatus;
  version: number;
  versionHistory: SponsorMediaVersionEntry[];
  updatedByEmail: string;
  updatedAt?: unknown;
}

/* ---------- ADMIN ↔ AI CATALOG MULTI-TURN CHAT ---------- */

export interface WebImageResult {
  id: string;
  title: string;
  imageUrl: string;
  thumbUrl: string;
  sourceUrl: string;
  author: string;
  license: string;
  sourceName: string;
}

export interface WebCitationSource {
  url: string;
  title?: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  agentName?: string;
  suggestedDirective?: string;
  images?: WebImageResult[];
  sources?: WebCitationSource[];
  createdAt: string;
}

export interface AiChatThread {
  id: string;
  title: string;
  mode: 'single' | 'council';
  agentId?: string;
  agentName: string;
  ownerEmail: string;
  messages: AiChatMessage[];
  updatedAt?: unknown;
}

/* ---------- PARTIE 4 : SON-LIVE-PRODUCTION-004 ---------- */

export type LiveShowStatus =
  | 'UPCOMING'
  | 'PREPARING'
  | 'LIVE'
  | 'INTERRUPTED'
  | 'ENDED'
  | 'REPLAY_AVAILABLE';

export type LiveSequenceStatus = 'draft' | 'ready' | 'live' | 'completed' | 'blocked';

export interface LiveSequenceItem {
  sequence_id: string;
  sequence_order: number;
  sequence_title: string;
  sequence_duration: number; // minutes
  sequence_status: LiveSequenceStatus;
  notes?: string;
  presenter?: string;
  aiAgentName?: string;
  transitionLabel?: string;
  announcementText?: string;
  linkedAssetIds: string[];
  linkedTrackIds: string[];
  linkedSponsorIds: string[];
}

export interface LiveMusicRightEntry {
  trackId: string;
  trackTitle: string;
  artistName: string;
  broadcastAllowed: boolean;
  excerptAllowed: boolean;
  replayAllowed: boolean;
  commercialUseAllowed: boolean;
  rightsNote?: string;
  verifiedByEmail?: string;
  verifiedAt?: string;
}

export interface LiveShow {
  id: string;
  title: string;
  theme: string;
  description: string;
  scheduledFor?: string;
  posterDataUrl?: string;
  streamUrl?: string;
  replayUrl?: string;
  streamKind: 'none' | 'video_hls' | 'video_mp4' | 'audio_stream';
  conductor: string;
  presenters: string[];
  speakers: string[];
  guestArtists: string[];
  authorizedAiAgents: string[];
  interruptedAiAgents: string[];
  mutedAiAgents: string[];
  chatEnabled: boolean;
  chatSuspended: boolean;
  liveChatBlockedUids: string[];
  status: LiveShowStatus;
  conductorValidated: boolean;
  activeSequenceId?: string;
  officialAnnouncement?: string;
  sponsorIds: string[];
  volume: number;
  muted: boolean;
  sequences: LiveSequenceItem[];
  playlistTrackIds: string[];
  musicRights: LiveMusicRightEntry[];
  previewCheckedAt?: string;
  previewIssues: string[];
  createdByEmail: string;
  updatedAt?: unknown;
}

export interface LiveChatMessage {
  id: string;
  showId: string;
  senderUid: string;
  senderName: string;
  body: string;
  isOfficial: boolean;
  hidden: boolean;
  createdAt?: unknown;
}

export interface LiveModerationLog {
  id: string;
  showId: string;
  actorEmail: string;
  action: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

/* ---------- PARTIE 5 : SON-MESSAGING-004 ---------- */

export type ConversationStatus = 'active' | 'archived' | 'reported' | 'closed';
export type ConversationType = 'direct' | 'artist' | 'support';
export type ChatMessageStatus = 'sent' | 'delivered' | 'read' | 'reported';

export interface ConversationRecord {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  type: ConversationType;
  subject?: string;
  conversationStatus: ConversationStatus;
  lastMessagePreview?: string;
  lastSenderId?: string;
  unreadBy: Record<string, number>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessageRecord {
  id: string;
  conversationId: string;
  participants: string[];
  senderId: string;
  senderName: string;
  messageContent: string;
  readAt?: string;
  messageStatus: ChatMessageStatus;
  conversationStatus?: ConversationStatus;
  createdAt?: unknown;
}

export interface MessageReportRecord {
  id: string;
  conversationId: string;
  messageId?: string;
  reportedUid?: string;
  reporterUid: string;
  reporterName: string;
  reason: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  adminNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserBlockRecord {
  id: string;
  blockerUid: string;
  blockedUid: string;
  blockedName: string;
  createdAt?: unknown;
}

export interface ArtistMessagingSettings {
  artistUid: string;
  artistName: string;
  acceptFrom: 'everyone' | 'followers' | 'none';
  autoReply?: string;
  updatedAt?: unknown;
}

export interface UserNotificationRecord {
  id: string;
  recipientUid: string;
  kind: 'message' | 'support' | 'trophy' | 'system';
  title: string;
  body: string;
  conversationId?: string;
  isRead: boolean;
  createdAt?: unknown;
}

// ---------- IA SUPRÊME, CATALOGUE PRIVÉ & AGENT SECRET VOCAL ----------

export type SupremeAiActionType =
  | 'none'
  | 'create_event'
  | 'create_announcement'
  | 'update_currency'
  | 'create_ai_agent'
  | 'create_catalog'
  | 'send_global_notification'
  | 'toggle_autopilot';

export type SupremeFeatureStatus = 'PROPOSED' | 'IN_PROGRESS' | 'EXECUTED' | 'ARCHIVED';

export interface SupremeEventPlan {
  title?: string;
  city?: string;
  country?: string;
  dateLabel?: string;
  description?: string;
  entryRule?: string;
  prizes?: string;
  checklist?: string[];
}

export interface SupremeActionPayload {
  title?: string;
  body?: string;
  currencyName?: string;
  currencySymbol?: string;
  name?: string;
  domain?: string;
  mission?: string;
  description?: string;
  genre?: string;
  enabled?: boolean;
}

export interface SupremeFeatureRequest {
  id: string;
  title: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: SupremeFeatureStatus;
  prompt: string;
  aiReply: string;
  executionPlan: string[];
  actionType: SupremeAiActionType;
  actionSummary?: string;
  actionPayload?: SupremeActionPayload;
  eventPlan?: SupremeEventPlan;
  executedAt?: string;
  executionResult?: string;
  createdByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SecretVoiceAgentConfig {
  id: string;
  name: string;
  codename: string;
  role: string;
  voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  voiceStyle: string;
  instructions: string;
  updatedByEmail: string;
  updatedAt?: unknown;
}

export interface AgentOrderRecord {
  id: string;
  agentName: string;
  channel: 'voice' | 'text';
  commandText: string;
  aiReply: string;
  voiceReply: string;
  actionType: SupremeAiActionType;
  actionSummary?: string;
  status: 'PENDING' | 'EXECUTED' | 'FAILED';
  executionResult?: string;
  issuedByEmail: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
// ---------- PARTIE 7 : SON-ENGINE-004 (CONTROL ENGINE & DEVELOPMENT ENGINE) ----------

export type ControlEngineVersionStatus =
  | 'DRAFT'
  | 'PREVIEWED'
  | 'VALIDATED'
  | 'PUBLISHED'
  | 'ROLLED_BACK'
  | 'REJECTED';

export interface ControlEngineColorTokens {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceBgColor: string;
  textColor: string;
}

export interface ControlEngineMenuConfig {
  id: string;
  label: string;
  enabled: boolean;
  sortOrder: number;
}

export interface ControlEngineFeatureFlags {
  promoLaunchScreenEnabled: boolean;
  imageAdsEnabled: boolean;
  videoAdsEnabled: boolean;
  messagingEnabled: boolean;
  artistStudioEnabled: boolean;
  liveShowsEnabled: boolean;
  awardsEnabled: boolean;
  subscriptionsEnabled: boolean;
  offlinePwaBannerEnabled: boolean;
}

export interface ControlEngineDisplaySettings {
  promoLaunchSkipAfterSec: number;
  promoImageDurationSec: number;
  homeFeaturedLimit: number;
  dailyChartRefreshEnabled: boolean;
  compactMobileCards: boolean;
  showSponsorBadgeOnAds: boolean;
}

export interface ControlEngineRolePermission {
  canEditBranding: boolean;
  canEditPricing: boolean;
  canEditAdsAndEvents: boolean;
  canEditMenusAndFlags: boolean;
  canValidateControl: boolean;
  canPublishControl: boolean;
  canRollbackControl: boolean;
  canProposeDevChange: boolean;
  canApproveDevChange: boolean;
}

export interface ControlEngineSnapshot {
  // Logos, photos & bannières
  brandName: string;
  tagline: string;
  logoDataUrl?: string;
  logoBgColor: string;
  logoIconColor: string;
  logoShape: 'circle' | 'rounded' | 'diamond';
  logoIcon: 'music' | 'disc' | 'radio' | 'sparkles' | 'zap';
  heroBannerDataUrl?: string;
  // Couleurs
  colors: ControlEngineColorTokens;
  // Textes
  heroKicker: string;
  heroHeadline: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  supportNote: string;
  // Menus, catégories & catalogues
  menus: ControlEngineMenuConfig[];
  featuredCategories: string[];
  activeCatalogCount: number;
  // Tarifs & offres
  currencyName: string;
  currencySymbol: string;
  minTrackPrice: number;
  maxTrackPrice: number;
  processingFeePct: number;
  activePlanCount: number;
  // Permissions configurables (SONORA_PERMISSION_ENGINE)
  permissions: {
    super_admin: ControlEngineRolePermission;
    finance_agent: ControlEngineRolePermission;
    support_moderator: ControlEngineRolePermission;
  };
  // Fonctionnalités activables / désactivables
  featureFlags: ControlEngineFeatureFlags;
  // Paramètres d'affichage (incl. vidéo/image pub à l'écran)
  displaySettings: ControlEngineDisplaySettings;
}

export interface ControlEngineVersionRecord {
  id: string;
  versionNumber: number;
  label: string;
  summary: string;
  status: ControlEngineVersionStatus;
  snapshot: ControlEngineSnapshot;
  changedSections: string[];
  validationErrors?: string[];
  createdByEmail: string;
  validatedByEmail?: string;
  validatedAt?: string;
  publishedByEmail?: string;
  publishedAt?: string;
  rolledBackFromVersionId?: string;
  rejectionReason?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DevChangeLifecycleStatus =
  | 'CHANGE_REQUESTED'
  | 'ANALYSIS'
  | 'CODE_PATCH_CREATED'
  | 'DIFF_REVIEW'
  | 'TESTING'
  | 'STAGING'
  | 'AWAITING_APPROVAL'
  | 'DEPLOYING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'ROLLED_BACK';

export interface DevTestCheckResult {
  name: string;
  command: string;
  passed: boolean;
  exitCode: number;
  durationMs: number;
  outputPreview: string;
}

export interface DevChangeRecord {
  id: string;
  changeCode: string;
  title: string;
  reason: string;
  moduleName: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  status: DevChangeLifecycleStatus;
  affectedFiles: string[];
  patchSummary: string;
  patchDiff: string;
  identifiedRisks: string[];
  testResults: DevTestCheckResult[];
  errors: string[];
  rollbackPlan: string;
  stagingNotes?: string;
  founderDecision?: 'pending' | 'accepted' | 'rejected' | 'revision_requested';
  founderComment?: string;
  founderReviewedBy?: string;
  founderReviewedAt?: string;
  isLiveDeployed: boolean;
  requestedByEmail: string;
  statusHistory: Array<{
    status: DevChangeLifecycleStatus;
    actorEmail: string;
    note: string;
    at: string;
  }>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ReleaseCategory = 'content' | 'config' | 'source_code';

export type ReleaseStatus =
  | 'DRAFT'
  | 'BUILDING'
  | 'TESTING'
  | 'STAGING'
  | 'AWAITING_APPROVAL'
  | 'DEPLOYING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'ROLLED_BACK'
  | 'STAGED';

export interface SonoraReleaseRecord {
  id: string;
  engineType: 'control' | 'development' | 'design_system' | 'content';
  category?: ReleaseCategory;
  releaseTag: string;
  title: string;
  summary: string;
  sourceVersionId: string;
  status: ReleaseStatus;
  isLiveInProduction: boolean;
  approvedByEmail: string;
  changesList?: string[];
  testResults?: DevTestCheckResult[];
  validationHistory?: Array<{
    action: string;
    actorEmail: string;
    note: string;
    at: string;
  }>;
  designSnapshot?: DesignSystemTokens;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// ---------- PARTIE 8 : SON-RELEASE-DESIGN-004 (DESIGN SYSTEM) ----------

export interface DesignSystemTokens {
  version: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  surfaceAltColor: string;
  textColor: string;
  textMutedColor: string;
  borderColor: string;
  fontFamilyDisplay: string;
  fontFamilyBody: string;
  baseFontSizePx: number;
  headingWeight: number;
  cardRadiusPx: number;
  buttonRadiusPx: number;
  sectionGapPx: number;
  buttonSize: 'compact' | 'generous' | 'hero';
  mobileCols: number;
  tabletCols: number;
  desktopCols: number;
  founderApproved: boolean;
  updatedByEmail?: string;
}

export type DesignComponentCategory =
  | 'button'
  | 'card'
  | 'list'
  | 'menu'
  | 'audio_player'
  | 'navigation'
  | 'form'
  | 'interactive';

export interface DesignSystemComponentRecord {
  id: string;
  name: string;
  category: DesignComponentCategory;
  purpose: string;
  propsSpec: string;
  visualStates: string[];
  interactions: string;
  responsiveRules: string;
  version: string;
  dependencies: string[];
  status: 'active' | 'draft' | 'deprecated';
  deprecationNote?: string;
  founderLocked: boolean;
  updatedByEmail: string;
  updatedAt?: unknown;
}

// ---------- FONDS D'ÉCRAN (WALLPAPERS) & CATALOGUE PRODUITS PROMOTION ----------

export interface AppWallpaperConfig {
  enabled: boolean;
  imageDataUrl?: string;
  characterLabel?: string;
  overlayOpacity: number;
  blurPx: number;
  fitMode: 'cover' | 'contain';
  position: 'center' | 'top' | 'bottom';
  updatedByEmail?: string;
}

export interface PromoProductItem {
  id: string;
  title: string;
  category: string;
  description: string;
  priceLabel: string;
  ctaLabel: string;
  targetUrl?: string;
  badge?: string;
  imageDataUrl?: string;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface SectorAgentResponse {
  agentId: string;
  agentName: string;
  sector: string;
  reply: string;
  proposedAction: string;
  executed: boolean;
}

// ---------- SALLE DES TROPHÉES & RÉSEAUX SOCIAUX ----------

export type TrophyHallTheme =
  | 'royal_gold'
  | 'galactic_platinum'
  | 'imperial_emerald'
  | 'neon_stage'
  | 'cosmic_obsidian';

export interface UserFollowRecord {
  id: string;
  followerUid: string;
  followerName: string;
  followerPhotoUrl?: string;
  targetArtistId: string;
  targetArtistName: string;
  targetArtistUid?: string;
  createdAt?: unknown;
}

export interface SmartOrderInterpretation {
  correctedText: string;
  correctionsApplied: string[];
  summary: string;
  actionType:
    | 'create_ranking'
    | 'create_ai_category'
    | 'create_top_catalog'
    | 'create_event'
    | 'create_announcement'
    | 'create_trophy_brief'
    | 'none';
  confidence: number;
  payload: {
    title?: string;
    description?: string;
    country?: string;
    category?: string;
    colorHex?: string;
    pinToTop?: boolean;
    isAiCategory?: boolean;
    body?: string;
    dateLabel?: string;
    prizes?: string;
    recipientName?: string;
  };
}

// ---------- PARTIE 9 : SON-QUALITY-SECURITY-004 ----------

export type SonoraPlatformRole =
  | 'FOUNDER'
  | 'ADMIN'
  | 'LIVE_MANAGER'
  | 'MEDIA_MANAGER'
  | 'COMMUNICATION_MANAGER'
  | 'DESIGNER'
  | 'AI_AGENT'
  | 'ARTIST'
  | 'LISTENER';

export type SonoraPermissionKey =
  | 'access_admin_console'
  | 'manage_permissions'
  | 'manage_finances'
  | 'manage_payments'
  | 'manage_releases'
  | 'manage_source_code'
  | 'manage_design_system'
  | 'manage_media'
  | 'manage_live'
  | 'manage_communications'
  | 'view_private_conversations'
  | 'manage_ai_agents'
  | 'publish_official'
  | 'manage_trophies'
  | 'publish_tracks';

export interface PermissionAssignmentRecord {
  id: string;
  userUid: string;
  userEmail: string;
  userName: string;
  role: SonoraPlatformRole;
  customPermissions: SonoraPermissionKey[];
  suspended: boolean;
  reason?: string;
  assignedByEmail: string;
  updatedAt?: unknown;
}

export type UiQualityCheckStatus = 'PASS' | 'WARN' | 'FAIL';

export interface UiQualityTestResult {
  id: string;
  category:
    | 'design_system'
    | 'responsive'
    | 'interactions'
    | 'audio_media'
    | 'backend_api'
    | 'permissions'
    | 'services';
  label: string;
  status: UiQualityCheckStatus;
  detail: string;
  testedAt: string;
}

export interface UiQualityReportRecord {
  id: string;
  scorePct: number;
  passCount: number;
  warnCount: number;
  failCount: number;
  viewportTested: string;
  results: UiQualityTestResult[];
  runByEmail: string;
  createdAt?: unknown;
}
