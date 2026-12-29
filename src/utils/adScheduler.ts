import { AdCampaign, AdCampaignMetrics, AdFormat, PromoVideo } from '../types';

export const AD_FORMAT_LABELS: Record<AdFormat, { label: string; short: string; placement: string }> = {
  app_launch_video: {
    label: 'Vidéo au lancement',
    short: 'Lancement',
    placement: 'Ouverture de l’app (jamais pendant une lecture)',
  },
  fullscreen_interstitial: {
    label: 'Plein écran interstitiel',
    short: 'Plein écran',
    placement: 'Transition hors lecture et hors téléchargement',
  },
  home_sponsored: {
    label: 'Emplacement Accueil sponsorisé',
    short: 'Accueil',
    placement: 'Page d’accueil',
  },
  sponsored_artist: {
    label: 'Artiste sponsorisé',
    short: 'Artiste',
    placement: 'Mise en avant sur l’accueil & Explorer',
  },
  sponsored_album: {
    label: 'Album sponsorisé',
    short: 'Album',
    placement: 'Cartes albums & découverte',
  },
  sponsored_video: {
    label: 'Vidéo sponsorisée',
    short: 'Vidéo',
    placement: 'Section vidéos promotionnelles',
  },
  discovery_slot: {
    label: 'Emplacement Découverte / Explorer',
    short: 'Explorer',
    placement: 'Page Explorer & recherche',
  },
  timed_campaign: {
    label: 'Campagne ponctuelle programmée',
    short: 'Ponctuelle',
    placement: 'Créneaux horaires ciblés sur l’accueil',
  },
};

export const DAY_LABELS = [
  { id: 1, short: 'Lun' },
  { id: 2, short: 'Mar' },
  { id: 3, short: 'Mer' },
  { id: 4, short: 'Jeu' },
  { id: 5, short: 'Ven' },
  { id: 6, short: 'Sam' },
  { id: 0, short: 'Dim' },
];

export const COMMON_TIMEZONES = [
  'Africa/Abidjan',
  'Africa/Dakar',
  'Africa/Douala',
  'Africa/Kinshasa',
  'Africa/Lagos',
  'Europe/Paris',
  'America/New_York',
  'UTC',
];

function getZonedParts(date: Date, timezone: string): {
  dateStr: string;
  timeStr: string;
  dayOfWeek: number;
} {
  let tz = timezone || 'UTC';
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
  } catch {
    tz = 'UTC';
  }
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const hourRaw = get('hour');
  const hour = hourRaw === '24' ? '00' : hourRaw;
  const dateStr = `${get('year')}-${get('month')}-${get('day')}`;
  const timeStr = `${hour}:${get('minute')}`;
  const wdMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    dateStr,
    timeStr,
    dayOfWeek: wdMap[get('weekday')] ?? date.getUTCDay(),
  };
}

function toMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export type ScheduleEvaluation =
  | { eligible: true; reason: 'active_now' }
  | {
      eligible: false;
      reason:
        | 'not_approved'
        | 'unpaid'
        | 'paused_or_stopped'
        | 'budget_exhausted'
        | 'impression_limit_reached'
        | 'not_started'
        | 'expired'
        | 'day_excluded'
        | 'outside_hours';
    };

/**
 * Deterministic client-side scheduling engine.
 * Works identically on every device even when administrators are offline.
 * Strictly blocks any unpaid, unapproved, paused, suspended, cancelled,
 * expired, or budget-exhausted campaign from serving.
 */
export function evaluateCampaignSchedule(
  campaign: AdCampaign,
  now: Date = new Date()
): ScheduleEvaluation {
  if (campaign.paymentStatus !== 'paid') {
    return { eligible: false, reason: 'unpaid' };
  }
  if (
    campaign.status === 'paused' ||
    campaign.status === 'suspended' ||
    campaign.status === 'cancelled' ||
    campaign.status === 'rejected' ||
    campaign.status === 'completed'
  ) {
    return { eligible: false, reason: 'paused_or_stopped' };
  }
  if (
    campaign.status !== 'approved' &&
    campaign.status !== 'scheduled' &&
    campaign.status !== 'active'
  ) {
    return { eligible: false, reason: 'not_approved' };
  }
  if (campaign.budget > 0 && campaign.spentAmount >= campaign.budget) {
    return { eligible: false, reason: 'budget_exhausted' };
  }
  if (
    campaign.impressionsLimit &&
    campaign.impressionsLimit > 0 &&
    (campaign.metrics?.impressions || 0) >= campaign.impressionsLimit
  ) {
    return { eligible: false, reason: 'impression_limit_reached' };
  }

  const zoned = getZonedParts(now, campaign.timezone || 'UTC');
  const currentStamp = `${zoned.dateStr}T${zoned.timeStr}`;
  const startStamp = `${campaign.startDate || '2020-01-01'}T${campaign.startTime || '00:00'}`;
  const endStamp = `${campaign.endDate || '2099-12-31'}T${campaign.endTime || '23:59'}`;

  if (currentStamp < startStamp) {
    return { eligible: false, reason: 'not_started' };
  }
  if (currentStamp > endStamp) {
    return { eligible: false, reason: 'expired' };
  }

  const allowedDays =
    Array.isArray(campaign.daysOfWeek) && campaign.daysOfWeek.length > 0
      ? campaign.daysOfWeek
      : [0, 1, 2, 3, 4, 5, 6];
  if (!allowedDays.includes(zoned.dayOfWeek)) {
    return { eligible: false, reason: 'day_excluded' };
  }

  const curMin = toMinutes(zoned.timeStr);
  const startMin = toMinutes(campaign.dailyStartHour || '00:00');
  const endMin = toMinutes(campaign.dailyEndHour || '23:59');
  if (startMin <= endMin) {
    if (curMin < startMin || curMin > endMin) {
      return { eligible: false, reason: 'outside_hours' };
    }
  } else {
    // Overnight slot (e.g. 22:00 -> 04:00)
    if (curMin < startMin && curMin > endMin) {
      return { eligible: false, reason: 'outside_hours' };
    }
  }

  return { eligible: true, reason: 'active_now' };
}

export const EMPTY_AD_METRICS: AdCampaignMetrics = {
  impressions: 0,
  views: 0,
  completedViews: 0,
  watchDurationSec: 0,
  clicks: 0,
  conversions: 0,
};

export function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface LaunchPromoItem {
  kind: 'campaign' | 'promo_video';
  id: string;
  sortOrder: number;
  title: string;
  sponsorName: string;
  description?: string;
  ctaLabel?: string;
  targetUrl?: string;
  mediaType: 'video' | 'image';
  imageDataUrl?: string;
  videoLocalKey?: string;
  videoUrl?: string;
  posterDataUrl?: string;
  skipAfterSec: number;
  displayDurationSec: number;
  campaign?: AdCampaign;
  promoVideo?: PromoVideo;
}

export function evaluatePromoVideoSchedule(
  video: PromoVideo,
  now: Date = new Date()
): ScheduleEvaluation {
  if (!video.isActive) {
    return { eligible: false, reason: 'paused_or_stopped' };
  }
  const hasSchedule =
    Boolean(video.startDate) ||
    Boolean(video.endDate) ||
    (Array.isArray(video.daysOfWeek) && video.daysOfWeek.length > 0 && video.daysOfWeek.length < 7) ||
    Boolean(video.dailyStartHour) ||
    Boolean(video.dailyEndHour);
  if (!hasSchedule) {
    return { eligible: true, reason: 'active_now' };
  }
  const zoned = getZonedParts(now, video.timezone || 'UTC');
  const currentStamp = `${zoned.dateStr}T${zoned.timeStr}`;
  const startStamp = `${video.startDate || '2020-01-01'}T${video.startTime || '00:00'}`;
  const endStamp = `${video.endDate || '2099-12-31'}T${video.endTime || '23:59'}`;
  if (currentStamp < startStamp) return { eligible: false, reason: 'not_started' };
  if (currentStamp > endStamp) return { eligible: false, reason: 'expired' };
  const allowedDays =
    Array.isArray(video.daysOfWeek) && video.daysOfWeek.length > 0
      ? video.daysOfWeek
      : [0, 1, 2, 3, 4, 5, 6];
  if (!allowedDays.includes(zoned.dayOfWeek)) {
    return { eligible: false, reason: 'day_excluded' };
  }
  const curMin = toMinutes(zoned.timeStr);
  const startMin = toMinutes(video.dailyStartHour || '00:00');
  const endMin = toMinutes(video.dailyEndHour || '23:59');
  if (startMin <= endMin) {
    if (curMin < startMin || curMin > endMin) return { eligible: false, reason: 'outside_hours' };
  } else {
    if (curMin < startMin && curMin > endMin) return { eligible: false, reason: 'outside_hours' };
  }
  return { eligible: true, reason: 'active_now' };
}

export function getEligibleCampaignsByFormat(
  campaigns: AdCampaign[],
  formats: AdFormat[],
  now: Date = new Date()
): AdCampaign[] {
  return [...campaigns]
    .filter((c) => formats.includes(c.format) && evaluateCampaignSchedule(c, now).eligible)
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
}

export function buildOrderedLaunchQueue(
  campaigns: AdCampaign[],
  promoVideos: PromoVideo[],
  now: Date = new Date()
): LaunchPromoItem[] {
  const launchAds: LaunchPromoItem[] = getEligibleCampaignsByFormat(
    campaigns,
    ['app_launch_video', 'fullscreen_interstitial'],
    now
  ).map((c) => ({
    kind: 'campaign',
    id: c.id,
    sortOrder: c.sortOrder ?? 100,
    title: c.title,
    sponsorName: c.advertiserName,
    description: c.description,
    ctaLabel: c.ctaLabel || 'Découvrir',
    targetUrl: c.targetUrl,
    mediaType: c.videoLocalKey || c.videoUrl ? 'video' : 'image',
    imageDataUrl: c.mediaDataUrl,
    videoLocalKey: c.videoLocalKey,
    videoUrl: c.videoUrl,
    skipAfterSec: Math.max(0, Math.min(60, c.skipAfterSec ?? 5)),
    displayDurationSec: Math.max(3, Math.min(120, c.displayDurationSec ?? 10)),
    campaign: c,
  }));

  const launchVideos: LaunchPromoItem[] = [...promoVideos]
    .filter((v) => v.showOnLaunch === true && evaluatePromoVideoSchedule(v, now).eligible)
    .sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100))
    .map((v) => ({
      kind: 'promo_video',
      id: v.id,
      sortOrder: v.sortOrder ?? 100,
      title: v.title,
      sponsorName: v.sponsorName || 'Sonora Officiel',
      description: v.description,
      ctaLabel: v.ctaLabel || 'Voir la promo',
      targetUrl: v.targetUrl,
      mediaType:
        v.mediaType === 'image' && !v.videoLocalKey && !v.videoUrl
          ? 'image'
          : v.videoLocalKey || v.videoUrl
            ? 'video'
            : 'image',
      imageDataUrl: v.imageDataUrl || v.posterDataUrl,
      videoLocalKey: v.videoLocalKey,
      videoUrl: v.videoUrl,
      posterDataUrl: v.posterDataUrl,
      skipAfterSec: Math.max(0, Math.min(60, v.skipAfterSec ?? 5)),
      displayDurationSec: Math.max(3, Math.min(120, v.displayDurationSec ?? 10)),
      promoVideo: v,
    }));

  return [...launchAds, ...launchVideos].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function isCampaignAutoCompleted(
  campaign: AdCampaign,
  now: Date = new Date()
): boolean {
  const res = evaluateCampaignSchedule(campaign, now);
  return (
    res.reason === 'expired' ||
    res.reason === 'budget_exhausted' ||
    res.reason === 'impression_limit_reached'
  );
}

export function computeMetricsStats(metrics?: AdCampaignMetrics) {
  const m = metrics || EMPTY_AD_METRICS;
  const ctr = m.impressions > 0 ? (m.clicks / m.impressions) * 100 : 0;
  const completionRate = m.views > 0 ? (m.completedViews / m.views) * 100 : 0;
  const avgWatchSec = m.views > 0 ? m.watchDurationSec / m.views : 0;
  return {
    impressions: m.impressions || 0,
    views: m.views || 0,
    completedViews: m.completedViews || 0,
    watchDurationSec: m.watchDurationSec || 0,
    clicks: m.clicks || 0,
    conversions: m.conversions || 0,
    ctr,
    completionRate,
    avgWatchSec,
  };
}

export function computeCampaignStats(campaign: AdCampaign) {
  const base = computeMetricsStats(campaign.metrics);
  const remainingBudget = Math.max(0, (campaign.budget || 0) - (campaign.spentAmount || 0));
  return {
    ...base,
    spentAmount: campaign.spentAmount || 0,
    remainingBudget,
  };
}
